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
  BERSERKER_ENEMY_PALETTE,
  CHRONO_WARDEN_PALETTE,
  CRYOMANCER_ENEMY_PALETTE,
  IGNIS_BOSS_PALETTE,
  NECRO_SUMMONER_PALETTE,
} from './bestiaryCatalog';
import { RANGER_ENEMY_PALETTE, SHIELD_ENEMY_PALETTE } from './enemiesAndBosses';
import { compareStyleGrades } from './styleAndFinisher';

export const CAMPAIGN_MAP_ORDER: ArenaThemeId[] = [
  'crimson_moon',
  'sakura_ruins',
  'thunder_citadel',
  'obsidian_foundry',
  'astral_void_spire',
];

export const STAGES_PER_MAP = 10;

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
  stage: number; // 1..10
  title: string;
  subtitle: string;
  kind: 'normal' | 'miniboss' | 'boss';
  modifierId: ArenaModifierId | null;
  recommendedPower: number;
  firstClearSouls: number;
  repeatSouls: number;
  enemySummary: string;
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
  };
}

export function sanitizeCampaignProgress(raw?: Partial<CampaignProgressData> | null): CampaignProgressData {
  const base = createDefaultCampaignProgress();
  if (!raw || typeof raw !== 'object') return base;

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

  // Ensure sequential unlock consistency: if map i has cleared >= 10, map i+1 is unlocked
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
  if (stage < 1 || stage > STAGES_PER_MAP) return false;
  const highestCleared = progress.clearedStages[mapId] ?? 0;
  return stage <= highestCleared + 1;
}

