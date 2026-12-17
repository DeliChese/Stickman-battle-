import { CharacterDefinition, CharacterId, HeroTier } from '../types';

export interface HeroTierMeta {
  tier: HeroTier;
  rankOrder: number; // Higher = rarer (SS = 7 .. C = 1)
  labelVi: string;
  color: string;
  secondaryColor: string;
  glow: string;
  bgGradient: string;
  borderColor: string;
  dropRatePct: number; // Normal gacha drop rate percentage (sums to 100%)
  hasCinematicSlot: boolean;
}

export const HERO_TIER_ORDER: HeroTier[] = ['SS', 'S+', 'S', 'A+', 'A', 'B', 'C'];

export const HERO_TIER_META: Record<HeroTier, HeroTierMeta> = {
  SS: {
    tier: 'SS',
    rankOrder: 7,
    labelVi: 'Tối Thượng',
    color: '#ff4d8d',
    secondaryColor: '#fde047',
    glow: 'rgba(255, 77, 141, 0.62)',
    bgGradient: 'linear-gradient(135deg, #be123c 0%, #9333ea 52%, #f59e0b 100%)',
    borderColor: '#fda4af',
    dropRatePct: 1.5,
    hasCinematicSlot: true,
  },
  'S+': {
    tier: 'S+',
    rankOrder: 6,
    labelVi: 'Cực Phẩm',
    color: '#fb7185',
    secondaryColor: '#fbbf24',
    glow: 'rgba(251, 113, 133, 0.52)',
    bgGradient: 'linear-gradient(135deg, #e11d48 0%, #f97316 100%)',
    borderColor: '#fda4af',
    dropRatePct: 3.5,
    hasCinematicSlot: true,
  },
  S: {
    tier: 'S',
    rankOrder: 5,
    labelVi: 'Huyền Thoại',
    color: '#facc15',
    secondaryColor: '#fef08a',
    glow: 'rgba(250, 204, 21, 0.48)',
    bgGradient: 'linear-gradient(135deg, #ca8a04 0%, #f59e0b 100%)',
    borderColor: '#fde047',
    dropRatePct: 9.0,
    hasCinematicSlot: false,
  },
  'A+': {
    tier: 'A+',
    rankOrder: 4,
    labelVi: 'Tinh Anh',
    color: '#c084fc',
    secondaryColor: '#e9d5ff',
    glow: 'rgba(192, 132, 252, 0.44)',
    bgGradient: 'linear-gradient(135deg, #7e22ce 0%, #a855f7 100%)',
    borderColor: '#d8b4fe',
    dropRatePct: 16.0,
    hasCinematicSlot: false,
  },
  A: {
    tier: 'A',
    rankOrder: 3,
    labelVi: 'Ưu Tú',
    color: '#38bdf8',
    secondaryColor: '#bae6fd',
    glow: 'rgba(56, 189, 248, 0.38)',
    bgGradient: 'linear-gradient(135deg, #0369a1 0%, #0ea5e9 100%)',
    borderColor: '#7dd3fc',
    dropRatePct: 24.0,
    hasCinematicSlot: false,
  },
  B: {
    tier: 'B',
    rankOrder: 2,
    labelVi: 'Chuẩn Mực',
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
    labelVi: 'Khởi Nguyên',
    color: '#94a3b8',
    secondaryColor: '#e2e8f0',
    glow: 'rgba(148, 163, 184, 0.25)',
    bgGradient: 'linear-gradient(135deg, #334155 0%, #64748b 100%)',
    borderColor: '#cbd5e1',
    dropRatePct: 20.0,
    hasCinematicSlot: false,
  },
};

export const HERO_RECRUIT_SINGLE_COST = 120;
export const MAX_HERO_RESONANCE = 6;

export interface HeroRecruitPullResult {
  heroId: CharacterId;
  tier: HeroTier;
  isNew: boolean;
  resonanceLevel: number; // 0 = first copy (C0), 1..6 = dupe resonance
  soulsOverflow: number; // Extra souls refunded if already C6
  has3DCinematic: boolean;
  wasTestForced: boolean;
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

/**
 * Rolls one hero from the roster.
 * When `forceChindTestMode` is true (default for Phase 2 preview), always pulls ChinD [SS]
 * so the player can immediately test the 3D Sakura & Chain-Spear reveal cutscene.
 */
export function rollHeroRecruit(
  roster: CharacterDefinition[],
  heroCopies: Partial<Record<CharacterId, number>>,
  options: { forceChindTestMode: boolean; forcedHeroId?: CharacterId }
): {
  result: HeroRecruitPullResult;
  nextCopies: Partial<Record<CharacterId, number>>;
} {
  const playable = roster.filter((h) => h.playable);
  let chosen: CharacterDefinition | undefined;

  if (options.forcedHeroId) {
    chosen = playable.find((h) => h.id === options.forcedHeroId);
  } else if (options.forceChindTestMode) {
    chosen = playable.find((h) => h.id === 'chind');
  }

  if (!chosen) {
    // Weighted tier roll using HERO_TIER_META drop rates
    const totalWeight = HERO_TIER_ORDER.reduce((acc, t) => {
      const hasAny = playable.some((h) => h.tier === t);
      return acc + (hasAny ? HERO_TIER_META[t].dropRatePct : 0);
    }, 0);

    let r = Math.random() * totalWeight;
    let pickedTier: HeroTier = 'A';
    for (const tier of HERO_TIER_ORDER) {
      const bucket = playable.filter((h) => h.tier === tier);
      if (bucket.length === 0) continue;
      r -= HERO_TIER_META[tier].dropRatePct;
      if (r <= 0) {
        pickedTier = tier;
        break;
      }
    }
    const bucket = playable.filter((h) => h.tier === pickedTier);
    chosen = bucket[Math.floor(Math.random() * bucket.length)] ?? playable[0];
  }

  const prevCopies = heroCopies[chosen.id] ?? 0;
  const isNew = prevCopies === 0;
  const maxStoredCopies = MAX_HERO_RESONANCE + 1; // 1 base + 6 dupes
  const nextCount = Math.min(maxStoredCopies, prevCopies + 1);
  const soulsOverflow = prevCopies >= maxStoredCopies ? 60 : 0;

  const nextCopies: Partial<Record<CharacterId, number>> = {
    ...heroCopies,
    [chosen.id]: nextCount,
  };

  return {
    result: {
      heroId: chosen.id,
      tier: chosen.tier,
      isNew,
      resonanceLevel: Math.max(0, nextCount - 1),
      soulsOverflow,
      has3DCinematic: Boolean(chosen.hasRevealCinematic),
      wasTestForced: options.forceChindTestMode && !options.forcedHeroId,
    },
    nextCopies,
  };
}
