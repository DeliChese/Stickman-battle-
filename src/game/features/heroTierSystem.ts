import {
  CharacterDefinition,
  CharacterId,
  HeroGachaPityState,
  HeroTier,
} from '../types';

export interface HeroTierMeta {
  tier: HeroTier;
  rankOrder: number; // Higher = rarer (SS = 7 .. C = 1)
  color: string;
  secondaryColor: string;
  glow: string;
  bgGradient: string;
  borderColor: string;
  dropRatePct: number; // Formal percentage drop rate (sums strictly to 100.0%)
  hasCinematicSlot: boolean;
}

export const HERO_TIER_ORDER: HeroTier[] = ['SS', 'S+', 'S', 'A+', 'A', 'B', 'C'];

export const HERO_TIER_META: Record<HeroTier, HeroTierMeta> = {
  SS: {
    tier: 'SS',
    rankOrder: 7,
    color: '#ff4d8d',
    secondaryColor: '#fde047',
    glow: 'rgba(255, 77, 141, 0.62)',
    bgGradient: 'linear-gradient(135deg, #be123c 0%, #9333ea 52%, #f59e0b 100%)',
    borderColor: '#fda4af',
    dropRatePct: 1.0,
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
    dropRatePct: 3.0,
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
    dropRatePct: 8.0,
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
    dropRatePct: 14.0,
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
    dropRatePct: 22.0,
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
    dropRatePct: 26.0,
    hasCinematicSlot: false,
  },
  C: {
    tier: 'C',
    rankOrder: 1,
    color: '#94a3b8',
    secondaryColor: '#e2e8f0',
    glow: 'rgba(148, 163, 184, 0.25)',
    bgGradient: 'linear-gradient(135deg, #334155 0%, #64748b 100%)',
    borderColor: '#cbd5e1',
    dropRatePct: 26.0,
    hasCinematicSlot: false,
  },
};

export const STARTER_HERO_ID: CharacterId = 'kazetsu';
export const HERO_RECRUIT_SINGLE_COST = 120;
export const HERO_RECRUIT_TEN_COST = 1080;
export const HERO_S_PITY_THRESHOLD = 20;
export const HERO_TOP_PITY_THRESHOLD = 50;
export const MAX_HERO_RESONANCE = 6;

export const DEFAULT_HERO_GACHA_PITY: HeroGachaPityState = {
  pullsSinceS: 0,
  pullsSinceTop: 0,
  totalPulls: 0,
};

/**
 * Direct purchase prices in Souls for tiers B -> S.
 * S+ and SS are Gacha-only (null). C is unlocked by default (Kazetsu).
 */
export const HERO_DIRECT_BUY_PRICES: Partial<Record<HeroTier, number>> = {
  B: 350,
  A: 650,
  'A+': 1100,
  S: 1800,
};

export function getHeroDirectBuyPrice(tier: HeroTier): number | null {
  return HERO_DIRECT_BUY_PRICES[tier] ?? null;
}

export function isHeroOwned(
  heroId: CharacterId,
  heroCopies: Partial<Record<CharacterId, number>>,
  tier?: HeroTier
): boolean {
  if (heroId === STARTER_HERO_ID || tier === 'C') return true;
  return (heroCopies[heroId] ?? 0) > 0;
}

export interface HeroRecruitPullResult {
  heroId: CharacterId;
  tier: HeroTier;
  isNew: boolean;
  resonanceLevel: number; // 0 = first copy (C0), 1..6 = dupe resonance
  soulsOverflow: number; // Extra souls refunded if already C6
  has3DCinematic: boolean;
}

/**
 * Computes light, fair stat bonus from duplicate hero copies (C0..C6).
 * Low & high tiers both get ceiling scaling (+2% HP & +2% ATK per copy, max +12% at C6).
 */
export function getHeroResonanceBonus(copies: number): {
  level: number;
  bonusPct: number;
  label: string;
} {
  const level = Math.max(0, Math.min(MAX_HERO_RESONANCE, Math.max(0, Math.floor(copies) - 1)));
  return {
    level,
    bonusPct: level * 2,
    label: `C${level}`,
  };
}

