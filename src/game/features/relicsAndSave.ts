import { CHARACTER_DEFINITIONS } from '../classes';
import {
  ArenaThemeId,
  CampaignProgressData,
  CharacterId,
  EmeraldGachaPityState,
  HeroGachaPityState,
  RelicDefinition,
  RelicId,
  StyleRankGrade,
} from '../types';
import {
  createDefaultCampaignProgress,
  sanitizeCampaignProgress,
} from './campaignMode';
import {
  createDefaultExpansionProgress,
  sanitizeExpansionProgress,
} from '../../config/balanceRules';
import type { ExpansionProgressState } from '../../types/mapExpansion';
import {
  BestiaryProgressData,
  sanitizeBestiaryProgress,
} from './bestiaryCatalog';
import type { Locale } from '../../i18n/types';
import { normalizeLocale } from '../../i18n/i18n';
import {
  createDefaultStoryProgress,
  sanitizeStoryProgress,
  type StoryProgressData,
} from './storyProgress';
import {
  createDefaultEliteProgress,
  sanitizeEliteProgress,
  type EliteProgressData,
} from './eliteBattle';
import {
  createDefaultCelestialGateState,
  sanitizeCelestialGateState,
  type CelestialGateState,
} from './celestialGate';
import {
  createDefaultRescueProgress,
  sanitizeRescueProgress,
  type RescueProgressState,
} from './rescueMode';
import {
  STARTER_SOULS,
  RAINBOW_CARDS,
  GEAR_BY_ID,
  cloneLoadout,
  createStarterInventory,
} from './gearCatalog';
import {
  DEFAULT_GACHA_PITY,
  generateShopRotation,
  getInventoryForHero,
  sanitizeLoadoutForInventory,
} from './gearEngine';
import {
  GachaPityState,
  HeroLoadout,
  InventoryState,
  ShopRotationState,
} from './gearTypes';
import {
  DEFAULT_EMERALD_GACHA_PITY,
  DEFAULT_HERO_GACHA_PITY,
  STARTER_EMERALDS,
  STARTER_HERO_ID,
  isHeroOwned,
} from './heroTierSystem';
import { clampHeroLevel } from './heroProgression';
import {
  type SoloPartyPresetSlot,
  createDefaultPartyPresets,
  sanitizePartyPresets,
} from './partyPresets';
import {
  HeroCircuitState,
  STARTER_CIRCUIT_CORES,
  STARTER_CRIMSON_RUBIES,
  sanitizeHeroCircuitsMap,
  circuitLibraryFromSave,
} from './heroCircuitGrid';

