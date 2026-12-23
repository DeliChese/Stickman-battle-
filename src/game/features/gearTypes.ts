import { CharacterId, EnemyArchetype } from '../types';

export type StandardItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type ItemRarity = StandardItemRarity | 'rainbow';

export type GearSlotType = 'weapon' | 'armor' | 'mobility' | 'core';

export type RuneSlotColor = 'crimson' | 'azure' | 'amber';

export type GearGroup = 'safe' | 'tradeoff';

export interface RarityMeta {
  id: ItemRarity;
  labelVi: string;
  color: string;
  glow: string;
  bg: string;
  rank: number;
}

export const RARITY_META: Record<ItemRarity, RarityMeta> = {
  common: {
    id: 'common',
    labelVi: 'Thường',
    color: '#94a3b8',
    glow: 'rgba(148, 163, 184, 0.35)',
    bg: 'rgba(30, 41, 59, 0.85)',
    rank: 1,
  },
  rare: {
    id: 'rare',
    labelVi: 'Hiếm',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.45)',
    bg: 'rgba(12, 42, 68, 0.85)',
    rank: 2,
  },
  epic: {
    id: 'epic',
    labelVi: 'Sử Thi',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.55)',
    bg: 'rgba(46, 16, 78, 0.86)',
    rank: 3,
  },
  legendary: {
    id: 'legendary',
    labelVi: 'Huyền Thoại',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.65)',
    bg: 'rgba(66, 42, 8, 0.88)',
    rank: 4,
  },
  mythic: {
    id: 'mythic',
    labelVi: 'Thần Thoại',
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.85)',
    bg: 'rgba(76, 8, 28, 0.92)',
    rank: 5,
  },
  rainbow: {
    id: 'rainbow',
    labelVi: 'Cầu Vồng',
    color: '#f4d5ff',
    glow: 'rgba(191, 155, 255, 0.8)',
    bg: '#211b37',
    rank: 6,
  },
};

export const RARITY_ORDER: ItemRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic', 'rainbow'];

export function isLimitedGearRarity(rarity?: ItemRarity): boolean {
  return rarity === 'mythic' || rarity === 'rainbow';
}

export const GEAR_SLOT_LABELS: Record<GearSlotType, { labelVi: string; shortVi: string; desc: string }> = {
  weapon: { labelVi: 'Vũ Khí (Công)', shortVi: 'Vũ Khí', desc: 'Tăng ATK, Tốc Đánh, Xuyên, CRIT hoặc Làm Chậm' },
  armor: { labelVi: 'Giáp (Thủ/Sinh Tồn)', shortVi: 'Giáp', desc: 'Tăng HP, Giáp, Giáp Phép & Khiên' },
  mobility: { labelVi: 'Cơ Động (Hồi Chiêu)', shortVi: 'Cơ Động', desc: 'Tăng Tốc Chạy, Tốc Đánh & Giảm CD' },
  core: { labelVi: 'Lõi Cổ Vật', shortVi: 'Lõi', desc: 'Năng Lượng, CRIT, Hiệu ứng & Đột phá' },
};

export const RUNE_COLOR_META: Record<
  RuneSlotColor,
  { labelVi: string; shortVi: string; color: string; desc: string }
> = {
  crimson: {
    labelVi: 'Ngọc Đỏ (Công/Xuyên/CRIT)',
    shortVi: 'Đỏ',
    color: '#fb7185',
    desc: 'Công kích, Xuyên Giáp/GP, Chí Mạng',
  },
  azure: {
    labelVi: 'Ngọc Xanh (HP/Giáp/Hồi)',
    shortVi: 'Xanh',
    color: '#38bdf8',
    desc: 'HP tối đa, Giáp, Giáp Phép, Hồi phục',
  },
  amber: {
    labelVi: 'Ngọc Vàng (Tốc/CD/NL)',
    shortVi: 'Vàng',
    color: '#fbbf24',
    desc: 'Tốc Đánh, Giảm Hồi Chiêu, Tích Năng Lượng',
  },
};

