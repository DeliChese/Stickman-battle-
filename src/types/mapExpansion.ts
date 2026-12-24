import type { HeroTier } from '../game/types';

export type DifficultyMode = 'NORMAL' | 'HARDCORE';

export type ExpansionMapNumber = 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type ExpansionMapId = 'map6' | 'map7' | 'map8' | 'map9' | 'map10' | 'map11' | 'map12';

export type AiPacingMode = 'TACTICAL_SLOW';

export type ExpansionStageProgressKey =
  | 'map6_normal_stage'
  | 'map6_hardcore_stage'
  | 'map7_normal_stage'
  | 'map7_hardcore_stage'
  | 'map8_normal_stage'
  | 'map8_hardcore_stage'
  | 'map9_normal_stage'
  | 'map9_hardcore_stage'
  | 'map10_normal_stage'
  | 'map10_hardcore_stage'
  | 'map11_normal_stage'
  | 'map11_hardcore_stage'
  | 'map12_normal_stage'
  | 'map12_hardcore_stage';

/**
 * Additive debuff modifiers. Negative deltas reduce ATK/DEF/Heal,
 * positive cooldownDelta increases skill cooldown duration.
 */
export interface MapDebuffConfig {
  /** Additive multiplier delta (e.g., -0.15 means -15% ATK). */
  atkDelta: number;
  /** Additive multiplier delta (e.g., -0.15 means -15% DEF). */
  defDelta: number;
  /** Additive multiplier delta (e.g., +0.15 means +15% Cooldown). */
  cooldownDelta: number;
  /** Additive multiplier delta (e.g., -0.10 means -10% Heal/Lifesteal). */
  healLifestealDelta: number;
}

export interface DebuffBadge {
  id: string;
  label: string;
  stat: 'ATK' | 'DEF' | 'CD' | 'HEAL';
  source: 'NORMAL' | 'HARDCORE';
}

export interface EffectiveDebuffMultipliers {
  atkMult: number;
  defMult: number;
  cooldownMult: number;
  healLifestealMult: number;
  badges: DebuffBadge[];
}

export interface HardcoreMilestoneShardDrop {
  min: number;
  max: number;
}

export interface DuplicateHeroConversion {
  shards: number;
  souls: number;
}

export interface ExpansionMapScalingResult {
  mapNumber: ExpansionMapNumber;
  stage: number;
  mode: DifficultyMode;
  hpMult: number;
  atkMult: number;
  defMult: number;
  /** Hardcore NEVER alters enemy movement speed or attack speed. */
  moveSpeedMult: 1;
  attackSpeedMult: 1;
}

export type HazardType = 'TOXIC_TANK' | 'COLLAPSING_PILLAR' | 'LIGHTNING_PYLON';
export type HazardDestructibility = 'PERIODIC' | 'DESTRUCTIBLE' | 'BOTH';
export type HazardHitTarget = 'player' | 'enemy';

export interface HazardDamagePercents {
  player: number;
  enemy: number;
  boss: number;
}

export interface MapHazardConfig {
  id: string;
  type: HazardType;
  labelVi: string;
  alertLabelVi: string;
  intervalSec: number;
  telegraphSec: number;
  destructibility: HazardDestructibility;
  hitMask: readonly HazardHitTarget[];
  /** Number of hits required to trigger early (TOXIC_TANK). */
  hitsToTrigger?: number;
  /** Destructible base HP (COLLAPSING_PILLAR). */
  baseHp?: number;
  /** Active cloud/zone duration in seconds (TOXIC_TANK). */
  durationSec?: number;
  /** Horizontal half-width or radius of the hazard zone in pixels. */
  radius: number;
  /** World X positions (or start/end pairs for LIGHTNING_PYLON). */
  placements: readonly { x: number; endX?: number; heightOffset?: number }[];
}

export interface HazardAlertHudState {
  active: boolean;
  label: string | null;
  type: HazardType | null;
  countdownSec: number;
}

export interface ActiveMapDebuffHudItem {
  id: string;
  labelVi: string;
  valueText: string;
  source: 'NORMAL' | 'HARDCORE' | 'HAZARD';
}

