import { AttackSpec, ENEMY_ATTACKS } from '../attacks';
import { Fighter, JUMP_VELOCITY } from '../engineTypes';
import { EnemyHazardsManager } from './enemiesAndBosses';

export interface EnemySpecialAiContext {
  enemy: Fighter;
  player: Fighter;
  dt: number;
  wave: number;
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  baseSpeed: number;
  hazards: EnemyHazardsManager;
  beginAttack: (f: Fighter, spec: AttackSpec) => void;
  spawnBlinkBeam: (x1: number, y1: number, x2: number, y2: number, outer: number, core: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
}

const CASTER_ARCHETYPES = new Set([
  'ranger',
  'cryomancer',
  'chrono_warden',
  'necro_summoner',
]);

const BOSS_ARCHETYPES = new Set([
  'boss_kurogane',
  'boss_vexa',
  'boss_raiden',
  'boss_ignis',
  'boss_eclipse',
]);

/**
 * Executes archetype-specific skills (ranged spells, shadow blinks, shield bashes,
 * berserker slams, and multi-skill Boss Phase 1 & Phase 2 patterns) with real rig animations!
 * Returns true if the enemy committed to a special action/kite this frame.
 */
export function tryRunEnemySpecialBehavior(ctx: EnemySpecialAiContext): boolean {
  const { enemy: e, player, dt, wave, groundY, arenaLeft, arenaRight, baseSpeed, hazards } = ctx;
  const distX = Math.abs(player.x - e.x);
  const hpRatio = e.hp / Math.max(1, e.maxHp);
  const phase2 = hpRatio <= 0.5;
  const isCaster = CASTER_ARCHETYPES.has(e.archetype);
  const isBoss = BOSS_ARCHETYPES.has(e.archetype);

  e.specialCooldown -= dt;

  // 1. CASTER ENEMIES (Ranger, Cryomancer, Chrono Warden, Necro Summoner)
  if (isCaster) {
    const canCastRange = e.archetype === 'cryomancer' ? distX <= 620 : distX <= 680 && distX >= 135;
    if (e.specialCooldown <= 0 && canCastRange) {
      e.facing = player.x >= e.x ? 1 : -1;
      const fired = hazards.tryExecuteSpecialAI(
        e.archetype,
        e.x,
        e.y,
        e.facing,
        hpRatio,
        player.x,
        player.y,
        groundY,
        wave,
        (text, color) => ctx.spawnFloatingText(e.x, e.y - 118, text, color, 17)
      );
      if (fired) {
        ctx.beginAttack(e, ENEMY_ATTACKS.enemyCastSpell);
        const cdBase =
          e.archetype === 'necro_summoner'
            ? 3.4
            : e.archetype === 'chrono_warden'
            ? 3.2
            : e.archetype === 'cryomancer'
            ? 2.85
            : 2.25;
        e.specialCooldown = Math.max(1.5, cdBase - Math.min(0.65, wave * 0.04));
        return true;
      }
    }
    // Smart kiting when player closes in!
    const kiteDist = e.archetype === 'cryomancer' ? 165 : 225;
    if (distX < kiteDist) {
      const away: 1 | -1 = e.x >= player.x ? 1 : -1;
      e.facing = (away * -1) as 1 | -1;
      e.vx += (away * baseSpeed * 0.96 - e.vx) * Math.min(1, dt * 10);
      e.state = 'run';
      return true;
    }
    return false;
  }

  // 2. MELEE SPECIALIST ENEMIES (Striker, Shieldbearer, Assassin, Berserker)
  if (!isBoss && e.specialCooldown <= 0) {
    if (e.archetype === 'assassin' && distX >= 145 && distX <= 460) {
      // Shadow Blink behind player + instant Twin-X Ambush!
      const behindX = Math.max(
        arenaLeft + 75,
        Math.min(arenaRight - 75, player.x - player.facing * 92)
      );
      ctx.spawnBlinkBeam(e.x, e.y - 46, behindX, player.y - 46, 0xa855f7, 0xf3e8ff);
      e.x = behindX;
      e.y = Math.min(groundY, player.y);
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnFloatingText(e.x, e.y - 108, 'ẢNH BỘ ÁM SÁT!', 0xc084fc, 16);
      ctx.beginAttack(e, ENEMY_ATTACKS.enemyAssassinBlink);
      e.specialCooldown = Math.max(2.6, 4.1 - wave * 0.08);
      return true;
    }

    if (e.archetype === 'shield' && distX >= 95 && distX <= 260) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnAuraRing(e.x + e.facing * 18, e.y - 46, 0x38bdf8, 66);
      ctx.spawnFloatingText(e.x, e.y - 108, 'KHIÊN XUNG KÍCH!', 0x7dd3fc, 16);
      ctx.beginAttack(e, ENEMY_ATTACKS.enemyShieldBash);
      e.specialCooldown = Math.max(2.8, 4.3 - wave * 0.06);
      return true;
    }

    if (e.archetype === 'berserker' && distX <= 240) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnFloatingText(
        e.x,
        e.y - 114,
        phase2 ? 'CUỒNG HUYẾT NỘ TRẢM!' : 'NỘ TRẢM VỠ ĐẤT!',
        0xf97316,
        17
      );
      ctx.beginAttack(e, ENEMY_ATTACKS.enemyBerserkerSlam);
      hazards.spawnGroundShockwave(
        e.x,
        groundY,
        e.facing,
        Math.round(16 + wave * 1.4),
        0xf97316,
        phase2 ? 490 : 410
      );
      e.specialCooldown = phase2 ? 2.4 : 3.5;
      return true;
    }

