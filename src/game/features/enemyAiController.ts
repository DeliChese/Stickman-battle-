import { AttackSpec, ENEMY_ATTACKS } from '../attacks';
import { Fighter, JUMP_VELOCITY } from '../engineTypes';
import { TelegraphKind } from '../types';
import { classifyEnemyAttackTelegraph } from './combatFeel';
import { EnemyHazardsManager } from './enemiesAndBosses';
import { PVE_BALANCE } from './pveBalance';
import {
  DEFAULT_SMART_PROFILE,
  EnemySmartProfile,
  PlayerOpeningAssessment,
  assessPlayerOpening,
  computeSmartHeavyBias,
  predictTargetXSmart,
  selectSmartBossSkillIntent,
} from './enemySmartAi';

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
  smartProfile?: EnemySmartProfile;
  playerOpening?: PlayerOpeningAssessment;
  beginAttack: (f: Fighter, spec: AttackSpec) => void;
  queueTelegraphedAttack: (f: Fighter, spec: AttackSpec, kind: TelegraphKind, duration: number, followups?: number) => void;
  spawnBlinkBeam: (x1: number, y1: number, x2: number, y2: number, outer: number, core: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  canWalkInDir?: (e: Fighter, dir: 1 | -1) => boolean;
  resolveSafeBlinkPos?: (x: number, y: number) => { x: number; y: number };
}

const CASTER_ARCHETYPES = new Set([
  'ranger',
  'cryomancer',
  'chrono_warden',
  'necro_summoner',
  'aegis_tactician',
  'mirage_weaver',
]);

const BOSS_ARCHETYPES = new Set([
  'boss_kurogane',
  'boss_vexa',
  'boss_raiden',
  'boss_ignis',
  'boss_eclipse',
  'boss_daritod',
]);

/**
 * Executes archetype-specific skills (ranged spells, shadow blinks, shield bashes,
 * berserker slams, and multi-skill Boss Phase 1 & Phase 2 patterns) with real rig animations!
 * Returns true if the enemy committed to a special action/kite this frame.
 */