export interface ExpansionMapConfig {
  id: ExpansionMapId;
  mapNumber: ExpansionMapNumber;
  name: string;
  subtitle: string;
  difficultyLabel: string;
  accentHex: string;
  stageCount: 20;
  /**
   * Scaled to the current game's 50px/m arena (Maps 1–5 are 5000px = 100m).
   */
  worldWidth: number;
  worldWidthMeters: number;
  aiPacing: AiPacingMode;
  maxSimultaneousAttackers: 2;
  /** Map 1–5 remain untouched; these flags isolate Maps 6–8 features. */
  isExpansionMap: true;
  combatEnabled: boolean;
  requiresPreviousMapCleared: 'astral_void_spire' | 'map6' | 'map7' | 'map8' | 'map9' | 'map10' | 'map11';
  /** Maps 9-12 require all 8 Celestial Eclipse Stones socketed & the Circular Gate opened. */
  requiresCelestialGate?: boolean;
  normalDebuffs: MapDebuffConfig;
  hardcoreExtraDebuffs: MapDebuffConfig;
  hardcoreMilestoneShardDrop: HardcoreMilestoneShardDrop;
  hazards: readonly MapHazardConfig[];
  hazardSummary: string;
  terrainSummary: string;
  tierSummary: string;
  pillarEffectSummary: string;
  jumpPadSummary: string;
  signatureTerrainTitle: string;
  signatureTerrainSummary: string;
  explosivePropSummary: string;
}

/**
 * Separate 20-stage progress tracking per map and per difficulty mode.
 */
export interface ExpansionProgressState {
  map6_normal_stage: number;
  map6_hardcore_stage: number;
  map7_normal_stage: number;
  map7_hardcore_stage: number;
  map8_normal_stage: number;
  map8_hardcore_stage: number;
  map9_normal_stage: number;
  map9_hardcore_stage: number;
  map10_normal_stage: number;
  map10_hardcore_stage: number;
  map11_normal_stage: number;
  map11_hardcore_stage: number;
  map12_normal_stage: number;
  map12_hardcore_stage: number;
  selectedDifficultyMode: DifficultyMode;
}

export type DuplicateHeroTier = Extract<HeroTier, 'A' | 'S' | 'S+'>;

export type HardcoreMilestoneRewardKind = 'SOULS' | 'SHARDS' | 'EMERALDS' | 'FULL_HERO';

export interface RewardRange {
  min: number;
  max: number;
}

export interface FullHeroSubWeights {
  A: number;
  S: number;
  'S+': number;
}

export interface NormalStageGearDrop {
  gearId: string;
  gearName: string;
  rarity: string;
}

export interface NormalStageRewardResult {
  mode: DifficultyMode;
  mapId: ExpansionMapId;
  stage: number;
  soulsEarned: number;
  emeraldsEarned: 0;
  gearDrop: NormalStageGearDrop | null;
}

export interface HardcoreMilestoneRewardResult {
  mode: 'HARDCORE';
  mapId: ExpansionMapId;
  stage: number;
  kind: HardcoreMilestoneRewardKind;
  soulsEarned: number;
  emeraldsEarned: number;
  heroId?: string;
  heroName?: string;
  heroTier?: DuplicateHeroTier;
  shardAmount?: number;
  isDuplicate?: boolean;
  duplicateMessageVi?: string;
  conversionShards?: number;
  conversionSouls?: number;
}

export interface PileraStageRewardSummary {
  heroId: 'pilera';
  unlocked: boolean;
  shards: number;
  bonusSouls: number;
  labelVi: string;
}

export interface ExpansionVictorySummary {
  mapId: ExpansionMapId;
  stage: number;
  mode: DifficultyMode;
  peakStyle: string;
  isFirstClear: boolean;
  unlockedNextStage: number | null;
  soulsEarned: number;
  emeraldsEarned: number;
  gearDrop: NormalStageGearDrop | null;
  milestoneReward: HardcoreMilestoneRewardResult | null;
  duplicateMessageVi: string | null;
  materialDrop?: { cores: number; rubies: number };
  pileraReward?: PileraStageRewardSummary | null;
  celestialStoneDrop?: import('../game/features/celestialGate').CelestialStoneDropEvent | null;
}

/**
 * Discrete UI events emitted from PixiJS simulation to React outside app.ticker.
 */
export type MapExpansionUiEvent =
  | { type: 'mode_switch'; mode: DifficultyMode }
  | { type: 'debuff_change'; mapId: ExpansionMapId; mode: DifficultyMode; debuffs: EffectiveDebuffMultipliers }
  | { type: 'skill_lock_start'; skill: 'E' | 'Q'; durationSec: number }
  | { type: 'skill_lock_end'; skill: 'E' | 'Q' }
  | { type: 'hazard_warning'; mapId: ExpansionMapId; label: string; countdownSec: number }
  | { type: 'stage_victory'; mapId: ExpansionMapId; stage: number; mode: DifficultyMode; shardsEarned: number };
