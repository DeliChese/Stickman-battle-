import { ArenaThemeId, CharacterId, RelicDefinition, RelicId } from '../types';
import {
  STARTER_SOULS,
  cloneLoadout,
  createStarterInventory,
} from './gearCatalog';
import {
  DEFAULT_GACHA_PITY,
  generateShopRotation,
  sanitizeLoadoutForInventory,
} from './gearEngine';
import {
  GachaPityState,
  HeroLoadout,
  InventoryState,
  ShopRotationState,
} from './gearTypes';

export const RELIC_CATALOG: Record<RelicId, RelicDefinition> = {
  blood_sigil: {
    id: 'blood_sigil',
    name: 'Huyết Ấn Cổ',
    rarity: 'rare',
    accentHex: '#f43f5e',
    shortDesc: 'Hút 6% HP từ mọi sát thương gây ra lên kẻ địch.',
  },
  phantom_step: {
    id: 'phantom_step',
    name: 'Bóng Ma Đêm',
    rarity: 'common',
    accentHex: '#38bdf8',
    shortDesc: 'Giảm 25% hồi chiêu Né và tăng thêm +0.10s i-frame bất tử.',
  },
  storm_conduit: {
    id: 'storm_conduit',
    name: 'Lôi Mạch Sấm',
    rarity: 'epic',
    accentHex: '#60a5fa',
    shortDesc: 'Đòn đánh phóng tia sét phụ (16 ST) lan sang kẻ địch gần nhất (CD 1.1s).',
  },
  executioner_edge: {
    id: 'executioner_edge',
    name: 'Lưỡi Đoạt Mệnh',
    rarity: 'rare',
    accentHex: '#facc15',
    shortDesc: 'Tăng +15% Tỉ Lệ Chí Mạng và +35% Sát Thương Chí Mạng.',
  },
  frost_core: {
    id: 'frost_core',
    name: 'Hàn Băng Hạch',
    rarity: 'common',
    accentHex: '#67e8f9',
    shortDesc: 'Mọi đòn đánh làm chậm kẻ địch 25% trong 1.6 giây.',
  },
  overdrive_core: {
    id: 'overdrive_core',
    name: 'Lò Phản Ứng',
    rarity: 'epic',
    accentHex: '#c084fc',
    shortDesc: '+30% tốc độ tích Năng Lượng Q và giảm 15% hồi chiêu E/Q.',
  },
  aegis_relic: {
    id: 'aegis_relic',
    name: 'Thiết Bích Cổ',
    rarity: 'common',
    accentHex: '#4ade80',
    shortDesc: '+35 Max HP (hồi ngay 35 HP), +10 Giáp và +10 Giáp Phép.',
  },
  berserker_fang: {
    id: 'berserker_fang',
    name: 'Nanh Chiến Thần',
    rarity: 'rare',
    accentHex: '#fb923c',
    shortDesc: 'Khi HP dưới 50%, tăng +30% sát thương toàn diện.',
  },
  plague_vial: {
    id: 'plague_vial',
    name: 'Độc Dược Cổ',
    rarity: 'common',
    accentHex: '#a3e635',
    shortDesc: 'Đòn nặng / E / Q gây thêm độc đốt 12 ST/giây trong 3 giây.',
  },
  sunder_rune: {
    id: 'sunder_rune',
    name: 'Phá Giáp Ấn',
    rarity: 'rare',
    accentHex: '#f59e0b',
    shortDesc: 'Đánh phá thanh Đỡ (Guard) mạnh hơn +50% và xuyên 20% giáp địch.',
  },
};

export const RELIC_LIST: RelicDefinition[] = Object.values(RELIC_CATALOG);

export interface ComputedRelicMods {
  lifestealPct: number;
  dodgeCdMult: number;
  dodgeIframeBonus: number;
  hasStormConduit: boolean;
  critRateBonus: number;
  critDmgBonus: number;
  hasFrostCore: boolean;
  energyGainMult: number;
  skillCdMult: number;
  bonusMaxHp: number;
  bonusArmor: number;
  bonusMagicArmor: number;
  lowHpDamageMult: number;
  hasPlagueVial: boolean;
  guardBreakMult: number;
  armorPenBonus: number;
}

export function computeRelicModifiers(activeRelics: RelicId[]): ComputedRelicMods {
  const has = (id: RelicId) => activeRelics.includes(id);
  return {
    lifestealPct: has('blood_sigil') ? 0.06 : 0,
    dodgeCdMult: has('phantom_step') ? 0.75 : 1.0,
    dodgeIframeBonus: has('phantom_step') ? 0.1 : 0,
    hasStormConduit: has('storm_conduit'),
    critRateBonus: has('executioner_edge') ? 0.15 : 0,
    critDmgBonus: has('executioner_edge') ? 0.35 : 0,
    hasFrostCore: has('frost_core'),
    energyGainMult: has('overdrive_core') ? 1.3 : 1.0,
    skillCdMult: has('overdrive_core') ? 0.85 : 1.0,
    bonusMaxHp: has('aegis_relic') ? 35 : 0,
    bonusArmor: has('aegis_relic') ? 10 : 0,
    bonusMagicArmor: has('aegis_relic') ? 10 : 0,
    lowHpDamageMult: has('berserker_fang') ? 1.3 : 1.0,
    hasPlagueVial: has('plague_vial'),
    guardBreakMult: has('sunder_rune') ? 1.5 : 1.0,
    armorPenBonus: has('sunder_rune') ? 0.2 : 0,
  };
}

