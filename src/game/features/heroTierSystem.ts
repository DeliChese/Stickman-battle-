import {
  CharacterDefinition,
  CharacterId,
  EmeraldGachaPityState,
  HeroGachaPityState,
  HeroTier,
} from '../types';
import {
  MAX_HERO_LEVEL,
  SHARDS_PER_HERO,
  clampHeroLevel,
} from './heroProgression';

export interface HeroTierMeta {
  tier: HeroTier;
  rankOrder: number; // Higher = rarer
  color: string;
  secondaryColor: string;
  glow: string;
  bgGradient: string;
  borderColor: string;
  /** Full hero direct drop rate in General Hero Gacha (sums to 16.0%) */
  fullHeroDropRatePct: number;
  /** Shard bundle drop rate in General Hero Gacha (sums to 64.0%) */
  shardDropRatePct: number;
  /** Weights for rolling [1, 2, 3, 4, 5] shards when a shard drop occurs */
  shardQtyWeights: [number, number, number, number, number];
  /** Overflow Souls refunded if pulling a full hero when already max Lv.5 + max spare copies */
  overflowSouls: number;
  hasCinematicSlot: boolean;
}

export const HERO_TIER_ORDER: HeroTier[] = ['SSS Max', 'SSS', 'SS', 'S+', 'S', 'A+', 'A', 'B'];

export function isLegendaryRescueTier(tier: HeroTier): boolean {
  return tier === 'SSS' || tier === 'SSS Max';
}

export function getHeroFrameClass(tier: HeroTier): string {
  if (tier === 'SSS Max') return 'hero-frame-sss-max';
  if (tier === 'SSS') return 'hero-frame-sss';
  return '';
}

/**
 * General Hero Gacha total = 100.0% (calibrated for B -> SS; SSS & SSS Max are strictly 0% Rescue-Only):
 * - Full Heroes: 16.0% (0.30 + 0.80 + 2.10 + 2.75 + 3.45 + 6.60)
 * - Hero Shards (1-5): 64.0% (1.80 + 4.00 + 9.00 + 11.50 + 14.20 + 23.50)
 * - Emeralds: 20.0% (11.0 + 5.5 + 2.5 + 0.8 + 0.2)
 */
