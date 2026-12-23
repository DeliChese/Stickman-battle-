import { CHARACTER_DEFINITIONS } from '../classes';
import { CharacterId } from '../types';
import { EMPTY_LOADOUT, GEAR_BY_ID, RUNE_BY_ID, cloneLoadout } from './gearCatalog';
import { ComputedPlayerStats, canEquipGearInLoadout, computeHeroStatsWithLoadout } from './gearEngine';
import { GearItemDefinition, GearSlotType, HeroLoadout, InventoryState, RuneDefinition, RuneSlotColor } from './gearTypes';
import type { HeroCircuitState } from './heroCircuitGrid';

export interface SimplePillarStat {
  key: 'hp' | 'power' | 'defense' | 'tempo';
  label: string;
  hint: string;
  beforeText: string;
  afterText: string;
  deltaText: string;
  direction: 'up' | 'down' | 'same';
  isBeneficial: boolean;
}

export interface SimpleEffectTag {
  key: string;
  text: string;
  accent: string;
}

export interface SimpleStatSummary {
  pillars: SimplePillarStat[];
  effects: SimpleEffectTag[];
}

export type QuickPresetId = 'balanced' | 'breaker' | 'deflect';

export interface QuickPresetMeta {
  id: QuickPresetId;
  label: string;
  shortDesc: string;
  accent: string;
}

export const QUICK_PRESETS: QuickPresetMeta[] = [
  {
    id: 'balanced',
    label: 'Cân Bằng',
    shortDesc: 'Máu + Sức đánh ổn định, dễ làm quen',
    accent: '#38bdf8',
  },
  {
    id: 'breaker',
    label: 'Phá Thế',
    shortDesc: 'Dồn Sức đánh, Chí mạng & Xuyên giáp',
    accent: '#f97316',
  },
  {
    id: 'deflect',
    label: 'Phản Đòn',
    shortDesc: 'Tốc độ, Giảm hồi chiêu & Trụ giao tranh',
    accent: '#facc15',
  },
];

function computeDefenseIndex(s: ComputedPlayerStats): number {
  return Math.round(s.armor * 0.65 + s.magicArmor * 0.35);
}

function computeTempoPct(s: ComputedPlayerStats): number {
  // Normalized tempo score: 100% baseline combining attack speed & move agility
  const speedRatio = s.moveSpeed / 330;
  return Math.round(((s.attackSpeedMult * 0.62 + speedRatio * 0.38) / 1.0) * 100);
}

function buildPillar(
  key: SimplePillarStat['key'],
  label: string,
  hint: string,
  beforeVal: number,
  afterVal: number,
  suffix = ''
): SimplePillarStat {
  const diff = afterVal - beforeVal;
  const direction: SimplePillarStat['direction'] = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same';
  const sign = diff > 0 ? '+' : '';
  return {
    key,
    label,
    hint,
    beforeText: `${beforeVal}${suffix}`,
    afterText: `${afterVal}${suffix}`,
    deltaText: diff === 0 ? '' : `${sign}${diff}${suffix}`,
    direction,
    isBeneficial: diff > 0,
  };
}

/**
 * Collapses the 13 granular RPG stats into 4 crystal-clear Core Pillars + at most 2
 * plain-language effect highlights so players grasp gear trade-offs in 2 seconds.
 */
