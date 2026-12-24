import { gearAttackSpeedMultiplier } from './gearOnHitControl';
import { Graphics } from 'pixi.js';
import { AttackSpec, ENEMY_ATTACKS } from '../attacks';
import { Fighter, MIN_AIR_Y } from '../engineTypes';
import { PVE_BALANCE, resistSlow } from './pveBalance';
import { DEFAULT_SMART_PROFILE, EnemySmartProfile } from './enemySmartAi';

export const SKY_STALKER_TELEGRAPH_SEC = 0.68;
export const SKY_STALKER_LOCK_FREEZE_AT = 0.26; // final 0.26s locks aim line so player can dodge cleanly
export const SKY_STALKER_DIVE_SPEED = 740;
export const SKY_STALKER_DIVE_DURATION = 0.38;
export const SKY_STALKER_RECOVER_DURATION = 0.56;

export interface FlyingEnemyAiContext {
  enemy: Fighter;
  player: Fighter;
  dt: number;
  arenaLeft: number;
  arenaRight: number;
  groundY: number;
  denraiStealthActive: boolean;
  aetherStormActive: boolean;
  smartProfile?: EnemySmartProfile;
  beginAttack: (f: Fighter, spec: AttackSpec) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  playTelegraphSound: () => void;
  playDashSound: () => void;
}

export function isFlyingArchetype(archetype: Fighter['archetype']): boolean {
  return archetype === 'sky_stalker';
}

/**
 * Updates 2D flight pursuit, unmistakable lock-on dive telegraph, high-speed dive strike,
 * and smooth aerial climb-out recovery for `sky_stalker` ("Dạ Ưng Hư Không").
 */
