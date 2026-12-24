import type { ArenaThemeId, CampaignProgressData, CharacterId } from '../types';

export type CircuitAxisId =
  | 'vanguard'
  | 'overclock'
  | 'bastion'
  | 'agility'
  | 'adapt'
  | 'counter'
  | 'hunt'
  | 'support_oath';

export type CircuitCoreAxisId = 'vanguard' | 'overclock' | 'bastion' | 'agility';

export type CircuitNodeId =
  // Axis 1 (North · Đỏ Thẫm): Chiến Ý (Công Phá)
  | 'v_1'
  | 'v_2a'
  | 'v_2b'
  | 'v_2c'
  | 'v_2d'
  | 'v_2e'
  | 'v_2f'
  | 'v_3a'
  | 'v_3b'
  | 'v_3c'
  | 'v_3d'
  | 'v_3e'
  | 'v_3f'
  | 'v_4a'
  | 'v_4b'
  | 'v_4c'
  | 'v_4d'
  // Axis 2 (East · Xanh Lam): Huyền Thuật (Kỹ Năng & Phép)
  | 'o_1'
  | 'o_2a'
  | 'o_2b'
  | 'o_2c'
  | 'o_2d'
  | 'o_2e'
  | 'o_2f'
  | 'o_3a'
  | 'o_3b'
  | 'o_3c'
  | 'o_3d'
  | 'o_3e'
  | 'o_3f'
  | 'o_4a'
  | 'o_4b'
  | 'o_4c'
  | 'o_4d'
  // Axis 3 (South · Ngọc Lục): Bất Khuất (Sinh Tồn & Phản Đòn)
  | 'b_1'
  | 'b_2a'
  | 'b_2b'
  | 'b_2c'
  | 'b_2d'
  | 'b_2e'
  | 'b_2f'
  | 'b_3a'
  | 'b_3b'
  | 'b_3c'
  | 'b_3d'
  | 'b_3e'
  | 'b_3f'
  | 'b_4a'
  | 'b_4b'
  | 'b_4c'
  | 'b_4d'
  // Axis 4 (West · Vàng Kim): Thân Pháp (Tốc Độ & Cơ Động)
  | 'g_1'
  | 'g_2a'
  | 'g_2b'
  | 'g_2c'
  | 'g_2d'
  | 'g_2e'
  | 'g_2f'
  | 'g_3a'
  | 'g_3b'
  | 'g_3c'
  | 'g_3d'
  | 'g_3e'
  | 'g_3f'
  | 'g_4a'
  | 'g_4b'
  | 'g_4c'
  | 'g_4d'
  // PvE Tactical Axes (Thích Ứng · Phản Kích · Chinh Phạt)
  | 'a_1'
  | 'a_2a'
  | 'a_2b'
  | 'c_1'
  | 'c_2a'
  | 'c_2b'
  | 'p_1'
  | 'p_2a'
  | 'p_2b'
  // Support Specialization Axis (Hộ Mệnh · Trợ Thủ)
  | 's_1'
  | 's_2a'
  | 's_2b';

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
  burstMitigationPct?: number;
  critResistPct?: number;
  stunResistPct?: number;
  trueDamageChance?: number;
  hpRegenPctPerSec?: number;
  energyRegenPerSec?: number;
  // Support / Team Specialization modifiers
  allyHealPowerPct?: number;
  allyShieldPowerPct?: number;
  auraRadiusPct?: number;
  energySharePct?: number;
  guardianMitigationPct?: number;
}