export const RELIC_CATALOG: Record<RelicId, RelicDefinition> = {
  blood_sigil: {
    id: 'blood_sigil',
    name: 'Huyết Ấn Cổ',
    rarity: 'rare',
    accentHex: '#f43f5e',
    shortDesc: 'Hút 6% HP từ mọi sát thương gây ra.',
  },
  phantom_step: {
    id: 'phantom_step',
    name: 'Bóng Ma Đêm',
    rarity: 'common',
    accentHex: '#38bdf8',
    shortDesc: '-25% hồi chiêu Né · +0.10s i-frame.',
  },
  storm_conduit: {
    id: 'storm_conduit',
    name: 'Lôi Mạch Sấm',
    rarity: 'epic',
    accentHex: '#60a5fa',
    shortDesc: 'Đòn đánh phóng sét lan 16 ST (CD 1.1s).',
  },
  executioner_edge: {
    id: 'executioner_edge',
    name: 'Lưỡi Đoạt Mệnh',
    rarity: 'rare',
    accentHex: '#facc15',
    shortDesc: '+15% CRIT · +35% ST CRIT.',
  },
  frost_core: {
    id: 'frost_core',
    name: 'Hàn Băng Hạch',
    rarity: 'common',
    accentHex: '#67e8f9',
    shortDesc: 'Đòn đánh làm chậm 25% trong 1.6s.',
  },
  overdrive_core: {
    id: 'overdrive_core',
    name: 'Lò Phản Ứng',
    rarity: 'epic',
    accentHex: '#c084fc',
    shortDesc: '+30% tích NL Q · -15% CD E/Q.',
  },
  aegis_relic: {
    id: 'aegis_relic',
    name: 'Thiết Bích Cổ',
    rarity: 'common',
    accentHex: '#4ade80',
    shortDesc: '+35 Max HP (hồi ngay) · +10 Giáp & GP.',
  },
  berserker_fang: {
    id: 'berserker_fang',
    name: 'Nanh Chiến Thần',
    rarity: 'rare',
    accentHex: '#fb923c',
    shortDesc: 'HP <50%: +30% toàn bộ sát thương.',
  },
  plague_vial: {
    id: 'plague_vial',
    name: 'Độc Dược Cổ',
    rarity: 'common',
    accentHex: '#a3e635',
    shortDesc: 'Đòn nặng/E/Q gây độc 12 ST/s (3s).',
  },
  sunder_rune: {
    id: 'sunder_rune',
    name: 'Phá Giáp Ấn',
    rarity: 'rare',
    accentHex: '#f59e0b',
    shortDesc: '+50% phá Guard · +20% Xuyên Giáp.',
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
  emeralds: number;
  circuitCores: number;
  crimsonRubies: number;
  circuitForges: number;
  circuitLineTickets?: number;
  inventory: InventoryState;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  circuitLibrary: import('./heroCircuitGrid').CircuitNodeId[];
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  heroGachaPity: HeroGachaPityState;
  emeraldGachaPity: EmeraldGachaPityState;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
  selectedCharacter: CharacterId;
  partyReserve?: CharacterId | null;
  partyPresets?: SoloPartyPresetSlot[];
  activePartyPresetIndex?: number;
  selectedArena: ArenaThemeId;
  bestWave: number;
  bestBossKills: number;
  bestExpeditionAct: number;
  bestExpeditionStage: number;
  highestStyleRank: StyleRankGrade;
  campaignProgress: CampaignProgressData;
  expansionProgress: ExpansionProgressState;
  bestiaryProgress: BestiaryProgressData;
  language: Locale;
  storyProgress: StoryProgressData;
  eliteProgress: EliteProgressData;
  celestialGate: CelestialGateState;
  rescueProgress: RescueProgressState;
}

export interface ProgressStorage {
  load: () => PersistentSaveData;
  save: (data: PersistentSaveData) => void;
}

export function createDefaultSave(): PersistentSaveData {
  return {
    version: 2,
    souls: STARTER_SOULS,
    emeralds: STARTER_EMERALDS,
    circuitCores: STARTER_CIRCUIT_CORES,
    crimsonRubies: STARTER_CRIMSON_RUBIES,
    circuitForges: 0,
    circuitLineTickets: 0,
    inventory: createStarterInventory(),
    heroLoadouts: {
      kazetsu: cloneLoadout(null),
    },
    circuitLibrary: [],
    heroCircuits: {},
    heroLevels: {
      kazetsu: 1,
    },
    heroCopies: {},
    heroShards: {},
    heroGachaPity: { ...DEFAULT_HERO_GACHA_PITY },
    emeraldGachaPity: { ...DEFAULT_EMERALD_GACHA_PITY },
    gachaPity: { ...DEFAULT_GACHA_PITY },
    shopRotation: generateShopRotation(0),
    selectedCharacter: STARTER_HERO_ID,
    partyReserve: null,
    partyPresets: createDefaultPartyPresets(STARTER_HERO_ID, null),
    activePartyPresetIndex: 0,
    selectedArena: 'crimson_moon',
    bestWave: 1,
    bestBossKills: 0,
    bestExpeditionAct: 1,
    bestExpeditionStage: 0,
    highestStyleRank: 'D',
    campaignProgress: createDefaultCampaignProgress(),
    expansionProgress: createDefaultExpansionProgress(),
    bestiaryProgress: {},
    language: 'vi',
    storyProgress: createDefaultStoryProgress(),
    eliteProgress: createDefaultEliteProgress(),
    celestialGate: createDefaultCelestialGateState(),
    rescueProgress: createDefaultRescueProgress(),
  };
}

interface LegacySaveShape extends Partial<PersistentSaveData> {
  upgrades?: { blade?: number; swift?: number; vfx?: number; vitality?: number };
}

export function loadSaveData(): PersistentSaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? normalizeSaveData(JSON.parse(raw)) : createDefaultSave();
  } catch {
    return createDefaultSave();
  }
}

export function hasLocalSave(): boolean {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    const parsed = raw && JSON.parse(raw);
    return Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
  } catch {
    return false;
  }
}

