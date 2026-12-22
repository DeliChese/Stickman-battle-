import type { CharacterId } from '../types';

export type CircuitAxisId = 'vanguard' | 'bastion' | 'overclock' | 'adapt' | 'counter' | 'hunt';

export type CircuitNodeId =
  // Axis 1: Chiến Ý (Vanguard)
  | 'v_1'
  | 'v_2a'
  | 'v_2b'
  | 'v_3a'
  | 'v_3b'
  | 'v_4'
  // Axis 2: Bất Khuất (Bastion)
  | 'b_1'
  | 'b_2a'
  | 'b_2b'
  | 'b_3a'
  | 'b_3b'
  | 'b_4'
  // Axis 3: Huyền Thuật (Overclock)
  | 'o_1'
  | 'o_2a'
  | 'o_2b'
  | 'o_3a'
  | 'o_3b'
  | 'o_4'
  // Cross-Axis Hybrid Bridges
  | 'h_vb'
  | 'h_bo'
  | 'h_ov'
  | 'a_1' | 'a_2a' | 'a_2b'
  | 'c_1' | 'c_2a' | 'c_2b'
  | 'p_1' | 'p_2a' | 'p_2b';

export interface CircuitNodeCost {
  /** Thạch Anh Hư Không (saved in persistent field `circuitCores` for compatibility). */
  cores: number;
  /** Hồng Ngọc Chiến Trận (saved in persistent field `crimsonRubies`). */
  rubies: number;
  souls: number;
}

export interface CircuitNodeEffect {
  atkPct?: number;
  hpPct?: number;
  armor?: number;
  magicArmor?: number;
  critRate?: number;
  critDamage?: number;
  attackSpeedPct?: number;
  cdrPct?: number;
  energyGainPct?: number;
  moveSpeedFlat?: number;
  moveSpeedPct?: number;
  dodgeSpeedPct?: number;
  lifestealPct?: number;
  armorPenPct?: number;
  magicPenPct?: number;
  skillDmgPct?: number;
  guardBreakPct?: number;
  openingShieldPct?: number;
  killHealPct?: number;
  reflectPct?: number;
  skillHpCostPct?: number;
  deflectPostureBonusPct?: number;
  deflectEnergyBonus?: number;
}

export interface CircuitNodeDefinition {
  id: CircuitNodeId;
  axis: CircuitAxisId;
  tier: 1 | 2 | 3 | 4;
  branch?: 'a' | 'b';
  isBridge?: boolean;
  tactical?: boolean;
  name: string;
  pointCost: number;
  cost: CircuitNodeCost;
  requires?: CircuitNodeId;
  requiresAny?: readonly CircuitNodeId[];
  requiresAll?: readonly CircuitNodeId[];
  exclusiveWith?: CircuitNodeId;
  effectLines: string[];
  tradeoffLine?: string;
  effects: CircuitNodeEffect;
}

export interface CircuitAxisMeta {
  id: CircuitAxisId;
  label: string;
  shortLabel: string;
  accentHex: string;
  angleDeg: number;
  desc: string;
}

export interface HeroCircuitState {
  unlockedNodes: CircuitNodeId[];
  resetCount: number;
  slot?: number;
  presets?: CircuitNodeId[][];
}

export interface CircuitComputedMods {
  atkPct: number;
  hpPct: number;
  armor: number;
  magicArmor: number;
  critRate: number;
  critDamage: number;
  attackSpeedPct: number;
  cdrPct: number;
  energyGainPct: number;
  moveSpeedFlat: number;
  moveSpeedPct: number;
  dodgeSpeedPct: number;
  lifestealPct: number;
  armorPenPct: number;
  magicPenPct: number;
  skillDmgPct: number;
  guardBreakPct: number;
  openingShieldPct: number;
  killHealPct: number;
  reflectPct: number;
  skillHpCostPct: number;
  deflectPostureBonusPct: number;
  deflectEnergyBonus: number;
}

export interface SpecializationMaterialDropParams {
  source: 'campaign' | 'expansion' | 'expedition' | 'boss_rush' | 'survival';
  mapId?: string;
  stage?: number;
  wave?: number;
  act?: number;
  isBoss?: boolean;
  isHardcore?: boolean;
}

export interface SpecializationMaterialDrop {
  /** Thạch Anh Hư Không */
  cores: number;
  /** Hồng Ngọc Chiến Trận */
  rubies: number;
}

