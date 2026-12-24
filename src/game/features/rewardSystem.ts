import { BALANCE_RULES, EXPANSION_MAP_BY_ID, HARDCORE_RULES } from '../../config/balanceRules';
import type {
  DifficultyMode,
  DuplicateHeroTier,
  ExpansionMapId,
  ExpansionMapNumber,
  HardcoreMilestoneRewardKind,
  HardcoreMilestoneRewardResult,
  NormalStageGearDrop,
  NormalStageRewardResult,
  PileraStageRewardSummary,
  RewardRange,
} from '../../types/mapExpansion';
import { CHARACTER_LIST } from '../classes';
import type { ArenaThemeId, CharacterDefinition, CharacterId } from '../types';
import { GEAR_CATALOG_LIST } from './gearCatalog';
import type { InventoryState } from './gearTypes';
import { isHeroOwned } from './heroTierSystem';
import { PVE_BALANCE } from './pveBalance';

export interface HeroOwnershipSnapshot {
  heroLevels?: Partial<Record<CharacterId, number>>;
  heroCopies?: Partial<Record<CharacterId, number>>;
}

export interface MutableRewardInventory {
  souls: number;
  emeralds: number;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  inventory: InventoryState;
}

const VALID_ELIGIBLE_TIERS: readonly DuplicateHeroTier[] = ['A', 'S', 'S+'];

function randomIntInclusive(range: RewardRange, rng: () => number): number {
  const min = Math.floor(range.min);
  const max = Math.floor(range.max);
  if (max <= min) return min;
  const u = Math.min(0.999999999, Math.max(0, rng()));
  return min + Math.floor(u * (max - min + 1));
}

function getEligibleHeroesByTier(tier: DuplicateHeroTier): CharacterDefinition[] {
  return CHARACTER_LIST.filter((h) => h.playable && h.tier === tier);
}

function getAllEligibleHeroes(): CharacterDefinition[] {
  return CHARACTER_LIST.filter(
    (h) => h.playable && (h.tier === 'A' || h.tier === 'S' || h.tier === 'S+')
  );
}

function getMapNumber(mapId: ExpansionMapId): ExpansionMapNumber {
  return EXPANSION_MAP_BY_ID[mapId].mapNumber;
}

export function isHardcoreMilestoneStage(stage: number): boolean {
  return (BALANCE_RULES.hardcoreMilestoneStages as readonly number[]).includes(stage);
}

export function formatDuplicateHeroConversionVi(
  heroName: string,
  shards: number,
  souls: number
): string {
  return `Đã sở hữu ${heroName} → Quy đổi thành +${shards} mảnh & +${souls} Xu Vàng`;
}

/**
 * Boss-only gear drop table across Classic Campaign, Maps 6–8, Expedition, and Boss Rush.
 * Hardcore mode drops strictly Epic/Legendary/Mythic with significantly higher high-tier rates.
 * Normal non-boss stages never call this function.
 */
export function rollBossGearDrop(
  regionKey: ArenaThemeId | ExpansionMapId | 'boss_rush' | 'expedition',
  difficulty: DifficultyMode,
  rng: () => number = Math.random
): NormalStageGearDrop {
  const isLate =
    regionKey === 'map6' ||
    regionKey === 'map7' ||
    regionKey === 'map8' ||
    regionKey === 'map9' ||
    regionKey === 'map10' ||
    regionKey === 'map11' ||
    regionKey === 'map12';
  const isEarly =
    regionKey === 'crimson_moon' ||
    regionKey === 'sakura_ruins' ||
    regionKey === 'thunder_citadel';

  const r = Math.min(0.999999999, Math.max(0, rng()));
  let rarity: 'rare' | 'epic' | 'legendary' | 'mythic';
  if (difficulty === 'HARDCORE') {
    if (isLate) {
      rarity = r < 0.22 ? 'mythic' : r < 0.74 ? 'legendary' : 'epic';
    } else if (isEarly) {
      rarity = r < 0.08 ? 'mythic' : r < 0.38 ? 'legendary' : 'epic';
    } else {
      rarity = r < 0.14 ? 'mythic' : r < 0.58 ? 'legendary' : 'epic';
    }
  } else {
    if (isLate) {
      rarity = r < 0.04 ? 'mythic' : r < 0.28 ? 'legendary' : r < 0.80 ? 'epic' : 'rare';
    } else if (isEarly) {
      rarity = r < 0.08 ? 'legendary' : r < 0.40 ? 'epic' : 'rare';
    } else {
      rarity = r < 0.02 ? 'mythic' : r < 0.17 ? 'legendary' : r < 0.65 ? 'epic' : 'rare';
    }
  }

  let pool = GEAR_CATALOG_LIST.filter((g) => g.rarity !== 'rainbow' && g.rarity === rarity);
  if (pool.length === 0) {
    pool = GEAR_CATALOG_LIST.filter((g) => g.rarity !== 'rainbow');
  }
  const pickIdx = Math.floor(Math.min(0.999999999, Math.max(0, rng())) * pool.length);
  const item = pool[pickIdx];
  return {
    gearId: item.id,
    gearName: item.name,
    rarity: item.rarity,
  };
}