export const HERO_TIER_META: Record<HeroTier, HeroTierMeta> = {
  'SSS Max': {
    tier: 'SSS Max',
    rankOrder: 9,
    color: '#fbbf24',
    secondaryColor: '#f43f5e',
    glow: 'rgba(251, 191, 36, 0.78)',
    bgGradient: 'linear-gradient(135deg, #1c0904 0%, #991b1b 38%, #d97706 72%, #fef08a 100%)',
    borderColor: '#fde047',
    fullHeroDropRatePct: 0,
    shardDropRatePct: 0,
    shardQtyWeights: [100, 0, 0, 0, 0],
    overflowSouls: 1500,
    hasCinematicSlot: true,
  },
  SSS: {
    tier: 'SSS',
    rankOrder: 8,
    color: '#c084fc',
    secondaryColor: '#38bdf8',
    glow: 'rgba(192, 132, 252, 0.72)',
    bgGradient: 'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 45%, #0284c7 82%, #fef08a 100%)',
    borderColor: '#e9d5ff',
    fullHeroDropRatePct: 0,
    shardDropRatePct: 0,
    shardQtyWeights: [100, 0, 0, 0, 0],
    overflowSouls: 1000,
    hasCinematicSlot: true,
  },
  SS: {
    tier: 'SS',
    rankOrder: 7,
    color: '#ff4d8d',
    secondaryColor: '#fde047',
    glow: 'rgba(255, 77, 141, 0.62)',
    bgGradient: 'linear-gradient(135deg, #be123c 0%, #9333ea 52%, #f59e0b 100%)',
    borderColor: '#fda4af',
    fullHeroDropRatePct: 0.3,
    shardDropRatePct: 1.8,
    shardQtyWeights: [60, 25, 10, 4, 1],
    overflowSouls: 600,
    hasCinematicSlot: true,
  },
  'S+': {
    tier: 'S+',
    rankOrder: 6,
    color: '#fb7185',
    secondaryColor: '#fbbf24',
    glow: 'rgba(251, 113, 133, 0.52)',
    bgGradient: 'linear-gradient(135deg, #e11d48 0%, #f97316 100%)',
    borderColor: '#fda4af',
    fullHeroDropRatePct: 0.8,
    shardDropRatePct: 4.0,
    shardQtyWeights: [54, 26, 12, 6, 2],
    overflowSouls: 420,
    hasCinematicSlot: true,
  },
  S: {
    tier: 'S',
    rankOrder: 5,
    color: '#facc15',
    secondaryColor: '#fef08a',
    glow: 'rgba(250, 204, 21, 0.48)',
    bgGradient: 'linear-gradient(135deg, #ca8a04 0%, #f59e0b 100%)',
    borderColor: '#fde047',
    fullHeroDropRatePct: 2.1,
    shardDropRatePct: 9.0,
    shardQtyWeights: [46, 27, 15, 8, 4],
    overflowSouls: 300,
    hasCinematicSlot: false,
  },
  'A+': {
    tier: 'A+',
    rankOrder: 4,
    color: '#c084fc',
    secondaryColor: '#e9d5ff',
    glow: 'rgba(192, 132, 252, 0.44)',
    bgGradient: 'linear-gradient(135deg, #7e22ce 0%, #a855f7 100%)',
    borderColor: '#d8b4fe',
    fullHeroDropRatePct: 2.75,
    shardDropRatePct: 11.5,
    shardQtyWeights: [40, 27, 17, 10, 6],
    overflowSouls: 220,
    hasCinematicSlot: false,
  },
  A: {
    tier: 'A',
    rankOrder: 3,
    color: '#38bdf8',
    secondaryColor: '#bae6fd',
    glow: 'rgba(56, 189, 248, 0.38)',
    bgGradient: 'linear-gradient(135deg, #0369a1 0%, #0ea5e9 100%)',
    borderColor: '#7dd3fc',
    fullHeroDropRatePct: 3.45,
    shardDropRatePct: 14.2,
    shardQtyWeights: [34, 28, 19, 12, 7],
    overflowSouls: 160,
    hasCinematicSlot: false,
  },
  B: {
    tier: 'B',
    rankOrder: 2,
    color: '#4ade80',
    secondaryColor: '#bbf7d0',
    glow: 'rgba(74, 222, 128, 0.32)',
    bgGradient: 'linear-gradient(135deg, #15803d 0%, #22c55e 100%)',
    borderColor: '#86efac',
    fullHeroDropRatePct: 6.6,
    shardDropRatePct: 23.5,
    shardQtyWeights: [30, 28, 21, 13, 8],
    overflowSouls: 110,
    hasCinematicSlot: false,
  },
};

export interface EmeraldDropTier {
  amount: number;
  ratePct: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  label: string;
}

/** Emerald drops inside General Hero Gacha (sums strictly to 20.0%) */
export const GENERAL_GACHA_EMERALD_DROPS: EmeraldDropTier[] = [
  { amount: 3, ratePct: 11.0, rarity: 'common', label: '3 Ngọc' },
  { amount: 6, ratePct: 5.5, rarity: 'rare', label: '6 Ngọc' },
  { amount: 12, ratePct: 2.5, rarity: 'epic', label: '12 Ngọc' },
  { amount: 25, ratePct: 0.8, rarity: 'legendary', label: '25 Ngọc' },
  { amount: 50, ratePct: 0.2, rarity: 'mythic', label: '50 Ngọc' },
];

export const GENERAL_GACHA_FULL_HERO_TOTAL_PCT = Number(
  HERO_TIER_ORDER.reduce((sum, t) => sum + HERO_TIER_META[t].fullHeroDropRatePct, 0).toFixed(2)
);
export const GENERAL_GACHA_SHARD_TOTAL_PCT = Number(
  HERO_TIER_ORDER.reduce((sum, t) => sum + HERO_TIER_META[t].shardDropRatePct, 0).toFixed(2)
);
export const GENERAL_GACHA_EMERALD_TOTAL_PCT = 20.0;

export const EMERALD_PITY_MIN_AMOUNT = 18;

