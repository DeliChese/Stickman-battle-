import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, ShieldAlert, Skull, Sparkles, Swords } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import { GoldAmount } from './GoldAmount';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import {
  ELITE_CONTRACTS,
  getEliteContractClearedTiers,
  getEliteTierReward,
  getEliteTierScaling,
  getEliteTierTraits,
  isEliteContractUnlocked,
  type EliteContractId,
  type EliteTier,
} from '../game/features/eliteBattle';
import type { HudSnapshot } from '../game/types';
import emeraldIcon from '../assets/images/emerald.webp';
import './eliteBattle.css';

interface EliteBattleOverlayProps {
  hud: HudSnapshot;
  onBack: () => void;
  onStartEliteContract: (contractId: EliteContractId, tier: EliteTier) => void;
}

const TIERS: readonly EliteTier[] = [1, 2, 3];

export function EliteBattleOverlay({ hud, onBack, onStartEliteContract }: EliteBattleOverlayProps) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<EliteContractId>(ELITE_CONTRACTS[0].id);
  const [tier, setTier] = useState<EliteTier>(1);

  const selectedContract = useMemo(
    () => ELITE_CONTRACTS.find((c) => c.id === selectedId) ?? ELITE_CONTRACTS[0],
    [selectedId]
  );

  const unlocked = isEliteContractUnlocked(
    selectedContract.id,
    hud.campaignProgress,
    hud.expansionProgress
  );
  const clearedTiers = getEliteContractClearedTiers(hud.eliteProgress, selectedContract.id);
  const scaling = getEliteTierScaling(selectedContract, tier);
  const traits = getEliteTierTraits(selectedContract, tier);
  const reward = getEliteTierReward(selectedContract.id, tier);
  const activeHero = CHARACTER_DEFINITIONS[hud.characterId];
  const tierLabel = (lv: EliteTier) =>
    lv === 1 ? t('elite.tierI') : lv === 2 ? t('elite.tierII') : t('elite.tierIII');

  return (
    <div className="elite-ov" role="dialog" aria-label={t('elite.title')}>
      <header className="elite-header">
        <div className="elite-header-left">
          <button type="button" className="bh-back-btn font-display" onClick={onBack}>
            <ArrowLeft size={16} /> {t('elite.backModes')}
          </button>
          <div>
            <h2 className="elite-title font-display">{t('elite.title')}</h2>
            <p className="elite-subtitle">{t('elite.subtitle')}</p>
          </div>
        </div>
      </header>

      <div className="elite-body">
        <div className="elite-list" role="listbox" aria-label={t('elite.title')}>
          {ELITE_CONTRACTS.map((c) => {
            const isOpen = isEliteContractUnlocked(c.id, hud.campaignProgress, hud.expansionProgress);
            const done = getEliteContractClearedTiers(hud.eliteProgress, c.id);
            return (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={c.id === selectedContract.id}
                className={`elite-row ${c.id === selectedContract.id ? 'selected' : ''} ${isOpen ? '' : 'locked'}`}
                style={{ '--contract-accent': c.accentHex } as React.CSSProperties}
                onClick={() => setSelectedId(c.id)}
              >
                <div className="elite-row-top">
                  <span className="elite-row-name font-display">
                    #{c.order} {t(`elite.contract.${c.id}.name`)}
                  </span>
                  {!isOpen ? <Lock size={14} color="#94a3b8" /> : null}
                </div>
                <div className="elite-row-meta">
                  <span>{t(`maps.${c.regionId}.name`)}</span>
                  <span className="elite-tier-pips" aria-label={t('elite.tierClearedCount', { cleared: done.length })}>
                    {TIERS.map((lv) => (
                      <i key={lv} className={`elite-tier-pip ${done.includes(lv) ? 'done' : ''}`} />
                    ))}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <section
          className="elite-detail"
          style={{ '--contract-accent': selectedContract.accentHex } as React.CSSProperties}
        >
          <div>
            <div className="elite-detail-kicker font-display">
              {t(`maps.${selectedContract.regionId}.name`)} · {t(`elite.contract.${selectedContract.id}.title`)}
            </div>
            <h3 className="elite-detail-name font-display">
              {t(`elite.contract.${selectedContract.id}.name`)}
            </h3>
            <p className="elite-detail-desc">{t(`elite.contract.${selectedContract.id}.desc`)}</p>
          </div>

          <div className="elite-break-banner font-display">
            <ShieldAlert size={17} />
            <span>{t('elite.guardBreakCallout')}</span>
          </div>

          <div className="elite-tier-selector">
            {TIERS.map((lv) => {
              const isCleared = clearedTiers.includes(lv);
              const sc = getEliteTierScaling(selectedContract, lv);
              return (
                <button
                  key={lv}
                  type="button"
                  className={`elite-tier-btn font-display ${tier === lv ? 'active' : ''}`}
                  onClick={() => setTier(lv)}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                    {tierLabel(lv)}
                    {isCleared && <CheckCircle2 size={14} color="#4ade80" />}
                  </span>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>
                    {t('elite.recPower')} {sc.recommendedPower}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <div className="elite-section-label font-display">{t('elite.activeTraits')}</div>
            <div className="elite-trait-grid">
              {traits.map((traitId) => (
                <div key={traitId} className="elite-trait-chip">
                  <strong>{t(`traits.${traitId}.name`)}</strong>
                  <span>{t(`traits.${traitId}.desc`)}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="elite-section-label font-display">{t('elite.arenaMod')}</div>
            <div className="elite-trait-chip" style={{ borderColor: scaling.modifierId ? 'rgba(250, 204, 21, 0.45)' : undefined }}>
              {scaling.modifierId ? (
                <>
                  <strong style={{ color: '#fde047' }}>{t(`modifiers.${scaling.modifierId}.name`)}</strong>
                  <span>{t(`modifiers.${scaling.modifierId}.desc`)}</span>
                </>
              ) : (
                <span>{t('elite.noArenaMod')}</span>
              )}
            </div>
          </div>

          <div className="elite-rewards-box">
            <div className="elite-reward-card">
              <div className="elite-section-label font-display" style={{ marginBottom: 0 }}>
                <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {t('elite.rewardsFirst')}
              </div>
              <div className="elite-reward-row font-display">
                <GoldAmount>+{reward.souls}</GoldAmount>
                <span className="elite-reward-emerald">
                  <img src={emeraldIcon} alt={t('common.emeralds')} />+{reward.emeralds}
                </span>
                <span style={{ color: '#c4b5fd' }}>
                  {t('postMatch.shardsEarned', { count: reward.shards, hero: activeHero.name })}
                </span>
              </div>
            </div>
            <div className="elite-reward-card">
              <div className="elite-section-label font-display" style={{ marginBottom: 0 }}>
                {t('elite.rewardsRepeat')}
              </div>
              <div className="elite-reward-row font-display">
                <GoldAmount>+{reward.repeatSouls}</GoldAmount>
              </div>
            </div>
          </div>

          <div className="elite-cta-row">
            <span style={{ fontSize: 12, color: unlocked ? '#94a3b8' : '#fda4af' }}>
              {unlocked
                ? selectedContract.unlockedByDefault
                  ? t('elite.alwaysUnlocked')
                  : t('common.unlocked')
                : t('elite.lockMap', { map: t(`maps.${selectedContract.regionId}.name`) })}
            </span>
            <button
              type="button"
              className="elite-challenge-btn font-display"
              disabled={!unlocked}
              onClick={() => onStartEliteContract(selectedContract.id, tier)}
            >
              {unlocked ? <Swords size={18} /> : <Skull size={18} />}
              {t('elite.challenge')} {tierLabel(tier)}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
