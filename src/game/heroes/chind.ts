import type { AttackSpec } from '../attacks';
import { PLAYER_ATTACKS } from '../attacks';
import type { Fighter, SakuraPetal } from '../engineTypes';
import { ARENA_CENTER_X, CHIND_E_RANGE_PX, MIN_AIR_Y } from '../engineTypes';
import { battleRandom } from '../features/duelRandom';
import type { HeadHurtbox } from '../features/hurtboxes';
import { segmentDistance, segmentHitsHead } from '../features/hurtboxes';
import type { ChindBlossomDashState } from '../features/legacyHeroReset';
import type { CharacterId, FighterPalette, Vec2 } from '../types';
import type { ChinDMarkEnemy } from './chindMarks';

export interface ChindCombatHost {
  readonly characterId: CharacterId;
  readonly phase: 'lobby' | 'playing' | 'gameover' | 'victory';
  readonly player: Fighter;
  readonly enemies: Fighter[];
  sakuraPetals: SakuraPetal[];
  readonly arenaLeft: number;
  readonly arenaRight: number;
  readonly groundY: number;
  readonly clock: number;
  readonly hasMousePos: boolean;
  readonly effectiveDamageMult: number;
  readonly effectiveDurationMult: number;
  readonly effectiveCooldownMult: number;
  readonly vfxScale: number;
  chindRadarPhase: number;
  chindAimTimer: number;
  chindLockedAngle: number;
  chindFireEndX: number;
  chindFireEndY: number;
  chindFireChainTimer: number;
  chindSubstituteTimer: number;
  chindPetalSlashPendingRetreat: boolean;
  chindPetalSlashHitAny: boolean;
  chindPetalRecallActive: boolean;
  chindBlossomDash: ChindBlossomDashState | null;
  chindGrabCooldown: number;
  chindGrabbedEnemy: Fighter | null;
  dodgeCooldown: number;
  shakeIntensity: number;
  screenFlashColor: number;
  screenFlashAlpha: number;
  nextEntityId(): number;
  getMoveInput(): 1 | -1 | 0;
  getMouseWorldPos(): Vec2;
  targetableEnemies(): Fighter[];
  findNearestEnemy(x: number): Fighter | null;
  fighterHead(f: Fighter): HeadHurtbox;
  isPlayerActionLocked(f: Fighter): boolean;
  isFighterControlImmune(f: Fighter): boolean;
  isEnemyHardControlImmune(f: Fighter): boolean;
  stoneStopsBlink(f: Fighter, destX: number, destY: number, notify: boolean): boolean;
  recordPendingBlinkPath(x1: number, y1: number, x2: number, y2: number): void;
  pathCrossesAnyEnemy(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    enemies: ChinDMarkEnemy[]
  ): boolean;
  beginAttack(f: Fighter, spec: AttackSpec, facing?: 1 | -1): void;
  applyDirectDamage(
    attacker: Fighter,
    target: Fighter,
    damage: number,
    heavy: boolean,
    isSkill: boolean
  ): void;
  emitHud(force: boolean): void;
  playFireSpear(): void;
  playSakuraBurst(): void;
  playBlink(): void;
  playDash(heavy: boolean): void;
  spawnBlinkBeam(x1: number, y1: number, x2: number, y2: number, outer: number, core: number): void;
  spawnAuraRing(x: number, y: number, color: number, radius: number): void;
  spawnGroundExplosion(
    x: number,
    y: number,
    facing: 1 | -1,
    palette: FighterPalette,
    heavy: boolean,
    scale: number
  ): void;
  spawnFloatingText(x: number, y: number, text: string, color: number, size: number): void;
  pushEvent(kind: string, label: string): void;
}

/** Pure continuous radar sweep between -0.82 rad and +0.46 rad (zero aim-assist). */
export function computeChindRadarAngle(radarPhase: number): number {
  const mid = -0.18;
  const amp = 0.64;
  return mid + Math.sin(radarPhase) * amp;
}

/** Counts petals within active combat range (290px) of anchorX. */
export function countNearbySakuraPetalsFromList(
  petals: readonly SakuraPetal[],
  anchorX: number,
  radius = 290
): number {
  let count = 0;
  for (const pt of petals) {
    if (Math.abs(pt.x - anchorX) <= radius) count++;
  }
  return count;
}