export const CIRCUIT_CORE_LIMIT = 10;
export const CIRCUIT_TACTIC_LIMIT = 5;
export const CIRCUIT_MAX_POINTS = CIRCUIT_CORE_LIMIT + CIRCUIT_TACTIC_LIMIT;
/** Starters are strictly 0 — players must earn materials from Map 5+ or Hardcore. */
export const STARTER_CIRCUIT_CORES = 0;
export const STARTER_CRIMSON_RUBIES = 0;

/** Escalating Souls sink for refining 1 Thạch Anh Hư Không (×1.2 anti-inflation; still requires Hồng Ngọc from Map 5+/Hardcore). */
export const CIRCUIT_FORGE_BASE_SOULS = 720;
export const CIRCUIT_FORGE_STEP_SOULS = 180;
export const CIRCUIT_FORGE_MAX_SOULS = 3600;

export const CIRCUIT_AXIS_META: Record<CircuitAxisId, CircuitAxisMeta> = {
  adapt: { id: 'adapt', label: 'THÍCH ỨNG', shortLabel: 'Thích Ứng', accentHex: '#38bdf8', angleDeg: 0, desc: 'Giảm tổn thất trong vùng thiên tai.' },
  counter: { id: 'counter', label: 'PHẢN KÍCH', shortLabel: 'Phản Kích', accentHex: '#facc15', angleDeg: 0, desc: 'Tận dụng né và đỡ hoàn hảo.' },
  hunt: { id: 'hunt', label: 'CHINH PHẠT', shortLabel: 'Chinh Phạt', accentHex: '#fb7185', angleDeg: 0, desc: 'Đối phó quái tinh anh và Boss.' },
  vanguard: {
    id: 'vanguard',
    label: 'NHÁNH CHIẾN Ý',
    shortLabel: 'Chiến Ý',
    accentHex: '#f97316',
    angleDeg: -90,
    desc: 'Công phá, chí mạng, xuyên giáp và phá giáp thế. Đánh đổi sinh lực hoặc độ cơ động ở bậc cao.',
  },
  bastion: {
    id: 'bastion',
    label: 'NHÁNH BẤT KHUẤT',
    shortLabel: 'Bất Khuất',
    accentHex: '#10b981',
    angleDeg: 30,
    desc: 'Chống chịu, khiên khởi trận, phản chấn vàng và hồi phục. Đánh đổi sát thương hoặc tốc đánh.',
  },
  overclock: {
    id: 'overclock',
    label: 'NHÁNH HUYỀN THUẬT',
    shortLabel: 'Huyền Thuật',
    accentHex: '#a855f7',
    angleDeg: 150,
    desc: 'Giảm hồi chiêu, tích năng lượng, cơ động và hút máu. Đánh đổi máu dùng chiêu hoặc giáp.',
  },
};

export const CIRCUIT_AXIS_ORDER: CircuitAxisId[] = ['vanguard', 'bastion', 'overclock', 'adapt', 'counter', 'hunt'];

/** Legacy Phase-1 node ID migration map so old v2 saves carry over cleanly. */
const LEGACY_NODE_ID_MAP: Record<string, CircuitNodeId> = {
  v_2: 'v_2a',
  b_2: 'b_2a',
  o_2: 'o_2b',
};

const COST_T1: CircuitNodeCost = Object.freeze({ cores: 3, rubies: 2, souls: 500 });
const COST_T2: CircuitNodeCost = Object.freeze({ cores: 4, rubies: 3, souls: 950 });
const COST_T3: CircuitNodeCost = Object.freeze({ cores: 6, rubies: 5, souls: 1750 });
const COST_T4: CircuitNodeCost = Object.freeze({ cores: 10, rubies: 9, souls: 3000 });

function tactic(id: CircuitNodeId, axis: CircuitAxisId, name: string, line: string,
  root?: CircuitNodeId): CircuitNodeDefinition {
  return {
    id, axis, name, tactical: true, effectLines: [line], effects: {},
    tier: root ? 2 : 1, pointCost: root ? 2 : 1, cost: root ? COST_T3 : COST_T2,
    requires: root,
  };
}