export function tryRunEnemySpecialBehavior(ctx: EnemySpecialAiContext): boolean {
  const { enemy: e, player, dt, wave, groundY, arenaLeft, arenaRight, baseSpeed, hazards } = ctx;
  const smart = ctx.smartProfile ?? DEFAULT_SMART_PROFILE;
  const opening = ctx.playerOpening ?? assessPlayerOpening(player, groundY);
  const distX = Math.abs(player.x - e.x);
  const hpRatio = e.hp / Math.max(1, e.maxHp);
  const phase2 = hpRatio <= 0.5;
  const isCaster = CASTER_ARCHETYPES.has(e.archetype);
  const isBoss = BOSS_ARCHETYPES.has(e.archetype);

  const punishCdBoost = opening.isRecovering ? smart.punishAggressionMult : 1;
  e.specialCooldown -= dt * PVE_BALANCE.attackSpeed * smart.specialCooldownRate * punishCdBoost;

  // 1. CASTER ENEMIES (Ranger, Cryomancer, Chrono Warden, Necro Summoner)
  if (e.archetype === 'void_archer' && !e.pendingEnemyAttack && e.specialCooldown <= 0 &&
    distX >= 105 && distX <= 790 && Math.abs(player.y - e.y) <= 290) {
    e.facing = player.x >= e.x ? 1 : -1;
    ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyVoidArrow, 'unblockable', 0.43);
    e.specialCooldown = 2.15;
    return true;
  }
  if (e.archetype === 'pressure_sniper') {
    if (!e.pendingEnemyAttack && e.specialCooldown <= 0 && distX >= 170 && distX <= 860 && Math.abs(player.y - e.y) <= 300) {
      e.facing = player.x >= e.x ? 1 : -1;
      e.sniperAimX = predictTargetXSmart(player.x, player.vx, arenaLeft, arenaRight, smart);
      e.sniperAimY = player.y - 48;
      ctx.spawnFloatingText(e.x, e.y - 114, '⚠ NGẮM ĐIỂM HUYỆT!', 0xfbbf24, 17);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemySniperCritShot, 'unblockable', 0.95);
      e.specialCooldown = 3.1;
      return true;
    }
    if (!e.pendingEnemyAttack && distX < 175) {
      const away: 1 | -1 = e.x >= player.x ? 1 : -1;
      e.facing = (away * -1) as 1 | -1;
      if (ctx.canWalkInDir && !ctx.canWalkInDir(e, away)) {
        e.vx *= Math.pow(0.75, dt * 60);
        if (Math.abs(e.vx) < 12) e.vx = 0;
        e.state = 'idle';
        return true;
      }
      e.vx += (away * baseSpeed * 0.96 - e.vx) * Math.min(1, dt * 10);
      e.state = 'run';
      return true;
    }
  }
  if (e.archetype === 'trap_setter') {
    if (!e.pendingEnemyAttack && e.specialCooldown <= 0 && distX >= 90 && distX <= 540) {
      e.facing = player.x >= e.x ? 1 : -1;
      const trapX = Math.max(arenaLeft + 90, Math.min(arenaRight - 90, predictTargetXSmart(player.x, player.vx, arenaLeft, arenaRight, smart)));
      hazards.spawnSlowTrap(e.id, trapX, groundY, Math.round(8 + wave * 0.7), 9.0);
      ctx.spawnFloatingText(e.x, e.y - 110, 'GÀI BẪY LÀM CHẬM!', 0xbef264, 15);
      ctx.beginAttack(e, ENEMY_ATTACKS.enemyCastSpell);
      e.specialCooldown = 3.4;
      return true;
    }
    if (!e.pendingEnemyAttack && distX < 130) {
      const away: 1 | -1 = e.x >= player.x ? 1 : -1;
      e.facing = (away * -1) as 1 | -1;
      if (ctx.canWalkInDir && !ctx.canWalkInDir(e, away)) {
        e.vx *= Math.pow(0.75, dt * 60);
        if (Math.abs(e.vx) < 12) e.vx = 0;
        e.state = 'idle';
        return true;
      }
      e.vx += (away * baseSpeed * 0.95 - e.vx) * Math.min(1, dt * 10);
      e.state = 'run';
      return true;
    }
  }
  if (isCaster) {
    const canCastRange = e.archetype === 'cryomancer' ? distX <= 620 : distX <= 680 && distX >= 135;
    if (e.specialCooldown <= 0 && canCastRange) {
      e.facing = player.x >= e.x ? 1 : -1;
      const fired = hazards.tryExecuteSpecialAI(
        e.id,
        e.archetype,
        e.x,
        e.y,
        e.facing,
        hpRatio,
        predictTargetXSmart(player.x, player.vx, arenaLeft, arenaRight, smart),
        player.y,
        groundY,
        wave,
        (text, color) => ctx.spawnFloatingText(e.x, e.y - 118, text, color, 17)
      );
      if (fired) {
        ctx.beginAttack(
          e,
          e.archetype === 'mirage_weaver'
            ? ENEMY_ATTACKS.enemyMirageCross
            : e.archetype === 'aegis_tactician' && distX < 180
            ? ENEMY_ATTACKS.enemyAegisPulse
            : ENEMY_ATTACKS.enemyCastSpell
        );
        if (e.archetype === 'mirage_weaver' && distX < 210) {
          const retreatDir: 1 | -1 = e.x >= player.x ? 1 : -1;
          const rawX = Math.max(arenaLeft + 80, Math.min(arenaRight - 80, e.x + retreatDir * 235));
          const safe = ctx.resolveSafeBlinkPos ? ctx.resolveSafeBlinkPos(rawX, e.y) : { x: rawX, y: e.y };
          ctx.spawnBlinkBeam(e.x, e.y - 48, safe.x, safe.y - 48, 0xe879f9, 0xfdf4ff);
          e.x = safe.x;
          e.y = safe.y;
          e.facing = player.x >= e.x ? 1 : -1;
        }
        const cdBase =
          e.archetype === 'aegis_tactician'
            ? 2.7
            : e.archetype === 'mirage_weaver'
            ? 2.45
            : e.archetype === 'necro_summoner'
            ? 2.8
            : e.archetype === 'chrono_warden'
            ? 2.65
            : e.archetype === 'cryomancer'
            ? 2.35
            : 1.85;
        e.specialCooldown = Math.max(1.25, cdBase - Math.min(0.55, wave * 0.04));
        return true;
      }
    }
    // Smart kiting when player closes in (never steps backward off a floating rock cliff!)
    const kiteDist = e.archetype === 'cryomancer' ? 165 : e.archetype === 'aegis_tactician' ? 190 : 225;
    if (distX < kiteDist) {
      const away: 1 | -1 = e.x >= player.x ? 1 : -1;
      e.facing = (away * -1) as 1 | -1;
      if (ctx.canWalkInDir && !ctx.canWalkInDir(e, away)) {
        e.vx *= Math.pow(0.75, dt * 60);
        if (Math.abs(e.vx) < 12) e.vx = 0;
        e.state = 'idle';
        return true;
      }
      e.vx += (away * baseSpeed * 0.96 - e.vx) * Math.min(1, dt * 10);
      e.state = 'run';
      return true;
    }
    return false;
  }

  // 2. MELEE SPECIALIST ENEMIES (Striker, Shieldbearer, Assassin, Berserker)
  if (!isBoss && e.specialCooldown <= 0) {
    if (e.archetype === 'void_lancer' && !e.pendingEnemyAttack && distX >= 110 && distX <= 365) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnAuraRing(e.x + e.facing * 24, e.y - 48, 0x60a5fa, 70);
      ctx.spawnFloatingText(e.x, e.y - 114, '✦ THUẤN THƯƠNG XUYÊN TRẬN!', 0x93c5fd, 16);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyVoidLancerThrust, 'parryable', 0.44, 1);
      e.specialCooldown = Math.max(2.0, 2.9 - wave * 0.05);
      return true;
    }
    if (e.archetype === 'armor_breaker' && !e.pendingEnemyAttack && distX <= 195) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnAuraRing(e.x + e.facing * 20, e.y - 46, 0xf43f5e, 74);
      ctx.spawnFloatingText(e.x, e.y - 116, '⚠ BỔ PHÁ GIÁP!', 0xf87171, 17);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyArmorBreakChop, 'unblockable', 0.64);
      e.specialCooldown = 3.2;
      return true;
    }
    if (e.archetype === 'frost_hunter' && !e.pendingEnemyAttack) {
      if (distX >= 100 && distX <= 230) {
        e.facing = player.x >= e.x ? 1 : -1;
        ctx.spawnFloatingText(e.x, e.y - 108, 'HÀN THƯƠNG!', 0x67e8f9, 15);
        ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyFrostSpear, 'parryable', 0.42, 1);
        e.specialCooldown = 2.3;
        return true;
      }
      if (distX > 230 && distX <= 520) {
        e.facing = player.x >= e.x ? 1 : -1;
        hazards.spawnFrostShard(
          e.id,
          { x: e.x + e.facing * 24, y: e.y - 52 },
          { x: predictTargetXSmart(player.x, player.vx, arenaLeft, arenaRight, smart), y: player.y - 46 },
          Math.round(14 + wave * 1.1)
        );
        ctx.beginAttack(e, ENEMY_ATTACKS.enemyCastSpell);
        e.specialCooldown = 2.5;
        return true;
      }
    }
    if (e.archetype === 'mutant_cocoon' && (e.mutantForm ?? 'cocoon') === 'predator' && !e.pendingEnemyAttack && distX >= 100 && distX <= 310) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnFloatingText(e.x, e.y - 114, '⚠ VỒ SĂN MỒI!', 0xe879f9, 17);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyPredatorPounce, 'unblockable', 0.5);
      e.specialCooldown = 2.5;
      return true;
    }
    if (e.archetype === 'assassin' && distX >= 145 && distX <= 460) {
      // Shadow Blink behind player + readable Gold Parryable Ambush (snapped to safe void rock!)
      const rawBehindX = Math.max(
        arenaLeft + 75,
        Math.min(arenaRight - 75, player.x - player.facing * 92)
      );
      const rawBehindY = Math.min(groundY, player.y);
      const safePos = ctx.resolveSafeBlinkPos
        ? ctx.resolveSafeBlinkPos(rawBehindX, rawBehindY)
        : { x: rawBehindX, y: rawBehindY };
      ctx.spawnBlinkBeam(e.x, e.y - 46, safePos.x, safePos.y - 46, 0xa855f7, 0xf3e8ff);
      e.x = safePos.x;
      e.y = safePos.y;
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnFloatingText(e.x, e.y - 108, 'ẢNH BỘ ÁM SÁT!', 0xc084fc, 16);
      const t = classifyEnemyAttackTelegraph(ENEMY_ATTACKS.enemyAssassinBlink, e.archetype, false);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyAssassinBlink, t.kind, t.duration, 1);
      e.specialCooldown = Math.max(2.1, 3.2 - wave * 0.08);
      return true;
    }

    if (e.archetype === 'shield' && distX >= 95 && distX <= 260) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnAuraRing(e.x + e.facing * 18, e.y - 46, 0xef4444, 66);
      ctx.spawnFloatingText(e.x, e.y - 108, '⚠ KHIÊN XUNG KÍCH!', 0xf87171, 16);
      const t = classifyEnemyAttackTelegraph(ENEMY_ATTACKS.enemyShieldBash, e.archetype, false, true);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyShieldBash, t.kind, t.duration, 0);
      e.specialCooldown = Math.max(2.2, 3.3 - wave * 0.06);
      return true;
    }

    if (e.archetype === 'berserker' && distX <= 240) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnFloatingText(
        e.x,
        e.y - 114,
        phase2 ? '⚠ CUỒNG HUYẾT NỘ TRẢM!' : '⚠ NỘ TRẢM VỠ ĐẤT!',
        0xf87171,
        17
      );
      const t = classifyEnemyAttackTelegraph(ENEMY_ATTACKS.enemyBerserkerSlam, e.archetype, false, true);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyBerserkerSlam, t.kind, t.duration, 0);
      hazards.spawnGroundShockwave(
        e.x,
        groundY,
        e.facing,
        Math.round(18 + wave * 1.5),
        0xf97316,
        phase2 ? 490 : 410
      );
      e.specialCooldown = phase2 ? 1.95 : 2.75;
      return true;
    }

    if (e.archetype === 'striker' && distX >= 145 && distX <= 310) {
      e.facing = player.x >= e.x ? 1 : -1;
      ctx.spawnFloatingText(e.x, e.y - 104, 'NGUYỆT LƯỚT!', 0xfde047, 15);
      const t = classifyEnemyAttackTelegraph(ENEMY_ATTACKS.enemyStrikerDash, e.archetype, false);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.enemyStrikerDash, t.kind, t.duration, 1);
      e.specialCooldown = Math.max(2.6, 4.0 - wave * 0.06);
      return true;
    }
  }

  // 3. ALL 5 BOSSES (Kurogane, Vexa, Raiden-X, Ignis Titan, Eclipse Sovereign)
  if (isBoss && e.specialCooldown <= 0 && distX <= 740) {
    e.facing = player.x >= e.x ? 1 : -1;

    const intent = selectSmartBossSkillIntent({
      archetype: e.archetype,
      distX,
      playerAirborne: opening.isAirborne,
      playerRecovering: opening.isRecovering,
      phase2,
      profile: smart,
    });

    if (e.archetype === 'boss_kurogane' && intent === 'melee_signature' && distX >= 120 && distX <= 390) {
      e.vy = JUMP_VELOCITY * 0.72;
      ctx.spawnFloatingText(e.x, e.y - 122, '⚠ KUROGANE: THIÊN THẠCH BỔ!', 0xf87171, 18);
      const t = classifyEnemyAttackTelegraph(ENEMY_ATTACKS.bossMeteorSlam, e.archetype, true, true);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.bossMeteorSlam, t.kind, t.duration, 0);
      e.specialCooldown = phase2 ? 2.2 : 3.0;
      return true;
    }

    if (e.archetype === 'boss_ignis' && intent === 'melee_signature' && distX <= 275) {
      ctx.spawnFloatingText(e.x, e.y - 124, '⚠ IGNIS TITAN: BÚA DUNG NHAM!', 0xf87171, 18);
      const t = classifyEnemyAttackTelegraph(ENEMY_ATTACKS.bossMagmaSlam, e.archetype, true, true);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.bossMagmaSlam, t.kind, t.duration, 0);
      hazards.spawnLavaPool(e.x + e.facing * 105, groundY, Math.round(14 + wave * 1.2), phase2 ? 5.0 : 4.0);
      e.specialCooldown = phase2 ? 2.3 : 3.1;
      return true;
    }

    if ((e.archetype === 'boss_raiden' || e.archetype === 'boss_eclipse') && intent === 'melee_signature' && distX <= 245) {
      ctx.spawnFloatingText(
        e.x,
        e.y - 122,
        e.archetype === 'boss_eclipse' ? 'ECLIPSE: NHẬT THỰC XOÁY TRẢM!' : 'RAIDEN-X: LÔI HOÀN TRẢM!',
        0xfde047,
        18
      );
      const t = classifyEnemyAttackTelegraph(ENEMY_ATTACKS.bossSpinCleave, e.archetype, true);
      ctx.queueTelegraphedAttack(e, ENEMY_ATTACKS.bossSpinCleave, t.kind, t.duration, 1);
      e.specialCooldown = phase2 ? 2.0 : 2.8;
      return true;
    }

    // Otherwise fire Boss Signature Hazard / Spell with dramatic Boss Cast Channel pose!
    const fired = hazards.tryExecuteSpecialAI(
      e.id,
      e.archetype,
      e.x,
      e.y,
      e.facing,
      hpRatio,
      predictTargetXSmart(player.x, player.vx, arenaLeft, arenaRight, smart),
      player.y,
      groundY,
      wave,
      (text, color) => ctx.spawnFloatingText(e.x, e.y - 122, text, color, 18)
    );
    if (fired) {
      ctx.beginAttack(e, ENEMY_ATTACKS.bossCastChannel);
      e.specialCooldown = phase2 ? 2.15 : 3.15;

      // Tactical reposition blinks (Phase 2 or smart reposition intent, snapped safely onto floating rocks!)
      if (e.archetype === 'boss_raiden' && (phase2 || intent === 'reposition_cast')) {
        const rawX = Math.max(
          arenaLeft + 80,
          Math.min(arenaRight - 80, player.x - player.facing * 125)
        );
        const safe = ctx.resolveSafeBlinkPos ? ctx.resolveSafeBlinkPos(rawX, e.y) : { x: rawX, y: e.y };
        ctx.spawnBlinkBeam(e.x, e.y - 48, safe.x, safe.y - 48, 0x38bdf8, 0xffffff);
        e.x = safe.x;
        e.y = safe.y;
        e.facing = player.x >= e.x ? 1 : -1;
      } else if (e.archetype === 'boss_vexa' && (phase2 || intent === 'reposition_cast') && distX < 220) {
        const retreatDir: 1 | -1 = e.x >= player.x ? 1 : -1;
        const rawX = Math.max(
          arenaLeft + 80,
          Math.min(arenaRight - 80, e.x + retreatDir * 240)
        );
        const safe = ctx.resolveSafeBlinkPos ? ctx.resolveSafeBlinkPos(rawX, e.y) : { x: rawX, y: e.y };
        ctx.spawnBlinkBeam(e.x, e.y - 48, safe.x, safe.y - 48, 0xe11d48, 0xffe4e6);
        e.x = safe.x;
        e.y = safe.y;
        e.facing = player.x >= e.x ? 1 : -1;
      } else if (e.archetype === 'boss_eclipse' && (phase2 || intent === 'reposition_cast') && Math.random() < 0.55 + smart.situationalBias * 0.2) {
        const rawX = Math.max(
          arenaLeft + 80,
          Math.min(arenaRight - 80, player.x - player.facing * 155)
        );
        const safe = ctx.resolveSafeBlinkPos ? ctx.resolveSafeBlinkPos(rawX, e.y) : { x: rawX, y: e.y };
        ctx.spawnBlinkBeam(e.x, e.y - 52, safe.x, safe.y - 52, 0xc084fc, 0xfef08a);
        e.x = safe.x;
        e.y = safe.y;
        e.facing = player.x >= e.x ? 1 : -1;
      }
      return true;
    }
  }

  return false;
}

