import { isLegendaryRescueHeroId } from '../../game/features/rescueMode';
import { artDescription } from '../../game/heroes/legendaryArts';
import { AlertTriangle } from 'lucide-react';
import type {
  StatCapAuditEntry,
  computeLoadoutStatDiffs,
} from '../../game/features/gearEngine';
import type { CharacterDefinition } from '../../game/types';

export interface EquippedPassiveEntry {
  itemName: string;
  title: string;
  desc: string;
  color: string;
}

interface ArmoryStatAuditPanelProps {
  activeChar: CharacterDefinition;
  visibleCapAudit: StatCapAuditEntry[];
  overcappedCount: number;
  showAdvancedStats: boolean;
  statDiffs: ReturnType<typeof computeLoadoutStatDiffs>;
  equippedPassives: EquippedPassiveEntry[];
  onToggleAdvancedStats: () => void;
}

export function ArmoryStatAuditPanel({
  activeChar,
  visibleCapAudit,
  overcappedCount,
  showAdvancedStats,
  statDiffs,
  equippedPassives,
  onToggleAdvancedStats,
}: ArmoryStatAuditPanelProps) {
  return (
    <>
      <section className="arm-info-section">
        {/* Anti-Inflation Stat Cap & Overcap Audit */}
        <div className="arm-cap-audit">
          <div className="arm-cap-audit-head font-display">
            <span>TRẦN CHỈ SỐ (ĐỒ + NGỌC + CHUYÊN MÔN)</span>
            {overcappedCount > 0 ? (
              <span className="arm-cap-alert-count">
                <AlertTriangle size={12} /> {overcappedCount} chỉ số bị dư
              </span>
            ) : (
              <span style={{ color: '#6ee7b7' }}>Tối ưu · Không dư trần</span>
            )}
          </div>
          <div className="arm-cap-grid">
            {visibleCapAudit.map((entry) => (
              <div key={entry.key} className={`arm-cap-item status-${entry.status}`}>
                <div className="arm-cap-item-top font-display">
                  <span className="arm-cap-label">{entry.shortLabel}</span>
                  <span className="arm-cap-nums">
                    <strong>{entry.effectiveText}</strong>
                    <small>/{entry.capText}</small>
                    {entry.status === 'overcapped' && (
                      <em className="arm-cap-over">Dư {entry.overcapText}</em>
                    )}
                    {entry.status === 'capped' && (
                      <em className="arm-cap-exact">Trần</em>
                    )}
                  </span>
                </div>
                <div className="arm-cap-track">
                  <div
                    className="arm-cap-fill"
                    style={{ width: `${Math.round(entry.fillRatio * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="arm-adv-toggle font-display"
          onClick={onToggleAdvancedStats}
        >
          <span>{showAdvancedStats ? 'Thu gọn chi tiết' : `Chi tiết nâng cao (${statDiffs.length})`}</span>
          <span>{showAdvancedStats ? '▲' : '▼'}</span>
        </button>

        {showAdvancedStats && (
          <div className="arm-stats-grid font-display" style={{ marginTop: 8 }}>
            {statDiffs.map((entry) => (
              <div
                key={entry.key}
                className={`arm-stat-row ${
                  entry.direction !== 'same' ? (entry.isBeneficial ? 'diff-up' : 'diff-down') : ''
                }`}
              >
                <span className="arm-stat-label">{entry.label}</span>
                <span className="arm-stat-val">
                  {entry.direction !== 'same' ? (
                    <>
                      <span className="arm-stat-old">{entry.beforeText}</span>
                      <span className="arm-stat-arrow">→</span>
                      <strong style={{ color: entry.isBeneficial ? '#4ade80' : '#fb7185' }}>
                        {entry.afterText}
                      </strong>
                      <span
                        className="arm-stat-delta"
                        style={{ color: entry.isBeneficial ? '#4ade80' : '#fb7185' }}
                      >
                        ({entry.deltaText})
                      </span>
                    </>
                  ) : (
                    <strong>{entry.afterText}</strong>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Gear Passives (updates live when trying gear!) */}
      {equippedPassives.length > 0 && (
        <section className="arm-info-section">
          <div className="arm-pane-head font-display">
            <span>NỘI TẠI ĐỒ</span>
          </div>
          <div className="arm-passive-list">
            {equippedPassives.map((p) => (
              <div key={`${p.itemName}-${p.title}`} className="arm-passive-item">
                <div className="arm-passive-title font-display" style={{ color: p.color }}>
                  {p.title} · <span style={{ color: '#cbd5e1' }}>{p.itemName}</span>
                </div>
                <p>{p.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Combat Bio */}
      <section className="arm-info-section">
        <div className="arm-pane-head font-display">
          <span>TỔNG QUAN</span>
        </div>
        <p className="arm-hero-desc">{activeChar.description}</p>
      </section>

      {/* Skill Kit */}
      <section className="arm-info-section">
        <div className="arm-pane-head font-display">
          <span>BỘ KỸ NĂNG</span>
        </div>
        <div className="arm-skill-list">
          <div className="arm-skill-item">
            <span className="arm-skill-key font-display">NỘI TẠI</span>
            <p>{activeChar.skills.passive}</p>
          </div>
          <div className="arm-skill-item">
            <span className="arm-skill-key font-display">ĐÁNH THƯỜNG</span>
            <p>{activeChar.skills.basic}</p>
          </div>
          <div className="arm-skill-item">
            <span className="arm-skill-key font-display" style={{ color: activeChar.accentHex }}>
              CHIÊU E
            </span>
            <p>{activeChar.skills.skillE}</p>
          </div>
          <div className="arm-skill-item">
            <span className="arm-skill-key font-display" style={{ color: '#fde047' }}>
              CHIÊU Q
            </span>
            <p>{activeChar.skills.skillQ}</p>
          </div>
          {isLegendaryRescueHeroId(activeChar.id) && (
            <div className="arm-skill-item">
              <span className="arm-skill-key font-display" style={{ color: activeChar.accentHex }}>R</span>
              <p>{artDescription(activeChar.id)}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