export const CIRCUIT_NODES: readonly CircuitNodeDefinition[] = Object.freeze([
  // ── Axis 1: Chiến Ý (Up: -90°) ──
  Object.freeze({
    id: 'v_1',
    axis: 'vanguard',
    tier: 1,
    name: 'Khởi Lực I',
    pointCost: 1,
    cost: COST_T1,
    effectLines: ['+5% ATK', '+6% Phá Giáp Thế'],
    effects: { atkPct: 0.05, guardBreakPct: 0.06 },
  }),
  Object.freeze({
    id: 'v_2a',
    axis: 'vanguard',
    tier: 2,
    branch: 'a',
    requires: 'v_1',
    name: 'Sắc Bén II',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+5% Tốc Đánh', '+6% Xuyên Giáp'],
    effects: { attackSpeedPct: 0.05, armorPenPct: 0.06 },
  }),
  Object.freeze({
    id: 'v_2b',
    axis: 'vanguard',
    tier: 2,
    branch: 'b',
    requires: 'v_1',
    name: 'Bùng Nổ II',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+6% ST Kỹ Năng', '+6% Xuyên GP'],
    effects: { skillDmgPct: 0.06, magicPenPct: 0.06 },
  }),
  Object.freeze({
    id: 'v_3a',
    axis: 'vanguard',
    tier: 3,
    branch: 'a',
    requires: 'v_2a',
    exclusiveWith: 'v_3b',
    name: 'Đoạn Mệnh',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+8% CRIT', '+18% ST CRIT'],
    tradeoffLine: 'Đánh đổi: -5% Max HP',
    effects: { critRate: 0.08, critDamage: 0.18, hpPct: -0.05 },
  }),
  Object.freeze({
    id: 'v_3b',
    axis: 'vanguard',
    tier: 3,
    branch: 'b',
    requires: 'v_2b',
    exclusiveWith: 'v_3a',
    name: 'Phá Thế Trọng Kích',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+20% Phá Giáp Thế', '+9% Xuyên Giáp & GP', '+7% ST Kỹ Năng'],
    tradeoffLine: 'Đánh đổi: -4% Tốc Chạy',
    effects: {
      guardBreakPct: 0.2,
      armorPenPct: 0.09,
      magicPenPct: 0.09,
      skillDmgPct: 0.07,
      moveSpeedPct: -0.04,
    },
  }),
  Object.freeze({
    id: 'v_4',
    axis: 'vanguard',
    tier: 4,
    requiresAny: Object.freeze(['v_3a', 'v_3b'] as const),
    name: 'Đỉnh Chiến Ý: Hủy Diệt',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+10% ATK', '+6% CRIT', '+10% ST Kỹ Năng'],
    tradeoffLine: 'Đánh đổi: -6 Giáp & -7% Max HP',
    effects: { atkPct: 0.1, critRate: 0.06, skillDmgPct: 0.1, armor: -6, hpPct: -0.07 },
  }),

  // ── Axis 2: Bất Khuất (Down-Right: 30°) ──
  Object.freeze({
    id: 'b_1',
    axis: 'bastion',
    tier: 1,
    name: 'Kiên Cố I',
    pointCost: 1,
    cost: COST_T1,
    effectLines: ['+7% Max HP', '+5 Giáp'],
    effects: { hpPct: 0.07, armor: 5 },
  }),
  Object.freeze({
    id: 'b_2a',
    axis: 'bastion',
    tier: 2,
    branch: 'a',
    requires: 'b_1',
    name: 'Linh Kính II',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+6 Giáp Phép', '+8% Khiên Khởi Trận'],
    effects: { magicArmor: 6, openingShieldPct: 0.08 },
  }),
  Object.freeze({
    id: 'b_2b',
    axis: 'bastion',
    tier: 2,
    branch: 'b',
    requires: 'b_1',
    name: 'Thế Thủ II',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+5 Giáp', '+12% Phá Giáp Phản Đòn', '+4% Phản ST'],
    effects: { armor: 5, deflectPostureBonusPct: 0.12, reflectPct: 0.04 },
  }),
  Object.freeze({
    id: 'b_3a',
    axis: 'bastion',
    tier: 3,
    branch: 'a',
    requires: 'b_2b',
    exclusiveWith: 'b_3b',
    name: 'Phản Chấn Vàng ✦',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+25% Phá Giáp Phản Đòn', '+6 NL khi Phản Đòn', '+8% Phản ST'],
    tradeoffLine: 'Đánh đổi: -4% ATK',
    effects: {
      deflectPostureBonusPct: 0.25,
      deflectEnergyBonus: 6,
      reflectPct: 0.08,
      atkPct: -0.04,
    },
  }),
  Object.freeze({
    id: 'b_3b',
    axis: 'bastion',
    tier: 3,
    branch: 'b',
    requires: 'b_2a',
    exclusiveWith: 'b_3a',
    name: 'Pháo Đài Bất Động',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+10% Max HP', '+5% Hồi Máu khi Hạ', '+10% Khiên Khởi Trận'],
    tradeoffLine: 'Đánh đổi: -6% Tốc Đánh',
    effects: {
      hpPct: 0.1,
      killHealPct: 0.05,
      openingShieldPct: 0.1,
      attackSpeedPct: -0.06,
    },
  }),
  Object.freeze({
    id: 'b_4',
    axis: 'bastion',
    tier: 4,
    requiresAny: Object.freeze(['b_3a', 'b_3b'] as const),
    name: 'Đỉnh Bất Khuất: Thiết Bích',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+12% Max HP', '+10 Giáp', '+10 Giáp Phép', '+8% Phản ST'],
    tradeoffLine: 'Đánh đổi: -6% Tốc Chạy & -5% Tốc Đánh',
    effects: {
      hpPct: 0.12,
      armor: 10,
      magicArmor: 10,
      reflectPct: 0.08,
      moveSpeedPct: -0.06,
      attackSpeedPct: -0.05,
    },
  }),

  // ── Axis 3: Huyền Thuật (Down-Left: 150°) ──
  Object.freeze({
    id: 'o_1',
    axis: 'overclock',
    tier: 1,
    name: 'Tụ Linh I',
    pointCost: 1,
    cost: COST_T1,
    effectLines: ['+4% Giảm Hồi Chiêu', '+7% Tích NL'],
    effects: { cdrPct: 0.04, energyGainPct: 0.07 },
  }),
  Object.freeze({
    id: 'o_2a',
    axis: 'overclock',
    tier: 2,
    branch: 'a',
    requires: 'o_1',
    name: 'Lưu Chuyển II',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+5% Giảm Hồi Chiêu', '+9% Tích NL'],
    effects: { cdrPct: 0.05, energyGainPct: 0.09 },
  }),
  Object.freeze({
    id: 'o_2b',
    axis: 'overclock',
    tier: 2,
    branch: 'b',
    requires: 'o_1',
    name: 'Tật Bộ II',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+16 Tốc Chạy', '+8% Tốc Né'],
    effects: { moveSpeedFlat: 16, dodgeSpeedPct: 0.08 },
  }),
  Object.freeze({
    id: 'o_3a',
    axis: 'overclock',
    tier: 3,
    branch: 'a',
    requires: 'o_2a',
    exclusiveWith: 'o_3b',
    name: 'Siêu Nhịp Huyền Công',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+8% Giảm Hồi Chiêu', '+12% Tích NL', '+6% ST Kỹ Năng'],
    tradeoffLine: 'Đánh đổi: +2.5% HP tiêu hao khi dùng E/Q',
    effects: {
      cdrPct: 0.08,
      energyGainPct: 0.12,
      skillDmgPct: 0.06,
      skillHpCostPct: 0.025,
    },
  }),
  Object.freeze({
    id: 'o_3b',
    axis: 'overclock',
    tier: 3,
    branch: 'b',
    requires: 'o_2b',
    exclusiveWith: 'o_3a',
    name: 'Ảnh Bộ Hút Huyết',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+22 Tốc Chạy', '+12% Tốc Né', '+4% Hút Máu'],
    tradeoffLine: 'Đánh đổi: -6 Giáp & -4 Giáp Phép',
    effects: {
      moveSpeedFlat: 22,
      dodgeSpeedPct: 0.12,
      lifestealPct: 0.04,
      armor: -6,
      magicArmor: -4,
    },
  }),
  Object.freeze({
    id: 'o_4',
    axis: 'overclock',
    tier: 4,
    requiresAny: Object.freeze(['o_3a', 'o_3b'] as const),
    name: 'Đỉnh Huyền Thuật: Đột Phá Nhịp',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+8% Giảm Hồi Chiêu', '+10% Tốc Đánh', '+14% Tích NL'],
    tradeoffLine: 'Đánh đổi: -8% Max HP & +1.5% HP khi dùng E/Q',
    effects: {
      cdrPct: 0.08,
      attackSpeedPct: 0.1,
      energyGainPct: 0.14,
      hpPct: -0.08,
      skillHpCostPct: 0.015,
    },
  }),

  // ── 3 Cross-Axis Hybrid Bridge Nodes (unlock diverse cross-builds) ──
  Object.freeze({
    id: 'h_vb',
    axis: 'vanguard',
    tier: 3,
    isBridge: true,
    requiresAll: Object.freeze(['v_1', 'b_1'] as const),
    name: 'Cầu Huyết Chiến',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+6% ATK', '+6% Max HP', '+4% Hút Máu'],
    tradeoffLine: 'Đánh đổi: -5% Tốc Né',
    effects: { atkPct: 0.06, hpPct: 0.06, lifestealPct: 0.04, dodgeSpeedPct: -0.05 },
  }),
  Object.freeze({
    id: 'h_bo',
    axis: 'bastion',
    tier: 3,
    isBridge: true,
    requiresAll: Object.freeze(['b_1', 'o_1'] as const),
    name: 'Cầu Hộ Pháp',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+10% Khiên Khởi Trận', '+6% Giảm Hồi Chiêu', '+6 Giáp Phép'],
    tradeoffLine: 'Đánh đổi: -4% CRIT',
    effects: { openingShieldPct: 0.1, cdrPct: 0.06, magicArmor: 6, critRate: -0.04 },
  }),
  Object.freeze({
    id: 'h_ov',
    axis: 'overclock',
    tier: 3,
    isBridge: true,
    requiresAll: Object.freeze(['o_1', 'v_1'] as const),
    name: 'Cầu Thích Khách',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+6% CRIT', '+7% Tốc Đánh', '+14 Tốc Chạy'],
    tradeoffLine: 'Đánh đổi: -6% Max HP',
    effects: { critRate: 0.06, attackSpeedPct: 0.07, moveSpeedFlat: 14, hpPct: -0.06 },
  }),
  tactic('a_1', 'adapt', 'Hộ Thể', 'Giảm 10% sát thương thiên tai và hiểm họa bản đồ 6–8.'),
  tactic('a_2a', 'adapt', 'Tĩnh Khí', 'Giảm 30% năng lượng hoặc mana mất do thiên tai.', 'a_1'),
  tactic('a_2b', 'adapt', 'Sinh Tồn', 'Dưới 40% máu, Hộ Thể giảm tổng cộng 25% sát thương.', 'a_1'),
  tactic('c_1', 'counter', 'Hồi Khí', 'Né hoàn hảo nhận thêm 3 năng lượng, một lần mỗi lượt né.'),
  tactic('c_2a', 'counter', 'Chuyển Thế', 'Né hoàn hảo giảm 0,3 giây hồi E, một lần mỗi lượt né.', 'c_1'),
  tactic('c_2b', 'counter', 'Chấn Kình', 'Đỡ hoàn hảo gây thêm 12% sát thương thế.', 'c_1'),
  tactic('p_1', 'hunt', 'Truy Kích', 'Hạ quái nhận 2 năng lượng.'),
  tactic('p_2a', 'hunt', 'Diệt Tinh', 'Tăng 12% sát thương thế lên quái tinh anh.', 'p_1'),
  tactic('p_2b', 'hunt', 'Phá Trận', 'Tăng 8% sát thương thế lên Boss.', 'p_1'),
]);