/** Dedicated Emerald Gacha (2x doubled emerald quantities; sums strictly to 100.0%) */
export const DEDICATED_EMERALD_DROPS: EmeraldDropTier[] = [
  { amount: 2, ratePct: 46.0, rarity: 'common', label: '2 Ngọc' },
  { amount: 6, ratePct: 28.0, rarity: 'common', label: '6 Ngọc' },
  { amount: 8, ratePct: 15.0, rarity: 'rare', label: '8 Ngọc' },
  { amount: EMERALD_PITY_MIN_AMOUNT, ratePct: 7.5, rarity: 'epic', label: `${EMERALD_PITY_MIN_AMOUNT} Ngọc` },
  { amount: 34, ratePct: 2.8, rarity: 'legendary', label: '34 Ngọc' },
  { amount: 80, ratePct: 0.7, rarity: 'mythic', label: '80 Ngọc' },
];

export const STARTER_HERO_ID: CharacterId = 'kazetsu';
export const STARTER_EMERALDS = 0;

export const HERO_RECRUIT_SINGLE_COST = 280;
export const HERO_RECRUIT_TEN_COST = 2520;
export const HERO_S_PITY_THRESHOLD = 25;
export const HERO_TOP_PITY_THRESHOLD = 70;

export const EMERALD_GACHA_SINGLE_COST = 200;
export const EMERALD_GACHA_TEN_COST = 1800;
export const EMERALD_RARE_PITY_THRESHOLD = 20;

export const DEFAULT_HERO_GACHA_PITY: HeroGachaPityState = {
  pullsSinceS: 0,
  pullsSinceTop: 0,
  totalPulls: 0,
};

export const DEFAULT_EMERALD_GACHA_PITY: EmeraldGachaPityState = {
  pullsSinceRare: 0,
  totalPulls: 0,
};

/**
 * Direct purchase prices in Souls for tiers B -> S (x1.5 hardened economy).
 * S+ and SS are Gacha / 40-Shard Fusion ONLY (null). Kazetsu is unlocked by default.
 */
export const HERO_DIRECT_BUY_PRICES: Partial<Record<HeroTier, number>> = {
  B: 1800,
  A: 3900,
  'A+': 7200,
  S: 12750,
};

export function isHeroDirectBuyAllowed(
  hero: Pick<CharacterDefinition, 'tier' | 'directBuyDisabled' | 'rescueOnly'> | null | undefined
): boolean {
  if (!hero || hero.directBuyDisabled || hero.rescueOnly || isLegendaryRescueTier(hero.tier)) return false;
  return HERO_DIRECT_BUY_PRICES[hero.tier] !== undefined;
}

export function getHeroDirectBuyPrice(
  tier: HeroTier,
  hero?: Pick<CharacterDefinition, 'directBuyDisabled' | 'rescueOnly'> | null
): number | null {
  if (hero?.directBuyDisabled || hero?.rescueOnly || isLegendaryRescueTier(tier)) return null;
  return HERO_DIRECT_BUY_PRICES[tier] ?? null;
}

export function isHeroOwned(
  heroId: CharacterId,
  heroLevels?: Partial<Record<CharacterId, number>>,
  heroCopies?: Partial<Record<CharacterId, number>>,
  _tier?: HeroTier
): boolean {
  if (heroId === STARTER_HERO_ID) return true;
  if ((heroLevels?.[heroId] ?? 0) >= 1) return true;
  if ((heroCopies?.[heroId] ?? 0) > 0) return true;
  return false;
}

export type HeroRecruitOutcomeKind = 'hero' | 'shards' | 'emeralds';

export interface HeroRecruitPullResult {
  kind: HeroRecruitOutcomeKind;
  heroId?: CharacterId;
  tier?: HeroTier;
  /** For 'hero': true if newly unlocked */
  isNew?: boolean;
  /** For 'hero': true if converted into +1 spare duplicate copy */
  addedSpareCopy?: boolean;
  /** For 'shards': 1..5 shards awarded */
  shardAmount?: number;
  /** For 'shards': player's total shards for this hero after the pull */
  totalShardsAfter?: number;
  /** For 'emeralds': number of Emeralds awarded */
  emeraldAmount?: number;
  emeraldRarity?: EmeraldDropTier['rarity'];
  soulsOverflow: number;
  has3DCinematic: boolean;
}

