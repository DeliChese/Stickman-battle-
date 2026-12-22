import { useState, type CSSProperties } from 'react';
import { ArrowLeft, Swords, Shield, Wind, Flame, Zap, Sparkles, Heart, Sword, Crown,
  ShieldCheck, Gem, Hammer, Crosshair, Anchor, Footprints, Target, Link2, Activity,
  HeartPulse, ChevronsRight, Sun, Check, Orbit, RotateCcw, Droplets, Snowflake, Skull } from 'lucide-react';
import './circuitGrid.css';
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
  circuitBudget,
  sanitizeHeroCircuitState,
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
  library: CircuitNodeId[];
  onEditCircuit: (heroId: CharacterId, action: CircuitNodeId | number | 'clear') => { ok: boolean; reason?: string };
  onForgeCore: () => { ok: boolean; cost: number; reason?: string };
  onClose: () => void;
}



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

function getShortNodeLabel(node: CircuitNodeDefinition): string {
  return node.name
    .replace(/^Đỉnh Chiến Ý:\s*/, '')
    .replace(/^Đỉnh Bất Khuất:\s*/, '')
    .replace(/^Đỉnh Huyền Thuật:\s*/, '')
    .replace(/^Cầu\s*/, 'Cầu ');
}


const glyphs = {
  v_1: Swords, v_2a: ChevronsRight, v_2b: Flame, v_3a: Crosshair, v_3b: Hammer, v_4: Crown,
  b_1: Shield, b_2a: Gem, b_2b: Anchor, b_3a: Sun, b_3b: Heart, b_4: ShieldCheck,
  o_1: Sparkles, o_2a: Zap, o_2b: Footprints, o_3a: Activity, o_3b: Droplets, o_4: Orbit,
  h_vb: Link2, h_bo: Link2, h_ov: Link2,
  a_1: Wind, a_2a: Snowflake, a_2b: HeartPulse, c_1: Activity, c_2a: Footprints,
  c_2b: Sword, p_1: Target, p_2a: Crosshair, p_2b: Skull,
};

function position(n: CircuitNodeDefinition) {
  const upper = n.tier === 3 ? n.requires?.endsWith('a') : n.id.endsWith('a');
  return {
    x: n.tactical ? n.tier === 1 ? 22 : 71 : [0, 10, 36, 63, 89][n.tier],
    y: n.tier === 1 || n.tier === 4 ? 50 : upper ? 25 : 75,
  };
}

function parents(n: CircuitNodeDefinition) {
  return n.requiresAll ?? n.requiresAny ?? (n.requires ? [n.requires] : []);
}

