import { DAMAGE_FORMULA_K } from '../../config/balanceRules';
import { PVE_BALANCE } from './pveBalance';
import { canRevive } from './revivalRules';

/** Non-negotiable Boss mark/stack detonation scale invariant (70%). */
export const BOSS_MARK_SCALE = 0.7;
/** Non-negotiable Boss CC conversion slow ratio (25% movement slow). */
export const BOSS_CC_SLOW_RATIO = 0.25;
/** Classic diminishing-returns armor constant (K = 100). */
export const CLASSIC_ARMOR_K = 100;
/** Expansion Map 6–8 diminishing-returns armor constant (K = 200). */
export const EXPANSION_ARMOR_K = DAMAGE_FORMULA_K;
/** Hard cap on effective armor/magic penetration inside applyHit. */
export const MAX_EFFECTIVE_PENETRATION = 0.85;

/**
 * Applies armor or magic penetration relative to the defender's baseline
 * mitigation curve (`K / (K + armor)`), preserving exact parity with `applyHit`.
 */
export function resolveArmorPenetrationDamage(
  rawDamage: number,
  relevantArmor: number,
  totalPenPct: number,
  armorConstant = CLASSIC_ARMOR_K
): number {
  if (rawDamage <= 0 || relevantArmor <= 0 || totalPenPct <= 0) {
    return rawDamage;
  }
  const clampedPen = Math.min(MAX_EFFECTIVE_PENETRATION, totalPenPct);
  const normalMit = armorConstant / (armorConstant + relevantArmor);
  const penMit = armorConstant / (armorConstant + relevantArmor * Math.max(0, 1 - clampedPen));
  return Math.round(rawDamage * (penMit / normalMit));
}

export interface PlayerIncomingMitigationInput {
  rawDamage: number;
  effectiveArmor: number;
  piercesArmor: boolean;
  roninDmgResistActive: boolean;
  alkoneBloodRageActive: boolean;
  kazetsuStormReduced: boolean;
  tfuneonDmgMult: number;
  playingPhase: boolean;
  cursedIncomingMult: number;
  activeModifier: string | null;
  currentShield: number;
}

export interface PlayerIncomingMitigationResult {
  mitigatedDamage: number;
  hpDamageBeforeResolve: number;
  shieldAbsorbed: number;
  remainingShield: number;
  alkoneReduced: boolean;
}

/**
 * Deterministic mitigation chain for hits landing on the player:
 * Armor -> Hero DR buffs -> Arena/Cursed incoming modifiers -> Shield absorption.
 */
export function resolvePlayerIncomingMitigation(
  input: PlayerIncomingMitigationInput
): PlayerIncomingMitigationResult {
  let dmg = input.rawDamage;

  if (input.effectiveArmor > 0 && !input.piercesArmor) {
    dmg = Math.max(1, Math.round(dmg * (CLASSIC_ARMOR_K / (CLASSIC_ARMOR_K + input.effectiveArmor))));
  }
  if (input.roninDmgResistActive && !input.piercesArmor) {
    dmg = Math.max(1, Math.round(dmg * 0.8));
  }

  let alkoneReduced = false;
  if (input.alkoneBloodRageActive && !input.piercesArmor) {
    dmg = Math.max(1, Math.round(dmg * 0.7));
    alkoneReduced = true;
  }
  if (input.kazetsuStormReduced) {
    dmg = Math.max(1, Math.round(dmg * 0.7));
  }
  if (!input.piercesArmor && input.tfuneonDmgMult !== 1) {
    dmg = Math.max(1, Math.round(dmg * input.tfuneonDmgMult));
  }

  if (input.playingPhase) {
    let incomingMult = input.cursedIncomingMult;
    if (input.activeModifier === 'blood_moon') incomingMult *= 1.25;
    if (input.activeModifier === 'sudden_impact') incomingMult *= 1.2;
    if (incomingMult !== 1) {
      dmg = Math.max(1, Math.round(dmg * incomingMult));
    }
  }

  if (input.piercesArmor || input.currentShield <= 0 || dmg <= 0) {
    return {
      mitigatedDamage: dmg,
      hpDamageBeforeResolve: dmg,
      shieldAbsorbed: 0,
      remainingShield: Math.max(0, input.currentShield),
      alkoneReduced,
    };
  }

  const shieldAbsorbed = Math.min(input.currentShield, dmg);
  return {
    mitigatedDamage: dmg,
    hpDamageBeforeResolve: Math.max(0, dmg - shieldAbsorbed),
    shieldAbsorbed,
    remainingShield: Math.max(0, input.currentShield - shieldAbsorbed),
    alkoneReduced,
  };
}

export interface BossControlEffectInput {
  isBoss: boolean;
  controlImmune?: boolean;
  requestedStunSec?: number;
  requestedRootSec?: number;
  requestedSlowSec?: number;
  requestedPull?: boolean;
  requestedKnockup?: boolean;
  markBurstDamage?: number;
}

export interface BossControlEffectResult {
  stunSec: number;
  rootSec: number;
  slowSec: number;
  slowRatio: number;
  applyPull: boolean;
  applyKnockup: boolean;
  resolvedMarkBurstDamage: number;
  convertedHardCcToSlow: boolean;
}

/**
 * Enforces the studio's Boss CC Immunity & `bossMarkScale = 0.7` invariants.
 * Hard CC (stun, root, pull, knockup) against Bosses or control-immune targets
 * is strictly downgraded to a 25% movement slow.
 */