export function buildSimpleStatSummary(
  characterId: CharacterId,
  currentLoadout: HeroLoadout,
  previewLoadout: HeroLoadout,
  currentLevel = 1,
  previewLevel = currentLevel,
  currentCircuit?: HeroCircuitState | null,
  previewCircuit: HeroCircuitState | null | undefined = currentCircuit
): SimpleStatSummary {
  const before = computeHeroStatsWithLoadout(characterId, currentLoadout, currentLevel, currentCircuit);
  const after = computeHeroStatsWithLoadout(characterId, previewLoadout, previewLevel, previewCircuit);
  const isMagic = CHARACTER_DEFINITIONS[characterId].stats.damageType === 'magic';

  const pillars: SimplePillarStat[] = [
    buildPillar('hp', 'Máu', 'Tổng sinh lực tối đa', before.maxHp, after.maxHp),
    buildPillar(
      'power',
      'Sức Đánh',
      isMagic ? 'Sát thương phép thuật' : 'Sát thương vật lý',
      before.effectiveAtk,
      after.effectiveAtk
    ),
    buildPillar(
      'defense',
      'Phòng Thủ',
      'Giáp vật lý & kháng phép',
      computeDefenseIndex(before),
      computeDefenseIndex(after)
    ),
    buildPillar(
      'tempo',
      'Tốc Độ',
      'Nhịp đánh & cơ động',
      computeTempoPct(before),
      computeTempoPct(after),
      '%'
    ),
  ];

  // Collect top 2 most impactful special traits from the preview loadout
  const candidates: Array<{ weight: number; tag: SimpleEffectTag }> = [];

  if (after.critRate >= 0.25) {
    candidates.push({
      weight: after.critRate * 100,
      tag: {
        key: 'crit',
        text: `Chí mạng ${Math.round(after.critRate * 100)}% (×${after.critDamage.toFixed(1)})`,
        accent: '#facc15',
      },
    });
  }
  if (after.lifestealPct > 0.01) {
    candidates.push({
      weight: after.lifestealPct * 260,
      tag: {
        key: 'lifesteal',
        text: `Hút máu ${Math.round(after.lifestealPct * 100)}%`,
        accent: '#fb7185',
      },
    });
  }
  if (after.cdrPct > 0.04) {
    candidates.push({
      weight: after.cdrPct * 210,
      tag: {
        key: 'cdr',
        text: `Giảm hồi chiêu ${Math.round(after.cdrPct * 100)}%`,
        accent: '#38bdf8',
      },
    });
  }
  const pen = isMagic ? after.magicPenPct : after.armorPenPct;
  if (pen > 0.04) {
    candidates.push({
      weight: pen * 200,
      tag: {
        key: 'pen',
        text: `${isMagic ? 'Xuyên kháng' : 'Xuyên giáp'} ${Math.round(pen * 100)}%`,
        accent: '#f97316',
      },
    });
  }
  if (after.openingShieldPct > 0.02) {
    candidates.push({
      weight: after.openingShieldPct * 190,
      tag: {
        key: 'shield',
        text: `Giáp đầu trận ${Math.round(after.openingShieldPct * 100)}% HP`,
        accent: '#60a5fa',
      },
    });
  }
  if (after.killHealPct > 0.02) {
    candidates.push({
      weight: after.killHealPct * 185,
      tag: {
        key: 'killheal',
        text: `Hạ địch hồi ${Math.round(after.killHealPct * 100)}% HP`,
        accent: '#4ade80',
      },
    });
  }
  if (after.onHitBurnDps > 0) {
    candidates.push({
      weight: 34,
      tag: {
        key: 'burn',
        text: `Thiêu đốt ${Math.round(after.onHitBurnDps)}/giây`,
        accent: '#fb923c',
      },
    });
  }
  if (after.onHitSlowSec > 0) {
    candidates.push({
      weight: 32,
      tag: {
        key: 'slow',
        text: `Đòn đánh làm chậm ${after.onHitSlowSec.toFixed(1)}s`,
        accent: '#7dd3fc',
      },
    });
  }

  if (after.onHitAttackSlowSec > 0) {
    candidates.push({
      weight: 33,
      tag: {
        key: 'attackSlow',
        text: `Giảm 15% tốc đánh địch ${after.onHitAttackSlowSec.toFixed(1)}s (Boss: 7,5%)`,
        accent: '#a5b4fc',
      },
    });
  }

  candidates.sort((a, b) => b.weight - a.weight);

  return {
    pillars,
    effects: candidates.slice(0, 2).map((c) => c.tag),
  };
}

const RARITY_SCORE: Record<string, number> = {
  common: 10,
  rare: 22,
  epic: 36,
  legendary: 54,
  mythic: 72,
};

