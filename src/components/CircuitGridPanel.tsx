import { GoldAmount } from './GoldAmount';
import { publicUrl } from '../utils/publicUrl';
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Anchor,
  ArrowLeft,
  BookmarkCheck,
  Check,
  ChevronsRight,
  Compass,
  Crosshair,
  Crown,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  Gem,
  Hammer,
  Heart,
  HeartPulse,
  Lock,
  Maximize2,
  Navigation,
  Orbit,
  RotateCcw,
  Shield,
  ShieldCheck,
  Skull,
  Snowflake,
  Sparkles,
  Sun,
  Sword,
  Swords,
  Target,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import './circuitGrid.css';
import {
  CIRCUIT_AXIS_META,
  CIRCUIT_CORE_LIMIT,
  CIRCUIT_MAX_POINTS,
  CIRCUIT_NODES,
  CIRCUIT_NODE_BY_ID,
  CIRCUIT_TACTIC_LIMIT,
  CircuitAdvisorStyleId,
  CircuitNodeDefinition,
  CircuitNodeId,
  HeroCircuitState,
  SPECIALIZATION_MATERIAL_ASSETS,
  canUnlockCircuitNode,
  circuitBudget,
  computeCircuitModifiers,
  getCircuitForgeCost,
  getCircuitSpentPoints,
  resolveCircuitNodeLinePath,
  sanitizeHeroCircuitState,
} from '../game/features/heroCircuitGrid';
import {
  CIRCUIT_ADVISOR_COST_SOULS,
  computeBlueprintMissingCost,
  computeCircuitAdvisorContextHash,
  computeQuickApplyOwnedNodes,
  findNextBlueprintFocusNode,
} from '../game/features/heroCircuitAdvisor';
import { computeHeroStatCapAudit, computeHeroStatsWithLoadout } from '../game/features/gearEngine';
import type { HeroLoadout } from '../game/features/gearTypes';
import type { CharacterId } from '../game/types';

interface CircuitGridPanelProps {
  characterId: CharacterId;
  heroName: string;
  accentHex: string;
  souls: number;
  circuitCores: number;
  crimsonRubies: number;
  circuitForges: number;
  circuitLineTickets?: number;
  materialsUnlocked?: boolean;
  heroLevel?: number;
  activeLoadout?: HeroLoadout | null;
  circuitState: HeroCircuitState;
  onUnlockNode: (heroId: CharacterId, nodeId: CircuitNodeId) => { ok: boolean; reason?: string };
  library: CircuitNodeId[];
  onEditCircuit: (heroId: CharacterId, action: CircuitNodeId | number | 'clear') => { ok: boolean; reason?: string };
  onForgeCore: () => { ok: boolean; cost: number; reason?: string };
  onUseLineTicket?: (
    heroId: CharacterId,
    targetNodes: readonly CircuitNodeId[]
  ) => { ok: boolean; unlockedCount: number; equippedCount: number; reason?: string };
  onConsultAdvisor?: (heroId: CharacterId) => { ok: boolean; cost: number; reason?: string };
  onSaveBlueprint?: (heroId: CharacterId, styleId: CircuitAdvisorStyleId) => { ok: boolean; reason?: string };
  onApplyBlueprintOwned?: (
    heroId: CharacterId,
    target: CircuitAdvisorStyleId | 'saved'
  ) => { ok: boolean; appliedCount: number; totalCount: number; reason?: string };
  onClose: () => void;
}

const BOARD_W = 2640;
const BOARD_H = 1960;
const CENTER = { x: 1320, y: 980 };

/** Wide, non-crossing 6-branch radial constellation coordinates for 68 core nodes (including 16 separate Tier-4 apex destinations) */
const CORE_NODE_POS: Partial<Record<CircuitNodeId, { x: number; y: number }>> = {
  // NORTH — CHIẾN Ý (Crimson)
  v_1: { x: 1320, y: 740 },
  v_2a: { x: 770, y: 540 },
  v_2c: { x: 990, y: 520 },
  v_2b: { x: 1210, y: 505 },
  v_2d: { x: 1430, y: 505 },
  v_2e: { x: 1650, y: 520 },
  v_2f: { x: 1870, y: 540 },
  v_3a: { x: 680, y: 345 },
  v_3c: { x: 936, y: 325 },
  v_3b: { x: 1192, y: 310 },
  v_3d: { x: 1448, y: 310 },
  v_3e: { x: 1704, y: 325 },
  v_3f: { x: 1960, y: 345 },
  v_4a: { x: 808, y: 140 },
  v_4b: { x: 1192, y: 115 },
  v_4c: { x: 1448, y: 115 },
  v_4d: { x: 1832, y: 140 },

  // EAST — HUYỀN THUẬT (Azure)
  o_1: { x: 1620, y: 980 },
  o_2a: { x: 1980, y: 655 },
  o_2b: { x: 2010, y: 785 },
  o_2c: { x: 2028, y: 915 },
  o_2d: { x: 2028, y: 1045 },
  o_2e: { x: 2010, y: 1175 },
  o_2f: { x: 1980, y: 1305 },
  o_3a: { x: 2220, y: 580 },
  o_3b: { x: 2252, y: 740 },
  o_3c: { x: 2272, y: 900 },
  o_3d: { x: 2272, y: 1060 },
  o_3e: { x: 2252, y: 1220 },
  o_3f: { x: 2220, y: 1380 },
  o_4a: { x: 2475, y: 660 },
  o_4b: { x: 2505, y: 900 },
  o_4c: { x: 2505, y: 1060 },
  o_4d: { x: 2475, y: 1300 },

  // SOUTH — BẤT KHUẤT (Emerald)
  b_1: { x: 1320, y: 1220 },
  b_2a: { x: 770, y: 1420 },
  b_2c: { x: 990, y: 1440 },
  b_2b: { x: 1210, y: 1455 },
  b_2d: { x: 1430, y: 1455 },
  b_2e: { x: 1650, y: 1440 },
  b_2f: { x: 1870, y: 1420 },
  b_3b: { x: 680, y: 1615 },
  b_3c: { x: 936, y: 1635 },
  b_3a: { x: 1192, y: 1650 },
  b_3d: { x: 1448, y: 1650 },
  b_3e: { x: 1704, y: 1635 },
  b_3f: { x: 1960, y: 1615 },
  b_4a: { x: 808, y: 1820 },
  b_4b: { x: 1192, y: 1845 },
  b_4c: { x: 1448, y: 1845 },
  b_4d: { x: 1832, y: 1820 },

  // WEST — THÂN PHÁP (Gold)
  g_1: { x: 1020, y: 980 },
  g_2a: { x: 660, y: 655 },
  g_2d: { x: 630, y: 785 },
  g_2b: { x: 612, y: 915 },
  g_2c: { x: 612, y: 1045 },
  g_2e: { x: 630, y: 1175 },
  g_2f: { x: 660, y: 1305 },
  g_3a: { x: 420, y: 580 },
  g_3d: { x: 388, y: 740 },
  g_3b: { x: 368, y: 900 },
  g_3c: { x: 368, y: 1060 },
  g_3e: { x: 388, y: 1220 },
  g_3f: { x: 420, y: 1380 },
  g_4a: { x: 165, y: 660 },
  g_4b: { x: 135, y: 900 },
  g_4c: { x: 135, y: 1060 },
  g_4d: { x: 165, y: 1300 },
};

