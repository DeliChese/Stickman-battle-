import React, { useEffect, useState } from 'react';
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
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [openingAnim, setOpeningAnim] = useState(false);

  useEffect(() => {
    if (!open) setOpeningAnim(false);
  }, [open]);

  if (!open) return null;

  const ownedCount = gateState.ownedStones.length;
  const socketedCount = gateState.socketedStones.length;
  const readyToOpen = canOpenCelestialGate(gateState);
  const hasUnsocketedOwned = ownedCount > socketedCount;

  const handleActivateGate = () => {
    if (!readyToOpen || openingAnim) return;
    setOpeningAnim(true);
    window.setTimeout(() => {
      onOpenGate();
      setOpeningAnim(false);
    }, 1850);
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/82 backdrop-blur-md p-4 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[960px] max-h-[92vh] overflow-y-auto rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#0b0d1e] via-[#070914] to-[#05060e] p-6 shadow-[0_32px_90px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="text-[11px] font-black uppercase tracking-[0.28em] text-amber-300">
              {isEn
                ? 'ACT III SEAL · 8 CELESTIAL ECLIPSE STONES'
                : 'VÒNG TRÒN CỔNG CHẶN · 8 ĐÁ THIÊN THỂ NHẬT THỰC'}
            </div>
            <h2 className="mt-1 text-2xl font-black tracking-wide text-white">
              {gateState.gateOpened
                ? isEn
                  ? 'ECLIPSE GATE UNSEALED — MAPS 9–12 OPEN'
                  : 'CỔNG NHẬT THỰC ĐÃ MỞ — TIẾN VÀO MAP 9–12'
                : isEn
                ? 'SEALED CIRCULAR GATE TO MAPS 9–12'
                : 'CỔNG PHONG ẤN MAP 9–12'}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {isEn
                ? 'Clear the final Boss stage of Maps 1–8 on HARDCORE (15% drop rate) to crystallize all 8 stones and unlock the deeper eclipse realms.'
                : 'Đánh thắng ải Boss cuối của Map 1–8 ở chế độ HARDCORE (tỷ lệ rơi 15%) để thu đủ 8 viên đá thiên thể và mở cổng tiến sâu vào Map 9–12.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-black text-slate-300 hover:bg-white/15 hover:text-white transition"
          >
            {isEn ? 'CLOSE ✕' : 'ĐÓNG ✕'}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-center">
          {/* Circular Gate SVG Visualization */}
          <div className="relative mx-auto flex h-[340px] w-[340px] items-center justify-center">
            <svg
              viewBox="0 0 360 360"
              className={`h-full w-full overflow-visible ${
                openingAnim ? 'celestial-gate-opening' : gateState.gateOpened ? 'celestial-gate-opened' : ''
              }`}
            >
              <defs>
                <radialGradient id="portal-core-grad" cx="50%" cy="50%" r="50%">
                  <stop
                    offset="0%"
                    stopColor={gateState.gateOpened || openingAnim ? '#fef08a' : '#1e1b4b'}
                    stopOpacity={gateState.gateOpened || openingAnim ? '0.96' : '0.85'}
                  />
                  <stop
                    offset="55%"
                    stopColor={gateState.gateOpened || openingAnim ? '#a855f7' : '#0f172a'}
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
                stroke={gateState.gateOpened || openingAnim ? '#facc15' : '#475569'}
                strokeWidth="2.5"
                strokeDasharray="12 6"
                className="celestial-ring-outer"
              />
              <circle
                cx="180"
                cy="180"
                r="128"
                fill="none"
                stroke={gateState.gateOpened || openingAnim ? '#c084fc' : '#334155'}
                strokeWidth="3"
                className="celestial-ring-inner"
              />

              {/* Central Eclipse Portal Disc */}
              <circle
                cx="180"
                cy="180"
                r={openingAnim ? 106 : gateState.gateOpened ? 96 : 84}
                fill="url(#portal-core-grad)"
                stroke={gateState.gateOpened || openingAnim ? '#fef08a' : '#64748b'}
                strokeWidth={openingAnim ? 4.5 : 2.5}
                className="transition-all duration-700"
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
                    strokeWidth={openingAnim ? 4.5 : 2.2}
                    opacity={openingAnim ? 0.98 : 0.62}
                    strokeDasharray={openingAnim ? 'none' : '5 5'}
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

            {/* Center readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-200/80">
                {openingAnim
                  ? isEn
                    ? 'UNSEALING...'
                    : 'ĐANG MỞ CỔNG...'
                  : gateState.gateOpened
                  ? isEn
                    ? 'PORTAL ACTIVE'
                    : 'CỔNG ĐÃ MỞ'
                  : isEn
                  ? 'SEALED'
                  : 'ĐANG PHONG ẤN'}
              </div>
              <div className="mt-1 text-3xl font-black text-white tabular-nums">
                {socketedCount} / 8
              </div>
              <div className="mt-0.5 text-[10px] font-bold text-slate-300">
                {isEn ? `Owned: ${ownedCount}/8` : `Đã sở hữu: ${ownedCount}/8`}
              </div>
            </div>
          </div>

          {/* Stone checklist & activation controls */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CELESTIAL_STONES.map((stone) => {
                const owned = gateState.ownedStones.includes(stone.id);
                const socketed = gateState.socketedStones.includes(stone.id);
                return (
                  <div
                    key={stone.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                      socketed
                        ? 'border-amber-400/45 bg-amber-500/10'
                        : owned
                        ? 'border-cyan-400/50 bg-cyan-500/10'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: owned ? stone.accentHex : '#334155',
                            boxShadow: socketed ? `0 0 10px ${stone.accentHex}` : 'none',
                          }}
                        />
                        <span className="truncate text-xs font-black text-white">
                          #{stone.index} {isEn ? stone.nameEn : stone.nameVi}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[10px] font-semibold text-slate-400">
                        {isEn ? stone.originEn : stone.originVi}
                      </div>
                    </div>

                    {socketed ? (
                      <span className="shrink-0 rounded-md bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                        {isEn ? 'SOCKETED' : 'ĐÃ LẮP'}
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => onSocketStone(stone.id)}
                        className="shrink-0 rounded-md bg-amber-400 px-2.5 py-1 text-[10px] font-black text-black hover:bg-amber-300 transition"
                      >
                        {isEn ? 'SOCKET' : 'LẮP ĐÁ'}
                      </button>
                    ) : (
                      <span className="shrink-0 text-[10px] font-bold text-slate-500">15% HC</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {hasUnsocketedOwned && (
                <button
                  type="button"
                  onClick={onSocketAll}
                  className="rounded-xl border border-cyan-300/60 bg-cyan-500/20 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-cyan-100 hover:bg-cyan-500/30 transition"
                >
                  {isEn ? 'SOCKET ALL OWNED STONES' : 'LẮP TẤT CẢ ĐÁ ĐANG CÓ'}
                </button>
              )}

              {!gateState.gateOpened ? (
                <button
                  type="button"
                  disabled={!readyToOpen || openingAnim}
                  onClick={handleActivateGate}
                  className={`flex-1 rounded-xl px-5 py-3 text-xs font-black uppercase tracking-[0.16em] transition ${
                    readyToOpen
                      ? 'border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-fuchsia-500 to-amber-500 text-black shadow-[0_0_28px_rgba(250,204,21,0.55)] hover:brightness-110'
                      : 'border border-white/10 bg-white/5 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {openingAnim
                    ? isEn
                      ? 'CHANNELING ECLIPSE GATE...'
                      : 'ĐANG KHAI MỞ CỔNG NHẬT THỰC...'
                    : readyToOpen
                    ? isEn
                      ? 'ACTIVATE CIRCULAR GATE → UNLOCK MAPS 9–12'
                      : 'KÍCH HOẠT VÒNG TRÒN CỔNG → MỞ MAP 9–12'
                    : isEn
                    ? `NEED ALL 8/8 STONES SOCKETED (${socketedCount}/8)`
                    : `CẦN LẮP ĐỦ 8/8 VIÊN ĐÁ THIÊN THỂ (${socketedCount}/8)`}
                </button>
              ) : (
                <div className="flex-1 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-3 text-center text-xs font-black text-emerald-200">
                  {isEn
                    ? '✓ ACT III (MAPS 9–12) PERMANENTLY UNLOCKED IN CAMPAIGN!'
                    : '✓ HỒI III (MAP 9–12) ĐÃ MỞ KHÓA VĨNH VIỄN TRONG CHIẾN DỊCH!'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
