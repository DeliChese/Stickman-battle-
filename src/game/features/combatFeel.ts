import { AttackSpec } from '../attacks';
import { EnemyArchetype, TelegraphKind } from '../types';

export type BufferedCombatAction = 'attack' | 'dodge' | 'deflect' | 'skillE' | 'skillQ';

export interface DeflectResolution {
  outcome: 'none' | 'perfect_deflect' | 'partial_guard' | 'guard_crushed';
  damageMult: number;
  postureDamageToAttacker: number;
  energyGain: number;
  hitstop: number;
  shake: number;
  grantCounterCrit: boolean;
}

export const DEFLECT_PERFECT_WINDOW = 0.24;
export const DEFLECT_TOTAL_DURATION = 0.48;
export const DEFLECT_COOLDOWN_WHIFF = 0.62;
export const DEFLECT_COOLDOWN_SUCCESS = 0.14;
export const COUNTER_CRIT_DURATION = 1.35;

export const STAGGER_DAMAGE_MULT = 1.35;
export const STAGGER_DURATION_NORMAL = 2.2;
export const STAGGER_DURATION_BOSS = 1.55;
export const STAGGER_FINISHER_HP_RATIO = 0.3;

const INPUT_BUFFER_TTL = 0.16;

const UNBLOCKABLE_STATES = new Set<string>([
  'enemyBerserkerSlam',
  'bossMeteorSlam',
  'bossMagmaSlam',
  'enemyShieldBash',
  'enemyArmorBreakChop',
  'enemySniperCritShot',
  'enemyPredatorPounce',
]);

/**
 * Classifies an enemy attack into either a Parryable strike (Gold Cross-Flash ✦)
 * or a Perilous Unblockable strike (Red Warning Triangle ⚠) with readable windup.
 */
export function classifyEnemyAttackTelegraph(
  spec: AttackSpec,
  archetype: EnemyArchetype,
  isBoss: boolean,
  forceUnblockable = false
): { kind: TelegraphKind; duration: number } {
  const isUnblockable =
    forceUnblockable ||
    UNBLOCKABLE_STATES.has(spec.state) ||
    (spec.state === 'attack2' && (archetype === 'berserker' || archetype === 'boss_ignis'));

  if (isUnblockable) {
    const duration =
      spec.state === 'enemySniperCritShot'
        ? 0.95
        : spec.state === 'enemyArmorBreakChop'
        ? 0.64
        : spec.state === 'bossMeteorSlam' || spec.state === 'bossMagmaSlam'
        ? 0.58
        : spec.state === 'enemyBerserkerSlam'
        ? 0.54
        : spec.state === 'enemyPredatorPounce'
        ? 0.5
        : 0.48;
    return { kind: 'unblockable', duration };
  }

  // Parryable strikes: crisp, fair telegraph window so skilled players can read & deflect
  if (spec.state === 'enemyFrostSpear') {
    return { kind: 'parryable', duration: 0.42 };
  }
  if (spec.state === 'enemyAssassinBlink' || spec.state === 'bossSpinCleave') {
    return { kind: 'parryable', duration: 0.38 };
  }
  if (spec.state === 'enemyStrikerDash') {
    return { kind: 'parryable', duration: 0.42 };
  }
  if (spec.heavy || spec.state === 'attack2') {
    return { kind: 'parryable', duration: isBoss ? 0.44 : 0.46 };
  }
  return { kind: 'parryable', duration: isBoss ? 0.38 : 0.4 };
}

/**
 * Computes posture (Giáp Thế) damage dealt to an enemy/Boss from various player actions.
 */
export function computePostureCrackDamage(
  source: 'light' | 'heavy' | 'backstab' | 'perfect_dodge' | 'perfect_deflect' | 'counter_crit',
  targetMaxGuard: number,
  isBoss: boolean
): number {
  const safeMax = Math.max(60, targetMaxGuard);
  switch (source) {
    case 'perfect_deflect':
      return Math.round(safeMax * (isBoss ? 0.34 : 0.56));
    case 'perfect_dodge':
      return Math.round(safeMax * (isBoss ? 0.2 : 0.36));
    case 'counter_crit':
      return Math.round(safeMax * (isBoss ? 0.22 : 0.4));
    case 'backstab':
      return Math.round(safeMax * (isBoss ? 0.14 : 0.28));
    case 'heavy':
      return Math.round(safeMax * (isBoss ? 0.12 : 0.24));
    default:
      return Math.round(safeMax * (isBoss ? 0.05 : 0.1));
  }
}