export interface GearStatModifiers {
  flatHp?: number;
  hpPct?: number; // e.g. -0.22 = -22% Max HP
  atkPct?: number; // e.g. 0.35 = +35% ATK/damageMult
  armor?: number;
  magicArmor?: number;
  critRate?: number; // e.g. 0.25 = +25%
  critDamage?: number; // e.g. 0.35 = +35%
  moveSpeedFlat?: number;
  moveSpeedPct?: number; // e.g. -0.16 = -16%
  dodgeSpeedPct?: number;
  attackSpeedPct?: number; // e.g. 0.18 = +18%, -0.12 = -12%
  cdrPct?: number; // e.g. 0.28 = -28% cooldown (cooldownMult *= (1 - cdr))
  energyGainPct?: number; // e.g. 0.25 = +25%
  lifestealPct?: number; // e.g. 0.12 = +12%
  armorPenPct?: number; // e.g. 0.30 = +30%
  magicPenPct?: number; // e.g. 0.30 = +30%
  // Special combat passives & trade-off penalties
  skillHpCostPct?: number; // e.g. 0.04 = casting E/Q costs 4% current HP
  killHealPct?: number; // e.g. 0.08 = heal 8% Max HP on kill
  openingShieldPct?: number; // e.g. 0.15 = shield equal to 15% Max HP at start of round/wave
  onHitBurnDps?: number; // burn damage per second for 2.5s
  onHitSlowSec?: number; // slow duration on hit
  onHitAttackSlowSec?: number; // -15% attack speed on hit (-7.5% for bosses), refreshes without stacking
  lowHpDmgBonus?: number; // bonus damage mult when HP < 50%
  reflectPct?: number;
  burstMitigationPct?: number; // reduces single-hit excess damage above 20% Max HP
  critResistPct?: number; // reduces incoming crit hit damage
  stunResistPct?: number; // reduces stun duration & chance to negate stun
  trueDamageChance?: number; // chance on hit to deal bonus true damage
  hpRegenPctPerSec?: number; // passive % Max HP regenerated per second
  energyRegenPerSec?: number; // passive Energy/Mana regenerated per second
}

export type GearIconKey =
  | 'sword'
  | 'swords'
  | 'flame'
  | 'skull'
  | 'crosshair'
  | 'shield'
  | 'heart'
  | 'castle'
  | 'wind'
  | 'zap'
  | 'feather'
  | 'clock'
  | 'gem'
  | 'snowflake'
  | 'sun'
  | 'orbit'
  | 'crown'
  | 'moon'
  | 'leaf'
  | 'droplet'
  | 'footprints'
  | 'prism'
  | 'rainbow';

export interface GearItemDefinition {
  id: string;
  name: string;
  slot: GearSlotType;
  rarity: ItemRarity;
  group: GearGroup;
  icon: GearIconKey;
  buyCost: number;
  stats: GearStatModifiers;
  statLines: { text: string; negative?: boolean }[];
  passiveTitle?: string;
  passiveDesc?: string;
  hiddenStats?: GearStatModifiers;
  inFixedShop?: boolean;
}

export interface RuneDefinition {
  id: string;
  name: string;
  color: RuneSlotColor;
  rarity: StandardItemRarity;
  group: GearGroup;
  buyCost: number;
  stats: GearStatModifiers;
  statLines: { text: string; negative?: boolean }[];
  shortDesc: string;
  inFixedShop?: boolean;
}

export interface HeroLoadout {
  slots: Record<GearSlotType, string | null>;
  runes: Record<RuneSlotColor, string | null>;
}

export interface InventoryState {
  gear: Record<string, number>;
  runes: Record<string, number>;
}

export interface GachaPityState {
  pullsSinceEpic: number; // Guaranteed Epic+ at 10
  pullsSinceLegendary: number; // Guaranteed Legendary+ at 30
  totalPulls: number;
}

export interface ShopRotationState {
  gearIds: string[];
  runeIds: string[];
  refreshCount: number;
}

export interface GachaPullResult {
  kind: 'gear' | 'rune';
  id: string;
  rarity: ItemRarity;
  isNew: boolean;
  pityTriggered: 'none' | 'epic' | 'legendary';
}

export interface StatDiffEntry {
  key: string;
  label: string;
  beforeText: string;
  afterText: string;
  deltaText: string;
  direction: 'up' | 'down' | 'same';
  /** True when the change is beneficial for the player */
  isBeneficial: boolean;
}

export interface OpponentGearSnapshot {
  sourceKind: 'duel' | 'boss';
  name: string;
  subtitle?: string;
  characterId?: CharacterId;
  bossArchetype?: EnemyArchetype;
  gearIds: string[];
  runeIds: string[];
}
