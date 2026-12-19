import type { Fighter } from '../engineTypes';
import { killEntityTweens } from './triggerZoneSpawner';

export const TACTICAL_STALK_MIN_DIST = 220;
export const TACTICAL_STALK_MAX_DIST = 340;
export const TACTICAL_APPROACH_CHECK_MIN_SEC = 1.5;
export const TACTICAL_APPROACH_CHECK_MAX_SEC = 3.0;
export const TACTICAL_ATTACK_ANIM_SPEED_MIN = 1.25;
export const TACTICAL_ATTACK_ANIM_SPEED_MAX = 1.35;

const RANGED_SUPPORT_ARCHETYPES = new Set([
  'ranger',
  'cryomancer',
  'chrono_warden',
  'necro_summoner',
]);

export type TacticalEnemyMode = 'ATTACK' | 'STALK' | 'RANGED_SUPPORT';

export interface TacticalEnemyState {
  preferredSpacing: number;
  approachCooldown: number;
  strafeDir: 1 | -1;
  strafeFlipTimer: number;
  attackAnimSpeed: number;
  inStalk: boolean;
}

export interface TacticalPacingDecision {
  mode: TacticalEnemyMode;
  hasToken: boolean;
  /** Deliberately slower movement speed multiplier while approaching/stalking. */
  moveSpeedMult: number;
  /** Decoupled sharper attack windup/strike speed multiplier (1.25x–1.35x). */
  attackAnimSpeedMult: number;
  desiredSpacing: number;
  strafeDir: 1 | -1;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Attack Token / Slot Manager active ONLY when mapConfig.aiPacing === 'TACTICAL_SLOW' (Maps 6–8).
 * Maps 1–5 continue using the original rush AI and hasEnemyAttackToken().
 */
export class TacticalAiPacingManager {
  private active = false;
  private maxSimultaneousAttackers = 2;
  private readonly tokens = new Set<number>();
  private readonly states = new Map<number, TacticalEnemyState>();

  public activate(maxSimultaneousAttackers: number): void {
    this.dispose();
    this.active = true;
    this.maxSimultaneousAttackers = Math.max(1, Math.min(2, Math.floor(maxSimultaneousAttackers)));
  }

  public isActive(): boolean {
    return this.active;
  }

  public getActiveTokenCount(): number {
    return this.tokens.size;
  }

  public getMaxSimultaneousAttackers(): number {
    return this.maxSimultaneousAttackers;
  }

  private ensureState(enemyId: number): TacticalEnemyState {
    let st = this.states.get(enemyId);
    if (!st) {
      st = {
        preferredSpacing: randRange(TACTICAL_STALK_MIN_DIST, TACTICAL_STALK_MAX_DIST),
        approachCooldown: randRange(TACTICAL_APPROACH_CHECK_MIN_SEC, TACTICAL_APPROACH_CHECK_MAX_SEC),
        strafeDir: Math.random() < 0.5 ? 1 : -1,
        strafeFlipTimer: randRange(1.2, 2.4),
        attackAnimSpeed: randRange(TACTICAL_ATTACK_ANIM_SPEED_MIN, TACTICAL_ATTACK_ANIM_SPEED_MAX),
        inStalk: true,
      };
      this.states.set(enemyId, st);
    }
    return st;
  }

  public removeEnemy(enemy: Fighter): void {
    this.tokens.delete(enemy.id);
    this.states.delete(enemy.id);
    killEntityTweens(enemy as unknown as { view?: unknown });
  }