export interface EmeraldGachaPullResult {
  amount: number;
  rarity: EmeraldDropTier['rarity'];
  label: string;
  pityTriggered: boolean;
}

export function isHeroGachaEligible(hero: CharacterDefinition): boolean {
  if (!hero.playable) return false;
  if (hero.rescueOnly || isLegendaryRescueTier(hero.tier)) return false;
  if (typeof hero.gachaWeight === 'number' && hero.gachaWeight <= 0) return false;
  return true;
}

function pickWeightedTierBy(
  playable: CharacterDefinition[],
  allowedTiers: HeroTier[],
  selector: (meta: HeroTierMeta) => number
): HeroTier {
  const validTiers = allowedTiers.filter(
    (t) => selector(HERO_TIER_META[t]) > 0 && playable.some((h) => h.tier === t && isHeroGachaEligible(h))
  );
  if (validTiers.length === 0) return 'B';

  const totalWeight = validTiers.reduce((acc, t) => acc + selector(HERO_TIER_META[t]), 0);
  let r = Math.random() * totalWeight;
  for (const tier of validTiers) {
    r -= selector(HERO_TIER_META[tier]);
    if (r <= 0) return tier;
  }
  return validTiers[validTiers.length - 1];
}

function getHeroGachaWeight(hero: CharacterDefinition): number {
  if (!isHeroGachaEligible(hero)) return 0;
  const raw = hero.gachaWeight;
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : 1;
}

export function pickWeightedHeroFromBucket(
  bucket: CharacterDefinition[],
  rng: () => number = Math.random
): CharacterDefinition {
  const eligible = bucket.filter(isHeroGachaEligible);
  const pool = eligible.length > 0 ? eligible : bucket;
  const totalWeight = pool.reduce((sum, h) => sum + getHeroGachaWeight(h), 0);
  if (totalWeight <= 0) return pool[0];
  let r = rng() * totalWeight;
  for (const hero of pool) {
    r -= getHeroGachaWeight(hero);
    if (r <= 0) return hero;
  }
  return pool[pool.length - 1];
}

export function getHeroEffectivePullRatePct(
  roster: CharacterDefinition[],
  heroId: CharacterId,
  kind: 'hero' | 'shards' = 'hero'
): number {
  const playable = roster.filter(isHeroGachaEligible);
  const target = playable.find((h) => h.id === heroId);
  if (!target) return 0;
  const bucket = playable.filter((h) => h.tier === target.tier);
  const totalWeight = bucket.reduce((sum, h) => sum + getHeroGachaWeight(h), 0);
  if (totalWeight <= 0) return 0;
  const tierRate =
    kind === 'hero'
      ? HERO_TIER_META[target.tier].fullHeroDropRatePct
      : HERO_TIER_META[target.tier].shardDropRatePct;
  return tierRate * (getHeroGachaWeight(target) / totalWeight);
}

function rollShardQuantityForTier(tier: HeroTier): number {
  const weights = HERO_TIER_META[tier].shardQtyWeights;
  const total = weights[0] + weights[1] + weights[2] + weights[3] + weights[4];
  let r = Math.random() * total;
  for (let idx = 0; idx < weights.length; idx++) {
    r -= weights[idx];
    if (r <= 0) return idx + 1; // 1..5
  }
  return 1;
}

function pickWeightedEmerald(drops: EmeraldDropTier[]): EmeraldDropTier {
  const total = drops.reduce((acc, d) => acc + d.ratePct, 0);
  let r = Math.random() * total;
  for (const d of drops) {
    r -= d.ratePct;
    if (r <= 0) return d;
  }
  return drops[0];
}

/**
 * Grants 1 full copy of a hero (from Gacha pull, 40-shard fusion, or direct purchase):
 * - If unowned -> unlocks hero at Lv.1
 * - If owned and level + spareCopies < MAX_HERO_LEVEL -> adds +1 spare copy
 * - If already maxed (Lv.5 or enough spare copies to reach Lv.5) -> refunds Souls overflow
 */
