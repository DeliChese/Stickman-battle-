import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { Check, Layers, UserRound } from 'lucide-react';
import { HERO_TIER_META, SHARDS_PER_HERO, isHeroOwned, isLegendaryRescueTier } from '../game/features/heroTierSystem';
import type { CharacterDefinition, CharacterId } from '../game/types';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import { TierBadge } from './TierBadge';
import { useI18n } from '../i18n/I18nProvider';

interface HeroShardExchangeProps {
  heroes: readonly CharacterDefinition[];
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  onExchange: (heroId: CharacterId) => void;
}

export function HeroShardExchange({
  heroes, heroLevels, heroCopies, heroShards, onExchange,
}: HeroShardExchangeProps) {
  const { tr } = useI18n();
  const exchangeableHeroes = useMemo(
    () => heroes.filter((hero) => !hero.rescueOnly && !isLegendaryRescueTier(hero.tier)),
    [heroes]
  );
  const heroIds = useMemo(() => exchangeableHeroes.map((hero) => hero.id), [exchangeableHeroes]);
  const portraits = useHeroPortraits(heroIds);

  return (
    <div className="shop-body-scroll">
      <div className="shard-exchange-header">
        <h2 className="font-display">{tr('Đổi mảnh tướng', 'Hero Shard Exchange')}</h2>
        <p>{tr(`${SHARDS_PER_HERO} mảnh để mở khóa hoặc nhận thêm một bản sao.`, `${SHARDS_PER_HERO} shards to unlock or gain +1 duplicate copy.`)}</p>
      </div>
      <div className="shard-exchange-grid">
        {exchangeableHeroes.map((hero) => {
          const tier = HERO_TIER_META[hero.tier];
          const owned = isHeroOwned(hero.id, heroLevels, heroCopies, hero.tier);
          const shards = heroShards[hero.id] ?? 0;
          const portrait = portraits.get(hero.id);

          return (
            <article key={hero.id} className="shard-exchange-card" style={{ '--card-accent': tier.color } as CSSProperties}>
              {portrait ? (
                <img className="shard-exchange-portrait" src={portrait} alt="" />
              ) : (
                <UserRound className="shard-exchange-placeholder" aria-hidden="true" />
              )}
              <div className="shard-exchange-tags">
                <TierBadge tier={hero.tier} size="sm" />
                {owned && <span className="shard-owned-tag"><Check size={12} /> {tr('Đã có', 'Owned')}</span>}
              </div>
              <div className="shard-exchange-info">
                <h3 className="font-display">{hero.name}</h3>
                <div className="shard-exchange-count"><Layers size={13} /> {shards}/{SHARDS_PER_HERO} {tr('mảnh', 'shards')}</div>
                <progress aria-label={tr(`Mảnh ${hero.name}`, `${hero.name} shards`)} value={Math.min(shards, SHARDS_PER_HERO)} max={SHARDS_PER_HERO} />
                <button
                  type="button"
                  className="shard-exchange-btn font-display"
                  disabled={shards < SHARDS_PER_HERO}
                  aria-label={tr(`Đổi ${SHARDS_PER_HERO} mảnh ${hero.name}`, `Exchange ${SHARDS_PER_HERO} ${hero.name} shards`)}
                  onClick={() => onExchange(hero.id)}
                >
                  {tr('Đổi', 'Exchange')}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