/**
 * Legacy helper alias retained for compatibility; delegates to Boss-only drop logic.
 */
export function rollNormalStageGearDrop(
  mapId: ExpansionMapId,
  _stage: number,
  rng: () => number = Math.random
): NormalStageGearDrop {
  return rollBossGearDrop(mapId, 'NORMAL', rng);
}

/**
 * Expansion stage clear reward for Maps 6–8 (also used for non-milestone Hardcore stages).
 * - Gear drops ONLY on Boss stages (Stage 20); Stages 1–19 drop zero gear.
 * - Hardcore awards x1.75 Xu Vàng compared to Normal.
 * - Hard Invariant: NEVER grants Emeralds outside Hardcore milestones.
 */
export function rollNormalExpansionClearReward(
  mapId: ExpansionMapId,
  stage: number,
  difficulty: DifficultyMode = 'NORMAL',
  rng: () => number = Math.random
): NormalStageRewardResult {
  const mapNum = getMapNumber(mapId);
  const baseSouls = mapNum === 6 ? 260 : mapNum === 7 ? 380 : 520;
  const stageBonus = Math.max(0, stage - 1) * (mapNum === 6 ? 18 : mapNum === 7 ? 26 : 36);
  const variance = 1 + (Math.min(1, Math.max(0, rng())) * 0.16 - 0.08);
  const hcMult = difficulty === 'HARDCORE' ? HARDCORE_RULES.resourceMultiplier : 1;
  const soulsEarned = Math.round(
    (baseSouls + stageBonus) * variance * PVE_BALANCE.stageSoulsMultiplier * PVE_BALANCE.nonPvpSoulsMult * hcMult
  );
  const gearDrop = stage >= 20 ? rollBossGearDrop(mapId, difficulty, rng) : null;

  return {
    mode: difficulty,
    mapId,
    stage,
    soulsEarned,
    emeraldsEarned: 0,
    gearDrop,
  };
}

function pickFullHeroTier(mapNum: ExpansionMapNumber, rng: () => number): DuplicateHeroTier {
  const sub = BALANCE_RULES.hardcoreMilestoneFullHeroSubWeights[mapNum];
  const total = sub.A + sub.S + sub['S+'];
  const r = Math.min(0.999999999, Math.max(0, rng())) * total;
  if (r < sub.A) return 'A';
  if (r < sub.A + sub.S) return 'S';
  return 'S+';
}

function pickRandomHeroFromPool(pool: CharacterDefinition[], rng: () => number): CharacterDefinition {
  const idx = Math.floor(Math.min(0.999999999, Math.max(0, rng())) * pool.length);
  return pool[idx];
}

/**
 * Converts a duplicate full hero (tier A / S / S+) into shards + Xu Vàng using
 * BALANCE_RULES.duplicateHeroConversion (A: 15+500, S: 20+1200, S+: 25+2500).
 */
export function resolveDuplicateHeroConversion(
  heroId: CharacterId,
  heroName: string,
  tier: DuplicateHeroTier
): {
  heroId: CharacterId;
  heroName: string;
  heroTier: DuplicateHeroTier;
  shards: number;
  souls: number;
  duplicateMessageVi: string;
} {
  const conv = BALANCE_RULES.duplicateHeroConversion[tier];
  return {
    heroId,
    heroName,
    heroTier: tier,
    shards: conv.shards,
    souls: conv.souls,
    duplicateMessageVi: formatDuplicateHeroConversionVi(heroName, conv.shards, conv.souls),
  };
}

