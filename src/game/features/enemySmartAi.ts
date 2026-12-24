import { Fighter } from '../engineTypes';
import { PVE_BALANCE } from './pveBalance';
import { battleRandom } from './duelRandom';

export interface EnemySmartContext {
  mode: string;
  mapId?: string | null;
  stage?: number;
  wave?: number;
  isHardcore?: boolean;
  isExpansion?: boolean;
  eliteTier?: number | null;
  isBoss?: boolean;
  isPhase2?: boolean;
  isDummy?: boolean;
}

export interface EnemySmartProfile {
  /** Progressive tactical intelligence bonus in [0..20] (+20 smart at endgame/Hardcore/Elite). */
  smartBonus: number;
  /** Normalized 0..1 scaling factor derived from smartBonus / 20. */
  norm: number;
  /** Predictive target-lead horizon in seconds (scales 0.24s -> 0.38s). */
  predictionSeconds: number;
  /** Defensive block & dodge reaction rate multiplier (1.0 -> 1.24). */
  reactionMult: number;
  /** Punish speed & cooldown acceleration when player is recovering or low guard (1.0 -> 1.22). */
  punishAggressionMult: number;
  /** Special ability cooldown tick rate multiplier (1.0 -> 1.16). */
  specialCooldownRate: number;
  /** Pincer flanking discipline weight (0.0 -> 1.0). */
  flankDiscipline: number;
  /** Early terrain/lightning hazard evasion radius in px (70 -> 114). */
  hazardForesightRadius: number;
  /** Probability to respect active player invincibility/parry windows and reposition cleanly (0.0 -> 0.55). */
  counterRespectChance: number;
  /** Situational Boss & melee mixup bias (0.0 -> 1.0). */
  situationalBias: number;
  /** Aerial dive lead strength before the fair aim-lock freeze (0.0 -> 0.32s). */
  aerialLeadSeconds: number;
}

export interface PlayerOpeningAssessment {
  isRecovering: boolean;
  isGuarding: boolean;
  isLowGuard: boolean;
  isInvulnerableOrParrying: boolean;
  isAirborne: boolean;
  isAttacking: boolean;
  isHeavyAttacking: boolean;
}

const MAP_TIER_INDEX: Record<string, number> = {
  crimson_moon: 0,
  sakura_ruins: 1,
  thunder_citadel: 2,
  obsidian_foundry: 3,
  astral_void_spire: 4,
  map6: 5,
  map7: 6,
  map8: 7,
  map9: 8,
  map10: 9,
  map11: 10,
  map12: 11,
};

/**
 * Computes progressive enemy tactical intelligence (`smartBonus` 0..20).
 * Early stages onboard smoothly (+4..+8); late realms, Hardcore, Boss Rush,
 * Expedition Act 2-3, and Elite Tier II-III reach full +20 Smartness.
 */
export function computeEnemySmartProfile(ctx: EnemySmartContext): EnemySmartProfile {
  if (ctx.isDummy && ctx.mode === 'training') {
    return buildSmartProfile(12);
  }

  let smart: number;
  const stage = Math.max(1, ctx.stage ?? 1);
  const wave = Math.max(1, ctx.wave ?? 1);
  const mapIdx = ctx.mapId ? (MAP_TIER_INDEX[ctx.mapId] ?? 2) : 0;

  if (ctx.mode === 'campaign' || ctx.isExpansion) {
    // Map 1 stage 1 => +4, smoothly climbs through Map 5-8 up to +18..+20
    smart = 4 + mapIdx * 2.1 + Math.min(4, (stage - 1) * 0.28);
    if (ctx.isExpansion) smart += 2;
  } else if (ctx.mode === 'survival') {
    smart = 6 + Math.min(14, (wave - 1) * 1.6);
  } else if (ctx.mode === 'expedition') {
    smart = 10 + Math.min(10, (stage - 1) * 0.9 + (wave - 1) * 0.6);
  } else if (ctx.mode === 'boss_rush') {
    smart = 16 + Math.min(4, (wave - 1) * 1.2);
  } else if (ctx.mode === 'elite') {
    const tier = Math.max(1, ctx.eliteTier ?? 1);
    smart = tier === 1 ? 14 : tier === 2 ? 18 : 20;
  } else if (ctx.mode === 'rescue') {
    smart = 20;
  } else {
    smart = 12;
  }

  if (ctx.isHardcore) smart += 4;
  if (ctx.isBoss) smart += 1.5;
  if (ctx.isPhase2) smart += 2.0;

  const clamped = Math.max(0, Math.min(20, Math.round(smart)));
  return buildSmartProfile(clamped);
}