/** Finds a safe airborne/distant petal strictly inside active combat radius (~110..290px). */
export function findSafeSakuraPetalFromList(
  petals: readonly SakuraPetal[],
  fightX: number,
  livingEnemies: ReadonlyArray<{ x: number; y: number }>,
  groundY: number
): SakuraPetal | null {
  if (petals.length === 0) return null;

  let best: SakuraPetal | null = null;
  let bestScore = -Infinity;
  for (const pt of petals) {
    const distFromFight = Math.abs(pt.x - fightX);
    if (distFromFight > 290) continue;
    let minEnemyDist = 300;
    for (const e of livingEnemies) {
      const d = Math.hypot(pt.x - e.x, pt.y - (e.y - 48));
      if (d < minEnemyDist) minEnemyDist = d;
    }
    const idealDistPenalty = Math.abs(minEnemyDist - 185) * 0.8;
    const heightBonus = Math.max(0, groundY - pt.y) * 0.25;
    const score = 300 - idealDistPenalty + heightBonus;
    if (score > bestScore) {
      bestScore = score;
      best = pt;
    }
  }

  if (!best) {
    let closest = petals[0];
    let closestD = Infinity;
    for (const pt of petals) {
      const d = Math.abs(pt.x - fightX);
      if (d < closestD) {
        closestD = d;
        closest = pt;
      }
    }
    return closest;
  }
  return best;
}

export function fireChindSpearEAction(host: ChindCombatHost): void {
  const p = host.player;
  host.chindAimTimer = 0;
  host.chindLockedAngle = computeChindRadarAngle(host.chindRadarPhase);
  host.beginAttack(p, PLAYER_ATTACKS.chindFireE, p.facing);
  host.playFireSpear();

  const originX = p.x + p.facing * 18;
  const originY = p.y - 52;
  const worldAngle = p.facing === 1 ? host.chindLockedAngle : Math.PI - host.chindLockedAngle;
  const rangePx = CHIND_E_RANGE_PX;
  const dirX = Math.cos(worldAngle);
  const dirY = Math.sin(worldAngle);
  const endX = Math.max(
    host.arenaLeft + 20,
    Math.min(host.arenaRight - 20, originX + dirX * rangePx)
  );
  const endY = Math.min(host.groundY - 6, originY + dirY * rangePx);

  host.chindFireEndX = endX;
  host.chindFireEndY = endY;
  host.chindFireChainTimer = 0.42;

  host.spawnBlinkBeam(originX, originY, endX, endY, 0xf97316, 0xfef08a);
  host.shakeIntensity = Math.max(host.shakeIntensity, 20);
  host.screenFlashColor = 0xffedd5;
  host.screenFlashAlpha = 0.24;

  const baseBurst = Math.round(58 * 2.2 * host.effectiveDamageMult);
  let hitCount = 0;
  for (const e of host.targetableEnemies()) {
    if (e.state === 'death' || e.invincibleTimer > 0) continue;
    const from = { x: originX, y: originY };
    const to = { x: endX, y: endY };
    if (
      segmentDistance({ x: e.x, y: e.y - 48 * e.scale }, from, to) <= 58 ||
      segmentHitsHead(host.fighterHead(e), from, to, 12)
    ) {
      hitCount++;
      if (e.isBoss) {
        e.bossControlSlowTimer = Math.max(e.bossControlSlowTimer ?? 0, 0.85);
      } else if (!host.isFighterControlImmune(e)) {
        e.currentAttack = null;
        e.pendingEnemyAttack = null;
        e.telegraphTimer = 0;
        e.guardHp = 0;
        e.blockCooldown = 3.0;
        e.state = 'impaled';
        e.stateTime = 0;
        e.impaleTimer = 0.85 * host.effectiveDurationMult;
        e.vx = dirX * 360;
        e.vy = -170;
      }
      host.applyDirectDamage(p, e, baseBurst, true, true);
      host.spawnGroundExplosion(e.x, host.groundY, p.facing, p.palette, false, host.vfxScale);
      host.spawnFloatingText(e.x, e.y - 128 * e.scale, 'IMPALED! +120%', 0xfef08a, 24);
    }
  }

  if (hitCount >= 2) {
    host.pushEvent('chind', `MULTI-IMPALE x${hitCount} (+120% BURST)!`);
  } else if (hitCount === 0) {
    host.spawnFloatingText(p.x, p.y - 108, 'SPEAR MISSED!', 0x94a3b8, 19);
  }
}