/**
 * Rolls EXACTLY ONE Hardcore milestone reward (Stages 5, 10, 15, 20) for Maps 6–8:
 * - 40% Large Xu Vàng bundle
 * - 30% Random Hero Shards (tier A–S+)
 * - 22% Emeralds (Hardcore-exclusive)
 * -  8% Full Random Hero (tier A–S+, per-map sub-weights; auto-converts duplicates)
 */
export function rollHardcoreMilestoneReward(
  mapId: ExpansionMapId,
  stage: number,
  ownership: HeroOwnershipSnapshot,
  rng: () => number = Math.random
): HardcoreMilestoneRewardResult {
  const mapNum = getMapNumber(mapId);
  const w = BALANCE_RULES.hardcoreMilestoneWeights;
  const roll = Math.min(0.999999999, Math.max(0, rng()));

  let kind: HardcoreMilestoneRewardKind;
  if (roll < w.SOULS) {
    kind = 'SOULS';
  } else if (roll < w.SOULS + w.SHARDS) {
    kind = 'SHARDS';
  } else if (roll < w.SOULS + w.SHARDS + w.EMERALDS) {
    kind = 'EMERALDS';
  } else {
    kind = 'FULL_HERO';
  }

  if (kind === 'SOULS') {
    const baseSouls = randomIntInclusive(BALANCE_RULES.hardcoreMilestoneSouls[mapNum], rng);
    const soulsEarned = Math.round(baseSouls * PVE_BALANCE.stageSoulsMultiplier);
    return {
      mode: 'HARDCORE',
      mapId,
      stage,
      kind: 'SOULS',
      soulsEarned,
      emeraldsEarned: 0,
    };
  }

  if (kind === 'SHARDS') {
    const pool = getAllEligibleHeroes();
    const hero = pickRandomHeroFromPool(pool, rng);
    const shardAmount = randomIntInclusive(BALANCE_RULES.hardcoreMilestoneShards[mapNum], rng);
    const heroTier = (VALID_ELIGIBLE_TIERS.includes(hero.tier as DuplicateHeroTier)
      ? hero.tier
      : 'A') as DuplicateHeroTier;
    return {
      mode: 'HARDCORE',
      mapId,
      stage,
      kind: 'SHARDS',
      soulsEarned: 0,
      emeraldsEarned: 0,
      heroId: hero.id,
      heroName: hero.name,
      heroTier,
      shardAmount,
    };
  }

  if (kind === 'EMERALDS') {
    const emeraldsEarned = randomIntInclusive(BALANCE_RULES.hardcoreMilestoneEmeralds[mapNum], rng);
    return {
      mode: 'HARDCORE',
      mapId,
      stage,
      kind: 'EMERALDS',
      soulsEarned: 0,
      emeraldsEarned,
    };
  }

  // FULL_HERO (8%): sub-weighted by A / S / S+ per map
  const tier = pickFullHeroTier(mapNum, rng);
  const tierPool = getEligibleHeroesByTier(tier);
  const hero = pickRandomHeroFromPool(tierPool.length > 0 ? tierPool : getAllEligibleHeroes(), rng);
  const alreadyOwned = isHeroOwned(hero.id, ownership.heroLevels, ownership.heroCopies, hero.tier);

  if (alreadyOwned) {
    const conv = resolveDuplicateHeroConversion(hero.id, hero.name, tier);
    return {
      mode: 'HARDCORE',
      mapId,
      stage,
      kind: 'FULL_HERO',
      soulsEarned: conv.souls,
      emeraldsEarned: 0,
      heroId: hero.id,
      heroName: hero.name,
      heroTier: tier,
      isDuplicate: true,
      conversionShards: conv.shards,
      conversionSouls: conv.souls,
      shardAmount: conv.shards,
      duplicateMessageVi: conv.duplicateMessageVi,
    };
  }

  return {
    mode: 'HARDCORE',
    mapId,
    stage,
    kind: 'FULL_HERO',
    soulsEarned: 0,
    emeraldsEarned: 0,
    heroId: hero.id,
    heroName: hero.name,
    heroTier: tier,
    isDuplicate: false,
  };
}

/**
 * Applies a Normal clear reward directly to mutable player inventory/currency state.
 */
export function applyNormalRewardToState(
  state: MutableRewardInventory,
  reward: NormalStageRewardResult
): void {
  state.souls += Math.max(0, Math.round(reward.soulsEarned));
  // Hard invariant: Normal mode never adds Emeralds. Gear drops ONLY on Boss stages.
  if (reward.gearDrop) {
    const gearId = reward.gearDrop.gearId;
    state.inventory.gear[gearId] = (state.inventory.gear[gearId] ?? 0) + 1;
  }
}