export interface CircuitNodeDefinition {
  id: CircuitNodeId;
  axis: CircuitAxisId;
  tier: 1 | 2 | 3 | 4;
  branch?: 'a' | 'b' | 'c' | 'd' | 'e' | 'f';
  subBranchLabel?: string;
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

export type CircuitAdvisorStyleId = 'max_dps' | 'balanced' | 'skill_tempo';

export interface CircuitAdvisorLine {
  styleId: CircuitAdvisorStyleId;
  title: string;
  subtitle: string;
  nodes: CircuitNodeId[];
  reasons: string[];
  tradeoffSummary: string;
}

export interface HeroCircuitAdvisorState {
  contextHash: string;
  heroLevelAtAnalysis: number;
  generatedAt: number;
  lines: CircuitAdvisorLine[];
  savedStyleId: CircuitAdvisorStyleId | null;
  savedNodes: CircuitNodeId[];
}

export interface HeroCircuitState {
  unlockedNodes: CircuitNodeId[];
  /** Per-hero permanently purchased nodes (each hero has independent progression). */
  ownedNodes?: CircuitNodeId[];
  resetCount: number;
  slot?: number;
  presets?: CircuitNodeId[][];
  advisor?: HeroCircuitAdvisorState;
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
  burstMitigationPct: number;
  critResistPct: number;
  stunResistPct: number;
  trueDamageChance: number;
  hpRegenPctPerSec: number;
  energyRegenPerSec: number;
  allyHealPowerPct: number;
  allyShieldPowerPct: number;
  auraRadiusPct: number;
  energySharePct: number;
  guardianMitigationPct: number;
}

export interface SpecializationMaterialDropParams {
  source: 'campaign' | 'expansion' | 'expedition' | 'boss_rush' | 'survival';
  mapId?: string;
  stage?: number;
  wave?: number;
  act?: number;
  isBoss?: boolean;
  isHardcore?: boolean;
  /** True when the account has unlocked Map 5 Normal OR cleared/reached Hardcore Map 3+. */
  materialsUnlocked?: boolean;
}

export interface SpecializationMaterialDrop {
  /** Thạch Anh Hư Không */
  cores: number;
  /** Hồng Ngọc Chiến Trận */
  rubies: number;
}

import { publicUrl } from '../../utils/publicUrl';

export const SPECIALIZATION_MATERIAL_ASSETS = Object.freeze({
  cores: publicUrl('assets/materials/void_quartz.jpg'),
  rubies: publicUrl('assets/materials/crimson_ruby.jpg'),
});

export const CIRCUIT_CORE_LIMIT = 24;
export const CIRCUIT_TACTIC_LIMIT = 5;
export const CIRCUIT_MAX_POINTS = CIRCUIT_CORE_LIMIT + CIRCUIT_TACTIC_LIMIT;
/** Starters are strictly 0 — players must unlock Map 5 Normal or Hardcore Map 3+. */
export const STARTER_CIRCUIT_CORES = 0;
export const STARTER_CRIMSON_RUBIES = 0;

/** Escalating Xu Vàng sink for refining 1 Thạch Anh Hư Không (requires Map 5 Normal or Hardcore Map 3+ unlock). */
export const CIRCUIT_FORGE_BASE_SOULS = 720;
export const CIRCUIT_FORGE_STEP_SOULS = 180;
export const CIRCUIT_FORGE_MAX_SOULS = 3600;

const HARDCORE_GATE_MAPS: ReadonlySet<ArenaThemeId> = new Set<ArenaThemeId>([
  'thunder_citadel',
  'obsidian_foundry',
  'astral_void_spire',
]);

/**
 * Checks whether the player account has satisfied the global Specialization Material unlock gate:
 * - Unlocked Map 5 Normal (`astral_void_spire`), OR
 * - Cleared at least one stage in Hardcore Map 3+ (`thunder_citadel`, `obsidian_foundry`, `astral_void_spire`),
 *   OR cleared Stage 15 of Hardcore Map 2 (`sakura_ruins:15`) opening Hardcore Map 3.
 */
export function isSpecializationMaterialUnlocked(
  progress?: CampaignProgressData | null
): boolean {
  if (!progress) return false;
  if (Array.isArray(progress.unlockedMaps) && progress.unlockedMaps.includes('astral_void_spire')) {
    return true;
  }
  const hcEntries = progress.hardcoreBestStyleByStage;
  if (!hcEntries || typeof hcEntries !== 'object') return false;
  for (const key of Object.keys(hcEntries)) {
    if (key === 'sakura_ruins:15') return true;
    const sep = key.indexOf(':');
    if (sep <= 0) continue;
    const mapId = key.slice(0, sep) as ArenaThemeId;
    if (HARDCORE_GATE_MAPS.has(mapId)) return true;
  }
  return false;
}

export const CIRCUIT_AXIS_META: Record<CircuitAxisId, CircuitAxisMeta> = {
  vanguard: {
    id: 'vanguard',
    label: 'NHÁNH CHIẾN Ý',
    shortLabel: 'Chiến Ý',
    accentHex: '#f43f5e',
    angleDeg: -90,
    desc: 'Công phá trực diện: Sức mạnh ATK, Chí mạng, Xuyên giáp và Phá giáp thế.',
  },
  overclock: {
    id: 'overclock',
    label: 'NHÁNH HUYỀN THUẬT',
    shortLabel: 'Huyền Thuật',
    accentHex: '#38bdf8',
    angleDeg: 0,
    desc: 'Kỹ năng & phép thuật: Giảm hồi chiêu, Tích năng lượng, Xuyên giáp phép và Huyết chú.',
  },
  bastion: {
    id: 'bastion',
    label: 'NHÁNH BẤT KHUẤT',
    shortLabel: 'Bất Khuất',
    accentHex: '#10b981',
    angleDeg: 90,
    desc: 'Sinh tồn & phản đòn: Sinh lực, Kháng giáp, Khiên khởi trận, Hồi phục và Phản chấn.',
  },
  agility: {
    id: 'agility',
    label: 'NHÁNH THÂN PHÁP',
    shortLabel: 'Thân Pháp',
    accentHex: '#f59e0b',
    angleDeg: 180,
    desc: 'Tốc độ & cơ động: Tốc đánh, Tốc chạy, Tốc né, Hút huyết và Truy kích chí mạng.',
  },
  adapt: {
    id: 'adapt',
    label: 'THÍCH ỨNG',
    shortLabel: 'Thích Ứng',
    accentHex: '#38bdf8',
    angleDeg: 0,
    desc: 'Giảm tổn thất trong vùng thiên tai và hiểm họa bản đồ.',
  },
  counter: {
    id: 'counter',
    label: 'PHẢN KÍCH',
    shortLabel: 'Phản Kích',
    accentHex: '#facc15',
    angleDeg: 0,
    desc: 'Tận dụng né hoàn hảo và đỡ hoàn hảo trong PvE.',
  },
  hunt: {
    id: 'hunt',
    label: 'CHINH PHẠT',
    shortLabel: 'Chinh Phạt',
    accentHex: '#fb7185',
    angleDeg: 0,
    desc: 'Áp đảo quái tinh anh và phá thế Boss trong PvE.',
  },
  support_oath: {
    id: 'support_oath',
    label: 'TRỢ THỦ · HỘ MỆNH',
    shortLabel: 'Trợ Thủ',
    accentHex: '#2dd4bf',
    angleDeg: 90,
    desc: 'Chuyên biệt cho vai trò Trợ Thủ: cường hóa hồi máu, lá chắn đồng đội, bán kính hào quang, truyền năng lượng Q và giảm sát thương chuyển tiếp.',
  },
};

export const CIRCUIT_CORE_AXES: readonly CircuitCoreAxisId[] = Object.freeze([
  'vanguard',
  'overclock',
  'bastion',
  'agility',
]);

export const CIRCUIT_AXIS_ORDER: CircuitAxisId[] = [
  'vanguard',
  'overclock',
  'bastion',
  'agility',
  'adapt',
  'counter',
  'hunt',
];

/** Legacy node ID migration map so existing v2 saves carry over cleanly. */
const LEGACY_NODE_ID_MAP: Record<string, CircuitNodeId> = {
  v_2: 'v_2a',
  b_2: 'b_2a',
  o_2: 'o_2b',
  h_vb: 'g_2c',
  h_bo: 'b_2a',
  h_ov: 'g_2d',
};

function resolveLegacyApexCandidates(rawId: string): CircuitNodeId[] | null {
  if (rawId === 'v_4') return ['v_4a', 'v_4b', 'v_4c', 'v_4d'];
  if (rawId === 'o_4') return ['o_4a', 'o_4b', 'o_4c', 'o_4d'];
  if (rawId === 'b_4') return ['b_4a', 'b_4b', 'b_4c', 'b_4d'];
  if (rawId === 'g_4') return ['g_4a', 'g_4b', 'g_4c', 'g_4d'];
  return null;
}

function resolveLegacyNodeId(
  rawId: string,
  contextIds: ReadonlySet<string>
): CircuitNodeId | null {
  if (rawId === 'v_4') {
    if (contextIds.has('v_3a') || contextIds.has('v_3c')) return 'v_4a';
    if (contextIds.has('v_3b')) return 'v_4b';
    if (contextIds.has('v_3d')) return 'v_4c';
    if (contextIds.has('v_3e') || contextIds.has('v_3f')) return 'v_4d';
    return 'v_4a';
  }
  if (rawId === 'o_4') {
    if (contextIds.has('o_3a') || contextIds.has('o_3b')) return 'o_4a';
    if (contextIds.has('o_3c')) return 'o_4b';
    if (contextIds.has('o_3d')) return 'o_4c';
    if (contextIds.has('o_3e') || contextIds.has('o_3f')) return 'o_4d';
    return 'o_4a';
  }
  if (rawId === 'b_4') {
    if (contextIds.has('b_3b') || contextIds.has('b_3c')) return 'b_4a';
    if (contextIds.has('b_3a')) return 'b_4b';
    if (contextIds.has('b_3d')) return 'b_4c';
    if (contextIds.has('b_3e') || contextIds.has('b_3f')) return 'b_4d';
    return 'b_4a';
  }
  if (rawId === 'g_4') {
    if (contextIds.has('g_3a') || contextIds.has('g_3d')) return 'g_4a';
    if (contextIds.has('g_3b')) return 'g_4b';
    if (contextIds.has('g_3c')) return 'g_4c';
    if (contextIds.has('g_3e') || contextIds.has('g_3f')) return 'g_4d';
    return 'g_4a';
  }
  const migrated = LEGACY_NODE_ID_MAP[rawId] ?? rawId;
  return Object.prototype.hasOwnProperty.call(CIRCUIT_NODE_BY_ID, migrated)
    ? (migrated as CircuitNodeId)
    : null;
}

const COST_T1: CircuitNodeCost = Object.freeze({ cores: 3, rubies: 2, souls: 500 });
const COST_T2: CircuitNodeCost = Object.freeze({ cores: 4, rubies: 3, souls: 950 });
const COST_T3: CircuitNodeCost = Object.freeze({ cores: 6, rubies: 5, souls: 1750 });
const COST_T4: CircuitNodeCost = Object.freeze({ cores: 10, rubies: 9, souls: 3000 });

function tactic(
  id: CircuitNodeId,
  axis: CircuitAxisId,
  name: string,
  line: string,
  root?: CircuitNodeId
): CircuitNodeDefinition {
  return {
    id,
    axis,
    name,
    tactical: true,
    effectLines: [line],
    effects: {},
    tier: root ? 2 : 1,
    pointCost: root ? 2 : 1,
    cost: root ? COST_T3 : COST_T2,
    requires: root,
  };
}

export const CIRCUIT_NODES: readonly CircuitNodeDefinition[] = Object.freeze([
  // ═══════════════════════════════════════════════════════════════════════════
  // AXIS 1 (NORTH · -90°): CHIẾN Ý — Công Phá
  // ═══════════════════════════════════════════════════════════════════════════
  Object.freeze({
    id: 'v_1',
    axis: 'vanguard',
    tier: 1,
    name: 'Chiến Ý Khởi Lực',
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
    subBranchLabel: 'Sức Mạnh',
    requires: 'v_1',
    name: 'Uy Lực Trọng Đao',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+6% ATK', '+4% ST Kỹ Năng'],
    effects: { atkPct: 0.06, skillDmgPct: 0.04 },
  }),
  Object.freeze({
    id: 'v_2b',
    axis: 'vanguard',
    tier: 2,
    branch: 'b',
    subBranchLabel: 'Phá Giáp',
    requires: 'v_1',
    name: 'Xuyên Thấu Giáp',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+8% Xuyên Giáp', '+8% Phá Giáp Thế'],
    effects: { armorPenPct: 0.08, guardBreakPct: 0.08 },
  }),
  Object.freeze({
    id: 'v_2c',
    axis: 'vanguard',
    tier: 2,
    branch: 'c',
    subBranchLabel: 'Chí Mạng',
    requires: 'v_1',
    name: 'Tử Huyệt Trảm',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+5% CRIT', '+12% ST CRIT'],
    effects: { critRate: 0.05, critDamage: 0.12 },
  }),
  Object.freeze({
    id: 'v_2d',
    axis: 'vanguard',
    tier: 2,
    branch: 'd',
    subBranchLabel: 'Chiến Kỹ',
    requires: 'v_1',
    name: 'Chiến Kỹ Bùng Nổ',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+8% ST Kỹ Năng', '+6% Xuyên GP'],
    effects: { skillDmgPct: 0.08, magicPenPct: 0.06 },
  }),
  Object.freeze({
    id: 'v_3a',
    axis: 'vanguard',
    tier: 3,
    branch: 'a',
    subBranchLabel: 'Sức Mạnh',
    requires: 'v_2a',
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
    subBranchLabel: 'Phá Giáp',
    requires: 'v_2b',
    name: 'Phá Thế Trọng Kích',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+20% Phá Giáp Thế', '+10% Xuyên Giáp', '+6% ATK'],
    tradeoffLine: 'Đánh đổi: -4% Tốc Chạy',
    effects: {
      guardBreakPct: 0.2,
      armorPenPct: 0.1,
      atkPct: 0.06,
      moveSpeedPct: -0.04,
    },
  }),
  Object.freeze({
    id: 'v_3c',
    axis: 'vanguard',
    tier: 3,
    branch: 'c',
    subBranchLabel: 'Chí Mạng',
    requires: 'v_2c',
    name: 'Nhất Kích Tất Sát',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+24% ST CRIT', '+7% ATK'],
    tradeoffLine: 'Đánh đổi: -5 Giáp',
    effects: { critDamage: 0.24, atkPct: 0.07, armor: -5 },
  }),
  Object.freeze({
    id: 'v_3d',
    axis: 'vanguard',
    tier: 3,
    branch: 'd',
    subBranchLabel: 'Chiến Kỹ',
    requires: 'v_2d',
    name: 'Sát Chiêu Khai Phá',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+12% ST Kỹ Năng', '+8% Xuyên Giáp & GP'],
    tradeoffLine: 'Đánh đổi: -5% Tốc Đánh',
    effects: {
      skillDmgPct: 0.12,
      armorPenPct: 0.08,
      magicPenPct: 0.08,
      attackSpeedPct: -0.05,
    },
  }),
  Object.freeze({
    id: 'v_2e',
    axis: 'vanguard',
    tier: 2,
    branch: 'e',
    subBranchLabel: 'Tốc Đánh',
    requires: 'v_1',
    name: 'Cuồng Nhịp Trảm',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+8% Tốc Đánh', '+4% ATK'],
    effects: { attackSpeedPct: 0.08, atkPct: 0.04 },
  }),
  Object.freeze({
    id: 'v_3e',
    axis: 'vanguard',
    tier: 3,
    branch: 'e',
    subBranchLabel: 'Tốc Đánh',
    requires: 'v_2e',
    name: 'Bão Kiếm Liên Hoàn',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+14% Tốc Đánh', '+6% ATK', '+6% Phá Giáp Thế'],
    tradeoffLine: 'Đánh đổi: -5 Giáp',
    effects: { attackSpeedPct: 0.14, atkPct: 0.06, guardBreakPct: 0.06, armor: -5 },
  }),
  Object.freeze({
    id: 'v_2f',
    axis: 'vanguard',
    tier: 2,
    branch: 'f',
    subBranchLabel: 'ST Chuẩn',
    requires: 'v_1',
    name: 'Phá Mệnh Chân Kích',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+8% Tỉ Lệ ST Chuẩn', '+5% Xuyên Giáp'],
    effects: { trueDamageChance: 0.08, armorPenPct: 0.05 },
  }),
  Object.freeze({
    id: 'v_3f',
    axis: 'vanguard',
    tier: 3,
    branch: 'f',
    subBranchLabel: 'ST Chuẩn',
    requires: 'v_2f',
    name: 'Tuyệt Diệt Chân Thương',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+14% Tỉ Lệ ST Chuẩn', '+8% ATK'],
    tradeoffLine: 'Đánh đổi: -6% Max HP',
    effects: { trueDamageChance: 0.14, atkPct: 0.08, hpPct: -0.06 },
  }),
  Object.freeze({
    id: 'v_4a',
    axis: 'vanguard',
    tier: 4,
    branch: 'a',
    requiresAny: Object.freeze(['v_3a', 'v_3c'] as const),
    name: 'Đỉnh Chiến Ý: Tuyệt Mệnh Bạo Kích',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+10% ATK', '+8% CRIT', '+22% ST CRIT'],
    tradeoffLine: 'Đánh đổi: -7% Max HP & -5 Giáp',
    effects: { atkPct: 0.10, critRate: 0.08, critDamage: 0.22, hpPct: -0.07, armor: -5 },
  }),
  Object.freeze({
    id: 'v_4b',
    axis: 'vanguard',
    tier: 4,
    branch: 'b',
    requires: 'v_3b',
    name: 'Đỉnh Chiến Ý: Toái Giáp Thiên Uy',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+16% Xuyên Giáp', '+24% Phá Giáp Thế', '+8% ATK'],
    tradeoffLine: 'Đánh đổi: -6% Tốc Chạy',
    effects: { armorPenPct: 0.16, guardBreakPct: 0.24, atkPct: 0.08, moveSpeedPct: -0.06 },
  }),
  Object.freeze({
    id: 'v_4c',
    axis: 'vanguard',
    tier: 4,
    branch: 'd',
    requires: 'v_3d',
    name: 'Đỉnh Chiến Ý: Khai Thiên Sát Chiêu',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+16% ST Kỹ Năng', '+10% Xuyên Giáp & GP', '+6% ATK'],
    tradeoffLine: 'Đánh đổi: -6% Tốc Đánh & -5% Max HP',
    effects: { skillDmgPct: 0.16, armorPenPct: 0.10, magicPenPct: 0.10, atkPct: 0.06, attackSpeedPct: -0.06, hpPct: -0.05 },
  }),
  Object.freeze({
    id: 'v_4d',
    axis: 'vanguard',
    tier: 4,
    branch: 'e',
    requiresAny: Object.freeze(['v_3e', 'v_3f'] as const),
    name: 'Đỉnh Chiến Ý: Chân Đạo Cuồng Trảm',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+12% Tốc Đánh', '+14% Tỉ Lệ ST Chuẩn', '+7% ATK'],
    tradeoffLine: 'Đánh đổi: -7 Giáp & -5% Max HP',
    effects: { attackSpeedPct: 0.12, trueDamageChance: 0.14, atkPct: 0.07, armor: -7, hpPct: -0.05 },
  }),

  // ═══════════════════════════════════════════════════════════════════════════
  // AXIS 2 (EAST · 0°): HUYỀN THUẬT — Kỹ Năng & Phép
  // ═══════════════════════════════════════════════════════════════════════════
  Object.freeze({
    id: 'o_1',
    axis: 'overclock',
    tier: 1,
    name: 'Tụ Linh Khởi Mạch',
    pointCost: 1,
    cost: COST_T1,
    effectLines: ['+4% Giảm Hồi Chiêu', '+8% Tích NL'],
    effects: { cdrPct: 0.04, energyGainPct: 0.08 },
  }),
  Object.freeze({
    id: 'o_2a',
    axis: 'overclock',
    tier: 2,
    branch: 'a',
    subBranchLabel: 'Hồi Chiêu',
    requires: 'o_1',
    name: 'Lưu Chuyển Ấn',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+6% Giảm Hồi Chiêu', '+8% Tích NL'],
    effects: { cdrPct: 0.06, energyGainPct: 0.08 },
  }),
  Object.freeze({
    id: 'o_2b',
    axis: 'overclock',
    tier: 2,
    branch: 'b',
    subBranchLabel: 'Năng Lượng',
    requires: 'o_1',
    name: 'Linh Tuyền Tràn Đầy',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+14% Tích NL', '+5% ST Kỹ Năng'],
    effects: { energyGainPct: 0.14, skillDmgPct: 0.05 },
  }),
  Object.freeze({
    id: 'o_2c',
    axis: 'overclock',
    tier: 2,
    branch: 'c',
    subBranchLabel: 'Xuyên Phép',
    requires: 'o_1',
    name: 'Phá Ma Ấn',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+9% Xuyên GP', '+6% ST Kỹ Năng'],
    effects: { magicPenPct: 0.09, skillDmgPct: 0.06 },
  }),
  Object.freeze({
    id: 'o_2d',
    axis: 'overclock',
    tier: 2,
    branch: 'd',
    subBranchLabel: 'Huyết Chú',
    requires: 'o_1',
    name: 'Huyết Ấn Pháp Trận',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+9% ST Kỹ Năng', '+4% Hút Máu'],
    tradeoffLine: 'Đánh đổi: +1.5% HP khi dùng E/Q',
    effects: { skillDmgPct: 0.09, lifestealPct: 0.04, skillHpCostPct: 0.015 },
  }),
  Object.freeze({
    id: 'o_3a',
    axis: 'overclock',
    tier: 3,
    branch: 'a',
    subBranchLabel: 'Hồi Chiêu',
    requires: 'o_2a',
    name: 'Siêu Nhịp Huyền Công',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+9% Giảm Hồi Chiêu', '+12% Tích NL', '+6% ST Kỹ Năng'],
    tradeoffLine: 'Đánh đổi: +2.5% HP khi dùng E/Q',
    effects: {
      cdrPct: 0.09,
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
    subBranchLabel: 'Năng Lượng',
    requires: 'o_2b',
    name: 'Cuồng Triều Năng Lượng',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+20% Tích NL', '+6 NL khi Phản Đòn', '+5% Giảm Hồi Chiêu'],
    tradeoffLine: 'Đánh đổi: -5% Max HP',
    effects: {
      energyGainPct: 0.2,
      deflectEnergyBonus: 6,
      cdrPct: 0.05,
      hpPct: -0.05,
    },
  }),
  Object.freeze({
    id: 'o_3c',
    axis: 'overclock',
    tier: 3,
    branch: 'c',
    subBranchLabel: 'Xuyên Phép',
    requires: 'o_2c',
    name: 'Thiên Lôi Xuyên Phá',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+14% Xuyên GP', '+11% ST Kỹ Năng'],
    tradeoffLine: 'Đánh đổi: -5 Giáp Phép',
    effects: { magicPenPct: 0.14, skillDmgPct: 0.11, magicArmor: -5 },
  }),
  Object.freeze({
    id: 'o_3d',
    axis: 'overclock',
    tier: 3,
    branch: 'd',
    subBranchLabel: 'Huyết Chú',
    requires: 'o_2d',
    name: 'Cấm Thuật Huyết Mạch',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+14% ST Kỹ Năng', '+6% Giảm Hồi Chiêu', '+5% Hút Máu'],
    tradeoffLine: 'Đánh đổi: +3% HP khi dùng E/Q',
    effects: {
      skillDmgPct: 0.14,
      cdrPct: 0.06,
      lifestealPct: 0.05,
      skillHpCostPct: 0.03,
    },
  }),
  Object.freeze({
    id: 'o_2e',
    axis: 'overclock',
    tier: 2,
    branch: 'e',
    subBranchLabel: 'Hồi Linh',
    requires: 'o_1',
    name: 'Tụ Nguyên Tự Hồi',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+1.8/s Hồi NL/Mana', '+4% Giảm Hồi Chiêu'],
    effects: { energyRegenPerSec: 1.8, cdrPct: 0.04 },
  }),
  Object.freeze({
    id: 'o_3e',
    axis: 'overclock',
    tier: 3,
    branch: 'e',
    subBranchLabel: 'Hồi Linh',
    requires: 'o_2e',
    name: 'Hải Triều Linh Mạch',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+3.2/s Hồi NL/Mana', '+8% ST Kỹ Năng', '+8% Tích NL'],
    tradeoffLine: 'Đánh đổi: -5 Giáp',
    effects: { energyRegenPerSec: 3.2, skillDmgPct: 0.08, energyGainPct: 0.08, armor: -5 },
  }),
  Object.freeze({
    id: 'o_2f',
    axis: 'overclock',
    tier: 2,
    branch: 'f',
    subBranchLabel: 'Pháp Thuẫn',
    requires: 'o_1',
    name: 'Linh Thuẫn Hộ Pháp',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+8% Giáp Ảo Khởi Trận', '+8% Chống Sốc ST', '+6 Giáp Phép'],
    effects: { openingShieldPct: 0.08, burstMitigationPct: 0.08, magicArmor: 6 },
  }),
  Object.freeze({
    id: 'o_3f',
    axis: 'overclock',
    tier: 3,
    branch: 'f',
    subBranchLabel: 'Pháp Thuẫn',
    requires: 'o_2f',
    name: 'Cấm Chú Chân Hồn',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+12% Giáp Ảo Khởi Trận', '+10% Tỉ Lệ ST Chuẩn', '+8% ST Kỹ Năng'],
    tradeoffLine: 'Đánh đổi: -6% Tốc Chạy',
    effects: { openingShieldPct: 0.12, trueDamageChance: 0.1, skillDmgPct: 0.08, moveSpeedPct: -0.06 },
  }),
  Object.freeze({
    id: 'o_4a',
    axis: 'overclock',
    tier: 4,
    branch: 'a',
    requiresAny: Object.freeze(['o_3a', 'o_3b'] as const),
    name: 'Đỉnh Huyền Thuật: Vô Tận Luân Hồi',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+10% Giảm Hồi Chiêu', '+18% Tích NL', '+8% ST Kỹ Năng'],
    tradeoffLine: 'Đánh đổi: -7% Max HP & +1.5% HP khi dùng E/Q',
    effects: { cdrPct: 0.10, energyGainPct: 0.18, skillDmgPct: 0.08, hpPct: -0.07, skillHpCostPct: 0.015 },
  }),
  Object.freeze({
    id: 'o_4b',
    axis: 'overclock',
    tier: 4,
    branch: 'c',
    requires: 'o_3c',
    name: 'Đỉnh Huyền Thuật: Lôi Pháp Diệt Ma',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+16% Xuyên GP', '+16% ST Kỹ Năng', '+8% Tích NL'],
    tradeoffLine: 'Đánh đổi: -7 Giáp Phép & -5% Max HP',
    effects: { magicPenPct: 0.16, skillDmgPct: 0.16, energyGainPct: 0.08, magicArmor: -7, hpPct: -0.05 },
  }),
  Object.freeze({
    id: 'o_4c',
    axis: 'overclock',
    tier: 4,
    branch: 'd',
    requires: 'o_3d',
    name: 'Đỉnh Huyền Thuật: Cấm Huyết Pháp Đế',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+18% ST Kỹ Năng', '+8% Hút Máu', '+6% Giảm Hồi Chiêu'],
    tradeoffLine: 'Đánh đổi: +3.5% HP khi dùng E/Q',
    effects: { skillDmgPct: 0.18, lifestealPct: 0.08, cdrPct: 0.06, skillHpCostPct: 0.035 },
  }),
  Object.freeze({
    id: 'o_4d',
    axis: 'overclock',
    tier: 4,
    branch: 'e',
    requiresAny: Object.freeze(['o_3e', 'o_3f'] as const),
    name: 'Đỉnh Huyền Thuật: Linh Nguyên Hộ Pháp',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+3.5/s Hồi NL/Mana', '+14% Giáp Ảo Khởi Trận', '+10% Tỉ Lệ ST Chuẩn'],
    tradeoffLine: 'Đánh đổi: -6% Tốc Chạy & -5 Giáp',
    effects: { energyRegenPerSec: 3.5, openingShieldPct: 0.14, trueDamageChance: 0.10, moveSpeedPct: -0.06, armor: -5 },
  }),

  // ═══════════════════════════════════════════════════════════════════════════
  // AXIS 3 (SOUTH · 90°): BẤT KHUẤT — Sinh Tồn & Phản Đòn
  // ═══════════════════════════════════════════════════════════════════════════
  Object.freeze({
    id: 'b_1',
    axis: 'bastion',
    tier: 1,
    name: 'Kiên Cố Khởi Thể',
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
    subBranchLabel: 'Sinh Lực',
    requires: 'b_1',
    name: 'Linh Kính Hộ Tâm',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+7% Max HP', '+9% Khiên Khởi Trận'],
    effects: { hpPct: 0.07, openingShieldPct: 0.09 },
  }),
  Object.freeze({
    id: 'b_2b',
    axis: 'bastion',
    tier: 2,
    branch: 'b',
    subBranchLabel: 'Phản Chấn',
    requires: 'b_1',
    name: 'Thế Thủ Phản Kích',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+5 Giáp', '+14% Phá Giáp Phản Đòn', '+4% Phản ST'],
    effects: { armor: 5, deflectPostureBonusPct: 0.14, reflectPct: 0.04 },
  }),
  Object.freeze({
    id: 'b_2c',
    axis: 'bastion',
    tier: 2,
    branch: 'c',
    subBranchLabel: 'Kháng Tính',
    requires: 'b_1',
    name: 'Hộ Giáp Song Tầng',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+7 Giáp', '+8 Giáp Phép'],
    effects: { armor: 7, magicArmor: 8 },
  }),
  Object.freeze({
    id: 'b_2d',
    axis: 'bastion',
    tier: 2,
    branch: 'd',
    subBranchLabel: 'Hồi Phục',
    requires: 'b_1',
    name: 'Sinh Tức Bền Bỉ',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+6% Hồi Máu khi Hạ', '+5% Max HP'],
    effects: { killHealPct: 0.06, hpPct: 0.05 },
  }),
  Object.freeze({
    id: 'b_3a',
    axis: 'bastion',
    tier: 3,
    branch: 'b',
    subBranchLabel: 'Phản Chấn',
    requires: 'b_2b',
    name: 'Phản Chấn Vàng',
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
    branch: 'a',
    subBranchLabel: 'Sinh Lực',
    requires: 'b_2a',
    name: 'Pháo Đài Bất Động',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+12% Max HP', '+12% Khiên Khởi Trận', '+4% Hồi Máu khi Hạ'],
    tradeoffLine: 'Đánh đổi: -5% Tốc Đánh',
    effects: {
      hpPct: 0.12,
      openingShieldPct: 0.12,
      killHealPct: 0.04,
      attackSpeedPct: -0.05,
    },
  }),
  Object.freeze({
    id: 'b_3c',
    axis: 'bastion',
    tier: 3,
    branch: 'c',
    subBranchLabel: 'Kháng Tính',
    requires: 'b_2c',
    name: 'Bất Hoại Kim Thân',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+11 Giáp', '+11 Giáp Phép', '+6% Max HP'],
    tradeoffLine: 'Đánh đổi: -5% Tốc Chạy',
    effects: { armor: 11, magicArmor: 11, hpPct: 0.06, moveSpeedPct: -0.05 },
  }),
  Object.freeze({
    id: 'b_3d',
    axis: 'bastion',
    tier: 3,
    branch: 'd',
    subBranchLabel: 'Hồi Phục',
    requires: 'b_2d',
    name: 'Bất Tử Chiến Hồn',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+10% Hồi Máu khi Hạ', '+5% Hút Máu', '+8% Khiên Khởi Trận'],
    tradeoffLine: 'Đánh đổi: -4% CRIT',
    effects: {
      killHealPct: 0.1,
      lifestealPct: 0.05,
      openingShieldPct: 0.08,
      critRate: -0.04,
    },
  }),
  Object.freeze({
    id: 'b_2e',
    axis: 'bastion',
    tier: 2,
    branch: 'e',
    subBranchLabel: 'Kháng Sốc',
    requires: 'b_1',
    name: 'Tĩnh Tâm Kháng Chấn',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+12% Chống Sốc ST', '+15% Kháng Choáng'],
    effects: { burstMitigationPct: 0.12, stunResistPct: 0.15 },
  }),
  Object.freeze({
    id: 'b_3e',
    axis: 'bastion',
    tier: 3,
    branch: 'e',
    subBranchLabel: 'Kháng Sốc',
    requires: 'b_2e',
    name: 'Thần Thể Bất Động',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+18% Chống Sốc ST', '+22% Kháng Choáng', '+10% Giáp Ảo Khởi Trận'],
    tradeoffLine: 'Đánh đổi: -4% ATK',
    effects: { burstMitigationPct: 0.18, stunResistPct: 0.22, openingShieldPct: 0.1, atkPct: -0.04 },
  }),
  Object.freeze({
    id: 'b_2f',
    axis: 'bastion',
    tier: 2,
    branch: 'f',
    subBranchLabel: 'Chống CRIT',
    requires: 'b_1',
    name: 'Thiết Ấn Kháng Bạo',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+14% Chống CRIT', '+0.6%/s Hồi Máu'],
    effects: { critResistPct: 0.14, hpRegenPctPerSec: 0.006 },
  }),
  Object.freeze({
    id: 'b_3f',
    axis: 'bastion',
    tier: 3,
    branch: 'f',
    subBranchLabel: 'Chống CRIT',
    requires: 'b_2f',
    name: 'Trường Sinh Hộ Thân',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+20% Chống CRIT', '+1.1%/s Hồi Máu', '+8% Giáp Ảo Khởi Trận'],
    tradeoffLine: 'Đánh đổi: -5% Tốc Đánh',
    effects: { critResistPct: 0.2, hpRegenPctPerSec: 0.011, openingShieldPct: 0.08, attackSpeedPct: -0.05 },
  }),
  Object.freeze({
    id: 'b_4a',
    axis: 'bastion',
    tier: 4,
    branch: 'a',
    requiresAny: Object.freeze(['b_3b', 'b_3c'] as const),
    name: 'Đỉnh Bất Khuất: Cự Thần Thiết Bích',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+15% Max HP', '+12 Giáp', '+12 Giáp Phép', '+10% Khiên Khởi Trận'],
    tradeoffLine: 'Đánh đổi: -6% Tốc Chạy & -5% Tốc Đánh',
    effects: { hpPct: 0.15, armor: 12, magicArmor: 12, openingShieldPct: 0.10, moveSpeedPct: -0.06, attackSpeedPct: -0.05 },
  }),
  Object.freeze({
    id: 'b_4b',
    axis: 'bastion',
    tier: 4,
    branch: 'b',
    requires: 'b_3a',
    name: 'Đỉnh Bất Khuất: Kim Cang Phản Phệ',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+30% Phá Giáp Phản Đòn', '+8 NL khi Phản Đòn', '+10% Phản ST', '+8 Giáp'],
    tradeoffLine: 'Đánh đổi: -5% ATK',
    effects: { deflectPostureBonusPct: 0.30, deflectEnergyBonus: 8, reflectPct: 0.10, armor: 8, atkPct: -0.05 },
  }),
  Object.freeze({
    id: 'b_4c',
    axis: 'bastion',
    tier: 4,
    branch: 'd',
    requires: 'b_3d',
    name: 'Đỉnh Bất Khuất: Bất Diệt Huyết Tâm',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+12% Hồi Máu khi Hạ', '+7% Hút Máu', '+1.0%/s Hồi Máu'],
    tradeoffLine: 'Đánh đổi: -6% CRIT',
    effects: { killHealPct: 0.12, lifestealPct: 0.07, hpRegenPctPerSec: 0.01, critRate: -0.06 },
  }),
  Object.freeze({
    id: 'b_4d',
    axis: 'bastion',
    tier: 4,
    branch: 'e',
    requiresAny: Object.freeze(['b_3e', 'b_3f'] as const),
    name: 'Đỉnh Bất Khuất: Bất Động Minh Vương',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+20% Chống Sốc ST', '+22% Chống CRIT', '+24% Kháng Choáng'],
    tradeoffLine: 'Đánh đổi: -5% ATK & -5% Tốc Đánh',
    effects: { burstMitigationPct: 0.20, critResistPct: 0.22, stunResistPct: 0.24, atkPct: -0.05, attackSpeedPct: -0.05 },
  }),

  // ═══════════════════════════════════════════════════════════════════════════
  // AXIS 4 (WEST · 180°): THÂN PHÁP — Tốc Độ & Cơ Động
  // ═══════════════════════════════════════════════════════════════════════════
  Object.freeze({
    id: 'g_1',
    axis: 'agility',
    tier: 1,
    name: 'Khinh Công Khởi Bộ',
    pointCost: 1,
    cost: COST_T1,
    effectLines: ['+5% Tốc Đánh', '+14 Tốc Chạy'],
    effects: { attackSpeedPct: 0.05, moveSpeedFlat: 14 },
  }),
  Object.freeze({
    id: 'g_2a',
    axis: 'agility',
    tier: 2,
    branch: 'a',
    subBranchLabel: 'Tốc Đánh',
    requires: 'g_1',
    name: 'Liên Hoàn Trảm',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+7% Tốc Đánh', '+4% ATK'],
    effects: { attackSpeedPct: 0.07, atkPct: 0.04 },
  }),
  Object.freeze({
    id: 'g_2b',
    axis: 'agility',
    tier: 2,
    branch: 'b',
    subBranchLabel: 'Cơ Động',
    requires: 'g_1',
    name: 'Tật Ảnh Bộ',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+20 Tốc Chạy', '+10% Tốc Né'],
    effects: { moveSpeedFlat: 20, dodgeSpeedPct: 0.1 },
  }),
  Object.freeze({
    id: 'g_2c',
    axis: 'agility',
    tier: 2,
    branch: 'c',
    subBranchLabel: 'Hút Huyết',
    requires: 'g_1',
    name: 'Huyết Nhẫn',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+5% Hút Máu', '+5% Tốc Đánh'],
    effects: { lifestealPct: 0.05, attackSpeedPct: 0.05 },
  }),
  Object.freeze({
    id: 'g_2d',
    axis: 'agility',
    tier: 2,
    branch: 'd',
    subBranchLabel: 'Truy Kích',
    requires: 'g_1',
    name: 'Sát Ảnh Xuyên Kích',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+6% CRIT', '+8% Xuyên Giáp'],
    effects: { critRate: 0.06, armorPenPct: 0.08 },
  }),
  Object.freeze({
    id: 'g_3a',
    axis: 'agility',
    tier: 3,
    branch: 'a',
    subBranchLabel: 'Tốc Đánh',
    requires: 'g_2a',
    name: 'Cuồng Phong Liên Kích',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+12% Tốc Đánh', '+5% CRIT', '+6% Tích NL'],
    tradeoffLine: 'Đánh đổi: -5 Giáp',
    effects: { attackSpeedPct: 0.12, critRate: 0.05, energyGainPct: 0.06, armor: -5 },
  }),
  Object.freeze({
    id: 'g_3b',
    axis: 'agility',
    tier: 3,
    branch: 'b',
    subBranchLabel: 'Cơ Động',
    requires: 'g_2b',
    name: 'U Ảnh Vô Tung',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+24 Tốc Chạy', '+14% Tốc Né', '+5% Giảm Hồi Chiêu'],
    tradeoffLine: 'Đánh đổi: -6% Max HP',
    effects: { moveSpeedFlat: 24, dodgeSpeedPct: 0.14, cdrPct: 0.05, hpPct: -0.06 },
  }),
  Object.freeze({
    id: 'g_3c',
    axis: 'agility',
    tier: 3,
    branch: 'c',
    subBranchLabel: 'Hút Huyết',
    requires: 'g_2c',
    name: 'Ảnh Bộ Hút Huyết',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+7% Hút Máu', '+18 Tốc Chạy', '+10% Tốc Né'],
    tradeoffLine: 'Đánh đổi: -6 Giáp & -4 Giáp Phép',
    effects: {
      lifestealPct: 0.07,
      moveSpeedFlat: 18,
      dodgeSpeedPct: 0.1,
      armor: -6,
      magicArmor: -4,
    },
  }),
  Object.freeze({
    id: 'g_3d',
    axis: 'agility',
    tier: 3,
    branch: 'd',
    subBranchLabel: 'Truy Kích',
    requires: 'g_2d',
    name: 'Đoạt Mệnh Truy Kích',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+8% CRIT', '+10% Phá Giáp Thế', '+6% Tốc Đánh'],
    tradeoffLine: 'Đánh đổi: -6% Max HP',
    effects: { critRate: 0.08, guardBreakPct: 0.1, attackSpeedPct: 0.06, hpPct: -0.06 },
  }),
  Object.freeze({
    id: 'g_2e',
    axis: 'agility',
    tier: 2,
    branch: 'e',
    subBranchLabel: 'Thoát Thân',
    requires: 'g_1',
    name: 'Linh Bộ Thoát Thân',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+15% Kháng Choáng', '+10% Tốc Né', '+12 Tốc Chạy'],
    effects: { stunResistPct: 0.15, dodgeSpeedPct: 0.1, moveSpeedFlat: 12 },
  }),
  Object.freeze({
    id: 'g_3e',
    axis: 'agility',
    tier: 3,
    branch: 'e',
    subBranchLabel: 'Thoát Thân',
    requires: 'g_2e',
    name: 'Vô Ảnh Hóa Giải',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+22% Kháng Choáng', '+14% Chống CRIT', '+12% Tốc Né'],
    tradeoffLine: 'Đánh đổi: -5% Max HP',
    effects: { stunResistPct: 0.22, critResistPct: 0.14, dodgeSpeedPct: 0.12, hpPct: -0.05 },
  }),
  Object.freeze({
    id: 'g_2f',
    axis: 'agility',
    tier: 2,
    branch: 'f',
    subBranchLabel: 'Xuyên Tâm',
    requires: 'g_1',
    name: 'Ảo Ảnh Xuyên Tâm',
    pointCost: 1,
    cost: COST_T2,
    effectLines: ['+7% Tỉ Lệ ST Chuẩn', '+6% Tốc Đánh'],
    effects: { trueDamageChance: 0.07, attackSpeedPct: 0.06 },
  }),
  Object.freeze({
    id: 'g_3f',
    axis: 'agility',
    tier: 3,
    branch: 'f',
    subBranchLabel: 'Xuyên Tâm',
    requires: 'g_2f',
    name: 'Tuyệt Ảnh Hồi Khí',
    pointCost: 2,
    cost: COST_T3,
    effectLines: ['+12% Tỉ Lệ ST Chuẩn', '+2.0/s Hồi NL/Mana', '+8% Tốc Đánh'],
    tradeoffLine: 'Đánh đổi: -6 Giáp Phép',
    effects: { trueDamageChance: 0.12, energyRegenPerSec: 2.0, attackSpeedPct: 0.08, magicArmor: -6 },
  }),
  Object.freeze({
    id: 'g_4a',
    axis: 'agility',
    tier: 4,
    branch: 'a',
    requiresAny: Object.freeze(['g_3a', 'g_3d'] as const),
    name: 'Đỉnh Thân Pháp: Ảnh Kiếm Cuồng Phong',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+14% Tốc Đánh', '+9% CRIT', '+12% Phá Giáp Thế'],
    tradeoffLine: 'Đánh đổi: -7 Giáp & -5% Max HP',
    effects: { attackSpeedPct: 0.14, critRate: 0.09, guardBreakPct: 0.12, armor: -7, hpPct: -0.05 },
  }),
  Object.freeze({
    id: 'g_4b',
    axis: 'agility',
    tier: 4,
    branch: 'b',
    requires: 'g_3b',
    name: 'Đỉnh Thân Pháp: Lưu Quang Vô Ảnh',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+32 Tốc Chạy', '+18% Tốc Né', '+8% Giảm Hồi Chiêu'],
    tradeoffLine: 'Đánh đổi: -7% Max HP',
    effects: { moveSpeedFlat: 32, dodgeSpeedPct: 0.18, cdrPct: 0.08, hpPct: -0.07 },
  }),
  Object.freeze({
    id: 'g_4c',
    axis: 'agility',
    tier: 4,
    branch: 'c',
    requires: 'g_3c',
    name: 'Đỉnh Thân Pháp: Huyết Ảnh Quỷ Bộ',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+9% Hút Máu', '+22 Tốc Chạy', '+12% Tốc Né', '+6% ATK'],
    tradeoffLine: 'Đánh đổi: -7 Giáp & -5 Giáp Phép',
    effects: { lifestealPct: 0.09, moveSpeedFlat: 22, dodgeSpeedPct: 0.12, atkPct: 0.06, armor: -7, magicArmor: -5 },
  }),
  Object.freeze({
    id: 'g_4d',
    axis: 'agility',
    tier: 4,
    branch: 'e',
    requiresAny: Object.freeze(['g_3e', 'g_3f'] as const),
    name: 'Đỉnh Thân Pháp: Hư Ảnh Xuyên Tâm',
    pointCost: 3,
    cost: COST_T4,
    effectLines: ['+24% Kháng Choáng', '+14% Tỉ Lệ ST Chuẩn', '+2.4/s Hồi NL/Mana'],
    tradeoffLine: 'Đánh đổi: -6 Giáp Phép & -5% Max HP',
    effects: { stunResistPct: 0.24, trueDamageChance: 0.14, energyRegenPerSec: 2.4, magicArmor: -6, hpPct: -0.05 },
  }),

  // ═══════════════════════════════════════════════════════════════════════════
  // PvE TACTICAL AXES (Only active in PvE modes — separate 5-point budget)
  // ═══════════════════════════════════════════════════════════════════════════
  tactic('a_1', 'adapt', 'Hộ Thể', 'Giảm 10% sát thương thiên tai và hiểm họa môi trường trong PvE.'),
  tactic('a_2a', 'adapt', 'Tĩnh Khí', 'Giảm 30% năng lượng hoặc mana mất do thiên tai.', 'a_1'),
  tactic('a_2b', 'adapt', 'Sinh Tồn', 'Dưới 40% máu, Hộ Thể giảm tổng cộng 25% sát thương.', 'a_1'),
  tactic('c_1', 'counter', 'Hồi Khí', 'Né hoàn hảo nhận thêm 3 năng lượng, một lần mỗi lượt né.'),
  tactic('c_2a', 'counter', 'Chuyển Thế', 'Né hoàn hảo giảm 0,3 giây hồi E, một lần mỗi lượt né.', 'c_1'),
  tactic('c_2b', 'counter', 'Chấn Kình', 'Đỡ hoàn hảo gây thêm 12% sát thương thế.', 'c_1'),
  tactic('p_1', 'hunt', 'Truy Kích', 'Hạ quái nhận 2 năng lượng.'),
  tactic('p_2a', 'hunt', 'Diệt Tinh', 'Tăng 12% sát thương thế lên quái tinh anh.', 'p_1'),
  tactic('p_2b', 'hunt', 'Phá Trận', 'Tăng 8% sát thương thế lên Boss.', 'p_1'),
  // ═══════════════════════════════════════════════════════════════════════════
  // SUPPORT SPECIALIZATION AXIS (Hộ Mệnh · Trợ Thủ — Solo Ally, Co-op & 2v2 PvP)
  // ═══════════════════════════════════════════════════════════════════════════
  Object.freeze({
    id: 's_1',
    axis: 'support_oath',
    tier: 1,
    tactical: true,
    name: 'Giao Ước Trợ Thủ',
    pointCost: 1,
    cost: COST_T1,
    effectLines: ['+12% Hiệu lực Hồi Máu & Khiên Đồng Đội', '+15% Bán Kính Vầng Quang Trợ Thủ'],
    effects: {
      allyHealPowerPct: 0.12,
      allyShieldPowerPct: 0.12,
      auraRadiusPct: 0.15,
    },
  }),
  Object.freeze({
    id: 's_2a',
    axis: 'support_oath',
    tier: 2,
    branch: 'a',
    subBranchLabel: 'Hộ Vệ',
    tactical: true,
    requires: 's_1',
    name: 'Quang Lưu Hộ Mệnh',
    pointCost: 2,
    cost: COST_T2,
    effectLines: ['+18% Hiệu lực Hồi Máu & Khiên Đồng Đội', '+12% Giảm ST Chuyển Tiếp Cận Vệ'],
    effects: {
      allyHealPowerPct: 0.18,
      allyShieldPowerPct: 0.18,
      guardianMitigationPct: 0.12,
    },
  }),
  Object.freeze({
    id: 's_2b',
    axis: 'support_oath',
    tier: 2,
    branch: 'b',
    subBranchLabel: 'Nhịp Điệu',
    tactical: true,
    requires: 's_1',
    name: 'Nhịp Điệu Đồng Minh',
    pointCost: 2,
    cost: COST_T2,
    effectLines: ['+20% Năng Lượng Q Truyền Đồng Đội', '+15% Bán Kính Vầng Quang Trợ Thủ'],
    effects: {
      energySharePct: 0.2,
      auraRadiusPct: 0.15,
    },
  }),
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
 * - Campaign: ONLY Map 5 Normal (`astral_void_spire`) OR Hardcore Map 3–5 (`thunder_citadel`, `obsidian_foundry`, `astral_void_spire`) drop materials.
 * - Other modes (Expansion Maps 6–8, Expedition, Boss Rush, Survival): ONLY drop after the player has unlocked
 *   Map 5 Normal OR reached/cleared Hardcore Map 3+ (`materialsUnlocked === true`), with lower rates on secondary modes.
 */
export function computeSpecializationMaterialDrop(
  params: SpecializationMaterialDropParams
): SpecializationMaterialDrop {
  const isHardcore = Boolean(params.isHardcore);

  if (params.source === 'campaign') {
    const mapId = params.mapId as ArenaThemeId | undefined;
    const isMap5 = mapId === 'astral_void_spire';
    const isHardcoreMap3Plus = isHardcore && Boolean(mapId && HARDCORE_GATE_MAPS.has(mapId));
    if (!isMap5 && !isHardcoreMap3Plus) {
      return { cores: 0, rubies: 0 };
    }
    const isBossStage = Boolean(params.isBoss) || (params.stage ?? 1) >= 15;
    if (isMap5 && isHardcore) {
      return isBossStage ? { cores: 5, rubies: 5 } : { cores: 2, rubies: 2 };
    }
    if (isMap5) {
      return isBossStage ? { cores: 3, rubies: 3 } : { cores: 1, rubies: 1 };
    }
    // Hardcore Map 3–4 (x1.75 scaled)
    return isBossStage ? { cores: 4, rubies: 3 } : { cores: 2, rubies: 2 };
  }

  // All non-campaign modes strictly require the global unlock gate (Map 5 Normal OR Hardcore Map 3+)
  if (!params.materialsUnlocked) {
    return { cores: 0, rubies: 0 };
  }

  if (params.source === 'expansion') {
    const stage = params.stage ?? 1;
    const isMilestone = Boolean(params.isBoss) || stage % 5 === 0 || stage >= 20;
    if (isMilestone) {
      return isHardcore ? { cores: 5, rubies: 4 } : { cores: 3, rubies: 2 };
    }
    return isHardcore ? { cores: 2, rubies: 2 } : { cores: 1, rubies: 1 };
  }

  if (params.source === 'expedition') {
    const act = params.act ?? 1;
    if (act < 2) return { cores: 0, rubies: 0 };
    if (act === 2) {
      const base = params.isBoss ? { cores: 1, rubies: 1 } : { cores: 1, rubies: 0 };
      return isHardcore
        ? { cores: Math.round(base.cores * 1.75), rubies: Math.round(base.rubies * 1.75) }
        : base;
    }
    const base = params.isBoss ? { cores: 2, rubies: 2 } : { cores: 1, rubies: 1 };
    return isHardcore
      ? { cores: Math.round(base.cores * 1.75), rubies: Math.round(base.rubies * 1.75) }
      : base;
  }

  if (params.source === 'boss_rush') {
    return isHardcore ? { cores: 2, rubies: 2 } : { cores: 1, rubies: 1 };
  }

  if (params.source === 'survival') {
    const wave = params.wave ?? 1;
    if (wave < 6 || wave % 3 !== 0) return { cores: 0, rubies: 0 };
    if (isHardcore) {
      return wave >= 9 ? { cores: 2, rubies: 2 } : { cores: 2, rubies: 1 };
    }
    return wave >= 9 ? { cores: 1, rubies: 1 } : { cores: 1, rubies: 0 };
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
  const legacyApexQueue: string[] = [];
  for (const rawId of candidateIds) {
    if (typeof rawId !== 'string') continue;
    if (resolveLegacyApexCandidates(rawId)) {
      legacyApexQueue.push(rawId);
      continue;
    }
    const migrated = LEGACY_NODE_ID_MAP[rawId] ?? rawId;
    if (Object.prototype.hasOwnProperty.call(CIRCUIT_NODE_BY_ID, migrated)) {
      mapped.push(migrated as CircuitNodeId);
    }
  }

  const ordered = mapped.sort((a, b) => CIRCUIT_NODE_BY_ID[a].tier - CIRCUIT_NODE_BY_ID[b].tier);
  const accepted: CircuitNodeId[] = [];
  const seen = new Set<CircuitNodeId>();
  let core = 0;
  let tactical = 0;

  const tryAccept = (id: CircuitNodeId): boolean => {
    if (seen.has(id)) return false;
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!areNodePrerequisitesMet(def, seen)) return false;
    if (def.exclusiveWith && seen.has(def.exclusiveWith)) return false;
    if (def.tactical ? tactical + def.pointCost > CIRCUIT_TACTIC_LIMIT : core + def.pointCost > CIRCUIT_CORE_LIMIT) {
      return false;
    }
    seen.add(id);
    accepted.push(id);
    if (def.tactical) tactical += def.pointCost;
    else core += def.pointCost;
    return true;
  };

  for (const id of ordered) tryAccept(id);

  // Resolve legacy single-apex IDs (v_4/o_4/b_4/g_4) against actually accepted Tier-3 nodes
  for (const rawApex of legacyApexQueue) {
    const candidates = resolveLegacyApexCandidates(rawApex);
    if (!candidates) continue;
    for (const cand of candidates) {
      if (tryAccept(cand)) break;
    }
  }

  return { unlockedNodes: accepted, resetCount };
}

export function resolveCircuitNodeLinePath(nodeId: CircuitNodeId): CircuitNodeId[] {
  if (!CIRCUIT_NODE_BY_ID[nodeId]) return [];
  const visited = new Set<CircuitNodeId>();
  const collect = (id: CircuitNodeId) => {
    if (visited.has(id)) return;
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) return;
    visited.add(id);
    if (def.requires) collect(def.requires);
    if (def.requiresAll) {
      for (const req of def.requiresAll) collect(req);
    }
    if (def.requiresAny && def.requiresAny.length > 0 && !def.requires && !def.requiresAll) {
      collect(def.requiresAny[0]);
    }
  };
  collect(nodeId);
  return [...visited].sort((a, b) => (CIRCUIT_NODE_BY_ID[a].tier ?? 1) - (CIRCUIT_NODE_BY_ID[b].tier ?? 1));
}

export function getHeroOwnedCircuitNodes(state?: HeroCircuitState | null): CircuitNodeId[] {
  if (!state) return [];
  const contextIds = new Set<string>();
  const collectContext = (list?: readonly unknown[]) => {
    if (!Array.isArray(list)) return;
    for (const rawId of list) {
      if (typeof rawId !== 'string') continue;
      contextIds.add(LEGACY_NODE_ID_MAP[rawId] ?? rawId);
    }
  };
  collectContext(state.ownedNodes);
  collectContext(state.unlockedNodes);
  if (Array.isArray(state.presets)) {
    for (const preset of state.presets) collectContext(preset);
  }
  const owned = new Set<string>();
  const addList = (list?: readonly unknown[]) => {
    if (!Array.isArray(list)) return;
    for (const rawId of list) {
      if (typeof rawId !== 'string') continue;
      const resolved = resolveLegacyNodeId(rawId, contextIds);
      if (resolved) owned.add(resolved);
    }
  };
  addList(state.ownedNodes);
  addList(state.unlockedNodes);
  if (Array.isArray(state.presets)) {
    for (const preset of state.presets) addList(preset);
  }
  return CIRCUIT_NODES.filter((n) => owned.has(n.id)).map((n) => n.id);
}

const VALID_ADVISOR_STYLES: ReadonlySet<CircuitAdvisorStyleId> = new Set<CircuitAdvisorStyleId>([
  'max_dps',
  'balanced',
  'skill_tempo',
]);

function sanitizeAdvisorNodeSequence(rawNodes: unknown): CircuitNodeId[] {
  if (!Array.isArray(rawNodes)) return [];
  const cleanSet = new Set(cleanBoard({ unlockedNodes: rawNodes }).unlockedNodes);
  const ordered: CircuitNodeId[] = [];
  const added = new Set<CircuitNodeId>();
  for (const rawId of rawNodes) {
    if (typeof rawId !== 'string') continue;
    const mapped = (LEGACY_NODE_ID_MAP[rawId] ?? rawId) as CircuitNodeId;
    if (!cleanSet.has(mapped) || added.has(mapped)) continue;
    const def = CIRCUIT_NODE_BY_ID[mapped];
    if (!def || !areNodePrerequisitesMet(def, added)) continue;
    added.add(mapped);
    ordered.push(mapped);
  }
  for (const id of cleanSet) {
    if (!added.has(id)) {
      added.add(id);
      ordered.push(id);
    }
  }
  return ordered;
}

function sanitizeHeroCircuitAdvisorState(raw: unknown): HeroCircuitAdvisorState | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const contextHash = typeof obj.contextHash === 'string' ? obj.contextHash.slice(0, 240) : '';
  const heroLevelAtAnalysis =
    typeof obj.heroLevelAtAnalysis === 'number' && Number.isFinite(obj.heroLevelAtAnalysis)
      ? Math.max(1, Math.min(5, Math.floor(obj.heroLevelAtAnalysis)))
      : 1;
  const generatedAt =
    typeof obj.generatedAt === 'number' && Number.isFinite(obj.generatedAt)
      ? Math.max(0, Math.floor(obj.generatedAt))
      : 0;

  const lines: CircuitAdvisorLine[] = [];
  const seenStyles = new Set<CircuitAdvisorStyleId>();
  if (Array.isArray(obj.lines)) {
    for (const item of obj.lines) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const lineObj = item as Record<string, unknown>;
      const styleId = lineObj.styleId as CircuitAdvisorStyleId;
      if (!VALID_ADVISOR_STYLES.has(styleId) || seenStyles.has(styleId)) continue;
      const nodes = sanitizeAdvisorNodeSequence(lineObj.nodes);
      if (nodes.length === 0) continue;
      seenStyles.add(styleId);
      const reasons = Array.isArray(lineObj.reasons)
        ? lineObj.reasons.filter((r): r is string => typeof r === 'string' && r.trim().length > 0).slice(0, 5)
        : [];
      lines.push({
        styleId,
        title: typeof lineObj.title === 'string' ? lineObj.title.slice(0, 80) : styleId,
        subtitle: typeof lineObj.subtitle === 'string' ? lineObj.subtitle.slice(0, 140) : '',
        nodes,
        reasons,
        tradeoffSummary: typeof lineObj.tradeoffSummary === 'string' ? lineObj.tradeoffSummary.slice(0, 180) : '',
      });
      if (lines.length >= 3) break;
    }
  }

  const rawSavedStyle = obj.savedStyleId as CircuitAdvisorStyleId | null | undefined;
  const savedStyleId = rawSavedStyle && VALID_ADVISOR_STYLES.has(rawSavedStyle) ? rawSavedStyle : null;
  const savedNodes = sanitizeAdvisorNodeSequence(obj.savedNodes);

  if (lines.length === 0 && savedNodes.length === 0) return undefined;
  return {
    contextHash,
    heroLevelAtAnalysis,
    generatedAt,
    lines,
    savedStyleId,
    savedNodes,
  };
}

export function sanitizeHeroCircuitState(raw: unknown): HeroCircuitState {
  const clean = cleanBoard(raw);
  const data = raw as Partial<HeroCircuitState> | null;
  const presetsRaw = Array.isArray(data?.presets) ? data.presets : null;
  const slot = presetsRaw ? (data?.slot === 1 || data?.slot === 2 ? data.slot : 0) : undefined;
  const presets = presetsRaw
    ? [0, 1, 2].map((i) =>
        i === slot ? clean.unlockedNodes : cleanBoard({ unlockedNodes: presetsRaw[i] }).unlockedNodes
      )
    : undefined;
  const ownedNodes = getHeroOwnedCircuitNodes({
    unlockedNodes: clean.unlockedNodes,
    ownedNodes: Array.isArray(data?.ownedNodes) ? data.ownedNodes : undefined,
    presets,
    resetCount: clean.resetCount,
  });
  const advisor = sanitizeHeroCircuitAdvisorState(data?.advisor);
  const result: HeroCircuitState = {
    ...clean,
    ...(ownedNodes.length > 0 ? { ownedNodes } : {}),
    ...(presets ? { slot, presets } : {}),
    ...(advisor ? { advisor } : {}),
  };
  return result;
}

export function circuitLibraryFromSave(
  raw: unknown,
  heroes: Partial<Record<CharacterId, HeroCircuitState>>
): CircuitNodeId[] {
  const heroOwnedAll = new Set<string>();
  for (const state of Object.values(heroes)) {
    for (const id of getHeroOwnedCircuitNodes(state)) heroOwnedAll.add(id);
  }
  const rawList = Array.isArray(raw) ? raw : [];
  const contextIds = new Set<string>(heroOwnedAll);
  for (const item of rawList) {
    const s = String(item);
    contextIds.add(LEGACY_NODE_ID_MAP[s] ?? s);
  }
  const owned = new Set<string>(heroOwnedAll);
  for (const item of rawList) {
    const resolved = resolveLegacyNodeId(String(item), contextIds);
    if (resolved) owned.add(resolved);
  }
  return CIRCUIT_NODES.filter((n) => owned.has(n.id)).map((n) => n.id);
}

export function circuitBudget(state: HeroCircuitState) {
  let core = 0;
  let tactical = 0;
  for (const id of state.unlockedNodes) {
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) continue;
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
    if (
      clean.unlockedNodes.length > 0 ||
      (clean.ownedNodes?.length ?? 0) > 0 ||
      clean.resetCount > 0 ||
      clean.presets ||
      clean.advisor
    ) {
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
    return {
      allowed: false,
      reason: def.tactical
        ? `Vượt trần ${CIRCUIT_TACTIC_LIMIT} điểm chiến thuật.`
        : `Vượt trần ${CIRCUIT_CORE_LIMIT} điểm nền tảng.`,
    };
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
      reason: `Thiếu Hồng Ngọc Chiến Trận (cần ${def.cost.rubies}, hiện có ${rubies}). Mở tại Map 5 Thường hoặc Hardcore Map 3+.`,
    };
  }
  if (souls < def.cost.souls) {
    return { allowed: false, reason: `Thiếu Xu Vàng (cần ${def.cost.souls.toLocaleString('en-US')}).` };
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
    burstMitigationPct: 0,
    critResistPct: 0,
    stunResistPct: 0,
    trueDamageChance: 0,
    hpRegenPctPerSec: 0,
    energyRegenPerSec: 0,
    allyHealPowerPct: 0,
    allyShieldPowerPct: 0,
    auraRadiusPct: 0,
    energySharePct: 0,
    guardianMitigationPct: 0,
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
    if (e.burstMitigationPct) mods.burstMitigationPct += e.burstMitigationPct;
    if (e.critResistPct) mods.critResistPct += e.critResistPct;
    if (e.stunResistPct) mods.stunResistPct += e.stunResistPct;
    if (e.trueDamageChance) mods.trueDamageChance += e.trueDamageChance;
    if (e.hpRegenPctPerSec) mods.hpRegenPctPerSec += e.hpRegenPctPerSec;
    if (e.energyRegenPerSec) mods.energyRegenPerSec += e.energyRegenPerSec;
    if (e.allyHealPowerPct) mods.allyHealPowerPct += e.allyHealPowerPct;
    if (e.allyShieldPowerPct) mods.allyShieldPowerPct += e.allyShieldPowerPct;
    if (e.auraRadiusPct) mods.auraRadiusPct += e.auraRadiusPct;
    if (e.energySharePct) mods.energySharePct += e.energySharePct;
    if (e.guardianMitigationPct) mods.guardianMitigationPct += e.guardianMitigationPct;
  }
  return mods;
}