export function recordCampaignStageClear(
  progress: CampaignProgressData,
  mapId: ArenaThemeId,
  stage: number,
  peakStyle: StyleRankGrade
): {
  nextProgress: CampaignProgressData;
  isFirstClear: boolean;
  unlockedNextStage: number | null;
  unlockedNextMapId: ArenaThemeId | null;
} {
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
    stage === 10 ? 'boss' : stage === 5 ? 'miniboss' : 'normal';

  const stageTitles: Record<number, string> = {
    1: 'Cổng Tiền Đồn',
    2: 'Đội Tuần Tra',
    3: 'Phục Kích Tầng Cao',
    4: 'Phòng Tuyến Thép',
    5: `Mini-Boss · ${bossMeta.miniBossName}`,
    6: 'Hành Lang Lửa Đạn',
    7: 'Đột Kích Sát Thủ',
    8: 'Biến Dị Đấu Trường',
    9: 'Vệ Binh Cận Vệ',
    10: `BOSS · ${bossMeta.bossName}`,
  };

  const enemySummaries: Record<number, string> = {
    1: '2 Chiến Binh',
    2: '2 Chiến Binh · 1 Xạ Thủ',
    3: '2 Sát Thủ · 1 Khiên Thép',
    4: '2 Khiên Thép · 2 Xạ Thủ',
    5: `${bossMeta.miniBossName} + 2 Hộ Vệ`,
    6: '2 Chiến Binh · 2 Sát Thủ · 1 Xạ Thủ',
    7: '3 Sát Thủ Tinh Nhuệ · 1 Khiên',
    8: 'Đội Hình Hỗn Hợp (Biến Dị Map)',
    9: '2 Khiên Tinh Nhuệ · 2 Sát Thủ · 2 Xạ Thủ',
    10: `${bossMeta.bossName} (Boss Bản Đồ)`,
  };

  const modifierId: ArenaModifierId | null =
    stage === 8 || stage === 10
      ? bossMeta.signatureModifier
      : stage === 9
      ? 'sudden_impact'
      : null;

  const tierScale = 1 + mapIdx * 0.45;
  const firstClearSouls = Math.round(
    (kind === 'boss' ? 360 : kind === 'miniboss' ? 210 : 95 + stage * 14) * tierScale
  );
  const repeatSouls = Math.round(firstClearSouls * 0.48);

  return {
    mapId,
    stage,
    title: stageTitles[stage] ?? `Stage ${stage}`,
    subtitle:
      kind === 'boss'
        ? 'Hạ Boss mở khóa Map tiếp theo'
        : kind === 'miniboss'
        ? 'Ải tinh nhuệ · Thưởng Souls lớn'
        : modifierId
        ? 'Có Biến Dị Đấu Trường'
        : 'Tận dụng Bệ Bật & Vật Thể Nổ',
    kind,
    modifierId,
    recommendedPower: Math.round((120 + mapIdx * 95 + stage * 18)),
    firstClearSouls,
    repeatSouls,
    enemySummary: enemySummaries[stage] ?? 'Đội hình tiêu chuẩn',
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
  // Carefully balanced HP & AI scaling across Map 1..5 × Stage 1..10
  const hpMult = (1 + mapIdx * 0.34) * (1 + (stage - 1) * 0.11);
  const dodgeBase = Math.min(0.45, 0.12 + mapIdx * 0.05 + stage * 0.018);
  const blockBase = Math.min(0.5, 0.14 + mapIdx * 0.04 + stage * 0.015);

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
    dodgeChance: isBoss ? Math.min(0.48, dodgeBase + 0.1) : archetype === 'assassin' ? dodgeBase + 0.14 : dodgeBase,
    blockChance: isBoss ? Math.min(0.52, blockBase + 0.12) : archetype === 'shield' ? Math.min(0.68, blockBase + 0.28) : blockBase,
    guardHp: isBoss ? Math.round(165 * (1 + mapIdx * 0.15)) : archetype === 'shield' ? 145 : archetype === 'berserker' ? 115 : 85,
    palette: palOverride ?? defaultPal(archetype, isBoss),
  });

  // Escalating specialist roster per Map region!
  const bruiserArch: EnemyArchetype = mapIdx >= 1 ? 'berserker' : 'striker';
  const bruiserName = mapIdx >= 1 ? 'CUỒNG CHIẾN ĐAO PHỦ' : 'CHIẾN BINH BÓNG';
  const mageArch: EnemyArchetype =
    mapIdx >= 3 ? 'necro_summoner' : mapIdx >= 1 ? 'cryomancer' : 'ranger';
  const mageName =
    mapIdx >= 3 ? 'TỬ LINH DẪN HỒN' : mapIdx >= 1 ? 'BĂNG SƯ CỰC HÀN' : 'XẠ THỦ PHÁP SƯ';
  const eliteArch: EnemyArchetype =
    mapIdx >= 2 ? 'chrono_warden' : mapIdx >= 1 ? 'berserker' : 'shield';
  const eliteName =
    mapIdx >= 2 ? 'THỦ VỆ TRỌNG LỰC' : mapIdx >= 1 ? 'CUỒNG CHIẾN TINH NHUỆ' : 'KHIÊN THÉP';

  switch (stage) {
    case 1:
      return [
        mk('CHIẾN BINH BÓNG', 'striker', 260, 125),
        mk(bruiserName, bruiserArch, -290, mapIdx >= 1 ? 165 : 125, mapIdx >= 1 ? 1.1 : 1.0),
      ];
    case 2:
      return [
        mk('CHIẾN BINH BÓNG', 'striker', 240, 130),
        mk(bruiserName, bruiserArch, -260, mapIdx >= 1 ? 170 : 130, mapIdx >= 1 ? 1.1 : 1.0),
        mk(mageName, mageArch, 410, mapIdx >= 1 ? 132 : 108, 0.99),
      ];
    case 3:
      return [
        mk('SÁT THỦ ĐÊM', 'assassin', 260, 118, 0.96),
        mk('SÁT THỦ ĐÊM', 'assassin', -280, 118, 0.96),
        mk(eliteName, eliteArch, 390, 175, 1.08),
      ];
    case 4:
      return [
        mk('KHIÊN THÉP', 'shield', 230, 170, 1.06),
        mk(eliteName, eliteArch, -250, 180, 1.08),
        mk(mageName, mageArch, 420, 130, 0.99),
        mk('XẠ THỦ PHÁP SƯ', 'ranger', -420, 118, 0.98),
      ];
    case 5:
      return [
        mk(bossMeta.miniBossName, bossMeta.miniBossArchetype, 310, 330, 1.18, true, bossMeta.bossPalette),
        mk(bruiserName, bruiserArch, -260, 155, 1.08),
        mk(mageName, mageArch, 460, 128, 0.99),
      ];
    case 6:
      return [
        mk(bruiserName, bruiserArch, 230, 168, 1.1),
        mk('CHIẾN BINH BÓNG', 'striker', -250, 145),
        mk('SÁT THỦ ĐÊM', 'assassin', 360, 125, 0.96),
        mk(mageName, mageArch, -390, 134, 1.0),
        mk(eliteName, eliteArch, 490, 175, 1.06),
      ];
    case 7:
      return [
        mk('SÁT THỦ TINH NHUỆ', 'assassin', 230, 138, 0.98),
        mk('SÁT THỦ TINH NHUỆ', 'assassin', -240, 138, 0.98),
        mk(eliteName, eliteArch, 390, 185, 1.08),
        mk(mageName, mageArch, -390, 138, 1.0),
      ];
    case 8:
      return [
        mk(bruiserName, bruiserArch, 240, 182, 1.1),
        mk(eliteName, eliteArch, -250, 195, 1.08),
        mk('SÁT THỦ BÓNG', 'assassin', 390, 138, 0.98),
        mk(mageName, mageArch, -430, 140, 1.0),
      ];
    case 9:
      return [
        mk(eliteName, eliteArch, 230, 200, 1.08),
        mk(bruiserName, bruiserArch, -240, 195, 1.12),
        mk('CẬN VỆ SÁT THỦ', 'assassin', 370, 145, 0.98),
        mk(mapIdx >= 3 ? 'TỬ LINH DẪN HỒN' : 'BĂNG SƯ CỰC HÀN', mapIdx >= 3 ? 'necro_summoner' : 'cryomancer', -370, 148, 1.0),
        mk('CẬN VỆ XẠ THỦ', 'ranger', 500, 132, 0.98),
      ];
    case 10:
    default:
      return [
        mk(bossMeta.bossName, bossMeta.bossArchetype, 340, 580, 1.28, true, bossMeta.bossPalette),
      ];
  }
}
