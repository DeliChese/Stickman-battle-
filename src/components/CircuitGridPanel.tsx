import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Compass, Gem, Hammer, Lock, RotateCcw, Sparkles } from 'lucide-react';
import {
  CIRCUIT_AXIS_META,
  CIRCUIT_AXIS_ORDER,
  CIRCUIT_MAX_POINTS,
  CIRCUIT_NODES,
  CIRCUIT_NODE_BY_ID,
  CircuitNodeDefinition,
  CircuitNodeId,
  HeroCircuitState,
  canUnlockCircuitNode,
  computeCircuitModifiers,
  getCircuitForgeCost,
  getCircuitResetCost,
  getCircuitSpentPoints,
} from '../game/features/heroCircuitGrid';
import { CharacterId } from '../game/types';

interface CircuitGridPanelProps {
  characterId: CharacterId;
  heroName: string;
  accentHex: string;
  souls: number;
  circuitCores: number;
  crimsonRubies: number;
  circuitForges: number;
  circuitState: HeroCircuitState;
  onUnlockNode: (heroId: CharacterId, nodeId: CircuitNodeId) => { ok: boolean; reason?: string };
  onResetCircuit: (heroId: CharacterId) => { ok: boolean; reason?: string };
  onForgeCore: () => { ok: boolean; cost: number; reason?: string };
  onClose: () => void;
}

const CENTER = { x: 380, y: 280 };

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
  return rows;
}

function getEdgeSources(node: CircuitNodeDefinition): { id: CircuitNodeId | 'center'; bridge?: boolean; any?: boolean }[] {
  if (node.requiresAll && node.requiresAll.length > 0) {
    return node.requiresAll.map((id) => ({ id, bridge: true }));
  }
  if (node.requiresAny && node.requiresAny.length > 0) {
    return node.requiresAny.map((id) => ({ id, any: true }));
  }
  if (node.requires) {
    return [{ id: node.requires }];
  }
  return [{ id: 'center' }];
}

function getShortNodeLabel(node: CircuitNodeDefinition): string {
  return node.name
    .replace(/^Đỉnh Chiến Ý:\s*/, '')
    .replace(/^Đỉnh Bất Khuất:\s*/, '')
    .replace(/^Đỉnh Huyền Thuật:\s*/, '')
    .replace(/^Cầu\s*/, 'Cầu ');
}

