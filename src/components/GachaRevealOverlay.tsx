import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { GoldAmount } from './GoldAmount';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, FastForward, Gem, Layers, Sparkles } from 'lucide-react';
import emeraldIcon from '../assets/images/emerald.webp';
import { sound } from '../game/audio';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { GEAR_BY_ID, RUNE_BY_ID } from '../game/features/gearCatalog';
import { GEAR_SLOT_LABELS, RARITY_META, RUNE_COLOR_META } from '../game/features/gearTypes';
import type { GachaPullResult } from '../game/features/gearTypes';
import { HERO_TIER_META } from '../game/features/heroTierSystem';
import type { EmeraldGachaPullResult, HeroRecruitPullResult } from '../game/features/heroTierSystem';
import type { CharacterId } from '../game/types';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import { GearGlyph } from './GearIcon';
import { HeroInGamePreviewCanvas } from './HeroInGamePreviewCanvas';
import './gachaReveal.css';

export type GachaRevealBatch =
  | { kind: 'recruit'; results: HeroRecruitPullResult[] }
  | { kind: 'gear'; results: GachaPullResult[] }
  | { kind: 'emerald'; results: EmeraldGachaPullResult[] };

const REVEAL_TITLES = {
  recruit: 'Chiêu mộ tướng',
  gear: 'Đúc cổ vật',
  emerald: 'Gacha Ngọc Lục Bảo',
};

const FLIP_MS = 720;
const REDUCED_FLIP_MS = 360;
const REVEAL_CUE_MS = 300;
const STAGGER_MS = 100;
const DEAL_STAGGER_MS = 42;
const MOTION_KEY = 'stickman_gacha_motion';

interface RewardCard {
  title: string;
  detail: ReactNode;
  rank: string;
  color: string;
  heroId?: CharacterId;
  isShard?: boolean;
  isSsHero?: boolean;
  isRainbow?: boolean;
  impact: 0 | 1 | 2;
  icon?: ReactNode;
  badge?: string;
}

interface CardOpening {
  delay: number;
  settled: boolean;
}

function getReducedMotion(): boolean {
  const systemPreference = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const preference = window.localStorage.getItem(MOTION_KEY);
    return preference === null ? systemPreference : preference === 'reduced';
  } catch {
    return systemPreference;
  }
}

function describeEmerald(amount: number, rarity: EmeraldGachaPullResult['rarity'], pity = false): RewardCard {
  const meta = RARITY_META[rarity];
  return {
    title: 'Ngọc Lục Bảo',
    detail: `+${amount} ngọc`,
    rank: meta.labelVi,
    color: meta.color,
    impact: amount >= 25 ? 2 : amount >= 8 ? 1 : 0,
    icon: <img className="gacha-emerald-art" src={emeraldIcon} alt="" />,
    badge: pity ? 'Bảo đảm' : undefined,
  };
}

function describeRecruit(result: HeroRecruitPullResult): RewardCard {
  if (result.kind !== 'emeralds' && result.heroId && result.tier) {
    const hero = CHARACTER_DEFINITIONS[result.heroId];
    const meta = HERO_TIER_META[result.tier];
    if (result.kind === 'shards') {
      return {
        title: hero.name,
        detail: `+${result.shardAmount} mảnh`,
        rank: `Hạng ${result.tier}`,
        color: meta.color,
        heroId: hero.id,
        isShard: true,
        impact: result.tier === 'SS' || result.tier === 'S+' ? 1 : 0,
        icon: <Layers />,
      };
    }
    return {
      title: hero.name,
      detail: result.isNew ? hero.titleVi : result.addedSpareCopy ? '+1 bản sao' : <GoldAmount>+{result.soulsOverflow} Xu Vàng</GoldAmount>,
      rank: `Hạng ${result.tier}`,
      color: meta.color,
      heroId: hero.id,
      isSsHero: result.tier === 'SS',
      impact: result.tier === 'SS' || result.tier === 'S+' ? 2 : result.tier === 'S' ? 1 : 0,
      badge: result.isNew ? 'Tướng mới' : undefined,
    };
  }
  return describeEmerald(result.emeraldAmount ?? 0, result.emeraldRarity ?? 'common');
}

