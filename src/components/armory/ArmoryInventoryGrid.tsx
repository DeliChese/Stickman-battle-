import { GoldAmount } from '../GoldAmount';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Gem,
  Info,
  Lock,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../../game/classes';
import { GEAR_BY_ID, RUNE_BY_ID } from '../../game/features/gearCatalog';
import { getGearSalvageValue, getRuneSalvageValue } from '../../game/features/gearEngine';
import {
  GEAR_SLOT_LABELS,
  GearItemDefinition,
  HeroLoadout,
  InventoryState,
  ItemRarity,
  RARITY_META,
  RARITY_ORDER,
  RUNE_COLOR_META,
  RuneDefinition,
  RuneSlotColor,
} from '../../game/features/gearTypes';
import type { CharacterDefinition, CharacterId } from '../../game/types';
import { GearGlyph } from '../GearIcon';
import { RainbowGearCollection } from '../RainbowGearCollection';
import {
  ArmorySellSummary,
  GroupFilter,
  InvTabFilter,
  MythicConflictWarning,
  RUNES_ORDER,
  SLOTS_ORDER,
} from './armoryHelpers';

export interface OwnedGearEntry {
  item: GearItemDefinition;
  count: number;
  availableCount: number;
  holders: CharacterId[];
}

export interface OwnedRuneEntry {
  rune: RuneDefinition;
  count: number;
  availableCount: number;
  holders: CharacterId[];
}

interface ArmoryInventoryGridProps {
  activeChar: CharacterDefinition;
  draftLoadout: HeroLoadout;
  ownedGear: InventoryState['gear'];
  ownedGearList: OwnedGearEntry[];
  ownedRuneList: OwnedRuneEntry[];
  invFilter: InvTabFilter;
  focusedRuneColor: RuneSlotColor | null;
  rarityFilter: 'all' | ItemRarity;
  groupFilter: GroupFilter;
  mythicCount: number;
  mythicWarning: MythicConflictWarning | null;
  expandedDetailKey: string | null;
  sellEnabled: boolean;
  sellMode: boolean;
  sellSelections: Record<string, number>;
  sellConfirmRare: boolean;
  sellNotice: string | null;
  sellSummary: ArmorySellSummary;
  hasDraftChanges: boolean;
  getLockedCopyCount: (kind: 'gear' | 'rune', id: string) => number;
  onCloseInventory: () => void;
  onToggleSellMode: () => void;
  onChangeInvFilter: (filter: InvTabFilter) => void;
  onChangeFocusedRuneColor: (color: RuneSlotColor | null) => void;
  onChangeRarityFilter: (rarity: 'all' | ItemRarity) => void;
  onChangeGroupFilter: (group: GroupFilter) => void;
  onChangeExpandedDetailKey: (key: string | null) => void;
  onSelectHero: (id: CharacterId) => void;
  onPreviewGear: (item: GearItemDefinition) => void;
  onPreviewRune: (rune: RuneDefinition) => void;
  onSwapConflictingMythic: () => void;
  onToggleSellSelection: (kind: 'gear' | 'rune', id: string, maxSellable: number) => void;
  onAdjustSellQty: (kind: 'gear' | 'rune', id: string, delta: number, maxSellable: number) => void;
  onClearSellSelections: () => void;
  onConfirmSell: () => void;
  onOpenShop: () => void;
  onApply: () => void;
  onDiscardDraft: () => void;
  onUnequipAll: () => void;
}