export function rollRelicChoices(owned: RelicId[], count = 3): RelicDefinition[] {
  const pool = RELIC_LIST.filter((r) => !owned.includes(r.id));
  if (pool.length === 0) return [];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

// --- Persistent LocalStorage Progress Save (v2: Gear + Runes + Gacha Pity + Shop Rotation) ---

const SAVE_KEY = 'stickman_battle_save_v1';

export interface PersistentSaveData {
  version: 2;
  souls: number;
  inventory: InventoryState;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
  selectedCharacter: CharacterId;
  selectedArena: ArenaThemeId;
  bestWave: number;
  bestBossKills: number;
}

export function createDefaultSave(): PersistentSaveData {
  return {
    version: 2,
    souls: STARTER_SOULS,
    inventory: createStarterInventory(),
    heroLoadouts: {
      kazetsu: cloneLoadout(null),
    },
    gachaPity: { ...DEFAULT_GACHA_PITY },
    shopRotation: generateShopRotation(0),
    selectedCharacter: 'kazetsu',
    selectedArena: 'crimson_moon',
    bestWave: 1,
    bestBossKills: 0,
  };
}

interface LegacySaveShape extends Partial<PersistentSaveData> {
  upgrades?: { blade?: number; swift?: number; vfx?: number; vitality?: number };
}

export function loadSaveData(): PersistentSaveData {
  const fallback = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as LegacySaveShape;

    // Safe migration from v1 linear Souls upgrades -> Gear & Runes economy
    const hasInventory =
      parsed.inventory &&
      typeof parsed.inventory === 'object' &&
      parsed.inventory.gear &&
      parsed.inventory.runes;

    const inventory: InventoryState = hasInventory
      ? {
          gear: { ...parsed.inventory!.gear },
          runes: { ...parsed.inventory!.runes },
        }
      : createStarterInventory();

    // Ensure starter items exist if inventory came out completely empty
    if (
      Object.keys(inventory.gear).length === 0 &&
      Object.keys(inventory.runes).length === 0
    ) {
      const starter = createStarterInventory();
      inventory.gear = starter.gear;
      inventory.runes = starter.runes;
    }

    let souls =
      typeof parsed.souls === 'number' && Number.isFinite(parsed.souls)
        ? Math.max(0, Math.round(parsed.souls))
        : STARTER_SOULS;

    // If migrating from legacy v1 save (had upgrades, no v2 inventory), refund old upgrade investment!
    if (!hasInventory) {
      const legacyLvSum =
        (parsed.upgrades?.blade ?? 0) +
        (parsed.upgrades?.swift ?? 0) +
        (parsed.upgrades?.vfx ?? 0) +
        (parsed.upgrades?.vitality ?? 0);
      souls = Math.max(STARTER_SOULS, souls + legacyLvSum * 110);
    }

    const selectedCharacter: CharacterId =
      ((parsed.selectedCharacter as string) === 'nakage'
        ? 'nagozae'
        : (parsed.selectedCharacter as CharacterId)) ?? fallback.selectedCharacter;

    const rawLoadouts = parsed.heroLoadouts ?? {};
    const heroLoadouts: Partial<Record<CharacterId, HeroLoadout>> = {};
    for (const [heroId, loadout] of Object.entries(rawLoadouts)) {
      if (!loadout || typeof loadout !== 'object') continue;
      heroLoadouts[heroId as CharacterId] = sanitizeLoadoutForInventory(
        cloneLoadout(loadout as HeroLoadout),
        inventory
      );
    }
    if (!heroLoadouts[selectedCharacter]) {
      heroLoadouts[selectedCharacter] = sanitizeLoadoutForInventory(cloneLoadout(null), inventory);
    }

    const gachaPity: GachaPityState = {
      pullsSinceEpic: Math.max(0, Math.floor(parsed.gachaPity?.pullsSinceEpic ?? 0)),
      pullsSinceLegendary: Math.max(0, Math.floor(parsed.gachaPity?.pullsSinceLegendary ?? 0)),
      totalPulls: Math.max(0, Math.floor(parsed.gachaPity?.totalPulls ?? 0)),
    };

    const shopRotation: ShopRotationState =
      parsed.shopRotation &&
      Array.isArray(parsed.shopRotation.gearIds) &&
      parsed.shopRotation.gearIds.length > 0
        ? {
            gearIds: parsed.shopRotation.gearIds,
            runeIds: Array.isArray(parsed.shopRotation.runeIds) ? parsed.shopRotation.runeIds : [],
            refreshCount: Math.max(0, Math.floor(parsed.shopRotation.refreshCount ?? 0)),
          }
        : generateShopRotation(0);

    return {
      version: 2,
      souls,
      inventory,
      heroLoadouts,
      gachaPity,
      shopRotation,
      selectedCharacter,
      selectedArena: (parsed.selectedArena as ArenaThemeId) ?? fallback.selectedArena,
      bestWave: Math.max(1, Math.floor(parsed.bestWave ?? 1)),
      bestBossKills: Math.max(0, Math.floor(parsed.bestBossKills ?? 0)),
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(data: PersistentSaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota/private mode errors
  }
}

export function clearSaveData(): PersistentSaveData {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
  return createDefaultSave();
}
