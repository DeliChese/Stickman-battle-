import type { DifficultyMode, ExpansionMapId, ExpansionProgressState } from '../../types/mapExpansion';
import { EXPANSION_MAP_CONFIGS, getExpansionClearedStage, isExpansionMapUnlocked } from '../../config/balanceRules';
import {
  ArenaModifierId,
  ArenaThemeId,
  CampaignProgressData,
  EnemyArchetype,
  FighterPalette,
  StyleRankGrade,
} from '../types';
import {
  BOSS_PALETTE,
  ENEMY_ASSASSIN_PALETTE,
  ENEMY_STRIKER_PALETTE,
} from '../engineTypes';
import {
  BESTIARY_CATALOG,
  BERSERKER_ENEMY_PALETTE,
  CHRONO_WARDEN_PALETTE,
  CRYOMANCER_ENEMY_PALETTE,
  IGNIS_BOSS_PALETTE,
  NECRO_SUMMONER_PALETTE,
  SKY_STALKER_PALETTE,
} from './bestiaryCatalog';
import { RANGER_ENEMY_PALETTE, SHIELD_ENEMY_PALETTE } from './enemiesAndBosses';
import { compareStyleGrades } from './styleAndFinisher';
import { computeStageTerrainSeed } from './terrainGenerator';

export const CAMPAIGN_MAP_ORDER: ArenaThemeId[] = [
  'crimson_moon',
  'sakura_ruins',
  'thunder_citadel',
  'obsidian_foundry',
  'astral_void_spire',
];

export const STAGES_PER_MAP = 15;

export const CAMPAIGN_WORLD_MAP_ORDER: readonly (ArenaThemeId | ExpansionMapId)[] = [
  ...CAMPAIGN_MAP_ORDER, ...EXPANSION_MAP_CONFIGS.map(({ id }) => id),
];

export function getNextCampaignMapId(mapId: ArenaThemeId | ExpansionMapId) {
  const index = CAMPAIGN_WORLD_MAP_ORDER.indexOf(mapId);
  return index < 0 ? null : CAMPAIGN_WORLD_MAP_ORDER[index + 1] ?? null;
}

export function getCampaignMapCounts(
  campaign: CampaignProgressData,
  expansion: ExpansionProgressState,
  celestialGateOpened = false
) {
  const unlockedClassic = CAMPAIGN_MAP_ORDER.filter((id) => isCampaignMapUnlocked(campaign, id)).length;
  const unlockedExpansion = EXPANSION_MAP_CONFIGS.filter(({ id }) =>
    isExpansionMapUnlocked(campaign, expansion, id, celestialGateOpened)
  ).length;
  return {
    unlocked: unlockedClassic + unlockedExpansion,
    total: CAMPAIGN_MAP_ORDER.length + EXPANSION_MAP_CONFIGS.length,
  };
}

/** Both save branches contribute to the same eight-map campaign display. */
export function getCampaignStageCounts(
  campaign: CampaignProgressData, expansion: ExpansionProgressState, difficulty: DifficultyMode,
) {
  return {
    cleared: CAMPAIGN_MAP_ORDER.reduce((sum, id) => sum + countCampaignClears(campaign, id, difficulty), 0)
      + EXPANSION_MAP_CONFIGS.reduce((sum, { id }) => sum + getExpansionClearedStage(expansion, id, difficulty), 0),
    total: CAMPAIGN_MAP_ORDER.length * STAGES_PER_MAP
      + EXPANSION_MAP_CONFIGS.reduce((sum, { stageCount }) => sum + stageCount, 0),
  };
}

export interface CampaignStageSpawnEntry {
  name: string;
  archetype: EnemyArchetype;
  offsetX: number;
  hp: number;
  scale: number;
  isBoss: boolean;
  dodgeChance: number;
  blockChance: number;
  guardHp: number;
  palette: FighterPalette;
}

export interface CampaignStageDefinition {
  mapId: ArenaThemeId;
  stage: number; // 1..15
  title: string;
  subtitle: string;
  kind: 'normal' | 'miniboss' | 'boss';
  modifierId: ArenaModifierId | null;
  recommendedPower: number;
  firstClearSouls: number;
  repeatSouls: number;
  enemySummary: string;
  defaultSeed: number;
}

