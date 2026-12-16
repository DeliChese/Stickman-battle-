import { useMemo, useState } from 'react';
import {
  Flame,
  Gem,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  FIXED_SHOP_GEAR,
  FIXED_SHOP_RUNES,
  GEAR_BY_ID,
  RUNE_BY_ID,
} from '../game/features/gearCatalog';
import {
  EPIC_PITY_THRESHOLD,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  LEGENDARY_PITY_THRESHOLD,
  SHOP_REFRESH_COST,
  getEquippedIdsAcrossLoadouts,
  getGearSalvageValue,
  getRuneSalvageValue,
} from '../game/features/gearEngine';
import {
  GEAR_SLOT_LABELS,
  GachaPityState,
  GachaPullResult,
  HeroLoadout,
  InventoryState,
  RARITY_META,
  RUNE_COLOR_META,
  ShopRotationState,
} from '../game/features/gearTypes';
import { CharacterId } from '../game/types';
import { GearGlyph } from './GearIcon';

interface ShopGachaOverlayProps {
  souls: number;
  inventory: InventoryState;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
  onBuyGear: (itemId: string) => boolean;
  onBuyRune: (runeId: string) => boolean;
  onRefreshShop: () => boolean;
  onRollGacha: (count: 1 | 10) => GachaPullResult[] | null;
  onSalvageGear: (itemId: string, qty?: number) => number;
  onSalvageRune: (runeId: string, qty?: number) => number;
  onBulkSalvage: () => { soulsGained: number; itemsSalvaged: number };
  onAddTestSouls: () => void;
  onOpenArmory: () => void;
  onClose: () => void;
}

type ShopTab = 'fixed' | 'rotation' | 'gacha' | 'salvage';