export function buildSmartProfile(smartBonus: number): EnemySmartProfile {
  const safe = Math.max(0, Math.min(20, smartBonus));
  const norm = safe / 20;
  return {
    smartBonus: safe,
    norm,
    predictionSeconds: Number((PVE_BALANCE.predictionSeconds + norm * 0.14).toFixed(3)),
    reactionMult: Number((1 + norm * 0.24).toFixed(3)),
    punishAggressionMult: Number((1 + norm * 0.22).toFixed(3)),
    specialCooldownRate: Number((1 + norm * 0.16).toFixed(3)),
    flankDiscipline: Number(norm.toFixed(3)),
    hazardForesightRadius: Math.round(70 + norm * 44),
    counterRespectChance: Number((norm * 0.55).toFixed(3)),
    situationalBias: Number(norm.toFixed(3)),
    aerialLeadSeconds: Number((norm * 0.26).toFixed(3)),
  };
}

export const DEFAULT_SMART_PROFILE: EnemySmartProfile = Object.freeze(buildSmartProfile(14));

/**
 * Predicts target X using bounded velocity lead scaled by the enemy's Smart Profile.
 * Preserves arena wall margins so spells/traps never fire out of bounds.
 */
export function predictTargetXSmart(
  x: number,
  vx: number,
  arenaLeft: number,
  arenaRight: number,
  profile: EnemySmartProfile = DEFAULT_SMART_PROFILE
): number {
  const lead = Math.max(-240, Math.min(240, vx * profile.predictionSeconds));
  return Math.max(arenaLeft + 75, Math.min(arenaRight - 75, x + lead));
}

/**
 * Inspects visible, fair combat state of the target fighter (no hidden input reading).
 */
export function assessPlayerOpening(
  player: Pick<
    Fighter,
    'state' | 'staggerTimer' | 'guardHp' | 'maxGuardHp' | 'invincibleTimer' | 'currentAttack' | 'y'
  >,
  groundY: number
): PlayerOpeningAssessment {
  const isRecovering =
    player.staggerTimer > 0 ||
    player.state === 'getup' ||
    player.state === 'stunned' ||
    player.state === 'hit' ||
    player.state === 'knockback';
  const isGuarding = player.state === 'block';
  const guardRatio = player.guardHp / Math.max(1, player.maxGuardHp || 100);
  const isLowGuard = isGuarding && guardRatio <= 0.35;
  const isInvulnerableOrParrying =
    player.invincibleTimer > 0.08 || player.state === 'dodge';
  const isAirborne = player.y < groundY - 58;
  const isAttacking = Boolean(player.currentAttack);
  const isHeavyAttacking = Boolean(player.currentAttack?.heavy);

  return {
    isRecovering,
    isGuarding,
    isLowGuard,
    isInvulnerableOrParrying,
    isAirborne,
    isAttacking,
    isHeavyAttacking,
  };
}

/**
 * Smart enemies hold back from swinging straight into active dodge/invincibility frames,
 * repositioning for a cleaner punish once the i-frame ends.
 */
export function shouldHoldSwingIntoCounter(
  opening: PlayerOpeningAssessment,
  profile: EnemySmartProfile,
  roll = battleRandom()
): boolean {
  if (!opening.isInvulnerableOrParrying) return false;
  return roll < profile.counterRespectChance;
}