export function createDefaultCampaignProgress(): CampaignProgressData {
  return {
    unlockedMaps: ['crimson_moon'],
    clearedStages: {
      crimson_moon: 0,
      sakura_ruins: 0,
      thunder_citadel: 0,
      obsidian_foundry: 0,
      astral_void_spire: 0,
    },
    bestStyleByStage: {},
    hardcoreBestStyleByStage: {},
  };
}

export function sanitizeCampaignProgress(raw?: Partial<CampaignProgressData> | null): CampaignProgressData {
  const base = createDefaultCampaignProgress();
  if (!raw || typeof raw !== 'object') return base;

  // Preserve ALL previously unlocked maps from player saves (including players who cleared legacy Stage 10)
  const unlockedSet = new Set<ArenaThemeId>(['crimson_moon']);
  if (Array.isArray(raw.unlockedMaps)) {
    for (const m of raw.unlockedMaps) {
      if (CAMPAIGN_MAP_ORDER.includes(m as ArenaThemeId)) {
        unlockedSet.add(m as ArenaThemeId);
      }
    }
  }

  const clearedStages: Record<ArenaThemeId, number> = { ...base.clearedStages };
  if (raw.clearedStages && typeof raw.clearedStages === 'object') {
    for (const m of CAMPAIGN_MAP_ORDER) {
      const v = Number(raw.clearedStages[m] ?? 0);
      clearedStages[m] = Number.isFinite(v) ? Math.max(0, Math.min(STAGES_PER_MAP, Math.floor(v))) : 0;
    }
  }

  // Ensure sequential unlock consistency: clearing final stage unlocks next map
  for (let i = 0; i < CAMPAIGN_MAP_ORDER.length - 1; i++) {
    const m = CAMPAIGN_MAP_ORDER[i];
    if (clearedStages[m] >= STAGES_PER_MAP) {
      unlockedSet.add(CAMPAIGN_MAP_ORDER[i + 1]);
    }
  }

  const bestStyleByStage: Record<string, StyleRankGrade> = {};
  if (raw.bestStyleByStage && typeof raw.bestStyleByStage === 'object') {
    for (const [k, v] of Object.entries(raw.bestStyleByStage)) {
      if (typeof v === 'string') {
        bestStyleByStage[k] = v as StyleRankGrade;
      }
    }
  }

  return {
    unlockedMaps: CAMPAIGN_MAP_ORDER.filter((m) => unlockedSet.has(m)),
    clearedStages,
    bestStyleByStage,
    hardcoreBestStyleByStage: Object.fromEntries(
      Object.entries(raw.hardcoreBestStyleByStage ?? {}).filter(([key, grade]) => {
        const [map, stage] = key.split(':');
        return CAMPAIGN_MAP_ORDER.includes(map as ArenaThemeId) && Number.isInteger(Number(stage)) &&
          Number(stage) >= 1 && Number(stage) <= STAGES_PER_MAP && /^(D|C|B|A|S|SS|SSS)$/.test(grade);
      }),
    ),
  };
}

export function getPreviousMapId(mapId: ArenaThemeId): ArenaThemeId | null {
  const idx = CAMPAIGN_MAP_ORDER.indexOf(mapId);
  return idx > 0 ? CAMPAIGN_MAP_ORDER[idx - 1] : null;
}

export function getNextMapId(mapId: ArenaThemeId): ArenaThemeId | null {
  const idx = CAMPAIGN_MAP_ORDER.indexOf(mapId);
  return idx >= 0 && idx < CAMPAIGN_MAP_ORDER.length - 1 ? CAMPAIGN_MAP_ORDER[idx + 1] : null;
}

export function isCampaignMapUnlocked(progress: CampaignProgressData, mapId: ArenaThemeId): boolean {
  return progress.unlockedMaps.includes(mapId);
}

export function isCampaignStageUnlocked(
  progress: CampaignProgressData,
  mapId: ArenaThemeId,
  stage: number
): boolean {
  if (!isCampaignMapUnlocked(progress, mapId)) return false;
  if (!Number.isInteger(stage) || stage < 1 || stage > STAGES_PER_MAP) return false;
  const highestCleared = progress.clearedStages[mapId] ?? 0;
  return stage <= highestCleared + 1;
}

export function getCampaignStageStyle(
  progress: CampaignProgressData, mapId: ArenaThemeId, stage: number, difficulty: DifficultyMode,
): StyleRankGrade | undefined {
  const grades = difficulty === 'HARDCORE' ? progress.hardcoreBestStyleByStage : progress.bestStyleByStage;
  return grades[`${mapId}:${stage}`];
}

