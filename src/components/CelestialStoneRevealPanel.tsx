import React from 'react';
import {
  CELESTIAL_STONES,
  type CelestialGateState,
  type CelestialStoneDropEvent,
} from '../game/features/celestialGate';
import { useI18n } from '../i18n/I18nProvider';

interface CelestialStoneRevealPanelProps {
  drop: CelestialStoneDropEvent;
  gateState: CelestialGateState;
  onOpenGate: () => void;
  onDismiss: () => void;
}

/**
 * Immediate left-side medium-large panel shown right after a Hardcore Map 1-8 final boss clear
 * whenever one of the 8 Celestial Eclipse Stones drops (15% rate).
 */
export const CelestialStoneRevealPanel: React.FC<CelestialStoneRevealPanelProps> = ({
  drop,
  gateState,
  onOpenGate,
  onDismiss,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const name = isEn ? drop.nameEn : drop.nameVi;
  const origin = isEn ? drop.originEn : drop.originVi;
  const lore = isEn ? drop.loreEn : drop.loreVi;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed left-4 top-1/2 -translate-y-1/2 z-[115] w-[368px] max-w-[92vw] pointer-events-auto celestial-drop-panel"
    >
      <div
        className="relative overflow-hidden rounded-2xl border-2 bg-[#070914]/96 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        style={{
          borderColor: drop.accentHex,
          boxShadow: `0 0 42px ${drop.accentHex}44, 0 24px 64px rgba(0,0,0,0.9)`,
        }}
      >
        <div
          className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-25 blur-2xl"
          style={{ background: drop.accentHex }}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div
              className="text-[10px] font-black uppercase tracking-[0.26em]"
              style={{ color: drop.glowHex }}
            >
              {isEn ? 'ECLIPSE CRYSTAL DROPPED · 15% HC' : 'KẾT TINH NHẬT THỰC · 15% HARDCORE'}
            </div>
            <h3 className="mt-1 text-lg font-black tracking-wide text-white leading-tight">
              {name}
            </h3>
            <div className="mt-0.5 text-[11px] font-bold text-slate-300/90">{origin}</div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close"
            className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs font-bold text-slate-300 hover:bg-white/15 hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Radiant Eclipse Stone Emblem */}
        <div className="my-4 flex items-center gap-4 rounded-xl border border-white/10 bg-black/45 p-3.5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg viewBox="0 0 100 100" className="h-20 w-20 celestial-stone-spin">
              <defs>
                <radialGradient id={`stone-glow-${drop.stoneId}`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={drop.glowHex} stopOpacity="1" />
                  <stop offset="55%" stopColor={drop.accentHex} stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#090b16" stopOpacity="0.95" />
                </radialGradient>
              </defs>
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke={drop.accentHex}
                strokeWidth="1.8"
                strokeDasharray="6 4"
                opacity="0.7"
              />
              <polygon
                points="50,8 78,34 68,88 32,88 22,34"
                fill={`url(#stone-glow-${drop.stoneId})`}
                stroke={drop.glowHex}
                strokeWidth="2.4"
              />
              <polygon
                points="50,18 65,40 50,76 35,40"
                fill="#ffffff"
                opacity="0.32"
              />
            </svg>
            <span
              className="absolute bottom-0 right-0 rounded-md border border-white/25 bg-black/85 px-1.5 py-0.5 text-[10px] font-black"
              style={{ color: drop.glowHex }}
            >
              #{drop.stoneIndex}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs leading-relaxed text-slate-200/95 italic">“{lore}”</p>
            <div className="mt-2.5 flex items-center justify-between text-[11px] font-black">
              <span className="text-amber-300 uppercase tracking-wider">
                {isEn ? 'Celestial Stones' : 'Đá Thiên Thể'}
              </span>
              <span className="text-white tabular-nums">
                {gateState.ownedStones.length} / 8
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-8 gap-1">
              {CELESTIAL_STONES.map((stone) => {
                const owned = gateState.ownedStones.includes(stone.id);
                const isNew = stone.id === drop.stoneId;
                return (
                  <div
                    key={stone.id}
                    title={isEn ? stone.nameEn : stone.nameVi}
                    className={`h-2.5 rounded-full border transition-all ${
                      isNew ? 'scale-125 ring-2 ring-white/80' : ''
                    }`}
                    style={{
                      backgroundColor: owned ? stone.accentHex : 'rgba(255,255,255,0.08)',
                      borderColor: owned ? stone.glowHex : 'rgba(255,255,255,0.16)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGate}
            className="flex-1 rounded-xl border border-amber-300/60 bg-gradient-to-r from-amber-500/25 via-fuchsia-500/20 to-amber-500/25 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-amber-100 hover:brightness-125 transition"
          >
            {gateState.ownedStones.length >= 8
              ? isEn
                ? 'OPEN 8-STONE ECLIPSE GATE →'
                : 'LẮP ĐÁ & MỞ CỔNG MAP 9–12 →'
              : isEn
              ? 'INSPECT CELESTIAL GATE'
              : 'XEM CỔNG 8 ĐÁ THIÊN THỂ'}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            {isEn ? 'Later' : 'Đóng'}
          </button>
        </div>
      </div>
    </aside>
  );
};