const TACTICAL_NODE_POS: Partial<Record<CircuitNodeId, { x: number; y: number }>> = {
  // Thích Ứng (Top)
  a_1: { x: 1320, y: 720 },
  a_2a: { x: 1080, y: 530 },
  a_2b: { x: 1560, y: 530 },
  // Phản Kích (Left)
  c_1: { x: 980, y: 980 },
  c_2a: { x: 740, y: 830 },
  c_2b: { x: 740, y: 1130 },
  // Chinh Phạt (Right)
  p_1: { x: 1660, y: 980 },
  p_2a: { x: 1900, y: 830 },
  p_2b: { x: 1900, y: 1130 },
  // Trợ Thủ · Hộ Mệnh (Bottom)
  s_1: { x: 1320, y: 1240 },
  s_2a: { x: 1080, y: 1430 },
  s_2b: { x: 1560, y: 1430 },
};

const GLYPHS: Record<CircuitNodeId, typeof Swords> = {
  // North: Chiến Ý
  v_1: Swords,
  v_2a: Sword,
  v_2b: Hammer,
  v_2c: Crosshair,
  v_2d: Flame,
  v_2e: ChevronsRight,
  v_2f: Zap,
  v_3a: Target,
  v_3b: Hammer,
  v_3c: Skull,
  v_3d: Flame,
  v_3e: Swords,
  v_3f: Crosshair,
  v_4a: Crown,
  v_4b: Hammer,
  v_4c: Flame,
  v_4d: Swords,
  // East: Huyền Thuật
  o_1: Sparkles,
  o_2a: Zap,
  o_2b: Activity,
  o_2c: Orbit,
  o_2d: Droplets,
  o_2e: Droplets,
  o_2f: Shield,
  o_3a: Zap,
  o_3b: Sparkles,
  o_3c: Orbit,
  o_3d: HeartPulse,
  o_3e: Orbit,
  o_3f: ShieldCheck,
  o_4a: Crown,
  o_4b: Orbit,
  o_4c: HeartPulse,
  o_4d: ShieldCheck,
  // South: Bất Khuất
  b_1: Shield,
  b_2a: Gem,
  b_2b: Anchor,
  b_2c: ShieldCheck,
  b_2d: Heart,
  b_2e: Anchor,
  b_2f: ShieldCheck,
  b_3a: Sun,
  b_3b: Shield,
  b_3c: ShieldCheck,
  b_3d: HeartPulse,
  b_3e: Gem,
  b_3f: Heart,
  b_4a: Crown,
  b_4b: Sun,
  b_4c: HeartPulse,
  b_4d: Gem,
  // West: Thân Pháp
  g_1: Wind,
  g_2a: ChevronsRight,
  g_2b: Footprints,
  g_2c: Droplets,
  g_2d: Crosshair,
  g_2e: Wind,
  g_2f: Zap,
  g_3a: ChevronsRight,
  g_3b: Wind,
  g_3c: Droplets,
  g_3d: Target,
  g_3e: ShieldCheck,
  g_3f: Activity,
  g_4a: Crown,
  g_4b: Wind,
  g_4c: Droplets,
  g_4d: Zap,
  // PvE Tactical
  a_1: Wind,
  a_2a: Snowflake,
  a_2b: HeartPulse,
  c_1: Activity,
  c_2a: Footprints,
  c_2b: Sword,
  p_1: Target,
  p_2a: Crosshair,
  p_2b: Skull,
  // Support Specialization (Hộ Mệnh · Trợ Thủ)
  s_1: Heart,
  s_2a: ShieldCheck,
  s_2b: Sparkles,
};

function summarizeCircuitMods(state: HeroCircuitState): { label: string; value: string; negative?: boolean }[] {
  const m = computeCircuitModifiers(state);
  const rows: { label: string; value: string; negative?: boolean }[] = [];
  const pushPct = (label: string, val: number) => {
    if (Math.abs(val) < 1e-6) return;
    const pct = Math.round(val * 1000) / 10;
    rows.push({ label, value: `${pct > 0 ? '+' : ''}${pct}%`, negative: pct < 0 });
  };
  const pushFlat = (label: string, val: number) => {
    if (Math.abs(val) < 1e-6) return;
    rows.push({ label, value: `${val > 0 ? '+' : ''}${val}`, negative: val < 0 });
  };
  pushPct('ATK', m.atkPct);
  pushPct('Max HP', m.hpPct);
  pushFlat('Giáp', m.armor);
  pushFlat('Giáp Phép', m.magicArmor);
  pushPct('CRIT', m.critRate);
  pushPct('ST CRIT', m.critDamage);
  pushPct('Tốc Đánh', m.attackSpeedPct);
  pushPct('Giảm Hồi Chiêu', m.cdrPct);
  pushPct('Tích NL', m.energyGainPct);
  pushFlat('Tốc Chạy', m.moveSpeedFlat);
  pushPct('Hệ số Tốc Chạy', m.moveSpeedPct);
  pushPct('Tốc Né', m.dodgeSpeedPct);
  pushPct('Hút Máu', m.lifestealPct);
  pushPct('Xuyên Giáp', m.armorPenPct);
  pushPct('Xuyên GP', m.magicPenPct);
  pushPct('ST Kỹ Năng', m.skillDmgPct);
  pushPct('Phá Giáp Thế', m.guardBreakPct);
  pushPct('Khiên Khởi Trận', m.openingShieldPct);
  pushPct('Hồi Máu khi Hạ', m.killHealPct);
  pushPct('Phản ST', m.reflectPct);
  pushPct('HP khi dùng E/Q', m.skillHpCostPct);
  if (m.skillHpCostPct > 0) rows[rows.length - 1].negative = true;
  pushPct('Phá Giáp Phản Đòn', m.deflectPostureBonusPct);
  pushFlat('NL khi Phản Đòn', m.deflectEnergyBonus);
  pushPct('Chống Sốc ST', m.burstMitigationPct);
  pushPct('Chống CRIT', m.critResistPct);
  pushPct('Kháng Choáng', m.stunResistPct);
  pushPct('Tỉ Lệ ST Chuẩn', m.trueDamageChance);
  if (Math.abs(m.hpRegenPctPerSec) > 1e-6) {
    rows.push({ label: 'Hồi Máu/s', value: `+${Number((m.hpRegenPctPerSec * 100).toFixed(1))}%/s` });
  }
  if (Math.abs(m.energyRegenPerSec) > 1e-6) {
    rows.push({ label: 'Hồi NL/Mana/s', value: `+${Number(m.energyRegenPerSec.toFixed(1))}/s` });
  }
  pushPct('Hồi Máu Đồng Đội', m.allyHealPowerPct);
  pushPct('Khiên Đồng Đội', m.allyShieldPowerPct);
  pushPct('Bán Kính Hào Quang', m.auraRadiusPct);
  pushPct('Truyền NL Q Đồng Đội', m.energySharePct);
  pushPct('Giảm ST Chuyển Tiếp', m.guardianMitigationPct);
  return rows;
}

function getShortNodeLabel(node: CircuitNodeDefinition): string {
  return node.name
    .replace(/^Đỉnh Chiến Ý:\s*/, '')
    .replace(/^Đỉnh Bất Khuất:\s*/, '')
    .replace(/^Đỉnh Huyền Thuật:\s*/, '')
    .replace(/^Đỉnh Thân Pháp:\s*/, '');
}

function parentsOf(n: CircuitNodeDefinition): CircuitNodeId[] {
  return [...(n.requiresAll ?? n.requiresAny ?? (n.requires ? [n.requires] : []))];
}

function buildCircuitPath(ax: number, ay: number, bx: number, by: number): string {
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) < 8 || Math.abs(dy) < 8) {
    return `M ${ax} ${ay} L ${bx} ${by}`;
  }
  const midX = ax + dx * 0.45;
  const midY = ay + dy * 0.45;
  return `M ${ax} ${ay} L ${Math.round(midX)} ${Math.round(midY)} L ${bx} ${by}`;
}