export function resolveBossControlEffect(
  input: BossControlEffectInput
): BossControlEffectResult {
  const reqStun = Math.max(0, input.requestedStunSec ?? 0);
  const reqRoot = Math.max(0, input.requestedRootSec ?? 0);
  const reqSlow = Math.max(0, input.requestedSlowSec ?? 0);
  const reqPull = Boolean(input.requestedPull);
  const reqKnockup = Boolean(input.requestedKnockup);
  const rawMarkBurst = Math.max(0, input.markBurstDamage ?? 0);

  const resolvedMarkBurstDamage =
    rawMarkBurst > 0
      ? Math.max(1, Math.round(rawMarkBurst * (input.isBoss ? BOSS_MARK_SCALE : 1)))
      : 0;

  if (input.isBoss || input.controlImmune) {
    const hadHardCc = reqStun > 0 || reqRoot > 0 || reqPull || reqKnockup;
    return {
      stunSec: 0,
      rootSec: 0,
      slowSec: hadHardCc ? Math.max(reqSlow, Math.max(0.8, reqStun, reqRoot)) : reqSlow,
      slowRatio: BOSS_CC_SLOW_RATIO,
      applyPull: false,
      applyKnockup: false,
      resolvedMarkBurstDamage,
      convertedHardCcToSlow: hadHardCc,
    };
  }

  return {
    stunSec: reqStun,
    rootSec: reqRoot,
    slowSec: reqSlow,
    slowRatio: BOSS_CC_SLOW_RATIO,
    applyPull: reqPull,
    applyKnockup: reqKnockup,
    resolvedMarkBurstDamage,
    convertedHardCcToSlow: false,
  };
}

export interface EnemyPoiseCheckInput {
  targetIsPlayer: boolean;
  targetIsDummy: boolean;
  targetIsBoss: boolean;
  targetArchetype: string;
  targetHp: number;
  targetState: string;
  targetStaggerTimer: number;
  consecutiveHitsTaken: number;
  isHeavy: boolean;
  fromGuardBreak: boolean;
  isCounterCrit: boolean;
  isRocketPunchOnBoss: boolean;
  isStageEnemy: boolean;
  nextRandom: () => number;
}

/**
 * Pure anti-stunlock poise evaluation matching `StickmanGameEngine.applyHit`.
 * Uses lazy `nextRandom()` to preserve exact short-circuit RNG call order for PvP determinism.
 */
export function evaluateEnemyPoiseResistance(input: EnemyPoiseCheckInput): boolean {
  if (input.isRocketPunchOnBoss) return true;

  const isLightBasicHit = !input.isHeavy && !input.fromGuardBreak && !input.isCounterCrit;
  const heavyPoiseTarget =
    input.targetIsBoss ||
    input.targetArchetype === 'shield' ||
    input.targetArchetype === 'berserker';

  const baseResist =
    !input.targetIsPlayer &&
    !input.targetIsDummy &&
    input.targetHp > 0 &&
    input.targetState !== 'stunned' &&
    input.targetStaggerTimer <= 0 &&
    isLightBasicHit &&
    input.consecutiveHitsTaken % 4 !== 0 &&
    input.nextRandom() < (heavyPoiseTarget ? 0.94 : 0.85);

  if (baseResist) return true;

  return (
    input.isStageEnemy &&
    input.targetState !== 'stunned' &&
    input.targetStaggerTimer <= 0 &&
    !input.fromGuardBreak &&
    !input.isCounterCrit &&
    input.nextRandom() >= PVE_BALANCE.stageFlinchScale
  );
}

export interface LethalOutcomeInput {
  isDummy: boolean;
  currentHp: number;
  incomingDamage: number;
  revivalBlocked?: boolean;
  hasRevivalSource: boolean;
}

export interface LethalOutcomeResult {
  nextHp: number;
  killed: boolean;
  revived: boolean;
  allowBestiaryKillRecord: boolean;
}

/**
 * Pure lethal & revival resolution gate enforcing:
 * 1. Training Dummies clamp at 1 HP and NEVER record Bestiary kills.
 * 2. Void Tower `revivalBlocked` strictly suppresses all revival sources via `canRevive`.
 */
export function resolveLethalRevivalOutcome(
  input: LethalOutcomeInput
): LethalOutcomeResult {
  if (input.isDummy) {
    return {
      nextHp: Math.max(1, input.currentHp - Math.max(0, input.incomingDamage)),
      killed: false,
      revived: false,
      allowBestiaryKillRecord: false,
    };
  }
  const rawNext = input.currentHp - Math.max(0, input.incomingDamage);
  if (rawNext > 0) {
    return {
      nextHp: rawNext,
      killed: false,
      revived: false,
      allowBestiaryKillRecord: false,
    };
  }
  if (
    input.hasRevivalSource &&
    canRevive({
      hp: input.currentHp,
      maxHp: Math.max(1, input.currentHp),
      state: 'idle',
      revivalBlocked: input.revivalBlocked,
    })
  ) {
    return {
      nextHp: 1,
      killed: false,
      revived: true,
      allowBestiaryKillRecord: false,
    };
  }
  return {
    nextHp: 0,
    killed: true,
    revived: false,
    allowBestiaryKillRecord: true,
  };
}
