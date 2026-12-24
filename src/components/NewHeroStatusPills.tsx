import {
  Clock,
  Crosshair,
  Eye,
  Flame,
  Ghost,
  Shield,
  Sparkles,
  Swords,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import { HeroPillIcon, HeroPillTone, HeroStatusPill, HudSnapshot } from '../game/types';
import { useI18n } from '../i18n/I18nProvider';

export const HERO_PILL_ICONS: Record<HeroPillIcon, typeof Flame> = {
  sword: Swords,
  flame: Flame,
  shield: Shield,
  clock: Clock,
  ghost: Ghost,
  zap: Zap,
  sparkle: Sparkles,
  wind: Wind,
  eye: Eye,
  crosshair: Crosshair,
  users: Users,
};

const TONE_CLASS_MAP: Record<HeroPillTone, string> = {
  default: '',
  buff: 'empowered',
  danger: 'venom-danger',
  empowered: 'empowered',
  aberration: 'aberration',
  stealth: 'stealth',
};

export function getHeroPillClassName(pill: HeroStatusPill): string {
  const variant = pill.cssClass ?? TONE_CLASS_MAP[pill.tone];
  return variant ? `buff-pill ${variant}` : 'buff-pill';
}

export function NewHeroStatusPills({ hud }: { hud: HudSnapshot }) {
  const { tx } = useI18n();
  return (
    <>
      {hud.statusPills.map((pill) => {
        const Icon = HERO_PILL_ICONS[pill.icon] ?? Sparkles;
        return (
          <div key={pill.id} className={getHeroPillClassName(pill)}>
            <Icon size={14} /> {tx(pill.label)}
            {pill.value ? ` ${tx(String(pill.value))}` : ''}
            {pill.detail ? ` ${tx(pill.detail)}` : ''}
          </div>
        );
      })}
    </>
  );
}
