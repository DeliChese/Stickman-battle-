import { GEAR_BY_ID, RUNE_BY_ID } from '../../game/features/gearCatalog';
import {
  canEquipGearInLoadout,
  getEquippedCountsAcrossLoadouts,
  getGearSalvageValue,
  getRuneSalvageValue,
} from '../../game/features/gearEngine';
import type {
  GearGroup,
  GearSlotType,
  HeroLoadout,
  RuneSlotColor,
} from '../../game/features/gearTypes';
import type { SellItemSelection } from '../../game/features/progressionEconomyService';
import type { CharacterId } from '../../game/types';

export const SLOTS_ORDER: GearSlotType[] = ['weapon', 'armor', 'mobility', 'core'];
export const RUNES_ORDER: RuneSlotColor[] = ['crimson', 'azure', 'amber'];

export type InvTabFilter = 'all' | GearSlotType | 'runes';
export type GroupFilter = 'all' | GearGroup;

/** Coordinates on the 600×460 SVG radial overlay surrounding the live PixiJS hero at (300, 212) */
export const HERO_RING_CENTER = { x: 300, y: 212, radius: 92 };

export const GEAR_NODE_COORDS: Record<GearSlotType, { x: number; y: number; side: 'left' | 'right' }> = {
  weapon: { x: 112, y: 112, side: 'left' },
  armor: { x: 488, y: 112, side: 'right' },
  mobility: { x: 112, y: 286, side: 'left' },
  core: { x: 488, y: 286, side: 'right' },
};

export const RUNE_NODE_COORDS: Record<RuneSlotColor, { x: number; y: number }> = {
  crimson: { x: 176, y: 404 },
  azure: { x: 300, y: 416 },
  amber: { x: 424, y: 404 },
};

export interface MythicConflictWarning {
  message: string;
  pendingItemId?: string;
  conflictingSlot?: GearSlotType;
}

export interface ArmorySellSummary {
  totalItems: number;
  totalSouls: number;
  hasHighRarity: boolean;
  selections: SellItemSelection[];
}

export function buildActiveLoadoutKey(characterId: CharacterId, activeLoadout: HeroLoadout): string {
  return [
    characterId,
    activeLoadout.slots.weapon ?? '',
    activeLoadout.slots.armor ?? '',
    activeLoadout.slots.mobility ?? '',
    activeLoadout.slots.core ?? '',
    activeLoadout.runes.crimson ?? '',
    activeLoadout.runes.azure ?? '',
    activeLoadout.runes.amber ?? '',
  ].join('|');
}

export function computeLockedCopyCount(
  kind: 'gear' | 'rune',
  id: string,
  globalEquippedCounts: ReturnType<typeof getEquippedCountsAcrossLoadouts>,
  activeLoadout: HeroLoadout,
  draftLoadout: HeroLoadout
): number {
  const savedEquipped =
    kind === 'gear'
      ? globalEquippedCounts.gear.get(id) ?? 0
      : globalEquippedCounts.runes.get(id) ?? 0;
  const savedOnCurrent =
    kind === 'gear'
      ? SLOTS_ORDER.some((s) => activeLoadout.slots[s] === id)
      : RUNES_ORDER.some((c) => activeLoadout.runes[c] === id);
  const draftedOnCurrent =
    kind === 'gear'
      ? SLOTS_ORDER.some((s) => draftLoadout.slots[s] === id)
      : RUNES_ORDER.some((c) => draftLoadout.runes[c] === id);
  return savedEquipped + (draftedOnCurrent && !savedOnCurrent ? 1 : 0);
}

export function computeSellSummary(sellSelections: Record<string, number>): ArmorySellSummary {
  let totalItems = 0;
  let totalSouls = 0;
  let hasHighRarity = false;
  const selections: SellItemSelection[] = [];
  for (const [key, qty] of Object.entries(sellSelections)) {
    if (qty <= 0) continue;
    const [kind, id] = key.split(':') as ['gear' | 'rune', string];
    const unitRefund = kind === 'gear' ? getGearSalvageValue(id) : getRuneSalvageValue(id);
    if (!unitRefund) continue;
    const rarity = kind === 'gear' ? GEAR_BY_ID[id]?.rarity : RUNE_BY_ID[id]?.rarity;
    if (rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic') {
      hasHighRarity = true;
    }
    totalItems += qty;
    totalSouls += qty * unitRefund;
    selections.push({ kind, id, qty });
  }
  return { totalItems, totalSouls, hasHighRarity, selections };
}

export function toggleGearInDraft(
  draftLoadout: HeroLoadout,
  itemId: string
): { nextLoadout: HeroLoadout; warning: MythicConflictWarning | null } {
  const item = GEAR_BY_ID[itemId];
  if (!item) return { nextLoadout: draftLoadout, warning: null };
  if (draftLoadout.slots[item.slot] === item.id) {
    return {
      nextLoadout: {
        ...draftLoadout,
        slots: { ...draftLoadout.slots, [item.slot]: null },
      },
      warning: null,
    };
  }
  const check = canEquipGearInLoadout(draftLoadout, item.id);
  if (!check.allowed) {
    return {
      nextLoadout: draftLoadout,
      warning: {
        message: check.reason ?? 'Chỉ được mang tối đa 1 món Thần Thoại hoặc Cầu Vồng.',
        pendingItemId: item.id,
        conflictingSlot: check.conflictingSlot,
      },
    };
  }
  return {
    nextLoadout: {
      ...draftLoadout,
      slots: { ...draftLoadout.slots, [item.slot]: item.id },
    },
    warning: null,
  };
}

export function swapConflictingMythicInDraft(
  draftLoadout: HeroLoadout,
  warning: MythicConflictWarning | null
): HeroLoadout {
  if (!warning?.pendingItemId || !warning.conflictingSlot) return draftLoadout;
  const item = GEAR_BY_ID[warning.pendingItemId];
  if (!item) return draftLoadout;
  return {
    ...draftLoadout,
    slots: {
      ...draftLoadout.slots,
      [warning.conflictingSlot]: null,
      [item.slot]: item.id,
    },
  };
}
