import React, { useMemo, useState } from 'react';
import {
  CLUE_DIALOGUE_CATALOG,
  CROSS_MODE_SEALS,
  RESCUE_MISSIONS,
  canStartRescueMission,
  type LegendaryHeroId,
} from '../game/features/rescueMode';
import type { HudSnapshot } from '../game/types';
import { useI18n } from '../i18n/I18nProvider';

interface RescueLegendaryModalProps {
  open: boolean;
  hud: HudSnapshot;
  onLaunchRescue: (heroId: LegendaryHeroId, selectedBranchIds: string[]) => void;
  onOpenCelestialGate: () => void;
  onClose: () => void;
}

/**
 * Rescue Legendary Character Mode UI:
 * - Cross-Mode Seal tracker connecting Campaign, Expedition, Survival, Boss Rush, Elite/Arena
 * - Field Dialogue Clue Journal (hidden keys from formidable enemies, elites & bosses — ZERO quizzes!)
 * - Distinct SSS vs SSS Max rescue operations with narrative/tactical branch selection
 * - Strict "1 or None" recruitment briefing
 */
export const RescueLegendaryModal: React.FC<RescueLegendaryModalProps> = ({
  open,
  hud,
  onLaunchRescue,
  onOpenCelestialGate,
  onClose,
}) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const [selectedHeroId, setSelectedHeroId] = useState<LegendaryHeroId>('onukatome');
  const [activeTab, setActiveTab] = useState<'mission' | 'clues'>('mission');
  const [branchSelections, setBranchSelections] = useState<Record<string, Record<number, string>>>({});

  const mission = useMemo(
    () => RESCUE_MISSIONS.find((m) => m.heroId === selectedHeroId) ?? RESCUE_MISSIONS[0],
    [selectedHeroId]
  );

  if (!open) return null;

  const earnedSeals = hud.earnedCrossModeSeals;
  const gateCheck = canStartRescueMission(
    mission,
    earnedSeals,
    hud.celestialGate,
    hud.expansionProgress
  );
  const currentBranches = branchSelections[mission.heroId] ?? {};
  const orderedSelectedBranches = mission.branchSteps
    .map((step) => currentBranches[step.stepIndex])
    .filter((v): v is string => Boolean(v));
  const allBranchesPicked = orderedSelectedBranches.length === mission.branchSteps.length;
  const isAlreadyRescued = hud.rescueProgress.rescuedHeroIds.includes(mission.heroId);

  const pickBranch = (stepIndex: number, optionId: string) => {
    setBranchSelections((prev) => ({
      ...prev,
      [mission.heroId]: {
        ...(prev[mission.heroId] ?? {}),
        [stepIndex]: optionId,
      },
    }));
  };

  const discoveredClueSet = new Set(hud.rescueProgress.discoveredClueIds);

  return (
    <div
      className="fixed inset-0 z-[128] flex items-center justify-center bg-black/84 backdrop-blur-md p-4 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-[1100px] max-h-[92vh] flex-col overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#0c0a18] via-[#070812] to-[#05050b] shadow-[0_32px_96px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.28em] text-amber-300">
              {isEn
                ? 'EXTREME HARD · RESCUE LEGENDARY CHARACTER · 1 OR NONE'
                : 'CHẾ ĐỘ CỰC KHÓ · GIẢI CỨU NHÂN VẬT HUYỀN THOẠI · 1 HOẶC KHÔNG'}
            </div>
            <h2 className="mt-0.5 text-2xl font-black tracking-wide text-white">
              {isEn ? 'LEGENDARY RESCUE OPERATIONS' : 'CHIẾN DỊCH GIẢI CỨU HUYỀN THOẠI'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('mission')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black uppercase tracking-wider transition ${
                activeTab === 'mission'
                  ? 'border border-amber-300/70 bg-amber-500/20 text-amber-100'
                  : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {isEn ? 'Branching Mission' : 'Chọn Nhánh & Xuất Kích'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('clues')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black uppercase tracking-wider transition ${
                activeTab === 'clues'
                  ? 'border border-fuchsia-300/70 bg-fuchsia-500/20 text-fuchsia-100'
                  : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {isEn
                ? `Enemy Dialogues (${hud.rescueProgress.discoveredClueIds.length}/${CLUE_DIALOGUE_CATALOG.length})`
                : `Lời Thoại Địch (${hud.rescueProgress.discoveredClueIds.length}/${CLUE_DIALOGUE_CATALOG.length})`}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-black text-slate-300 hover:bg-white/15 hover:text-white transition"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Cross-Mode Seal Strip (Connects every mode in game) */}
        <div className="border-b border-white/10 bg-black/35 px-6 py-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            <span>
              {isEn
                ? 'CROSS-MODE SEALS (EVERY MODE CONTRIBUTES)'
                : 'ẤN KÝ LIÊN CHẾ ĐỘ (MỌI CHẾ ĐỘ ĐỀU CÓ VAI TRÒ)'}
            </span>
            <span className="text-amber-300">{earnedSeals.length} / 5</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CROSS_MODE_SEALS.map((seal) => {
              const has = earnedSeals.includes(seal.id);
              return (
                <div
                  key={seal.id}
                  title={isEn ? seal.requirementEn : seal.requirementVi}
                  className={`rounded-xl border px-2.5 py-1.5 transition ${
                    has
                      ? 'border-emerald-400/50 bg-emerald-500/12'
                      : 'border-white/10 bg-white/[0.02] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-black uppercase tracking-wider"
                      style={{ color: has ? seal.accentHex : '#94a3b8' }}
                    >
                      {isEn ? seal.modeNameEn : seal.modeNameVi}
                    </span>
                    <span className={`text-[10px] font-black ${has ? 'text-emerald-300' : 'text-slate-500'}`}>
                      {has ? '✓' : '○'}
                    </span>
                  </div>
                  <div className="truncate text-[11px] font-bold text-white">
                    {isEn ? seal.nameEn : seal.nameVi}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[290px_1fr] overflow-y-auto">
          {/* Left Hero Target Selector (Distinguishes SSS vs SSS Max clearly) */}
          <div className="border-r border-white/10 bg-black/25 p-4 space-y-2.5">
            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400 px-1">
              {isEn ? 'SELECT 1 TARGET HERO' : 'CHỌN 1 HUYỀN THOẠI ĐỂ GIẢI CỨU'}
            </div>
            {RESCUE_MISSIONS.map((m) => {
              const selected = m.heroId === mission.heroId;
              const rescued = hud.rescueProgress.rescuedHeroIds.includes(m.heroId);
              const isMax = m.tier === 'SSS Max';
              return (
                <button
                  key={m.heroId}
                  type="button"
                  onClick={() => setSelectedHeroId(m.heroId)}
                  className={`w-full rounded-2xl border-2 p-3 text-left transition ${
                    isMax ? 'hero-frame-sss-max' : 'hero-frame-sss'
                  } ${selected ? 'ring-2 ring-white/85 scale-[1.01]' : 'opacity-80 hover:opacity-100'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-white">
                      {isEn ? m.titleEn.replace('Rescue ', '') : m.titleVi.replace('Giải Cứu ', '')}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                        isMax
                          ? 'bg-amber-400 text-black'
                          : 'bg-fuchsia-500/30 border border-fuchsia-300/60 text-fuchsia-100'
                      }`}
                    >
                      {m.tier}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-slate-300">
                    {isEn ? m.subtitleEn : m.subtitleVi}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-black">
                    <span className="text-amber-200/90">
                      {isEn ? `${m.requiredSealCount}/5 Seals · ${m.branchSteps.length} Branches` : `Cần ${m.requiredSealCount}/5 Ấn · ${m.branchSteps.length} Nhánh`}
                    </span>
                    <span className={rescued ? 'text-emerald-300' : 'text-slate-400'}>
                      {rescued ? (isEn ? 'RECRUITED ✓' : 'ĐÃ GIA NHẬP ✓') : isEn ? 'SEALED' : 'CHƯA CỨU'}
                    </span>
                  </div>
                </button>
              );
            })}

            <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-100/90">
              <div className="font-black uppercase tracking-wider text-amber-300">
                {isEn ? 'RULE: 1 OR NONE' : 'LUẬT GIẢI CỨU: 1 HOẶC KHÔNG'}
              </div>
              <p className="mt-1">
                {isEn
                  ? 'No quizzes. Choose tactical branches using hidden clues in enemy & boss dialogues, win Extreme Hard combat, and fulfill the Call-to-Team trial to recruit that 1 hero. Wrong branch or missed trial = 0 heroes.'
                  : 'Không giải đố câu hỏi. Chọn nhánh chiến thuật dựa theo key ẩn ý trong thoại của quái mạnh & Boss, thắng trận Cực Khó và đạt Yêu Cầu Triệu Hồi để chiêu mộ duy nhất 1 tướng đó. Sai nhánh hoặc hụt điều kiện = 0 tướng.'}
              </p>
            </div>
          </div>

          {/* Right Workspace */}
          <div className="p-5 overflow-y-auto">
            {activeTab === 'clues' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white">
                    {isEn
                      ? 'CAPTURED ENEMY & BOSS DIALOGUE CLUES'
                      : 'NHẬT KÝ LỜI THOẠI QUÁI MẠNH & BOSS (KEY ẨN Ý)'}
                  </h3>
                  <span className="text-xs font-bold text-slate-400">
                    {isEn
                      ? 'Automatically recorded when facing elites & bosses across modes'
                      : 'Tự động ghi lại khi chạm trán quái sừng sỏ & Boss các giai đoạn'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CLUE_DIALOGUE_CATALOG.map((clue) => {
                    const known = discoveredClueSet.has(clue.id);
                    const matchesSelected = clue.relatedHeroId === mission.heroId;
                    return (
                      <div
                        key={clue.id}
                        className={`rounded-2xl border p-3.5 transition ${
                          known
                            ? matchesSelected
                              ? 'border-amber-400/60 bg-amber-500/10'
                              : 'border-white/15 bg-white/[0.04]'
                            : 'border-white/10 bg-black/40 opacity-65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-black">
                          <span className="text-amber-300">
                            {isEn ? clue.speakerNameEn : clue.speakerNameVi}
                          </span>
                          <span className="text-slate-400">
                            {isEn ? clue.stageOriginEn : clue.stageOriginVi}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-100 italic">
                          {known
                            ? isEn
                              ? clue.quoteEn
                              : clue.quoteVi
                            : isEn
                            ? '??? Encounter this enemy/boss in Campaign or Maps 8–12 to hear their hidden clue.'
                            : '??? Chạm trán quái/Boss này trong Chiến Dịch hoặc Map 8–12 để nghe lời thoại ẩn ý.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Mission header + Call-to-Team requirement */}
                <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span
                        className="text-[11px] font-black uppercase tracking-[0.2em]"
                        style={{ color: mission.accentHex }}
                      >
                        {mission.tier} · {isEn ? 'RESCUE EXCLUSIVE' : 'ĐỘC QUYỀN GIẢI CỨU · KHÔNG GACHA'}
                      </span>
                      <h3 className="text-xl font-black text-white">
                        {isEn ? mission.titleEn : mission.titleVi}
                      </h3>
                    </div>
                    {isAlreadyRescued && (
                      <span className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-1 text-xs font-black text-emerald-200">
                        {isEn ? 'ALREADY IN TEAM ✓' : 'ĐÃ CHIÊU MỘ VÀO ĐỘI ✓'}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3">
                      <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                        {isEn ? 'CALL-TO-TEAM COMBAT REQUIREMENT' : 'YÊU CẦU TRIỆU HỒI TRONG TRẬN'}
                      </div>
                      <div className="mt-1 font-bold text-white">
                        {isEn ? mission.callToTeam.summaryEn : mission.callToTeam.summaryVi}
                      </div>
                    </div>
                    <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3">
                      <div className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                        {isEn ? 'EXTREME HARD OPPOSITION' : 'LỰC LƯỢNG CANH NGỤC CỰC KHÓ'}
                      </div>
                      <div className="mt-1 font-bold text-white">
                        {isEn ? mission.bossNameEn : mission.bossNameVi} · +20 Smart AI
                      </div>
                    </div>
                  </div>
                </div>

                {/* Branching Route Decisions (NO quiz UI!) */}
                <div className="space-y-3">
                  {mission.branchSteps.map((step) => {
                    const pickedId = currentBranches[step.stepIndex];
                    return (
                      <div
                        key={step.stepIndex}
                        className="rounded-2xl border border-white/12 bg-black/35 p-4"
                      >
                        <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                          {isEn ? step.titleEn : step.titleVi}
                        </div>
                        <p className="mt-1 text-xs text-slate-300">
                          {isEn ? step.narrativeEn : step.narrativeVi}
                        </p>
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {step.options.map((opt) => {
                            const active = pickedId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => pickBranch(step.stepIndex, opt.id)}
                                className={`rounded-xl border p-3 text-left transition ${
                                  active
                                    ? 'border-amber-300 bg-amber-500/18 text-white shadow-[0_0_20px_rgba(250,204,21,0.22)]'
                                    : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/30 hover:bg-white/[0.06]'
                                }`}
                              >
                                <div className="text-xs font-black text-white">
                                  {active ? '▸ ' : '• '}
                                  {isEn ? opt.labelEn : opt.labelVi}
                                </div>
                                <div className="mt-1 text-[11px] text-slate-400">
                                  {isEn ? opt.detailEn : opt.detailVi}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Gate lock status or Launch button */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-black/45 p-4">
                  <div className="text-xs">
                    {!gateCheck.unlocked ? (
                      <div className="font-bold text-rose-300">
                        🔒 {isEn ? gateCheck.reasonEn : gateCheck.reasonVi}
                      </div>
                    ) : !allBranchesPicked ? (
                      <div className="font-bold text-amber-200">
                        {isEn
                          ? `Select all ${mission.branchSteps.length} tactical branches above to lock your approach.`
                          : `Hãy chọn đủ ${mission.branchSteps.length} nhánh tiếp cận phía trên để khóa lộ trình đột kích.`}
                      </div>
                    ) : (
                      <div className="font-bold text-emerald-300">
                        ✓{' '}
                        {isEn
                          ? 'Route locked! Win Extreme Hard combat & meet the Call-to-Team trial.'
                          : 'Đã khóa lộ trình nhánh! Thắng trận Cực Khó & đạt yêu cầu để chiêu mộ.'}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {!hud.celestialGate.gateOpened && (
                      <button
                        type="button"
                        onClick={onOpenCelestialGate}
                        className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs font-black text-amber-200 hover:bg-amber-500/25 transition"
                      >
                        {isEn
                          ? `Celestial Gate (${hud.celestialGate.socketedStones.length}/8)`
                          : `Mở Cổng Đá (${hud.celestialGate.socketedStones.length}/8)`}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!gateCheck.unlocked || !allBranchesPicked}
                      onClick={() => onLaunchRescue(mission.heroId, orderedSelectedBranches)}
                      className={`rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-[0.14em] transition ${
                        gateCheck.unlocked && allBranchesPicked
                          ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.45)] hover:brightness-110'
                          : 'border border-white/10 bg-white/5 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isEn ? 'LAUNCH EXTREME RESCUE' : 'XUẤT KÍCH GIẢI CỨU CỰC KHÓ'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