export const CIRCUIT_NODE_BY_ID: Record<CircuitNodeId, CircuitNodeDefinition> = CIRCUIT_NODES.reduce(
  (acc, node) => {
    acc[node.id] = node;
    return acc;
  },
  {} as Record<CircuitNodeId, CircuitNodeDefinition>
);

export function createEmptyHeroCircuitState(): HeroCircuitState {
  return { unlockedNodes: [], resetCount: 0 };
}

export function getCircuitSpentPoints(state?: HeroCircuitState | null): number {
  if (!state?.unlockedNodes?.length) return 0;
  let total = 0;
  for (const id of state.unlockedNodes) {
    total += CIRCUIT_NODE_BY_ID[id]?.pointCost ?? 0;
  }
  return total;
}

export function getCircuitForgeCost(forgesCount: number): number {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(forgesCount) ? forgesCount : 0));
  return Math.min(CIRCUIT_FORGE_MAX_SOULS, CIRCUIT_FORGE_BASE_SOULS + safeCount * CIRCUIT_FORGE_STEP_SOULS);
}

/**
 * Strict drop gating for Specialization materials (Thạch Anh Hư Không + Hồng Ngọc Chiến Trận).
 * Map 1–4 Normal NEVER drops materials — players must clear Map 5+, Maps 6–8, or Hardcore mode.
 */
