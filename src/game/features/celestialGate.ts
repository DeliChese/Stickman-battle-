import type { ArenaThemeId } from '../types';
import type { DifficultyMode, ExpansionMapId } from '../../types/mapExpansion';

export type CelestialStoneSourceMapId =
  | ArenaThemeId
  | 'map6'
  | 'map7'
  | 'map8';

export type CelestialStoneId =
  | 'stone_map1_crimson'
  | 'stone_map2_sakura'
  | 'stone_map3_thunder'
  | 'stone_map4_obsidian'
  | 'stone_map5_void'
  | 'stone_map6_glacier'
  | 'stone_map7_ash'
  | 'stone_map8_eclipse';

export interface CelestialStoneDefinition {
  id: CelestialStoneId;
  index: number; // 1..8
  mapId: CelestialStoneSourceMapId;
  requiredStage: 15 | 20;
  nameVi: string;
  nameEn: string;
  originVi: string;
  originEn: string;
  loreVi: string;
  loreEn: string;
  accentHex: string;
  glowHex: string;
}

export interface CelestialGateState {
  ownedStones: CelestialStoneId[];
  socketedStones: CelestialStoneId[];
  gateOpened: boolean;
  lastDroppedStoneId: CelestialStoneId | null;
}

export interface CelestialStoneDropEvent {
  stoneId: CelestialStoneId;
  stoneIndex: number;
  mapId: CelestialStoneSourceMapId;
  stage: number;
  nameVi: string;
  nameEn: string;
  originVi: string;
  originEn: string;
  loreVi: string;
  loreEn: string;
  accentHex: string;
  glowHex: string;
  ownedCount: number;
  totalCount: 8;
  droppedAt: number;
}

/** Exact 15% drop rate on Hardcore final stage of Maps 1-8. */
export const CELESTIAL_STONE_DROP_RATE = 0.15;
export const CELESTIAL_STONE_TOTAL = 8;