export function CircuitGridPanel({
  characterId,
  heroName,
  accentHex,
  souls,
  circuitCores,
  crimsonRubies,
  circuitForges,
  circuitState,
  onUnlockNode,
  onResetCircuit,
  onForgeCore,
  onClose,
}: CircuitGridPanelProps) {
  const [selectedId, setSelectedId] = useState<CircuitNodeId>('v_1');
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [hoveredId, setHoveredId] = useState<CircuitNodeId | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const ownedSet = useMemo(() => new Set(circuitState.unlockedNodes), [circuitState.unlockedNodes]);
  const spentPoints = useMemo(() => getCircuitSpentPoints(circuitState), [circuitState]);
  const forgeCost = useMemo(() => getCircuitForgeCost(circuitForges), [circuitForges]);
  const resetCost = useMemo(() => getCircuitResetCost(circuitState.resetCount), [circuitState.resetCount]);
  const modSummary = useMemo(() => summarizeCircuitMods(circuitState), [circuitState]);

  const selectedNode = CIRCUIT_NODE_BY_ID[selectedId];
  const selectedAxis = CIRCUIT_AXIS_META[selectedNode.axis];
  const unlockCheck = canUnlockCircuitNode(circuitState, selectedId, circuitCores, crimsonRubies, souls);

  const handleUnlock = () => {
    const res = onUnlockNode(characterId, selectedId);
    if (res.ok) {
      setFeedback({ text: `Đã kích hoạt ${selectedNode.name}.`, tone: 'ok' });
    } else {
      setFeedback({ text: res.reason ?? 'Không thể kích hoạt nút chuyên môn.', tone: 'err' });
    }
  };

  const handleForge = () => {
    const res = onForgeCore();
    if (res.ok) {
      setFeedback({
        text: `Đã tinh luyện +1 Thạch Anh Hư Không (-${res.cost.toLocaleString('en-US')} Souls).`,
        tone: 'ok',
      });
    } else {
      setFeedback({ text: res.reason ?? 'Không đủ Souls để tinh luyện.', tone: 'err' });
    }
  };

  const handleReset = () => {
    const res = onResetCircuit(characterId);
    if (res.ok) {
      setConfirmReset(false);
      setFeedback({
        text: 'Đã tái thiết lập toàn bộ Sơ Đồ Chuyên Môn Hóa (không hoàn tài nguyên cũ).',
        tone: 'ok',
      });
    } else {
      setFeedback({ text: res.reason ?? 'Không thể tái thiết lập sơ đồ.', tone: 'err' });
    }
  };

  const canAffordReset =
    circuitState.unlockedNodes.length > 0 &&
    circuitCores >= resetCost.cores &&
    crimsonRubies >= resetCost.rubies &&
    souls >= resetCost.souls;

  const hasReqMet = (node: CircuitNodeDefinition): boolean => {
    if (node.requires && !ownedSet.has(node.requires)) return false;
    if (node.requiresAll && !node.requiresAll.every((req) => ownedSet.has(req))) return false;
    if (node.requiresAny && !node.requiresAny.some((req) => ownedSet.has(req))) return false;
    return true;
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.45fr) minmax(270px, 0.85fr)',
        gap: '14px',
        height: '100%',
        minHeight: 0,
        padding: '14px 16px',
        color: '#f8fafc',
        pointerEvents: 'auto',
      }}
    >
      {/* Left: 3-Axis 21-Node Specialization Radial Web */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          background: 'rgba(10, 14, 24, 0.88)',
          border: '1px solid rgba(148, 163, 184, 0.24)',
          borderRadius: '14px',
          padding: '12px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '6px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={19} color={accentHex} />
            <div>
              <div className="font-display" style={{ fontSize: '14.5px', letterSpacing: '0.06em' }}>
                SƠ ĐỒ CHUYÊN MÔN HÓA · {heroName}
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                Dùng chung 25 tướng · <strong style={{ color: '#e2e8f0' }}>Mỗi tướng nâng riêng từ 0/{CIRCUIT_MAX_POINTS}</strong> · 3 nhánh chính + 3 cầu lai
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span
              className="font-display"
              title="Thạch Anh Hư Không — rơi từ Map 5+, Map 6–8, Hardcore, hoặc tinh luyện bằng Souls"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 9px',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                fontSize: '11.5px',
                color: '#7dd3fc',
              }}
            >
              <Gem size={12} /> Thạch Anh: <strong>{circuitCores}</strong>
            </span>
            <span
              className="font-display"
              title="Hồng Ngọc Chiến Trận — CHỈ rơi từ Map 5+, Map 6–8, hoặc chế độ Hardcore"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 9px',
                borderRadius: '999px',
                background: 'rgba(244, 63, 94, 0.14)',
                border: '1px solid rgba(251, 113, 133, 0.5)',
                fontSize: '11.5px',
                color: '#fda4af',
              }}
            >
              <Gem size={12} /> Hồng Ngọc: <strong>{crimsonRubies}</strong>
            </span>
            <button
              type="button"
              onClick={handleForge}
              disabled={souls < forgeCost}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '5px 9px',
                borderRadius: '8px',
                border: '1px solid rgba(251, 191, 36, 0.5)',
                background: souls >= forgeCost ? 'rgba(251, 191, 36, 0.16)' : 'rgba(30, 41, 59, 0.5)',
                color: souls >= forgeCost ? '#fde68a' : '#64748b',
                fontSize: '11px',
                fontWeight: 700,
                cursor: souls >= forgeCost ? 'pointer' : 'not-allowed',
              }}
              title="Tinh luyện +1 Thạch Anh Hư Không (Hồng Ngọc vẫn chỉ kiếm được từ Map 5+ hoặc Hardcore)"
            >
              <Hammer size={12} /> +1 Thạch Anh ({forgeCost.toLocaleString('en-US')})
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                background: 'rgba(30, 41, 59, 0.85)',
                color: '#e2e8f0',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Đóng (ESC)
            </button>
          </div>
        </div>

        {circuitCores === 0 && crimsonRubies === 0 && (
          <div
            style={{
              marginBottom: '6px',
              padding: '6px 10px',
              borderRadius: '8px',
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(251, 113, 133, 0.36)',
              color: '#fecdd3',
              fontSize: '11px',
              fontWeight: 600,
            }}
          >
            Kiếm Thạch Anh &amp; Hồng Ngọc tại <strong>Chiến Dịch Map 5+</strong>, <strong>Map Mở Rộng 6–8</strong>, hoặc bất kỳ Map nào ở chế độ <strong>HARDCORE</strong> (Đột Kích Hồi 2–3 · Boss Rush · Survival Wave 6+).
          </div>
        )}

        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg
            viewBox="0 0 760 560"
            style={{ width: '100%', height: '100%', maxHeight: '510px', pointerEvents: 'auto' }}
            aria-label="Sơ đồ chuyên môn hóa 3 nhánh"
          >
            {/* Guide Rings */}
            <circle cx={CENTER.x} cy={CENTER.y} r={82} fill="none" stroke="#475569" strokeOpacity="0.28" strokeDasharray="4 6" />
            <circle cx={CENTER.x} cy={CENTER.y} r={148} fill="none" stroke="#475569" strokeOpacity="0.22" strokeDasharray="4 8" />
            <circle cx={CENTER.x} cy={CENTER.y} r={220} fill="none" stroke="#475569" strokeOpacity="0.16" />

            {/* Axis Labels */}
            {CIRCUIT_AXIS_ORDER.map((axisId) => {
              const axis = CIRCUIT_AXIS_META[axisId];
              const pos =
                axisId === 'vanguard'
                  ? { x: 380, y: 16 }
                  : axisId === 'bastion'
                  ? { x: 632, y: 500 }
                  : { x: 128, y: 500 };
              return (
                <text
                  key={axisId}
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  fill={axis.accentHex}
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="1.2"
                >
                  {axis.label}
                </text>
              );
            })}

            {/* Edges */}
            {CIRCUIT_NODES.flatMap((node) => {
              const sources = getEdgeSources(node);
              const active = ownedSet.has(node.id);
              const blocked = Boolean(node.exclusiveWith && ownedSet.has(node.exclusiveWith));
              const axisColor = node.isBridge ? '#fbbf24' : CIRCUIT_AXIS_META[node.axis].accentHex;
              return sources.map((src) => {
                const from = src.id === 'center' ? CENTER : CIRCUIT_NODE_BY_ID[src.id].svgPos;
                const to = node.svgPos;
                const edgeActive = active && (src.id === 'center' || ownedSet.has(src.id));
                return (
                  <line
                    key={`edge-${src.id}-${node.id}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={edgeActive ? axisColor : blocked ? '#334155' : src.bridge ? '#a16207' : '#64748b'}
                    strokeWidth={edgeActive ? 3.5 : src.bridge ? 1.8 : 2}
                    strokeOpacity={edgeActive ? 0.95 : blocked ? 0.22 : src.any ? 0.4 : 0.48}
                    strokeDasharray={edgeActive ? undefined : src.bridge ? '3 5' : '5 5'}
                  />
                );
              });
            })}

            {/* Central Core */}
            <g>
              <circle
                cx={CENTER.x}
                cy={CENTER.y}
                r={36}
                fill="rgba(15, 23, 42, 0.96)"
                stroke={accentHex}
                strokeWidth={2.5}
              />
              <text
                x={CENTER.x}
                y={CENTER.y - 3}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="14"
                fontWeight="800"
              >
                {spentPoints}/{CIRCUIT_MAX_POINTS}
              </text>
              <text
                x={CENTER.x}
                y={CENTER.y + 13}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9"
                fontWeight="700"
              >
                ĐIỂM
              </text>
            </g>

            {/* 21 Nodes */}
            {CIRCUIT_NODES.map((node) => {
              const axis = CIRCUIT_AXIS_META[node.axis];
              const isOwned = ownedSet.has(node.id);
              const isSelected = selectedId === node.id;
              const isHovered = hoveredId === node.id;
              const isBlocked = Boolean(node.exclusiveWith && ownedSet.has(node.exclusiveWith));
              const reqMet = hasReqMet(node);
              const isOverCap = !isOwned && spentPoints + node.pointCost > CIRCUIT_MAX_POINTS;
              const strokeAccent = node.isBridge ? '#fbbf24' : axis.accentHex;
              const r = node.tier === 4 ? 26 : node.tier === 3 ? 22 : 19;

              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.name} (${node.pointCost} điểm)`}
                  pointerEvents="all"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                  onClick={() => {
                    setSelectedId(node.id);
                    setFeedback(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                      setFeedback(null);
                    }
                  }}
                >
                  {(isSelected || isHovered) && (
                    <circle
                      cx={node.svgPos.x}
                      cy={node.svgPos.y}
                      r={r + (isSelected ? 6 : 4)}
                      fill="none"
                      stroke={isSelected ? '#fde047' : strokeAccent}
                      strokeWidth={isSelected ? 2.4 : 1.5}
                      strokeOpacity={isSelected ? 0.95 : 0.7}
                    />
                  )}
                  <circle
                    cx={node.svgPos.x}
                    cy={node.svgPos.y}
                    r={r}
                    fill={
                      isOwned
                        ? strokeAccent
                        : isBlocked
                        ? 'rgba(15, 23, 42, 0.5)'
                        : reqMet && !isOverCap
                        ? 'rgba(30, 41, 59, 0.96)'
                        : 'rgba(15, 23, 42, 0.88)'
                    }
                    fillOpacity={isOwned ? 0.36 : 0.95}
                    stroke={isOwned ? strokeAccent : isBlocked ? '#475569' : reqMet ? strokeAccent : '#475569'}
                    strokeWidth={isOwned ? 3 : node.isBridge ? 2 : 1.8}
                    strokeOpacity={isBlocked ? 0.32 : 0.95}
                  />
                  <text
                    x={node.svgPos.x}
                    y={node.svgPos.y - 2}
                    textAnchor="middle"
                    fill={isBlocked ? '#475569' : '#f8fafc'}
                    fontSize={node.tier === 4 ? '10.5' : '9.5'}
                    fontWeight="800"
                    pointerEvents="none"
                  >
                    {node.isBridge ? 'LAI' : node.tier === 4 ? 'ĐỈNH' : node.tier === 3 ? node.branch?.toUpperCase() : `B${node.tier}`}
                  </text>
                  <text
                    x={node.svgPos.x}
                    y={node.svgPos.y + 10}
                    textAnchor="middle"
                    fill={isOwned ? '#fef08a' : '#94a3b8'}
                    fontSize="8.5"
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {isOwned ? 'ĐÃ MỞ' : `${node.pointCost}đ`}
                  </text>
                  <text
                    x={node.svgPos.x}
                    y={node.svgPos.y + r + 12}
                    textAnchor="middle"
                    fill={isBlocked ? '#64748b' : '#cbd5e1'}
                    fontSize="8.8"
                    fontWeight="600"
                    pointerEvents="none"
                  >
                    {getShortNodeLabel(node)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Right: Node Inspector, Active Summary & Non-Refundable Reset */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          minHeight: 0,
          overflowY: 'auto',
          background: 'rgba(10, 14, 24, 0.9)',
          border: '1px solid rgba(148, 163, 184, 0.24)',
          borderRadius: '14px',
          padding: '14px',
        }}
      >
        <div
          style={{
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            paddingBottom: '10px',
          }}
        >
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              color: selectedNode.isBridge ? '#fbbf24' : selectedAxis.accentHex,
              letterSpacing: '0.08em',
            }}
          >
            {selectedNode.isBridge ? 'CẦU LAI LIÊN NHÁNH' : selectedAxis.label} · BẬC {selectedNode.tier} · {selectedNode.pointCost} ĐIỂM
          </div>
          <div className="font-display" style={{ fontSize: '17px', marginTop: '2px' }}>
            {selectedNode.name}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
            {selectedNode.isBridge
              ? 'Kết hợp 2 nhánh gốc để mở lối chơi lai linh hoạt.'
              : selectedAxis.desc}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          {selectedNode.effectLines.map((line) => (
            <div
              key={line}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: '#86efac',
                fontWeight: 600,
              }}
            >
              <Sparkles size={13} color="#4ade80" /> {line}
            </div>
          ))}
          {selectedNode.tradeoffLine && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: '#fca5a5',
                fontWeight: 700,
                marginTop: '2px',
              }}
            >
              <AlertTriangle size={13} color="#f87171" /> {selectedNode.tradeoffLine}
            </div>
          )}
        </div>

        <div
          style={{
            padding: '9px 10px',
            borderRadius: '10px',
            background: 'rgba(15, 23, 42, 0.78)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            fontSize: '12px',
          }}
        >
          <div style={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px' }}>Chi phí kết hợp để kích hoạt</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontWeight: 700 }}>
            <span style={{ color: circuitCores >= selectedNode.cost.cores ? '#7dd3fc' : '#f87171' }}>
              {selectedNode.cost.cores} Thạch Anh
            </span>
            <span style={{ color: crimsonRubies >= selectedNode.cost.rubies ? '#fda4af' : '#f87171' }}>
              {selectedNode.cost.rubies} Hồng Ngọc
            </span>
            <span style={{ color: souls >= selectedNode.cost.souls ? '#fde68a' : '#f87171' }}>
              {selectedNode.cost.souls.toLocaleString('en-US')} Souls
            </span>
          </div>
        </div>

        {ownedSet.has(selectedId) ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '9px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.16)',
              border: '1px solid rgba(16, 185, 129, 0.5)',
              color: '#6ee7b7',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            <Check size={15} /> ĐÃ KÍCH HOẠT
          </div>
        ) : (
          <button
            type="button"
            disabled={!unlockCheck.allowed}
            onClick={handleUnlock}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '10px',
              borderRadius: '10px',
              border: `1px solid ${unlockCheck.allowed ? (selectedNode.isBridge ? '#fbbf24' : selectedAxis.accentHex) : 'rgba(148,163,184,0.22)'}`,
              background: unlockCheck.allowed
                ? `${selectedNode.isBridge ? '#fbbf24' : selectedAxis.accentHex}2a`
                : 'rgba(30, 41, 59, 0.5)',
              color: unlockCheck.allowed ? '#f8fafc' : '#94a3b8',
              fontWeight: 800,
              fontSize: '11.5px',
              cursor: unlockCheck.allowed ? 'pointer' : 'not-allowed',
              textAlign: 'center',
            }}
          >
            {!unlockCheck.allowed && <Lock size={14} />}
            {unlockCheck.allowed ? 'KÍCH HOẠT NÚT CHUYÊN MÔN' : unlockCheck.reason}
          </button>
        )}

        {feedback && (
          <div
            style={{
              padding: '7px 10px',
              borderRadius: '8px',
              fontSize: '11px',
              fontWeight: 600,
              color: feedback.tone === 'ok' ? '#86efac' : '#fca5a5',
              background: feedback.tone === 'ok' ? 'rgba(22, 101, 52, 0.35)' : 'rgba(127, 29, 29, 0.35)',
              border: `1px solid ${feedback.tone === 'ok' ? 'rgba(74,222,128,0.4)' : 'rgba(248,113,113,0.4)'}`,
            }}
          >
            {feedback.text}
          </div>
        )}

        {/* Active Stat Summary */}
        <div
          style={{
            marginTop: '4px',
            paddingTop: '10px',
            borderTop: '1px solid rgba(148, 163, 184, 0.16)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}>
            Tổng cộng cho {heroName} ({spentPoints}/{CIRCUIT_MAX_POINTS}đ)
          </div>
          {modSummary.length === 0 ? (
            <div style={{ fontSize: '11px', color: '#64748b' }}>Chưa kích hoạt nút chuyên môn nào cho tướng này.</div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {modSummary.map((row) => (
                <span
                  key={row.label}
                  style={{
                    padding: '3px 7px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: row.negative ? 'rgba(127, 29, 29, 0.38)' : 'rgba(30, 41, 59, 0.8)',
                    border: `1px solid ${row.negative ? 'rgba(248,113,113,0.4)' : 'rgba(148,163,184,0.22)'}`,
                    color: row.negative ? '#fca5a5' : '#e2e8f0',
                  }}
                >
                  {row.label} {row.value}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Non-Refundable Escalating Reset */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: '10px',
            borderTop: '1px solid rgba(248, 113, 113, 0.22)',
          }}
        >
          <div style={{ fontSize: '11px', color: '#fca5a5', fontWeight: 700, marginBottom: '4px' }}>
            Tái thiết lập sơ đồ (Đã reset {circuitState.resetCount} lần)
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px' }}>
            Chi phí lần này:{' '}
            <strong style={{ color: '#e2e8f0' }}>
              {resetCost.cores} Thạch Anh · {resetCost.rubies} Hồng Ngọc · {resetCost.souls.toLocaleString('en-US')} Souls
            </strong>
            . Không hoàn lại tài nguyên cũ.
          </div>
          {!confirmReset ? (
            <button
              type="button"
              disabled={!canAffordReset}
              onClick={() => setConfirmReset(true)}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid rgba(248, 113, 113, 0.45)',
                background: canAffordReset ? 'rgba(127, 29, 29, 0.35)' : 'rgba(30, 41, 59, 0.4)',
                color: canAffordReset ? '#fecaca' : '#64748b',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: canAffordReset ? 'pointer' : 'not-allowed',
              }}
            >
              <RotateCcw size={13} /> Tái thiết lập toàn bộ Sơ Đồ
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={handleReset}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '8px',
                  border: '1px solid #ef4444',
                  background: '#dc2626',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Xác nhận xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.7)',
                  color: '#cbd5e1',
                  fontSize: '11px',
                  cursor: 'pointer',
                }}
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
