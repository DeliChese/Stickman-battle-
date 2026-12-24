import { AlertTriangle, Crosshair, Layers, Sparkles } from 'lucide-react';
import { STYLE_TIER_SPECS } from '../game/features/styleAndFinisher';
import { HudSnapshot } from '../game/types';
import { useI18n } from '../i18n/I18nProvider';

interface StyleRankHudProps {
  hud: HudSnapshot;

  onTriggerFinisher: () => void;
}

export function StyleRankHud({ hud, onTriggerFinisher }: StyleRankHudProps) {
  const { tx, tr } = useI18n();
  if (hud.phase !== 'playing' || hud.mode === 'pvp_local') return null;

  const style = hud.style;
  const spec = STYLE_TIER_SPECS[style.grade];
  const isHighRank = style.grade === 'S' || style.grade === 'SS' || style.grade === 'SSS';
  const showTerrainInfo =
    hud.mode === 'expedition' ||
    hud.mode === 'survival' ||
    hud.mode === 'boss_rush' ||
    hud.mode === 'training';

  return (
    <>
      {/* Active Arena Modifier + Terrain Pillars Compact Strip (Top-Center below wave/boss) */}
      {(hud.activeModifierLabel || (showTerrainInfo && hud.terrainPillarsTotal > 0)) && (
        <div className="arena-status-strip font-display">
          {hud.activeModifierLabel && (
            <span className="arena-mod-item" title={hud.activeModifierDesc ? tx(hud.activeModifierDesc) : ''}>
              <Sparkles size={12} color="#facc15" />
              <strong>{tx(hud.activeModifierLabel)}</strong>
              {hud.activeModifierDesc && (
                <span className="arena-mod-desc">· {tx(hud.activeModifierDesc)}</span>
              )}
            </span>
          )}
          {showTerrainInfo && hud.terrainPillarsTotal > 0 && (
            <span className="arena-pillar-item">
              <Layers size={12} color="#38bdf8" /> {tr('Trụ', 'Pillars')} {hud.terrainPillarsIntact}/{hud.terrainPillarsTotal}
              {<span className="arena-mod-desc">{tr('· [S+Space] Xuống tầng', '· [S+Space] Drop down')}</span>}
            </span>
          )}
        </div>
      )}

      {/* Right-Edge Hardcore Style Rank Meter */}
      {style.score > 0 || style.grade !== 'D' || hud.finisherReady ? (
        <div className={`style-rank-panel ${isHighRank ? 'high-rank' : ''}`}>
          <div className="style-grade-row">
            <div
              className="style-grade-letter font-display"
              style={{
                color: spec.accentHex,
                textShadow: isHighRank ? `0 0 22px ${spec.accentHex}88` : undefined,
              }}
            >
              {style.grade}
            </div>
            <div className="style-meta">
              <div className="style-title font-display" style={{ color: spec.accentHex }}>
                {tx(spec.titleVi)}
              </div>
              <div className="style-bonus font-display">
                {style.soulsBonusPct > 0
                  ? tr(
                      `+${style.soulsBonusPct}% Xu Vàng · +${style.energyBonusPct}% NL`,
                      `+${style.soulsBonusPct}% Gold · +${style.energyBonusPct}% EN`
                    )
                  : tr(`Đỉnh: ${style.peakGrade}`, `Peak: ${style.peakGrade}`)}
              </div>
            </div>
          </div>

          <div className="style-progress-track">
            <div
              className="style-progress-fill"
              style={{
                width: `${Math.round(style.gradeProgress * 100)}%`,
                background: spec.accentHex,
              }}
            />
          </div>

          {style.staleMoveWarning ? (
            <div className="style-tag stale font-display">
              <AlertTriangle size={11} /> {tr('SPAM ĐÒN (-50% ĐIỂM)', 'MOVE SPAM (-50% PTS)')}
            </div>
          ) : style.lastTag ? (
            <div className="style-tag font-display">{tx(style.lastTag)}</div>
          ) : null}
        </div>
      ) : null}

      {/* Cinematic Finisher Prompt [X] — Clickable on PC & Touch */}
      {hud.finisherReady && !hud.finisherActive && (
        <button
          type="button"
          className={`finisher-prompt-btn font-display`}
          onClick={onTriggerFinisher}
        >
          <Crosshair size={18} />
          <span>
            {tr('[X] KẾT LIỄU', '[X] FINISHER')} — {hud.finisherTargetName ? tx(hud.finisherTargetName) : ''}
          </span>
        </button>
      )}
    </>
  );
}