export const CELESTIAL_STONES: readonly CelestialStoneDefinition[] = Object.freeze([
  Object.freeze({
    id: 'stone_map1_crimson',
    index: 1,
    mapId: 'crimson_moon',
    requiredStage: 15,
    nameVi: 'Thiên Thạch Huyết Nguyệt',
    nameEn: 'Crimson Moon Eclipse Stone',
    originVi: 'Bản đồ 1 · Ải 15 Hardcore (Thành Huyết Nguyệt)',
    originEn: 'Map 1 · Stage 15 Hardcore (Crimson Moon)',
    loreVi: 'Hạt kết đầu tiên rơi xuống khi vầng trăng đỏ vỡ đôi trước lưỡi đao.',
    loreEn: 'First eclipse kernel crystallized when the crimson moon cracked in half.',
    accentHex: '#f43f5e',
    glowHex: '#fda4af',
  }),
  Object.freeze({
    id: 'stone_map2_sakura',
    index: 2,
    mapId: 'sakura_ruins',
    requiredStage: 15,
    nameVi: 'Thiên Thạch Anh Đào Tro',
    nameEn: 'Ashen Sakura Eclipse Stone',
    originVi: 'Bản đồ 2 · Ải 15 Hardcore (Phế Tích Anh Đào)',
    originEn: 'Map 2 · Stage 15 Hardcore (Sakura Ruins)',
    loreVi: 'Cánh hoa hóa thành tinh thể nhật thực sau màn huyết sương tàn tích.',
    loreEn: 'Fallen petals fused into an eclipse crystal beneath the blood mist.',
    accentHex: '#ec4899',
    glowHex: '#f9a8d4',
  }),
  Object.freeze({
    id: 'stone_map3_thunder',
    index: 3,
    mapId: 'thunder_citadel',
    requiredStage: 15,
    nameVi: 'Thiên Thạch Lôi Đình',
    nameEn: 'Thunder Citadel Eclipse Stone',
    originVi: 'Bản đồ 3 · Ải 15 Hardcore (Thành Lôi Đình)',
    originEn: 'Map 3 · Stage 15 Hardcore (Thunder Citadel)',
    loreVi: 'Sấm sét nhật thực nén lại thành lõi điện xanh không bao giờ tắt.',
    loreEn: 'Eclipse lightning compressed into an undying cobalt core.',
    accentHex: '#38bdf8',
    glowHex: '#bae6fd',
  }),
  Object.freeze({
    id: 'stone_map4_obsidian',
    index: 4,
    mapId: 'obsidian_foundry',
    requiredStage: 15,
    nameVi: 'Thiên Thạch Dung Nham Đen',
    nameEn: 'Obsidian Foundry Eclipse Stone',
    originVi: 'Bản đồ 4 · Ải 15 Hardcore (Lò Rèn Hắc Diện)',
    originEn: 'Map 4 · Stage 15 Hardcore (Obsidian Foundry)',
    loreVi: 'Đúc từ tro nhật thực ở đáy lò rèn, tỏa nhiệt đỏ rực xuyên bóng tối.',
    loreEn: 'Forged from eclipse ash deep in the foundry, burning through shadow.',
    accentHex: '#f97316',
    glowHex: '#fdba74',
  }),
  Object.freeze({
    id: 'stone_map5_void',
    index: 5,
    mapId: 'astral_void_spire',
    requiredStage: 15,
    nameVi: 'Thiên Thạch Hư Không Đỉnh',
    nameEn: 'Astral Spire Eclipse Stone',
    originVi: 'Bản đồ 5 · Ải 15 Hardcore (Tháp Hư Không)',
    originEn: 'Map 5 · Stage 15 Hardcore (Astral Void Spire)',
    loreVi: 'Ngưng tụ từ mảnh vỡ vương miện Nhật Thực Đế trên đỉnh tháp tím.',
    loreEn: 'Condensed from the Eclipse Sovereign crown atop the astral spire.',
    accentHex: '#a855f7',
    glowHex: '#e9d5ff',
  }),
  Object.freeze({
    id: 'stone_map6_glacier',
    index: 6,
    mapId: 'map6',
    requiredStage: 20,
    nameVi: 'Thiên Thạch Vĩnh Hàn',
    nameEn: 'Permafrost Eclipse Stone',
    originVi: 'Bản đồ 6 · Ải 20 Hardcore (Pháo Đài Băng Giá)',
    originEn: 'Map 6 · Stage 20 Hardcore (Frozen Citadel)',
    loreVi: 'Hạt kết nhật thực đóng băng nghìn năm dưới tầng băng vĩnh cửu.',
    loreEn: 'An eclipse seed frozen for millennia beneath glacial vaults.',
    accentHex: '#22d3ee',
    glowHex: '#cffafe',
  }),
  Object.freeze({
    id: 'stone_map7_ash',
    index: 7,
    mapId: 'map7',
    requiredStage: 20,
    nameVi: 'Thiên Thạch Hủy Diệt',
    nameEn: 'Cataclysm Eclipse Stone',
    originVi: 'Bản đồ 7 · Ải 20 Hardcore (Thung Lũng Hủy Diệt)',
    originEn: 'Map 7 · Stage 20 Hardcore (Valley of Ruin)',
    loreVi: 'Tinh thạch sinh ra từ khe nứt địa chấn nơi lửa và nhật thực giao thoa.',
    loreEn: 'Born where volcanic fissures collide with total eclipse fallout.',
    accentHex: '#fbbf24',
    glowHex: '#fef08a',
  }),
  Object.freeze({
    id: 'stone_map8_eclipse',
    index: 8,
    mapId: 'map8',
    requiredStage: 20,
    nameVi: 'Thiên Thạch Vô Sắc Daritod',
    nameEn: 'Daritod Pitch-Void Eclipse Stone',
    originVi: 'Bản đồ 8 · Ải 20 Hardcore (Điện Thờ Hư Vô · Daritod)',
    originEn: 'Map 8 · Stage 20 Hardcore (Void Sanctum · Daritod)',
    loreVi: 'Viên đá cuối cùng kết tinh từ lõi đen tuyệt đối của Daritod — chìa khóa mở Cổng Nhật Thực.',
    loreEn: 'Final stone crystallized from Daritod’s pitch-void core — key to the Eclipse Gate.',
    accentHex: '#f8fafc',
    glowHex: '#cbd5e1',
  }),
]);

export const CELESTIAL_STONE_BY_ID: Record<CelestialStoneId, CelestialStoneDefinition> =
  CELESTIAL_STONES.reduce((acc, s) => {
    acc[s.id] = s;
    return acc;
  }, {} as Record<CelestialStoneId, CelestialStoneDefinition>);

export const CELESTIAL_STONE_BY_MAP: Record<CelestialStoneSourceMapId, CelestialStoneDefinition> =
  CELESTIAL_STONES.reduce((acc, s) => {
    acc[s.mapId] = s;
    return acc;
  }, {} as Record<CelestialStoneSourceMapId, CelestialStoneDefinition>);

const VALID_STONE_IDS = new Set<string>(CELESTIAL_STONES.map((s) => s.id));

export function createDefaultCelestialGateState(): CelestialGateState {
  return {
    ownedStones: [],
    socketedStones: [],
    gateOpened: false,
    lastDroppedStoneId: null,
  };
}

