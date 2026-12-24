import { gearAttackSpeedMultiplier } from './gearOnHitControl';
import { Graphics } from 'pixi.js';
import { AttackSpec, ENEMY_ATTACKS } from '../attacks';
import { Fighter, MIN_AIR_Y } from '../engineTypes';
import { TelegraphKind } from '../types';
import { PVE_BALANCE, resistSlow } from './pveBalance';
import { DEFAULT_SMART_PROFILE, EnemySmartProfile } from './enemySmartAi';
import { EnemyHazardsManager } from './enemiesAndBosses';

export const SKY_STALKER_TELEGRAPH_SEC = 0.68;
export const SKY_STALKER_LOCK_FREEZE_AT = 0.26; // final 0.26s locks aim line so player can dodge cleanly
export const SKY_STALKER_DIVE_SPEED = 740;
export const SKY_STALKER_DIVE_DURATION = 0.38;
export const SKY_STALKER_RECOVER_DURATION = 0.56;

export interface FlyingEnemyAiContext {
  enemy: Fighter;
  player: Fighter;
  dt: number;
  wave?: number;
  arenaLeft: number;
  arenaRight: number;
  groundY: number;
  denraiStealthActive: boolean;
  aetherStormActive: boolean;
  smartProfile?: EnemySmartProfile;
  hazards?: EnemyHazardsManager;
  beginAttack: (f: Fighter, spec: AttackSpec) => void;
  queueTelegraphedAttack?: (
    f: Fighter,
    spec: AttackSpec,
    kind: TelegraphKind,
    duration: number,
    followups?: number
  ) => void;
  spawnBlinkBeam?: (x1: number, y1: number, x2: number, y2: number, outer: number, core: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  playTelegraphSound: () => void;
  playDashSound: () => void;
}

export function isFlyingArchetype(archetype: Fighter['archetype']): boolean {
  return archetype === 'sky_stalker' || archetype === 'rift_stalker' || archetype === 'boss_daritod';
}

function updateDaritodBossAI(ctx: FlyingEnemyAiContext): void {
  const { enemy: e, player, dt, arenaLeft, arenaRight, groundY, hazards } = ctx;
  const smart = ctx.smartProfile ?? DEFAULT_SMART_PROFILE;
  const wave = Math.max(8, ctx.wave ?? 12);

  if (
    e.state === 'death' ||
    e.killed ||
    e.state === 'stunned' ||
    e.state === 'knockback' ||
    e.state === 'hit' ||
    e.state === 'impaled' ||
    e.state === 'grabbed' ||
    e.state === 'thrown' ||
    e.staggerTimer > 0
  ) {
    if (e.flyPhase === 'telegraph') {
      e.flyPhase = 'recover';
      e.flyTimer = 0.32;
    }
    return;
  }

  // Thick, hard-to-break Guard: Daritod rapidly rebuilds posture when unpressured
  if (!e.currentAttack && !e.pendingEnemyAttack && e.guardRegenDelay <= 0 && e.guardHp < e.maxGuardHp) {
    e.guardHp = Math.min(e.maxGuardHp, e.guardHp + 20 * dt);
  }

  if (!e.flyPhase) {
    e.flyPhase = 'chase';
    e.flyTimer = 0;
    e.flyCooldown = 0.9;
    e.flyFlankSide = e.x >= player.x ? 1 : -1;
  }

  if (ctx.denraiStealthActive) {
    e.vx *= Math.pow(0.88, dt * 60);
    e.vy = (Math.sin(e.animClock * 2.8) * 26 - e.vy) * Math.min(1, dt * 6);
    e.state = 'idle';
    return;
  }

  // Pending telegraphed melee / Ulti attack execution
  if (e.pendingEnemyAttack) {
    e.vx *= Math.pow(0.82, dt * 60);
    e.vy *= Math.pow(0.82, dt * 60);
    e.facing = player.x >= e.x ? 1 : -1;
    if (e.telegraphTimer <= 0) {
      const atk = e.pendingEnemyAttack;
      e.pendingEnemyAttack = null;
      if (atk.state === 'daritodUlti1' || atk.state === 'daritodUlti2') {
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        e.vx = (dx / len) * (atk.state === 'daritodUlti2' ? 760 : 560);
        e.vy = (dy / len) * (atk.state === 'daritodUlti2' ? 520 : 320);
      }
      ctx.beginAttack(e, atk);
      ctx.playDashSound();
    }
    return;
  }

  if (e.currentAttack) {
    // Allow Daritod to hover smoothly while executing mid-air combos
    e.vy *= Math.pow(0.86, dt * 60);
    return;
  }

  const hpRatio = e.hp / Math.max(1, e.maxHp);
  const phase2 = hpRatio <= 0.55;
  const slowMult = (e.slowTimer > 0 ? resistSlow(0.75) : 1.0) * PVE_BALANCE.moveSpeed;
  const dx = player.x - e.x;
  const distX = Math.abs(dx);
  const dy = player.y - e.y;
  const dist2D = Math.hypot(dx, dy);

  e.specialCooldown -= dt * PVE_BALANCE.attackSpeed * smart.specialCooldownRate * (phase2 ? 1.22 : 1.0);
  e.flyCooldown = Math.max(
    0,
    (e.flyCooldown ?? 0.8) - dt * PVE_BALANCE.attackSpeed * smart.specialCooldownRate * gearAttackSpeedMultiplier(e)
  );

  // Reactive Aerial Guard when player swings close — makes his Guard genuinely hard to break
  if (
    player.currentAttack &&
    dist2D < 180 &&
    e.blockCooldown <= 0 &&
    e.guardHp > 35 &&
    Math.random() < dt * 4.4 * e.enemyBlockChance
  ) {
    e.state = 'block';
    e.stateTime = 0;
    e.stateDuration = 0.54;
    e.vx *= 0.25;
    e.vy *= 0.25;
    return;
  }

  // Hover & Orbit flight control (flies gracefully above or level with the player)
  const hoverBob = Math.sin(e.animClock * 3.4) * 18;
  const preferredDist = phase2 ? 175 : 220;
  const preferredAltOffset = distX < 185 ? 28 : 118;
  const targetX = Math.max(
    arenaLeft + 110,
    Math.min(arenaRight - 110, player.x + (e.flyFlankSide ?? 1) * preferredDist)
  );
  const targetY = Math.max(
    MIN_AIR_Y + 58,
    Math.min(groundY - 12, player.y - preferredAltOffset + hoverBob)
  );

  const maxH = (phase2 ? 395 : 345) * slowMult;
  const maxV = (phase2 ? 310 : 265) * slowMult;
  e.vx += (Math.max(-maxH, Math.min(maxH, (targetX - e.x) * 2.5)) - e.vx) * Math.min(1, dt * 7.2);
  e.vy += (Math.max(-maxV, Math.min(maxV, (targetY - e.y) * 3.2)) - e.vy) * Math.min(1, dt * 7.2);
  e.facing = (dx >= 0 ? 1 : -1) as 1 | -1;
  e.state = Math.abs(e.vx) > 50 ? 'run' : 'idle';

  if (player.state === 'death') return;

  // 1. ULTI 1 / ULTI 2 / RANGED VOLLEY via Hazards Manager
  if (e.specialCooldown <= 0 && hazards) {
    const roll = Math.random();
    const useUlti2 = phase2 && roll < 0.42;
    const useUlti1 = !useUlti2 && roll < 0.72;
    const fired = hazards.tryExecuteSpecialAI(
      e.id,
      'boss_daritod',
      e.x,
      e.y,
      e.facing,
      hpRatio,
      player.x,
      player.y,
      groundY,
      wave,
      (text, color) => ctx.spawnFloatingText(e.x, e.y - 132, text, color, 19)
    );
    if (fired) {
      if (useUlti2 && ctx.queueTelegraphedAttack) {
        ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.daritodUlti2, 'unblockable', 0.62, 1);
      } else if (useUlti1 && ctx.queueTelegraphedAttack) {
        ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.daritodUlti1, 'unblockable', 0.56, 1);
      } else {
        ctx.beginAttack(e, ENEMY_ATTACKS.daritodRangedVolley);
      }
      e.specialCooldown = phase2 ? 2.55 : 3.45;
      e.flyFlankSide = ((e.flyFlankSide ?? 1) * -1) as 1 | -1;
      return;
    }
  }

  // 2. BLINK-CLOSE COMPLEX MELEE COMBO (3–5 hit chains with crisp Gold ✦ & Red ⚠ telegraphs!)
  if (e.flyCooldown <= 0 && ctx.queueTelegraphedAttack) {
    if (distX > 180 && distX <= 520) {
      // Pitch-black void blink straight into melee range
      const blinkSide: 1 | -1 = Math.random() < 0.55 ? ((player.facing * -1) as 1 | -1) : player.facing;
      const destX = Math.max(arenaLeft + 85, Math.min(arenaRight - 85, player.x + blinkSide * 108));
      const destY = Math.max(MIN_AIR_Y + 62, Math.min(groundY, player.y - 16));
      ctx.spawnBlinkBeam?.(e.x, e.y - 54, destX, destY - 54, 0xf8fafc, 0x000000);
      e.x = destX;
      e.y = destY;
      e.facing = player.x >= e.x ? 1 : -1;
    }
    const comboRoll = Math.random();
    if (comboRoll < 0.42) {
      // Gold Parryable opener -> 2-to-3 follow-up chain!
      ctx.spawnFloatingText(e.x, e.y - 124, '✦ HẮC LIÊN TRẢM!', 0xfacc15, 17);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.daritodCombo1, 'parryable', 0.44, phase2 ? 3 : 2);
    } else if (comboRoll < 0.76) {
      // Spinning void slash -> follow-up chain
      ctx.spawnFloatingText(e.x, e.y - 124, '✦ VÔ SẮC XOÁY KIẾM!', 0xfacc15, 17);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.daritodCombo2, 'parryable', 0.46, phase2 ? 2 : 1);
    } else {
      // Perilous Unblockable armor-piercing execution!
      ctx.spawnFloatingText(e.x, e.y - 126, '⚠ ĐOẠN HƯ TRẢM!', 0xef4444, 18);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.daritodCombo3, 'unblockable', 0.56, 0);
    }
    ctx.playTelegraphSound();
    e.flyCooldown = phase2 ? 1.15 : 1.55;
    e.flyFlankSide = ((e.flyFlankSide ?? 1) * -1) as 1 | -1;
  }
}