function scoreItemForPreset(
  preset: QuickPresetId,
  item: GearItemDefinition | RuneDefinition,
  isMagic: boolean
): number {
  const m = item.stats;
  let score = RARITY_SCORE[item.rarity] ?? 10;

  if (preset === 'balanced') {
    score +=
      (m.flatHp ?? 0) * 0.22 +
      (m.hpPct ?? 0) * 180 +
      (m.atkPct ?? 0) * 190 +
      (m.armor ?? 0) * 1.4 +
      (m.magicArmor ?? 0) * 1.1 +
      (m.lifestealPct ?? 0) * 160 +
      (m.openingShieldPct ?? 0) * 160 +
      (m.cdrPct ?? 0) * 120;
  } else if (preset === 'breaker') {
    const pen = isMagic ? m.magicPenPct ?? 0 : m.armorPenPct ?? 0;
    score +=
      (m.atkPct ?? 0) * 280 +
      (m.critRate ?? 0) * 260 +
      (m.critDamage ?? 0) * 130 +
      pen * 240 +
      (m.attackSpeedPct ?? 0) * 140 +
      (m.onHitBurnDps ?? 0) * 2.2 +
      (m.lowHpDmgBonus ?? 0) * 120;
  } else {
    // deflect: fast tempo, CDR, energy gain, sustain, survival
    score +=
      (m.cdrPct ?? 0) * 260 +
      (m.attackSpeedPct ?? 0) * 220 +
      (m.moveSpeedPct ?? 0) * 210 +
      (m.moveSpeedFlat ?? 0) * 0.65 +
      (m.energyGainPct ?? 0) * 190 +
      (m.lifestealPct ?? 0) * 180 +
      (m.armor ?? 0) * 1.3 +
      (m.flatHp ?? 0) * 0.16;
  }

  return score;
}

const SLOTS: GearSlotType[] = ['weapon', 'armor', 'mobility', 'core'];
const RUNE_COLORS: RuneSlotColor[] = ['crimson', 'azure', 'amber'];

/**
 * Automatically builds an optimal 4-Gear + 3-Rune loadout from the player's owned
 * inventory for a chosen playstyle preset (respecting the max-1-Mythic rule).
 */
export function buildQuickPresetLoadout(
  preset: QuickPresetId,
  characterId: CharacterId,
  inventory: InventoryState
): HeroLoadout {
  const isMagic = CHARACTER_DEFINITIONS[characterId].stats.damageType === 'magic';
  const result = cloneLoadout(EMPTY_LOADOUT);

  // Pick owned gear candidates per slot sorted by preset score
  const slotCandidates: Array<{ slot: GearSlotType; items: Array<{ item: GearItemDefinition; score: number }> }> =
    SLOTS.map((slot) => {
      const items = Object.entries(inventory.gear)
        .filter(([, count]) => count > 0)
        .map(([id]) => GEAR_BY_ID[id])
        .filter((it): it is GearItemDefinition => Boolean(it && it.slot === slot))
        .map((item) => ({ item, score: scoreItemForPreset(preset, item, isMagic) }))
        .sort((a, b) => b.score - a.score);
      return { slot, items };
    });

  // Order slots so weapon/core get first pick of Mythic on breaker, mobility/core on deflect, armor/weapon on balanced
  const slotPriority: Record<QuickPresetId, GearSlotType[]> = {
    balanced: ['weapon', 'armor', 'core', 'mobility'],
    breaker: ['weapon', 'core', 'mobility', 'armor'],
    deflect: ['mobility', 'core', 'weapon', 'armor'],
  };

  for (const slot of slotPriority[preset]) {
    const bucket = slotCandidates.find((b) => b.slot === slot);
    if (!bucket) continue;
    for (const cand of bucket.items) {
      if (canEquipGearInLoadout(result, cand.item.id).allowed) {
        result.slots[slot] = cand.item.id;
        break;
      }
    }
  }

  // Pick best owned rune for each color
  for (const color of RUNE_COLORS) {
    const owned = Object.entries(inventory.runes)
      .filter(([, count]) => count > 0)
      .map(([id]) => RUNE_BY_ID[id])
      .filter((r): r is RuneDefinition => Boolean(r && r.color === color))
      .map((rune) => ({ rune, score: scoreItemForPreset(preset, rune, isMagic) }))
      .sort((a, b) => b.score - a.score);
    if (owned.length > 0) {
      result.runes[color] = owned[0].rune.id;
    }
  }

  return result;
}
