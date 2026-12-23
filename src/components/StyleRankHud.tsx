import { AlertTriangle, Crosshair, Layers, Sparkles } from 'lucide-react';
import { STYLE_TIER_SPECS } from '../game/features/styleAndFinisher';
import { HudSnapshot } from '../game/types';

interface StyleRankHudProps {
  hud: HudSnapshot;

  onTriggerFinisher: () => void;
}

export function StyleRankHud({ hud, onTriggerFinisher }: StyleRankHudProps) {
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
            <span className="arena-mod-item" title={hud.activeModifierDesc ?? ''}>
              <Sparkles size={12} color="#facc15" />
              <strong>{hud.activeModifierLabel}</strong>
              {hud.activeModifierDesc && (
                <span className="arena-mod-desc">· {hud.activeModifierDesc}</span>
              )}
            </span>
          )}
          {showTerrainInfo && hud.terrainPillarsTotal > 0 && (
            <span className="arena-pillar-item">
              <Layers size={12} color="#38bdf8" /> Trụ {hud.terrainPillarsIntact}/{hud.terrainPillarsTotal}
              {<span className="arena-mod-desc">· [S+Space] Xuống tầng</span>}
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
                {spec.titleVi}
              </div>
              <div className="style-bonus font-display">
                {style.soulsBonusPct > 0
                  ? `+${style.soulsBonusPct}% Xu Vàng · +${style.energyBonusPct}% NL`
                  : `Đỉnh: ${style.peakGrade}`}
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
              <AlertTriangle size={11} /> SPAM ĐÒN (-50% ĐIỂM)
            </div>
          ) : style.lastTag ? (
            <div className="style-tag font-display">{style.lastTag}</div>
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
            {'[X] KẾT LIỄU'} — {hud.finisherTargetName}
          </span>
        </button>
      )}
    </>
  );
}
