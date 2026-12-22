import type { Fighter, FireWave, FlyingSword } from '../engineTypes';
import type { HeadHurtbox } from '../features/hurtboxes';
import { segmentHitsHead } from '../features/hurtboxes';
import type { FighterPalette, Vec2 } from '../types';

export interface RoninCombatHost {
  readonly player: Fighter;
  readonly enemies: Fighter[];
  readonly flyingSwords: FlyingSword[];
  readonly fireWaves: FireWave[];
  readonly arenaLeft: number;
  readonly arenaRight: number;
  readonly groundY: number;
  readonly phase: 'lobby' | 'playing' | 'gameover' | 'victory';
  readonly hasMousePos: boolean;
  readonly damageMult: number;
  readonly effectiveDamageMult: number;
  readonly vfxScale: number;
  roninQSwordsFired: boolean;
  roninAimingQTimer: number;
  roninQAimTarget: Vec2 | null;
  roninQPostFireTimer: number;
  roninDmgResistTimer: number;
  roninSpeedBoostTimer: number;
  shakeIntensity: number;
  screenFlashColor: number;
  screenFlashAlpha: number;
  targetZoom: number;
  getMouseWorldPos(): Vec2;
  targetableEnemies(): Fighter[];
  fighterHead(f: Fighter): HeadHurtbox;
  isFighterControlImmune(f: Fighter): boolean;
  isEnemyHardControlImmune(f: Fighter): boolean;
  applyDirectDamage(
    attacker: Fighter,
    target: Fighter,
    damage: number,
    heavy: boolean,
    isSkill: boolean
  ): void;
  healFighter(f: Fighter, amount: number): void;
  playSlash(level: number): void;
  playSkillE(): void;
  playUltimateBlast(): void;
  spawnAuraRing(x: number, y: number, color: number, radius: number): void;
  spawnImpact(
    x: number,
    y: number,
    facing: 1 | -1,
    palette: FighterPalette,
    heavy: boolean,
    scale: number
  ): void;
  spawnAirPillar(x: number, y: number, palette: FighterPalette, scale: number, isUlt: boolean): void;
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

export const RONIN_Q_SWORD_COUNT = 15;
export const RONIN_Q_ORBIT_RADIUS = 136;
export const RONIN_Q_STUN_RADIUS = 315;

export function fireRoninAimedSwordsAction(host: RoninCombatHost, targetPt: Vec2): void {
  const p = host.player;
  host.roninQSwordsFired = true;
  host.roninAimingQTimer = 0;
  host.roninQAimTarget = { x: targetPt.x, y: targetPt.y };
  host.roninQPostFireTimer = 0.56;
  if (Math.abs(targetPt.x - p.x) > 10) p.facing = targetPt.x >= p.x ? 1 : -1;
  for (let i = 0; i < host.flyingSwords.length; i++) {
    const sw = host.flyingSwords[i];
    if (sw.phase === 'summon') {
      sw.timer = 0;
      sw.launchDelay = 0.04 + i * 0.026;
    }
  }
  host.playSlash(5);
  host.spawnAuraRing(targetPt.x, targetPt.y, 0xfef08a, 95);
  host.pushEvent('ultimate', 'HẤT TAY PHÓNG 15 KIẾM THEO HƯỚNG CHỈ!');
}

export function summonRoninTenSwordsAction(host: RoninCombatHost, f: Fighter): void {
  const count = RONIN_Q_SWORD_COUNT;
  const radius = RONIN_Q_ORBIT_RADIUS;
  for (let i = 0; i < count; i++) {
    const orbitAngle = (i / count) * Math.PI * 2 - Math.PI * 0.5;
    const sx = f.x + Math.cos(orbitAngle) * radius;
    const sy = f.y - 62 + Math.sin(orbitAngle) * radius;
    host.flyingSwords.push({
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      angle: orbitAngle + Math.PI * 0.5,
      phase: 'summon',
      launchDelay: 99,
      timer: 0,
      orbitAngle,
      orbitRadius: radius,
      hitIds: new Set(),
      trail: [],
      life: 9.5,
    });
    host.spawnAuraRing(sx, sy, f.palette.slashCore, 34);
  }
  host.spawnAuraRing(f.x, f.y - 62, 0xf97316, radius + 24);
}

export function updateRoninFlyingSwords(host: RoninCombatHost, dt: number): void {
  const p = host.player;
  const manualCursor =
    host.roninQAimTarget ??
    (host.phase === 'playing' && host.hasMousePos
      ? host.getMouseWorldPos()
      : { x: p.x + p.facing * 420, y: host.groundY - 40 });

  for (let i = host.flyingSwords.length - 1; i >= 0; i--) {
    const sw = host.flyingSwords[i];
    sw.timer += dt;
    sw.life -= dt;
    if (sw.life <= 0) {
      host.flyingSwords.splice(i, 1);
      continue;
    }

    if (sw.phase === 'summon') {
      sw.orbitAngle += dt * 1.45;
      sw.x = p.x + Math.cos(sw.orbitAngle) * sw.orbitRadius;
      sw.y = p.y - 62 + Math.sin(sw.orbitAngle) * sw.orbitRadius;

      const spreadOffset = (i - 7) * 4;
      const aimAngle = Math.atan2(manualCursor.y + spreadOffset - sw.y, manualCursor.x - sw.x);
      let diff = aimAngle - sw.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      sw.angle += diff * Math.min(1, dt * 18);

      if (host.roninQSwordsFired && sw.timer >= sw.launchDelay) {
        sw.phase = 'launch';
        sw.angle = aimAngle;
        const speed = 1780;
        sw.vx = Math.cos(aimAngle) * speed;
        sw.vy = Math.sin(aimAngle) * speed;
        host.playSlash(4);
      }
    } else {
      const previous = { x: sw.x, y: sw.y };
      sw.x += sw.vx * dt;
      sw.y += sw.vy * dt;
      sw.trail.push({ x: sw.x, y: sw.y });
      if (sw.trail.length > 8) sw.trail.shift();

      for (const e of host.targetableEnemies()) {
        if (e.state === 'death' || e.invincibleTimer > 0 || sw.hitIds.has(e.id)) continue;
        if (
          (Math.abs(e.x - sw.x) < 46 && Math.abs(e.y - 48 * e.scale - sw.y) < 58) ||
          segmentHitsHead(host.fighterHead(e), previous, sw, 7)
        ) {
          sw.hitIds.add(e.id);
          if (e.isBoss) {
            e.bossControlSlowTimer = Math.max(e.bossControlSlowTimer ?? 0, 0.48);
          } else if (
            e.state !== 'knockback' &&
            !host.isFighterControlImmune(e) &&
            !host.isEnemyHardControlImmune(e)
          ) {
            e.currentAttack = null;
            e.pendingEnemyAttack = null;
            e.telegraphTimer = 0;
            e.state = 'stunned';
            e.stateTime = 0;
            e.stunTimer = Math.max(e.stunTimer, 0.48);
          }
          host.applyDirectDamage(p, e, Math.round(18 * host.damageMult), false, true);
        }
      }

      if (sw.y >= host.groundY) {
        host.spawnImpact(sw.x, host.groundY - 4, p.facing, p.palette, false, 0.75);
        host.flyingSwords.splice(i, 1);
      }
    }
  }
}

export function spawnRoninFireWavesAction(host: RoninCombatHost, f: Fighter): void {
  for (const offset of [0, 32]) {
    host.fireWaves.push({
      x: f.x + f.facing * (45 + offset),
      y: f.y - 52,
      vx: f.facing * (780 + offset * 4),
      facing: f.facing,
      radius: 74 * host.vfxScale,
      damage: Math.round(32 * host.effectiveDamageMult),
      life: 0.78,
      maxLife: 0.78,
      hitIds: new Set(),
    });
  }
  host.playSkillE();
  host.healFighter(f, 12);
  host.roninSpeedBoostTimer = 3.0;
  host.spawnFloatingText(f.x, f.y - 118, 'SONG KIẾM Ý +12 HP & +15% TỐC CHẠY!', 0xfbbf24, 19);
}

export function updateRoninFireWaves(host: RoninCombatHost, dt: number): void {
  const p = host.player;
  for (let i = host.fireWaves.length - 1; i >= 0; i--) {
    const fw = host.fireWaves[i];
    const previous = { x: fw.x, y: fw.y };
    fw.life -= dt;
    fw.x += fw.vx * dt;
    for (const e of host.targetableEnemies()) {
      if (e.state === 'death' || e.invincibleTimer > 0 || fw.hitIds.has(e.id)) continue;
      if (
        (Math.abs(e.x - fw.x) < fw.radius * 0.85 &&
          Math.abs(e.y - 48 * e.scale - fw.y) < fw.radius * 1.1) ||
        segmentHitsHead(host.fighterHead(e), previous, fw, fw.radius * 0.65)
      ) {
        fw.hitIds.add(e.id);
        host.applyDirectDamage(p, e, fw.damage, true, false);
      }
    }
    if (fw.life <= 0 || fw.x < host.arenaLeft || fw.x > host.arenaRight) {
      host.fireWaves.splice(i, 1);
    }
  }
}

/** Ronin Q Ground/Platform Landing: 5m (~310px) 2.0s Stun + 3.0s 20% Damage Reduction! */
export function triggerRoninQLandingStunAction(host: RoninCombatHost, f: Fighter): void {
  f.roninSlamTriggered = true;
  const vfxScale = host.vfxScale;
  const impactY = f.y;
  host.roninDmgResistTimer = 3.0;

  host.playUltimateBlast();
  host.spawnAirPillar(f.x, impactY, f.palette, vfxScale, true);
  host.spawnGroundExplosion(f.x, impactY, f.facing, f.palette, true, vfxScale);
  host.spawnAuraRing(f.x, impactY, 0xfef08a, RONIN_Q_STUN_RADIUS);
  host.shakeIntensity = Math.max(host.shakeIntensity, 24);
  host.screenFlashColor = 0xffedd5;
  host.screenFlashAlpha = 0.32;
  host.targetZoom = 1;

  for (const e of host.enemies) {
    if (e.state === 'death') continue;
    if (Math.abs(e.x - f.x) <= RONIN_Q_STUN_RADIUS && Math.abs(e.y - impactY) <= 185) {
      if (!e.isBoss) {
        e.currentAttack = null;
        e.pendingEnemyAttack = null;
        e.telegraphTimer = 0;
        e.state = 'stunned';
        e.stateTime = 0;
        e.stunTimer = 2.0;
      } else {
        e.slowTimer = Math.max(e.slowTimer, 2.0);
      }
      e.guardHp = 0;
      e.blockCooldown = 2.5;
      host.applyDirectDamage(f, e, Math.round(40 * host.damageMult), true, true);
      host.spawnFloatingText(
        e.x,
        e.y - 124 * e.scale,
        e.isBoss ? 'PHÁ GIÁP!' : 'STUNNED 2s!',
        0xfef08a,
        21
      );
    }
  }
}
