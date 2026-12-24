import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import type { DifficultyMode } from '../../types/mapExpansion';
import type { EnemyArchetype } from '../types';
import { killEntityTweens } from './triggerZoneSpawner';

export type EnemyTraitId =
  | 'LIFESTEAL'
  | 'SELF_HEAL'
  | 'ROOT_BIND'
  | 'COUNTER_SHIELD'
  | 'LINK_TETHER'
  | 'FAST_TEMPO'
  | 'SUMMONER'
  | 'STEALTH'
  | 'GROUND_AMBUSH'
  | 'AERIAL_GRAB'
  | 'VOLATILE_DEATH'
  | 'HARDCORE_SKILL_LOCK';

export type ActiveLockableSkill = 'E' | 'Q';

export interface SkillLockHudState {
  active: boolean;
  label: string | null;
  remainingSec: number;
  lockedSkills: ActiveLockableSkill[];
}

export interface EnemyTraitEntity {
  id: number;
  name: string;
  archetype: EnemyArchetype;
  isBoss: boolean;
  isDummy: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  scale: number;
  state: string;
  killed: boolean;
  staggerTimer: number;
  stunTimer: number;
  renderer: { container: Container };
}

export interface EnemyTraitUpdateContext {
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    hp: number;
    maxHp: number;
    state: string;
    invincibleTimer: number;
  };
  enemies: EnemyTraitEntity[];
  groundY: number;
  minX: number;
  maxX: number;
  difficultyMode: DifficultyMode;
  onDamagePlayer: (amount: number, knockbackX: number, label: string, sourceId?: number) => void;
  onDamageEnemy: (target: EnemyTraitEntity, amount: number, sourceX: number, label: string) => void;
  onDestroyHazardsInRadius?: (x: number, y: number, radius: number) => void;
  onSpawnMinion: (summoner: EnemyTraitEntity, spawnX: number, countIndex: number) => EnemyTraitEntity | null;
  onRemoveEnemyImmediate: (enemyId: number) => void;
  onFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void;
  onSkillLockChange?: (state: SkillLockHudState) => void;
}

interface TraitParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
}

interface AfterimageGhost {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: number;
}

interface RootTelegraph {
  x: number;
  y: number;
  timer: number;
  duration: number;
  sourceId: number;
}

interface GroundAmbushState {
  phase: 'idle' | 'burrow' | 'lock' | 'erupt';
  timer: number;
  targetX: number;
  cooldown: number;
  tweenProxy: { offsetY: number };
}

interface AerialGrabState {
  phase: 'idle' | 'hover' | 'dive' | 'lift' | 'drop';
  timer: number;
  cooldown: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  liftHeightY: number;
}

interface VolatilePending {
  x: number;
  y: number;
  sourceId: number;
  damage: number;
  radius: number;
  pulseProxy: { t: number; scale: number; alpha: number };
  tween: gsap.core.Tween | null;
  finished: boolean;
}

interface EnemyTraitRuntime {
  traits: Set<EnemyTraitId>;
  // SELF_HEAL
  selfHealCooldown: number;
  selfHealChannelTimer: number;
  selfHealTickAcc: number;
  // ROOT_BIND
  rootCooldown: number;
  // COUNTER_SHIELD
  counterShieldTimer: number;
  counterShieldCooldown: number;
  // LINK_TETHER
  tetherTargetId: number | null;
  // FAST_TEMPO
  fastTempoComboLeft: number;
  fastTempoRecoveryTimer: number;
  fastTempoAfterimageAcc: number;
  // SUMMONER
  summonCooldown: number;
  summonTelegraphTimer: number;
  summonPendingCount: number;
  activeMinionIds: Set<number>;
  // STEALTH
  stealthRevealTimer: number;
  stealthEyeFlashTimer: number;
  stealthDustAcc: number;
  // GROUND_AMBUSH
  ambush: GroundAmbushState;
  // AERIAL_GRAB
  grab: AerialGrabState;
  // VOLATILE_DEATH
  volatileTriggered: boolean;
  // Reference for cleanup
  viewRef: Container | null;
}

interface DiminishingReturnBucket {
  count: number;
  windowTimer: number;
  immuneTimer: number;
}

const DR_RESET_WINDOW_SEC = 10;
const DR_IMMUNE_SEC = 6;

const SKILL_LOCK_LABEL_VI = 'Bị khóa chiêu';
const SKILL_LOCK_DURATION_SEC = 3.5;
const SKILL_LOCK_ICD_SEC = 14;
const ELITE_SKILL_LOCK_CHANCE = 0.15;
const BOSS_SKILL_LOCK_CHANCE = 0.22;

const MAX_ACTIVE_SUMMONS = 4;
const VOLATILE_HIT_MASK = ['player', 'enemy'] as const;

export const ENEMY_TRAIT_LABELS: Record<EnemyTraitId, string> = {
  LIFESTEAL: 'Hút máu 25%',
  SELF_HEAL: 'Tự hồi phục',
  ROOT_BIND: 'Trói chân',
  COUNTER_SHIELD: 'Khiên phản đòn',
  LINK_TETHER: 'Liên kết hộ thể',
  FAST_TEMPO: 'Liên kích tốc độ',
  SUMMONER: 'Triệu hồi tay sai',
  STEALTH: 'Ẩn thân',
  GROUND_AMBUSH: 'Độn thổ tập kích',
  AERIAL_GRAB: 'Không kích bắt giữ',
  VOLATILE_DEATH: 'Tự bạo tử vong',
  HARDCORE_SKILL_LOCK: 'Khóa chiêu Hardcore',
};

/**
 * Data-driven default trait assignment for Survival Waves, Boss Rush, and Maps 6–8.
 * Maps 1–5 campaign stages never invoke this function.
 */