export function sanitizeCelestialGateState(raw?: Partial<CelestialGateState> | null): CelestialGateState {
  if (!raw || typeof raw !== 'object') return createDefaultCelestialGateState();
  const ownedSet = new Set<CelestialStoneId>();
  if (Array.isArray(raw.ownedStones)) {
    for (const id of raw.ownedStones) {
      if (typeof id === 'string' && VALID_STONE_IDS.has(id)) {
        ownedSet.add(id as CelestialStoneId);
      }
    }
  }
  const socketedSet = new Set<CelestialStoneId>();
  if (Array.isArray(raw.socketedStones)) {
    for (const id of raw.socketedStones) {
      if (typeof id === 'string' && VALID_STONE_IDS.has(id) && ownedSet.has(id as CelestialStoneId)) {
        socketedSet.add(id as CelestialStoneId);
      }
    }
  }
  const ownedStones = CELESTIAL_STONES.map((s) => s.id).filter((id) => ownedSet.has(id));
  const socketedStones = CELESTIAL_STONES.map((s) => s.id).filter((id) => socketedSet.has(id));
  const gateOpened = Boolean(raw.gateOpened) && socketedStones.length >= CELESTIAL_STONE_TOTAL;
  const lastDroppedStoneId =
    typeof raw.lastDroppedStoneId === 'string' && ownedSet.has(raw.lastDroppedStoneId as CelestialStoneId)
      ? (raw.lastDroppedStoneId as CelestialStoneId)
      : null;
  return {
    ownedStones,
    socketedStones,
    gateOpened,
    lastDroppedStoneId,
  };
}

export function isCelestialStoneEligibleStage(
  mapId: ArenaThemeId | ExpansionMapId,
  stage: number,
  difficulty: DifficultyMode
): boolean {
  if (difficulty !== 'HARDCORE') return false;
  const stone = (CELESTIAL_STONE_BY_MAP as Record<string, CelestialStoneDefinition | undefined>)[mapId];
  if (!stone) return false;
  return stage === stone.requiredStage;
}

/**
 * Rolls the 15% Celestial Eclipse Stone drop on Hardcore final stages of Maps 1-8.
 * Never duplicates an already-owned stone.
 */
export function rollCelestialStoneDrop(
  mapId: ArenaThemeId | ExpansionMapId,
  stage: number,
  difficulty: DifficultyMode,
  currentState: CelestialGateState,
  rng: () => number = Math.random
): { nextState: CelestialGateState; drop: CelestialStoneDropEvent | null } {
  if (!isCelestialStoneEligibleStage(mapId, stage, difficulty)) {
    return { nextState: currentState, drop: null };
  }
  const stone = CELESTIAL_STONE_BY_MAP[mapId as CelestialStoneSourceMapId];
  if (!stone || currentState.ownedStones.includes(stone.id)) {
    return { nextState: currentState, drop: null };
  }
  if (rng() >= CELESTIAL_STONE_DROP_RATE) {
    return { nextState: currentState, drop: null };
  }

  const nextOwned = CELESTIAL_STONES.map((s) => s.id).filter(
    (id) => currentState.ownedStones.includes(id) || id === stone.id
  );
  const nextState: CelestialGateState = {
    ...currentState,
    ownedStones: nextOwned,
    lastDroppedStoneId: stone.id,
  };
  const drop: CelestialStoneDropEvent = {
    stoneId: stone.id,
    stoneIndex: stone.index,
    mapId: stone.mapId,
    stage,
    nameVi: stone.nameVi,
    nameEn: stone.nameEn,
    originVi: stone.originVi,
    originEn: stone.originEn,
    loreVi: stone.loreVi,
    loreEn: stone.loreEn,
    accentHex: stone.accentHex,
    glowHex: stone.glowHex,
    ownedCount: nextOwned.length,
    totalCount: 8,
    droppedAt: Date.now(),
  };
  return { nextState, drop };
}

export function socketCelestialStoneInState(
  state: CelestialGateState,
  stoneId: CelestialStoneId
): CelestialGateState {
  if (!state.ownedStones.includes(stoneId)) return state;
  if (state.socketedStones.includes(stoneId)) return state;
  const nextSocketed = CELESTIAL_STONES.map((s) => s.id).filter(
    (id) => state.socketedStones.includes(id) || id === stoneId
  );
  return {
    ...state,
    socketedStones: nextSocketed,
  };
}

export function socketAllOwnedCelestialStones(state: CelestialGateState): CelestialGateState {
  return {
    ...state,
    socketedStones: [...state.ownedStones],
  };
}

export function canOpenCelestialGate(state: CelestialGateState): boolean {
  return !state.gateOpened && state.socketedStones.length >= CELESTIAL_STONE_TOTAL;
}

export function openCelestialGateInState(state: CelestialGateState): CelestialGateState {
  if (state.socketedStones.length < CELESTIAL_STONE_TOTAL) return state;
  return {
    ...state,
    gateOpened: true,
  };
}