/**
 * Dedicated Green Zone Game-Feel, Active Deflect, Input Buffer & Directional Camera Juice controller.
 */
export class CombatFeelController {
  // Active Deflect / Guard timers
  public deflectWindowTimer = 0; // > 0 => Perfect Deflect active (first 0.24s)
  public guardHoldTimer = 0; // > 0 => Guard stance active (full 0.48s)
  public deflectCooldown = 0;
  public deflectStreak = 0;
  public counterCritTimer = 0; // > 0 => Next player strike is guaranteed CRIT + bonus Posture break!

  // Directional Camera Punch & Shake
  public camPunchX = 0;
  public camPunchY = 0;
  private shakeX = 0;
  private shakeY = 0;
  private shakeDirX = 0;
  private shakeDirY = 0;
  private shakeMag = 0;

  // Input buffer (eliminates eaten inputs during hitstop/recovery)
  private bufferedAction: BufferedCombatAction | null = null;
  private bufferTimer = 0;

  public reset(): void {
    this.deflectWindowTimer = 0;
    this.guardHoldTimer = 0;
    this.deflectCooldown = 0;
    this.deflectStreak = 0;
    this.counterCritTimer = 0;
    this.camPunchX = 0;
    this.camPunchY = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.shakeMag = 0;
    this.bufferedAction = null;
    this.bufferTimer = 0;
  }

  public isDeflectActive(): boolean {
    return this.guardHoldTimer > 0;
  }

  public isPerfectWindow(): boolean {
    return this.deflectWindowTimer > 0;
  }

  public triggerDeflect(): boolean {
    if (this.deflectCooldown > 0 || this.guardHoldTimer > 0.16) return false;
    this.deflectWindowTimer = DEFLECT_PERFECT_WINDOW;
    this.guardHoldTimer = DEFLECT_TOTAL_DURATION;
    this.deflectCooldown = DEFLECT_COOLDOWN_WHIFF;
    return true;
  }

  public cancelDeflect(): void {
    this.deflectWindowTimer = 0;
    this.guardHoldTimer = 0;
  }

  public queueInput(action: BufferedCombatAction): void {
    this.bufferedAction = action;
    this.bufferTimer = INPUT_BUFFER_TTL;
  }

  public peekBuffered(): BufferedCombatAction | null {
    return this.bufferTimer > 0 ? this.bufferedAction : null;
  }

  public consumeBuffered(): BufferedCombatAction | null {
    if (this.bufferTimer <= 0 || !this.bufferedAction) return null;
    const act = this.bufferedAction;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    return act;
  }

  public clearBuffer(): void {
    this.bufferedAction = null;
    this.bufferTimer = 0;
  }

  public consumeCounterCrit(): boolean {
    if (this.counterCritTimer <= 0) return false;
    this.counterCritTimer = 0;
    return true;
  }