export function countCampaignClears(progress: CampaignProgressData, mapId: ArenaThemeId, difficulty: DifficultyMode): number {
  if (difficulty === 'NORMAL') return progress.clearedStages[mapId] ?? 0;
  return Object.keys(progress.hardcoreBestStyleByStage).filter((key) => key.startsWith(`${mapId}:`)).length;
}

export function recordCampaignStageClear(
  progress: CampaignProgressData,
  mapId: ArenaThemeId,
  stage: number,
  peakStyle: StyleRankGrade,
  difficulty: DifficultyMode = 'NORMAL',
): {
  nextProgress: CampaignProgressData;
  isFirstClear: boolean;
  unlockedNextStage: number | null;
  unlockedNextMapId: ArenaThemeId | null;
} {
  if (difficulty === 'HARDCORE') {
    const key = `${mapId}:${stage}`;
    const prevStyle = getCampaignStageStyle(progress, mapId, stage, difficulty);
    const nextMap = getNextMapId(mapId);
    return {
      nextProgress: {
        ...progress,
        hardcoreBestStyleByStage: {
          ...progress.hardcoreBestStyleByStage,
          [key]: prevStyle && compareStyleGrades(prevStyle, peakStyle) > 0 ? prevStyle : peakStyle,
        },
      },
      isFirstClear: !prevStyle,
      unlockedNextStage: isCampaignStageUnlocked(progress, mapId, stage + 1) ? stage + 1 : null,
      unlockedNextMapId: stage === STAGES_PER_MAP && nextMap && isCampaignMapUnlocked(progress, nextMap) ? nextMap : null,
    };
  }
  const prevCleared = progress.clearedStages[mapId] ?? 0;
  const isFirstClear = stage > prevCleared;
  const nextCleared = Math.max(prevCleared, Math.min(STAGES_PER_MAP, stage));

  const nextUnlockedMaps = [...progress.unlockedMaps];
  let unlockedNextMapId: ArenaThemeId | null = null;
  if (stage >= STAGES_PER_MAP) {
    const nextMap = getNextMapId(mapId);
    if (nextMap && !nextUnlockedMaps.includes(nextMap)) {
      nextUnlockedMaps.push(nextMap);
      unlockedNextMapId = nextMap;
    }
  }

  const key = `${mapId}:${stage}`;
  const prevStyle = progress.bestStyleByStage[key];
  const bestStyle =
    prevStyle && compareStyleGrades(prevStyle, peakStyle) > 0 ? prevStyle : peakStyle;

  return {
    nextProgress: {
      ...progress,
      unlockedMaps: CAMPAIGN_MAP_ORDER.filter((m) => nextUnlockedMaps.includes(m)),
      clearedStages: {
        ...progress.clearedStages,
        [mapId]: nextCleared,
      },
      bestStyleByStage: {
        ...progress.bestStyleByStage,
        [key]: bestStyle,
      },
    },
    isFirstClear,
    unlockedNextStage: stage < STAGES_PER_MAP ? stage + 1 : null,
    unlockedNextMapId,
  };
}

const MAP_BOSS_META: Record<
  ArenaThemeId,
  {
    bossName: string;
    bossArchetype: EnemyArchetype;
    miniBossName: string;
    miniBossArchetype: EnemyArchetype;
    bossPalette: FighterPalette;
    signatureModifier: ArenaModifierId;
  }