export function getDefaultTraitsForArchetype(
  archetype: EnemyArchetype,
  isBoss: boolean,
  mode: DifficultyMode = 'NORMAL'
): EnemyTraitId[] {
  const traits: EnemyTraitId[] = [];
  if (isBoss) {
    switch (archetype) {
      case 'boss_kurogane':
        traits.push('COUNTER_SHIELD', 'FAST_TEMPO', 'LIFESTEAL');
        break;
      case 'boss_vexa':
        traits.push('LIFESTEAL', 'ROOT_BIND', 'SUMMONER');
        break;
      case 'boss_raiden':
        traits.push('FAST_TEMPO', 'AERIAL_GRAB', 'COUNTER_SHIELD');
        break;
      case 'boss_ignis':
        traits.push('SELF_HEAL', 'GROUND_AMBUSH', 'VOLATILE_DEATH');
        break;
      case 'boss_eclipse':
        traits.push('STEALTH', 'LINK_TETHER', 'ROOT_BIND', 'LIFESTEAL');
        break;
      case 'boss_daritod':
        traits.push('COUNTER_SHIELD', 'FAST_TEMPO', 'LIFESTEAL');
        break;
      default:
        traits.push('COUNTER_SHIELD', 'LIFESTEAL');
        break;
    }
    if (mode === 'HARDCORE') traits.push('HARDCORE_SKILL_LOCK');
    return traits;
  }

  switch (archetype) {
    case 'assassin':
      traits.push('STEALTH', 'FAST_TEMPO');
      break;
    case 'shield':
      traits.push('COUNTER_SHIELD', 'LINK_TETHER');
      break;
    case 'ranger':
      traits.push('ROOT_BIND');
      break;
    case 'berserker':
      traits.push('LIFESTEAL', 'VOLATILE_DEATH');
      break;
    case 'cryomancer':
      traits.push('ROOT_BIND', 'SELF_HEAL');
      break;
    case 'chrono_warden':
      traits.push('LINK_TETHER', 'GROUND_AMBUSH');
      break;
    case 'necro_summoner':
      traits.push('SUMMONER', 'SELF_HEAL');
      break;
    case 'sky_stalker':
      traits.push('AERIAL_GRAB', 'STEALTH');
      break;
    case 'armor_breaker':
      traits.push('LIFESTEAL');
      break;
    case 'pressure_sniper':
      traits.push('FAST_TEMPO');
      break;
    case 'frost_hunter':
      traits.push('FAST_TEMPO');
      break;
    case 'trap_setter':
      traits.push('ROOT_BIND');
      break;
    case 'mutant_cocoon':
      traits.push('VOLATILE_DEATH');
      break;
    case 'void_lancer':
      traits.push('FAST_TEMPO', 'LIFESTEAL');
      break;
    case 'aegis_tactician':
      traits.push('COUNTER_SHIELD', 'LINK_TETHER');
      break;
    case 'mirage_weaver':
      traits.push('STEALTH', 'ROOT_BIND');
      break;
    case 'rift_stalker':
      traits.push('AERIAL_GRAB', 'FAST_TEMPO');
      break;
    case 'striker':
    default:
      traits.push('FAST_TEMPO');
      break;
  }

  if (
    mode === 'HARDCORE' &&
    (archetype === 'berserker' ||
      archetype === 'cryomancer' ||
      archetype === 'chrono_warden' ||
      archetype === 'necro_summoner' ||
      archetype === 'sky_stalker' ||
      archetype === 'void_lancer' ||
      archetype === 'aegis_tactician' ||
      archetype === 'mirage_weaver' ||
      archetype === 'rift_stalker')
  ) {
    traits.push('HARDCORE_SKILL_LOCK');
  }

  return traits;
}

function isEliteArchetype(archetype: EnemyArchetype): boolean {
  return (
    archetype === 'berserker' ||
    archetype === 'cryomancer' ||
    archetype === 'chrono_warden' ||
    archetype === 'necro_summoner' ||
    archetype === 'sky_stalker' ||
    archetype === 'void_lancer' ||
    archetype === 'aegis_tactician' ||
    archetype === 'mirage_weaver' ||
    archetype === 'rift_stalker'
  );
}

/**
 * Composable PixiJS v8 + GSAP enemy trait controller (all 12 traits + Hardcore Skill Lock).
 * Keeps combat visuals, telegraphs, particles, beams, and timers completely outside React.
 */
export class EnemyTraitSystem {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  private readonly runtimes = new Map<number, EnemyTraitRuntime>();
  private readonly particles: TraitParticle[] = [];
  private readonly ghosts: AfterimageGhost[] = [];
  private readonly rootTelegraphs: RootTelegraph[] = [];
  private readonly volatilePending: VolatilePending[] = [];

  // Player CC & Skill Lock state
  private rootBindTimer = 0;
  private rootDR: DiminishingReturnBucket = { count: 0, windowTimer: 0, immuneTimer: 0 };
  private grabDR: DiminishingReturnBucket = { count: 0, windowTimer: 0, immuneTimer: 0 };
  private grabbedByEnemyId: number | null = null;
  private grabElapsed = 0;

  private skillLockTimer = 0;
  private skillLockIcd = 0;
  private lockedSkills: ActiveLockableSkill[] = [];
  private lastEmittedLockKey = '0::';
  private activeClock = 0;

  constructor() {
    this.container.addChild(this.gfx);
  }

  public attachTraits(enemy: EnemyTraitEntity, traits: EnemyTraitId[]): void {
    if (enemy.isDummy || traits.length === 0) return;
    const existing = this.runtimes.get(enemy.id);
    if (existing) {
      for (const t of traits) existing.traits.add(t);
      existing.viewRef = enemy.renderer.container;
      return;
    }
    this.runtimes.set(enemy.id, {
      traits: new Set(traits),
      selfHealCooldown: 4.0,
      selfHealChannelTimer: 0,
      selfHealTickAcc: 0,
      rootCooldown: 5.5 + Math.random() * 2.5,
      counterShieldTimer: 0,
      counterShieldCooldown: 7.0 + Math.random() * 3.0,
      tetherTargetId: null,
      fastTempoComboLeft: 2 + Math.floor(Math.random() * 2),
      fastTempoRecoveryTimer: 0,
      fastTempoAfterimageAcc: 0,
      summonCooldown: 6.5,
      summonTelegraphTimer: 0,
      summonPendingCount: 0,
      activeMinionIds: new Set(),
      stealthRevealTimer: 0,
      stealthEyeFlashTimer: 0,
      stealthDustAcc: 0,
      ambush: {
        phase: 'idle',
        timer: 0,
        targetX: enemy.x,
        cooldown: 6.0 + Math.random() * 2.5,
        tweenProxy: { offsetY: 0 },
      },
      grab: {
        phase: 'idle',
        timer: 0,
        cooldown: 6.5 + Math.random() * 2.5,
        startX: enemy.x,
        startY: enemy.y,
        targetX: enemy.x,
        targetY: enemy.y,
        liftHeightY: enemy.y - 190,
      },
      volatileTriggered: false,
      viewRef: enemy.renderer.container,
    });
  }

  public hasTrait(enemyId: number, trait: EnemyTraitId): boolean {
    return this.runtimes.get(enemyId)?.traits.has(trait) ?? false;
  }

  public getAttackAnimSpeedMult(enemyId: number): number {
    const rt = this.runtimes.get(enemyId);
    if (!rt || !rt.traits.has('FAST_TEMPO')) return 1;
    return 1.3;
  }

