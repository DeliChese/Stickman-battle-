import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Check, Film, RotateCcw, Sparkles, Swords, X } from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import {
  HERO_TIER_META,
  HeroRecruitPullResult,
  getHeroResonanceBonus,
} from '../game/features/heroTierSystem';
import { CharacterId } from '../game/types';
import { ChindRevealCinematic2D } from './ChindRevealCinematic2D';
import { HeroInGamePreviewCanvas } from './HeroInGamePreviewCanvas';
import { TierBadge } from './TierBadge';

interface HeroRevealOverlayProps {
  pull: HeroRecruitPullResult;
  totalCopies: number;
  muted?: boolean;
  onSelectHero: (heroId: CharacterId) => void;
  onRollAgain: () => void;
  onClose: () => void;
}

export function HeroRevealOverlay({
  pull,
  totalCopies,
  muted = false,
  onSelectHero,
  onRollAgain,
  onClose,
}: HeroRevealOverlayProps) {
  const hero = CHARACTER_DEFINITIONS[pull.heroId];
  const tierMeta = HERO_TIER_META[pull.tier];
  const resonance = getHeroResonanceBonus(totalCopies);

  const shouldPlay3D = pull.has3DCinematic && pull.heroId === 'chind';
  const [stage, setStage] = useState<'cinematic' | 'banner'>(shouldPlay3D ? 'cinematic' : 'banner');
  const [flourishCount, setFlourishCount] = useState(0);

  const bannerRootRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const tierStampRef = useRef<HTMLDivElement | null>(null);
  const quoteRef = useRef<HTMLDivElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);

  // Reset stage whenever a new pull object arrives
  useEffect(() => {
    setStage(pull.has3DCinematic && pull.heroId === 'chind' ? 'cinematic' : 'banner');
  }, [pull]);

  // GSAP choreographed Banner + In-Game Frame reveal -> Tier Stamp Slam -> Quote fade-in!
  useEffect(() => {
    if (stage !== 'banner') return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      if (frameRef.current) {
        tl.fromTo(
          frameRef.current,
          { opacity: 0, scale: 0.86, y: 24 },
          { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'power3.out' }
        );
      }

      if (tierStampRef.current) {
        tl.fromTo(
          tierStampRef.current,
          { opacity: 0, scale: 2.8, rotation: -12 },
          { opacity: 1, scale: 1, rotation: 0, duration: 0.44, ease: 'expo.out' },
          '-=0.12'
        );
      }

      if (pull.tier === 'SS' || pull.tier === 'S+') {
        if (bannerRootRef.current) {
          tl.to(
            bannerRootRef.current,
            {
              x: 4,
              duration: 0.04,
              yoyo: true,
              repeat: 3,
              clearProps: 'x',
            },
            '-=0.32'
          );
        }
      }

      if (quoteRef.current) {
        tl.fromTo(
          quoteRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.36, ease: 'power2.out' },
          '-=0.16'
        );
      }

      if (actionsRef.current) {
        tl.fromTo(
          actionsRef.current,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' },
          '-=0.18'
        );
      }
    }, bannerRootRef);

    return () => {
      ctx.revert();
    };
  }, [stage, pull]);

  if (stage === 'cinematic' && pull.heroId === 'chind') {
    return (
      <ChindRevealCinematic2D
        muted={muted}
        onComplete={() => setStage('banner')}
      />
    );
  }

  return (
    <div
      className="hero-reveal-overlay"
      role="dialog"
      aria-label={`Chiêu mộ thành công ${hero.name} hạng ${pull.tier}`}
    >
      <div
        ref={bannerRootRef}
        className={`hero-reveal-banner tier-${pull.tier.toLowerCase().replace('+', '-plus')}`}
        style={{
          ['--tier-color' as string]: tierMeta.color,
          ['--tier-glow' as string]: tierMeta.glow,
          ['--hero-accent' as string]: hero.accentHex,
        }}
      >
        {/* Top bar: Status + Close */}
        <div className="hero-reveal-topbar">
          <div className="hero-reveal-kicker font-display">
            <span style={{ color: tierMeta.color }}>CHIÊU MỘ THÀNH CÔNG</span>
            <span aria-hidden="true">·</span>
            <span>{pull.isNew ? 'TƯỚNG MỚI' : `CỘNG HƯỞNG ${resonance.label} (+${resonance.bonusPct}% ATK & HP)`}</span>
            {pull.wasTestForced && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: '#fde047' }}>CHẾ ĐỘ THỬ NGHIỆM</span>
              </>
            )}
          </div>
          <button
            type="button"
            className="arm-icon-close"
            onClick={onClose}
            aria-label="Đóng màn hình nhận tướng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Main Split: Left In-Game Hero Frame + Right Identity, Tier Slam & Quote */}
        <div className="hero-reveal-stage">
          {/* Central In-Game Character Frame (live rig canvas — NOT 3D video) */}
          <div
            ref={frameRef}
            className="hero-reveal-frame"
            style={{
              borderColor: tierMeta.borderColor,
              boxShadow: `0 0 42px ${tierMeta.glow}, inset 0 0 36px ${tierMeta.glow}`,
            }}
            onClick={() => setFlourishCount((c) => c + 1)}
            title="Bấm vào khung để xem tướng xuất chiêu dạng in-game"
          >
            {/* Corner ornaments */}
            <span className="frame-corner tl" style={{ borderColor: tierMeta.color }} />
            <span className="frame-corner tr" style={{ borderColor: tierMeta.color }} />
            <span className="frame-corner bl" style={{ borderColor: tierMeta.color }} />
            <span className="frame-corner br" style={{ borderColor: tierMeta.color }} />

            <HeroInGamePreviewCanvas
              heroId={pull.heroId}
              actionTrigger={flourishCount}
              width={320}
              height={340}
            />

            <div className="hero-reveal-frame-footer font-display">
              <span>{hero.name}</span>
              <span aria-hidden="true">·</span>
              <span style={{ color: hero.accentHex }}>Bấm xem xuất chiêu</span>
            </div>
          </div>

          {/* Right Identity Column: Dramatic Tier Slam + Hero Info + Signature Quote */}
          <div className="hero-reveal-info">
            <div ref={tierStampRef} className="hero-reveal-tier-stamp">
              <div
                className="tier-emblem-hero font-display"
                style={{
                  background: tierMeta.bgGradient,
                  borderColor: tierMeta.borderColor,
                  boxShadow: `0 0 36px ${tierMeta.glow}`,
                }}
              >
                <span className="tier-emblem-rank">{tierMeta.tier}</span>
                <span className="tier-emblem-sub">{tierMeta.labelVi.toUpperCase()}</span>
              </div>
              <TierBadge tier={pull.tier} size="md" showLabel />
            </div>

            <div className="hero-reveal-identity">
              <h2 className="hero-reveal-name font-display" style={{ color: hero.accentHex }}>
                {hero.name}
              </h2>
              <div className="hero-reveal-meta font-display">
                <span>{hero.titleVi}</span>
                <span aria-hidden="true">·</span>
                <span>{hero.roleLabelVi}</span>
                <span aria-hidden="true">·</span>
                <span>{hero.weaponName}</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: '#facc15' }}>{hero.difficultyStars}★</span>
              </div>
            </div>

            <div ref={quoteRef} className="hero-reveal-quote-box">
              <p className="hero-reveal-quote">“{hero.summonQuote}”</p>
              <div className="hero-reveal-stats-line font-display">
                <span>HP <strong>{hero.stats.maxHp}</strong></span>
                <span aria-hidden="true">·</span>
                <span>ATK <strong>{hero.stats.baseAtk}</strong></span>
                <span aria-hidden="true">·</span>
                <span>CRIT <strong>{Math.round(hero.stats.critRate * 100)}%</strong></span>
                {pull.soulsOverflow > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: '#fde047' }}>+{pull.soulsOverflow} Souls (C6 dư)</span>
                  </>
                )}
              </div>
            </div>

            <div ref={actionsRef} className="hero-reveal-actions">
              <button
                type="button"
                className="hero-reveal-primary font-display"
                style={{
                  background: tierMeta.bgGradient,
                  boxShadow: `0 8px 26px ${tierMeta.glow}`,
                }}
                onClick={() => {
                  onSelectHero(pull.heroId);
                  onClose();
                }}
              >
                <Check size={16} /> Chọn {hero.name}
              </button>

              <button
                type="button"
                className="hero-reveal-sec font-display"
                onClick={onRollAgain}
              >
                <Sparkles size={15} /> Chiêu Mộ Tiếp
              </button>

              {shouldPlay3D && (
                <button
                  type="button"
                  className="hero-reveal-sec font-display"
                  onClick={() => setStage('cinematic')}
                >
                  <Film size={15} /> Xem Lại Intro
                </button>
              )}

              <button
                type="button"
                className="hero-reveal-sec font-display"
                onClick={() => setFlourishCount((c) => c + 1)}
              >
                <Swords size={15} /> Xuất Chiêu
              </button>

              <button
                type="button"
                className="hero-reveal-sec font-display"
                onClick={onClose}
              >
                <RotateCcw size={14} /> Đóng
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