> = {
  crimson_moon: {
    bossName: 'SHOGUN KUROGANE',
    bossArchetype: 'boss_kurogane',
    miniBossName: 'HỘ VỆ HUYẾT NGUYỆT',
    miniBossArchetype: 'shield',
    bossPalette: BOSS_PALETTE,
    signatureModifier: 'blood_moon',
  },
  sakura_ruins: {
    bossName: 'VEXA BÓNG ĐÊM',
    bossArchetype: 'boss_vexa',
    miniBossName: 'ẢNH SÁT ANH ĐÀO',
    miniBossArchetype: 'assassin',
    bossPalette: ENEMY_ASSASSIN_PALETTE,
    signatureModifier: 'assassin_mist',
  },
  thunder_citadel: {
    bossName: 'LÔI ĐẾ RAIDEN',
    bossArchetype: 'boss_raiden',
    miniBossName: 'LÔI TƯỚNG CỔ ĐẠI',
    miniBossArchetype: 'ranger',
    bossPalette: {
      ...BOSS_PALETTE,
      outline: 0x38bdf8,
      glow: 0x0284c7,
      slashMid: 0x7dd3fc,
      slashCore: 0xe0f2fe,
      aura: 0x38bdf8,
    },
    signatureModifier: 'storm_surge',
  },
  obsidian_foundry: {
    bossName: 'IGNIS TITAN — LÒ RÈN HUYẾT THIẾT',
    bossArchetype: 'boss_ignis',
    miniBossName: 'CUỒNG CHIẾN LÒ RÈN',
    miniBossArchetype: 'berserker',
    bossPalette: IGNIS_BOSS_PALETTE,
    signatureModifier: 'foundry_overheat',
  },
  astral_void_spire: {
    bossName: 'ECLIPSE SOVEREIGN',
    bossArchetype: 'boss_eclipse',
    miniBossName: 'THỦ VỆ TRỌNG LỰC TỐI CAO',
    miniBossArchetype: 'chrono_warden',
    bossPalette: {
      ...BOSS_PALETTE,
      outline: 0xc084fc,
      glow: 0x9333ea,
      slashMid: 0xe879f9,
      slashCore: 0xfef08a,
      aura: 0xa855f7,
    },
    signatureModifier: 'void_gravity',
  },
};