export function triggerChindSakuraShatterAction(host: ChindCombatHost): void {
  const p = host.player;
  host.chindSubstituteTimer = 0;
  host.playSakuraBurst();
  host.playBlink();

  const oldX = p.x;
  const oldY = p.y - 48;
  host.spawnAuraRing(oldX, oldY, 0xf472b6, 175);

  const nearest = host.findNearestEnemy(p.x);
  let safeX = p.x - p.facing * 240;
  if (nearest) {
    const awayDir: 1 | -1 = p.x >= nearest.x ? 1 : -1;
    safeX = nearest.x + awayDir * 280;
  }
  const destX = Math.max(host.arenaLeft + 90, Math.min(host.arenaRight - 90, safeX));
  if (!host.stoneStopsBlink(p, destX, host.groundY, true)) {
    p.x = destX;
    p.y = host.groundY;
  }
  p.vx = 0;
  p.vy = 0;
  if (nearest) p.facing = nearest.x >= p.x ? 1 : -1;
  p.invincibleTimer = 0.65;
  p.currentAttack = null;
  p.state = 'idle';

  host.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
  host.screenFlashColor = 0xfce7f3;
  host.screenFlashAlpha = 0.28;

  host.sakuraPetals = [];
  const fallRateMult = 1 / host.effectiveDurationMult;
  const totalPetals = 34;
  const mapSpan = host.arenaRight - host.arenaLeft - 140;
  const spacing = mapSpan / totalPetals;
  for (let i = 0; i < totalPetals; i++) {
    const baseX = host.arenaLeft + 70 + i * spacing;
    const px = Math.max(
      host.arenaLeft + 60,
      Math.min(host.arenaRight - 60, baseX + (battleRandom() - 0.5) * spacing * 0.85)
    );
    const py = host.groundY - 120 - battleRandom() * 340;
    host.sakuraPetals.push({
      id: host.nextEntityId(),
      x: px,
      y: py,
      vx: (battleRandom() - 0.5) * 20,
      vy: (15 + battleRandom() * 17) * fallRateMult,
      rot: battleRandom() * Math.PI * 2,
      vRot: (battleRandom() - 0.5) * 3.8,
      size: 5 + battleRandom() * 3.2,
      swayPhase: battleRandom() * Math.PI * 2,
    });
  }

  host.pushEvent('chind', 'HOA ANH ĐÀO 100M — CLICK BIẾN CHÉM!');
}

