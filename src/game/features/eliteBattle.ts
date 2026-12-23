import type {
  ArenaModifierId,
  ArenaThemeId,
  CampaignProgressData,
  CharacterId,
  EnemyArchetype,
  FighterPalette,
  StyleRankGrade,
} from '../types';
import type { ExpansionMapId, ExpansionProgressState } from '../../types/mapExpansion';
import type { EnemyTraitId } from './enemyTraits';
import { isExpansionMapId, isExpansionMapUnlocked } from '../../config/balanceRules';
import { compareStyleGrades } from './styleAndFinisher';

export type EliteTier = 1 | 2 | 3;

export type EliteContractId =
  | 'crimson_vanguard'
  | 'sakura_phantom'
  | 'storm_arbiter'
  | 'foundry_juggernaut'
  | 'void_archon'
  | 'frost_executioner'
  | 'ash_breaker'
  | 'sanctum_inquisitor';

export const ELITE_BREAK_STAGGER_SECONDS = 3.5;

export interface EliteEscortSpec {
  archetype: EnemyArchetype;
  offsetX: number;
  hpMult: number;
  scale: number;
  traits: EnemyTraitId[];
}

export interface EliteContractDefinition {
  id: EliteContractId;
  order: number;
  regionId: ArenaThemeId | ExpansionMapId;
  arenaTheme: ArenaThemeId;
  unlockedByDefault: boolean;
  commanderArchetype: EnemyArchetype;
  commanderScale: number;
  accentHex: string;
  palette: FighterPalette;
  baseHp: number;
  baseGuardHp: number;
  basePower: number;
  baseTraits: readonly [EnemyTraitId, EnemyTraitId];
  tier3BonusTrait: EnemyTraitId;
  modifierId: ArenaModifierId;
  escorts: readonly EliteEscortSpec[];
}

export interface EliteTierReward {
  souls: number;
  emeralds: number;
  shards: number;
  repeatSouls: number;
}

export interface EliteProgressData {
  clearedTiers: Record<string, EliteTier[]>;
  bestStyleByContract: Record<string, StyleRankGrade>;
}

export interface EliteVictorySummary {
  contractId: EliteContractId;
  tier: EliteTier;
  soulsEarned: number;
  emeraldsEarned: number;
  shardsEarned: number;
  shardHeroId: CharacterId;
  peakStyle: StyleRankGrade;
  isFirstClear: boolean;
  elapsedSec: number;
}