/**
 * Updates 2D flight pursuit, unmistakable lock-on dive telegraph, high-speed dive strike,
 * and smooth aerial climb-out recovery for `sky_stalker`, `rift_stalker`, and flying Boss `boss_daritod`.
 */
export function updateFlyingEnemyAI(ctx: FlyingEnemyAiContext): void {
  const { enemy: e, player, dt, arenaLeft, arenaRight, groundY } = ctx;
  if (e.archetype === 'boss_daritod') {
    updateDaritodBossAI(ctx);
    return;
  }

  const smart = ctx.smartProfile ?? DEFAULT_SMART_PROFILE;
  const isRift = e.archetype === 'rift_stalker';

  if (
    e.state === 'death' ||
    e.killed ||
    e.state === 'stunned' ||
    e.state === 'knockback' ||
    e.state === 'hit' ||
    e.state === 'impaled' ||
    e.state === 'grabbed' ||
    e.state === 'thrown' ||
    e.staggerTimer > 0
  ) {
    // Cancel active telegraph if stunned or knocked out of the sky!
    if (e.flyPhase === 'telegraph') {
      e.flyPhase = 'recover';
      e.flyTimer = 0.42;
    }
    return;
  }

  // Initialize flying state lazily
  if (!e.flyPhase) {
    e.flyPhase = 'chase';
    e.flyTimer = 0;
    e.flyCooldown = 1.05 + Math.random() * 0.65;
    e.flyFlankSide = e.x >= player.x ? 1 : -1;
  }

  // Lose aggro gently during Denrai stealth
  if (ctx.denraiStealthActive) {
    e.vx *= Math.pow(0.88, dt * 60);
    e.vy = (Math.sin(e.animClock * 3.2) * 32 - e.vy) * Math.min(1, dt * 6);
    e.state = 'idle';
    e.flyPhase = 'chase';
    return;
  }

  const slowMult = (e.slowTimer > 0 ? resistSlow(0.6) : 1.0) * (e.combatWeakenTimer > 0 ? resistSlow(0.7) : 1.0) * PVE_BALANCE.moveSpeed;
  const dx = player.x - e.x;
  const distX = Math.abs(dx);
  const dy = player.y - e.y;
  const dist2D = Math.hypot(dx, dy);

  // Respect Aether protective storm dome by orbiting outside it
  if (ctx.aetherStormActive && distX < 310) {
    const away: 1 | -1 = e.x >= player.x ? 1 : -1;
    e.facing = away;
    e.vx += (away * 320 * slowMult - e.vx) * Math.min(1, dt * 8);
    const safeY = Math.max(MIN_AIR_Y + 54, groundY - 210);
    e.vy += ((safeY - e.y) * 3.2 - e.vy) * Math.min(1, dt * 7);
    e.flyPhase = 'chase';
    e.state = 'run';
    return;
  }

  if (e.flyPhase === 'telegraph') {
    e.flyTimer = Math.max(0, (e.flyTimer ?? 0) - dt);
    e.vx *= Math.pow(0.82, dt * 60);
    e.vy *= Math.pow(0.82, dt * 60);

    if (e.flyTimer > SKY_STALKER_LOCK_FREEZE_AT) {
      const leadX = Math.max(-140, Math.min(140, player.vx * smart.aerialLeadSeconds));
      e.flyLockX = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, player.x + leadX));
      e.flyLockY = Math.max(MIN_AIR_Y + 40, player.y - 34);
      e.facing = (e.flyLockX >= e.x ? 1 : -1) as 1 | -1;
    }

    e.state = 'idle';

    if (e.flyTimer <= 0) {
      const tx = e.flyLockX ?? player.x;
      const ty = e.flyLockY ?? (player.y - 34);
      const ldx = tx - e.x;
      const ldy = ty - (e.y - 42);
      const len = Math.max(1, Math.hypot(ldx, ldy));
      const spd = (isRift ? SKY_STALKER_DIVE_SPEED * 1.14 : SKY_STALKER_DIVE_SPEED) * slowMult;
      e.flyDiveVx = (ldx / len) * spd;
      e.flyDiveVy = (ldy / len) * spd;
      e.vx = e.flyDiveVx;
      e.vy = e.flyDiveVy;
      e.facing = (ldx >= 0 ? 1 : -1) as 1 | -1;
      e.flyPhase = 'dive';
      e.flyTimer = SKY_STALKER_DIVE_DURATION;
      ctx.beginAttack(e, isRift ? ENEMY_ATTACKS.enemyRiftDive : ENEMY_ATTACKS.enemySkyDive);
      ctx.playDashSound();
    }
    return;
  }

  if (e.flyPhase === 'dive') {
    e.flyTimer = Math.max(0, (e.flyTimer ?? 0) - dt);
    e.vx = (e.flyDiveVx ?? e.vx) * (0.85 + 0.15 * (e.flyTimer / SKY_STALKER_DIVE_DURATION));
    e.vy = (e.flyDiveVy ?? e.vy) * (0.85 + 0.15 * (e.flyTimer / SKY_STALKER_DIVE_DURATION));

    if (e.y > groundY + 28 && e.vy > 0) {
      e.vy = -120;
    }

    if (e.flyTimer <= 0 || !e.currentAttack) {
      e.flyPhase = 'recover';
      e.flyTimer = SKY_STALKER_RECOVER_DURATION;
      e.flyCooldown = Math.max(1.05, (isRift ? 1.38 : 1.6) - smart.norm * 0.25 + Math.random() * 0.45);
      e.flyFlankSide = ((e.flyFlankSide ?? 1) * -1) as 1 | -1;
    }
    return;
  }

  if (e.flyPhase === 'recover') {
    e.flyTimer = Math.max(0, (e.flyTimer ?? 0) - dt);
    const climbY = Math.max(MIN_AIR_Y + 56, Math.min(groundY - 120, player.y - 142));
    const flankX = Math.max(
      arenaLeft + 110,
      Math.min(arenaRight - 110, player.x + (e.flyFlankSide ?? 1) * 235)
    );
    const tx = Math.max(-290, Math.min(290, (flankX - e.x) * 2.1)) * slowMult;
    const ty = Math.max(-340, Math.min(260, (climbY - e.y) * 3.4)) * slowMult;
    e.vx += (tx - e.vx) * Math.min(1, dt * 6.5);
    e.vy += (ty - e.vy) * Math.min(1, dt * 7.5);
    e.facing = (player.x >= e.x ? 1 : -1) as 1 | -1;
    e.state = 'run';
    if (e.flyTimer <= 0) {
      e.flyPhase = 'chase';
    }
    return;
  }

  // CHASE PHASE
  e.flyCooldown = Math.max(
    0,
    (e.flyCooldown ?? 1.0) - dt * PVE_BALANCE.attackSpeed * smart.specialCooldownRate * gearAttackSpeedMultiplier(e)
  );
  if (isRift && ctx.hazards) {
    e.specialCooldown -= dt * PVE_BALANCE.attackSpeed * smart.specialCooldownRate;
    if (e.specialCooldown <= 0 && dist2D >= 165 && dist2D <= 560 && player.state !== 'death') {
      e.facing = (player.x >= e.x ? 1 : -1) as 1 | -1;
      ctx.hazards.tryExecuteSpecialAI(
        e.id,
        'rift_stalker',
        e.x,
        e.y,
        e.facing,
        e.hp / Math.max(1, e.maxHp),
        player.x,
        player.y,
        groundY,
        ctx.wave ?? 8,
        (text, color) => ctx.spawnFloatingText(e.x, e.y - 110, text, color, 16)
      );
      e.specialCooldown = 3.2;
    }
  }

  const desiredFlankDist = (isRift ? 240 : 215) - smart.norm * 22;
  const hoverBob = Math.sin(e.animClock * 4.2 + e.id) * 16;
  const targetX = Math.max(
    arenaLeft + 105,
    Math.min(arenaRight - 105, player.x + (e.flyFlankSide ?? 1) * desiredFlankDist)
  );
  const targetY = Math.max(
    MIN_AIR_Y + 54,
    Math.min(groundY - 95, player.y - (isRift ? 148 : 128) + hoverBob)
  );

  const maxHorizSpeed = (isRift ? 345 : 315) * slowMult;
  const maxVertSpeed = (isRift ? 268 : 245) * slowMult;
  const desiredVx = Math.max(-maxHorizSpeed, Math.min(maxHorizSpeed, (targetX - e.x) * 2.4));
  const desiredVy = Math.max(-maxVertSpeed, Math.min(maxVertSpeed, (targetY - e.y) * 3.2));

  e.vx += (desiredVx - e.vx) * Math.min(1, dt * 6.8);
  e.vy += (desiredVy - e.vy) * Math.min(1, dt * 6.8);
  e.facing = (player.x >= e.x ? 1 : -1) as 1 | -1;
  e.state = Math.abs(e.vx) > 45 ? 'run' : 'idle';

  if (
    e.flyCooldown <= 0 &&
    player.state !== 'death' &&
    dist2D >= 115 &&
    dist2D <= 430 + smart.norm * 40 &&
    distX <= 380 + smart.norm * 35
  ) {
    e.flyPhase = 'telegraph';
    e.flyTimer = SKY_STALKER_TELEGRAPH_SEC;
    const leadX = Math.max(-140, Math.min(140, player.vx * smart.aerialLeadSeconds));
    e.flyLockX = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, player.x + leadX));
    e.flyLockY = Math.max(MIN_AIR_Y + 40, player.y - 34);
    e.facing = (player.x >= e.x ? 1 : -1) as 1 | -1;
    e.vy = -120;
    ctx.spawnAuraRing(e.x, e.y - 44, 0xf43f5e, 72);
    ctx.spawnFloatingText(e.x, e.y - 106, isRift ? '⚠ KẼ NỨT LAO KÍCH!' : '⚠ LAO KÍCH!', 0xfb7185, 16);
    ctx.playTelegraphSound();
  }
}