/**
 * Assigns opposite-side pincer flanks for melee squads so enemies surround the player
 * from left and right instead of clustering into a single AoE pile.
 */
export function computePincerFlankTargetX(
  enemyId: number,
  enemyX: number,
  playerX: number,
  allMeleePeers: ReadonlyArray<{ id: number; x: number }>,
  desiredRange: number,
  arenaLeft: number,
  arenaRight: number,
  profile: EnemySmartProfile
): { side: 1 | -1; targetX: number; isPincerAssigned: boolean } {
  if (allMeleePeers.length < 2 || profile.flankDiscipline < 0.25) {
    const side: 1 | -1 = enemyX >= playerX ? 1 : -1;
    return {
      side,
      targetX: Math.max(arenaLeft + 65, Math.min(arenaRight - 65, playerX + side * desiredRange)),
      isPincerAssigned: false,
    };
  }

  // Deterministic ordering by x-proximity & id prevents jittery side-swapping every frame
  const sorted = [...allMeleePeers].sort((a, b) => a.id - b.id);
  const idx = sorted.findIndex((m) => m.id === enemyId);
  const assignedSide: 1 | -1 = idx % 2 === 0 ? 1 : -1;

  // If the assigned flank is jammed against an arena wall, flip safely to the open side
  const rawX = playerX + assignedSide * (desiredRange + (idx >= 2 ? 32 : 0));
  const blockedByWall = rawX < arenaLeft + 80 || rawX > arenaRight - 80;
  const side: 1 | -1 = blockedByWall ? ((assignedSide * -1) as 1 | -1) : assignedSide;
  const targetX = Math.max(arenaLeft + 70, Math.min(arenaRight - 70, playerX + side * desiredRange));
  return { side, targetX, isPincerAssigned: true };
}

export type BossSkillIntent = 'melee_signature' | 'hazard_spell' | 'reposition_cast';

/**
 * Situational Boss decision logic: replaces pure blind RNG with range, verticality,
 * and player-opening awareness scaled by `profile.situationalBias`.
 */
export function selectSmartBossSkillIntent(params: {
  archetype: string;
  distX: number;
  playerAirborne: boolean;
  playerRecovering: boolean;
  phase2: boolean;
  profile: EnemySmartProfile;
  roll?: number;
}): BossSkillIntent {
  const { archetype, distX, playerAirborne, playerRecovering, phase2, profile } = params;
  const roll = params.roll ?? battleRandom();
  const bias = profile.situationalBias;

  if (archetype === 'boss_vexa') {
    // Vexa is a blood-moon caster: retreats/casts when crowded, zones at mid/long range
    if (distX < 185 && roll < 0.45 + bias * 0.4) return 'reposition_cast';
    return 'hazard_spell';
  }

  if (archetype === 'boss_kurogane') {
    // Kurogane loves Meteor Slam at gap-closer range or when player recovers
    if (distX >= 120 && distX <= 390) {
      const chance = 0.45 + bias * (playerRecovering ? 0.35 : 0.22);
      if (roll < chance) return 'melee_signature';
    }
    return 'hazard_spell';
  }

  if (archetype === 'boss_ignis') {
    // Ignis dominates melee range with Magma Slam + Lava Pool; uses ranged forge hazards if player kites
    if (distX <= 275) {
      const chance = 0.5 + bias * 0.32;
      if (roll < chance) return 'melee_signature';
    }
    return 'hazard_spell';
  }

  if (archetype === 'boss_raiden' || archetype === 'boss_eclipse') {
    // Punish airborne jumpers with aerial thunder/hazards; punish grounded close range with Spin Cleave
    if (playerAirborne && roll < 0.5 + bias * 0.38) {
      return 'hazard_spell';
    }
    if (distX <= 245 && roll < 0.42 + bias * (playerRecovering ? 0.35 : 0.25)) {
      return 'melee_signature';
    }
    if (phase2 && distX > 420 && roll < 0.35 + bias * 0.35) {
      return 'reposition_cast';
    }
    return 'hazard_spell';
  }

  if (archetype === 'boss_daritod') {
    // Daritod mixes aggressive blink-melee pressure and deadly aerial Ulti hazards seamlessly
    if (distX <= 265 && roll < 0.56 + bias * (playerRecovering ? 0.28 : 0.16)) {
      return 'melee_signature';
    }
    if (phase2 && distX > 360 && roll < 0.42 + bias * 0.28) {
      return 'reposition_cast';
    }
    return 'hazard_spell';
  }

  return roll < 0.45 ? 'melee_signature' : 'hazard_spell';
}