export function normalizeSaveData(data: unknown): PersistentSaveData {
  const fallback = createDefaultSave();
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fallback;
  try {
    const parsed = data as LegacySaveShape;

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
    for (const card of RAINBOW_CARDS) {
      if (inventory.gear[card.id] > 0) inventory.gear[card.id] = 1;
      else delete inventory.gear[card.id];
    }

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

    const emeralds =
      typeof parsed.emeralds === 'number' && Number.isFinite(parsed.emeralds)
        ? Math.max(0, Math.round(parsed.emeralds))
        : STARTER_EMERALDS;

    const circuitCores =
      typeof parsed.circuitCores === 'number' && Number.isFinite(parsed.circuitCores)
        ? Math.max(0, Math.floor(parsed.circuitCores))
        : STARTER_CIRCUIT_CORES;

    const crimsonRubies =
      typeof parsed.crimsonRubies === 'number' && Number.isFinite(parsed.crimsonRubies)
        ? Math.max(0, Math.floor(parsed.crimsonRubies))
        : STARTER_CRIMSON_RUBIES;

    const circuitForges =
      typeof parsed.circuitForges === 'number' && Number.isFinite(parsed.circuitForges)
        ? Math.max(0, Math.floor(parsed.circuitForges))
        : 0;

    const circuitLineTickets =
      typeof parsed.circuitLineTickets === 'number' && Number.isFinite(parsed.circuitLineTickets)
        ? Math.max(0, Math.floor(parsed.circuitLineTickets))
        : 0;

    const heroCircuits = sanitizeHeroCircuitsMap(parsed.heroCircuits);

    const hasExplicitLevels = Boolean(
      parsed.heroLevels && typeof parsed.heroLevels === 'object' && Object.keys(parsed.heroLevels).length > 0
    );

    const heroLevels: Partial<Record<CharacterId, number>> = { kazetsu: 1 };
    if (parsed.heroLevels && typeof parsed.heroLevels === 'object') {
      for (const [heroId, lv] of Object.entries(parsed.heroLevels)) {
        if (typeof lv === 'number' && Number.isFinite(lv) && lv >= 1) {
          heroLevels[heroId as CharacterId] = clampHeroLevel(lv);
        }
      }
    }

    const rawCopies = parsed.heroCopies ?? {};
    const heroCopies: Partial<Record<CharacterId, number>> = {};
    for (const [heroId, count] of Object.entries(rawCopies)) {
      if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
        const cid = heroId as CharacterId;
        if (!hasExplicitLevels) {
          // Safe one-time migration from legacy heroCopies (total copies including unlock) -> heroLevels + spare copies
          heroLevels[cid] = heroLevels[cid] ?? 1;
          const spare = Math.max(0, Math.min(4, Math.floor(count) - 1));
          if (spare > 0) heroCopies[cid] = spare;
        } else {
          heroCopies[cid] = Math.min(10, Math.floor(count));
        }
      }
    }

    const rawShards = parsed.heroShards ?? {};
    const heroShards: Partial<Record<CharacterId, number>> = {};
    for (const [heroId, count] of Object.entries(rawShards)) {
      if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
        heroShards[heroId as CharacterId] = Math.floor(count);
      }
    }

    const rawSelected: CharacterId =
      ((parsed.selectedCharacter as string) === 'nakage'
        ? 'nagozae'
        : (parsed.selectedCharacter as CharacterId)) ?? fallback.selectedCharacter;
    const selectedCharacter: CharacterId = isHeroOwned(rawSelected, heroLevels, heroCopies)
      ? rawSelected
      : STARTER_HERO_ID;

    const rawLoadouts = { ...(parsed.heroLoadouts ?? fallback.heroLoadouts) };
    const legacyLoadouts = rawLoadouts as typeof rawLoadouts & { nakage?: HeroLoadout };
    rawLoadouts.nagozae ??= legacyLoadouts.nakage;
    delete legacyLoadouts.nakage;
    const heroLoadouts: Partial<Record<CharacterId, HeroLoadout>> = {};
    // Resolve overbooked copies in older saves, preserving the selected hero's build first.
    const heroIds = new Set([selectedCharacter, ...Object.keys(rawLoadouts) as CharacterId[]]);
    for (const heroId of heroIds) {
      const loadout = rawLoadouts[heroId];
      if (!loadout || typeof loadout !== 'object') continue;
      heroLoadouts[heroId] = sanitizeLoadoutForInventory(
        loadout,
        getInventoryForHero(inventory, heroLoadouts, heroId)
      );
    }

    const gachaPity: GachaPityState = {
      pullsSinceEpic: Math.max(0, Math.floor(parsed.gachaPity?.pullsSinceEpic ?? 0)),
      pullsSinceLegendary: Math.max(0, Math.floor(parsed.gachaPity?.pullsSinceLegendary ?? 0)),
      totalPulls: Math.max(0, Math.floor(parsed.gachaPity?.totalPulls ?? 0)),
    };

    const heroGachaPity: HeroGachaPityState = {
      pullsSinceS: Math.max(0, Math.floor(parsed.heroGachaPity?.pullsSinceS ?? 0)),
      pullsSinceTop: Math.max(0, Math.floor(parsed.heroGachaPity?.pullsSinceTop ?? 0)),
      totalPulls: Math.max(0, Math.floor(parsed.heroGachaPity?.totalPulls ?? 0)),
    };

    const emeraldGachaPity: EmeraldGachaPityState = {
      pullsSinceRare: Math.max(0, Math.floor(parsed.emeraldGachaPity?.pullsSinceRare ?? 0)),
      totalPulls: Math.max(0, Math.floor(parsed.emeraldGachaPity?.totalPulls ?? 0)),
    };

    const shopRotation: ShopRotationState =
      parsed.shopRotation &&
      Array.isArray(parsed.shopRotation.gearIds) &&
      parsed.shopRotation.gearIds.length > 0
        ? {
            gearIds: parsed.shopRotation.gearIds.filter((id) => GEAR_BY_ID[id] && GEAR_BY_ID[id].rarity !== 'rainbow'),
            runeIds: Array.isArray(parsed.shopRotation.runeIds) ? parsed.shopRotation.runeIds : [],
            refreshCount: Math.max(0, Math.floor(parsed.shopRotation.refreshCount ?? 0)),
          }
        : generateShopRotation(0);

    return {
      version: 2,
      souls,
      emeralds,
      circuitCores,
      crimsonRubies,
      circuitForges,
      circuitLineTickets,
      inventory,
      heroLoadouts,
      circuitLibrary: circuitLibraryFromSave(parsed.circuitLibrary, heroCircuits),
      heroCircuits,
      heroLevels,
      heroCopies,
      heroShards,
      heroGachaPity,
      emeraldGachaPity,
      gachaPity,
      shopRotation,
      selectedCharacter,
      partyReserve: (() => {
        const sanitizedReserve =
          parsed.partyReserve &&
          parsed.partyReserve !== selectedCharacter &&
          CHARACTER_DEFINITIONS[parsed.partyReserve]?.playable &&
          isHeroOwned(parsed.partyReserve, heroLevels, heroCopies, CHARACTER_DEFINITIONS[parsed.partyReserve].tier)
            ? parsed.partyReserve
            : null;
        return sanitizedReserve;
      })(),
      partyPresets: (() => {
        const safeReserve =
          parsed.partyReserve &&
          parsed.partyReserve !== selectedCharacter &&
          CHARACTER_DEFINITIONS[parsed.partyReserve]?.playable &&
          isHeroOwned(parsed.partyReserve, heroLevels, heroCopies, CHARACTER_DEFINITIONS[parsed.partyReserve].tier)
            ? parsed.partyReserve
            : null;
        return sanitizePartyPresets(
          parsed.partyPresets,
          parsed.activePartyPresetIndex,
          selectedCharacter,
          safeReserve,
          heroLevels,
          heroCopies
        ).presets;
      })(),
      activePartyPresetIndex: (() => {
        const safeReserve =
          parsed.partyReserve &&
          parsed.partyReserve !== selectedCharacter &&
          CHARACTER_DEFINITIONS[parsed.partyReserve]?.playable &&
          isHeroOwned(parsed.partyReserve, heroLevels, heroCopies, CHARACTER_DEFINITIONS[parsed.partyReserve].tier)
            ? parsed.partyReserve
            : null;
        return sanitizePartyPresets(
          parsed.partyPresets,
          parsed.activePartyPresetIndex,
          selectedCharacter,
          safeReserve,
          heroLevels,
          heroCopies
        ).activeIndex;
      })(),
      selectedArena: (parsed.selectedArena as ArenaThemeId) ?? fallback.selectedArena,
      bestWave: Math.max(1, Math.floor(parsed.bestWave ?? 1)),
      bestBossKills: Math.max(0, Math.floor(parsed.bestBossKills ?? 0)),
      bestExpeditionAct: Math.max(1, Math.min(3, Math.floor(parsed.bestExpeditionAct ?? 1))),
      bestExpeditionStage: Math.max(0, Math.min(10, Math.floor(parsed.bestExpeditionStage ?? 0))),
      highestStyleRank: (parsed.highestStyleRank as StyleRankGrade) ?? 'D',
      campaignProgress: sanitizeCampaignProgress(parsed.campaignProgress),
      expansionProgress: sanitizeExpansionProgress(parsed.expansionProgress),
      bestiaryProgress: sanitizeBestiaryProgress(parsed.bestiaryProgress),
      language: normalizeLocale(parsed.language),
      storyProgress: sanitizeStoryProgress(parsed.storyProgress),
      eliteProgress: sanitizeEliteProgress(parsed.eliteProgress),
      celestialGate: sanitizeCelestialGateState(parsed.celestialGate),
      rescueProgress: sanitizeRescueProgress(parsed.rescueProgress),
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