export function computeSpecializationMaterialDrop(
  params: SpecializationMaterialDropParams
): SpecializationMaterialDrop {
  const isHardcore = Boolean(params.isHardcore);
  if (params.source === 'campaign') {
    const isMap5Plus = params.mapId === 'astral_void_spire';
    if (!isMap5Plus && !isHardcore) {
      return { cores: 0, rubies: 0 };
    }
    const isBossStage = Boolean(params.isBoss) || (params.stage ?? 1) >= 15;
    if (!isMap5Plus && isHardcore) {
      return isBossStage ? { cores: 3, rubies: 2 } : { cores: 1, rubies: 1 };
    }
    if (isMap5Plus && !isHardcore) {
      return isBossStage ? { cores: 3, rubies: 3 } : { cores: 1, rubies: 1 };
    }
    return isBossStage ? { cores: 5, rubies: 4 } : { cores: 2, rubies: 2 };
  }

  if (params.source === 'expansion') {
    const stage = params.stage ?? 1;
    const isMilestone = Boolean(params.isBoss) || stage % 5 === 0 || stage >= 20;
    if (isMilestone) {
      return isHardcore ? { cores: 6, rubies: 5 } : { cores: 4, rubies: 3 };
    }
    return isHardcore ? { cores: 3, rubies: 2 } : { cores: 2, rubies: 1 };
  }

  if (params.source === 'expedition') {
    const act = params.act ?? 1;
    if (act < 2) return { cores: 0, rubies: 0 };
    if (act === 2) {
      return params.isBoss ? { cores: 2, rubies: 2 } : { cores: 1, rubies: 1 };
    }
    return params.isBoss ? { cores: 4, rubies: 3 } : { cores: 2, rubies: 2 };
  }

  if (params.source === 'boss_rush') {
    return isHardcore ? { cores: 3, rubies: 2 } : { cores: 2, rubies: 1 };
  }

  if (params.source === 'survival') {
    const wave = params.wave ?? 1;
    if (wave < 6 || wave % 3 !== 0) return { cores: 0, rubies: 0 };
    return isHardcore ? { cores: 4, rubies: 2 } : { cores: 2, rubies: 1 };
  }

  return { cores: 0, rubies: 0 };
}

