import type { AttackSpec } from '../attacks';
import { PLAYER_ATTACKS } from '../attacks';
import type { Fighter, ThrownDagger, TriangleDagger } from '../engineTypes';
import type { HeadHurtbox } from '../features/hurtboxes';
import { segmentHitsHead } from '../features/hurtboxes';
import type { CharacterId, FighterPalette, SkeletonJoints, Vec2 } from '../types';

export interface AlkoneCombatHost {
  readonly characterId: CharacterId;
  readonly player: Fighter;
  readonly thrownDaggers: ThrownDagger[];
  triangleDaggers: TriangleDagger[];
  readonly arenaLeft: number;
  readonly arenaRight: number;
  readonly groundY: number;
  readonly cooldownMult: number;
  readonly effectiveCooldownMult: number;
  readonly effectiveDamageMult: number;
  readonly vfxScale: number;
  alkoneDaggersCollected: number;
  alkonePrimedStabTimer: number;
  alkoneBasicStrikes: number;
  alkoneOverheatPending: boolean;
  alkoneBloodEdgeTimer: number;
  alkoneBlinkCooldown: number;
  alkoneBloodRageTimer: number;
  alkoneRageStacks: number;
  attackCooldown: number;
  skillECooldown: number;
  shakeIntensity: number;
  nextEntityId(): number;
  targetableEnemies(): Fighter[];
  findNearestEnemy(x: number): Fighter | null;
  fighterHead(f: Fighter): HeadHurtbox;
  isPlayerActionLocked(f: Fighter): boolean;
  isEnemyHardControlImmune(f: Fighter): boolean;
  stoneStopsBlink(f: Fighter, destX: number, destY: number, notify: boolean): boolean;
  beginAttack(f: Fighter, spec: AttackSpec): void;
  applyDirectDamage(
    attacker: Fighter,
    target: Fighter,
    damage: number,
    heavy: boolean,
    isSkill: boolean
  ): void;
  healFighter(f: Fighter, amount: number): void;
  playBlink(): void;
  playUltimateBlast(): void;
  spawnBlinkBeam(x1: number, y1: number, x2: number, y2: number, outer: number, core: number): void;
  spawnAuraRing(x: number, y: number, color: number, radius: number): void;
  spawnDust(x: number, y: number, facing: number, count: number): void;
  spawnAfterimage(joints: SkeletonJoints, color: number, scale: number): void;
  spawnXSlash(
    x: number,
    y: number,
    facing: 1 | -1,
    radius: number,
    palette: FighterPalette,
    scale: number,
    isUlt: boolean
  ): void;
  spawnFloatingText(x: number, y: number, text: string, color: number, size: number): void;
  pushEvent(kind: string, label: string): void;
}

export const ALKONE_RAGE_CRIT_STACKS = 6;
export const ALKONE_RAGE_CRIT_MULT = 1.38;

/** Pure Alkone Blood Rage stack/damage/lifesteal math. */
export function computeAlkoneBloodRageBonus(
  currentStacks: number,
  baseDmg: number
): { nextStacks: number; dmg: number; isRageCrit: boolean; heal: number } {
  const nextStacks = currentStacks + 1;
  const isRageCrit = nextStacks >= ALKONE_RAGE_CRIT_STACKS;
  const dmg = isRageCrit ? Math.round(baseDmg * ALKONE_RAGE_CRIT_MULT) : baseDmg;
  const lifestealRate = 0.05 + Math.min(1, nextStacks / ALKONE_RAGE_CRIT_STACKS) * 0.04;
  const heal = Math.max(1, Math.round(dmg * lifestealRate));
  return { nextStacks, dmg, isRageCrit, heal };
}

export function spawnAlkoneThrownDaggerAction(host: AlkoneCombatHost, f: Fighter): void {
  host.thrownDaggers.push({
    x: f.x + f.facing * 26,
    y: f.y - 50,
    vx: f.facing * 1260,
    vy: 0,
    facing: f.facing,
    traveled: 0,
    maxDist: 560,
    trail: [],
  });
}

export function updateAlkoneThrownDaggers(host: AlkoneCombatHost, dt: number): void {
  for (let i = host.thrownDaggers.length - 1; i >= 0; i--) {
    const td = host.thrownDaggers[i];
    const previous = { x: td.x, y: td.y };
    const stepX = td.vx * dt;
    td.x += stepX;
    td.traveled += Math.abs(stepX);
    td.trail.push({ x: td.x, y: td.y });
    if (td.trail.length > 8) td.trail.shift();

    let hitEnemy: Fighter | null = null;
    for (const e of host.targetableEnemies()) {
      if (e.state === 'death' || e.invincibleTimer > 0) continue;
      if (
        (Math.abs(e.x - td.x) < 42 && Math.abs(e.y - 48 * e.scale - td.y) < 62) ||
        segmentHitsHead(host.fighterHead(e), previous, td, 6)
      ) {
        hitEnemy = e;
        break;
      }
    }

    if (hitEnemy) {
      host.thrownDaggers.splice(i, 1);
      handleAlkoneEDaggerHit(host, hitEnemy);
      continue;
    }

    if (td.traveled >= td.maxDist || td.x < host.arenaLeft || td.x > host.arenaRight) {
      host.spawnDust(td.x, td.y, td.facing, 4);
      host.thrownDaggers.splice(i, 1);
    }
  }
}