  public isEnemyInvulnerable(enemyId: number): boolean {
    const rt = this.runtimes.get(enemyId);
    if (!rt) return false;
    return rt.ambush.phase === 'burrow' || rt.ambush.phase === 'lock';
  }

  public shouldHideHpBar(enemyId: number): boolean {
    const rt = this.runtimes.get(enemyId);
    if (!rt || !rt.traits.has('STEALTH')) return false;
    return rt.stealthRevealTimer <= 0 && rt.stealthEyeFlashTimer <= 0;
  }

  public isPlayerRooted(): boolean {
    return this.rootBindTimer > 0;
  }

  public isPlayerGrabbed(): boolean {
    return this.grabbedByEnemyId !== null;
  }

  public isSkillLocked(skill: ActiveLockableSkill): boolean {
    return this.skillLockTimer > 0 && this.lockedSkills.includes(skill);
  }

  public getSkillLockHudState(): SkillLockHudState {
    if (this.skillLockTimer <= 0 || this.lockedSkills.length === 0) {
      return {
        active: false,
        label: null,
        remainingSec: 0,
        lockedSkills: [],
      };
    }
    return {
      active: true,
      label: SKILL_LOCK_LABEL_VI,
      remainingSec: Number(this.skillLockTimer.toFixed(1)),
      lockedSkills: [...this.lockedSkills],
    };
  }

  public isEnemySelfHealing(enemyId: number): boolean {
    return (this.runtimes.get(enemyId)?.selfHealChannelTimer ?? 0) > 0;
  }

  public isEnemyInRecovery(enemyId: number): boolean {
    return (this.runtimes.get(enemyId)?.fastTempoRecoveryTimer ?? 0) > 0;
  }

  public isEnemyCounterShieldActive(enemyId: number): boolean {
    return (this.runtimes.get(enemyId)?.counterShieldTimer ?? 0) > 0;
  }

  public onEnemyAttackStart(enemy: EnemyTraitEntity): void {
    const rt = this.runtimes.get(enemy.id);
    if (!rt) return;
    if (rt.traits.has('STEALTH')) {
      rt.stealthEyeFlashTimer = 0.35;
      rt.stealthRevealTimer = Math.max(rt.stealthRevealTimer, 3.0);
    }
    if (rt.traits.has('FAST_TEMPO')) {
      rt.fastTempoComboLeft--;
      if (rt.fastTempoComboLeft <= 0) {
        rt.fastTempoRecoveryTimer = 1.0;
        rt.fastTempoComboLeft = 2 + Math.floor(Math.random() * 2);
      }
    }
  }

  /**
   * Applies LINK_TETHER 50% DR when another live enemy tethers to this target.
   */
  public modifyIncomingEnemyDamage(targetId: number, damage: number): number {
    if (damage <= 0) return damage;
    for (const rt of this.runtimes.values()) {
      if (rt.traits.has('LINK_TETHER') && rt.tetherTargetId === targetId) {
        return Math.max(1, Math.round(damage * 0.5));
      }
    }
    return damage;
  }

  /**
   * Handles incoming hit on an enemy:
   * - COUNTER_SHIELD reflects 40% damage + knockback
   * - SELF_HEAL interrupts on heavy/stun/knockup
   * - STEALTH reveals for 3.0s on AoE/hit
   * - AERIAL_GRAB releases player immediately if interrupted
   */
  public onEnemyHit(
    target: EnemyTraitEntity,
    actualDmg: number,
    isHeavyOrInterrupt: boolean,
    isAoE: boolean,
    ctx: Pick<EnemyTraitUpdateContext, 'onDamagePlayer' | 'onFloatingText' | 'player'>
  ): { reflected: boolean; blockedByBurrow: boolean } {
    const rt = this.runtimes.get(target.id);
    if (!rt) return { reflected: false, blockedByBurrow: false };

    if (rt.ambush.phase === 'burrow' || rt.ambush.phase === 'lock') {
      ctx.onFloatingText(target.x, target.y - 95, 'MIỄN SÁT THƯƠNG', 0x94a3b8, 15);
      return { reflected: false, blockedByBurrow: true };
    }

    if (rt.traits.has('STEALTH') && (isAoE || actualDmg > 0)) {
      rt.stealthRevealTimer = 3.0;
      rt.stealthEyeFlashTimer = 0;
    }

    if (isHeavyOrInterrupt) {
      if (rt.selfHealChannelTimer > 0) {
        rt.selfHealChannelTimer = 0;
        rt.selfHealCooldown = 15.0;
        ctx.onFloatingText(target.x, target.y - 118, 'NGẮT HỒI PHỤC!', 0x4ade80, 17);
      }
      if (this.grabbedByEnemyId === target.id) {
        this.releaseAerialGrab(target, ctx.player, ctx.onFloatingText, 'GIẢI THOÁT!');
      }
    }

    if (rt.counterShieldTimer > 0 && actualDmg > 0) {
      const reflectDmg = Math.max(1, Math.round(actualDmg * 0.4));
      const kbDir = ctx.player.x >= target.x ? 1 : -1;
      ctx.onDamagePlayer(reflectDmg, kbDir * 290, 'PHẢN ĐÒN 40%!', target.id);
      this.spawnParticles(target.x, target.y - 52, 8, 0x38bdf8, 160);
      return { reflected: true, blockedByBurrow: false };
    }

    return { reflected: false, blockedByBurrow: false };
  }

  /**
   * Called strictly after player took actual dealt damage (already past i-frame / block checks).
   * Handles LIFESTEAL (25% heal + red particles) and Hardcore Skill Lock (15% Elite / 22% Boss, 14s ICD).
   */
  public onEnemyDealtDamageToPlayer(
    attacker: EnemyTraitEntity,
    actualDamageDealt: number,
    isSpecialHit: boolean,
    difficultyMode: DifficultyMode,
    onFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void,
    onSkillLockChange?: (state: SkillLockHudState) => void
  ): void {
    if (actualDamageDealt <= 0) return;
    const rt = this.runtimes.get(attacker.id);
    if (!rt) return;

    if (rt.traits.has('LIFESTEAL') && attacker.hp > 0 && !attacker.killed) {
      const heal = Math.max(1, Math.round(actualDamageDealt * 0.25));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      this.spawnParticles(attacker.x, attacker.y - 52, 10, 0xef4444, 130);
      onFloatingText(attacker.x, attacker.y - 108, `+${heal}`, 0xf87171, 15);
    }

    if (
      difficultyMode === 'HARDCORE' &&
      isSpecialHit &&
      this.skillLockIcd <= 0 &&
      this.skillLockTimer <= 0 &&
      (attacker.isBoss || isEliteArchetype(attacker.archetype) || rt.traits.has('HARDCORE_SKILL_LOCK'))
    ) {
      const chance = attacker.isBoss ? BOSS_SKILL_LOCK_CHANCE : ELITE_SKILL_LOCK_CHANCE;
      if (Math.random() < chance) {
        this.triggerSkillLock(onFloatingText, attacker.x, attacker.y - 125, onSkillLockChange);
      }
    }
  }