/**
 * Picks an archetype-appropriate melee attack with 2-tier telegraph classification
 * (Gold Parryable vs Red Perilous Unblockable) and crisp 2-hit follow-up chains!
 */
export function selectEnemyMeleeAttack(
  e: Fighter,
  opening?: PlayerOpeningAssessment,
  smartProfile: EnemySmartProfile = DEFAULT_SMART_PROFILE
): {
  spec: AttackSpec;
  telegraph: number;
  telegraphKind: TelegraphKind;
  comboFollowup: number;
} {
  const roll = Math.random();
  const heavyBias = computeSmartHeavyBias(opening, smartProfile);
  let spec: AttackSpec;
  let forceUnblockable = false;
  let comboFollowup = 0;

  if (e.archetype === 'void_lancer') {
    const thrust = roll < 0.62;
    spec = thrust ? ENEMY_ATTACKS.enemyVoidLancerThrust : ENEMY_ATTACKS.attack1;
    comboFollowup = thrust ? 2 : 1;
  } else if (e.archetype === 'aegis_tactician') {
    spec = roll < 0.65 ? ENEMY_ATTACKS.enemyAegisPulse : ENEMY_ATTACKS.attack1;
    forceUnblockable = spec === ENEMY_ATTACKS.enemyAegisPulse;
    comboFollowup = 0;
  } else if (e.archetype === 'slag_guard') {
    const heavy = roll < 0.58 + heavyBias;
    spec = heavy ? ENEMY_ATTACKS.enemySlagSweep : ENEMY_ATTACKS.attack1;
    forceUnblockable = heavy;
    comboFollowup = heavy ? 0 : 1;
  } else if (e.archetype === 'armor_breaker') {
    const heavy = roll < 0.55 + heavyBias;
    spec = heavy ? ENEMY_ATTACKS.enemyArmorBreakChop : ENEMY_ATTACKS.attack1;
    forceUnblockable = heavy;
    comboFollowup = heavy ? 0 : 1;
  } else if (e.archetype === 'frost_hunter') {
    const thrust = roll < 0.6;
    spec = thrust ? ENEMY_ATTACKS.enemyFrostSpear : ENEMY_ATTACKS.attack1;
    comboFollowup = thrust ? 1 : 0;
  } else if (e.archetype === 'mutant_cocoon') {
    if ((e.mutantForm ?? 'cocoon') === 'predator') {
      const pounce = roll < 0.55 + heavyBias;
      spec = pounce ? ENEMY_ATTACKS.enemyPredatorPounce : ENEMY_ATTACKS.attack1;
      forceUnblockable = pounce;
      comboFollowup = pounce ? 0 : 1;
    } else {
      spec = roll < 0.45 ? ENEMY_ATTACKS.attack2 : ENEMY_ATTACKS.attack1;
      comboFollowup = 0;
    }
  } else if (e.archetype === 'berserker') {
    const heavy = roll < 0.55 + heavyBias;
    spec = heavy ? ENEMY_ATTACKS.enemyBerserkerSlam : ENEMY_ATTACKS.attack2;
    forceUnblockable = heavy;
  } else if (e.archetype === 'shield') {
    const bash = roll < 0.48 + heavyBias;
    spec = bash ? ENEMY_ATTACKS.enemyShieldBash : ENEMY_ATTACKS.attack1;
    forceUnblockable = bash;
    comboFollowup = bash ? 0 : 1;
  } else if (e.archetype === 'assassin') {
    const ambush = roll < 0.45;
    spec = ambush ? ENEMY_ATTACKS.enemyAssassinBlink : ENEMY_ATTACKS.attack1;
    comboFollowup = 1; // Fast 2-hit parry rhythm!
  } else if (e.archetype === 'boss_ignis') {
    const slam = roll < 0.52 + heavyBias;
    spec = slam ? ENEMY_ATTACKS.bossMagmaSlam : ENEMY_ATTACKS.attack2;
    forceUnblockable = slam;
    comboFollowup = slam ? 0 : 1;
  } else if (e.isBoss) {
    if (roll < 0.34) {
      spec = ENEMY_ATTACKS.bossSpinCleave;
      comboFollowup = 1;
    } else if (roll < 0.62 + heavyBias * 0.5) {
      spec = ENEMY_ATTACKS.attack2;
      forceUnblockable = roll < 0.46 + heavyBias * 0.5; // Occasional perilous overhead heavy!
      comboFollowup = forceUnblockable ? 0 : 1;
    } else {
      spec = ENEMY_ATTACKS.attack1;
      comboFollowup = 1;
    }
  } else {
    const useHeavy = roll < 0.34 + heavyBias * 0.7;
    spec = useHeavy ? ENEMY_ATTACKS.attack2 : ENEMY_ATTACKS.attack1;
    forceUnblockable = useHeavy && roll < 0.14 + Math.max(0, heavyBias * 0.6);
    comboFollowup = useHeavy ? 0 : 1;
  }

  const classified = classifyEnemyAttackTelegraph(spec, e.archetype, e.isBoss, forceUnblockable);
  return {
    spec,
    telegraph: classified.duration,
    telegraphKind: classified.kind,
    comboFollowup,
  };
}

/**
 * Attack Token Coordinator: limits simultaneous melee attackers so fights stay intense
 * and readable instead of unfair simultaneous dogpiling.
 */
export function hasEnemyAttackToken(enemy: Fighter, allEnemies: Fighter[], playerX: number): boolean {
  if (enemy.isBoss) return true;
  const maxAttackers = allEnemies.some((e) => e.isBoss && e.state !== 'death') ? 1 : 2;
  let activeAttackers = 0;
  for (const other of allEnemies) {
    if (other.id === enemy.id || other.state === 'death' || other.isBoss) continue;
    if (other.pendingEnemyAttack || other.currentAttack) {
      activeAttackers++;
    }
  }
  if (activeAttackers >= maxAttackers) return false;
  // Prefer the closest non-boss enemies to take the active attack slots
  const myDist = Math.abs(enemy.x - playerX);
  let closerCount = 0;
  for (const other of allEnemies) {
    if (other.id === enemy.id || other.state === 'death' || other.isBoss) continue;
    if (Math.abs(other.x - playerX) + 24 < myDist) closerCount++;
  }
  return closerCount < maxAttackers;
}