/** Alkone E Hit -> 0.65s STUN (Boss: 25% slow 1.5s) + Blink stab + Burst 3 floating daggers in inverted triangle (▽, 5s). */
export function handleAlkoneEDaggerHit(host: AlkoneCombatHost, enemy: Fighter): void {
  const p = host.player;
  const oldX = p.x;
  const oldY = p.y - 48;
  const facing: 1 | -1 = enemy.x >= p.x ? 1 : -1;
  const destX = Math.max(host.arenaLeft + 60, Math.min(host.arenaRight - 60, enemy.x - facing * 44));
  if (host.stoneStopsBlink(p, destX, enemy.y, true)) return;

  if (enemy.state !== 'death') {
    if (enemy.isBoss || host.isEnemyHardControlImmune(enemy)) {
      enemy.slowTimer = Math.max(enemy.slowTimer, 1.5);
      host.spawnFloatingText(enemy.x, enemy.y - 122 * enemy.scale, 'CHẬM 1.5s!', 0xfda4af, 18);
    } else {
      enemy.currentAttack = null;
      enemy.pendingEnemyAttack = null;
      enemy.telegraphTimer = 0;
      enemy.state = 'stunned';
      enemy.stateTime = 0;
      enemy.stunTimer = Math.max(enemy.stunTimer, 0.65);
      host.spawnFloatingText(enemy.x, enemy.y - 122 * enemy.scale, 'STUN 0.65s!', 0xfef08a, 19);
    }
  }

  p.facing = facing;
  p.x = destX;
  p.y = enemy.y;
  p.vx = 0;
  p.vy = 0;

  host.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf43f5e, 0xfff1f2);
  host.playBlink();
  host.beginAttack(p, PLAYER_ATTACKS.alkoneBlinkStrike);

  host.triangleDaggers = [];
  host.alkoneDaggersCollected = 0;
  const cx = Math.max(host.arenaLeft + 290, Math.min(host.arenaRight - 290, enemy.x));
  const gy = host.groundY;
  const positions: Vec2[] = [
    { x: cx - 225, y: gy - 305 },
    { x: cx + 225, y: gy - 305 },
    { x: cx, y: gy - 175 },
  ];

  positions.forEach((pos, idx) => {
    host.triangleDaggers.push({
      id: host.nextEntityId(),
      x: pos.x,
      y: pos.y,
      life: 5.0,
      maxLife: 5.0,
      index: idx,
    });
    host.spawnBlinkBeam(enemy.x, enemy.y - 48, pos.x, pos.y, 0xf43f5e, 0xfef08a);
    host.spawnAuraRing(pos.x, pos.y, 0xf43f5e, 54);
  });

  host.pushEvent('air', '3 DAGGERS (▽) — JUMP TO PICK UP!');
}

export function updateAlkoneTriangleDaggers(host: AlkoneCombatHost, dt: number): void {
  const p = host.player;
  for (let i = host.triangleDaggers.length - 1; i >= 0; i--) {
    const d = host.triangleDaggers[i];
    d.life -= dt;
    if (d.life <= 0) {
      host.spawnDust(d.x, d.y, 0, 5);
      host.triangleDaggers.splice(i, 1);
      continue;
    }

    const dist = Math.hypot(p.x - d.x, p.y - 48 - d.y);
    if (dist <= 52 && host.characterId === 'alkone' && p.state !== 'death') {
      host.triangleDaggers.splice(i, 1);
      handleAlkonePickUpDagger(host, d);
      break;
    }
  }
}