    if (e.archetype === 'striker' && wave >= 2 && distX >= 145 && distX <= 310) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnFloatingText(e.x, e.y - 104, 'NGUYỆT LƯỚT!', 0xfb7185, 15);
      ctx.beginAttack(e, ENEMY_ATTACKS.enemyStrikerDash);
      e.specialCooldown = Math.max(2.8, 4.4 - wave * 0.06);
      return true;
    }
  }

  // 3. ALL 5 BOSSES (Kurogane, Vexa, Raiden-X, Ignis Titan, Eclipse Sovereign)
  if (isBoss && e.specialCooldown <= 0 && distX <= 740) {
    e.facing = player.x >= e.x ? 1 : -1;

    // Close/Mid-range signature melee Boss skills (~38% chance when in melee/mid range)
    const roll = Math.random();
    if (e.archetype === 'boss_kurogane' && distX >= 130 && distX <= 380 && roll < 0.42) {
      // Meteor Leap Slam toward player!
      e.vy = JUMP_VELOCITY * 0.72;
      ctx.spawnFloatingText(e.x, e.y - 122, 'KUROGANE: NHẢY BỔ THIÊN THẠCH!', 0xfef08a, 18);
      ctx.beginAttack(e, ENEMY_ATTACKS.bossMeteorSlam);
      e.specialCooldown = phase2 ? 2.2 : 3.1;
      return true;
    }

    if (e.archetype === 'boss_ignis' && distX <= 265 && roll < 0.48) {
      // Molten Hammer Smash + instant Lava Pool right in front!
      ctx.spawnFloatingText(e.x, e.y - 124, 'IGNIS TITAN: ĐẬP BÚA DUNG NHAM!', 0xfef08a, 18);
      ctx.beginAttack(e, ENEMY_ATTACKS.bossMagmaSlam);
      hazards.spawnLavaPool(e.x + e.facing * 105, groundY, Math.round(12 + wave * 1.1), phase2 ? 5.0 : 4.0);
      e.specialCooldown = phase2 ? 2.3 : 3.2;
      return true;
    }

    if ((e.archetype === 'boss_raiden' || e.archetype === 'boss_eclipse') && distX <= 230 && roll < 0.36) {
      // High-speed 360° Spin Cleave!
      ctx.spawnFloatingText(
        e.x,
        e.y - 122,
        e.archetype === 'boss_eclipse' ? 'ECLIPSE: NHẬT THỰC XOÁY TRẢM!' : 'RAIDEN-X: LÔI HOÀN TRẢM!',
        e.palette.outline,
        18
      );
      ctx.beginAttack(e, ENEMY_ATTACKS.bossSpinCleave);
      e.specialCooldown = phase2 ? 2.0 : 2.9;
      return true;
    }

    // Otherwise fire Boss Signature Hazard / Spell with dramatic Boss Cast Channel pose!
    const fired = hazards.tryExecuteSpecialAI(
      e.archetype,
      e.x,
      e.y,
      e.facing,
      hpRatio,
      player.x,
      player.y,
      groundY,
      wave,
      (text, color) => ctx.spawnFloatingText(e.x, e.y - 122, text, color, 18)
    );
    if (fired) {
      ctx.beginAttack(e, ENEMY_ATTACKS.bossCastChannel);
      e.specialCooldown = phase2 ? 2.15 : 3.15;

      // Phase 2 tactical reposition blinks!
      if (e.archetype === 'boss_raiden' && phase2) {
        const blinkX = Math.max(
          arenaLeft + 80,
          Math.min(arenaRight - 80, player.x - player.facing * 125)
        );
        ctx.spawnBlinkBeam(e.x, e.y - 48, blinkX, e.y - 48, 0x38bdf8, 0xffffff);
        e.x = blinkX;
        e.facing = player.x >= e.x ? 1 : -1;
      } else if (e.archetype === 'boss_vexa' && phase2 && distX < 210) {
        const retreatDir: 1 | -1 = e.x >= player.x ? 1 : -1;
        const blinkX = Math.max(
          arenaLeft + 80,
          Math.min(arenaRight - 80, e.x + retreatDir * 240)
        );
        ctx.spawnBlinkBeam(e.x, e.y - 48, blinkX, e.y - 48, 0xe11d48, 0xffe4e6);
        e.x = blinkX;
        e.facing = player.x >= e.x ? 1 : -1;
      } else if (e.archetype === 'boss_eclipse' && phase2 && Math.random() < 0.55) {
        const blinkX = Math.max(
          arenaLeft + 80,
          Math.min(arenaRight - 80, player.x - player.facing * 155)
        );
        ctx.spawnBlinkBeam(e.x, e.y - 52, blinkX, e.y - 52, 0xc084fc, 0xfef08a);
        e.x = blinkX;
        e.facing = player.x >= e.x ? 1 : -1;
      }
      return true;
    }
  }

  return false;
}