export function ArmoryInventoryGrid({
  activeChar,
  draftLoadout,
  ownedGear,
  ownedGearList,
  ownedRuneList,
  invFilter,
  focusedRuneColor,
  rarityFilter,
  groupFilter,
  mythicCount,
  mythicWarning,
  expandedDetailKey,
  sellEnabled,
  sellMode,
  sellSelections,
  sellConfirmRare,
  sellNotice,
  sellSummary,
  hasDraftChanges,
  getLockedCopyCount,
  onCloseInventory,
  onToggleSellMode,
  onChangeInvFilter,
  onChangeFocusedRuneColor,
  onChangeRarityFilter,
  onChangeGroupFilter,
  onChangeExpandedDetailKey,
  onSelectHero,
  onPreviewGear,
  onPreviewRune,
  onSwapConflictingMythic,
  onToggleSellSelection,
  onAdjustSellQty,
  onClearSellSelections,
  onConfirmSell,
  onOpenShop,
  onApply,
  onDiscardDraft,
  onUnequipAll,
}: ArmoryInventoryGridProps) {
  return (
    <section className="arm-left-inv" aria-label="Kho Trang Bị & Ngọc Dạng Lưới Gọn">
      {/* Top Navigation Bar + Direct Sell Mode (Trash) Toggle */}
      <div className="arm-inv-topbar">
        <button
          type="button"
          className="arm-back-diagram-btn font-display"
          onClick={onCloseInventory}
        >
          <ArrowLeft size={15} /> Về Sơ Đồ
        </button>
        <div className="arm-inv-top-meta font-display">
          <span style={{ color: sellMode ? '#fb7185' : activeChar.accentHex }}>
            {sellMode
              ? 'CHẾ ĐỘ BÁN ĐỒ'
              : invFilter === 'all'
              ? 'KHO ĐỒ'
              : invFilter === 'runes'
              ? focusedRuneColor
                ? RUNE_COLOR_META[focusedRuneColor].labelVi.toUpperCase()
                : 'NGỌC'
              : GEAR_SLOT_LABELS[invFilter].labelVi.toUpperCase()}
          </span>
          <span>·</span>
          <span>
            Thần Thoại / Cầu Vồng <strong style={{ color: mythicCount > 0 ? '#f43f5e' : '#e2e8f0' }}>{mythicCount}/1</strong>
          </span>
        </div>
        {sellEnabled && (
          <button
            type="button"
            className={`arm-sell-toggle-btn font-display ${sellMode ? 'active' : ''}`}
            aria-pressed={sellMode}
            title="Bật chế độ chọn vật phẩm muốn bán lấy Xu Vàng (khóa toàn bộ đồ đang áp dụng)"
            onClick={onToggleSellMode}
          >
            <Trash2 size={14} />
            <span>{sellMode ? 'Thoát Bán' : 'Bán Đồ'}</span>
          </button>
        )}
      </div>

      {sellMode && (
        <div className="arm-sell-banner">
          <div className="arm-sell-banner-text">
            <Lock size={13} color="#fbbf24" />
            <span>
              Chọn Trang bị / Ngọc muốn bán (hoàn <strong>30% Xu Vàng</strong>). Mọi đồ đã và đang áp dụng trên 27 tướng được <strong>khóa an toàn</strong>.
            </span>
          </div>
          {sellNotice && <div className="arm-sell-notice font-display">{sellNotice}</div>}
        </div>
      )}

      {/* Mini Equipped Strip (4 Gear + 3 Runes) for Fast Slot Switching */}
      <div className="arm-mini-loadout-bar">
        {SLOTS_ORDER.map((slot) => {
          const eqId = draftLoadout.slots[slot];
          const eqItem = eqId ? GEAR_BY_ID[eqId] : null;
          const rarity = eqItem ? RARITY_META[eqItem.rarity] : null;
          const active = invFilter === slot;
          return (
            <button
              key={slot}
              type="button"
              className={`arm-mini-slot ${active ? 'active' : ''} ${eqItem ? 'filled' : ''} ${eqItem?.rarity === 'rainbow' ? 'rainbow-gear' : ''}`}
              style={{
                borderColor: active ? activeChar.accentHex : rarity ? rarity.color : undefined,
              }}
              title={eqItem ? `${eqItem.name} (${GEAR_SLOT_LABELS[slot].shortVi})` : `Trống: ${GEAR_SLOT_LABELS[slot].shortVi}`}
              onClick={() => {
                onChangeInvFilter(slot);
                onChangeFocusedRuneColor(null);
              }}
            >
              {eqItem && rarity ? (
                <GearGlyph icon={eqItem.icon} size={15} color={rarity.color} />
              ) : (
                <Plus size={14} color="#64748b" />
              )}
              <span className="font-display">{GEAR_SLOT_LABELS[slot].shortVi}</span>
            </button>
          );
        })}
        <span className="arm-mini-divider" aria-hidden="true" />
        {RUNES_ORDER.map((color) => {
          const eqId = draftLoadout.runes[color];
          const eqRune = eqId ? RUNE_BY_ID[eqId] : null;
          const meta = RUNE_COLOR_META[color];
          const active = invFilter === 'runes' && focusedRuneColor === color;
          return (
            <button
              key={color}
              type="button"
              className={`arm-mini-slot rune ${active ? 'active' : ''} ${eqRune ? 'filled' : ''}`}
              style={{
                borderColor: active ? activeChar.accentHex : eqRune ? meta.color : `${meta.color}55`,
              }}
              title={eqRune ? eqRune.name : `Trống: Ngọc ${meta.shortVi}`}
              onClick={() => {
                onChangeInvFilter('runes');
                onChangeFocusedRuneColor(color);
              }}
            >
              {eqRune ? <Gem size={14} color={meta.color} /> : <Plus size={13} color={meta.color} />}
              <span className="font-display">{meta.shortVi}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Filter Row */}
      <div className="arm-inv-filters">
        <div className="arm-filter-tabs font-display">
          <button
            type="button"
            className={`arm-tab ${invFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              onChangeInvFilter('all');
              onChangeFocusedRuneColor(null);
            }}
          >
            Tất Cả
          </button>
          {SLOTS_ORDER.map((slot) => (
            <button
              key={slot}
              type="button"
              className={`arm-tab ${invFilter === slot ? 'active' : ''}`}
              onClick={() => {
                onChangeInvFilter(slot);
                onChangeFocusedRuneColor(null);
              }}
            >
              {GEAR_SLOT_LABELS[slot].shortVi}
            </button>
          ))}
          <button
            type="button"
            className={`arm-tab ${invFilter === 'runes' ? 'active' : ''}`}
            onClick={() => {
              onChangeInvFilter('runes');
              onChangeFocusedRuneColor(null);
            }}
          >
            Ngọc
          </button>
        </div>

        <div className="arm-compact-subfilters font-display">
          {invFilter === 'runes' && (
            <div className="arm-mini-group">
              <button
                type="button"
                className={`arm-mini-chip ${focusedRuneColor === null ? 'active' : ''}`}
                onClick={() => onChangeFocusedRuneColor(null)}
              >
                Mọi màu
              </button>
              {RUNES_ORDER.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`arm-mini-chip ${focusedRuneColor === c ? 'active' : ''}`}
                  style={{ color: RUNE_COLOR_META[c].color }}
                  onClick={() => onChangeFocusedRuneColor(c)}
                >
                  {RUNE_COLOR_META[c].shortVi}
                </button>
              ))}
            </div>
          )}

          <div className="arm-mini-group">
            <button
              type="button"
              className={`arm-mini-chip ${rarityFilter === 'all' ? 'active' : ''}`}
              onClick={() => onChangeRarityFilter('all')}
            >
              Mọi phẩm
            </button>
            {RARITY_ORDER.map((r) => (
              <button
                key={r}
                type="button"
                className={`arm-mini-chip ${rarityFilter === r ? 'active' : ''}`}
                style={{ color: RARITY_META[r].color }}
                onClick={() => onChangeRarityFilter(r)}
              >
                {RARITY_META[r].labelVi}
              </button>
            ))}
            <span className="arm-mini-sep">|</span>
            <button
              type="button"
              className={`arm-mini-chip ${groupFilter === 'all' ? 'active' : ''}`}
              onClick={() => onChangeGroupFilter('all')}
            >
              Mọi loại
            </button>
            <button
              type="button"
              className={`arm-mini-chip ${groupFilter === 'safe' ? 'active' : ''}`}
              onClick={() => onChangeGroupFilter('safe')}
            >
              Bảo Đảm
            </button>
            <button
              type="button"
              className={`arm-mini-chip ${groupFilter === 'tradeoff' ? 'active' : ''}`}
              onClick={() => onChangeGroupFilter('tradeoff')}
            >
              Đánh Đổi
            </button>
          </div>
        </div>
      </div>

      {/* Mythic Conflict Alert */}
      {mythicWarning && (
        <div className="arm-mythic-alert">
          <div className="arm-mythic-alert-text">
            <AlertTriangle size={15} color="#f43f5e" />
            <span>{mythicWarning.message}</span>
          </div>
          {mythicWarning.pendingItemId && mythicWarning.conflictingSlot && (
            <button
              type="button"
              className="arm-swap-btn font-display"
              onClick={onSwapConflictingMythic}
            >
              Đổi món đang lắp
            </button>
          )}
        </div>
      )}

      {(invFilter === 'all' || invFilter === 'core') && (rarityFilter === 'all' || rarityFilter === 'rainbow') && (
        <RainbowGearCollection gear={ownedGear} />
      )}

      {/* Compact Grid of Items — Clicking [i] Expands Details INLINE Right On That Item Card! */}
      <div className="arm-compact-grid">
        {ownedGearList.map(({ item, count, availableCount, holders }) => {
          const rarity = RARITY_META[item.rarity];
          const equippedInDraft = draftLoadout.slots[item.slot] === item.id;
          const isLockedByOther = availableCount <= 0 && !equippedInDraft && holders.length > 0;
          const holderHero = holders.length > 0 ? CHARACTER_DEFINITIONS[holders[0]] : null;
          const detailKey = `gear:${item.id}`;
          const isExpanded = !sellMode && expandedDetailKey === detailKey;

          if (sellMode) {
            const lockedCopies = getLockedCopyCount('gear', item.id);
            const sellableCount = item.rarity === 'rainbow' ? 0 : Math.max(0, count - lockedCopies);
            const isLockedFromSell = sellableCount <= 0;
            const selectedQty = sellSelections[detailKey] ?? 0;
            const unitRefund = getGearSalvageValue(item.id);
            return (
              <div
                key={detailKey}
                className={`arm-grid-tile arm-sell-tile ${selectedQty > 0 ? 'sell-selected' : ''} ${isLockedFromSell ? 'sell-locked' : ''} ${item.rarity === 'rainbow' ? 'rainbow-gear' : ''}`}
                style={{
                  borderColor:
                    selectedQty > 0
                      ? '#f43f5e'
                      : isLockedFromSell
                      ? 'rgba(245, 158, 11, 0.5)'
                      : `${rarity.color}55`,
                  background: selectedQty > 0 ? 'rgba(244, 63, 94, 0.14)' : rarity.bg,
                }}
              >
                <button
                  type="button"
                  className="arm-tile-main"
                  disabled={isLockedFromSell}
                  title={
                    item.rarity === 'rainbow'
                      ? 'Trang bị Cầu Vồng không thể bán'
                      : isLockedFromSell
                      ? 'Đang được áp dụng — đã khóa an toàn, không thể bán'
                      : `Chọn bán ${item.name} (+${unitRefund} Xu Vàng / món)`
                  }
                  onClick={() => onToggleSellSelection('gear', item.id, sellableCount)}
                >
                  <div className="arm-tile-icon-row">
                    <GearGlyph icon={item.icon} size={22} color={rarity.color} />
                    {isLockedFromSell ? (
                      <span className="arm-sell-lock-badge" title="Đang áp dụng">
                        <Lock size={11} /> Đang lắp
                      </span>
                    ) : selectedQty > 0 ? (
                      <span className="arm-sell-check-badge">
                        <Check size={12} /> ×{selectedQty}
                      </span>
                    ) : (
                      <span className="arm-sell-price-badge"><GoldAmount>+{unitRefund}</GoldAmount></span>
                    )}
                  </div>
                  <div className="arm-tile-name font-display" style={{ color: rarity.color }}>
                    {item.name}
                  </div>
                  <div className="arm-tile-sub font-display">
                    <span>
                      {isLockedFromSell
                        ? item.rarity === 'rainbow'
                          ? 'Vĩnh viễn'
                          : `Khóa ${lockedCopies}/${count}`
                        : lockedCopies > 0
                        ? `Bán tối đa ${sellableCount} (Khóa ${lockedCopies})`
                        : <>Có {count} · <GoldAmount>+{unitRefund}</GoldAmount></>}
                    </span>
                  </div>
                </button>
                {selectedQty > 0 && sellableCount > 1 && (
                  <div className="arm-sell-stepper">
                    <button type="button" onClick={() => onAdjustSellQty('gear', item.id, -1, sellableCount)}>-</button>
                    <span>{selectedQty}/{sellableCount}</span>
                    <button type="button" onClick={() => onAdjustSellQty('gear', item.id, 1, sellableCount)}>+</button>
                  </div>
                )}
              </div>
            );
          }

          if (isExpanded) {
            return (
              <div
                key={detailKey}
                className={`arm-grid-tile expanded ${equippedInDraft ? 'equipped' : ''} ${item.rarity === 'rainbow' ? 'rainbow-gear' : ''}`}
                style={{
                  borderColor: isLockedByOther ? '#f59e0b' : rarity.color,
                  background: rarity.bg,
                }}
              >
                <div className="arm-exp-head">
                  <div className="arm-exp-title-wrap">
                    <GearGlyph icon={item.icon} size={20} color={rarity.color} />
                    <div>
                      <div className="arm-exp-name font-display" style={{ color: rarity.color }}>
                        {item.name}
                      </div>
                      <div className="arm-exp-sub font-display">
                        {GEAR_SLOT_LABELS[item.slot].shortVi} · {rarity.labelVi} ·{' '}
                        {item.group === 'tradeoff' ? 'Đánh Đổi' : 'Bảo Đảm'}
                        {count > 1 ? ` · Còn ${availableCount}/${count}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="arm-exp-btns" style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                    {isLockedByOther && holderHero ? (
                      <>
                        <button
                          type="button"
                          disabled
                          className="arm-exp-equip-btn font-display"
                          style={{ opacity: 0.55, cursor: 'not-allowed', background: 'rgba(15,23,42,0.8)', color: '#fbbf24' }}
                        >
                          Đã lắp: {holderHero.name}
                        </button>
                        <button
                          type="button"
                          className="arm-exp-equip-btn font-display"
                          style={{ background: '#0284c7', color: '#fff' }}
                          onClick={() => {
                            onChangeExpandedDetailKey(null);
                            onSelectHero(holderHero.id);
                          }}
                        >
                          Đi tới {holderHero.name} →
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className={`arm-exp-equip-btn font-display ${equippedInDraft ? 'unequip' : ''}`}
                        onClick={() => onPreviewGear(item)}
                      >
                        {equippedInDraft ? 'Tháo Ra' : 'Lắp Thử'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="arm-icon-close"
                      aria-label="Thu gọn chi tiết"
                      onClick={() => onChangeExpandedDetailKey(null)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                <div className="arm-exp-stats">
                  {item.statLines.map((line, idx) => (
                    <span
                      key={idx}
                      className="font-display"
                      style={{ color: line.negative ? '#fb7185' : '#4ade80' }}
                    >
                      {line.text}
                    </span>
                  ))}
                </div>

                {item.passiveTitle && item.passiveDesc && (
                  <div className="arm-exp-passive">
                    <strong style={{ color: rarity.color }}>{item.passiveTitle}:</strong> {item.passiveDesc}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div
              key={detailKey}
              className={`arm-grid-tile ${equippedInDraft ? 'equipped' : ''} ${item.rarity === 'rainbow' ? 'rainbow-gear' : ''}`}
              style={{
                borderColor: isLockedByOther ? 'rgba(245,158,11,0.62)' : equippedInDraft ? rarity.color : `${rarity.color}48`,
                background: equippedInDraft ? rarity.bg : undefined,
                opacity: isLockedByOther ? 0.86 : 1,
              }}
            >
              <button
                type="button"
                className="arm-tile-main"
                title={
                  isLockedByOther && holderHero
                    ? `Đang lắp ở ${holderHero.name} — bấm để xem hoặc đi tới tướng đó`
                    : `Bấm để ${equippedInDraft ? 'tháo' : 'lắp thử'} ${item.name} (xem chỉ số tăng/giảm bên phải)`
                }
                onClick={() => (isLockedByOther ? onChangeExpandedDetailKey(detailKey) : onPreviewGear(item))}
              >
                <div className="arm-tile-icon-row">
                  <GearGlyph icon={item.icon} size={22} color={rarity.color} />
                  {equippedInDraft && (
                    <span className="arm-tile-check" aria-label="Đang lắp">
                      <Check size={12} />
                    </span>
                  )}
                  {isLockedByOther && holderHero && (
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '4px',
                        background: 'rgba(245,158,11,0.22)',
                        border: '1px solid rgba(245,158,11,0.6)',
                        color: '#fde68a',
                      }}
                    >
                      {holderHero.name}
                    </span>
                  )}
                </div>
                <div className="arm-tile-name font-display" style={{ color: rarity.color }}>
                  {item.name}
                </div>
                <div className="arm-tile-sub font-display">
                  <span>{isLockedByOther && holderHero ? `Khóa · ${holderHero.name}` : GEAR_SLOT_LABELS[item.slot].shortVi}</span>
                  {count > 1 && <span>{availableCount}/{count}</span>}
                </div>
              </button>

              <button
                type="button"
                className="arm-tile-info-btn"
                title="Xem chi tiết ngay tại ô này"
                aria-label={`Xem chi tiết ${item.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeExpandedDetailKey(detailKey);
                }}
              >
                <Info size={13} />
              </button>
            </div>
          );
        })}

        {ownedRuneList.map(({ rune, count, availableCount, holders }) => {
          const rarity = RARITY_META[rune.rarity];
          const colorMeta = RUNE_COLOR_META[rune.color];
          const equippedInDraft = draftLoadout.runes[rune.color] === rune.id;
          const isLockedByOther = availableCount <= 0 && !equippedInDraft && holders.length > 0;
          const holderHero = holders.length > 0 ? CHARACTER_DEFINITIONS[holders[0]] : null;
          const detailKey = `rune:${rune.id}`;
          const isExpanded = !sellMode && expandedDetailKey === detailKey;

          if (sellMode) {
            const lockedCopies = getLockedCopyCount('rune', rune.id);
            const sellableCount = Math.max(0, count - lockedCopies);
            const isLockedFromSell = sellableCount <= 0;
            const selectedQty = sellSelections[detailKey] ?? 0;
            const unitRefund = getRuneSalvageValue(rune.id);
            return (
              <div
                key={detailKey}
                className={`arm-grid-tile arm-sell-tile ${selectedQty > 0 ? 'sell-selected' : ''} ${isLockedFromSell ? 'sell-locked' : ''}`}
                style={{
                  borderColor:
                    selectedQty > 0
                      ? '#f43f5e'
                      : isLockedFromSell
                      ? 'rgba(245, 158, 11, 0.5)'
                      : `${colorMeta.color}55`,
                  background: selectedQty > 0 ? 'rgba(244, 63, 94, 0.14)' : rarity.bg,
                }}
              >
                <button
                  type="button"
                  className="arm-tile-main"
                  disabled={isLockedFromSell}
                  title={
                    isLockedFromSell
                      ? 'Ngọc đang được khảm — đã khóa an toàn, không thể bán'
                      : `Chọn bán ${rune.name} (+${unitRefund} Xu Vàng / viên)`
                  }
                  onClick={() => onToggleSellSelection('rune', rune.id, sellableCount)}
                >
                  <div className="arm-tile-icon-row">
                    <Gem size={20} color={colorMeta.color} />
                    {isLockedFromSell ? (
                      <span className="arm-sell-lock-badge" title="Đang áp dụng">
                        <Lock size={11} /> Đang khảm
                      </span>
                    ) : selectedQty > 0 ? (
                      <span className="arm-sell-check-badge">
                        <Check size={12} /> ×{selectedQty}
                      </span>
                    ) : (
                      <span className="arm-sell-price-badge"><GoldAmount>+{unitRefund}</GoldAmount></span>
                    )}
                  </div>
                  <div className="arm-tile-name font-display" style={{ color: rarity.color }}>
                    {rune.name}
                  </div>
                  <div className="arm-tile-sub font-display">
                    <span>
                      {isLockedFromSell
                        ? `Khóa ${lockedCopies}/${count}`
                        : lockedCopies > 0
                        ? `Bán tối đa ${sellableCount} (Khóa ${lockedCopies})`
                        : <>Có {count} · <GoldAmount>+{unitRefund}</GoldAmount></>}
                    </span>
                  </div>
                </button>
                {selectedQty > 0 && sellableCount > 1 && (
                  <div className="arm-sell-stepper">
                    <button type="button" onClick={() => onAdjustSellQty('rune', rune.id, -1, sellableCount)}>-</button>
                    <span>{selectedQty}/{sellableCount}</span>
                    <button type="button" onClick={() => onAdjustSellQty('rune', rune.id, 1, sellableCount)}>+</button>
                  </div>
                )}
              </div>
            );
          }

          if (isExpanded) {
            return (
              <div
                key={detailKey}
                className={`arm-grid-tile expanded ${equippedInDraft ? 'equipped' : ''}`}
                style={{
                  borderColor: isLockedByOther ? '#f59e0b' : colorMeta.color,
                  background: rarity.bg,
                }}
              >
                <div className="arm-exp-head">
                  <div className="arm-exp-title-wrap">
                    <Gem size={19} color={colorMeta.color} />
                    <div>
                      <div className="arm-exp-name font-display" style={{ color: rarity.color }}>
                        {rune.name}
                      </div>
                      <div className="arm-exp-sub font-display">
                        Ngọc {colorMeta.shortVi} · {rarity.labelVi}
                        {count > 1 ? ` · Còn ${availableCount}/${count}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="arm-exp-btns" style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                    {isLockedByOther && holderHero ? (
                      <>
                        <button
                          type="button"
                          disabled
                          className="arm-exp-equip-btn font-display"
                          style={{ opacity: 0.55, cursor: 'not-allowed', background: 'rgba(15,23,42,0.8)', color: '#fbbf24' }}
                        >
                          Đã khảm: {holderHero.name}
                        </button>
                        <button
                          type="button"
                          className="arm-exp-equip-btn font-display"
                          style={{ background: '#0284c7', color: '#fff' }}
                          onClick={() => {
                            onChangeExpandedDetailKey(null);
                            onSelectHero(holderHero.id);
                          }}
                        >
                          Đi tới {holderHero.name} →
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className={`arm-exp-equip-btn font-display ${equippedInDraft ? 'unequip' : ''}`}
                        onClick={() => onPreviewRune(rune)}
                      >
                        {equippedInDraft ? 'Tháo Ngọc' : 'Khảm Thử'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="arm-icon-close"
                      aria-label="Thu gọn chi tiết"
                      onClick={() => onChangeExpandedDetailKey(null)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                <div className="arm-exp-stats">
                  {rune.statLines.map((line, idx) => (
                    <span
                      key={idx}
                      className="font-display"
                      style={{ color: line.negative ? '#fb7185' : '#4ade80' }}
                    >
                      {line.text}
                    </span>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <div
              key={detailKey}
              className={`arm-grid-tile ${equippedInDraft ? 'equipped' : ''}`}
              style={{
                borderColor: isLockedByOther ? 'rgba(245,158,11,0.62)' : equippedInDraft ? colorMeta.color : `${colorMeta.color}48`,
                background: equippedInDraft ? rarity.bg : undefined,
                opacity: isLockedByOther ? 0.86 : 1,
              }}
            >
              <button
                type="button"
                className="arm-tile-main"
                title={
                  isLockedByOther && holderHero
                    ? `Đang khảm ở ${holderHero.name} — bấm để xem hoặc đi tới tướng đó`
                    : `Bấm để ${equippedInDraft ? 'tháo' : 'khảm thử'} ${rune.name}`
                }
                onClick={() => (isLockedByOther ? onChangeExpandedDetailKey(detailKey) : onPreviewRune(rune))}
              >
                <div className="arm-tile-icon-row">
                  <Gem size={20} color={colorMeta.color} />
                  {equippedInDraft && (
                    <span className="arm-tile-check" aria-label="Đang khảm">
                      <Check size={12} />
                    </span>
                  )}
                  {isLockedByOther && holderHero && (
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '4px',
                        background: 'rgba(245,158,11,0.22)',
                        border: '1px solid rgba(245,158,11,0.6)',
                        color: '#fde68a',
                      }}
                    >
                      {holderHero.name}
                    </span>
                  )}
                </div>
                <div className="arm-tile-name font-display" style={{ color: rarity.color }}>
                  {rune.name}
                </div>
                <div className="arm-tile-sub font-display">
                  <span style={{ color: isLockedByOther ? '#fde68a' : colorMeta.color }}>
                    {isLockedByOther && holderHero ? `Khóa · ${holderHero.name}` : `Ngọc ${colorMeta.shortVi}`}
                  </span>
                  {count > 1 && <span>{availableCount}/{count}</span>}
                </div>
              </button>

              <button
                type="button"
                className="arm-tile-info-btn"
                title="Xem chi tiết ngay tại ô này"
                aria-label={`Xem chi tiết ${rune.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeExpandedDetailKey(detailKey);
                }}
              >
                <Info size={13} />
              </button>
            </div>
          );
        })}

        {ownedGearList.length === 0 && ownedRuneList.length === 0 && (
          <div className="arm-empty-state">
            <p>Không có món nào khớp bộ lọc.</p>
            <button type="button" className="arm-action-btn shop font-display" onClick={onOpenShop}>
              <ShoppingBag size={14} /> Mở Cửa Hàng
            </button>
          </div>
        )}
      </div>

      {/* Sticky Bottom Footer: Sell Confirmation Bar (Sell Mode) OR Apply/Discard/Clear (Equip Mode) */}
      {sellMode ? (
        <div className="arm-inv-footer arm-sell-footer">
          <div className="arm-sell-summary font-display">
            <span>
              Đã chọn <strong>{sellSummary.totalItems}</strong> món
            </span>
            <span className="arm-sell-refund">
              <GoldAmount>+{sellSummary.totalSouls.toLocaleString('en-US')} Xu Vàng</GoldAmount>
            </span>
          </div>
          <div className="arm-sell-footer-btns">
            {sellSummary.totalItems > 0 && (
              <button
                type="button"
                className="arm-sec-btn font-display"
                onClick={onClearSellSelections}
              >
                Bỏ chọn
              </button>
            )}
            <button
              type="button"
              className={`arm-sell-confirm-btn font-display ${sellConfirmRare ? 'warn' : ''}`}
              disabled={sellSummary.totalItems <= 0}
              onClick={onConfirmSell}
            >
              <Trash2 size={14} />
              {sellConfirmRare ? 'XÁC NHẬN BÁN ĐỒ HIẾM' : `BÁN ${sellSummary.totalItems} MÓN`}
              {' ('}<GoldAmount>+{sellSummary.totalSouls.toLocaleString('en-US')}</GoldAmount>{')'}
            </button>
          </div>
        </div>
      ) : (
        <div className="arm-inv-footer">
          <button
            type="button"
            className={`arm-apply-btn font-display ${hasDraftChanges ? 'ready' : ''}`}
            disabled={!hasDraftChanges}
            style={
              hasDraftChanges
                ? {
                    background: `linear-gradient(135deg, ${activeChar.accentHex}, #ea580c)`,
                  }
                : undefined
            }
            onClick={onApply}
          >
            <Check size={16} /> {hasDraftChanges ? 'ÁP DỤNG' : 'ĐÃ LƯU'}
          </button>
          {hasDraftChanges && (
            <button type="button" className="arm-sec-btn font-display" onClick={onDiscardDraft}>
              <RotateCcw size={14} /> Hủy Thử
            </button>
          )}
          <button type="button" className="arm-sec-btn font-display" onClick={onUnequipAll}>
            <Trash2 size={14} /> Tháo Hết
          </button>
        </div>
      )}
    </section>
  );
}