/**
 * Applies a Hardcore milestone reward directly to mutable player inventory/currency state.
 */
export function applyHardcoreMilestoneRewardToState(
  state: MutableRewardInventory,
  reward: HardcoreMilestoneRewardResult
): void {
  if (reward.kind === 'SOULS') {
    state.souls += Math.max(0, Math.round(reward.soulsEarned));
    return;
  }
  if (reward.kind === 'EMERALDS') {
    state.emeralds += Math.max(0, Math.round(reward.emeraldsEarned));
    return;
  }
  if (reward.kind === 'SHARDS' && reward.heroId && reward.shardAmount) {
    const id = reward.heroId as CharacterId;
    state.heroShards[id] = (state.heroShards[id] ?? 0) + Math.max(0, Math.floor(reward.shardAmount));
    return;
  }
  if (reward.kind === 'FULL_HERO' && reward.heroId) {
    const id = reward.heroId as CharacterId;
    if (reward.isDuplicate) {
      state.heroShards[id] =
        (state.heroShards[id] ?? 0) + Math.max(0, Math.floor(reward.conversionShards ?? 0));
      state.souls += Math.max(0, Math.round(reward.conversionSouls ?? 0));
    } else {
      state.heroLevels[id] = Math.max(1, state.heroLevels[id] ?? 1);
      state.heroCopies[id] = state.heroCopies[id] ?? 0;
    }
  }
}

/**
 * Deterministic High-Stage Reward path for Support Hero Pilera (Map 6-8 Boss & Milestones):
 * - First clear of any Map 6-8 Boss (Stage 20, Normal or Hardcore): unlocks Pilera if unowned,
 *   or converts into +30 Pilera shards & +2,500 Xu Vàng if already owned.
 * - Map 6-8 Hardcore Stage 10 milestone: +8 Pilera shards.
 * - Repeat Stage 20 Boss clears: +15 Pilera shards (Hardcore) or +6 Pilera shards (Normal).
 */
export function resolvePileraExpansionStageReward(
  stage: number,
  mode: DifficultyMode,
  isFirstClear: boolean,
  ownership: HeroOwnershipSnapshot
): PileraStageRewardSummary | null {
  const alreadyOwned = isHeroOwned('pilera', ownership.heroLevels, ownership.heroCopies, 'A');

  if (stage >= 20) {
    if (isFirstClear && !alreadyOwned) {
      return {
        heroId: 'pilera',
        unlocked: true,
        shards: 0,
        bonusSouls: 0,
        labelVi: 'Mở khóa Trợ Thủ Độc Quyền: PILERA (Hạng A) — Thưởng Boss Map 6–8!',
      };
    }
    if (isFirstClear && alreadyOwned) {
      return {
        heroId: 'pilera',
        unlocked: false,
        shards: 30,
        bonusSouls: 2500,
        labelVi: 'Đã sở hữu Pilera → Quy đổi Thưởng Boss Map 6–8: +30 mảnh Pilera & +2,500 Xu Vàng',
      };
    }
    const repeatShards = mode === 'HARDCORE' ? 15 : 6;
    return {
      heroId: 'pilera',
      unlocked: false,
      shards: repeatShards,
      bonusSouls: 0,
      labelVi: `Thưởng Mốc Boss Map 6–8: +${repeatShards} mảnh Trợ Thủ Pilera`,
    };
  }

  if (mode === 'HARDCORE' && stage === 10) {
    return {
      heroId: 'pilera',
      unlocked: false,
      shards: 8,
      bonusSouls: 0,
      labelVi: 'Thưởng Mốc Hardcore Ải 10: +8 mảnh Trợ Thủ Pilera',
    };
  }

  return null;
}

export function applyPileraExpansionStageRewardToState(
  state: MutableRewardInventory,
  reward: PileraStageRewardSummary | null
): void {
  if (!reward) return;
  if (reward.unlocked) {
    state.heroLevels.pilera = Math.max(1, state.heroLevels.pilera ?? 1);
    state.heroCopies.pilera = state.heroCopies.pilera ?? 0;
  }
  if (reward.shards > 0) {
    state.heroShards.pilera = (state.heroShards.pilera ?? 0) + reward.shards;
  }
  if (reward.bonusSouls > 0) {
    state.souls += reward.bonusSouls;
  }
}