export function performChindPetalBlinkSlashAction(host: ChindCombatHost, clickWorld?: Vec2): void {
  const p = host.player;
  if (host.sakuraPetals.length === 0) return;

  const oldX = p.x;
  const oldY = p.y - 48;

  let targetX: number;
  let targetY: number;
  if (clickWorld) {
    targetX = clickWorld.x;
    targetY = Math.min(host.groundY, Math.max(MIN_AIR_Y + 35, clickWorld.y + 38));
  } else if (host.phase === 'playing' && host.hasMousePos) {
    const m = host.getMouseWorldPos();
    targetX = m.x;
    targetY = Math.min(host.groundY, Math.max(MIN_AIR_Y + 35, m.y + 38));
  } else {
    const nearest = host.findNearestEnemy(p.x);
    targetX = nearest ? nearest.x - p.facing * 42 : p.x + p.facing * 180;
    targetY = nearest ? nearest.y : host.groundY;
  }

  const combatAnchor = host.findNearestEnemy(p.x);
  const anchorX = combatAnchor ? combatAnchor.x : p.x;
  const maxCombatBlink = 320;
  if (Math.abs(targetX - anchorX) > maxCombatBlink) {
    targetX = anchorX + Math.sign(targetX - anchorX) * maxCombatBlink;
  }

  const clampedX = Math.max(host.arenaLeft + 55, Math.min(host.arenaRight - 55, targetX));
  const destY = targetY;
  if (host.stoneStopsBlink(p, clampedX, destY, true)) return;

  const directEnemyAtDest = host.enemies.some(
    (e) => e.state !== 'death' && Math.hypot(e.x - clampedX, e.y - 48 - (destY - 48)) <= 86
  );
  const markEnemies: ChinDMarkEnemy[] = host.enemies.map((e) => ({
    id: e.id,
    x: e.x,
    y: e.y,
    hp: e.hp,
    maxHp: e.maxHp,
    isBoss: e.isBoss,
    isDummy: e.isDummy,
    state: e.state,
    combatWeakenTimer: e.combatWeakenTimer,
  }));

  host.recordPendingBlinkPath(oldX, oldY, clampedX, destY - 48);

  if (!directEnemyAtDest && host.pathCrossesAnyEnemy(oldX, oldY, clampedX, destY - 48, markEnemies)) {
    p.facing = clampedX >= oldX ? 1 : -1;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.26);
    host.chindBlossomDash = {
      startX: p.x,
      startY: p.y,
      destX: clampedX,
      destY,
      timer: 0,
      duration: 0.22,
    };
    host.spawnBlinkBeam(oldX, oldY, clampedX, destY - 48, 0xf472b6, 0xfdf2f8);
    host.playDash(true);
    return;
  }

  p.x = clampedX;
  p.y = destY;
  p.vx = 0;
  p.vy = 0;
  const nearest = host.findNearestEnemy(p.x);
  if (nearest) p.facing = nearest.x >= p.x ? 1 : -1;
  else p.facing = clampedX >= oldX ? 1 : -1;
  p.invincibleTimer = Math.max(p.invincibleTimer, 0.14);

  host.chindPetalSlashPendingRetreat = true;
  host.chindPetalSlashHitAny = false;

  host.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
  host.spawnAuraRing(p.x, p.y - 48, 0xf472b6, 68);
  host.playBlink();
  host.beginAttack(p, PLAYER_ATTACKS.chindPetalSlash);
}

export function performChindPetalBlinkToPetalAction(host: ChindCombatHost, clickWorld?: Vec2): void {
  const p = host.player;
  if (host.sakuraPetals.length === 0 || host.dodgeCooldown > 0) return;
  if (p.state === 'death' || p.state === 'stunned' || p.state === 'knockback' || p.state === 'getup') return;

  const candidates = host.sakuraPetals.filter(
    (pt) => Math.hypot(pt.x - p.x, pt.y - (p.y - 48)) >= 90
  );
  let chosen: SakuraPetal | null = null;
  if (candidates.length > 0 && clickWorld) {
    let bestScore = Infinity;
    for (const pt of candidates) {
      const dCursor = Math.hypot(pt.x - clickWorld.x, pt.y - clickWorld.y);
      if (dCursor < bestScore) {
        bestScore = dCursor;
        chosen = pt;
      }
    }
  }
  if (!chosen) {
    const living = host.enemies.filter((e) => e.state !== 'death');
    const anchorEnemy = host.findNearestEnemy(p.x);
    chosen = findSafeSakuraPetalFromList(
      host.sakuraPetals,
      anchorEnemy ? anchorEnemy.x : p.x,
      living,
      host.groundY
    );
  }
  if (!chosen) return;

  const destX = Math.max(host.arenaLeft + 55, Math.min(host.arenaRight - 55, chosen.x));
  const destY = Math.min(host.groundY, Math.max(MIN_AIR_Y + 35, chosen.y + 42));
  if (host.stoneStopsBlink(p, destX, destY, true)) return;
  const oldX = p.x;
  const oldY = p.y - 48;
  p.currentAttack = null;
  p.bufferedAttack = false;
  p.x = destX;
  p.y = destY;
  p.vx = 0;
  p.vy = -30;
  p.state = p.y < host.groundY - 12 ? 'fall' : 'idle';
  p.invincibleTimer = Math.max(p.invincibleTimer, 0.24);
  host.dodgeCooldown = 0.18;
  const nearest = host.findNearestEnemy(p.x);
  if (nearest) p.facing = nearest.x >= p.x ? 1 : -1;

  host.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
  host.spawnAuraRing(chosen.x, chosen.y, 0xfdf2f8, 56);
  host.playBlink();
}

