import { HERO_TIER_META } from '../game/features/heroTierSystem';
import { HeroTier } from '../game/types';

interface TierBadgeProps {
  tier: HeroTier;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function TierBadge({
  tier,
  size = 'sm',
  showLabel = false,
  className = '',
}: TierBadgeProps) {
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
      title={`Hạng ${meta.tier} · ${meta.labelVi}`}
    >
      <span className="tier-badge-code">{meta.tier}</span>
      {showLabel && <span className="tier-badge-label">{meta.labelVi}</span>}
    </span>
  );
}