  /**
   * Updates token assignments and per-enemy stalk timers inside app.ticker (zero React state).
   */
  public refreshTokens(enemies: readonly Fighter[], playerX: number, dt: number): void {
    if (!this.active) return;

    const aliveById = new Map<number, Fighter>();
    for (const e of enemies) {
      if (e.state === 'death' || e.isDummy || e.archetype === 'duelist') continue;
      aliveById.set(e.id, e);
    }

    // Prune dead, stunned, or removed enemies
    for (const id of Array.from(this.tokens)) {
      const e = aliveById.get(id);
      if (!e || e.state === 'stunned' || e.state === 'grabbed' || e.state === 'thrown') {
        this.tokens.delete(id);
      }
    }
    for (const id of Array.from(this.states.keys())) {
      if (!aliveById.has(id)) {
        this.states.delete(id);
      }
    }

    const meleeCandidates: Fighter[] = [];
    for (const e of aliveById.values()) {
      const st = this.ensureState(e.id);
      st.strafeFlipTimer -= dt;
      if (st.strafeFlipTimer <= 0) {
        st.strafeDir = (st.strafeDir * -1) as 1 | -1;
        st.strafeFlipTimer = randRange(1.4, 2.8);
      }

      if (e.isBoss || RANGED_SUPPORT_ARCHETYPES.has(e.archetype)) {
        st.inStalk = false;
        continue;
      }

      if (this.tokens.has(e.id)) {
        st.inStalk = false;
        continue;
      }

      st.approachCooldown = Math.max(0, st.approachCooldown - dt);
      st.inStalk = true;
      if (st.approachCooldown <= 0 && e.state !== 'stunned' && e.state !== 'knockback') {
        meleeCandidates.push(e);
      }
    }

    // Grant available attack slots to closest ready melee enemies
    if (this.tokens.size < this.maxSimultaneousAttackers && meleeCandidates.length > 0) {
      meleeCandidates.sort((a, b) => Math.abs(a.x - playerX) - Math.abs(b.x - playerX));
      for (const candidate of meleeCandidates) {
        if (this.tokens.size >= this.maxSimultaneousAttackers) break;
        this.tokens.add(candidate.id);
        const st = this.ensureState(candidate.id);
        st.inStalk = false;
        st.approachCooldown = randRange(TACTICAL_APPROACH_CHECK_MIN_SEC, TACTICAL_APPROACH_CHECK_MAX_SEC);
      }
    }
  }

  public releaseTokenAfterAttack(enemyId: number): void {
    if (!this.active) return;
    if (this.tokens.delete(enemyId)) {
      const st = this.ensureState(enemyId);
      st.inStalk = true;
      st.preferredSpacing = randRange(TACTICAL_STALK_MIN_DIST, TACTICAL_STALK_MAX_DIST);
      st.approachCooldown = randRange(TACTICAL_APPROACH_CHECK_MIN_SEC, TACTICAL_APPROACH_CHECK_MAX_SEC);
    }
  }

  public getDecision(enemy: Fighter): TacticalPacingDecision {
    const st = this.ensureState(enemy.id);

    if (RANGED_SUPPORT_ARCHETYPES.has(enemy.archetype)) {
      return {
        mode: 'RANGED_SUPPORT',
        hasToken: false,
        moveSpeedMult: 0.78,
        attackAnimSpeedMult: st.attackAnimSpeed,
        desiredSpacing: st.preferredSpacing,
        strafeDir: st.strafeDir,
      };
    }

    const hasToken = enemy.isBoss || this.tokens.has(enemy.id);
    if (hasToken) {
      return {
        mode: 'ATTACK',
        hasToken: true,
        // Deliberately slower approach decoupled from faster 1.25x–1.35x strike anims
        moveSpeedMult: enemy.isBoss ? 0.84 : 0.72,
        attackAnimSpeedMult: st.attackAnimSpeed,
        desiredSpacing: enemy.isBoss ? 115 : 88,
        strafeDir: st.strafeDir,
      };
    }

    return {
      mode: 'STALK',
      hasToken: false,
      moveSpeedMult: 0.48,
      attackAnimSpeedMult: st.attackAnimSpeed,
      desiredSpacing: st.preferredSpacing,
      strafeDir: st.strafeDir,
    };
  }

  public getAttackAnimSpeedMult(enemyId: number): number {
    if (!this.active) return 1;
    return this.ensureState(enemyId).attackAnimSpeed;
  }

  public dispose(): void {
    this.tokens.clear();
    this.states.clear();
    this.active = false;
  }
}
