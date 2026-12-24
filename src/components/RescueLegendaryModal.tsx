import { artDescription } from '../game/heroes/legendaryArts';
import React, { useMemo, useState } from 'react';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import { getHeroFrameClass } from '../game/features/heroTierSystem';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { LegendaryDialog } from './LegendaryDialog';
import { TierBadge } from './TierBadge';
import {
  CLUE_DIALOGUE_CATALOG,
  CROSS_MODE_SEALS,
  RESCUE_MISSIONS,
  canStartRescueMission,
  type LegendaryHeroId,
} from '../game/features/rescueMode';
import type { HudSnapshot } from '../game/types';
import { useI18n } from '../i18n/I18nProvider';

const rescueIds = RESCUE_MISSIONS.map(m => m.heroId);
const noIds: LegendaryHeroId[] = [];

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
  const { locale, tr, t } = useI18n();
  const portraits = useHeroPortraits(open ? rescueIds : noIds);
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

  const clues = CLUE_DIALOGUE_CATALOG.filter(c => c.relatedHeroId === mission.heroId);
  const missing = CROSS_MODE_SEALS.filter(s => mission.requiredSealIds.includes(s.id) && !earnedSeals.includes(s.id));
  const status = !gateCheck.unlocked
    ? isEn ? gateCheck.reasonEn : gateCheck.reasonVi
    : !allBranchesPicked
    ? t('rescue.picks', { count: orderedSelectedBranches.length, total: mission.branchSteps.length })
    : t('rescue.ready');
  return (
    <LegendaryDialog title={t('rescue.title')} kicker={t('rescue.exclusive')} onClose={onClose}
      controls={(
        <nav>
          <button type="button" aria-pressed={activeTab === 'mission'} onClick={() => setActiveTab('mission')}>
            {tr('Nhiệm vụ', 'Mission')}
          </button>
          <button type="button" aria-pressed={activeTab === 'clues'} onClick={() => setActiveTab('clues')}>
            {tr('Manh mối', 'Clues')} · {clues.filter(c => discoveredClueSet.has(c.id)).length}/{clues.length}
          </button>
        </nav>
      )}>
      <div className="lg-seals">
        {CROSS_MODE_SEALS.map(seal => {
          const has = earnedSeals.includes(seal.id);
          return (
            <div key={seal.id} data-needed={missing.includes(seal)} data-earned={has}>
              <b>{has ? '✓' : missing.includes(seal) ? '◇' : '·'} {isEn ? seal.modeNameEn : seal.modeNameVi}</b>
              <em>{isEn ? seal.requirementEn : seal.requirementVi}</em>
            </div>
          );
        })}
      </div>
      <div className="lg-content">
        <aside>
          {RESCUE_MISSIONS.map(m => {
            const hero = CHARACTER_DEFINITIONS[m.heroId];
            const rescued = hud.rescueProgress.rescuedHeroIds.includes(m.heroId);
            return (
              <button type="button" key={m.heroId} aria-pressed={m === mission}
                className={getHeroFrameClass(m.tier)} onClick={() => setSelectedHeroId(m.heroId)}
                style={{ '--tint': m.accentHex } as React.CSSProperties}>
                <div>{portraits.has(m.heroId) && <img src={portraits.get(m.heroId)} alt="" />}</div>
                <div><b>{hero.name}</b><TierBadge tier={m.tier} size="xs" />
                  <em>{rescued ? tr('Đã chiêu mộ ✓', 'Recruited ✓') :
                    t('rescue.seals', { count: m.requiredSealCount })}</em>
                </div>
              </button>
            );
          })}
          <article className="lg-art">
            <b style={{ color: mission.accentHex }}>R · {tr('Tuyệt kỹ riêng', 'Exclusive skill')}</b>
            {artDescription(mission.heroId)}
          </article>
        </aside>
        <section key={mission.heroId + activeTab} tabIndex={0}>
          <small style={{ color: mission.accentHex }}>{isEn ? mission.titleEn : mission.titleVi}
            {isAlreadyRescued && tr(' · Đã gia nhập', ' · Recruited')}</small>
          {activeTab === 'clues' ? clues.map(c => (
            <article key={c.id}>
              <h3>{isEn ? c.speakerNameEn : c.speakerNameVi}</h3>
              <em>{isEn ? c.stageOriginEn : c.stageOriginVi}</em>
              <p>{discoveredClueSet.has(c.id) ? isEn ? c.quoteEn : c.quoteVi : t('rescue.unknown')}</p>
            </article>
          )) : (
            <>
              <p>{t('rescue.rule')}</p>
              <article className="lg-trial">
                <b>{isEn ? mission.bossNameEn : mission.bossNameVi}</b>
                <p>{isEn ? mission.callToTeam.summaryEn : mission.callToTeam.summaryVi}</p>
              </article>
              {mission.branchSteps.map(step => (
                <article key={step.stepIndex}>
                  <h3>{isEn ? step.titleEn : step.titleVi}</h3>
                  <p>{isEn ? step.narrativeEn : step.narrativeVi}</p>
                  <div className="lg-options">
                    {step.options.map(opt => {
                      const active = currentBranches[step.stepIndex] === opt.id;
                      return (
                        <button type="button" key={opt.id} aria-pressed={active}
                          onClick={() => pickBranch(step.stepIndex, opt.id)}>
                          {active && '✓ '}{isEn ? opt.labelEn : opt.labelVi}
                          <em>{isEn ? opt.detailEn : opt.detailVi}</em>
                        </button>
                      );
                    })}
                  </div>
                </article>
              ))}
            </>
          )}
        </section>
      </div>
      <footer>
        <span aria-live="polite">{status}
          {missing.length > 0 && <em>{tr('Còn thiếu', 'Missing')} · {missing.map(s => isEn ? s.modeNameEn : s.modeNameVi).join(' / ')}</em>}
        </span>
        <button type="button" onClick={onOpenCelestialGate}>{t('gate.title')}</button>
        <button className="lg-primary" type="button" disabled={!gateCheck.unlocked || !allBranchesPicked}
          onClick={() => onLaunchRescue(mission.heroId, orderedSelectedBranches)}>
          {tr('Xuất kích', 'Launch')}
        </button>
      </footer>
    </LegendaryDialog>
  );
};