export function ShopGachaOverlay({
  souls,
  inventory,
  heroLoadouts,
  gachaPity,
  shopRotation,
  onBuyGear,
  onBuyRune,
  onRefreshShop,
  onRollGacha,
  onSalvageGear,
  onSalvageRune,
  onBulkSalvage,
  onAddTestSouls,
  onOpenArmory,
  onClose,
}: ShopGachaOverlayProps) {
  const [tab, setTab] = useState<ShopTab>('gacha');
  const [pullResults, setPullResults] = useState<GachaPullResult[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const equippedSets = useMemo(
    () => getEquippedIdsAcrossLoadouts(heroLoadouts),
    [heroLoadouts]
  );

  const rotatingGear = useMemo(
    () => shopRotation.gearIds.map((id) => GEAR_BY_ID[id]).filter(Boolean),
    [shopRotation.gearIds]
  );
  const rotatingRunes = useMemo(
    () => shopRotation.runeIds.map((id) => RUNE_BY_ID[id]).filter(Boolean),
    [shopRotation.runeIds]
  );

  const salvageGearEntries = useMemo(() => {
    return Object.entries(inventory.gear)
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({ item: GEAR_BY_ID[id], count }))
      .filter((e) => Boolean(e.item))
      .sort((a, b) => RARITY_META[a.item.rarity].rank - RARITY_META[b.item.rarity].rank);
  }, [inventory.gear]);

  const salvageRuneEntries = useMemo(() => {
    return Object.entries(inventory.runes)
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({ rune: RUNE_BY_ID[id], count }))
      .filter((e) => Boolean(e.rune))
      .sort((a, b) => RARITY_META[a.rune.rarity].rank - RARITY_META[b.rune.rarity].rank);
  }, [inventory.runes]);

  const handleRoll = (count: 1 | 10) => {
    const res = onRollGacha(count);
    if (!res) {
      showToast('Không đủ Souls để đúc Cổ Vật!');
      return;
    }
    setPullResults(res);
  };

  const epicPct = Math.min(100, (gachaPity.pullsSinceEpic / EPIC_PITY_THRESHOLD) * 100);
  const legPct = Math.min(100, (gachaPity.pullsSinceLegendary / LEGENDARY_PITY_THRESHOLD) * 100);

  return (
    <div className="center-overlay" style={{ zIndex: 45 }}>
      <div className="shop-modal">
        {/* Header */}
        <div className="armory-header">
          <div>
            <div className="armory-title font-display" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShoppingBag size={20} color="#facc15" /> CỬA HÀNG &amp; ĐÚC CỔ VẬT (GACHA PITY)
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
              Dùng Souls mua Đồ Bảo Đảm, săn Kệ Hiếm xoay vòng, hoặc quay Gacha có bảo đảm Sử Thi (10) &amp; Huyền Thoại+ (30)
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="souls-pill font-display">✦ {souls} SOULS</span>
            <button
              className="util-btn"
              onClick={() => {
                onAddTestSouls();
                showToast('Đã nhận +300 Souls thử nghiệm!');
              }}
              title="Nhận nhanh +300 Souls để test Shop & Gacha"
            >
              <Plus size={13} /> +300 Souls
            </button>
            <button className="util-btn armory-highlight" onClick={onOpenArmory}>
              <Gem size={13} /> Lắp Đồ (Armory)
            </button>
            <button className="util-btn active" onClick={onClose}>
              <X size={14} /> Đóng
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="shop-tabs font-display">
          <button
            className={`shop-tab-btn ${tab === 'gacha' ? 'active' : ''}`}
            onClick={() => setTab('gacha')}
          >
            <Sparkles size={14} /> Đúc Cổ Vật (Gacha)
          </button>
          <button
            className={`shop-tab-btn ${tab === 'fixed' ? 'active' : ''}`}
            onClick={() => setTab('fixed')}
          >
            <Store size={14} /> Đồ Cố Định (Bảo Đảm)
          </button>
          <button
            className={`shop-tab-btn ${tab === 'rotation' ? 'active' : ''}`}
            onClick={() => setTab('rotation')}
          >
            <Flame size={14} /> Kệ Hiếm Xoay Vòng (4)
          </button>
          <button
            className={`shop-tab-btn ${tab === 'salvage' ? 'active' : ''}`}
            onClick={() => setTab('salvage')}
          >
            <Trash2 size={14} /> Phân Giải (Hoàn 45%)
          </button>
        </div>

        {toast && <div className="shop-toast font-display">{toast}</div>}

        {/* ==================== TAB: GACHA ==================== */}
        {tab === 'gacha' && (
          <div className="shop-body-scroll">
            <div className="gacha-hero-banner">
              <div className="gacha-pity-box">
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc', marginBottom: 8 }}>
                  HỆ THỐNG BẢO ĐẢM (PITY TRACKER) • TỔNG ĐÃ RÚT: {gachaPity.totalPulls}
                </div>

                {/* Epic+ Pity */}
                <div className="pity-row">
                  <div className="pity-row-top font-display">
                    <span style={{ color: '#c084fc' }}>Bảo đảm ≥ Sử Thi (Epic+)</span>
                    <span style={{ color: '#e9d5ff' }}>
                      {gachaPity.pullsSinceEpic} / {EPIC_PITY_THRESHOLD} (Còn {Math.max(1, EPIC_PITY_THRESHOLD - gachaPity.pullsSinceEpic)} lần)
                    </span>
                  </div>
                  <div className="pity-track">
                    <div className="pity-fill epic" style={{ width: `${epicPct}%` }} />
                  </div>
                </div>

                {/* Legendary+ Pity */}
                <div className="pity-row" style={{ marginTop: 10 }}>
                  <div className="pity-row-top font-display">
                    <span style={{ color: '#facc15' }}>Bảo đảm Huyền Thoại / Thần Thoại</span>
                    <span style={{ color: '#fef08a' }}>
                      {gachaPity.pullsSinceLegendary} / {LEGENDARY_PITY_THRESHOLD} (Còn {Math.max(1, LEGENDARY_PITY_THRESHOLD - gachaPity.pullsSinceLegendary)} lần)
                    </span>
                  </div>
                  <div className="pity-track">
                    <div className="pity-fill legendary" style={{ width: `${legPct}%` }} />
                  </div>
                </div>

                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 10 }}>
                  Tỉ lệ cơ bản: <span style={{ color: '#f43f5e' }}>Thần Thoại 2.5%</span> •{' '}
                  <span style={{ color: '#facc15' }}>Huyền Thoại 8.5%</span> •{' '}
                  <span style={{ color: '#c084fc' }}>Sử Thi 21%</span> •{' '}
                  <span style={{ color: '#38bdf8' }}>Hiếm 36%</span> • Thường 32%
                </div>
              </div>

              <div className="gacha-cta-stack">
                <button
                  className="gacha-roll-btn single font-display"
                  disabled={souls < GACHA_SINGLE_COST}
                  onClick={() => handleRoll(1)}
                >
                  <Sparkles size={16} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>ĐÚC x1 CỔ VẬT</div>
                    <div style={{ fontSize: 11, opacity: 0.9 }}>✦ {GACHA_SINGLE_COST} SOULS</div>
                  </div>
                </button>
                <button
                  className="gacha-roll-btn ten font-display"
                  disabled={souls < GACHA_TEN_COST}
                  onClick={() => handleRoll(10)}
                >
                  <Flame size={18} />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>ĐÚC x10 (CHẮC CHẮN ≥ SỬ THI!)</div>
                    <div style={{ fontSize: 11.5, opacity: 0.95 }}>✦ {GACHA_TEN_COST} SOULS (GIẢM 10%)</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Pull Results Showcase */}
            {pullResults && pullResults.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div
                  className="font-display"
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    color: '#fde047',
                    marginBottom: 8,
                  }}
                >
                  KẾT QUẢ MỞ HÒM ({pullResults.length} MÓN)
                </div>
                <div className="gacha-results-grid">
                  {pullResults.map((res, idx) => {
                    const rarity = RARITY_META[res.rarity];
                    const gear = res.kind === 'gear' ? GEAR_BY_ID[res.id] : null;
                    const rune = res.kind === 'rune' ? RUNE_BY_ID[res.id] : null;
                    const name = gear ? gear.name : rune?.name ?? res.id;
                    const sub = gear
                      ? `${GEAR_SLOT_LABELS[gear.slot].shortVi} • ${gear.group === 'tradeoff' ? 'Trade-off' : 'Bảo đảm'}`
                      : rune
                      ? `Ngọc ${RUNE_COLOR_META[rune.color].shortVi}`
                      : '';
                    const lines = gear ? gear.statLines : rune?.statLines ?? [];
                    return (
                      <div
                        key={`${res.id}-${idx}`}
                        className={`gacha-result-card ${res.rarity === 'mythic' ? 'mythic-glow' : ''} ${
                          res.rarity === 'legendary' ? 'legendary-glow' : ''
                        }`}
                        style={{
                          borderColor: rarity.color,
                          background: rarity.bg,
                          boxShadow: `0 0 18px ${rarity.glow}`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <span className="font-display" style={{ fontSize: 10, fontWeight: 800, color: rarity.color }}>
                            {rarity.labelVi.toUpperCase()}
                          </span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {res.pityTriggered !== 'none' && (
                              <span className="gacha-badge pity font-display">PITY!</span>
                            )}
                            {res.isNew && <span className="gacha-badge new font-display">MỚI</span>}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 6 }}>
                          {gear ? (
                            <GearGlyph icon={gear.icon} size={18} color={rarity.color} />
                          ) : (
                            <Gem size={17} color={rune ? RUNE_COLOR_META[rune.color].color : rarity.color} />
                          )}
                          <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
                            {name}
                          </span>
                        </div>
                        <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>{sub}</div>
                        <div className="shop-stat-lines" style={{ marginTop: 6 }}>
                          {lines.slice(0, 3).map((l, li) => (
                            <div key={li} className={l.negative ? 'neg' : 'pos'}>
                              {l.text}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: FIXED SHOP (SAFE CORE) ==================== */}
        {tab === 'fixed' && (
          <div className="shop-body-scroll">
            <div className="font-display" style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 8 }}>
              TRANG BỊ BẢO ĐẢM (THƯỜNG → SỬ THI) — MUA TRỰC TIẾP ĐỂ CHỦ ĐỘNG BUILD KÈO
            </div>
            <div className="shop-cards-grid">
              {FIXED_SHOP_GEAR.map((item) => {
                const rarity = RARITY_META[item.rarity];
                const owned = inventory.gear[item.id] ?? 0;
                const canAfford = souls >= item.buyCost;
                return (
                  <div
                    key={item.id}
                    className="shop-item-card"
                    style={{ borderColor: `${rarity.color}88`, background: rarity.bg }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="font-display" style={{ fontSize: 10, fontWeight: 800, color: rarity.color }}>
                          {rarity.labelVi.toUpperCase()} • {GEAR_SLOT_LABELS[item.slot].shortVi.toUpperCase()}
                        </span>
                        {owned > 0 && (
                          <span className="font-display" style={{ fontSize: 10, color: '#4ade80' }}>
                            Đang có: {owned}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 5 }}>
                        <GearGlyph icon={item.icon} size={17} color={rarity.color} />
                        <span className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc' }}>
                          {item.name}
                        </span>
                      </div>
                      <div className="shop-stat-lines" style={{ marginTop: 6 }}>
                        {item.statLines.map((l, i) => (
                          <div key={i} className={l.negative ? 'neg' : 'pos'}>
                            {l.text}
                          </div>
                        ))}
                      </div>
                      {item.passiveDesc && (
                        <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 5 }}>
                          <strong style={{ color: '#fde047' }}>{item.passiveTitle}:</strong> {item.passiveDesc}
                        </div>
                      )}
                    </div>
                    <button
                      className="upgrade-btn font-display"
                      style={{ marginTop: 10 }}
                      disabled={!canAfford}
                      onClick={() => {
                        if (onBuyGear(item.id)) showToast(`Đã mua ${item.name}!`);
                      }}
                    >
                      MUA — ✦ {item.buyCost} SOULS
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="font-display" style={{ fontSize: 11.5, color: '#94a3b8', margin: '14px 0 8px' }}>
              VÒNG NGỌC CƠ BẢN (THƯỜNG &amp; HIẾM)
            </div>
            <div className="shop-cards-grid">
              {FIXED_SHOP_RUNES.map((rune) => {
                const rarity = RARITY_META[rune.rarity];
                const cMeta = RUNE_COLOR_META[rune.color];
                const owned = inventory.runes[rune.id] ?? 0;
                const canAfford = souls >= rune.buyCost;
                return (
                  <div
                    key={rune.id}
                    className="shop-item-card"
                    style={{ borderColor: `${rarity.color}88`, background: rarity.bg }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="font-display" style={{ fontSize: 10, fontWeight: 800, color: cMeta.color }}>
                          NGỌC {cMeta.shortVi.toUpperCase()} • {rarity.labelVi.toUpperCase()}
                        </span>
                        {owned > 0 && (
                          <span className="font-display" style={{ fontSize: 10, color: '#4ade80' }}>
                            Đang có: {owned}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 5 }}>
                        <Gem size={16} color={cMeta.color} />
                        <span className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc' }}>
                          {rune.name}
                        </span>
                      </div>
                      <div className="shop-stat-lines" style={{ marginTop: 6 }}>
                        {rune.statLines.map((l, i) => (
                          <div key={i} className={l.negative ? 'neg' : 'pos'}>
                            {l.text}
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      className="upgrade-btn font-display"
                      style={{ marginTop: 10 }}
                      disabled={!canAfford}
                      onClick={() => {
                        if (onBuyRune(rune.id)) showToast(`Đã mua ${rune.name}!`);
                      }}
                    >
                      MUA — ✦ {rune.buyCost} SOULS
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB: ROTATING RARE SHELF ==================== */}
        {tab === 'rotation' && (
          <div className="shop-body-scroll">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                gap: 10,
              }}
            >
              <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                Kệ 4 món ngẫu nhiên có tỉ lệ xuất hiện <strong>Sử Thi</strong>, <strong>Huyền Thoại</strong>, đồ{' '}
                <strong style={{ color: '#fb923c' }}>Trade-off</strong> &amp; Ngọc cao cấp! (Đã làm mới:{' '}
                {shopRotation.refreshCount} lần)
              </div>
              <button
                className="util-btn armory-highlight"
                disabled={souls < SHOP_REFRESH_COST}
                style={{ opacity: souls < SHOP_REFRESH_COST ? 0.45 : 1 }}
                onClick={() => {
                  if (onRefreshShop()) showToast('Đã làm mới Kệ Hiếm!');
                }}
              >
                <RefreshCw size={13} /> Làm Mới Kệ (✦ {SHOP_REFRESH_COST})
              </button>
            </div>

            <div className="shop-cards-grid">
              {rotatingGear.map((item) => {
                const rarity = RARITY_META[item.rarity];
                const owned = inventory.gear[item.id] ?? 0;
                const canAfford = souls >= item.buyCost;
                return (
                  <div
                    key={item.id}
                    className={`shop-item-card ${item.rarity === 'legendary' ? 'legendary-glow' : ''}`}
                    style={{
                      borderColor: rarity.color,
                      background: rarity.bg,
                      boxShadow: `0 0 18px ${rarity.glow}`,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="font-display" style={{ fontSize: 10, fontWeight: 800, color: rarity.color }}>
                          {rarity.labelVi.toUpperCase()} • {GEAR_SLOT_LABELS[item.slot].shortVi.toUpperCase()}
                        </span>
                        <span className={`armory3-group-badge font-display ${item.group}`}>
                          {item.group === 'tradeoff' ? 'TRADE-OFF' : 'BẢO ĐẢM'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 6 }}>
                        <GearGlyph icon={item.icon} size={18} color={rarity.color} />
                        <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
                          {item.name}
                        </span>
                      </div>
                      <div className="shop-stat-lines" style={{ marginTop: 6 }}>
                        {item.statLines.map((l, i) => (
                          <div key={i} className={l.negative ? 'neg' : 'pos'}>
                            {l.text}
                          </div>
                        ))}
                      </div>
                      {item.passiveDesc && (
                        <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 5 }}>
                          <strong style={{ color: '#fde047' }}>{item.passiveTitle}:</strong> {item.passiveDesc}
                        </div>
                      )}
                      {owned > 0 && (
                        <div className="font-display" style={{ fontSize: 10, color: '#4ade80', marginTop: 5 }}>
                          Đã sở hữu: x{owned}
                        </div>
                      )}
                    </div>
                    <button
                      className="upgrade-btn font-display"
                      style={{ marginTop: 10 }}
                      disabled={!canAfford}
                      onClick={() => {
                        if (onBuyGear(item.id)) showToast(`Đã săn được ${item.name}!`);
                      }}
                    >
                      MUA — ✦ {item.buyCost} SOULS
                    </button>
                  </div>
                );
              })}

              {rotatingRunes.map((rune) => {
                const rarity = RARITY_META[rune.rarity];
                const cMeta = RUNE_COLOR_META[rune.color];
                const owned = inventory.runes[rune.id] ?? 0;
                const canAfford = souls >= rune.buyCost;
                return (
                  <div
                    key={rune.id}
                    className={`shop-item-card ${rune.rarity === 'legendary' ? 'legendary-glow' : ''}`}
                    style={{
                      borderColor: rarity.color,
                      background: rarity.bg,
                      boxShadow: `0 0 18px ${rarity.glow}`,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="font-display" style={{ fontSize: 10, fontWeight: 800, color: cMeta.color }}>
                          NGỌC {cMeta.shortVi.toUpperCase()} • {rarity.labelVi.toUpperCase()}
                        </span>
                        <span className={`armory3-group-badge font-display ${rune.group}`}>
                          {rune.group === 'tradeoff' ? 'TRADE-OFF' : 'BẢO ĐẢM'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 6 }}>
                        <Gem size={17} color={cMeta.color} />
                        <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
                          {rune.name}
                        </span>
                      </div>
                      <div className="shop-stat-lines" style={{ marginTop: 6 }}>
                        {rune.statLines.map((l, i) => (
                          <div key={i} className={l.negative ? 'neg' : 'pos'}>
                            {l.text}
                          </div>
                        ))}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 4 }}>{rune.shortDesc}</div>
                      {owned > 0 && (
                        <div className="font-display" style={{ fontSize: 10, color: '#4ade80', marginTop: 5 }}>
                          Đã sở hữu: x{owned}
                        </div>
                      )}
                    </div>
                    <button
                      className="upgrade-btn font-display"
                      style={{ marginTop: 10 }}
                      disabled={!canAfford}
                      onClick={() => {
                        if (onBuyRune(rune.id)) showToast(`Đã săn được ${rune.name}!`);
                      }}
                    >
                      MUA — ✦ {rune.buyCost} SOULS
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB: SALVAGE ==================== */}
        {tab === 'salvage' && (
          <div className="shop-body-scroll">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                gap: 10,
              }}
            >
              <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                Phân giải trang bị hoặc ngọc thừa để hoàn lại <strong>45% Souls</strong>. Đồ đang lắp trên bất kỳ tướng nào được tự động giữ lại ít nhất 1 món!
              </div>
              <button
                className="util-btn armory-highlight"
                onClick={() => {
                  const res = onBulkSalvage();
                  if (res.itemsSalvaged > 0) {
                    showToast(`Đã phân giải ${res.itemsSalvaged} món Thường/Hiếm thừa → +${res.soulsGained} Souls!`);
                  } else {
                    showToast('Không có đồ Thường/Hiếm thừa nào để phân giải.');
                  }
                }}
              >
                <Trash2 size={13} /> Phân Giải Nhanh Thường/Hiếm Thừa
              </button>
            </div>

            <div className="shop-cards-grid">
              {salvageGearEntries.map(({ item, count }) => {
                const rarity = RARITY_META[item.rarity];
                const isEquipped = equippedSets.gearIds.has(item.id);
                const salvageable = Math.max(0, count - (isEquipped ? 1 : 0));
                const refund = getGearSalvageValue(item.id);
                return (
                  <div
                    key={item.id}
                    className="shop-item-card"
                    style={{ borderColor: `${rarity.color}77`, background: rarity.bg }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="font-display" style={{ fontSize: 10, color: rarity.color, fontWeight: 700 }}>
                          {rarity.labelVi.toUpperCase()} • x{count}
                        </span>
                        {isEquipped && (
                          <span className="font-display" style={{ fontSize: 9.5, color: '#fde047' }}>
                            ĐANG MẶC (GIỮ 1)
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5 }}>
                        <GearGlyph icon={item.icon} size={15} color={rarity.color} />
                        <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                          {item.name}
                        </span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 4 }}>
                        Hoàn lại: <strong style={{ color: '#fde047' }}>✦ {refund} Souls</strong> / món
                      </div>
                    </div>
                    <button
                      className="util-btn"
                      style={{ marginTop: 8, width: '100%', justifyContent: 'center', opacity: salvageable > 0 ? 1 : 0.4 }}
                      disabled={salvageable <= 0}
                      onClick={() => {
                        const got = onSalvageGear(item.id, 1);
                        if (got > 0) showToast(`Phân giải ${item.name} → +${got} Souls`);
                      }}
                    >
                      <Trash2 size={12} /> {salvageable > 0 ? `Phân giải 1 (+${refund}✦)` : 'Đang trang bị'}
                    </button>
                  </div>
                );
              })}

              {salvageRuneEntries.map(({ rune, count }) => {
                const rarity = RARITY_META[rune.rarity];
                const cMeta = RUNE_COLOR_META[rune.color];
                const isEquipped = equippedSets.runeIds.has(rune.id);
                const salvageable = Math.max(0, count - (isEquipped ? 1 : 0));
                const refund = getRuneSalvageValue(rune.id);
                return (
                  <div
                    key={rune.id}
                    className="shop-item-card"
                    style={{ borderColor: `${rarity.color}77`, background: rarity.bg }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="font-display" style={{ fontSize: 10, color: cMeta.color, fontWeight: 700 }}>
                          NGỌC {cMeta.shortVi.toUpperCase()} • x{count}
                        </span>
                        {isEquipped && (
                          <span className="font-display" style={{ fontSize: 9.5, color: '#fde047' }}>
                            ĐANG MẶC (GIỮ 1)
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5 }}>
                        <Gem size={14} color={cMeta.color} />
                        <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                          {rune.name}
                        </span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 4 }}>
                        Hoàn lại: <strong style={{ color: '#fde047' }}>✦ {refund} Souls</strong> / viên
                      </div>
                    </div>
                    <button
                      className="util-btn"
                      style={{ marginTop: 8, width: '100%', justifyContent: 'center', opacity: salvageable > 0 ? 1 : 0.4 }}
                      disabled={salvageable <= 0}
                      onClick={() => {
                        const got = onSalvageRune(rune.id, 1);
                        if (got > 0) showToast(`Phân giải ${rune.name} → +${got} Souls`);
                      }}
                    >
                      <Trash2 size={12} /> {salvageable > 0 ? `Phân giải 1 (+${refund}✦)` : 'Đang trang bị'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