function areNodePrerequisitesMet(def: CircuitNodeDefinition, owned: Set<CircuitNodeId>): boolean {
  if (def.requires && !owned.has(def.requires)) return false;
  if (def.requiresAny && def.requiresAny.length > 0 && !def.requiresAny.some((req) => owned.has(req))) {
    return false;
  }
  if (def.requiresAll && def.requiresAll.length > 0 && !def.requiresAll.every((req) => owned.has(req))) {
    return false;
  }
  return true;
}

function cleanBoard(raw: unknown): HeroCircuitState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptyHeroCircuitState();
  }
  const obj = raw as { unlockedNodes?: unknown; resetCount?: unknown };
  const resetCount =
    typeof obj.resetCount === 'number' && Number.isFinite(obj.resetCount)
      ? Math.max(0, Math.floor(obj.resetCount))
      : 0;

  const candidateIds = Array.isArray(obj.unlockedNodes) ? obj.unlockedNodes : [];
  const mapped: CircuitNodeId[] = [];
  for (const rawId of candidateIds) {
    if (typeof rawId !== 'string') continue;
    const migrated = LEGACY_NODE_ID_MAP[rawId] ?? rawId;
    if (Object.prototype.hasOwnProperty.call(CIRCUIT_NODE_BY_ID, migrated)) {
      mapped.push(migrated as CircuitNodeId);
    }
  }

  const ordered = mapped.sort((a, b) => CIRCUIT_NODE_BY_ID[a].tier - CIRCUIT_NODE_BY_ID[b].tier);
  const accepted: CircuitNodeId[] = [];
  const seen = new Set<CircuitNodeId>();
  let core = 0, tactical = 0;

  for (const id of ordered) {
    if (seen.has(id)) continue;
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!areNodePrerequisitesMet(def, seen)) continue;
    if (def.exclusiveWith && seen.has(def.exclusiveWith)) continue;
    if (def.tactical ? tactical + def.pointCost > CIRCUIT_TACTIC_LIMIT : core + def.pointCost > CIRCUIT_CORE_LIMIT) continue;
    seen.add(id);
    accepted.push(id);
    if (def.tactical) tactical += def.pointCost;
    else core += def.pointCost;
  }

  return { unlockedNodes: accepted, resetCount };
}