export function CircuitGridPanel({
  characterId,
  heroName,
  accentHex,
  souls,
  circuitCores,
  crimsonRubies,
  circuitForges,
  circuitLineTickets = 0,
  materialsUnlocked = false,
  heroLevel = 1,
  activeLoadout = null,
  circuitState: state,
  library,
  onUnlockNode,
  onEditCircuit,
  onForgeCore,
  onUseLineTicket,
  onConsultAdvisor,
  onSaveBlueprint,
  onApplyBlueprintOwned,
  onClose,
}: CircuitGridPanelProps) {
  const [layer, setLayer] = useState<'core' | 'tactical'>('core');
  const [selection, select] = useState<CircuitNodeId>('v_1');
  const [sidebarTab, setSidebarTab] = useState<'detail' | 'summary' | 'advisor'>('detail');
  const [showOverlay, setShowOverlay] = useState(true);
  const [selectedStyleId, setSelectedStyleId] = useState<CircuitAdvisorStyleId>('max_dps');
  const [confirmConsult, setConfirmConsult] = useState(false);
  const [notice, notify] = useState('');
  const [clearing, confirmClear] = useState(false);
  const summary = sidebarTab === 'summary';
  const advisorOpen = sidebarTab === 'advisor';

  // Interactive pan & zoom state for the large 4-branch radial canvas
  const [zoom, setZoom] = useState(0.52);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const node = CIRCUIT_NODE_BY_ID[selection] ?? CIRCUIT_NODE_BY_ID.v_1;
  const active = state.unlockedNodes;
  const activeSet = useMemo(() => new Set(active), [active]);
  const librarySet = useMemo(() => new Set(library), [library]);
  const equipped = activeSet.has(node.id);
  const paid = librarySet.has(node.id);
  const allowed = canUnlockCircuitNode(state, node.id, circuitCores, crimsonRubies, souls, library);
  const budget = circuitBudget(state);
  const forge = getCircuitForgeCost(circuitForges);

  const removed = equipped
    ? active.length -
      sanitizeHeroCircuitState({
        unlockedNodes: active.filter((id) => id !== node.id),
      }).unlockedNodes.length
    : 0;

  // Live Stat Cap Audit (current + preview when selecting an unequipped core node)
  const currentCapAudit = useMemo(
    () => computeHeroStatCapAudit(characterId, activeLoadout, heroLevel, state),
    [characterId, activeLoadout, heroLevel, state]
  );

  const previewCapWarnings = useMemo(() => {
    if (node.tactical || equipped) return [];
    const previewState: HeroCircuitState = {
      ...state,
      unlockedNodes: [...active, node.id],
    };
    const nextAudit = computeHeroStatCapAudit(characterId, activeLoadout, heroLevel, previewState);
    const prevByKey = new Map(currentCapAudit.map((e) => [e.key, e]));
    return nextAudit.filter((entry) => {
      const prev = prevByKey.get(entry.key);
      const rawIncreased = prev ? entry.raw > prev.raw + 0.0005 : false;
      return rawIncreased && (entry.status === 'overcapped' || entry.status === 'capped');
    });
  }, [node, equipped, state, active, characterId, activeLoadout, heroLevel, currentCapAudit]);

  const overcappedNow = useMemo(
    () => currentCapAudit.filter((e) => e.status === 'overcapped' || e.status === 'capped'),
    [currentCapAudit]
  );

  // Blueprint Advisor derived state
  const advisor = state.advisor;
  const advisorLines = advisor?.lines ?? [];
  const currentContextHash = useMemo(
    () => computeCircuitAdvisorContextHash(characterId, heroLevel, activeLoadout),
    [characterId, heroLevel, activeLoadout]
  );
  const isContextStale = Boolean(advisor && advisor.contextHash && advisor.contextHash !== currentContextHash);
  const hasSavedBlueprint = Boolean(advisor && advisor.savedNodes.length > 0);
  const activePreviewLine = useMemo(() => {
    if (advisorLines.length === 0) return null;
    return (
      advisorLines.find((l) => l.styleId === selectedStyleId) ??
      (advisor?.savedStyleId ? advisorLines.find((l) => l.styleId === advisor.savedStyleId) : null) ??
      advisorLines[0]
    );
  }, [advisorLines, selectedStyleId, advisor?.savedStyleId]);

  const overlayNodes = useMemo<CircuitNodeId[]>(() => {
    if (!showOverlay) return [];
    if (advisorOpen && activePreviewLine) return activePreviewLine.nodes;
    if (advisor?.savedNodes?.length) return advisor.savedNodes;
    if (advisorOpen && advisorLines[0]) return advisorLines[0].nodes;
    return [];
  }, [showOverlay, advisorOpen, activePreviewLine, advisor?.savedNodes, advisorLines]);

  const overlaySet = useMemo(() => new Set(overlayNodes), [overlayNodes]);
  const overlayLayerOrder = useMemo(() => {
    const map = new Map<CircuitNodeId, number>();
    let idx = 1;
    for (const id of overlayNodes) {
      const def = CIRCUIT_NODE_BY_ID[id];
      if (!def) continue;
      const nodeLayer = def.tactical ? 'tactical' : 'core';
      if (nodeLayer !== layer) continue;
      map.set(id, idx);
      idx += 1;
    }
    return map;
  }, [overlayNodes, layer]);

  const advisorInspectNodes = useMemo<CircuitNodeId[]>(() => {
    if (activePreviewLine) return activePreviewLine.nodes;
    return advisor?.savedNodes ?? [];
  }, [activePreviewLine, advisor?.savedNodes]);

  const advisorMissingCost = useMemo(
    () => computeBlueprintMissingCost(advisorInspectNodes, library),
    [advisorInspectNodes, library]
  );

  const advisorEquippedCount = useMemo(
    () => advisorInspectNodes.filter((id) => activeSet.has(id)).length,
    [advisorInspectNodes, activeSet]
  );

  const advisorQuickApplyNodes = useMemo(
    () => computeQuickApplyOwnedNodes(advisorInspectNodes, library),
    [advisorInspectNodes, library]
  );

  const advisorNextNode = useMemo(
    () => findNextBlueprintFocusNode(advisorInspectNodes, active, library),
    [advisorInspectNodes, active, library]
  );

  const advisorStatCompare = useMemo(() => {
    if (advisorInspectNodes.length === 0) return null;
    const now = computeHeroStatsWithLoadout(characterId, activeLoadout, heroLevel, state);
    const future = computeHeroStatsWithLoadout(characterId, activeLoadout, heroLevel, {
      unlockedNodes: advisorInspectNodes,
      resetCount: 0,
    });
    const futureAudit = computeHeroStatCapAudit(characterId, activeLoadout, heroLevel, {
      unlockedNodes: advisorInspectNodes,
      resetCount: 0,
    });
    return {
      now,
      future,
      overcapped: futureAudit.filter((e) => e.status === 'overcapped'),
    };
  }, [advisorInspectNodes, characterId, activeLoadout, heroLevel, state]);

  const visibleNodes = useMemo(
    () => CIRCUIT_NODES.filter((n) => (layer === 'tactical' ? Boolean(n.tactical) : !n.tactical)),
    [layer]
  );
  const posMap = layer === 'tactical' ? TACTICAL_NODE_POS : CORE_NODE_POS;

  const panToNode = (id: CircuitNodeId, targetLayer: 'core' | 'tactical') => {
    const map = targetLayer === 'tactical' ? TACTICAL_NODE_POS : CORE_NODE_POS;
    const pos = map[id];
    const targetZoom = targetLayer === 'core' ? 0.72 : 0.92;
    setLayer(targetLayer);
    setZoom(targetZoom);
    if (pos) {
      setPan({
        x: Math.max(-960, Math.min(960, Math.round((CENTER.x - pos.x) * targetZoom))),
        y: Math.max(-760, Math.min(760, Math.round((CENTER.y - pos.y) * targetZoom))),
      });
    } else {
      setPan({ x: 0, y: 0 });
    }
  };

  const focusNode = (id: CircuitNodeId) => {
    select(id);
    setSidebarTab('detail');
    setConfirmConsult(false);
    notify('');
    confirmClear(false);
  };

  const jumpToNode = (id: CircuitNodeId) => {
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) return;
    const targetLayer = def.tactical ? 'tactical' : 'core';
    panToNode(id, targetLayer);
    select(id);
    setSidebarTab('detail');
    notify('');
  };

  const switchLayer = (next: 'core' | 'tactical') => {
    setLayer(next);
    setPan({ x: 0, y: 0 });
    setZoom(next === 'core' ? 0.52 : 0.78);
    select(next === 'core' ? 'v_1' : 'c_1');
    if (sidebarTab === 'detail') setSidebarTab('detail');
    notify('');
    confirmClear(false);
  };

  const report = (result: { ok: boolean; reason?: string }, success = '') => {
    notify(result.ok ? success : result.reason ?? 'Không thể thực hiện.');
    confirmClear(false);
    setConfirmConsult(false);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-960, Math.min(960, dragRef.current.origX + dx)),
      y: Math.max(-760, Math.min(760, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((z) => Math.max(0.38, Math.min(1.45, Number((z + delta).toFixed(2)))));
  };

  const detail = CIRCUIT_AXIS_META[node.axis];
  const rootIds: CircuitNodeId[] = layer === 'core' ? ['v_1', 'o_1', 'b_1', 'g_1'] : ['a_1', 'c_1', 'p_1', 's_1'];

  return (
    <section
      className="cg"
      style={{ '--tint': accentHex, '--ink': detail.accentHex } as CSSProperties}
    >
      {/* ── TOP HEADER BAR ── */}
      <header className="cg-header">
        <button type="button" className="cg-back-btn" onClick={onClose} aria-label="Về kho tướng">
          <ArrowLeft size={18} />
          <span>KHO TƯỚNG</span>
        </button>

        <div className="cg-title-cluster">
          <strong className="font-display">BẢNG CHUYÊN MÔN HÓA</strong>
          <span className="cg-points-readout">
            {getCircuitSpentPoints(state)} / {CIRCUIT_MAX_POINTS} ĐIỂM
          </span>
        </div>

        <div className="cg-gate-status" data-unlocked={materialsUnlocked ? 'true' : 'false'}>
          {materialsUnlocked ? (
            <>
              <Check size={13} />
              <span>Đã mở rơi nguyên liệu</span>
            </>
          ) : (
            <>
              <Lock size={13} />
              <span>Mở rơi tại Map 5 Thường hoặc Hardcore Map 3+</span>
            </>
          )}
        </div>

        <div className="cg-wallet">
          <span className="cg-currency" title="Thạch Anh Hư Không">
            <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh" className="cg-mat-icon" />
            <strong>{circuitCores}</strong>
          </span>
          <span className="cg-currency" title="Hồng Ngọc Chiến Trận">
            <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc" className="cg-mat-icon" />
            <strong>{crimsonRubies}</strong>
          </span>
          <span
            className="cg-currency"
            title="Thẻ Mở Line Chuyên Môn Hóa (mở miễn phí cả tuyến nút tới nút chọn hoặc toàn bộ lộ trình)"
            style={{
              border: circuitLineTickets > 0 ? '1px solid rgba(250, 204, 21, 0.55)' : undefined,
              background: circuitLineTickets > 0 ? 'rgba(66, 32, 6, 0.55)' : undefined,
              padding: '2px 8px',
              borderRadius: '999px',
              color: circuitLineTickets > 0 ? '#fde047' : undefined,
            }}
          >
            <span>🎫</span>
            <strong>{circuitLineTickets}</strong>
          </span>
          <span className="cg-souls-text"><GoldAmount>{souls.toLocaleString('en-US')}</GoldAmount></span>
          <button
            type="button"
            className="cg-forge-btn"
            disabled={!materialsUnlocked || souls < forge}
            title={
              materialsUnlocked
                ? `Tinh luyện 1 Thạch Anh Hư Không bằng ${forge.toLocaleString('en-US')} Xu Vàng`
                : 'Cần mở Map 5 Thường hoặc Hardcore Map 3+ trước khi tinh luyện'
            }
            onClick={() => report(onForgeCore(), 'Đã tinh luyện +1 Thạch Anh Hư Không.')}
          >
            <Hammer size={14} />
            <span>Luyện +1</span>
            <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="" className="cg-mat-icon-xs" />
            <GoldAmount>{forge.toLocaleString('en-US')}</GoldAmount>
          </button>
        </div>
      </header>

      {/* ── MAIN INTERACTIVE RADIAL HEX CANVAS ── */}
      <main className="cg-stage-wrap">
        <nav className="cg-subnav">
          <div className="cg-layer-tabs">
            <button
              type="button"
              aria-pressed={layer === 'core'}
              onClick={() => switchLayer('core')}
            >
              NỀN TẢNG 4 NHÁNH · {budget.core}/{CIRCUIT_CORE_LIMIT}
            </button>
            <button
              type="button"
              aria-pressed={layer === 'tactical'}
              onClick={() => switchLayer('tactical')}
            >
              CHIẾN THUẬT & TRỢ THỦ · {budget.tactical}/{CIRCUIT_TACTIC_LIMIT}
            </button>
          </div>

          <div className="cg-canvas-controls">
            {(hasSavedBlueprint || advisorLines.length > 0) && (
              <button
                type="button"
                className={`cg-overlay-toggle ${showOverlay ? 'is-on' : ''}`}
                aria-pressed={showOverlay}
                title="Bật/tắt lớp phủ lộ trình gợi ý trên bản đồ 77 nút"
                onClick={() => setShowOverlay((v) => !v)}
              >
                {showOverlay ? <Eye size={13} /> : <EyeOff size={13} />}
                <span>Lớp phủ gợi ý</span>
              </button>
            )}
            <span className="cg-lib-count">
              Tiến độ {heroName}: <b>{library.length}/{CIRCUIT_NODES.length}</b> nút
            </span>
            <button
              type="button"
              className="cg-zoom-btn"
              title="Thu nhỏ"
              onClick={() => setZoom((z) => Math.max(0.38, Number((z - 0.1).toFixed(2))))}
            >
              <ZoomOut size={15} />
            </button>
            <span className="cg-zoom-val">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="cg-zoom-btn"
              title="Phóng to"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.1).toFixed(2))))}
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              className="cg-zoom-btn"
              title="Căn giữa bản đồ"
              onClick={() => {
                setPan({ x: 0, y: 0 });
                setZoom(layer === 'core' ? 0.52 : 0.78);
              }}
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </nav>

        <div
          className="cg-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
        >
          <div
            className="cg-board"
            style={{
              width: BOARD_W,
              height: BOARD_H,
              transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {/* SVG Circuit Conduits & Radial Rings */}
            <svg
              className="cg-svg"
              viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
              width={BOARD_W}
              height={BOARD_H}
              aria-hidden="true"
            >
              <defs>
                <filter id="cgGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Subtle geometric constellation rings */}
              <circle cx={CENTER.x} cy={CENTER.y} r="270" className="cg-ring" />
              <circle cx={CENTER.x} cy={CENTER.y} r="510" className="cg-ring cg-ring--dashed" />
              <circle cx={CENTER.x} cy={CENTER.y} r="740" className="cg-ring" />
              <circle cx={CENTER.x} cy={CENTER.y} r="960" className="cg-ring cg-ring--dashed" />

              {/* Center → Cardinal Branch Root Trunks */}
              {rootIds.map((rid) => {
                const pos = posMap[rid];
                if (!pos) return null;
                const def = CIRCUIT_NODE_BY_ID[rid];
                const color = CIRCUIT_AXIS_META[def.axis].accentHex;
                const lit = activeSet.has(rid);
                const rec = overlaySet.has(rid);
                return (
                  <g key={`root-${rid}`}>
                    {rec && (
                      <line
                        x1={CENTER.x}
                        y1={CENTER.y}
                        x2={pos.x}
                        y2={pos.y}
                        stroke="#facc15"
                        strokeWidth={lit ? 9 : 7}
                        strokeOpacity={0.55}
                        strokeDasharray={lit ? undefined : '10 6'}
                        filter="url(#cgGlow)"
                      />
                    )}
                    <line
                      x1={CENTER.x}
                      y1={CENTER.y}
                      x2={pos.x}
                      y2={pos.y}
                      stroke={color}
                      strokeWidth={lit ? 5 : 2.5}
                      strokeOpacity={lit ? 0.92 : 0.34}
                      filter={lit ? 'url(#cgGlow)' : undefined}
                    />
                  </g>
                );
              })}

              {/* Parent → Child Branch Circuit Conduits */}
              {visibleNodes.flatMap((n) => {
                const childPos = posMap[n.id];
                if (!childPos) return [];
                const color = CIRCUIT_AXIS_META[n.axis].accentHex;
                return parentsOf(n).map((pid) => {
                  const parentPos = posMap[pid];
                  if (!parentPos) return null;
                  const bothActive = activeSet.has(pid) && activeSet.has(n.id);
                  const bothRec = overlaySet.has(pid) && overlaySet.has(n.id);
                  const parentActive = activeSet.has(pid);
                  const d = buildCircuitPath(parentPos.x, parentPos.y, childPos.x, childPos.y);
                  return (
                    <g key={`${pid}-${n.id}`}>
                      {bothRec && (
                        <path
                          d={d}
                          fill="none"
                          stroke="#facc15"
                          strokeWidth={bothActive ? 8 : 6.5}
                          strokeOpacity={bothActive ? 0.45 : 0.72}
                          strokeDasharray={bothActive ? undefined : '10 6'}
                          filter="url(#cgGlow)"
                        />
                      )}
                      <path
                        d={d}
                        fill="none"
                        stroke={color}
                        strokeWidth={bothActive ? 4 : parentActive ? 2.4 : 1.5}
                        strokeOpacity={bothActive ? 0.95 : parentActive ? 0.55 : 0.24}
                        strokeDasharray={bothActive ? undefined : parentActive ? '8 4' : '4 5'}
                        filter={bothActive ? 'url(#cgGlow)' : undefined}
                      />
                    </g>
                  );
                });
              })}
            </svg>

            {/* Cardinal Axis Watermark Labels */}
            {layer === 'core' ? (
              <>
                <div className="cg-axis-tag cg-axis-tag--north" style={{ left: 1320, top: 815 }}>
                  <span style={{ color: '#f43f5e' }}>CHIẾN Ý</span>
                  <small>CÔNG PHÁ · 4 ĐÍCH</small>
                </div>
                <div className="cg-axis-tag cg-axis-tag--east" style={{ left: 1620, top: 1052 }}>
                  <span style={{ color: '#38bdf8' }}>HUYỀN THUẬT</span>
                  <small>KỸ NĂNG & PHÉP · 4 ĐÍCH</small>
                </div>
                <div className="cg-axis-tag cg-axis-tag--south" style={{ left: 1320, top: 1145 }}>
                  <span style={{ color: '#10b981' }}>BẤT KHUẤT</span>
                  <small>SINH TỒN · 4 ĐÍCH</small>
                </div>
                <div className="cg-axis-tag cg-axis-tag--west" style={{ left: 1020, top: 1052 }}>
                  <span style={{ color: '#f59e0b' }}>THÂN PHÁP</span>
                  <small>TỐC ĐỘ & CƠ ĐỘNG · 4 ĐÍCH</small>
                </div>
              </>
            ) : (
              <>
                <div className="cg-axis-tag" style={{ left: 1320, top: 815 }}>
                  <span style={{ color: '#38bdf8' }}>THÍCH ỨNG</span>
                  <small>KHÁNG THIÊN TAI</small>
                </div>
                <div className="cg-axis-tag" style={{ left: 980, top: 1052 }}>
                  <span style={{ color: '#facc15' }}>PHẢN KÍCH</span>
                  <small>NÉ & ĐỠ HOÀN HẢO</small>
                </div>
                <div className="cg-axis-tag" style={{ left: 1660, top: 1052 }}>
                  <span style={{ color: '#fb7185' }}>CHINH PHẠT</span>
                  <small>TINH ANH & BOSS</small>
                </div>
                <div className="cg-axis-tag" style={{ left: 1320, top: 1148 }}>
                  <span style={{ color: '#2dd4bf' }}>TRỢ THỦ · HỘ MỆNH</span>
                  <small>HỒI MÁU · KHIÊN · NL ĐỒNG ĐỘI</small>
                </div>
              </>
            )}

            {/* Central Hex Core Emblem */}
            <div className="cg-core-hub" style={{ left: CENTER.x, top: CENTER.y }}>
              <div className="cg-core-hex">
                <span className="cg-core-kicker">TRUNG TÂM</span>
                <strong className="font-display">LÕI MẠCH</strong>
                <em className="cg-core-pts">
                  {layer === 'core' ? `${budget.core}/${CIRCUIT_CORE_LIMIT}` : `${budget.tactical}/${CIRCUIT_TACTIC_LIMIT}`}
                </em>
              </div>
            </div>

            {/* Interactive Hex Nodes */}
            {visibleNodes.map((n) => {
              const pos = posMap[n.id];
              if (!pos) return null;
              const Icon = GLYPHS[n.id] ?? Sparkles;
              const on = activeSet.has(n.id);
              const owned = librarySet.has(n.id);
              const canPick = !on && canUnlockCircuitNode(state, n.id, circuitCores, crimsonRubies, souls, library).allowed;
              const axisColor = CIRCUIT_AXIS_META[n.axis].accentHex;
              const isSelected = n.id === node.id && sidebarTab === 'detail';
              const recOrder = overlayLayerOrder.get(n.id);
              const isRec = recOrder !== undefined;
              const tierClass = n.tier === 1 ? 'tier-root' : n.tier === 4 ? 'tier-apex' : `tier-${n.tier}`;
              return (
                <button
                  key={n.id}
                  type="button"
                  data-node={n.id}
                  aria-pressed={on}
                  title={`${n.name}${isRec ? ` [Gợi ý #${recOrder}]` : ''} · ${n.effectLines.join(' · ')}`}
                  onClick={() => focusNode(n.id)}
                  className={[
                    'cg-hex-node',
                    tierClass,
                    on ? 'is-active' : owned ? 'is-owned' : canPick ? 'is-ready' : 'is-locked',
                    isRec ? (on ? 'is-recommended is-recommended-done' : 'is-recommended') : '',
                    isSelected ? 'is-selected' : '',
                  ].join(' ')}
                  style={{ left: pos.x, top: pos.y, '--ink': axisColor } as CSSProperties}
                >
                  <span className="cg-hex-shell">
                    {isRec && <span className="cg-rec-order">#{recOrder}</span>}
                    <Icon strokeWidth={1.75} />
                    <b className="cg-hex-badge">{on ? <Check size={11} /> : n.pointCost}</b>
                  </span>
                  <small className="cg-hex-label">{getShortNodeLabel(n)}</small>
                  {n.subBranchLabel && n.tier === 2 && (
                    <span className="cg-hex-sub">{n.subBranchLabel}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="cg-map-hint">
            Kéo nền để di chuyển · Lăn chuột để thu phóng ·{' '}
            {layer === 'core'
              ? '4 nhánh Nền Tảng áp dụng cả PvE & PvP'
              : 'Nhánh Chiến Thuật PvE & Nhánh Trợ Thủ Hộ Mệnh (hỗ trợ Đồng Đội Solo / Co-op / 2v2)'}
          </div>
        </div>
      </main>

      {/* ── RIGHT INSPECTOR & CAP AUDIT DRAWER ── */}
      <aside className="cg-sidebar">
        <div
          className="cg-hero-banner"
          style={{
            backgroundImage: `linear-gradient(90deg,#0b111c 18%,rgba(11,17,28,0.45) 75%),url(${publicUrl(`assets/pvp-portraits/${characterId}.png`)})`,
          }}
        >
          <small>BỘ CHUYÊN MÔN</small>
          <strong className="font-display">{heroName}</strong>
        </div>

        <div className="cg-slots">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={(state.slot ?? 0) === i}
              onClick={() => report(onEditCircuit(characterId, i), `Đã chuyển sang Bộ ${i + 1}.`)}
            >
              Bộ {i + 1}
            </button>
          ))}
        </div>

        <div className="cg-mode-tabs">
          <button
            type="button"
            aria-pressed={sidebarTab === 'detail'}
            onClick={() => {
              setSidebarTab('detail');
              confirmClear(false);
              setConfirmConsult(false);
              notify('');
            }}
          >
            Chi tiết
          </button>
          <button
            type="button"
            aria-pressed={sidebarTab === 'summary'}
            onClick={() => {
              setSidebarTab('summary');
              confirmClear(false);
              setConfirmConsult(false);
              notify('');
            }}
          >
            Tổng hợp
          </button>
          <button
            type="button"
            aria-pressed={sidebarTab === 'advisor'}
            onClick={() => {
              setSidebarTab('advisor');
              if (advisor?.savedStyleId) setSelectedStyleId(advisor.savedStyleId);
              confirmClear(false);
              notify('');
            }}
          >
            <Compass size={13} />
            <span>Gợi Ý</span>
            {(hasSavedBlueprint || isContextStale) && (
              <span
                className={`cg-tab-dot ${isContextStale ? 'is-stale' : 'is-saved'}`}
                title={isContextStale ? 'Cấu hình đã đổi (Cấp/Đồ mới)' : 'Đã lưu lộ trình'}
              />
            )}
          </button>
        </div>

        <div className="cg-inspect">
          {advisorOpen ? (
            <div className="cg-advisor">
              {advisorLines.length === 0 && !hasSavedBlueprint ? (
                <div className="cg-advisor-empty">
                  <div className="cg-advisor-badge">
                    <Compass size={15} />
                    <span>CỐ VẤN CHUYÊN MÔN</span>
                  </div>
                  <h3>Phân tích 3 hướng build cho {heroName}</h3>
                  <p className="cg-hint">
                    Hệ thống đánh giá chất tướng, cấp <strong>Lv.{heroLevel}</strong>, trang bị &amp; ngọc đang mặc để
                    đề xuất <strong>3 lộ trình 24+5 điểm</strong> (Sát Thương Cực Hạn · Công Thủ Toàn Diện · Chiêu Thức/Cơ Động),
                    tối ưu chống tràn trần chỉ số.
                  </p>
                  {!materialsUnlocked && (
                    <div className="cg-advisor-warn">
                      <AlertTriangle size={14} />
                      <span>
                        Lưu ý: Tài khoản chưa mở rơi nguyên liệu (Map 5 Thường hoặc Hardcore Map 3+). Bạn vẫn có thể
                        mua lộ trình để định hướng sớm, nhưng chưa thể mở nút cho đến khi đạt mốc.
                      </span>
                    </div>
                  )}
                  <div className="cg-advisor-fee-row">
                    <span>Phí triển khai 3 lộ trình</span>
                    <strong className="cg-souls-text">
                      <GoldAmount>{CIRCUIT_ADVISOR_COST_SOULS.toLocaleString('en-US')}</GoldAmount>
                    </strong>
                  </div>
                  {confirmConsult ? (
                    <div className="cg-advisor-confirm">
                      <p>
                        Xác nhận trả <strong>{CIRCUIT_ADVISOR_COST_SOULS.toLocaleString('en-US')} Xu Vàng</strong> để phân
                        tích cho {heroName} (Lv.{heroLevel})?
                      </p>
                      <div className="cg-advisor-confirm-btns">
                        <button
                          type="button"
                          className="cg-apply"
                          disabled={souls < CIRCUIT_ADVISOR_COST_SOULS || !onConsultAdvisor}
                          onClick={() => {
                            if (!onConsultAdvisor) return;
                            const res = onConsultAdvisor(characterId);
                            report(res, 'Đã phân tích 3 lộ trình tối ưu. Hãy bấm chọn & lưu lộ trình chính!');
                            if (res.ok) setShowOverlay(true);
                          }}
                        >
                          Xác nhận trừ 1,000 Xu
                        </button>
                        <button
                          type="button"
                          className="cg-clear"
                          onClick={() => setConfirmConsult(false)}
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="cg-apply"
                      disabled={souls < CIRCUIT_ADVISOR_COST_SOULS || !onConsultAdvisor}
                      onClick={() => setConfirmConsult(true)}
                    >
                      PHÂN TÍCH BUILD · 1,000 Xu
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Context staleness / re-analyze bar */}
                  <div className={`cg-advisor-status ${isContextStale ? 'is-stale' : 'is-synced'}`}>
                    <div>
                      <strong>
                        {isContextStale ? 'Cấu hình đã đổi (Cấp/Đồ mới)' : `Khớp Lv.${advisor?.heroLevelAtAnalysis ?? heroLevel} & đồ hiện tại`}
                      </strong>
                      <small>
                        {isContextStale
                          ? 'Gợi ý bên dưới dựa trên bộ đồ/cấp cũ.'
                          : 'Bấm qua lại 3 hướng bên dưới để xem sáng trên bản đồ.'}
                      </small>
                    </div>
                    {!confirmConsult ? (
                      <button
                        type="button"
                        className="cg-reanalyze-btn"
                        disabled={souls < CIRCUIT_ADVISOR_COST_SOULS || !onConsultAdvisor}
                        onClick={() => setConfirmConsult(true)}
                      >
                        Tính lại · 1,000 Xu
                      </button>
                    ) : null}
                  </div>

                  {confirmConsult && (
                    <div className="cg-advisor-confirm">
                      {!materialsUnlocked && (
                        <small className="cg-advisor-inline-warn">
                          Tài khoản chưa mở rơi nguyên liệu (Map 5 Thường / Hardcore Map 3+).
                        </small>
                      )}
                      <p>
                        Trả <strong>{CIRCUIT_ADVISOR_COST_SOULS.toLocaleString('en-US')} Xu Vàng</strong> để phân tích
                        lại 3 hướng theo đồ &amp; cấp mới?
                      </p>
                      <div className="cg-advisor-confirm-btns">
                        <button
                          type="button"
                          className="cg-apply"
                          disabled={souls < CIRCUIT_ADVISOR_COST_SOULS || !onConsultAdvisor}
                          onClick={() => {
                            if (!onConsultAdvisor) return;
                            const res = onConsultAdvisor(characterId);
                            report(res, 'Đã cập nhật 3 lộ trình mới theo cấp & trang bị hiện tại.');
                            if (res.ok) setShowOverlay(true);
                          }}
                        >
                          Xác nhận · 1,000 Xu
                        </button>
                        <button type="button" className="cg-clear" onClick={() => setConfirmConsult(false)}>
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 3 Style Selector Cards */}
                  {advisorLines.length > 0 && (
                    <div className="cg-line-picker">
                      {advisorLines.map((line) => {
                        const isPicked = activePreviewLine?.styleId === line.styleId;
                        const isSaved = advisor?.savedStyleId === line.styleId;
                        return (
                          <button
                            key={line.styleId}
                            type="button"
                            className={`cg-line-btn ${isPicked ? 'is-picked' : ''} ${isSaved ? 'is-saved' : ''}`}
                            aria-pressed={isPicked}
                            onClick={() => {
                              setSelectedStyleId(line.styleId);
                              setShowOverlay(true);
                              notify('');
                            }}
                          >
                            <span className="cg-line-btn-head">
                              <strong>{line.title}</strong>
                              {isSaved && (
                                <em className="cg-saved-tag">
                                  <BookmarkCheck size={11} />
                                  ĐÃ LƯU
                                </em>
                              )}
                            </span>
                            <small>{line.subtitle}</small>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Selected Line Details */}
                  {activePreviewLine && (
                    <>
                      <div className="cg-advisor-progress">
                        <div className="cg-advisor-progress-head">
                          <span>
                            Đã sở hữu <b>{advisorMissingCost.ownedCount}/{advisorMissingCost.totalCount}</b>
                          </span>
                          <span>
                            Đang gắn <b>{advisorEquippedCount}/{advisorInspectNodes.length}</b>
                          </span>
                        </div>
                        <div className="cg-progress-track">
                          <div
                            className="cg-progress-fill"
                            style={{
                              width: `${advisorMissingCost.totalCount > 0 ? Math.round((advisorMissingCost.ownedCount / advisorMissingCost.totalCount) * 100) : 0}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="cg-effect-box">
                        {activePreviewLine.reasons.map((r) => (
                          <p key={r} className="cg-advisor-reason">• {r}</p>
                        ))}
                        <p className={activePreviewLine.tradeoffSummary.includes('Không có') ? 'cg-effect-pos' : 'cg-effect-neg'}>
                          {activePreviewLine.tradeoffSummary}
                        </p>
                      </div>

                      {advisorStatCompare && (
                        <div className="cg-advisor-stats">
                          <h4>Dự báo chỉ số (Hiện tại → Đủ lộ trình)</h4>
                          <div className="cg-compare-grid">
                            <span>ATK</span>
                            <strong>{advisorStatCompare.now.effectiveAtk} → {advisorStatCompare.future.effectiveAtk}</strong>
                            <span>Max HP</span>
                            <strong>{advisorStatCompare.now.maxHp} → {advisorStatCompare.future.maxHp}</strong>
                            <span>CRIT</span>
                            <strong>{Math.round(advisorStatCompare.now.critRate * 100)}% → {Math.round(advisorStatCompare.future.critRate * 100)}%</strong>
                            <span>CDR</span>
                            <strong>{Math.round(advisorStatCompare.now.cdrPct * 100)}% → {Math.round(advisorStatCompare.future.cdrPct * 100)}%</strong>
                            <span>Xuyên VL/GP</span>
                            <strong>
                              {Math.round(advisorStatCompare.now.armorPenPct * 100)}%/{Math.round(advisorStatCompare.now.magicPenPct * 100)}% →{' '}
                              {Math.round(advisorStatCompare.future.armorPenPct * 100)}%/{Math.round(advisorStatCompare.future.magicPenPct * 100)}%
                            </strong>
                            <span>Tốc Đánh</span>
                            <strong>{advisorStatCompare.now.attackSpeedMult.toFixed(2)}× → {advisorStatCompare.future.attackSpeedMult.toFixed(2)}×</strong>
                          </div>
                          {advisorStatCompare.overcapped.length > 0 && (
                            <p className="cg-advisor-inline-warn">
                              Còn dư trần: {advisorStatCompare.overcapped.map((e) => `${e.shortLabel} (${e.overcapText})`).join(', ')}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="cg-price-card">
                        <div className="cg-price-card-label">
                          {advisorMissingCost.missingCount > 0
                            ? `Nguyên liệu còn thiếu (${advisorMissingCost.missingCount} nút)`
                            : 'Đã sở hữu đủ toàn bộ nút của lộ trình!'}
                        </div>
                        {advisorMissingCost.missingCount > 0 && (
                          <div className="cg-price-row">
                            <span title="Thạch Anh Hư Không">
                              <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh" className="cg-mat-icon-sm" />
                              <b>{advisorMissingCost.cores}</b>
                            </span>
                            <span title="Hồng Ngọc Chiến Trận">
                              <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc" className="cg-mat-icon-sm" />
                              <b>{advisorMissingCost.rubies}</b>
                            </span>
                            <span className="cg-price-souls">
                              <GoldAmount>{advisorMissingCost.souls.toLocaleString('en-US')}</GoldAmount>
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="cg-advisor-chips">
                        <h4>Thứ tự ưu tiên nâng (bấm để tới nút)</h4>
                        <div className="cg-chip-list">
                          {activePreviewLine.nodes.map((nid, idx) => {
                            const nd = CIRCUIT_NODE_BY_ID[nid];
                            if (!nd) return null;
                            const isEq = activeSet.has(nid);
                            const isOw = librarySet.has(nid);
                            return (
                              <button
                                key={nid}
                                type="button"
                                className={`cg-node-chip ${isEq ? 'is-active' : isOw ? 'is-owned' : ''}`}
                                title={`${nd.name} (${nd.tactical ? 'PvE' : 'Nền Tảng'})`}
                                onClick={() => jumpToNode(nid)}
                              >
                                <span className="cg-chip-idx">#{idx + 1}</span>
                                <span>{getShortNodeLabel(nd)}</span>
                                {nd.tactical && <em>PvE</em>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          ) : summary ? (
            <>
              <h3>Tổng chỉ số Chuyên Môn</h3>
              {!active.length && <p className="cg-muted">Bộ này chưa kích hoạt nút nào.</p>}
              <div className="cg-mod-list">
                {summarizeCircuitMods(state).map((r) => (
                  <div key={r.label} className={`cg-mod-row ${r.negative ? 'negative' : ''}`}>
                    <span>{r.label}</span>
                    <strong>{r.value}</strong>
                  </div>
                ))}
                {active
                  .filter((id) => CIRCUIT_NODE_BY_ID[id]?.tactical)
                  .map((id) => (
                    <div key={id} className="cg-mod-row cg-mod-row--pve">
                      <span>PvE · {CIRCUIT_NODE_BY_ID[id].name}</span>
                      <small>{CIRCUIT_NODE_BY_ID[id].effectLines[0]}</small>
                    </div>
                  ))}
              </div>

              <div className="cg-cap-section">
                <h4>Kiểm toán trần chỉ số (Tướng + Đồ + Mạch)</h4>
                {overcappedNow.length === 0 ? (
                  <p className="cg-cap-clean">Chưa có chỉ số nào chạm trần hoặc bị dư.</p>
                ) : (
                  <div className="cg-cap-list">
                    {overcappedNow.map((entry) => (
                      <div key={entry.key} className={`cg-cap-row status-${entry.status}`}>
                        <span>{entry.label}</span>
                        <strong>
                          {entry.effectiveText} / {entry.capText}
                          {entry.status === 'overcapped' ? ` · Dư ${entry.overcapText}` : ' · Đạt trần'}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="cg-node-meta">
                <span style={{ color: detail.accentHex }}>{detail.shortLabel}</span>
                <span>Bậc {node.tier}</span>
                <span>{node.pointCost} điểm</span>
                <span>{equipped ? 'Đang gắn' : paid ? 'Đã sở hữu' : 'Chưa mở'}</span>
              </div>
              <h3>{getShortNodeLabel(node)}</h3>
              <div className="cg-effect-box">
                {node.effectLines.map((line) => (
                  <p key={line} className="cg-effect-pos">
                    {line}
                  </p>
                ))}
                {node.tradeoffLine && <p className="cg-effect-neg">{node.tradeoffLine}</p>}
              </div>

              {parentsOf(node).length > 0 && (
                <p className="cg-hint">
                  Yêu cầu:{' '}
                  {parentsOf(node)
                    .map((id) => getShortNodeLabel(CIRCUIT_NODE_BY_ID[id]))
                    .join(node.requiresAny ? ' hoặc ' : ' + ')}
                </p>
              )}

              {removed > 1 && (
                <p className="cg-effect-neg">Gỡ nút này sẽ tự gỡ kèm {removed - 1} nút phụ thuộc phía sau.</p>
              )}

              {/* Live Cap/Overcap Preview Warning */}
              {previewCapWarnings.length > 0 && (
                <div className="cg-cap-warn-box">
                  <div className="cg-cap-warn-title">
                    <AlertTriangle size={14} />
                    <span>Cảnh báo chạm trần chỉ số</span>
                  </div>
                  {previewCapWarnings.map((w) => (
                    <p key={w.key}>
                      {w.label}: <strong>{w.effectiveText} / {w.capText}</strong>
                      {w.status === 'overcapped' ? (
                        <span className="cg-overcap-tag"> (Dư {w.overcapText})</span>
                      ) : (
                        <span className="cg-atcap-tag"> (Đạt trần)</span>
                      )}
                    </p>
                  ))}
                </div>
              )}

              {!paid && (
                <div className="cg-price-card">
                  <div className="cg-price-row">
                    <span title="Thạch Anh Hư Không">
                      <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh" className="cg-mat-icon-sm" />
                      <b>{node.cost.cores}</b>
                    </span>
                    <span title="Hồng Ngọc Chiến Trận">
                      <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc" className="cg-mat-icon-sm" />
                      <b>{node.cost.rubies}</b>
                    </span>
                    <span className="cg-price-souls"><GoldAmount>{node.cost.souls.toLocaleString('en-US')}</GoldAmount></span>
                  </div>
                  <small>
                    Mở khóa riêng cho {heroName} (đổi/gắn lại miễn phí giữa 3 bộ của tướng này). Kiếm tài nguyên sau khi mở Map 5 Thường hoặc Hardcore Map 3+.
                  </small>
                </div>
              )}

              {!equipped && !allowed.allowed && <p className="cg-block-reason">{allowed.reason}</p>}
            </>
          )}

          {notice && (
            <p className="cg-status-msg" role="status">
              {notice}
            </p>
          )}
        </div>

        <div className="cg-actions">
          {advisorOpen && activePreviewLine && (
            <>
              <button
                type="button"
                className="cg-apply"
                disabled={advisor?.savedStyleId === activePreviewLine.styleId || !onSaveBlueprint}
                onClick={() => {
                  if (!onSaveBlueprint) return;
                  report(
                    onSaveBlueprint(characterId, activePreviewLine.styleId),
                    `Đã lưu "${activePreviewLine.title}" làm Lộ Trình Chính cho ${heroName}.`
                  );
                }}
              >
                <BookmarkCheck size={15} />
                <span>
                  {advisor?.savedStyleId === activePreviewLine.styleId
                    ? 'ĐÃ LƯU LỘ TRÌNH CHÍNH'
                    : 'LƯU LỘ TRÌNH CHÍNH'}
                </span>
              </button>
              <button
                type="button"
                className="cg-quick-apply"
                disabled={advisorQuickApplyNodes.length === 0 || !onApplyBlueprintOwned}
                title="Thay thế sạch Bộ hiện tại bằng đúng các nút đã sở hữu hợp lệ thuộc lộ trình này"
                onClick={() => {
                  if (!onApplyBlueprintOwned) return;
                  const res = onApplyBlueprintOwned(characterId, activePreviewLine.styleId);
                  report(
                    res,
                    `Đã gắn nhanh ${res.appliedCount}/${res.totalCount} nút đã sở hữu vào Bộ ${(state.slot ?? 0) + 1}.`
                  );
                }}
              >
                <Sparkles size={14} />
                <span>
                  Gắn nhanh đã sở hữu ({advisorQuickApplyNodes.length}/{advisorInspectNodes.length})
                </span>
              </button>
              {advisorNextNode && (
                <button
                  type="button"
                  className="cg-clear"
                  onClick={() => jumpToNode(advisorNextNode.nodeId)}
                >
                  <Navigation size={13} />
                  <span>
                    Đi tới nút kế tiếp: {getShortNodeLabel(CIRCUIT_NODE_BY_ID[advisorNextNode.nodeId])}
                  </span>
                </button>
              )}
              {advisorMissingCost.missingCount > 0 && circuitLineTickets > 0 && onUseLineTicket && (
                <button
                  type="button"
                  className="cg-quick-apply"
                  style={{ borderColor: '#facc15', color: '#fef08a', background: 'linear-gradient(90deg,#422006,#713f12)' }}
                  onClick={() => {
                    const res = onUseLineTicket(characterId, activePreviewLine.nodes);
                    report(
                      res,
                      `Đã dùng 1 Thẻ Mở Line! Mở ${res.unlockedCount} nút mới (gắn ${res.equippedCount} nút vào Bộ ${(state.slot ?? 0) + 1}).`
                    );
                  }}
                >
                  <Sparkles size={14} />
                  <span>Dùng 1 Thẻ Mở Line ({circuitLineTickets}) — Mở lộ trình</span>
                </button>
              )}
            </>
          )}
          {!summary && !advisorOpen && (
            <>
              <button
                type="button"
                className="cg-apply"
                disabled={!equipped && !allowed.allowed}
                onClick={() =>
                  report(
                    equipped ? onEditCircuit(characterId, node.id) : onUnlockNode(characterId, node.id),
                    equipped ? `Đã gỡ ${getShortNodeLabel(node)}.` : `Đã gắn ${getShortNodeLabel(node)}.`
                  )
                }
              >
                {equipped ? 'GỠ KHỎI BỘ' : paid ? 'GẮN VÀO BỘ' : 'MỞ KHÓA & GẮN'}
              </button>
              {!paid && circuitLineTickets > 0 && onUseLineTicket && (() => {
                const linePath = resolveCircuitNodeLinePath(node.id);
                const missingOnLine = linePath.filter((nid) => !librarySet.has(nid));
                if (missingOnLine.length === 0) return null;
                return (
                  <button
                    type="button"
                    className="cg-quick-apply"
                    style={{ borderColor: '#facc15', color: '#fef08a', background: 'linear-gradient(90deg,#422006,#713f12)' }}
                    onClick={() => {
                      const res = onUseLineTicket(characterId, [node.id]);
                      report(
                        res,
                        `Đã dùng 1 Thẻ Mở Line! Mở ${res.unlockedCount} nút tuyến tới ${getShortNodeLabel(node)}.`
                      );
                    }}
                  >
                    <Sparkles size={14} />
                    <span>Dùng 1 Thẻ Mở Line ({missingOnLine.length} nút)</span>
                  </button>
                );
              })()}
            </>
          )}
          {!advisorOpen && (
            <button
              type="button"
              className="cg-clear"
              disabled={!active.length}
              onClick={() =>
                clearing
                  ? report(onEditCircuit(characterId, 'clear'), 'Đã gỡ toàn bộ nút khỏi bộ hiện tại.')
                  : confirmClear(true)
              }
            >
              <RotateCcw size={14} />
              <span>{clearing ? 'Xác nhận gỡ toàn bộ bộ này' : 'Đặt lại bộ hiện tại'}</span>
            </button>
          )}
        </div>
      </aside>
    </section>
  );
}