export function tryChindGrabThrowAction(host: ChindCombatHost): void {
  if (host.characterId !== 'chind') return;
  const p = host.player;
  if (host.isPlayerActionLocked(p) || host.chindGrabCooldown > 0) return;

  let target: Fighter | null = null;
  let bestD = 155;
  for (const e of host.targetableEnemies()) {
    if (
      e.hp <= 0 ||
      e.killed ||
      e.state === 'death' ||
      e.state === 'grabbed' ||
      host.isFighterControlImmune(e) ||
      host.isEnemyHardControlImmune(e)
    ) {
      continue;
    }
    const d = Math.abs(e.x - p.x);
    if (d < bestD && Math.abs(e.y - p.y) < 110) {
      bestD = d;
      target = e;
    }
  }

  if (!target) {
    host.spawnFloatingText(p.x, p.y - 104, 'QUÁ XA ĐỂ BÊ [R]!', 0x94a3b8, 17);
    return;
  }

  const moveDir = host.getMoveInput();
  if (moveDir !== 0) p.facing = moveDir;
  else p.facing = target.x >= p.x ? 1 : -1;

  host.chindGrabCooldown = 2.4 * host.effectiveCooldownMult;
  host.chindGrabbedEnemy = target;
  target.currentAttack = null;
  target.pendingEnemyAttack = null;
  target.telegraphTimer = 0;
  target.state = 'grabbed';
  target.stateTime = 0;
  target.thrownHitIds.clear();

  host.beginAttack(p, PLAYER_ATTACKS.chindGrabThrow);
  host.spawnFloatingText(p.x, p.y - 122, 'GRAB & THROW!', 0xf472b6, 20);
}

export function toggleChindPetalRecallAction(host: ChindCombatHost): void {
  if (host.characterId !== 'chind') return;
  const p = host.player;
  if (host.sakuraPetals.length === 0) {
    host.chindPetalRecallActive = false;
    host.spawnFloatingText(p.x, p.y - 104, 'CHƯA CÓ HOA [Q]!', 0x94a3b8, 17);
    return;
  }
  host.chindPetalRecallActive = !host.chindPetalRecallActive;
  if (host.chindPetalRecallActive) {
    host.playSakuraBurst();
    host.spawnAuraRing(p.x, p.y - 48, 0xf472b6, 130);
    host.spawnFloatingText(p.x, p.y - 118, 'F — GỌI HOA BAY VỀ!', 0xfbcfe8, 21);
    host.pushEvent('chind', 'GỌI HOA ANH ĐÀO BAY VỀ VÙNG CHIẾN!');
  } else {
    host.spawnFloatingText(p.x, p.y - 118, 'F — HỦY GỌI HOA (AN TOÀN)', 0x94a3b8, 19);
  }
  host.emitHud(true);
}

export function updateChindSakuraPetals(host: ChindCombatHost, dt: number): void {
  if (host.sakuraPetals.length === 0) {
    host.chindPetalRecallActive = false;
    return;
  }

  const nearest = host.player ? host.findNearestEnemy(host.player.x) : null;
  const anchorX = nearest ? nearest.x : host.player?.x ?? ARENA_CENTER_X;
  const nearbyCount = countNearbySakuraPetalsFromList(host.sakuraPetals, anchorX);
  const pullIntoCombat = host.chindPetalRecallActive && nearbyCount < 8;

  for (let i = host.sakuraPetals.length - 1; i >= 0; i--) {
    const pt = host.sakuraPetals[i];
    const dxToCombat = anchorX - pt.x;
    const distX = Math.abs(dxToCombat);

    if (pullIntoCombat && distX > 180) {
      const pullSpeed = Math.min(540, 290 + distX * 0.22);
      const dir = Math.sign(dxToCombat);
      pt.x += dir * pullSpeed * dt;
      const targetY = host.groundY - 195 + Math.sin(host.clock * 4 + pt.swayPhase) * 60;
      pt.y += (targetY - pt.y) * Math.min(1, dt * 2.4);
      pt.rot += pt.vRot * 2.4 * dt;
    } else {
      pt.x += (pt.vx + Math.sin(host.clock * 2.6 + pt.swayPhase) * 26) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
    }
    if (pt.y >= host.groundY - 3) {
      host.sakuraPetals.splice(i, 1);
    }
  }

  if (host.sakuraPetals.length === 0) {
    host.chindPetalRecallActive = false;
  }
}