export function sanitizeHeroCircuitState(raw: unknown): HeroCircuitState {
  const clean = cleanBoard(raw);
  const data = raw as Partial<HeroCircuitState> | null;
  if (!Array.isArray(data?.presets)) return clean;
  const slot = data.slot === 1 || data.slot === 2 ? data.slot : 0;
  const presets = [0, 1, 2].map(i => i === slot ? clean.unlockedNodes
    : cleanBoard({ unlockedNodes: data.presets?.[i] }).unlockedNodes);
  return { ...clean, slot, presets };
}

export function circuitLibraryFromSave(raw: unknown, heroes: Partial<Record<CharacterId, HeroCircuitState>>): CircuitNodeId[] {
  const owned = new Set(Array.isArray(raw) ? raw : []);
  for (const state of Object.values(heroes)) {
    for (const list of state.presets ?? [state.unlockedNodes]) for (const id of list) owned.add(id);
  }
  return CIRCUIT_NODES.filter(n => owned.has(n.id)).map(n => n.id);
}

export function circuitBudget(state: HeroCircuitState) {
  let core = 0, tactical = 0;
  for (const id of state.unlockedNodes) {
    const def = CIRCUIT_NODE_BY_ID[id];
    if (def.tactical) tactical += def.pointCost;
    else core += def.pointCost;
  }
  return { core, tactical };
}

export function sanitizeHeroCircuitsMap(
  raw: unknown
): Partial<Record<CharacterId, HeroCircuitState>> {
  const out: Partial<Record<CharacterId, HeroCircuitState>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [heroId, state] of Object.entries(raw as Record<string, unknown>)) {
    const clean = sanitizeHeroCircuitState(state);
    if (clean.unlockedNodes.length > 0 || clean.resetCount > 0 || clean.presets) {
      out[heroId as CharacterId] = clean;
    }
  }
  return out;
}

export function canUnlockCircuitNode(
  state: HeroCircuitState | null | undefined,
  nodeId: CircuitNodeId,
  cores: number,
  rubies: number,
  souls: number,
  library: readonly CircuitNodeId[] = []
): { allowed: boolean; reason?: string } {
  const def = CIRCUIT_NODE_BY_ID[nodeId];
  if (!def || def.id !== nodeId) return { allowed: false, reason: 'Nút chuyên môn không tồn tại.' };

  const safeState = state ?? createEmptyHeroCircuitState();
  const owned = new Set(safeState.unlockedNodes);
  if (owned.has(nodeId)) {
    return { allowed: false, reason: 'Nút chuyên môn này đã được kích hoạt.' };
  }
  if (def.requires && !owned.has(def.requires)) {
    return {
      allowed: false,
      reason: `Cần mở khóa ${CIRCUIT_NODE_BY_ID[def.requires].name} trước.`,
    };
  }
  if (def.requiresAll && def.requiresAll.length > 0 && !def.requiresAll.every((req) => owned.has(req))) {
    const missing = def.requiresAll
      .filter((req) => !owned.has(req))
      .map((req) => CIRCUIT_NODE_BY_ID[req].name)
      .join(' & ');
    return {
      allowed: false,
      reason: `Cần mở cả ${missing} trước.`,
    };
  }
  if (def.requiresAny && def.requiresAny.length > 0 && !def.requiresAny.some((req) => owned.has(req))) {
    const options = def.requiresAny.map((req) => CIRCUIT_NODE_BY_ID[req].name).join(' hoặc ');
    return {
      allowed: false,
      reason: `Cần mở ${options} trước.`,
    };
  }
  if (def.exclusiveWith && owned.has(def.exclusiveWith)) {
    return {
      allowed: false,
      reason: `Đã chọn nhánh đối lập (${CIRCUIT_NODE_BY_ID[def.exclusiveWith].name}).`,
    };
  }
  const { core, tactical } = circuitBudget(safeState);
  if (def.tactical ? tactical + def.pointCost > CIRCUIT_TACTIC_LIMIT : core + def.pointCost > CIRCUIT_CORE_LIMIT) {
    return { allowed: false, reason: def.tactical ? 'Vượt trần 5 điểm chiến thuật.' : 'Vượt trần 10 điểm nền tảng.' };
  }
  if (library.includes(nodeId)) return { allowed: true };
  if (cores < def.cost.cores) {
    return {
      allowed: false,
      reason: `Thiếu Thạch Anh Hư Không (cần ${def.cost.cores}, hiện có ${cores}).`,
    };
  }
  if (rubies < def.cost.rubies) {
    return {
      allowed: false,
      reason: `Thiếu Hồng Ngọc Chiến Trận (cần ${def.cost.rubies}, hiện có ${rubies}). Kiếm tại Map 5+ hoặc Hardcore.`,
    };
  }
  if (souls < def.cost.souls) {
    return { allowed: false, reason: `Thiếu Souls (cần ${def.cost.souls.toLocaleString('en-US')}).` };
  }
  return { allowed: true };
}

