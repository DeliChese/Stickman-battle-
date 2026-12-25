import { EXPANSION_MAP_CONFIGS, isExpansionMapId } from '../../config/balanceRules';
import type { ArenaThemeId } from '../types';
import type { PvpMapId, PvpMapSelection } from './localPvpTypes';

export interface PvpMapOption {
  id: PvpMapSelection;
  name: string;
  label: string;
  accentHex: string;
  isRandom?: boolean;
  isExpansion?: boolean;
}

const CLASSIC_PVP_MAPS: readonly PvpMapOption[] = [
  { id: 'crimson_moon', name: 'ĐÊM TRĂNG ĐỎ', label: 'Map 1', accentHex: '#f97316' },
  { id: 'sakura_ruins', name: 'RỪNG ANH ĐÀO', label: 'Map 2', accentHex: '#f472b6' },
  { id: 'thunder_citadel', name: 'ĐỈNH LÔI ĐÀI CỔ', label: 'Map 3', accentHex: '#38bdf8' },
  { id: 'obsidian_foundry', name: 'HẦM LÒ HUYẾT THIẾT', label: 'Map 4', accentHex: '#ef4444' },
  { id: 'astral_void_spire', name: 'THÁP HƯ KHÔNG', label: 'Map 5', accentHex: '#a855f7' },
];

export const PVP_CONCRETE_MAPS: readonly PvpMapOption[] = [
  ...CLASSIC_PVP_MAPS,
  ...EXPANSION_MAP_CONFIGS.map((m) => ({
    id: m.id as PvpMapId,
    name: m.name,
    label: `Map ${m.mapNumber}`,
    accentHex: m.accentHex,
    isExpansion: true,
  })),
];

export const PVP_MAP_OPTIONS: readonly PvpMapOption[] = [
  {
    id: 'random',
    name: 'NGẪU NHIÊN',
    label: 'Random',
    accentHex: '#fde047',
    isRandom: true,
  },
  ...PVP_CONCRETE_MAPS,
];

export const PVP_CONCRETE_MAP_IDS: readonly PvpMapId[] = PVP_CONCRETE_MAPS.map(
  (m) => m.id as PvpMapId
);

export function resolvePvpMapId(
  selection: PvpMapSelection | string | undefined,
  rng: () => number = Math.random
): PvpMapId {
  if (selection === 'random') {
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * PVP_CONCRETE_MAP_IDS.length);
    return PVP_CONCRETE_MAP_IDS[idx] ?? 'crimson_moon';
  }
  if (selection && (isExpansionMapId(selection) || CLASSIC_PVP_MAPS.some((m) => m.id === selection))) {
    return selection as PvpMapId;
  }
  return 'crimson_moon';
}

export function getPvpFallbackClassicTheme(mapId: PvpMapId): ArenaThemeId {
  if (!isExpansionMapId(mapId)) return mapId;
  if (mapId === 'map6') return 'thunder_citadel';
  if (mapId === 'map7') return 'obsidian_foundry';
  if (mapId === 'map8' || mapId === 'map11' || mapId === 'map12') return 'astral_void_spire';
  if (mapId === 'map9') return 'crimson_moon';
  if (mapId === 'map10') return 'sakura_ruins';
  return 'crimson_moon';
}

export function getPvpMapOption(id: PvpMapSelection | string | undefined): PvpMapOption {
  return PVP_MAP_OPTIONS.find((m) => m.id === id) ?? CLASSIC_PVP_MAPS[0];
}

/**
 * Deterministic positive terrain/backdrop seed shared by Host, Guest, and Secondary engines
 * for a given PvP match and map ID. Range matches computeStageTerrainSeed ([100000, 999999]).
 */
export function computePvpMapSeed(matchId: string, mapId: PvpMapId): number {
  const input = `${matchId}:${mapId}`;
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 100000 + ((h >>> 0) % 899999);
}