export function grantFullHeroCopy(
  hero: CharacterDefinition,
  heroLevels: Partial<Record<CharacterId, number>>,
  heroCopies: Partial<Record<CharacterId, number>>
): {
  isNew: boolean;
  addedSpareCopy: boolean;
  soulsOverflow: number;
} {
  const wasOwned = isHeroOwned(hero.id, heroLevels, heroCopies, hero.tier);
  if (!wasOwned) {
    heroLevels[hero.id] = 1;
    heroCopies[hero.id] = heroCopies[hero.id] ?? 0;
    return { isNew: true, addedSpareCopy: false, soulsOverflow: 0 };
  }

  const currentLevel = clampHeroLevel(heroLevels[hero.id]);
  heroLevels[hero.id] = currentLevel;
  const currentSpare = Math.max(0, Math.floor(heroCopies[hero.id] ?? 0));
  const copiesNeededForMax = Math.max(0, MAX_HERO_LEVEL - currentLevel);

  if (currentSpare < copiesNeededForMax) {
    heroCopies[hero.id] = currentSpare + 1;
    return { isNew: false, addedSpareCopy: true, soulsOverflow: 0 };
  }

  return {
    isNew: false,
    addedSpareCopy: false,
    soulsOverflow: HERO_TIER_META[hero.tier].overflowSouls,
  };
}

/**
 * Dual-Layer General Hero Gacha (1x or 10x):
 * - 16.0% Full Hero | 64.0% Hero Shards (1-5 weighted by tier) | 20.0% Emeralds
 * - Pity: every 25 pulls -> Full Hero >= S; every 70 pulls -> Full Hero >= S+
 */
export function rollHeroRecruitBatch(
  roster: CharacterDefinition[],
  heroLevels: Partial<Record<CharacterId, number>>,
  heroCopies: Partial<Record<CharacterId, number>>,
  heroShards: Partial<Record<CharacterId, number>>,
  pity: HeroGachaPityState,
  count: 1 | 10
): {
  results: HeroRecruitPullResult[];
  nextLevels: Partial<Record<CharacterId, number>>;
  nextCopies: Partial<Record<CharacterId, number>>;
  nextShards: Partial<Record<CharacterId, number>>;
  nextPity: HeroGachaPityState;
  totalEmeraldsGained: number;
  totalSoulsOverflow: number;
} {
  const playable = roster.filter(isHeroGachaEligible);
  const nextLevels: Partial<Record<CharacterId, number>> = { ...heroLevels };
  const nextCopies: Partial<Record<CharacterId, number>> = { ...heroCopies };
  const nextShards: Partial<Record<CharacterId, number>> = { ...heroShards };
  const nextPity: HeroGachaPityState = {
    pullsSinceS: Math.max(0, Math.floor(pity.pullsSinceS ?? 0)),
    pullsSinceTop: Math.max(0, Math.floor(pity.pullsSinceTop ?? 0)),
    totalPulls: Math.max(0, Math.floor(pity.totalPulls ?? 0)),
  };

  const results: HeroRecruitPullResult[] = [];
  let totalEmeraldsGained = 0;
  let totalSoulsOverflow = 0;

  const fullHeroTotalPct = HERO_TIER_ORDER.reduce(
    (sum, t) => sum + HERO_TIER_META[t].fullHeroDropRatePct,
    0
  );
  const shardTotalPct = HERO_TIER_ORDER.reduce(
    (sum, t) => sum + HERO_TIER_META[t].shardDropRatePct,
    0
  );

  for (let i = 0; i < count; i++) {
    nextPity.totalPulls += 1;
    nextPity.pullsSinceS += 1;
    nextPity.pullsSinceTop += 1;

    let forcedFullTier: HeroTier | null = null;
    if (nextPity.pullsSinceTop >= HERO_TOP_PITY_THRESHOLD) {
      forcedFullTier = pickWeightedTierBy(
        playable,
        ['SS', 'S+'],
        (m) => m.fullHeroDropRatePct
      );
    } else if (nextPity.pullsSinceS >= HERO_S_PITY_THRESHOLD) {
      forcedFullTier = pickWeightedTierBy(
        playable,
        ['SS', 'S+', 'S'],
        (m) => m.fullHeroDropRatePct
      );
    }

    const roll = Math.random() * 100;

    if (forcedFullTier !== null || roll < fullHeroTotalPct) {
      // Full Hero Drop
      const pickedTier =
        forcedFullTier ??
        pickWeightedTierBy(playable, HERO_TIER_ORDER, (m) => m.fullHeroDropRatePct);

      if (pickedTier === 'SS' || pickedTier === 'S+') {
        nextPity.pullsSinceTop = 0;
        nextPity.pullsSinceS = 0;
      } else if (pickedTier === 'S') {
        nextPity.pullsSinceS = 0;
      }

      const bucket = playable.filter((h) => h.tier === pickedTier);
      const chosen = bucket.length > 0 ? pickWeightedHeroFromBucket(bucket) : playable[0];
      const grant = grantFullHeroCopy(chosen, nextLevels, nextCopies);
      totalSoulsOverflow += grant.soulsOverflow;

      results.push({
        kind: 'hero',
        heroId: chosen.id,
        tier: chosen.tier,
        isNew: grant.isNew,
        addedSpareCopy: grant.addedSpareCopy,
        soulsOverflow: grant.soulsOverflow,
        has3DCinematic: Boolean(chosen.hasRevealCinematic),
      });
    } else if (roll < fullHeroTotalPct + shardTotalPct) {
      // Hero Shard Drop (1-5 weighted by tier)
      const pickedTier = pickWeightedTierBy(
        playable,
        HERO_TIER_ORDER,
        (m) => m.shardDropRatePct
      );
      const bucket = playable.filter((h) => h.tier === pickedTier);
      const chosen = bucket.length > 0 ? pickWeightedHeroFromBucket(bucket) : playable[0];
      const qty = rollShardQuantityForTier(chosen.tier);
      const nextCount = Math.max(0, Math.floor(nextShards[chosen.id] ?? 0)) + qty;
      nextShards[chosen.id] = nextCount;

      results.push({
        kind: 'shards',
        heroId: chosen.id,
        tier: chosen.tier,
        shardAmount: qty,
        totalShardsAfter: nextCount,
        soulsOverflow: 0,
        has3DCinematic: false,
      });
    } else {
      // Emerald Drop inside General Gacha
      const drop = pickWeightedEmerald(GENERAL_GACHA_EMERALD_DROPS);
      totalEmeraldsGained += drop.amount;
      results.push({
        kind: 'emeralds',
        emeraldAmount: drop.amount,
        emeraldRarity: drop.rarity,
        soulsOverflow: 0,
        has3DCinematic: false,
      });
    }
  }

  return {
    results,
    nextLevels,
    nextCopies,
    nextShards,
    nextPity,
    totalEmeraldsGained,
    totalSoulsOverflow,
  };
}

