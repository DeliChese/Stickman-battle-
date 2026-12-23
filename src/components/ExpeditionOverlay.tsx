import { GoldAmount } from './GoldAmount';
import { useI18n } from '../i18n/I18nProvider';
import {
  AlertTriangle,
  Crown,
  Flame,
  Heart,
  Home,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { ARENA_THEMES } from '../game/arena';
import { ARENA_MODIFIERS, CURSED_BOONS } from '../game/features/expeditionMode';
import {
  EXPEDITION_HAZARD_COMBOS,
  EXPEDITION_MUTATION_BY_ID,
} from '../game/features/expeditionMutations';
import { ExpeditionNodeType, HudSnapshot } from '../game/types';

interface ExpeditionOverlayProps {
  hud: HudSnapshot;
  onSelectNode: (nodeId: string) => void;
  onChooseEvent: (optionId: string) => void;
  onRestartExpedition: () => void;
  onReturnLobby: () => void;
}

const NODE_TYPE_META: Record<
  ExpeditionNodeType,
  { label: string; color: string }
> = {
  combat: { label: 'Chiến Đấu', color: '#e2e8f0' },
  elite: { label: 'Tinh Anh', color: '#f97316' },
  anomaly: { label: 'Biến Cố + Đánh', color: '#38bdf8' },
  sanctuary: { label: 'Đền Nghỉ', color: '#4ade80' },
  cursed: { label: 'Ấn Nguyền + Đánh', color: '#c084fc' },
  boss: { label: 'Boss Chương', color: '#f43f5e' },
};

function NodeIcon({ kind, size = 16 }: { kind: ExpeditionNodeType; size?: number }) {
  switch (kind) {
    case 'boss':
      return <Crown size={size} />;
    case 'elite':
      return <Flame size={size} />;
    case 'sanctuary':
      return <Heart size={size} />;
    case 'cursed':
      return <Skull size={size} />;
    case 'anomaly':
      return <Sparkles size={size} />;
    default:
      return <Swords size={size} />;
  }
}

export function ExpeditionOverlay({
  hud,
  onSelectNode,
  onChooseEvent,
  onRestartExpedition,
  onReturnLobby,
}: ExpeditionOverlayProps) {
  const { t } = useI18n();
  const exp = hud.expedition;
  if (!exp || !exp.active || exp.screen === 'combat') return null;

  const clearedRooms = exp.nodes.filter((n) => n.cleared).length + (exp.act - 1) * exp.totalStages;
  const nextStage = Math.min(exp.totalStages, exp.stage + 1);

  // ==================== VICTORY OVERLAY ====================
  if (exp.screen === 'victory') {
    return (
      <div className="exp-overlay" role="dialog" aria-label={t('expedition.title')}>
        <div className="exp-modal exp-victory">
          <div className="exp-kicker font-display">CHINH PHỤC 3 CHƯƠNG × 10 TẦNG</div>
          <h2 className="exp-victory-title font-display">
            <Trophy size={28} color="#facc15" /> HẮC ĐẾ NHẬT THỰC ĐÃ GỤC NGÃ
          </h2>
          <p className="exp-desc">
            Hoàn tất toàn bộ 3 Chương (30 tầng) Hành Trình Đột Kích.
          </p>

          <div className="exp-stat-strip font-display">
            <div>
              <span>PHÒNG ĐÃ QUA</span>
              <strong>{clearedRooms}</strong>
            </div>
            <div>
              <span>STYLE CAO NHẤT</span>
              <strong style={{ color: '#facc15' }}>{hud.style.peakGrade}</strong>
            </div>
            <div>
              <span>XU VÀNG HIỆN CÓ</span>
              <strong><GoldAmount>{hud.souls}</GoldAmount></strong>
            </div>
          </div>

          <div className="exp-btn-row">
            <button type="button" className="bh-launch-btn font-display" onClick={onRestartExpedition}>
              <RotateCcw size={16} /> HÀNH TRÌNH MỚI
            </button>
            <button type="button" className="bh-back-btn font-display" onClick={onReturnLobby}>
              <Home size={16} /> VỀ SẢNH
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== EVENT ROOM OVERLAY (Sanctuary / Anomaly / Cursed Vault) ====================
  if (exp.screen === 'event' && exp.pendingEvent) {
    const ev = exp.pendingEvent;
    const accent =
      ev.nodeType === 'sanctuary' ? '#4ade80' : ev.nodeType === 'cursed' ? '#c084fc' : '#38bdf8';
    return (
      <div className="exp-overlay" role="dialog" aria-label={ev.title}>
        <div className="exp-modal">
          <div className="exp-kicker font-display" style={{ color: accent }}>
            CHƯƠNG {exp.act} · TẦNG {Math.max(1, exp.stage)} · {NODE_TYPE_META[ev.nodeType].label.toUpperCase()}
          </div>
          <h2 className="exp-title font-display">{ev.title}</h2>
          <p className="exp-desc">{ev.description}</p>

          <div className="exp-choice-grid">
            {ev.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`exp-choice-card ${opt.riskText ? 'risky' : ''}`}
                style={{ borderColor: `${opt.accentHex}77` }}
                onClick={() => onChooseEvent(opt.id)}
              >
                <div className="exp-choice-top font-display">
                  <span style={{ color: opt.accentHex }}>{opt.title}</span>
                  {opt.riskText && (
                    <span className="exp-risk-tag">
                      <AlertTriangle size={12} /> HARDCORE
                    </span>
                  )}
                </div>
                <div className="exp-choice-benefit">{opt.effectText}</div>
                {opt.riskText && <div className="exp-choice-drawback">Đánh đổi: {opt.riskText}</div>}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== BRANCHING MAP OVERLAY (screen === 'map') ====================
  const stages = Array.from({ length: exp.totalStages }, (_, i) => i + 1);

  return (
    <div className="exp-overlay" role="dialog" aria-label="Bản Đồ Hành Trình Đột Kích">
      <div className="exp-map-frame">
        <header className="exp-map-header">
          <div>
            <div className="exp-kicker font-display">
              ĐỘT KÍCH · CHƯƠNG {exp.act}/3 · TẦNG {nextStage}/{exp.totalStages}
            </div>
            <h2 className="exp-title font-display">{exp.actName}</h2>
          </div>

          <div className="exp-status-bar font-display">
            <span className="exp-status-item hp">
              <Heart size={14} /> {hud.playerHp}/{hud.playerMaxHp}
            </span>
            {hud.playerShield > 0 && (
              <span className="exp-status-item shield">
                <Shield size={14} /> +{hud.playerShield}
              </span>
            )}
            <span className="exp-status-item souls"><GoldAmount>{hud.souls}</GoldAmount></span>
            <button type="button" className="bh-back-btn font-display" onClick={onReturnLobby}>
              <Home size={14} /> Thoát
            </button>
          </div>
        </header>

        {/* Active Mutations Strip */}
        {exp.activeMutations && exp.activeMutations.length > 0 && (
          <div className="exp-boons-strip" style={{ borderColor: 'rgba(56,189,248,0.35)' }}>
            <span className="exp-boons-label font-display" style={{ color: '#7dd3fc' }}>
              BIẾN DỊ KỸ NĂNG:
            </span>
            {exp.activeMutations.map((id) => {
              const mut = EXPEDITION_MUTATION_BY_ID[id];
              if (!mut) return null;
              return (
                <span
                  key={id}
                  className="exp-boon-item"
                  style={{ borderColor: `${mut.accentHex}77`, color: mut.accentHex }}
                  title={mut.shortDesc}
                >
                  <strong>{mut.name}</strong>
                </span>
              );
            })}
          </div>
        )}

        {/* Active Cursed Boons Summary */}
        {exp.cursedBoons.length > 0 && (
          <div className="exp-boons-strip">
            <span className="exp-boons-label font-display">ẨN CHÚ ĐANG MANG:</span>
            {exp.cursedBoons.map((id) => {
              const boon = CURSED_BOONS[id];
              return (
                <span key={id} className="exp-boon-item" title={`${boon.benefitText} | ${boon.curseText}`}>
                  <strong>{boon.name}</strong> ({boon.benefitText})
                </span>
              );
            })}
          </div>
        )}

        {/* 10-Stage Horizontal Scroll Branching Graph */}
        <div className="exp-map-scroll">
          <div className="exp-stage-columns ten-floors">
            {stages.map((stg) => {
              const colNodes = exp.nodes
                .filter((n) => n.stage === stg)
                .sort((a, b) => a.lane - b.lane);
              const isCurrentStage = stg === nextStage;
              const isMidTrial = stg === 5;
              const isBossFloor = stg === exp.totalStages;
              return (
                <div
                  key={stg}
                  className={`exp-stage-col ${isCurrentStage ? 'current' : ''} ${
                    isMidTrial ? 'mid-trial' : ''
                  } ${isBossFloor ? 'boss-floor' : ''}`}
                >
                  <div className="exp-col-label font-display">
                    {isBossFloor
                      ? 'TẦNG 10 · BOSS'
                      : isMidTrial
                        ? 'TẦNG 5 · THỬ THÁCH'
                        : `TẦNG ${stg}`}
                  </div>
                  <div className="exp-col-nodes">
                    {colNodes.map((node) => {
                      const meta = NODE_TYPE_META[node.type];
                      const arena = ARENA_THEMES.find((t) => t.id === node.arenaTheme);
                      const mod = node.modifierId ? ARENA_MODIFIERS[node.modifierId] : null;
                      const combo = node.hazardComboId ? EXPEDITION_HAZARD_COMBOS[node.hazardComboId] : null;
                      const disabled = !node.available;
                      return (
                        <button
                          key={node.id}
                          type="button"
                          disabled={disabled}
                          className={`exp-node-card ${node.available ? 'available' : ''} ${
                            node.cleared ? 'cleared' : ''
                          } ${node.type === 'boss' ? 'boss-node' : ''}`}
                          style={{
                            borderColor: node.available ? (combo ? combo.accentHex : meta.color) : undefined,
                          }}
                          title={combo ? `Đa hiệu ứng: ${combo.desc} · Thưởng +${combo.bonusCores} Thạch Anh +${combo.bonusRubies} Hồng Ngọc` : undefined}
                          onClick={() => onSelectNode(node.id)}
                        >
                          <div className="exp-node-head font-display" style={{ color: meta.color }}>
                            <NodeIcon kind={node.type} size={15} />
                            <span>{meta.label}</span>
                            {node.cleared && <span className="exp-done-mark">✓</span>}
                          </div>
                          <div className="exp-node-title font-display">{node.title}</div>
                          <div className="exp-node-meta">
                            {arena?.name ?? node.arenaTheme}
                            {mod ? ` · ${mod.name}` : ''}
                          </div>
                          {combo && (
                            <div
                              style={{
                                marginTop: '4px',
                                fontSize: '10px',
                                fontWeight: 800,
                                color: combo.accentHex,
                                padding: '2px 5px',
                                borderRadius: '5px',
                                background: 'rgba(15,23,42,0.72)',
                                border: `1px solid ${combo.accentHex}55`,
                              }}
                            >
                              ⚡ 2 MAP: {combo.name} (+{combo.bonusCores}◆ +{combo.bonusRubies}●)
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <footer className="exp-map-footer">
          <span>
            Chọn phòng phát sáng ở <strong>Tầng {nextStage}/{exp.totalStages}</strong> để đi tiếp (kéo ngang xem toàn bộ 10 tầng).
          </span>
        </footer>
      </div>
    </div>
  );
}
