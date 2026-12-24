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
    <aside role="status" aria-live="polite" className="celestial-drop-panel"
      style={{ '--tint': drop.accentHex } as React.CSSProperties}>
      <small>{isEn ? 'Celestial stones' : 'Đá Thiên Thể'} · {gateState.ownedStones.length}/{CELESTIAL_STONES.length}</small>
            <svg viewBox="0 0 100 100" className="celestial-stone-spin">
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
      <h3>{name}</h3>
      <p>{origin}</p>
      <p>{lore}</p>
      <button type="button" onClick={onOpenGate}>{isEn ? 'View gate' : 'Xem cổng'}</button>
      <button type="button" onClick={onDismiss}>{isEn ? 'Close' : 'Đóng'}</button>
    </aside>
  );
};