export const ELITE_CONTRACTS: readonly EliteContractDefinition[] = Object.freeze([
  {
    id: 'crimson_vanguard',
    order: 1,
    regionId: 'crimson_moon',
    arenaTheme: 'crimson_moon',
    unlockedByDefault: true,
    commanderArchetype: 'shield',
    commanderScale: 1.24,
    accentHex: '#f43f5e',
    palette: {
      core: 0x16070c,
      outline: 0xf43f5e,
      glow: 0xe11d48,
      slashOuter: 0x881337,
      slashMid: 0xfb7185,
      slashCore: 0xfef08a,
      eye: 0xfef08a,
      aura: 0xf43f5e,
      bladeEdge: 0xfef08a,
      bladeHilt: 0x4c0519,
    },
    baseHp: 560,
    baseGuardHp: 170,
    basePower: 180,
    baseTraits: ['COUNTER_SHIELD', 'LIFESTEAL'],
    tier3BonusTrait: 'FAST_TEMPO',
    modifierId: 'blood_moon',
    escorts: [{ archetype: 'striker', offsetX: 300, hpMult: 0.42, scale: 1.0, traits: ['FAST_TEMPO'] }],
  },
  {
    id: 'sakura_phantom',
    order: 2,
    regionId: 'sakura_ruins',
    arenaTheme: 'sakura_ruins',
    unlockedByDefault: false,
    commanderArchetype: 'assassin',
    commanderScale: 1.22,
    accentHex: '#e879f9',
    palette: {
      core: 0x12061c,
      outline: 0xe879f9,
      glow: 0xc026d3,
      slashOuter: 0x701a75,
      slashMid: 0xf0abfc,
      slashCore: 0xfdf4ff,
      eye: 0xfef08a,
      aura: 0xd946ef,
      bladeEdge: 0xf0abfc,
      bladeHilt: 0x4a044e,
    },
    baseHp: 640,
    baseGuardHp: 165,
    basePower: 260,
    baseTraits: ['STEALTH', 'ROOT_BIND'],
    tier3BonusTrait: 'VOLATILE_DEATH',
    modifierId: 'assassin_mist',
    escorts: [{ archetype: 'trap_setter', offsetX: 320, hpMult: 0.44, scale: 1.02, traits: ['ROOT_BIND'] }],
  },
  {
    id: 'storm_arbiter',
    order: 3,
    regionId: 'thunder_citadel',
    arenaTheme: 'thunder_citadel',
    unlockedByDefault: false,
    commanderArchetype: 'ranger',
    commanderScale: 1.25,
    accentHex: '#38bdf8',
    palette: {
      core: 0x061224,
      outline: 0x38bdf8,
      glow: 0x0284c7,
      slashOuter: 0x0369a1,
      slashMid: 0x7dd3fc,
      slashCore: 0xe0f2fe,
      eye: 0xfef08a,
      aura: 0x38bdf8,
      bladeEdge: 0xe0f2fe,
      bladeHilt: 0x082f49,
    },
    baseHp: 740,
    baseGuardHp: 185,
    basePower: 350,
    baseTraits: ['FAST_TEMPO', 'AERIAL_GRAB'],
    tier3BonusTrait: 'COUNTER_SHIELD',
    modifierId: 'storm_surge',
    escorts: [{ archetype: 'sky_stalker', offsetX: 290, hpMult: 0.45, scale: 1.04, traits: ['AERIAL_GRAB'] }],
  },
  {
    id: 'foundry_juggernaut',
    order: 4,
    regionId: 'obsidian_foundry',
    arenaTheme: 'obsidian_foundry',
    unlockedByDefault: false,
    commanderArchetype: 'berserker',
    commanderScale: 1.3,
    accentHex: '#fb923c',
    palette: {
      core: 0x1a0905,
      outline: 0xfb923c,
      glow: 0xea580c,
      slashOuter: 0x9a3412,
      slashMid: 0xfdba74,
      slashCore: 0xfef08a,
      eye: 0xfef08a,
      aura: 0xf97316,
      bladeEdge: 0xfef08a,
      bladeHilt: 0x431407,
    },
    baseHp: 900,
    baseGuardHp: 215,
    basePower: 450,
    baseTraits: ['LIFESTEAL', 'GROUND_AMBUSH'],
    tier3BonusTrait: 'SELF_HEAL',
    modifierId: 'foundry_overheat',
    escorts: [{ archetype: 'slag_guard', offsetX: 310, hpMult: 0.48, scale: 1.06, traits: ['COUNTER_SHIELD'] }],
  },
  {
    id: 'void_archon',
    order: 5,
    regionId: 'astral_void_spire',
    arenaTheme: 'astral_void_spire',
    unlockedByDefault: false,
    commanderArchetype: 'chrono_warden',
    commanderScale: 1.28,
    accentHex: '#c084fc',
    palette: {
      core: 0x0f061d,
      outline: 0xc084fc,
      glow: 0x9333ea,
      slashOuter: 0x581c87,
      slashMid: 0xe9d5ff,
      slashCore: 0xfef08a,
      eye: 0x7dd3fc,
      aura: 0xa855f7,
      bladeEdge: 0xe9d5ff,
      bladeHilt: 0x3b0764,
    },
    baseHp: 1020,
    baseGuardHp: 230,
    basePower: 560,
    baseTraits: ['LINK_TETHER', 'SUMMONER'],
    tier3BonusTrait: 'HARDCORE_SKILL_LOCK',
    modifierId: 'void_gravity',
    escorts: [{ archetype: 'void_archer', offsetX: 340, hpMult: 0.45, scale: 1.05, traits: ['LINK_TETHER'] }],
  },
  {
    id: 'frost_executioner',
    order: 6,
    regionId: 'map6',
    arenaTheme: 'thunder_citadel',
    unlockedByDefault: false,
    commanderArchetype: 'frost_hunter',
    commanderScale: 1.26,
    accentHex: '#67e8f9',
    palette: {
      core: 0x061621,
      outline: 0x67e8f9,
      glow: 0x06b6d4,
      slashOuter: 0x155e75,
      slashMid: 0xa5f3fc,
      slashCore: 0xecfeff,
      eye: 0xecfeff,
      aura: 0x22d3ee,
      bladeEdge: 0xa5f3fc,
      bladeHilt: 0x083344,
    },
    baseHp: 1180,
    baseGuardHp: 245,
    basePower: 680,
    baseTraits: ['ROOT_BIND', 'SELF_HEAL'],
    tier3BonusTrait: 'COUNTER_SHIELD',
    modifierId: 'sudden_impact',
    escorts: [{ archetype: 'cryomancer', offsetX: 330, hpMult: 0.46, scale: 1.04, traits: ['ROOT_BIND'] }],
  },
  {
    id: 'ash_breaker',
    order: 7,
    regionId: 'map7',
    arenaTheme: 'obsidian_foundry',
    unlockedByDefault: false,
    commanderArchetype: 'armor_breaker',
    commanderScale: 1.3,
    accentHex: '#ef4444',
    palette: {
      core: 0x1c0808,
      outline: 0xef4444,
      glow: 0xdc2626,
      slashOuter: 0x7f1d1d,
      slashMid: 0xfca5a5,
      slashCore: 0xfef08a,
      eye: 0xfef08a,
      aura: 0xef4444,
      bladeEdge: 0xfca5a5,
      bladeHilt: 0x450a0a,
    },
    baseHp: 1360,
    baseGuardHp: 270,
    basePower: 810,
    baseTraits: ['GROUND_AMBUSH', 'VOLATILE_DEATH'],
    tier3BonusTrait: 'LIFESTEAL',
    modifierId: 'foundry_overheat',
    escorts: [{ archetype: 'mutant_cocoon', offsetX: 320, hpMult: 0.48, scale: 1.06, traits: ['VOLATILE_DEATH'] }],
  },
  {
    id: 'sanctum_inquisitor',
    order: 8,
    regionId: 'map8',
    arenaTheme: 'astral_void_spire',
    unlockedByDefault: false,
    commanderArchetype: 'pressure_sniper',
    commanderScale: 1.28,
    accentHex: '#facc15',
    palette: {
      core: 0x110b1f,
      outline: 0xfacc15,
      glow: 0x9333ea,
      slashOuter: 0x581c87,
      slashMid: 0xfde047,
      slashCore: 0xffffff,
      eye: 0xfde047,
      aura: 0xc084fc,
      bladeEdge: 0xfde047,
      bladeHilt: 0x3b0764,
    },
    baseHp: 1580,
    baseGuardHp: 295,
    basePower: 960,
    baseTraits: ['LINK_TETHER', 'STEALTH'],
    tier3BonusTrait: 'HARDCORE_SKILL_LOCK',
    modifierId: 'void_gravity',
    escorts: [{ archetype: 'necro_summoner', offsetX: 350, hpMult: 0.48, scale: 1.08, traits: ['SUMMONER', 'LINK_TETHER'] }],
  },
]);