export function CircuitGridPanel({
  characterId, heroName, accentHex, souls, circuitCores, crimsonRubies, circuitForges,
  circuitState: state, library, onUnlockNode, onEditCircuit, onForgeCore, onClose,
}: CircuitGridPanelProps) {
  const [selection, select] = useState<CircuitNodeId>('v_1');
  const [summary, showSummary] = useState(false);
  const [notice, notify] = useState('');
  const [clearing, confirmClear] = useState(false);
  const node = CIRCUIT_NODE_BY_ID[selection];
  const tactical = !!node.tactical;
  const active = state.unlockedNodes;
  const equipped = active.includes(selection);
  const paid = library.includes(selection);
  const allowed = canUnlockCircuitNode(state, selection, circuitCores, crimsonRubies, souls, library);
  const budget = circuitBudget(state);
  const forge = getCircuitForgeCost(circuitForges);
  const removed = equipped ? active.length - sanitizeHeroCircuitState({
    unlockedNodes: active.filter(id => id !== selection),
  }).unlockedNodes.length : 0;
  const focus = (id: CircuitNodeId) => {
    select(id);
    showSummary(false);
    notify('');
    confirmClear(false);
  };
  const report = (result: { ok: boolean; reason?: string }, success = '') => {
    notify(result.ok ? success : result.reason ?? 'Không thể thực hiện.');
    confirmClear(false);
  };
  function button(n: CircuitNodeDefinition) {
    const Icon = glyphs[n.id];
    const { x, y } = position(n);
    const on = active.includes(n.id);
    const owned = library.includes(n.id);
    return <button key={n.id} type="button" aria-pressed={on} title={n.name + ' · ' + n.effectLines.join(' · ')}
      data-node={n.id} onClick={() => focus(n.id)}
      className={['cg-node', on ? 'active' : owned ? 'owned' : '', n.id === selection && !summary ? 'selected' : '', n.isBridge ? 'bridge' : ''].join(' ')}
      style={{ left: x + '%', top: y + '%', '--ink': CIRCUIT_AXIS_META[n.axis].accentHex } as CSSProperties}>
      <span><Icon strokeWidth={1.65}/><b>{on ? <Check size={12}/> : n.pointCost}</b></span>
      <small>{getShortNodeLabel(n)}</small>
    </button>;
  }
  const detail = CIRCUIT_AXIS_META[node.axis];
  return <section className="cg" style={{ '--tint': accentHex, '--ink': detail.accentHex } as CSSProperties}>
    <header>
      <button onClick={onClose} aria-label="Về kho tướng"><ArrowLeft/></button>
      <strong className="font-display">CHUYÊN MÔN</strong>
      <b>{getCircuitSpentPoints(state)} / {CIRCUIT_MAX_POINTS}</b>
      <div className="cg-wallet">
        <span title="Thạch Anh Hư Không">◆ {circuitCores}</span>
        <span title="Hồng Ngọc Chiến Trận">♦ {crimsonRubies}</span>
        <span>{souls.toLocaleString('en-US')} Souls</span>
        <button disabled={souls < forge} onClick={() => report(onForgeCore(), 'Đã luyện 1 Thạch Anh.')}>
          <Hammer size={15}/> Luyện 1 ◆ · {forge} Souls
        </button>
      </div>
    </header>
    <main>
      <nav>
        <button aria-pressed={!tactical} onClick={() => focus('v_1')}>NỀN TẢNG　{budget.core}/10</button>
        <button aria-pressed={tactical} onClick={() => focus('c_1')}>CHIẾN THUẬT PvE　{budget.tactical}/5</button>
        <small>{library.length}/{CIRCUIT_NODES.length} nút dùng chung</small>
      </nav>
      {CIRCUIT_AXIS_ORDER.slice(tactical ? 3 : 0, tactical ? 6 : 3).map((key, i) => {
        const axis = CIRCUIT_AXIS_META[key];
        const nodes = CIRCUIT_NODES.filter(n => n.axis === key && !n.isBridge);
        return <div key={key} className="cg-row" style={{ '--ink': axis.accentHex } as CSSProperties}>
          <div className="cg-axis"><small>0{i + 1}</small><strong>{axis.shortLabel}</strong>
            {tactical && <small>{axis.desc}</small>}
          </div>
          <div className="cg-tree">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {nodes.flatMap(n => parents(n).map(id => {
                const a = position(CIRCUIT_NODE_BY_ID[id]), b = position(n);
                const mid = (a.x + b.x) / 2;
                return <path key={id + n.id} d={`M${a.x} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`}
                  vectorEffect="non-scaling-stroke" strokeWidth={active.includes(id) ? 2 : 1}
                  opacity={active.includes(id) ? 1 : 0.38} stroke="currentColor" fill="none"/>;
              }))}
            </svg>
            {nodes.map(button)}
          </div>
        </div>;
      })}
      <footer>{tactical ? 'Chỉ hiệu lực trong PvE. Thích Ứng giảm sát thương thiên tai và hiểm họa bản đồ 6–8. Sét Tháp Hư Không giữ nguyên.'
        : CIRCUIT_NODES.filter(n => n.isBridge).map(button)}</footer>
    </main>
    <aside>
      <div className="cg-hero" style={{ backgroundImage: `linear-gradient(90deg,#0b111c 16%,transparent 95%),url(/assets/pvp-portraits/${characterId}.png)` }}>
        <small>BỘ CHUYÊN MÔN</small><strong className="font-display">{heroName}</strong>
      </div>
      <div className="cg-slots">
        {[0, 1, 2].map(i => <button key={i} aria-pressed={(state.slot ?? 0) === i}
          onClick={() => report(onEditCircuit(characterId, i), 'Đã chọn bộ ' + (i + 1))}>Bộ {i + 1}</button>)}
        <button onClick={() => { showSummary(!summary); confirmClear(false); notify(''); }}>{summary ? 'Chi tiết' : 'Tổng hợp'}</button>
      </div>
      <div className="cg-inspect">
        {summary ? <>
          <h3>Hiệu ứng đang dùng</h3>
          {!active.length && <p>Bộ này chưa gắn nút nào.</p>}
          {summarizeCircuitMods(state).map(r => <p key={r.label} className={r.negative ? 'negative' : ''}>{r.label}　{r.value}</p>)}
          {active.filter(id => CIRCUIT_NODE_BY_ID[id].tactical).map(id => <p key={id}>PvE · {CIRCUIT_NODE_BY_ID[id].effectLines}</p>)}
        </> : <>
          <small>{detail.shortLabel}　/　{node.pointCost} điểm　/　{equipped ? 'Đang gắn' : paid ? 'Đã mở' : 'Chưa mở'}</small>
          <h3>{getShortNodeLabel(node)}</h3>
          {node.effectLines.map(line => <p key={line}>{line}</p>)}
          {node.tradeoffLine && <p className="negative">{node.tradeoffLine}</p>}
          {parents(node).length > 0 && <p className="hint">Cần {parents(node).map(id => getShortNodeLabel(CIRCUIT_NODE_BY_ID[id])).join(node.requiresAny ? ' hoặc ' : ' + ')}</p>}
          {removed > 1 && <p className="negative">Gỡ kèm {removed - 1} nút phụ thuộc.</p>}
          {!paid && <><p className="price"><span title="Thạch Anh Hư Không">◆ {node.cost.cores}</span>　<span title="Hồng Ngọc Chiến Trận">♦ {node.cost.rubies}</span>　{node.cost.souls} Souls</p>
            <small>Mở một lần cho mọi tướng. Kiếm nguyên liệu từ bản đồ 5 trở đi hoặc Hardcore.</small></>}
          {!equipped && !allowed.allowed && <p className="hint">{allowed.reason}</p>}
        </>}
        <p role="status">{notice}</p>
      </div>
      {!summary && <button className="cg-apply" disabled={!equipped && !allowed.allowed}
        onClick={() => report(equipped ? onEditCircuit(characterId, selection) : onUnlockNode(characterId, selection))}>
        {equipped ? 'GỠ KHỎI BỘ' : paid ? 'GẮN VÀO BỘ' : 'MỞ VÀ GẮN'}
      </button>}
      <button className="cg-clear" disabled={!active.length}
        onClick={() => clearing ? report(onEditCircuit(characterId, 'clear'), 'Đã gỡ toàn bộ. Các nút vẫn thuộc về bạn.') : confirmClear(true)}>
        <RotateCcw size={14}/>{clearing ? 'Xác nhận gỡ hết khỏi bộ này' : 'Gỡ tất cả khỏi bộ này'}
      </button>
    </aside>
  </section>;
}