/**
 * Dedicated Emerald Gacha (1x = 200 Xu Vàng, 10x = 1,800 Xu Vàng; 2x emerald yields):
 * Guarantees a high-tier reward after a streak of low rolls.
 */
export function rollEmeraldGachaBatch(
  pity: EmeraldGachaPityState,
  count: 1 | 10
): {
  results: EmeraldGachaPullResult[];
  nextPity: EmeraldGachaPityState;
  totalEmeralds: number;
} {
  const nextPity: EmeraldGachaPityState = {
    pullsSinceRare: Math.max(0, Math.floor(pity.pullsSinceRare ?? 0)),
    totalPulls: Math.max(0, Math.floor(pity.totalPulls ?? 0)),
  };
  const results: EmeraldGachaPullResult[] = [];
  let totalEmeralds = 0;

  const highDrops = DEDICATED_EMERALD_DROPS.filter((d) => d.amount >= EMERALD_PITY_MIN_AMOUNT);

  for (let i = 0; i < count; i++) {
    nextPity.totalPulls += 1;
    nextPity.pullsSinceRare += 1;

    const pityTriggered = nextPity.pullsSinceRare >= EMERALD_RARE_PITY_THRESHOLD;
    const drop = pityTriggered
      ? pickWeightedEmerald(highDrops)
      : pickWeightedEmerald(DEDICATED_EMERALD_DROPS);

    if (drop.amount >= EMERALD_PITY_MIN_AMOUNT) {
      nextPity.pullsSinceRare = 0;
    }

    totalEmeralds += drop.amount;
    results.push({
      amount: drop.amount,
      rarity: drop.rarity,
      label: drop.label,
      pityTriggered,
    });
  }

  return {
    results,
    nextPity,
    totalEmeralds,
  };
}

export { SHARDS_PER_HERO };
