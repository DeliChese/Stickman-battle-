import { RAINBOW_CARDS } from '../game/features/gearCatalog';
import type { InventoryState } from '../game/features/gearTypes';
import { GearGlyph } from './GearIcon';
import { useI18n } from '../i18n/I18nProvider';

export function RainbowGearCollection({ gear, showRate = false }: {
  gear: InventoryState['gear'];
  showRate?: boolean;
}) {
  const { tx, tr } = useI18n();
  const owned = RAINBOW_CARDS.filter((card) => gear[card.id] > 0).length;
  return (
    <section className="rainbow-collection" aria-label={tr('Bộ sưu tập Thẻ Cầu Vồng', 'Rainbow Card Collection')}>
      <header>
        <strong>{tr('Thẻ Cầu Vồng', 'Rainbow Cards')}</strong>
        <span>{tr(`${owned}/${RAINBOW_CARDS.length} đã sở hữu`, `${owned}/${RAINBOW_CARDS.length} owned`)}</span>
      </header>
      {showRate && (
        <p>{owned === RAINBOW_CARDS.length ? tr('Đã hoàn thành bộ sưu tập.', 'Collection complete.') :
          tr(
            '0,01% mỗi lượt Đúc Cổ Vật cho thẻ còn thiếu. Mỗi thẻ chỉ ra một lần.',
            '0.01% per Relic Forge for a missing card. Each card drops once.'
          )}</p>
      )}
      <div className="rainbow-collection-cards">
        {RAINBOW_CARDS.map((card) => {
          const isOwned = gear[card.id] > 0;
          return (
            <div key={card.id} className={isOwned ? 'rainbow-gear' : 'rainbow-collection-missing'}>
              <GearGlyph icon={card.icon} size={22} color={isOwned ? '#f4d5ff' : '#a9a1be'} />
              <span>{tx(card.name)}<small>{isOwned ? tr('Đã sở hữu', 'Owned') : tr('Chưa sở hữu', 'Missing')}</small></span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