  private triggerSkillLock(
    onFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void,
    x: number,
    y: number,
    onSkillLockChange?: (state: SkillLockHudState) => void
  ): void {
    // HARD INVARIANT: Never lock Basic Attack or Dash/Dodge — only active skills E and Q.
    const pool: ActiveLockableSkill[] = ['E', 'Q'];
    const lockCount = Math.random() < 0.45 ? 2 : 1;
    const selected: ActiveLockableSkill[] = [];
    if (lockCount === 2) {
      selected.push('E', 'Q');
    } else {
      selected.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    this.lockedSkills = selected;
    this.skillLockTimer = SKILL_LOCK_DURATION_SEC;
    this.skillLockIcd = SKILL_LOCK_ICD_SEC;
    onFloatingText(x, y, `${SKILL_LOCK_LABEL_VI} (${selected.join('/')})`, 0xf43f5e, 18);
    this.emitSkillLockIfChanged(onSkillLockChange);
  }

  /** Rebind ownership after checkpoint actors receive new runtime IDs. */
  public restoreSummonedMinion(summonerId: number, minionId: number): void {
    this.runtimes.get(summonerId)?.activeMinionIds.add(minionId);
  }

  /**
   * Handles death-time traits:
   * - SUMMONER: immediately destroy all active minions to prevent softlocks
   * - AERIAL_GRAB: release grabbed player immediately
   * - LINK_TETHER: break tether cleanly
   * - VOLATILE_DEATH: pulse red 1.0s via GSAP then detonate AoE with hitMask ['player', 'enemy']
   */
  public onEnemyDeath(enemy: EnemyTraitEntity, ctx: EnemyTraitUpdateContext): void {
    const rt = this.runtimes.get(enemy.id);
    // Break any tethers pointing to the dead enemy
    for (const other of this.runtimes.values()) {
      if (other.tetherTargetId === enemy.id) other.tetherTargetId = null;
    }

    if (!rt) return;

    // Immediately release player if grabbed by dying enemy
    if (this.grabbedByEnemyId === enemy.id) {
      this.releaseAerialGrab(enemy, ctx.player, ctx.onFloatingText, 'GIẢI THOÁT!');
    }

    // Immediately kill/destroy all minions owned by this Summoner
    if (rt.activeMinionIds.size > 0) {
      for (const minionId of Array.from(rt.activeMinionIds)) {
        rt.activeMinionIds.delete(minionId);
        const minion = ctx.enemies.find((e) => e.id === minionId);
        if (minion) {
          killEntityTweens(minion as unknown as { view?: unknown });
          killEntityTweens({ view: minion.renderer.container });
          this.runtimes.delete(minionId);
        }
        ctx.onRemoveEnemyImmediate(minionId);
      }
    }

    // Trigger VOLATILE_DEATH 1.0s red GSAP pulse before AoE detonation
    if (rt.traits.has('VOLATILE_DEATH') && !rt.volatileTriggered) {
      rt.volatileTriggered = true;
      const pulseProxy = { t: 0, scale: 0.35, alpha: 0.9 };
      const pending: VolatilePending = {
        x: enemy.x,
        y: enemy.y,
        sourceId: enemy.id,
        damage: enemy.isBoss ? 52 : 34,
        radius: enemy.isBoss ? 210 : 155,
        pulseProxy,
        tween: null,
        finished: false,
      };
      pending.tween = gsap.to(pulseProxy, {
        t: 1,
        scale: 1,
        alpha: 1,
        duration: 1.0,
        ease: 'power2.in',
        onComplete: () => {
          pending.finished = true;
        },
      });
      this.volatilePending.push(pending);
      ctx.onFloatingText(enemy.x, enemy.y - 102, 'SẮP TỰ BẠO!', 0xef4444, 18);
    }

    gsap.killTweensOf(rt.ambush.tweenProxy);
    killEntityTweens({ view: enemy.renderer.container });
    this.runtimes.delete(enemy.id);
  }

  public removeEnemy(enemyId: number, container?: Container): void {
    const rt = this.runtimes.get(enemyId);
    if (rt) {
      gsap.killTweensOf(rt.ambush.tweenProxy);
      if (rt.viewRef) gsap.killTweensOf(rt.viewRef);
      this.runtimes.delete(enemyId);
    }
    if (container) gsap.killTweensOf(container);
    for (const other of this.runtimes.values()) {
      other.activeMinionIds.delete(enemyId);
      if (other.tetherTargetId === enemyId) other.tetherTargetId = null;
    }
  }

  public update(dt: number, ctx: EnemyTraitUpdateContext): void {
    this.activeClock += dt;
    this.tickDRBucket(this.rootDR, dt);
    this.tickDRBucket(this.grabDR, dt);

    if (this.rootBindTimer > 0) {
      this.rootBindTimer = Math.max(0, this.rootBindTimer - dt);
      ctx.player.vx = 0;
    }
    if (this.skillLockIcd > 0) this.skillLockIcd = Math.max(0, this.skillLockIcd - dt);
    if (this.skillLockTimer > 0) {
      this.skillLockTimer = Math.max(0, this.skillLockTimer - dt);
      if (this.skillLockTimer <= 0) {
        this.lockedSkills = [];
      }
      this.emitSkillLockIfChanged(ctx.onSkillLockChange);
    }

    // Update pending ROOT_BIND telegraphs (0.5s warning circle under player)
    for (let i = this.rootTelegraphs.length - 1; i >= 0; i--) {
      const tele = this.rootTelegraphs[i];
      tele.timer += dt;
      if (tele.timer >= tele.duration) {
        const dist = Math.hypot(ctx.player.x - tele.x, ctx.player.y - tele.y);
        if (dist <= 78 && ctx.player.invincibleTimer <= 0) {
          const factor = this.consumeDR(this.rootDR);
          if (factor <= 0) {
            ctx.onFloatingText(ctx.player.x, ctx.player.y - 118, 'MIỄN TRÓI!', 0x38bdf8, 16);
          } else {
            this.rootBindTimer = Math.max(this.rootBindTimer, 1.8 * factor);
            ctx.player.vx = 0;
            ctx.onFloatingText(
              ctx.player.x,
              ctx.player.y - 118,
              factor < 1 ? 'TRÓI 50%!' : 'BỊ TRÓI CHÂN!',
              0x22c55e,
              18
            );
          }
        }
        this.rootTelegraphs.splice(i, 1);
      }
    }

    // Update per-enemy traits
    const liveEnemies = ctx.enemies.filter((e) => !e.killed && e.state !== 'death' && e.hp > 0);
    for (const enemy of liveEnemies) {
      const rt = this.runtimes.get(enemy.id);
      if (!rt) continue;
      rt.viewRef = enemy.renderer.container;

      this.updateSelfHeal(enemy, rt, dt, ctx);
      this.updateRootBind(enemy, rt, dt, ctx);
      this.updateCounterShield(enemy, rt, dt, ctx);
      this.updateLinkTether(enemy, rt, liveEnemies);
      this.updateFastTempo(enemy, rt, dt);
      this.updateSummoner(enemy, rt, dt, ctx);
      this.updateStealth(enemy, rt, dt);
      this.updateGroundAmbush(enemy, rt, dt, ctx);
      this.updateAerialGrab(enemy, rt, dt, ctx);
    }

    // Update VOLATILE_DEATH explosions (hitMask: ['player', 'enemy'])
    for (let i = this.volatilePending.length - 1; i >= 0; i--) {
      const v = this.volatilePending[i];
      if (!v.finished) continue;
      this.detonateVolatile(v, ctx);
      if (v.tween) v.tween.kill();
      this.volatilePending.splice(i, 1);
    }

    // Update particles & afterimages
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      g.life += dt;
      if (g.life >= g.maxLife) this.ghosts.splice(i, 1);
    }

    this.render(ctx.enemies);
  }