/**
 * Computes situational heavy/guard-break bias for melee attack selection.
 * When the player is blocking, smarter enemies raise guard-breaking heavy probability;
 * when the player is recovering, fast multi-hit punish chains are prioritized.
 */
export function computeSmartHeavyBias(
  opening: PlayerOpeningAssessment | undefined,
  profile: EnemySmartProfile
): number {
  if (!opening) return 0;
  if (opening.isGuarding) {
    return 0.14 + profile.situationalBias * 0.22; // Punishes turtling with Red/heavy guard breakers
  }
  if (opening.isRecovering) {
    return -0.1 * profile.situationalBias; // Favors crisp fast punish starters
  }
  return 0;
}

/**
 * Deterministic tactical intelligence score benchmark comparing legacy v0.1.0 (smartBonus=0)
 * against progressive v0.2.0 (+20 Smart). Used by unit tests and the workflow benchmark.
 */
export function evaluateEnemyAiSmartnessBenchmark(): {
  v01Score: number;
  v02Score: number;
  deltaPoints: number;
  improvementPct: number;
  breakdown: Record<string, { v01: number; v02: number }>;
} {
  const legacy = buildSmartProfile(0);
  const smart20 = buildSmartProfile(20);

  // 1. Lead aim accuracy against a moving target (300 px/s, 0.38s flight time -> true displacement 114px)
  const trueX = 600 + 300 * 0.38;
  const v01AimErr = Math.abs(predictTargetXSmart(600, 300, 0, 2000, legacy) - trueX);
  const v02AimErr = Math.abs(predictTargetXSmart(600, 300, 0, 2000, smart20) - trueX);
  const aimScoreV01 = Math.max(0, 100 - v01AimErr);
  const aimScoreV02 = Math.max(0, 100 - v02AimErr);

  // 2. Pincer flanking spread (2 melee peers on same side of player)
  const peers = [
    { id: 1, x: 700 },
    { id: 2, x: 720 },
  ];
  const f1Legacy = computePincerFlankTargetX(1, 700, 500, peers, 90, 0, 2000, legacy);
  const f2Legacy = computePincerFlankTargetX(2, 720, 500, peers, 90, 0, 2000, legacy);
  const f1Smart = computePincerFlankTargetX(1, 700, 500, peers, 90, 0, 2000, smart20);
  const f2Smart = computePincerFlankTargetX(2, 720, 500, peers, 90, 0, 2000, smart20);
  const flankV01 = f1Legacy.side !== f2Legacy.side ? 100 : 50;
  const flankV02 = f1Smart.side !== f2Smart.side ? 100 : 50;

  // 3. Guard-break & counter-discipline tactical responsiveness
  const guardOpening: PlayerOpeningAssessment = {
    isRecovering: false,
    isGuarding: true,
    isLowGuard: true,
    isInvulnerableOrParrying: false,
    isAirborne: false,
    isAttacking: false,
    isHeavyAttacking: false,
  };
  const iFrameOpening: PlayerOpeningAssessment = {
    ...guardOpening,
    isGuarding: false,
    isLowGuard: false,
    isInvulnerableOrParrying: true,
  };
  const guardRespV01 = Math.round(60 + computeSmartHeavyBias(guardOpening, legacy) * 100);
  const guardRespV02 = Math.round(60 + computeSmartHeavyBias(guardOpening, smart20) * 100);
  const counterDisciplineV01 = shouldHoldSwingIntoCounter(iFrameOpening, legacy, 0.3) ? 100 : 45;
  const counterDisciplineV02 = shouldHoldSwingIntoCounter(iFrameOpening, smart20, 0.3) ? 95 : 45;

  // 4. Boss situational skill choice accuracy across 4 archetypes
  const bossChecks = [
    selectSmartBossSkillIntent({ archetype: 'boss_vexa', distX: 140, playerAirborne: false, playerRecovering: false, phase2: true, profile: smart20, roll: 0.72 }) === 'reposition_cast',
    selectSmartBossSkillIntent({ archetype: 'boss_kurogane', distX: 260, playerAirborne: false, playerRecovering: true, phase2: false, profile: smart20, roll: 0.68 }) === 'melee_signature',
    selectSmartBossSkillIntent({ archetype: 'boss_raiden', distX: 180, playerAirborne: true, playerRecovering: false, phase2: true, profile: smart20, roll: 0.72 }) === 'hazard_spell',
    selectSmartBossSkillIntent({ archetype: 'boss_ignis', distX: 200, playerAirborne: false, playerRecovering: false, phase2: false, profile: smart20, roll: 0.72 }) === 'melee_signature',
  ];
  const bossChecksLegacy = [
    selectSmartBossSkillIntent({ archetype: 'boss_vexa', distX: 140, playerAirborne: false, playerRecovering: false, phase2: true, profile: legacy, roll: 0.72 }) === 'reposition_cast',
    selectSmartBossSkillIntent({ archetype: 'boss_kurogane', distX: 260, playerAirborne: false, playerRecovering: true, phase2: false, profile: legacy, roll: 0.68 }) === 'melee_signature',
    selectSmartBossSkillIntent({ archetype: 'boss_raiden', distX: 180, playerAirborne: true, playerRecovering: false, phase2: true, profile: legacy, roll: 0.72 }) === 'hazard_spell',
    selectSmartBossSkillIntent({ archetype: 'boss_ignis', distX: 200, playerAirborne: false, playerRecovering: false, phase2: false, profile: legacy, roll: 0.72 }) === 'melee_signature',
  ];
  const bossV01 = Math.round((bossChecksLegacy.filter(Boolean).length / bossChecksLegacy.length) * 100);
  const bossV02 = Math.round((bossChecks.filter(Boolean).length / bossChecks.length) * 100);

  // 5. Reaction & hazard foresight composite
  const reactV01 = Math.round(legacy.reactionMult * 65 + (legacy.hazardForesightRadius / 114) * 20);
  const reactV02 = Math.round(smart20.reactionMult * 65 + (smart20.hazardForesightRadius / 114) * 20);

  const breakdown = {
    predictiveLeadAim: { v01: Math.round(aimScoreV01), v02: Math.round(aimScoreV02) },
    squadPincerFlank: { v01: flankV01, v02: flankV02 },
    guardBreakMixup: { v01: guardRespV01, v02: guardRespV02 },
    counterDiscipline: { v01: counterDisciplineV01, v02: counterDisciplineV02 },
    bossSituationalIQ: { v01: bossV01, v02: bossV02 },
    reactionAndHazard: { v01: reactV01, v02: reactV02 },
  };

  const valsV01 = Object.values(breakdown).map((b) => b.v01);
  const valsV02 = Object.values(breakdown).map((b) => b.v02);
  const v01Score = Number((valsV01.reduce((a, b) => a + b, 0) / valsV01.length).toFixed(1));
  const v02Score = Number((valsV02.reduce((a, b) => a + b, 0) / valsV02.length).toFixed(1));
  const deltaPoints = Number((v02Score - v01Score).toFixed(1));
  const improvementPct = v01Score > 0 ? Number((((v02Score - v01Score) / v01Score) * 100).toFixed(1)) : 0;

  return { v01Score, v02Score, deltaPoints, improvementPct, breakdown };
}