export function computeCircuitModifiers(state?: HeroCircuitState | null): CircuitComputedMods {
  const mods: CircuitComputedMods = {
    atkPct: 0,
    hpPct: 0,
    armor: 0,
    magicArmor: 0,
    critRate: 0,
    critDamage: 0,
    attackSpeedPct: 0,
    cdrPct: 0,
    energyGainPct: 0,
    moveSpeedFlat: 0,
    moveSpeedPct: 0,
    dodgeSpeedPct: 0,
    lifestealPct: 0,
    armorPenPct: 0,
    magicPenPct: 0,
    skillDmgPct: 0,
    guardBreakPct: 0,
    openingShieldPct: 0,
    killHealPct: 0,
    reflectPct: 0,
    skillHpCostPct: 0,
    deflectPostureBonusPct: 0,
    deflectEnergyBonus: 0,
  };
  if (!state?.unlockedNodes?.length) return mods;

  const clean = sanitizeHeroCircuitState(state);
  for (const id of clean.unlockedNodes) {
    const e = CIRCUIT_NODE_BY_ID[id]?.effects;
    if (!e) continue;
    if (e.atkPct) mods.atkPct += e.atkPct;
    if (e.hpPct) mods.hpPct += e.hpPct;
    if (e.armor) mods.armor += e.armor;
    if (e.magicArmor) mods.magicArmor += e.magicArmor;
    if (e.critRate) mods.critRate += e.critRate;
    if (e.critDamage) mods.critDamage += e.critDamage;
    if (e.attackSpeedPct) mods.attackSpeedPct += e.attackSpeedPct;
    if (e.cdrPct) mods.cdrPct += e.cdrPct;
    if (e.energyGainPct) mods.energyGainPct += e.energyGainPct;
    if (e.moveSpeedFlat) mods.moveSpeedFlat += e.moveSpeedFlat;
    if (e.moveSpeedPct) mods.moveSpeedPct += e.moveSpeedPct;
    if (e.dodgeSpeedPct) mods.dodgeSpeedPct += e.dodgeSpeedPct;
    if (e.lifestealPct) mods.lifestealPct += e.lifestealPct;
    if (e.armorPenPct) mods.armorPenPct += e.armorPenPct;
    if (e.magicPenPct) mods.magicPenPct += e.magicPenPct;
    if (e.skillDmgPct) mods.skillDmgPct += e.skillDmgPct;
    if (e.guardBreakPct) mods.guardBreakPct += e.guardBreakPct;
    if (e.openingShieldPct) mods.openingShieldPct += e.openingShieldPct;
    if (e.killHealPct) mods.killHealPct += e.killHealPct;
    if (e.reflectPct) mods.reflectPct += e.reflectPct;
    if (e.skillHpCostPct) mods.skillHpCostPct += e.skillHpCostPct;
    if (e.deflectPostureBonusPct) mods.deflectPostureBonusPct += e.deflectPostureBonusPct;
    if (e.deflectEnergyBonus) mods.deflectEnergyBonus += e.deflectEnergyBonus;
  }
  return mods;
}