export const ELITE_CONTRACT_BY_ID: Record<EliteContractId, EliteContractDefinition> = Object.fromEntries(
  ELITE_CONTRACTS.map((c) => [c.id, c])
) as Record<EliteContractId, EliteContractDefinition>;

export function getEliteTierTraits(contract: EliteContractDefinition, tier: EliteTier): EnemyTraitId[] {
  return tier >= 3 ? [...contract.baseTraits, contract.tier3BonusTrait] : [...contract.baseTraits];
}

export function getEliteTierScaling(contract: EliteContractDefinition, tier: EliteTier) {
  const hpMult = tier === 1 ? 1.0 : tier === 2 ? 1.48 : 2.08;
  const guardMult = tier === 1 ? 1.0 : tier === 2 ? 1.28 : 1.56;
  const atkMult = tier === 1 ? 1.0 : tier === 2 ? 1.22 : 1.46;
  const dodgeChance = Math.min(0.45, 0.14 + contract.order * 0.02 + (tier - 1) * 0.06);
  const blockChance = Math.min(0.48, 0.16 + contract.order * 0.02 + (tier - 1) * 0.06);
  const recommendedPower = Math.round(contract.basePower * (tier === 1 ? 1 : tier === 2 ? 1.32 : 1.7));
  return {
    hp: Math.round(contract.baseHp * hpMult),
    guardHp: Math.round(contract.baseGuardHp * guardMult),
    atkMult,
    dodgeChance,
    blockChance,
    recommendedPower,
    modifierId: tier >= 2 ? contract.modifierId : null,
  };
}