export function getCampaignStageDefinition(
  mapId: ArenaThemeId,
  stage: number
): CampaignStageDefinition {
  const mapIdx = Math.max(0, CAMPAIGN_MAP_ORDER.indexOf(mapId));
  const bossMeta = MAP_BOSS_META[mapId];
  const kind: CampaignStageDefinition['kind'] =
    stage === STAGES_PER_MAP ? 'boss' : stage === 5 || stage === 10 ? 'miniboss' : 'normal';

  const stageTitles: Record<number, string> = {
    1: 'Cổng Tiền Đồn',
    2: 'Đội Tuần Tra',
    3: 'Phục Kích Tầng Cao',
    4: 'Phòng Tuyến Thép',
    5: `Trùm phụ · ${bossMeta.miniBossName}`,
    6: 'Hành Lang Lửa Đạn',
    7: 'Đột Kích Sát Thủ',
    8: 'Biến Dị Đấu Trường',
    9: 'Pháo Đài Tầng Không',
    10: `Tinh Anh · ${bossMeta.miniBossName}`,
    11: 'Vệ Binh Cận Vệ',
    12: 'Bão Biến Dị',
    13: 'Tam Giác Sát Thủ',
    14: 'Cận Vệ Hoàng Gia',
    15: `TRÙM · ${bossMeta.bossName}`,
  };

  const hasFlyerMap = mapIdx >= 1;
  const enemySummaries: Record<number, string> = {
    1: '1 Kiếm Sĩ Tinh Nhuệ (Đấu Tay Đôi)',
    2: mapId === 'astral_void_spire' ? '1 Thủ Vệ · 1 Dạ Ưng Bay' : '1 Chiến Binh · 1 Xạ Thủ/Pháp Sư',
    3: hasFlyerMap ? '1 Dạ Ưng Bay · 1 Vệ Binh Tinh Nhuệ' : '1 Sát Thủ · 1 Vệ Binh Tinh Nhuệ',
    4: mapId === 'astral_void_spire' ? '1 Thủ Vệ · 1 Dạ Ưng Bay · 1 Pháp Sư' : '1 Khiên Thép · 1 Tinh Nhuệ · 1 Pháp Sư',
    5: `${bossMeta.miniBossName} + 1 Pháp Sư`,
    6: hasFlyerMap ? '1 Cuồng Chiến · 1 Dạ Ưng Bay · 1 Pháp Sư' : '1 Cuồng Chiến · 1 Sát Thủ · 1 Pháp Sư',
    7: '2 Sát Thủ Tinh Nhuệ · 1 Khiên Thép',
    8: mapId === 'astral_void_spire' ? '1 Thủ Vệ · 2 Dạ Ưng Bay (Biến Dị Map)' : '3 Tinh Nhuệ Hỗn Hợp (Biến Dị Map)',
    9: mapId === 'astral_void_spire' ? '1 Ảnh Tiễn · 1 Dạ Ưng Bay · 1 Khiên Thép' : hasFlyerMap ? '1 Pháp Sư · 1 Dạ Ưng Bay · 1 Khiên Thép' : '2 Pháp Sư Tầm Xa · 1 Khiên Thép',
    10: `${bossMeta.miniBossName} Cường Hóa + ${mapId === 'astral_void_spire' ? '1 Dạ Ưng Bay' : '1 Sát Thủ'}`,
    11: mapId === 'obsidian_foundry' ? '1 Vệ Binh Xỉ Lửa · 1 Tinh Nhuệ · 1 Cuồng Chiến' : '2 Vệ Binh Tinh Nhuệ · 1 Cuồng Chiến',
    12: mapId === 'astral_void_spire' ? '1 Cuồng Chiến · 1 Dạ Ưng Bay · 1 Ảnh Tiễn' : hasFlyerMap ? '1 Cuồng Chiến · 1 Dạ Ưng Bay · 1 Pháp Sư (Biến Dị)' : '1 Cuồng Chiến · 1 Sát Thủ · 1 Pháp Sư (Biến Dị)',
    13: '2 Sát Thủ Hoàng Gia · 1 Pháp Sư',
    14: mapId === 'obsidian_foundry' ? '1 Vệ Binh Xỉ Lửa · 1 Cuồng Chiến · 1 Dạ Ưng' : hasFlyerMap ? '1 Tinh Nhuệ · 1 Cuồng Chiến · 1 Dạ Ưng Hoàng Gia' : '3 Cận Vệ Hoàng Gia Tinh Nhuệ',
    15: `${bossMeta.bossName} (Đấu trùm 1 chọi 1)`,
  };

  const modifierId: ArenaModifierId | null =
    stage === 8 || stage === 12 || stage === 15
      ? bossMeta.signatureModifier
      : stage === 14
      ? 'sudden_impact'
      : null;

  const tierScale = 1 + mapIdx * 0.36;
  const baseFirstClear =
    stage === 15
      ? 220
      : stage === 10
      ? 145
      : stage === 5
      ? 105
      : 42 + stage * 5;
  const firstClearSouls = Math.round(baseFirstClear * tierScale);
  const repeatSouls = Math.round(firstClearSouls * 0.32);

  return {
    mapId,
    stage,
    title: stageTitles[stage] ?? `Ải ${stage}`,
    subtitle:
      kind === 'boss'
        ? 'Hạ trùm mở khóa bản đồ tiếp theo'
        : kind === 'miniboss'
        ? 'Ải tinh nhuệ · Thưởng Xu Vàng lớn'
        : modifierId
        ? 'Có Biến Dị Đấu Trường'
        : 'Địa hình thay đổi theo mã · Tận dụng bệ và vật nổ',
    kind,
    modifierId,
    recommendedPower: Math.round((115 + mapIdx * 95 + stage * 15) * (mapId === 'astral_void_spire' ? 0.9 : 1)),
    firstClearSouls,
    repeatSouls,
    enemySummary: enemySummaries[stage] ?? 'Đội hình tiêu chuẩn',
    defaultSeed: computeStageTerrainSeed(mapId, stage),
  };
}

export function getCampaignStagesForMap(mapId: ArenaThemeId): CampaignStageDefinition[] {
  const list: CampaignStageDefinition[] = [];
  for (let s = 1; s <= STAGES_PER_MAP; s++) {
    list.push(getCampaignStageDefinition(mapId, s));
  }
  return list;
}