function pickWeightedTier(
  playable: CharacterDefinition[],
  allowedTiers: HeroTier[]
): HeroTier {
  const validTiers = allowedTiers.filter((t) => playable.some((h) => h.tier === t));
  if (validTiers.length === 0) return 'C';

  const totalWeight = validTiers.reduce(
    (acc, t) => acc + HERO_TIER_META[t].dropRatePct,
    0
  );
  let r = Math.random() * totalWeight;
  for (const tier of validTiers) {
    r -= HERO_TIER_META[tier].dropRatePct;
    if (r <= 0) return tier;
  }
  return validTiers[validTiers.length - 1];
}

/**
 * Formal percentage Gacha roll (1x or 10x) with real Hero Pity:
 * - Every 20 pulls: guaranteed >= S
 * - Every 50 pulls: guaranteed >= S+ (S+ or SS)
 */
export function rollHeroRecruitBatch(
  roster: CharacterDefinition[],
  heroCopies: Partial<Record<CharacterId, number>>,
  pity: HeroGachaPityState,
  count: 1 | 10
): {
  results: HeroRecruitPullResult[];
  nextCopies: Partial<Record<CharacterId, number>>;
  nextPity: HeroGachaPityState;
  totalSoulsOverflow: number;
} {
  const playable = roster.filter((h) => h.playable);
  const nextCopies: Partial<Record<CharacterId, number>> = { ...heroCopies };
  const nextPity: HeroGachaPityState = {
    pullsSinceS: Math.max(0, Math.floor(pity.pullsSinceS ?? 0)),
    pullsSinceTop: Math.max(0, Math.floor(pity.pullsSinceTop ?? 0)),
    totalPulls: Math.max(0, Math.floor(pity.totalPulls ?? 0)),
  };

  const results: HeroRecruitPullResult[] = [];
  let totalSoulsOverflow = 0;
  const maxStoredCopies = MAX_HERO_RESONANCE + 1;

  for (let i = 0; i < count; i++) {
    nextPity.totalPulls += 1;
    nextPity.pullsSinceS += 1;
    nextPity.pullsSinceTop += 1;

    let pickedTier: HeroTier;
    if (nextPity.pullsSinceTop >= HERO_TOP_PITY_THRESHOLD) {
      pickedTier = pickWeightedTier(playable, ['SS', 'S+']);
    } else if (nextPity.pullsSinceS >= HERO_S_PITY_THRESHOLD) {
      pickedTier = pickWeightedTier(playable, ['SS', 'S+', 'S']);
    } else {
      pickedTier = pickWeightedTier(playable, HERO_TIER_ORDER);
    }

    if (pickedTier === 'SS' || pickedTier === 'S+') {
      nextPity.pullsSinceTop = 0;
      nextPity.pullsSinceS = 0;
    } else if (pickedTier === 'S') {
      nextPity.pullsSinceS = 0;
    }

    const bucket = playable.filter((h) => h.tier === pickedTier);
    const chosen = bucket[Math.floor(Math.random() * bucket.length)] ?? playable[0];

    const wasOwnedBefore = isHeroOwned(chosen.id, nextCopies, chosen.tier);
    const prevCopies = nextCopies[chosen.id] ?? (chosen.id === STARTER_HERO_ID ? 1 : 0);
    const nextCount = Math.min(maxStoredCopies, prevCopies + 1);
    const soulsOverflow = prevCopies >= maxStoredCopies ? 60 : 0;
    totalSoulsOverflow += soulsOverflow;
    nextCopies[chosen.id] = nextCount;

    results.push({
      heroId: chosen.id,
      tier: chosen.tier,
      isNew: !wasOwnedBefore,
      resonanceLevel: Math.max(0, nextCount - 1),
      soulsOverflow,
      has3DCinematic: Boolean(chosen.hasRevealCinematic),
    });
  }

  return {
    results,
    nextCopies,
    nextPity,
    totalSoulsOverflow,
  };
}
