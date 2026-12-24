import { HERO_TIER_META } from '../game/features/heroTierSystem';
import { HeroTier } from '../game/types';
import { useI18n } from '../i18n/I18nProvider';

interface TierBadgeProps {
  tier: HeroTier;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function TierBadge({
  tier,
  size = 'sm',
  className = '',
}: TierBadgeProps) {
  const { tr } = useI18n();
  const meta = HERO_TIER_META[tier];
  const isTop = tier === 'SS' || tier === 'S+';

  return (
    <span
      className={`tier-badge tier-${tier.toLowerCase().replace('+', '-plus')} size-${size} ${
        isTop ? 'top-tier' : ''
      } font-display ${className}`}
      style={{
        background: meta.bgGradient,
        borderColor: meta.borderColor,
        boxShadow: isTop ? `0 0 14px ${meta.glow}` : `0 0 8px ${meta.glow}`,
      }}
      title={tr(`Hạng ${meta.tier}`, `Rank ${meta.tier}`)}
    >
      <span className="tier-badge-code">{meta.tier}</span>
    </span>
  );
}