export function updateFlyingEnemyAI(ctx: FlyingEnemyAiContext): void {
  const { enemy: e, player, dt, arenaLeft, arenaRight, groundY } = ctx;
  const smart = ctx.smartProfile ?? DEFAULT_SMART_PROFILE;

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
    // Coil tightly mid-air while aiming
    e.vx *= Math.pow(0.82, dt * 60);
    e.vy *= Math.pow(0.82, dt * 60);

    // Track player with bounded predictive lead during early telegraph, then freeze aim line for fair reaction dodge!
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
      const spd = SKY_STALKER_DIVE_SPEED * slowMult;
      e.flyDiveVx = (ldx / len) * spd;
      e.flyDiveVy = (ldy / len) * spd;
      e.vx = e.flyDiveVx;
      e.vy = e.flyDiveVy;
      e.facing = (ldx >= 0 ? 1 : -1) as 1 | -1;
      e.flyPhase = 'dive';
      e.flyTimer = SKY_STALKER_DIVE_DURATION;
      ctx.beginAttack(e, ENEMY_ATTACKS.enemySkyDive);
      ctx.playDashSound();
    }
    return;
  }

  if (e.flyPhase === 'dive') {
    e.flyTimer = Math.max(0, (e.flyTimer ?? 0) - dt);
    // Maintain crisp dive momentum along the locked 2D vector
    e.vx = (e.flyDiveVx ?? e.vx) * (0.85 + 0.15 * (e.flyTimer / SKY_STALKER_DIVE_DURATION));
    e.vy = (e.flyDiveVy ?? e.vy) * (0.85 + 0.15 * (e.flyTimer / SKY_STALKER_DIVE_DURATION));

    // Don't dive too deep below combat floor level
    if (e.y > groundY + 28 && e.vy > 0) {
      e.vy = -120;
    }

    if (e.flyTimer <= 0 || !e.currentAttack) {
      e.flyPhase = 'recover';
      e.flyTimer = SKY_STALKER_RECOVER_DURATION;
      e.flyCooldown = Math.max(1.15, (1.6 - smart.norm * 0.25) + Math.random() * 0.55);
      // Flip flank side after swooping through so it circles dynamically!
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

  // CHASE PHASE: soar smoothly in 2D tracking player at aerial hunting altitude
  e.flyCooldown = Math.max(
    0,
    (e.flyCooldown ?? 1.0) - dt * PVE_BALANCE.attackSpeed * smart.specialCooldownRate * gearAttackSpeedMultiplier(e)
  );

  const desiredFlankDist = 215 - smart.norm * 22;
  const hoverBob = Math.sin(e.animClock * 4.2 + e.id) * 16;
  const targetX = Math.max(
    arenaLeft + 105,
    Math.min(arenaRight - 105, player.x + (e.flyFlankSide ?? 1) * desiredFlankDist)
  );
  const targetY = Math.max(
    MIN_AIR_Y + 54,
    Math.min(groundY - 95, player.y - 128 + hoverBob)
  );

  const maxHorizSpeed = 315 * slowMult;
  const maxVertSpeed = 245 * slowMult;
  const desiredVx = Math.max(-maxHorizSpeed, Math.min(maxHorizSpeed, (targetX - e.x) * 2.4));
  const desiredVy = Math.max(-maxVertSpeed, Math.min(maxVertSpeed, (targetY - e.y) * 3.2));

  e.vx += (desiredVx - e.vx) * Math.min(1, dt * 6.8);
  e.vy += (desiredVy - e.vy) * Math.min(1, dt * 6.8);
  e.facing = (player.x >= e.x ? 1 : -1) as 1 | -1;
  e.state = Math.abs(e.vx) > 45 ? 'run' : 'idle';

  // Enter clear telegraph before diving in to strike!
  if (
    e.flyCooldown <= 0 &&
    player.state !== 'death' &&
    dist2D >= 115 &&
    dist2D <= 410 + smart.norm * 40 &&
    distX <= 360 + smart.norm * 35
  ) {
    e.flyPhase = 'telegraph';
    e.flyTimer = SKY_STALKER_TELEGRAPH_SEC;
    const leadX = Math.max(-140, Math.min(140, player.vx * smart.aerialLeadSeconds));
    e.flyLockX = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, player.x + leadX));
    e.flyLockY = Math.max(MIN_AIR_Y + 40, player.y - 34);
    e.facing = (player.x >= e.x ? 1 : -1) as 1 | -1;
    // Slight upward recoil hop as wings fold to coil for the dive
    e.vy = -120;
    ctx.spawnAuraRing(e.x, e.y - 44, 0xf43f5e, 72);
    ctx.spawnFloatingText(e.x, e.y - 106, '⚠ LAO KÍCH!', 0xfb7185, 16);
    ctx.playTelegraphSound();
  }
}

/**
 * Renders unmistakable red-violet aerial dive lock-on telegraphs for all `sky_stalker` enemies
 * currently telegraphing or diving.
 */
export function renderFlyingEnemyTelegraphs(
  gfx: Graphics,
  enemies: Fighter[],
  clock: number
): void {
  gfx.clear();
  for (const e of enemies) {
    if (e.archetype !== 'sky_stalker' || e.killed || e.state === 'death') continue;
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

      // Dashed dive-trajectory line from flying enemy to target reticle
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

      // Contracting lock-on reticle at target position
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

      // Glowing warning flare around the coiled nightwing
      gfx.circle(sx, sy, 26 + prog * 16).stroke({
        width: 2.5,
        color: locked ? 0xfef08a : 0xf43f5e,
        alpha: 0.8 * pulse,
      });
    } else if (e.flyPhase === 'dive') {
      // High-speed motion streak behind diving nightwing
      const vx = e.flyDiveVx ?? 0;
      const vy = e.flyDiveVy ?? 0;
      const len = Math.max(1, Math.hypot(vx, vy));
      const tailX = sx - (vx / len) * 95;
      const tailY = sy - (vy / len) * 95;
      gfx.moveTo(tailX, tailY).lineTo(sx, sy).stroke({
        width: 10,
        color: 0x38bdf8,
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
