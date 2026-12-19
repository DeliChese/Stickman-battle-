import { RAINBOW_CARDS } from '../game/features/gearCatalog';
import type { InventoryState } from '../game/features/gearTypes';
import { GearGlyph } from './GearIcon';

export function RainbowGearCollection({ gear, showRate = false }: {
  gear: InventoryState['gear'];
  showRate?: boolean;
}) {
  const owned = RAINBOW_CARDS.filter((card) => gear[card.id] > 0).length;
  return (
    <section className="rainbow-collection" aria-label="Bộ sưu tập Thẻ Cầu Vồng">
      <header>
        <strong>Thẻ Cầu Vồng</strong>
        <span>{owned}/{RAINBOW_CARDS.length} đã sở hữu</span>
      </header>
      {showRate && (
        <p>{owned === RAINBOW_CARDS.length ? 'Đã hoàn thành bộ sưu tập.' :
          '0,01% mỗi lượt Đúc Cổ Vật cho thẻ còn thiếu. Mỗi thẻ chỉ ra một lần.'}</p>
      )}
      <div className="rainbow-collection-cards">
        {RAINBOW_CARDS.map((card) => {
          const isOwned = gear[card.id] > 0;
          return (
            <div key={card.id} className={isOwned ? 'rainbow-gear' : 'rainbow-collection-missing'}>
              <GearGlyph icon={card.icon} size={22} color={isOwned ? '#f4d5ff' : '#a9a1be'} />
              <span>{card.name}<small>{isOwned ? 'Đã sở hữu' : 'Chưa sở hữu'}</small></span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