export function getEliteTierReward(contractId: EliteContractId, tier: EliteTier): EliteTierReward {
  const idx = Math.max(0, ELITE_CONTRACT_BY_ID[contractId].order - 1);
  if (tier === 1) {
    return { souls: 180 + idx * 35, emeralds: 25 + idx * 5, shards: 3, repeatSouls: 55 + idx * 10 };
  }
  if (tier === 2) {
    return { souls: 320 + idx * 55, emeralds: 45 + idx * 8, shards: 5, repeatSouls: 85 + idx * 14 };
  }
  return { souls: 520 + idx * 80, emeralds: 75 + idx * 12, shards: 8, repeatSouls: 120 + idx * 18 };
}

export function createDefaultEliteProgress(): EliteProgressData {
  return {
    clearedTiers: {},
    bestStyleByContract: {},
  };
}

export function sanitizeEliteProgress(raw?: Partial<EliteProgressData> | null): EliteProgressData {
  const base = createDefaultEliteProgress();
  if (!raw || typeof raw !== 'object') return base;
  const clearedTiers: Record<string, EliteTier[]> = {};
  if (raw.clearedTiers && typeof raw.clearedTiers === 'object') {
    for (const [id, list] of Object.entries(raw.clearedTiers)) {
      if (!(id in ELITE_CONTRACT_BY_ID) || !Array.isArray(list)) continue;
      const clean = [...new Set(list.filter((t): t is EliteTier => t === 1 || t === 2 || t === 3))].sort((a, b) => a - b);
      if (clean.length > 0) clearedTiers[id] = clean;
    }
  }
  const bestStyleByContract: Record<string, StyleRankGrade> = {};
  if (raw.bestStyleByContract && typeof raw.bestStyleByContract === 'object') {
    for (const [k, v] of Object.entries(raw.bestStyleByContract)) {
      if (typeof v === 'string' && /^(D|C|B|A|S|SS|SSS)$/.test(v)) {
        bestStyleByContract[k] = v as StyleRankGrade;
      }
    }
  }
  return { clearedTiers, bestStyleByContract };
}

export function isEliteContractUnlocked(
  contractId: EliteContractId,
  campaignProgress: CampaignProgressData,
  expansionProgress: ExpansionProgressState
): boolean {
  const contract = ELITE_CONTRACT_BY_ID[contractId];
  if (contract.unlockedByDefault) return true;
  if (isExpansionMapId(contract.regionId)) {
    return isExpansionMapUnlocked(campaignProgress, expansionProgress, contract.regionId);
  }
  return campaignProgress.unlockedMaps.includes(contract.regionId);
}

export function getEliteContractClearedTiers(progress: EliteProgressData, contractId: EliteContractId): EliteTier[] {
  return progress.clearedTiers[contractId] ?? [];
}

export function countAllEliteClearedTiers(progress: EliteProgressData): number {
  let total = 0;
  for (const c of ELITE_CONTRACTS) {
    total += getEliteContractClearedTiers(progress, c.id).length;
  }
  return total;
}

export function recordEliteContractClear(
  progress: EliteProgressData,
  contractId: EliteContractId,
  tier: EliteTier,
  peakStyle: StyleRankGrade,
  activeHeroId: CharacterId,
  elapsedSec: number
): { nextProgress: EliteProgressData; summary: EliteVictorySummary } {
  const prevTiers = progress.clearedTiers[contractId] ?? [];
  const isFirstClear = !prevTiers.includes(tier);
  const nextTiers = isFirstClear
    ? [...prevTiers, tier].sort((a, b) => a - b)
    : [...prevTiers];

  const key = `${contractId}:${tier}`;
  const prevStyle = progress.bestStyleByContract[key];
  const bestStyle = prevStyle && compareStyleGrades(prevStyle, peakStyle) > 0 ? prevStyle : peakStyle;

  const reward = getEliteTierReward(contractId, tier);
  const soulsEarned = isFirstClear ? reward.souls : reward.repeatSouls;
  const emeraldsEarned = isFirstClear ? reward.emeralds : 0;
  const shardsEarned = isFirstClear ? reward.shards : 0;

  return {
    nextProgress: {
      clearedTiers: {
        ...progress.clearedTiers,
        [contractId]: nextTiers,
      },
      bestStyleByContract: {
        ...progress.bestStyleByContract,
        [key]: bestStyle,
      },
    },
    summary: {
      contractId,
      tier,
      soulsEarned,
      emeraldsEarned,
      shardsEarned,
      shardHeroId: activeHeroId,
      peakStyle,
      isFirstClear,
      elapsedSec: Math.max(0, Number(elapsedSec.toFixed(1))),
    },
  };
}