  /**
   * Resolves an incoming enemy hit (melee or projectile/hazard) against the player's Active Deflect/Guard.
   */
  public resolveIncomingDefense(
    telegraphKind: TelegraphKind,
    attackerMaxGuard: number,
    attackerIsBoss: boolean
  ): DeflectResolution {
    if (this.guardHoldTimer <= 0) {
      return {
        outcome: 'none',
        damageMult: 1,
        postureDamageToAttacker: 0,
        energyGain: 0,
        hitstop: 0,
        shake: 0,
        grantCounterCrit: false,
      };
    }

    // Perilous Unblockable (Red ⚠) CRUSHES Guard/Deflect — player MUST Dodge/Jump!
    if (telegraphKind === 'unblockable') {
      this.deflectWindowTimer = 0;
      this.guardHoldTimer = 0;
      this.deflectCooldown = 0.95;
      this.deflectStreak = 0;
      return {
        outcome: 'guard_crushed',
        damageMult: 1.15,
        postureDamageToAttacker: 0,
        energyGain: 0,
        hitstop: 0.08,
        shake: 18,
        grantCounterCrit: false,
      };
    }

    // Golden Perfect Deflect window!
    if (this.deflectWindowTimer > 0) {
      this.deflectWindowTimer = 0;
      this.guardHoldTimer = 0;
      // Instant low CD on perfect deflect so players can chain rapid multi-hit parries!
      this.deflectCooldown = DEFLECT_COOLDOWN_SUCCESS;
      this.deflectStreak++;
      this.counterCritTimer = COUNTER_CRIT_DURATION;
      return {
        outcome: 'perfect_deflect',
        damageMult: 0,
        postureDamageToAttacker: computePostureCrackDamage(
          'perfect_deflect',
          attackerMaxGuard,
          attackerIsBoss
        ),
        energyGain: 18,
        hitstop: 0.078,
        shake: 14,
        grantCounterCrit: true,
      };
    }

    // Late Guard (mitigates 65% of damage, small posture chip, no counter crit)
    this.guardHoldTimer = 0;
    this.deflectStreak = 0;
    return {
      outcome: 'partial_guard',
      damageMult: 0.35,
      postureDamageToAttacker: Math.round(attackerMaxGuard * 0.08),
      energyGain: 6,
      hitstop: 0.036,
      shake: 7,
      grantCounterCrit: false,
    };
  }

  /** Adds directional camera kick + vector shake aligned with strike direction! */
  public addDirectionalImpact(dirX: number, dirY: number, shakeMag: number, punchDist = 0): void {
    const len = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / len;
    const ny = dirY / len;
    if (shakeMag >= this.shakeMag * 0.7) {
      this.shakeDirX = nx;
      this.shakeDirY = ny;
      this.shakeMag = Math.max(this.shakeMag, shakeMag);
    }
    if (punchDist > 0) {
      this.camPunchX = Math.max(-28, Math.min(28, this.camPunchX + nx * punchDist));
      this.camPunchY = Math.max(-18, Math.min(18, this.camPunchY + ny * punchDist));
    }
  }

  public update(rawDt: number, combatDt: number, holdInput = false): { shakeX: number; shakeY: number; punchX: number; punchY: number } {
    this.deflectWindowTimer = Math.max(0, this.deflectWindowTimer - combatDt);
    this.guardHoldTimer = Math.max(0, this.guardHoldTimer - combatDt);
    this.deflectCooldown = Math.max(0, this.deflectCooldown - combatDt);
    this.counterCritTimer = Math.max(0, this.counterCritTimer - combatDt);

    if (!holdInput && this.bufferTimer > 0) {
      this.bufferTimer = Math.max(0, this.bufferTimer - rawDt);
      if (this.bufferTimer <= 0) {
        this.bufferedAction = null;
      }
    }

    // Decay directional shake & camera punch smoothly using rawDt (works cleanly during hitstop)
    if (this.shakeMag > 0.1) {
      const jitter = (Math.random() - 0.5) * 0.55;
      const sign = Math.random() < 0.5 ? 1 : -1;
      this.shakeX = (this.shakeDirX * sign * 0.72 + jitter) * this.shakeMag;
      this.shakeY = (this.shakeDirY * sign * 0.55 + (Math.random() - 0.5) * 0.55) * this.shakeMag;
      this.shakeMag = Math.max(0, this.shakeMag - rawDt * 42);
    } else {
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    const punchDecay = Math.pow(0.001, rawDt);
    this.camPunchX *= punchDecay;
    this.camPunchY *= punchDecay;
    if (Math.abs(this.camPunchX) < 0.15) this.camPunchX = 0;
    if (Math.abs(this.camPunchY) < 0.15) this.camPunchY = 0;

    return {
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      punchX: this.camPunchX,
      punchY: this.camPunchY,
    };
  }
}