function describeGear(result: GachaPullResult): RewardCard {
  const gear = result.kind === 'gear' ? GEAR_BY_ID[result.id] : undefined;
  const rune = result.kind === 'rune' ? RUNE_BY_ID[result.id] : undefined;
  const meta = RARITY_META[result.rarity];
  return {
    title: gear?.name ?? rune?.name ?? result.id,
    detail: gear ? GEAR_SLOT_LABELS[gear.slot].shortVi : rune ? `Ngọc ${RUNE_COLOR_META[rune.color].shortVi}` : 'Cổ vật',
    rank: meta.labelVi,
    color: meta.color,
    impact: result.rarity === 'rainbow' || result.rarity === 'mythic' || result.rarity === 'legendary' ? 2 : result.rarity === 'epic' ? 1 : 0,
    isRainbow: result.rarity === 'rainbow',
    icon: gear ? <GearGlyph icon={gear.icon} size={48} color={meta.color} /> : <Gem />,
    badge: result.pityTriggered !== 'none' ? 'Bảo đảm' : result.isNew ? 'Mới' : undefined,
  };
}

export function GachaRevealOverlay({ batch, onClose }: { batch: GachaRevealBatch; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openAllRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const timers = useRef(new Set<number>());
  const titleId = useId();
  const hintId = useId();
  const [reveals, setReveals] = useState<ReadonlyMap<number, CardOpening>>(() => new Map());
  const [skipped, setSkipped] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(getReducedMotion);
  const cards = useMemo(() => {
    switch (batch.kind) {
      case 'recruit': return batch.results.map(describeRecruit);
      case 'gear': return batch.results.map(describeGear);
      case 'emerald': return batch.results.map((result) => describeEmerald(result.amount, result.rarity, result.pityTriggered));
    }
  }, [batch]);
  const heroIds = useMemo(() => cards.flatMap((card) => card.heroId ? [card.heroId] : []), [cards]);
  const portraits = useHeroPortraits(heroIds);
  const remaining = cards.length - reveals.size;
  const finished = skipped || (remaining === 0 && [...reveals.values()].every((card) => card.settled));
  const flipDuration = reduceMotion ? REDUCED_FLIP_MS : FLIP_MS;

  const changeMotion = (reduced: boolean) => {
    setReduceMotion(reduced);
    try {
      window.localStorage.setItem(MOTION_KEY, reduced ? 'reduced' : 'full');
    } catch {
      // The preference stays available for this reveal if storage is unavailable.
    }
  };

  const schedule = (callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      callback();
    }, delay);
    timers.current.add(timer);
  };

  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
  };

  const openCards = (indices: number[]) => {
    const unopened = indices.filter((index) => !reveals.has(index));
    if (!unopened.length || skipped) return;
    const openings = unopened.map((index, order) => ({ index, delay: order * (reduceMotion ? 50 : STAGGER_MS) }));
    setReveals((current) => {
      const next = new Map(current);
      for (const { index, delay } of openings) next.set(index, { delay, settled: false });
      return next;
    });

    const strongest = openings.reduce((best, card) => cards[card.index].impact > cards[best.index].impact ? card : best);
    if (strongest.delay > 0) sound.playUiClick();
    schedule(() => sound.playGachaReveal(cards[strongest.index].impact), strongest.delay + (reduceMotion ? 140 : REVEAL_CUE_MS));
    for (const { index, delay } of openings) {
      schedule(() => setReveals((current) => new Map(current).set(index, { delay, settled: true })), delay + flipDuration);
    }
  };

  const skipReveal = () => {
    clearTimers();
    setSkipped(true);
  };

  const finishOrClose = () => {
    if (finished) onClose();
    else skipReveal();
  };

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    // Focus a stationary control so the browser does not scroll to a card mid-flight.
    if (openAllRef.current) openAllRef.current.autofocus = true;
    dialog?.showModal();
    return () => {
      clearTimers();
      dialog?.close();
    };
  }, []);

  useEffect(() => {
    if (finished) doneRef.current?.focus({ preventScroll: true });
  }, [finished]);

  // Repeated SS copies share a single live preview per character in the batch.
  const liveHeroes = new Set<CharacterId>();

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`gacha-reveal-dialog font-display${reduceMotion ? ' reduced' : ''}${skipped ? ' instant' : ''}`}
      aria-labelledby={titleId}
      aria-describedby={hintId}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          finishOrClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        finishOrClose();
      }}
    >
      <header className="gacha-reveal-header">
        <h2 id={titleId}>{REVEAL_TITLES[batch.kind]} <small>×{cards.length}</small></h2>
        <p id={hintId}>{finished ? 'Kết quả lượt quay' : 'Chạm thẻ để lật và xem phần thưởng'}</p>
      </header>

      <div className="gacha-reveal-stage">
        <div className={`gacha-reveal-grid ${cards.length === 1 ? 'single' : 'batch'}`}>
          {cards.map((card, index) => {
            const opening = reveals.get(index);
            const revealed = skipped || Boolean(opening);
            const settled = skipped || Boolean(opening?.settled);
            const portrait = card.heroId && portraits.get(card.heroId);
            const liveHeroId = card.isSsHero && card.heroId && settled && !skipped && !reduceMotion && !liveHeroes.has(card.heroId)
              ? card.heroId
              : undefined;
            if (liveHeroId) liveHeroes.add(liveHeroId);
            const style = {
              '--card-accent': revealed ? card.color : '#b4a6f6',
              '--deal-delay': `${index * DEAL_STAGGER_MS}ms`,
              '--deal-wide-x': 2 - (index % 5),
              '--deal-wide-y': 0.5 - Math.floor(index / 5),
              '--deal-narrow-x': index === 9 ? 0 : 1 - (index % 3),
              '--deal-narrow-y': 1.5 - Math.floor(index / 3),
              '--flip-delay': `${opening?.delay ?? 0}ms`,
              '--flip-duration': `${flipDuration}ms`,
            } as CSSProperties;
            return (
              <div className="gacha-reveal-slot" key={index} style={style}>
                <article className={`gacha-reveal-card${revealed ? ` is-open impact-${card.impact}` : ''}${settled ? ' is-settled' : ''}`}>
                  <div className="gacha-reveal-flip">
                    <div className="gacha-reveal-face gacha-reveal-back" aria-hidden="true">
                      <div className="gacha-back-seal"><Sparkles /></div>
                      <span>Lật thẻ</span>
                    </div>
                    <div className={`gacha-reveal-face gacha-reveal-front${revealed && card.isRainbow ? ' rainbow-gear' : ''}`} aria-hidden={!settled}>
                      <div className="gacha-reveal-rank">{card.rank}</div>
                      <div className="gacha-reveal-art" aria-hidden="true">
                        {card.isShard ? (
                          <div className="gacha-shard-card">
                            {portrait ? <img className="gacha-shard-portrait" src={portrait} alt="" /> : <Layers />}
                          </div>
                        ) : (
                          <>
                            {liveHeroId && <div className="gacha-live-portrait">
                              <HeroInGamePreviewCanvas heroId={liveHeroId} actionTrigger={1} compact />
                            </div>}
                            {portrait ? <img src={portrait} alt="" /> : card.icon ?? <Sparkles />}
                          </>
                        )}
                        {card.isSsHero && revealed && <span className={`gacha-hero-signature ${card.heroId}`} />}
                      </div>
                      <div className="gacha-reveal-info">
                        <h3>{card.title}</h3>
                        <p>{card.detail}</p>
                        {card.badge && <span className="gacha-reveal-badge">{card.badge}</span>}
                      </div>
                    </div>
                  </div>
                  {revealed && !skipped && <span className="gacha-reveal-burst" aria-hidden="true" />}
                  <button
                    type="button"
                    className="gacha-card-trigger"
                    aria-label={revealed ? `Thẻ ${index + 1} đã lật` : `Lật thẻ ${index + 1}`}
                    aria-disabled={revealed}
                    tabIndex={revealed ? -1 : 0}
                    onClick={() => openCards([index])}
                  />
                </article>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="gacha-reveal-controls">
        <div className="gacha-reveal-actions">
          {finished ? (
            <button ref={doneRef} type="button" className="gacha-reveal-action primary" onClick={onClose}>
              <Check size={16} /> Xong
            </button>
          ) : (
            <>
              <button
                ref={openAllRef}
                type="button"
                className="gacha-reveal-action primary"
                disabled={remaining === 0}
                onClick={() => openCards(cards.map((_, index) => index))}
              >
                <Sparkles size={16} /> Mở tất
              </button>
              <button type="button" className="gacha-reveal-action" onClick={skipReveal}>
                <FastForward size={16} /> Bỏ qua
              </button>
            </>
          )}
        </div>
        {!skipped && reveals.size === 0 && (
          <label className="gacha-motion-choice">
            <input type="checkbox" checked={!reduceMotion} onChange={(event) => changeMotion(!event.target.checked)} />
            Hiệu ứng đầy đủ
          </label>
        )}
      </footer>
    </dialog>,
    document.body,
  );
}
