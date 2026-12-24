import React from 'react';
import { LegendaryDialog } from './LegendaryDialog';
import {
  CELESTIAL_STONES,
  canOpenCelestialGate,
  type CelestialGateState,
  type CelestialStoneId,
} from '../game/features/celestialGate';
import { useI18n } from '../i18n/I18nProvider';

interface CelestialGateModalProps {
  open: boolean;
  gateState: CelestialGateState;
  onSocketStone: (stoneId: CelestialStoneId) => void;
  onSocketAll: () => void;
  onOpenGate: () => void;
  onClose: () => void;
}

/**
 * Interactive 8-Socket Circular Seal Gate blocking Maps 9-12 until all 8 Celestial Eclipse Stones
 * from Hardcore Map 1-8 final bosses are collected, socketed, and activated with a full
 * circular gate opening animation.
 */
export const CelestialGateModal: React.FC<CelestialGateModalProps> = ({
  open,
  gateState,
  onSocketStone,
  onSocketAll,
  onOpenGate,
  onClose,
}) => {
  const { locale, t, tr } = useI18n();
  if (!open) return null;
  const isEn = locale === 'en';
  const owned = gateState.ownedStones.length;
  const socketed = gateState.socketedStones.length;
  const opened = gateState.gateOpened;

  return (
    <LegendaryDialog title={t('gate.title')} onClose={onClose}
      kicker={tr('Chiến dịch · Hồi III', 'Campaign · Act III')}>
      <div className="lg-gate">
        <section>
          <div className="lg-orbit" data-open={opened}>
            <svg
              viewBox="0 0 360 360"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="portal-core-grad" cx="50%" cy="50%" r="50%">
                  <stop
                    offset="0%"
                    stopColor={gateState.gateOpened ? '#fef08a' : '#1e1b4b'}
                    stopOpacity={gateState.gateOpened ? '0.96' : '0.85'}
                  />
                  <stop
                    offset="55%"
                    stopColor={gateState.gateOpened ? '#a855f7' : '#0f172a'}
                    stopOpacity="0.82"
                  />
                  <stop offset="100%" stopColor="#020308" stopOpacity="0.98" />
                </radialGradient>
              </defs>

              {/* Outer rotating rune ring */}
              <circle
                cx="180"
                cy="180"
                r="156"
                fill="none"
                stroke={gateState.gateOpened ? '#facc15' : '#475569'}
                strokeWidth="2.5"
                strokeDasharray="12 6"
                className="celestial-ring-outer"
              />
              <circle
                cx="180"
                cy="180"
                r="128"
                fill="none"
                stroke={gateState.gateOpened ? '#c084fc' : '#334155'}
                strokeWidth="3"
                className="celestial-ring-inner"
              />

              {/* Central Eclipse Portal Disc */}
              <circle
                cx="180"
                cy="180"
                r={gateState.gateOpened ? 96 : 84}
                fill="url(#portal-core-grad)"
                stroke={gateState.gateOpened ? '#fef08a' : '#64748b'}
                strokeWidth={2.5}
              />

              {/* Energy Beams from Socketed Stones to Core */}
              {CELESTIAL_STONES.map((stone, idx) => {
                const angle = (-90 + idx * 45) * (Math.PI / 180);
                const sx = 180 + Math.cos(angle) * 142;
                const sy = 180 + Math.sin(angle) * 142;
                const socketed = gateState.socketedStones.includes(stone.id);
                if (!socketed) return null;
                return (
                  <line
                    key={`beam-${stone.id}`}
                    x1={sx}
                    y1={sy}
                    x2="180"
                    y2="180"
                    stroke={stone.accentHex}
                    strokeWidth={2.2}
                    opacity={0.62}
                    strokeDasharray={'5 5'}
                  />
                );
              })}

              {/* 8 Orbital Stone Sockets */}
              {CELESTIAL_STONES.map((stone, idx) => {
                const angle = (-90 + idx * 45) * (Math.PI / 180);
                const sx = 180 + Math.cos(angle) * 142;
                const sy = 180 + Math.sin(angle) * 142;
                const owned = gateState.ownedStones.includes(stone.id);
                const socketed = gateState.socketedStones.includes(stone.id);
                const clickable = owned && !socketed;

                return (
                  <g
                    key={stone.id}
                    transform={`translate(${sx}, ${sy})`}
                    onClick={() => clickable && onSocketStone(stone.id)}
                    style={{ cursor: clickable ? 'pointer' : 'default' }}
                  >
                    <circle
                      r="20"
                      fill={socketed ? `${stone.accentHex}33` : '#090b16'}
                      stroke={socketed ? stone.glowHex : owned ? stone.accentHex : '#475569'}
                      strokeWidth={socketed ? 3 : owned ? 2.4 : 1.6}
                    />
                    {socketed ? (
                      <polygon
                        points="0,-12 10,-2 6,12 -6,12 -10,-2"
                        fill={stone.accentHex}
                        stroke={stone.glowHex}
                        strokeWidth="1.6"
                      />
                    ) : (
                      <text
                        textAnchor="middle"
                        dy="4"
                        fontSize="11"
                        fontWeight="900"
                        fill={owned ? stone.glowHex : '#64748b'}
                      >
                        {owned ? '+' : stone.index}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <div aria-live="polite">
              <small>{opened ? tr('Đã mở', 'Open') : tr('Đã khảm', 'Socketed')}</small>
              <strong>{socketed} / 8</strong>
            </div>
          </div>
          <p>{opened ? t('gate.opened') : t('gate.source')}</p>
        </section>
        <div>
          <small>{t('gate.progress', { owned, socketed })}</small>
          {CELESTIAL_STONES.map(stone => {
            const placed = gateState.socketedStones.includes(stone.id);
            const available = gateState.ownedStones.includes(stone.id);
            return (
              <button type="button" key={stone.id} className="lg-stone"
                style={{ '--tint': stone.accentHex } as React.CSSProperties}
                title={isEn ? stone.loreEn : stone.loreVi}
                disabled={!available || placed} onClick={() => onSocketStone(stone.id)}>
                <b>{stone.index}</b>
                <span>{isEn ? stone.nameEn : stone.nameVi}
                  <em>{isEn ? stone.originEn : stone.originVi}</em>
                </span>
                <strong>{placed ? tr('✓ Đã khảm', '✓ Socketed') : available
                  ? tr('Khảm +', 'Socket +') : tr('Chưa có', 'Missing')}</strong>
              </button>
            );
          })}
        </div>
      </div>
      <footer>
        <span>{t('gate.route')}</span>
        {!opened && <button type="button" className="lg-all" disabled={owned === socketed}
          onClick={onSocketAll}>{tr('Khảm tất cả', 'Socket all')}</button>}
        {opened
          ? <button type="button" className="lg-primary" onClick={onClose}>{tr('Quay lại', 'Return')}</button>
          : <button type="button" className="lg-primary lg-open" disabled={!canOpenCelestialGate(gateState)}
              onClick={onOpenGate}>{tr('Mở cổng', 'Open gate')}</button>}
      </footer>
    </LegendaryDialog>
  );
};