/**
 * Picks an archetype-appropriate melee attack when in close range.
 */
export function selectEnemyMeleeAttack(e: Fighter): { spec: AttackSpec; telegraph: number } {
  const roll = Math.random();
  if (e.archetype === 'berserker') {
    const heavy = roll < 0.52;
    return {
      spec: heavy ? ENEMY_ATTACKS.enemyBerserkerSlam : ENEMY_ATTACKS.attack2,
      telegraph: heavy ? 0.36 : 0.28,
    };
  }
  if (e.archetype === 'shield') {
    const bash = roll < 0.45;
    return {
      spec: bash ? ENEMY_ATTACKS.enemyShieldBash : ENEMY_ATTACKS.attack1,
      telegraph: bash ? 0.32 : 0.25,
    };
  }
  if (e.archetype === 'assassin') {
    const ambush = roll < 0.48;
    return {
      spec: ambush ? ENEMY_ATTACKS.enemyAssassinBlink : ENEMY_ATTACKS.attack1,
      telegraph: ambush ? 0.22 : 0.2,
    };
  }
  if (e.archetype === 'boss_ignis') {
    const slam = roll < 0.52;
    return {
      spec: slam ? ENEMY_ATTACKS.bossMagmaSlam : ENEMY_ATTACKS.attack2,
      telegraph: slam ? 0.38 : 0.3,
    };
  }
  if (e.isBoss) {
    if (roll < 0.32) {
      return { spec: ENEMY_ATTACKS.bossSpinCleave, telegraph: 0.3 };
    }
    const useHeavy = roll < 0.68;
    return {
      spec: useHeavy ? ENEMY_ATTACKS.attack2 : ENEMY_ATTACKS.attack1,
      telegraph: useHeavy ? 0.32 : 0.24,
    };
  }

  const useHeavy = roll < 0.28;
  return {
    spec: useHeavy ? ENEMY_ATTACKS.attack2 : ENEMY_ATTACKS.attack1,
    telegraph: useHeavy ? 0.33 : 0.24,
  };
}