export function buildCampaignStageSpawns(
  mapId: ArenaThemeId,
  stage: number
): CampaignStageSpawnEntry[] {
  const mapIdx = Math.max(0, CAMPAIGN_MAP_ORDER.indexOf(mapId));
  const bossMeta = MAP_BOSS_META[mapId];
  // Smooth gradual difficulty scaling across Map 1..5 × Stage 1..15
  const hpMult = (1 + mapIdx * 0.34) * (1 + (stage - 1) * 0.085);
  const dodgeBase = Math.min(0.46, 0.11 + mapIdx * 0.048 + stage * 0.013);
  const blockBase = Math.min(0.52, 0.13 + mapIdx * 0.04 + stage * 0.011);

  const defaultPal = (arch: EnemyArchetype, isBoss: boolean): FighterPalette => {
    if (isBoss) return bossMeta.bossPalette;
    switch (arch) {
      case 'assassin': return ENEMY_ASSASSIN_PALETTE;
      case 'shield': return SHIELD_ENEMY_PALETTE;
      case 'ranger': return RANGER_ENEMY_PALETTE;
      case 'berserker': return BERSERKER_ENEMY_PALETTE;
      case 'cryomancer': return CRYOMANCER_ENEMY_PALETTE;
      case 'chrono_warden': return CHRONO_WARDEN_PALETTE;
      case 'necro_summoner': return NECRO_SUMMONER_PALETTE;
      case 'sky_stalker': return SKY_STALKER_PALETTE;
      case 'slag_guard':
      case 'void_archer':
      case 'armor_breaker':
      case 'pressure_sniper':
      case 'frost_hunter':
      case 'trap_setter':
      case 'mutant_cocoon': return BESTIARY_CATALOG[arch].palette;
      default: return ENEMY_STRIKER_PALETTE;
    }
  };

  const mk = (
    name: string,
    archetype: EnemyArchetype,
    offsetX: number,
    baseHp: number,
    scale = 1.0,
    isBoss = false,
    palOverride?: FighterPalette
  ): CampaignStageSpawnEntry => ({
    name,
    archetype,
    offsetX,
    hp: Math.round(baseHp * hpMult),
    scale,
    isBoss,
    dodgeChance: isBoss ? Math.min(0.48, dodgeBase + 0.1) : archetype === 'assassin' ? dodgeBase + 0.13 : dodgeBase,
    blockChance: isBoss ? Math.min(0.54, blockBase + 0.12) : archetype === 'shield' ? Math.min(0.68, blockBase + 0.26) : blockBase,
    guardHp: isBoss
      ? Math.round(220 * (1 + mapIdx * 0.16))
      : archetype === 'shield'
      ? 175
      : archetype === 'berserker' || archetype === 'slag_guard'
      ? 150
      : archetype === 'armor_breaker' ||
        archetype === 'pressure_sniper' ||
        archetype === 'frost_hunter' ||
        archetype === 'trap_setter' ||
        archetype === 'mutant_cocoon'
      ? BESTIARY_CATALOG[archetype].baseStats.guardHp
      : 120,
    palette: palOverride ?? defaultPal(archetype, isBoss),
  });

  const bruiserArch: EnemyArchetype = mapIdx >= 1 ? 'berserker' : 'striker';
  const bruiserName = mapIdx >= 1 ? 'CUỒNG CHIẾN ĐAO PHỦ' : 'KIẾM SĨ BÓNG ĐÊM';
  const mageArch: EnemyArchetype =
    mapIdx >= 3 ? 'necro_summoner' : mapIdx >= 1 ? 'cryomancer' : 'ranger';
  const mageName =
    mapIdx >= 3 ? 'TỬ LINH DẪN HỒN' : mapIdx >= 1 ? 'BĂNG SƯ CỰC HÀN' : 'XẠ THỦ PHÁP SƯ';
  const eliteArch: EnemyArchetype =
    mapIdx >= 2 ? 'chrono_warden' : mapIdx >= 1 ? 'berserker' : 'shield';
  const eliteName =
    mapIdx >= 2 ? 'THỦ VỆ TRỌNG LỰC' : mapIdx >= 1 ? 'CUỒNG CHIẾN TINH NHUỆ' : 'KHIÊN THÉP';

  const hasFlyer = mapIdx >= 1;
  const isVoidSpire = mapId === 'astral_void_spire';

  switch (stage) {
    case 1:
      return [
        mk(bruiserName, bruiserArch, 280, mapIdx >= 1 ? 230 : 190, 1.1),
      ];
    case 2:
      return [
        mk(bruiserName, bruiserArch, 250, mapIdx >= 1 ? 210 : 180, 1.08),
        isVoidSpire
          ? mk('DẠ ƯNG HƯ KHÔNG', 'sky_stalker', -340, 155, 1.02)
          : mk(mageName, mageArch, -360, mapIdx >= 1 ? 160 : 140, 1.0),
      ];
    case 3:
      return [
        hasFlyer
          ? mk('DẠ ƯNG HƯ KHÔNG', 'sky_stalker', 260, 160, 1.02)
          : mk('SÁT THỦ ĐÊM', 'assassin', 260, 168, 1.0),
        mk(eliteName, eliteArch, -310, 220, 1.1),
      ];
    case 4:
      return [
        mk('KHIÊN THÉP', 'shield', 240, 215, 1.08),
        isVoidSpire
          ? mk('DẠ ƯNG HƯ KHÔNG', 'sky_stalker', -270, 165, 1.04)
          : mk(eliteName, eliteArch, -270, 220, 1.1),
        mk(mageName, mageArch, 430, 155, 1.0),
      ];
    case 5:
      return [
        mk(bossMeta.miniBossName, bossMeta.miniBossArchetype, 310, 395, 1.2, true, bossMeta.bossPalette),
        mk(mageName, mageArch, -360, 160, 1.0),
      ];
    case 6:
      return [
        mk(bruiserName, bruiserArch, 240, 220, 1.12),
        hasFlyer
          ? mk('DẠ ƯNG TINH NHUỆ', 'sky_stalker', -280, 168, 1.04)
          : mk('SÁT THỦ TINH NHUỆ', 'assassin', -280, 172, 1.0),
        mk(mageName, mageArch, 430, 165, 1.02),
      ];
    case 7:
      return [
        mk('SÁT THỦ TINH NHUỆ', 'assassin', 240, 180, 1.0),
        mk('SÁT THỦ TINH NHUỆ', 'assassin', -270, 180, 1.0),
        mk('KHIÊN THÉP', 'shield', 410, 230, 1.1),
      ];
    case 8:
      if (mapId === 'sakura_ruins') {
        return [
          mk('KẺ GÀI BẪY', 'trap_setter', 280, BESTIARY_CATALOG.trap_setter.baseStats.hp, 1.03),
          mk(bruiserName, bruiserArch, -260, 228, 1.12),
          mk('DẠ ƯNG HƯ KHÔNG', 'sky_stalker', 430, 172, 1.04),
        ];
      }
      if (mapId === 'thunder_citadel') {
        return [
          mk('ĐAO PHỦ PHÁ GIÁP', 'armor_breaker', 250, BESTIARY_CATALOG.armor_breaker.baseStats.hp, 1.12),
          mk(eliteName, eliteArch, -270, 238, 1.1),
          mk(mageName, mageArch, 430, 175, 1.02),
        ];
      }
      return isVoidSpire
        ? [
            mk(eliteName, eliteArch, 240, 235, 1.12),
            mk('DẠ ƯNG HƯ KHÔNG', 'sky_stalker', -270, 172, 1.04),
            mk('DẠ ƯNG HƯ KHÔNG', 'sky_stalker', 420, 172, 1.04),
          ]
        : [
            mk(bruiserName, bruiserArch, 240, 228, 1.12),
            mk(eliteName, eliteArch, -270, 238, 1.1),
            mk(mageName, mageArch, 430, 175, 1.02),
          ];
    case 9:
      return [
        isVoidSpire
          ? mk('ẢNH TIỄN HƯ KHÔNG', 'void_archer', 320, 180, 1.02)
          : mapId === 'sakura_ruins'
          ? mk('THỢ SĂN BĂNG', 'frost_hunter', 320, BESTIARY_CATALOG.frost_hunter.baseStats.hp, 1.04)
          : mapId === 'thunder_citadel'
          ? mk('XẠ THỦ ĐIỂM HUYỆT', 'pressure_sniper', 340, BESTIARY_CATALOG.pressure_sniper.baseStats.hp, 1.02)
          : mapId === 'obsidian_foundry'
          ? mk('KÉN DỊ THỂ', 'mutant_cocoon', 280, BESTIARY_CATALOG.mutant_cocoon.baseStats.hp, 1.12)
          : mk(mageName, mageArch, 320, 180, 1.02),
        hasFlyer
          ? mk('DẠ ƯNG TINH NHUỆ', 'sky_stalker', -340, 175, 1.04)
          : mk(mageName, mageArch, -340, 180, 1.02),
        mk('KHIÊN THÉP HOÀNG GIA', 'shield', 180, 245, 1.12),
      ];
    case 10:
      return [
        mk(
          `${bossMeta.miniBossName} CUỒNG NỘ`,
          bossMeta.miniBossArchetype,
          310,
          465,
          1.24,
          true,
          bossMeta.bossPalette
        ),
        isVoidSpire
          ? mk('DẠ ƯNG HOÀNG GIA', 'sky_stalker', -330, 182, 1.06)
          : mk('SÁT THỦ HOÀNG GIA', 'assassin', -330, 185, 1.04),
      ];
    case 11:
      return [
        mapId === 'obsidian_foundry'
          ? mk('VỆ BINH XỈ LỬA', 'slag_guard', 240, 260, 1.12)
          : mapId === 'thunder_citadel'
          ? mk('ĐAO PHỦ PHÁ GIÁP', 'armor_breaker', 240, BESTIARY_CATALOG.armor_breaker.baseStats.hp, 1.12)
          : mapId === 'astral_void_spire'
          ? mk('XẠ THỦ ĐIỂM HUYỆT', 'pressure_sniper', 360, BESTIARY_CATALOG.pressure_sniper.baseStats.hp, 1.03)
          : mk(eliteName, eliteArch, 240, 245, 1.1),
        mk(eliteName, eliteArch, -260, 240, 1.1),
        mk(bruiserName, bruiserArch, 420, 235, 1.12),
      ];
    case 12:
      return [
        mapId === 'obsidian_foundry'
          ? mk('ĐAO PHỦ PHÁ GIÁP', 'armor_breaker', 250, BESTIARY_CATALOG.armor_breaker.baseStats.hp, 1.13)
          : mapId === 'sakura_ruins'
          ? mk('THỢ SĂN BĂNG', 'frost_hunter', 250, BESTIARY_CATALOG.frost_hunter.baseStats.hp, 1.05)
          : mk(bruiserName, bruiserArch, 250, 248, 1.14),
        hasFlyer
          ? mk('DẠ ƯNG HOÀNG GIA', 'sky_stalker', -280, 188, 1.05)
          : mk('SÁT THỦ HOÀNG GIA', 'assassin', -280, 192, 1.02),
        isVoidSpire ? mk('ẢNH TIỄN HƯ KHÔNG', 'void_archer', 430, 188, 1.04) : mk(mageName, mageArch, 430, 188, 1.04),
      ];
    case 13:
      if (mapId === 'sakura_ruins') {
        return [
          mk('KẺ GÀI BẪY', 'trap_setter', 280, BESTIARY_CATALOG.trap_setter.baseStats.hp, 1.04),
          mk('SÁT THỦ HOÀNG GIA', 'assassin', -260, 198, 1.04),
          mk(mageName, mageArch, 420, 190, 1.04),
        ];
      }
      if (mapId === 'thunder_citadel') {
        return [
          mk('XẠ THỦ ĐIỂM HUYỆT', 'pressure_sniper', 360, BESTIARY_CATALOG.pressure_sniper.baseStats.hp, 1.03),
          mk('SÁT THỦ HOÀNG GIA', 'assassin', -260, 198, 1.04),
          mk('KHIÊN THÉP HOÀNG GIA', 'shield', 210, 245, 1.12),
        ];
      }
      if (mapId === 'obsidian_foundry' || mapId === 'astral_void_spire') {
        return [
          mk('KÉN DỊ THỂ', 'mutant_cocoon', 250, BESTIARY_CATALOG.mutant_cocoon.baseStats.hp, 1.12),
          mk('SÁT THỦ HOÀNG GIA', 'assassin', -260, 198, 1.04),
          mk(mageName, mageArch, 420, 190, 1.04),
        ];
      }
      return [
        mk('SÁT THỦ HOÀNG GIA', 'assassin', 240, 198, 1.04),
        mk('SÁT THỦ HOÀNG GIA', 'assassin', -260, 198, 1.04),
        mk(mageName, mageArch, 420, 190, 1.04),
      ];
    case 14:
      return [
        mapId === 'obsidian_foundry' ? mk('VỆ BINH XỈ LỬA', 'slag_guard', 240, 270, 1.13) : mk(eliteName, eliteArch, 240, 260, 1.12),
        mk(bruiserName, bruiserArch, -260, 255, 1.14),
        hasFlyer
          ? mk('DẠ ƯNG HOÀNG GIA', 'sky_stalker', 410, 195, 1.06)
          : mk('CẬN VỆ SÁT THỦ', 'assassin', 410, 200, 1.04),
      ];
    case 15:
    default:
      return [
        mk(bossMeta.bossName, bossMeta.bossArchetype, 340, 710, 1.28, true, bossMeta.bossPalette),
      ];
  }
}