  private updateSelfHeal(
    enemy: EnemyTraitEntity,
    rt: EnemyTraitRuntime,
    dt: number,
    ctx: EnemyTraitUpdateContext
  ): void {
    if (!rt.traits.has('SELF_HEAL')) return;
    if (rt.selfHealCooldown > 0) rt.selfHealCooldown = Math.max(0, rt.selfHealCooldown - dt);

    if (rt.selfHealChannelTimer > 0) {
      rt.selfHealChannelTimer -= dt;
      rt.selfHealTickAcc += dt;
      const awayDir = enemy.x >= ctx.player.x ? 1 : -1;
      enemy.vx = awayDir * 90;
      if (rt.selfHealTickAcc >= 0.5) {
        rt.selfHealTickAcc -= 0.5;
        const healAmt = Math.max(1, Math.round(enemy.maxHp * 0.05 * 0.5));
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + healAmt);
        this.spawnParticles(enemy.x, enemy.y - 45, 5, 0x4ade80, 90);
      }
      if (rt.selfHealChannelTimer <= 0) {
        rt.selfHealCooldown = 15.0;
      }
      return;
    }

    if (
      rt.selfHealCooldown <= 0 &&
      enemy.hp / Math.max(1, enemy.maxHp) < 0.5 &&
      enemy.staggerTimer <= 0 &&
      enemy.stunTimer <= 0
    ) {
      rt.selfHealChannelTimer = 4.0;
      rt.selfHealTickAcc = 0;
      ctx.onFloatingText(enemy.x, enemy.y - 115, 'TỰ HỒI PHỤC!', 0x4ade80, 16);
    }
  }

  private updateRootBind(
    enemy: EnemyTraitEntity,
    rt: EnemyTraitRuntime,
    dt: number,
    ctx: EnemyTraitUpdateContext
  ): void {
    if (!rt.traits.has('ROOT_BIND')) return;
    if (rt.rootCooldown > 0) {
      rt.rootCooldown = Math.max(0, rt.rootCooldown - dt);
      return;
    }
    const dist = Math.abs(ctx.player.x - enemy.x);
    if (dist <= 560 && enemy.staggerTimer <= 0 && enemy.stunTimer <= 0) {
      rt.rootCooldown = 9.0 + Math.random() * 2.5;
      this.rootTelegraphs.push({
        x: ctx.player.x,
        y: ctx.groundY,
        timer: 0,
        duration: 0.5,
        sourceId: enemy.id,
      });
    }
  }

  private updateCounterShield(
    enemy: EnemyTraitEntity,
    rt: EnemyTraitRuntime,
    dt: number,
    ctx: EnemyTraitUpdateContext
  ): void {
    if (!rt.traits.has('COUNTER_SHIELD')) return;
    if (rt.counterShieldTimer > 0) {
      rt.counterShieldTimer = Math.max(0, rt.counterShieldTimer - dt);
      return;
    }
    if (rt.counterShieldCooldown > 0) {
      rt.counterShieldCooldown = Math.max(0, rt.counterShieldCooldown - dt);
      return;
    }
    const dist = Math.abs(ctx.player.x - enemy.x);
    if (dist <= 260 && enemy.staggerTimer <= 0 && enemy.stunTimer <= 0) {
      rt.counterShieldTimer = 1.8;
      rt.counterShieldCooldown = 10.0 + Math.random() * 3.0;
      ctx.onFloatingText(enemy.x, enemy.y - 115, 'KHIÊN PHẢN ĐÒN!', 0x38bdf8, 16);
    }
  }

  private updateLinkTether(
    enemy: EnemyTraitEntity,
    rt: EnemyTraitRuntime,
    liveEnemies: EnemyTraitEntity[]
  ): void {
    if (!rt.traits.has('LINK_TETHER')) return;
    const current = rt.tetherTargetId !== null
      ? liveEnemies.find((e) => e.id === rt.tetherTargetId && e.id !== enemy.id)
      : null;
    if (current) return;

    let best: EnemyTraitEntity | null = null;
    let bestDist = Infinity;
    for (const candidate of liveEnemies) {
      if (candidate.id === enemy.id) continue;
      const d = Math.hypot(candidate.x - enemy.x, candidate.y - enemy.y);
      if (d < 620 && d < bestDist) {
        bestDist = d;
        best = candidate;
      }
    }
    rt.tetherTargetId = best ? best.id : null;
  }

  private updateFastTempo(enemy: EnemyTraitEntity, rt: EnemyTraitRuntime, dt: number): void {
    if (!rt.traits.has('FAST_TEMPO')) return;
    if (rt.fastTempoRecoveryTimer > 0) {
      rt.fastTempoRecoveryTimer = Math.max(0, rt.fastTempoRecoveryTimer - dt);
      enemy.vx *= 0.85;
      return;
    }
    if (Math.abs(enemy.vx) > 180 || enemy.state.startsWith('enemy')) {
      rt.fastTempoAfterimageAcc += dt;
      if (rt.fastTempoAfterimageAcc >= 0.06) {
        rt.fastTempoAfterimageAcc = 0;
        this.ghosts.push({
          x: enemy.x,
          y: enemy.y - 48,
          life: 0,
          maxLife: 0.24,
          color: 0xf97316,
        });
      }
    }
  }

  private updateSummoner(
    enemy: EnemyTraitEntity,
    rt: EnemyTraitRuntime,
    dt: number,
    ctx: EnemyTraitUpdateContext
  ): void {
    if (!rt.traits.has('SUMMONER')) return;
    // Prune dead minion ids
    for (const mid of Array.from(rt.activeMinionIds)) {
      const alive = ctx.enemies.some((e) => e.id === mid && !e.killed && e.hp > 0);
      if (!alive) rt.activeMinionIds.delete(mid);
    }

    if (rt.summonTelegraphTimer > 0) {
      rt.summonTelegraphTimer -= dt;
      if (rt.summonTelegraphTimer <= 0) {
        const room = MAX_ACTIVE_SUMMONS - rt.activeMinionIds.size;
        const count = Math.min(room, rt.summonPendingCount);
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) * 0.5) * 90;
          const spawnX = Math.max(ctx.minX, Math.min(ctx.maxX, enemy.x + offset));
          const minion = ctx.onSpawnMinion(enemy, spawnX, i);
          if (minion) {
            rt.activeMinionIds.add(minion.id);
            this.spawnParticles(spawnX, ctx.groundY - 24, 8, 0xa855f7, 130);
          }
        }
        rt.summonPendingCount = 0;
        rt.summonCooldown = 11.0;
      }
      return;
    }

    if (rt.summonCooldown > 0) {
      rt.summonCooldown = Math.max(0, rt.summonCooldown - dt);
      return;
    }
    if (rt.activeMinionIds.size < MAX_ACTIVE_SUMMONS && enemy.staggerTimer <= 0 && enemy.stunTimer <= 0) {
      rt.summonTelegraphTimer = 1.2;
      rt.summonPendingCount = Math.random() < 0.5 ? 2 : 3;
      ctx.onFloatingText(enemy.x, enemy.y - 118, 'TRIỆU HỒI!', 0xc084fc, 16);
    }
  }

  private updateStealth(enemy: EnemyTraitEntity, rt: EnemyTraitRuntime, dt: number): void {
    if (!rt.traits.has('STEALTH')) return;
    if (rt.stealthRevealTimer > 0) rt.stealthRevealTimer = Math.max(0, rt.stealthRevealTimer - dt);
    if (rt.stealthEyeFlashTimer > 0) rt.stealthEyeFlashTimer = Math.max(0, rt.stealthEyeFlashTimer - dt);

    const isHidden = rt.stealthRevealTimer <= 0 && rt.stealthEyeFlashTimer <= 0;
    enemy.renderer.container.alpha = isHidden ? 0.08 : 1.0;

    if (isHidden && Math.abs(enemy.vx) > 20) {
      rt.stealthDustAcc += dt;
      if (rt.stealthDustAcc >= 0.14) {
        rt.stealthDustAcc = 0;
        this.particles.push({
          x: enemy.x,
          y: enemy.y - 4,
          vx: (Math.random() - 0.5) * 28,
          vy: -18 - Math.random() * 14,
          life: 0,
          maxLife: 0.42,
          radius: 4,
          color: 0xcbd5e1,
        });
      }
    }
  }

  private updateGroundAmbush(
    enemy: EnemyTraitEntity,
    rt: EnemyTraitRuntime,
    dt: number,
    ctx: EnemyTraitUpdateContext
  ): void {
    if (!rt.traits.has('GROUND_AMBUSH')) return;
    const amb = rt.ambush;

    if (amb.phase === 'idle') {
      if (amb.cooldown > 0) {
        amb.cooldown = Math.max(0, amb.cooldown - dt);
        return;
      }
      if (Math.abs(ctx.player.x - enemy.x) <= 520 && enemy.staggerTimer <= 0 && enemy.stunTimer <= 0) {
        amb.phase = 'burrow';
        amb.timer = 0;
        amb.targetX = Math.max(ctx.minX, Math.min(ctx.maxX, ctx.player.x));
        amb.tweenProxy.offsetY = 0;
        gsap.killTweensOf(amb.tweenProxy);
        gsap.to(amb.tweenProxy, { offsetY: 72, duration: 0.42, ease: 'power2.in' });
        enemy.renderer.container.alpha = 0.2;
        ctx.onFloatingText(enemy.x, enemy.y - 102, 'ĐỘN THỔ!', 0xf59e0b, 16);
      }
      return;
    }

    amb.timer += dt;
    enemy.vx = 0;

    if (amb.phase === 'burrow') {
      // Lock target X at 0.5s — stop tracking so player can dash out!
      if (amb.timer >= 0.5) {
        amb.phase = 'lock';
        amb.timer = 0;
        amb.targetX = Math.max(ctx.minX, Math.min(ctx.maxX, ctx.player.x));
        enemy.x = amb.targetX;
      }
      return;
    }

    if (amb.phase === 'lock') {
      // Show 0.7s ground crack / red warning circle before erupting upward via GSAP
      if (amb.timer >= 0.7) {
        amb.phase = 'erupt';
        amb.timer = 0;
        enemy.renderer.container.alpha = 1.0;
        gsap.killTweensOf(amb.tweenProxy);
        gsap.killTweensOf(enemy.renderer.container);
        gsap.fromTo(
          amb.tweenProxy,
          { offsetY: 60 },
          { offsetY: 0, duration: 0.28, ease: 'back.out(1.7)' }
        );
        this.spawnParticles(amb.targetX, ctx.groundY - 12, 14, 0xf97316, 220);
        if (Math.abs(ctx.player.x - amb.targetX) <= 88 && Math.abs(ctx.player.y - ctx.groundY) <= 110) {
          const kbDir = ctx.player.x >= amb.targetX ? 1 : -1;
          ctx.onDamagePlayer(enemy.isBoss ? 44 : 28, kbDir * 240, 'ĐỘN THỔ TẬP KÍCH!', enemy.id);
        }
      }
      return;
    }

    if (amb.phase === 'erupt' && amb.timer >= 0.35) {
      amb.phase = 'idle';
      amb.cooldown = 9.5 + Math.random() * 2.5;
      amb.tweenProxy.offsetY = 0;
    }
  }

  private updateAerialGrab(
    enemy: EnemyTraitEntity,
    rt: EnemyTraitRuntime,
    dt: number,
    ctx: EnemyTraitUpdateContext
  ): void {
    if (!rt.traits.has('AERIAL_GRAB')) return;
    const g = rt.grab;

    if (g.phase === 'idle') {
      if (g.cooldown > 0) {
        g.cooldown = Math.max(0, g.cooldown - dt);
        return;
      }
      const dist = Math.abs(ctx.player.x - enemy.x);
      if (
        this.grabbedByEnemyId === null &&
        dist > 95 &&
        dist < 420 &&
        enemy.staggerTimer <= 0 &&
        enemy.stunTimer <= 0
      ) {
        g.phase = 'hover';
        g.timer = 0;
        g.startX = enemy.x;
        g.startY = Math.min(enemy.y, ctx.groundY - 135);
        g.targetX = Math.max(ctx.minX, Math.min(ctx.maxX, ctx.player.x));
        g.targetY = ctx.player.y;
        enemy.y = g.startY;
        ctx.onFloatingText(enemy.x, enemy.y - 98, 'KHÔNG KÍCH!', 0xfacc15, 16);
      }
      return;
    }

    g.timer += dt;

    if (g.phase === 'hover') {
      enemy.vx = 0;
      enemy.vy = 0;
      // 0.6s yellow dive trajectory telegraph
      if (g.timer >= 0.6) {
        g.phase = 'dive';
        g.timer = 0;
        g.startX = enemy.x;
        g.startY = enemy.y;
      }
      return;
    }

    if (g.phase === 'dive') {
      const progress = Math.min(1, g.timer / 0.28);
      enemy.x = g.startX + (g.targetX - g.startX) * progress;
      enemy.y = g.startY + (g.targetY - g.startY) * progress;
      if (
        Math.hypot(ctx.player.x - enemy.x, ctx.player.y - enemy.y) <= 72 &&
        ctx.player.invincibleTimer <= 0
      ) {
        const factor = this.consumeDR(this.grabDR);
        if (factor <= 0) {
          ctx.onFloatingText(ctx.player.x, ctx.player.y - 118, 'MIỄN BẮT GIỮ!', 0x38bdf8, 16);
          g.phase = 'idle';
          g.cooldown = 8.5;
          return;
        }
        this.grabbedByEnemyId = enemy.id;
        this.grabElapsed = 0;
        g.phase = 'lift';
        g.timer = 0;
        g.liftHeightY = ctx.groundY - 210;
        ctx.onFloatingText(ctx.player.x, ctx.player.y - 122, 'BỊ BẮT GIỮ!', 0xfacc15, 18);
        return;
      }
      if (progress >= 1) {
        g.phase = 'idle';
        g.cooldown = 8.0;
      }
      return;
    }

    if (g.phase === 'lift') {
      this.grabElapsed += dt;
      // Enforce maxGrabDuration = 2.0s and interrupt release
      const maxDur = 2.0;
      if (this.grabElapsed >= maxDur || enemy.staggerTimer > 0 || enemy.stunTimer > 0 || enemy.killed) {
        this.releaseAerialGrab(enemy, ctx.player, ctx.onFloatingText, 'THẢ RƠI!');
        return;
      }
      const dropX = Math.max(ctx.minX, Math.min(ctx.maxX, enemy.x));
      enemy.x = dropX;
      enemy.y += (g.liftHeightY - enemy.y) * Math.min(1, dt * 8);
      ctx.player.x = dropX;
      ctx.player.y = enemy.y + 32;
      ctx.player.vx = 0;
      ctx.player.vy = 0;
      if (g.timer >= 0.78) {
        g.phase = 'drop';
        g.timer = 0;
        // Release player clamped strictly inside map bounds for fall-impact damage
        ctx.player.x = Math.max(ctx.minX, Math.min(ctx.maxX, dropX));
        ctx.player.y = ctx.groundY;
        this.grabbedByEnemyId = null;
        this.grabElapsed = 0;
        ctx.onDamagePlayer(enemy.isBoss ? 48 : 32, 0, 'RƠI TỰ DO!', enemy.id);
        this.spawnParticles(ctx.player.x, ctx.groundY - 10, 12, 0xfacc15, 180);
      }
      return;
    }

    if (g.phase === 'drop' && g.timer >= 0.35) {
      g.phase = 'idle';
      g.cooldown = 10.0;
    }
  }

  private releaseAerialGrab(
    enemy: EnemyTraitEntity,
    player: EnemyTraitUpdateContext['player'],
    onFloatingText: EnemyTraitUpdateContext['onFloatingText'],
    label: string
  ): void {
    const rt = this.runtimes.get(enemy.id);
    if (rt) {
      rt.grab.phase = 'idle';
      rt.grab.cooldown = 9.0;
    }
    if (this.grabbedByEnemyId === enemy.id) {
      this.grabbedByEnemyId = null;
      this.grabElapsed = 0;
      player.vy = -120;
      onFloatingText(player.x, player.y - 110, label, 0xfde047, 16);
    }
  }

  private detonateVolatile(v: VolatilePending, ctx: EnemyTraitUpdateContext): void {
    this.spawnParticles(v.x, v.y - 36, 18, 0xef4444, 280);
    ctx.onFloatingText(v.x, v.y - 108, 'NỔ TỰ BẠO!', 0xef4444, 20);

    // hitMask: ['player', 'enemy']
    if (VOLATILE_HIT_MASK.includes('player')) {
      const distPlayer = Math.hypot(ctx.player.x - v.x, ctx.player.y - v.y);
      if (distPlayer <= v.radius) {
        const kbDir = ctx.player.x >= v.x ? 1 : -1;
        ctx.onDamagePlayer(v.damage, kbDir * 280, 'TỰ BẠO!', v.sourceId);
      }
    }
    if (VOLATILE_HIT_MASK.includes('enemy')) {
      for (const e of ctx.enemies) {
        if (e.id === v.sourceId || e.killed || e.state === 'death' || e.hp <= 0) continue;
        const d = Math.hypot(e.x - v.x, e.y - v.y);
        if (d <= v.radius) {
          ctx.onDamageEnemy(e, Math.round(v.damage * 0.85), v.x, 'CHÁY LAN!');
        }
      }
    }
    ctx.onDestroyHazardsInRadius?.(v.x, v.y, v.radius);
  }

  private consumeDR(bucket: DiminishingReturnBucket): number {
    if (bucket.immuneTimer > 0) return 0;
    bucket.count++;
    bucket.windowTimer = DR_RESET_WINDOW_SEC;
    if (bucket.count === 1) return 1.0;
    if (bucket.count === 2) return 0.5;
    bucket.immuneTimer = DR_IMMUNE_SEC;
    bucket.count = 0;
    return 0;
  }

  private tickDRBucket(bucket: DiminishingReturnBucket, dt: number): void {
    if (bucket.immuneTimer > 0) bucket.immuneTimer = Math.max(0, bucket.immuneTimer - dt);
    if (bucket.windowTimer > 0) {
      bucket.windowTimer = Math.max(0, bucket.windowTimer - dt);
      if (bucket.windowTimer <= 0) bucket.count = 0;
    }
  }

  private emitSkillLockIfChanged(cb?: (state: SkillLockHudState) => void): void {
    if (!cb) return;
    const state = this.getSkillLockHudState();
    const key = state.active
      ? `1:${Math.ceil(state.remainingSec)}:${state.lockedSkills.join(',')}`
      : '0::';
    if (key !== this.lastEmittedLockKey) {
      this.lastEmittedLockKey = key;
      cb(state);
    }
  }

  private spawnParticles(x: number, y: number, count: number, color: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.65) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        radius: 3 + Math.random() * 3,
        color,
      });
    }
  }

  private render(enemies: EnemyTraitEntity[]): void {
    const g = this.gfx;
    g.clear();

    // Afterimages for FAST_TEMPO
    for (const ghost of this.ghosts) {
      const alpha = Math.max(0, 1 - ghost.life / ghost.maxLife) * 0.35;
      g.circle(ghost.x, ghost.y, 18).fill({ color: ghost.color, alpha });
    }

    // ROOT_BIND ground telegraphs
    for (const tele of this.rootTelegraphs) {
      const p = Math.min(1, tele.timer / tele.duration);
      g.ellipse(tele.x, tele.y - 2, 74 * (0.4 + 0.6 * p), 14).stroke({ color: 0x22c55e, width: 3, alpha: 0.9 });
      g.ellipse(tele.x, tele.y - 2, 74 * p, 12).fill({ color: 0x22c55e, alpha: 0.16 });
    }

    // VOLATILE_DEATH GSAP pulse rings
    for (const v of this.volatilePending) {
      const blink = 0.55 + 0.45 * Math.sin(v.pulseProxy.t * Math.PI * 10);
      g.circle(v.x, v.y - 36, v.radius * v.pulseProxy.scale).fill({ color: 0xef4444, alpha: 0.16 * blink });
      g.circle(v.x, v.y - 36, v.radius).stroke({ color: 0xef4444, width: 3, alpha: 0.8 * blink });
    }

    // Per-enemy trait visuals
    const enemyById = new Map(enemies.map((e) => [e.id, e]));
    for (const [enemyId, rt] of this.runtimes.entries()) {
      const e = enemyById.get(enemyId);
      if (!e || e.killed || e.state === 'death') continue;

      if (rt.selfHealChannelTimer > 0) {
        const pulse = 1 + 0.12 * Math.sin(this.activeClock * 10);
        g.circle(e.x, e.y - 50, 56 * pulse).stroke({ color: 0x4ade80, width: 3, alpha: 0.85 });
        g.ellipse(e.x, e.y - 2, 54 * pulse, 12).fill({ color: 0x4ade80, alpha: 0.18 });
      }

      if (rt.counterShieldTimer > 0) {
        g.circle(e.x, e.y - 50, 62).stroke({ color: 0x38bdf8, width: 4, alpha: 0.9 });
        g.circle(e.x, e.y - 50, 58).fill({ color: 0x38bdf8, alpha: 0.15 });
      }

      if (rt.tetherTargetId !== null) {
        const ally = enemyById.get(rt.tetherTargetId);
        if (ally && !ally.killed && ally.state !== 'death') {
          g.moveTo(e.x, e.y - 48).lineTo(ally.x, ally.y - 48).stroke({ color: 0x38bdf8, width: 4, alpha: 0.78 });
          g.circle(ally.x, ally.y - 48, 34).stroke({ color: 0x7dd3fc, width: 2, alpha: 0.65 });
        }
      }

      if (rt.summonTelegraphTimer > 0) {
        const pulse = 0.7 + 0.3 * Math.sin(this.activeClock * 14);
        g.ellipse(e.x, e.y - 2, 92 * pulse, 18).stroke({ color: 0xc084fc, width: 3, alpha: 0.9 });
      }

      if (rt.stealthEyeFlashTimer > 0) {
        g.moveTo(e.x - 14, e.y - 82).lineTo(e.x + 14, e.y - 82).stroke({ color: 0xf43f5e, width: 3, alpha: 1 });
        g.moveTo(e.x, e.y - 96).lineTo(e.x, e.y - 68).stroke({ color: 0xf43f5e, width: 3, alpha: 1 });
      }

      if (rt.ambush.phase === 'lock') {
        g.ellipse(rt.ambush.targetX, e.y - 2, 82, 16).stroke({ color: 0xef4444, width: 4, alpha: 0.95 });
        g.ellipse(rt.ambush.targetX, e.y - 2, 68, 12).fill({ color: 0xef4444, alpha: 0.22 });
      }

      if (rt.grab.phase === 'hover') {
        g.moveTo(e.x, e.y).lineTo(rt.grab.targetX, rt.grab.targetY).stroke({ color: 0xfacc15, width: 4, alpha: 0.88 });
        g.circle(rt.grab.targetX, rt.grab.targetY - 10, 26).stroke({ color: 0xfacc15, width: 3, alpha: 0.85 });
      }
    }

    // Particles (heal reds, heal greens, ambush sparks, etc.)
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      g.circle(p.x, p.y, p.radius).fill({ color: p.color, alpha });
    }
  }

  public dispose(): void {
    for (const v of this.volatilePending) {
      if (v.tween) v.tween.kill();
      gsap.killTweensOf(v.pulseProxy);
    }
    this.volatilePending.length = 0;

    for (const rt of this.runtimes.values()) {
      gsap.killTweensOf(rt.ambush.tweenProxy);
      if (rt.viewRef) gsap.killTweensOf(rt.viewRef);
    }
    this.runtimes.clear();
    this.particles.length = 0;
    this.ghosts.length = 0;
    this.rootTelegraphs.length = 0;
    this.rootBindTimer = 0;
    this.grabbedByEnemyId = null;
    this.grabElapsed = 0;
    this.skillLockTimer = 0;
    this.skillLockIcd = 0;
    this.lockedSkills = [];
    this.lastEmittedLockKey = '0::';
    this.gfx.clear();
  }
}