/**
 * Renders unmistakable red-violet aerial dive lock-on telegraphs for flying enemies.
 */
export function renderFlyingEnemyTelegraphs(
  gfx: Graphics,
  enemies: Fighter[],
  clock: number
): void {
  gfx.clear();
  for (const e of enemies) {
    if ((e.archetype !== 'sky_stalker' && e.archetype !== 'rift_stalker') || e.killed || e.state === 'death') continue;
    if (e.flyPhase !== 'telegraph' && e.flyPhase !== 'dive') continue;
    const tx = e.flyLockX;
    const ty = e.flyLockY;
    if (tx === undefined || ty === undefined) continue;

    const sx = e.x;
    const sy = e.y - 44;

    if (e.flyPhase === 'telegraph') {
      const rem = e.flyTimer ?? 0;
      const prog = Math.max(0, Math.min(1, 1 - rem / SKY_STALKER_TELEGRAPH_SEC));
      const locked = rem <= SKY_STALKER_LOCK_FREEZE_AT;
      const pulse = 0.65 + 0.35 * Math.sin(clock * (locked ? 36 : 18));
      const lineColor = locked ? 0xff2a55 : 0xfb7185;

      const dx = tx - sx;
      const dy = ty - sy;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const dashLen = 16;
      const gapLen = 10;
      for (let d = 14; d < len - 12; d += dashLen + gapLen) {
        const end = Math.min(len - 10, d + dashLen);
        gfx
          .moveTo(sx + ux * d, sy + uy * d)
          .lineTo(sx + ux * end, sy + uy * end)
          .stroke({
            width: locked ? 3.2 : 2.2,
            color: lineColor,
            alpha: (0.45 + prog * 0.5) * pulse,
          });
      }

      const ringR = 34 - prog * 15;
      gfx.circle(tx, ty, ringR).stroke({
        width: locked ? 2.8 : 2.0,
        color: lineColor,
        alpha: 0.78 * pulse,
      });
      gfx.circle(tx, ty, 6).fill({
        color: locked ? 0xffffff : 0xfda4af,
        alpha: 0.85 * pulse,
      });

      gfx.circle(sx, sy, 26 + prog * 16).stroke({
        width: 2.5,
        color: locked ? 0xfef08a : 0xf43f5e,
        alpha: 0.8 * pulse,
      });
    } else if (e.flyPhase === 'dive') {
      const vx = e.flyDiveVx ?? 0;
      const vy = e.flyDiveVy ?? 0;
      const len = Math.max(1, Math.hypot(vx, vy));
      const tailX = sx - (vx / len) * 95;
      const tailY = sy - (vy / len) * 95;
      gfx.moveTo(tailX, tailY).lineTo(sx, sy).stroke({
        width: 10,
        color: e.archetype === 'rift_stalker' ? 0xe11d48 : 0x38bdf8,
        alpha: 0.42,
      });
      gfx.moveTo(tailX, tailY).lineTo(sx, sy).stroke({
        width: 3.5,
        color: 0xf43f5e,
        alpha: 0.85,
      });
    }
  }
}
