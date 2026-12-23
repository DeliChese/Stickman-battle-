import { GoldAmount } from './GoldAmount';
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Anchor,
  ArrowLeft,
  Check,
  ChevronsRight,
  Crosshair,
  Crown,
  Droplets,
  Flame,
  Footprints,
  Gem,
  Hammer,
  Heart,
  HeartPulse,
  Lock,
  Maximize2,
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
  CircuitNodeDefinition,
  CircuitNodeId,
  HeroCircuitState,
  SPECIALIZATION_MATERIAL_ASSETS,
  canUnlockCircuitNode,
  circuitBudget,
  computeCircuitModifiers,
  getCircuitForgeCost,
  getCircuitSpentPoints,
  sanitizeHeroCircuitState,
} from '../game/features/heroCircuitGrid';
import { computeHeroStatCapAudit } from '../game/features/gearEngine';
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
  materialsUnlocked?: boolean;
  heroLevel?: number;
  activeLoadout?: HeroLoadout | null;
  circuitState: HeroCircuitState;
  onUnlockNode: (heroId: CharacterId, nodeId: CircuitNodeId) => { ok: boolean; reason?: string };
  library: CircuitNodeId[];
  onEditCircuit: (heroId: CharacterId, action: CircuitNodeId | number | 'clear') => { ok: boolean; reason?: string };
  onForgeCore: () => { ok: boolean; cost: number; reason?: string };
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
  a_2a: { x: 1050, y: 530 },
  a_2b: { x: 1590, y: 530 },
  // Phản Kích (Bottom-Left)
  c_1: { x: 1040, y: 1140 },
  c_2a: { x: 790, y: 1030 },
  c_2b: { x: 880, y: 1340 },
  // Chinh Phạt (Bottom-Right)
  p_1: { x: 1600, y: 1140 },
  p_2a: { x: 1850, y: 1030 },
  p_2b: { x: 1760, y: 1340 },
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
  materialsUnlocked = false,
  heroLevel = 1,
  activeLoadout = null,
  circuitState: state,
  library,
  onUnlockNode,
  onEditCircuit,
  onForgeCore,
  onClose,
}: CircuitGridPanelProps) {
  const [layer, setLayer] = useState<'core' | 'tactical'>('core');
  const [selection, select] = useState<CircuitNodeId>('v_1');
  const [summary, showSummary] = useState(false);
  const [notice, notify] = useState('');
  const [clearing, confirmClear] = useState(false);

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

  const visibleNodes = useMemo(
    () => CIRCUIT_NODES.filter((n) => (layer === 'tactical' ? Boolean(n.tactical) : !n.tactical)),
    [layer]
  );
  const posMap = layer === 'tactical' ? TACTICAL_NODE_POS : CORE_NODE_POS;

  const focusNode = (id: CircuitNodeId) => {
    select(id);
    showSummary(false);
    notify('');
    confirmClear(false);
  };

  const switchLayer = (next: 'core' | 'tactical') => {
    setLayer(next);
    setPan({ x: 0, y: 0 });
    setZoom(next === 'core' ? 0.52 : 0.78);
    select(next === 'core' ? 'v_1' : 'c_1');
    showSummary(false);
    notify('');
    confirmClear(false);
  };

  const report = (result: { ok: boolean; reason?: string }, success = '') => {
    notify(result.ok ? success : result.reason ?? 'Không thể thực hiện.');
    confirmClear(false);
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
  const rootIds: CircuitNodeId[] = layer === 'core' ? ['v_1', 'o_1', 'b_1', 'g_1'] : ['a_1', 'c_1', 'p_1'];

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
              CHIẾN THUẬT PvE · {budget.tactical}/{CIRCUIT_TACTIC_LIMIT}
            </button>
          </div>

          <div className="cg-canvas-controls">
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
                return (
                  <g key={`root-${rid}`}>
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
                  const parentActive = activeSet.has(pid);
                  const d = buildCircuitPath(parentPos.x, parentPos.y, childPos.x, childPos.y);
                  return (
                    <path
                      key={`${pid}-${n.id}`}
                      d={d}
                      fill="none"
                      stroke={color}
                      strokeWidth={bothActive ? 4 : parentActive ? 2.4 : 1.5}
                      strokeOpacity={bothActive ? 0.95 : parentActive ? 0.55 : 0.24}
                      strokeDasharray={bothActive ? undefined : parentActive ? '8 4' : '4 5'}
                      filter={bothActive ? 'url(#cgGlow)' : undefined}
                    />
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
                <div className="cg-axis-tag" style={{ left: 1040, top: 1235 }}>
                  <span style={{ color: '#facc15' }}>PHẢN KÍCH</span>
                  <small>NÉ & ĐỠ HOÀN HẢO</small>
                </div>
                <div className="cg-axis-tag" style={{ left: 1600, top: 1235 }}>
                  <span style={{ color: '#fb7185' }}>CHINH PHẠT</span>
                  <small>TINH ANH & BOSS</small>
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
              const isSelected = n.id === node.id && !summary;
              const tierClass = n.tier === 1 ? 'tier-root' : n.tier === 4 ? 'tier-apex' : `tier-${n.tier}`;
              return (
                <button
                  key={n.id}
                  type="button"
                  data-node={n.id}
                  aria-pressed={on}
                  title={`${n.name} · ${n.effectLines.join(' · ')}`}
                  onClick={() => focusNode(n.id)}
                  className={[
                    'cg-hex-node',
                    tierClass,
                    on ? 'is-active' : owned ? 'is-owned' : canPick ? 'is-ready' : 'is-locked',
                    isSelected ? 'is-selected' : '',
                  ].join(' ')}
                  style={{ left: pos.x, top: pos.y, '--ink': axisColor } as CSSProperties}
                >
                  <span className="cg-hex-shell">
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
              : 'Nhánh Chiến Thuật chỉ kích hoạt trong PvE (sét Tháp Hư Không giữ nguyên)'}
          </div>
        </div>
      </main>

      {/* ── RIGHT INSPECTOR & CAP AUDIT DRAWER ── */}
      <aside className="cg-sidebar">
        <div
          className="cg-hero-banner"
          style={{
            backgroundImage: `linear-gradient(90deg,#0b111c 18%,rgba(11,17,28,0.45) 75%),url(/assets/pvp-portraits/${characterId}.png)`,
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
          <button
            type="button"
            aria-pressed={summary}
            onClick={() => {
              showSummary(!summary);
              confirmClear(false);
              notify('');
            }}
          >
            {summary ? 'Chi tiết' : 'Tổng hợp'}
          </button>
        </div>

        <div className="cg-inspect">
          {summary ? (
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
          {!summary && (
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
          )}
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
        </div>
      </aside>
    </section>
  );
}