export function handleAlkonePickUpDagger(host: AlkoneCombatHost, d: TriangleDagger): void {
  const p = host.player;
  host.alkoneDaggersCollected++;
  host.playBlink();
  host.spawnAuraRing(d.x, d.y, 0xfef08a, 70);

  const nearest = host.findNearestEnemy(p.x);
  if (nearest) {
    const destSide: 1 | -1 = p.x <= nearest.x ? -1 : 1;
    const destX = Math.max(
      host.arenaLeft + 60,
      Math.min(host.arenaRight - 60, nearest.x + destSide * 46)
    );
    host.spawnBlinkBeam(d.x, d.y, destX, nearest.y - 48, 0xf43f5e, 0xfef08a);
    p.x = destX;
    p.y = nearest.y;
    p.vx = 0;
    p.vy = 0;
    p.facing = nearest.x >= p.x ? 1 : -1;
    p.airComboUsed = false;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.24);
    host.spawnAfterimage(p.joints, 0xf43f5e, p.scale);
  }

  host.alkonePrimedStabTimer = 1.65;
  host.alkoneBasicStrikes = 0;
  host.alkoneOverheatPending = false;
  host.attackCooldown = 0;

  if (host.alkoneDaggersCollected >= 3) {
    const maxE = 6.0 * host.cooldownMult;
    host.skillECooldown = Math.max(0, host.skillECooldown - maxE * 0.15);
    host.playUltimateBlast();
    host.spawnXSlash(p.x, p.y - 52, p.facing, 172, p.palette, host.vfxScale, false);
    host.spawnAuraRing(p.x, p.y - 46, 0xf43f5e, 185 * host.vfxScale);
    host.spawnAuraRing(p.x, p.y - 46, 0xfef08a, 130 * host.vfxScale);
    host.shakeIntensity = Math.max(host.shakeIntensity, 18);

    if (nearest && Math.abs(nearest.x - p.x) < 220) {
      host.applyDirectDamage(p, nearest, Math.round(62 * host.effectiveDamageMult), true, false);
      nearest.burnTimer = Math.max(nearest.burnTimer, 3.0);
      if (Math.round(12 * host.effectiveDamageMult) >= nearest.burnDps) nearest.burnOwner = 'alkone';
      nearest.burnDps = Math.max(nearest.burnDps, Math.round(12 * host.effectiveDamageMult));
    }
    host.alkoneBloodEdgeTimer = 4.0;
    host.spawnFloatingText(p.x, p.y - 128, 'TRIPLE BURST! +12% ST (4s) & -15% E', 0xfef08a, 22);
    host.pushEvent('alkoneBurst', 'TRIPLE DAGGER BURST — HUYẾT NHÃN +12% ST (4s) & HUYẾT ẤN!');
  } else {
    host.spawnFloatingText(
      p.x,
      p.y - 112,
      `DAO ${host.alkoneDaggersCollected}/3 — BẤM J!`,
      0xfda4af,
      19
    );
  }
}

export function tryAlkoneBlinkToDaggerAction(host: AlkoneCombatHost): void {
  if (host.characterId !== 'alkone') return;
  const p = host.player;
  if (host.isPlayerActionLocked(p) || host.alkoneBlinkCooldown > 0) return;

  if (host.triangleDaggers.length === 0) {
    host.spawnFloatingText(p.x, p.y - 104, 'CHƯA CÓ PHI ĐAO [E]!', 0x94a3b8, 17);
    return;
  }

  let bestIdx = 0;
  let bestD = Infinity;
  for (let i = 0; i < host.triangleDaggers.length; i++) {
    const d = Math.hypot(host.triangleDaggers[i].x - p.x, host.triangleDaggers[i].y - (p.y - 48));
    if (d < bestD) {
      bestD = d;
      bestIdx = i;
    }
  }

  const chosen = host.triangleDaggers[bestIdx];
  const destY = Math.min(host.groundY, chosen.y + 40);
  if (host.stoneStopsBlink(p, chosen.x, destY, true)) return;
  host.triangleDaggers.splice(bestIdx, 1);

  const oldX = p.x;
  const oldY = p.y - 48;
  host.alkoneBlinkCooldown = 1.2 * host.effectiveCooldownMult;
  host.alkoneBasicStrikes = 0;
  host.alkoneOverheatPending = false;
  host.spawnBlinkBeam(oldX, oldY, chosen.x, chosen.y, 0xf43f5e, 0xfef08a);
  p.x = chosen.x;
  p.y = destY;
  handleAlkonePickUpDagger(host, chosen);
  host.pushEvent('alkoneBurst', 'R — TỐC BIẾN NHẶT PHI ĐAO!');
}

export function applyAlkoneBloodRageHitBonusAction(
  host: AlkoneCombatHost,
  attacker: Fighter,
  baseDmg: number
): { dmg: number; isRageCrit: boolean } {
  if (!attacker.isPlayer || host.characterId !== 'alkone' || host.alkoneBloodRageTimer <= 0) {
    return { dmg: baseDmg, isRageCrit: false };
  }
  const { nextStacks, dmg, isRageCrit, heal } = computeAlkoneBloodRageBonus(
    host.alkoneRageStacks,
    baseDmg
  );
  host.alkoneRageStacks = nextStacks;
  host.healFighter(attacker, heal);
  host.spawnFloatingText(attacker.x, attacker.y - 102, `+${heal}`, 0x4ade80, 16);
  if (nextStacks === ALKONE_RAGE_CRIT_STACKS) {
    host.pushEvent('combo', '6 RAGE — +38% ST & HÚT MÁU 9%!');
  }
  return { dmg, isRageCrit };
}
