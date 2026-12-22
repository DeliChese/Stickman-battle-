import { useMemo, useRef, useState } from 'react';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import { useGsapOverlayEntrance } from '../hooks/useGsapOverlayEntrance';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Swords,
  Flame,
  Gem,
  Layers,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import emeraldIcon from '../assets/images/emerald.webp';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../game/classes';
import {
  DEDICATED_EMERALD_DROPS,
  EMERALD_GACHA_SINGLE_COST,
  EMERALD_GACHA_TEN_COST,
  EMERALD_PITY_MIN_AMOUNT,
  EMERALD_RARE_PITY_THRESHOLD,
  EmeraldGachaPullResult,
  GENERAL_GACHA_EMERALD_DROPS,
  GENERAL_GACHA_EMERALD_TOTAL_PCT,
  GENERAL_GACHA_FULL_HERO_TOTAL_PCT,
  GENERAL_GACHA_SHARD_TOTAL_PCT,
  HERO_RECRUIT_SINGLE_COST,
  HERO_RECRUIT_TEN_COST,
  HERO_S_PITY_THRESHOLD,
  HERO_TIER_META,
  HERO_TIER_ORDER,
  HERO_TOP_PITY_THRESHOLD,
  HeroRecruitPullResult,
  SHARDS_PER_HERO,
  getHeroDirectBuyPrice,
  getHeroEffectivePullRatePct,
  isHeroOwned,
} from '../game/features/heroTierSystem';
import {
  MAX_HERO_LEVEL,
  getHeroLevel,
} from '../game/features/heroProgression';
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
  getEquippedCountsAcrossLoadouts,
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
import {
  CharacterId,
  EmeraldGachaPityState,
  HeroGachaPityState,
} from '../game/types';
import { GearGlyph } from './GearIcon';
import { RainbowGearCollection } from './RainbowGearCollection';
import { GachaRevealOverlay } from './GachaRevealOverlay';
import type { GachaRevealBatch } from './GachaRevealOverlay';
import { HeroRevealOverlay, HeroRevealPull } from './HeroRevealOverlay';
import { HeroShardExchange } from './HeroShardExchange';
import { TierBadge } from './TierBadge';

interface ShopGachaOverlayProps {
  initialTab: 'heroes' | 'fixed';
  souls: number;
  emeralds: number;
  muted: boolean;
  inventory: InventoryState;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  heroGachaPity: HeroGachaPityState;
  emeraldGachaPity: EmeraldGachaPityState;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
  onBuyGear: (itemId: string) => boolean;
  onBuyRune: (runeId: string) => boolean;
  onRefreshShop: () => boolean;
  onRollGacha: (count: 1 | 10) => GachaPullResult[] | null;
  onRecruitHero: (count: 1 | 10) => HeroRecruitPullResult[] | null;
  onRollEmeraldGacha: (count: 1 | 10) => EmeraldGachaPullResult[] | null;
  onFuseHeroShards: (heroId: CharacterId) => { ok: boolean; isNew?: boolean; soulsOverflow?: number };
  onBuyHeroDirect: (heroId: CharacterId) => boolean;
  onSalvageGear: (itemId: string, qty?: number) => number;
  onSalvageRune: (runeId: string, qty?: number) => number;
  onBulkSalvage: () => { soulsGained: number; itemsSalvaged: number };
  onOpenArmory: () => void;
  onClose: () => void;
}

type ShopTab = 'heroes' | 'shards' | 'emerald' | 'gacha' | 'fixed' | 'rotation' | 'salvage';

const SHOP_HEROES = CHARACTER_LIST
  .filter((hero) => hero.playable)
  .sort((a, b) =>
    HERO_TIER_META[b.tier].rankOrder - HERO_TIER_META[a.tier].rankOrder ||
    b.difficultyStars - a.difficultyStars
  );

const SHOP_IDS = SHOP_HEROES.map(hero => hero.id);
const DIRECT_BUY_IDS = SHOP_HEROES.filter(hero => getHeroDirectBuyPrice(hero.tier) !== null).map(hero => hero.id);
const NO_PORTRAITS: CharacterId[] = [];

function SummonPortal({ kind, portraits }: {
  kind: 'heroes' | 'emerald' | 'gacha';
  portraits: ReturnType<typeof useHeroPortraits>;
}) {
  const [index, setIndex] = useState(0);
  const hero = SHOP_HEROES[index];
  const browse = (step: number) => setIndex(i => (i + step + SHOP_HEROES.length) % SHOP_HEROES.length);
  const tint = kind === 'heroes' ? hero.accentHex : kind === 'emerald' ? '#48ffbd' : '#ffaf57';
  return (
    <section className="summon-portal" style={{ ['--tint' as string]: tint }}>
      <div className="summon-orbit">
        <svg viewBox="-160 -160 320 320" fill="none" stroke="currentColor" aria-hidden="true">
          <circle r="139" strokeWidth="0.7" />
          <circle r="131" strokeDasharray="2 6" strokeWidth="3" />
          <circle r="123" strokeWidth="0.6" />
          <path d="M0-146 146 0 0 146 -146 0Z M0-123 123 0 0 123 -123 0Z" strokeOpacity=".65"/>
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`rotate(${45*i})`}>
              <path d="M0-156 6-139 0-122 -6-139Z" fill="currentColor" />
              <path d="M-35-116 -12-120 0-104 12-120 35-116" />
            </g>
          ))}
        </svg>
        {kind === 'heroes' ? (
          <>
            <button aria-label="Xem tướng trước" onClick={() => browse(-1)}><ChevronLeft /></button>
            {portraits.has(hero.id) && <img className="summon-fighter" src={portraits.get(hero.id)} alt="" />}
            <button aria-label="Xem tướng tiếp theo" onClick={() => browse(1)}><ChevronRight /></button>
          </>
        ) : kind === 'emerald' ? <img src={emeraldIcon} alt="" /> : <Swords strokeWidth={1.25} />}
      </div>
      {kind === 'heroes' && (
        <div aria-live="polite">
          <strong><TierBadge tier={hero.tier} size="sm" /> {hero.name}</strong>
          <p>{hero.titleVi} · {hero.roleLabelVi}</p>
          <small>Xem trước · Tỉ lệ cơ bản {getHeroEffectivePullRatePct(CHARACTER_LIST, hero.id, 'hero').toFixed(4)}%</small>
        </div>
      )}
    </section>
  );
}

function isFullHeroPull(r: HeroRecruitPullResult): r is HeroRevealPull {
  return r.kind === 'hero' && Boolean(r.heroId) && Boolean(r.tier);
}

export function ShopGachaOverlay({
  initialTab,
  souls,
  emeralds,
  muted,
  inventory,
  heroLoadouts,
  heroLevels,
  heroCopies,
  heroShards,
  heroGachaPity,
  emeraldGachaPity,
  gachaPity,
  shopRotation,
  onBuyGear,
  onBuyRune,
  onRefreshShop,
  onRollGacha,
  onRecruitHero,
  onRollEmeraldGacha,
  onFuseHeroShards,
  onBuyHeroDirect,
  onSalvageGear,
  onSalvageRune,
  onBulkSalvage,
  onOpenArmory,
  onClose,
}: ShopGachaOverlayProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const portraits = useHeroPortraits(tab === 'heroes' ? SHOP_IDS : tab === 'fixed' ? DIRECT_BUY_IDS : NO_PORTRAITS);
  const [shelf, setShelf] = useState<'hero' | 'gear' | 'rune'>('hero');
  const [pullResults, setPullResults] = useState<GachaPullResult[] | null>(null);
  const [heroPullBatch, setHeroPullBatch] = useState<HeroRecruitPullResult[] | null>(null);
  const [emeraldPullBatch, setEmeraldPullBatch] = useState<EmeraldGachaPullResult[] | null>(null);
  const [activeHeroPull, setActiveHeroPull] = useState<HeroRevealPull | null>(null);
  const [revealBatch, setRevealBatch] = useState<GachaRevealBatch | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleRecruit = (count: 1 | 10 = 1) => {
    const cost = count === 10 ? HERO_RECRUIT_TEN_COST : HERO_RECRUIT_SINGLE_COST;
    const res = onRecruitHero(count);
    if (!res || res.length === 0) {
      showToast(`Cần ${cost} Souls để chiêu mộ ×${count}`);
      return;
    }
    setHeroPullBatch(res);
    setActiveHeroPull(null);
    setRevealBatch({ kind: 'recruit', results: res });
  };

  const handleRollEmerald = (count: 1 | 10) => {
    const cost = count === 10 ? EMERALD_GACHA_TEN_COST : EMERALD_GACHA_SINGLE_COST;
    const res = onRollEmeraldGacha(count);
    if (!res || res.length === 0) {
      showToast(`Cần ${cost} Souls để quay Ngọc Lục Bảo ×${count}`);
      return;
    }
    setEmeraldPullBatch(res);
    setRevealBatch({ kind: 'emerald', results: res });
  };

  const handleBuyHero = (heroId: CharacterId) => {
    const hero = CHARACTER_DEFINITIONS[heroId];
    if (!hero) return;
    const price = getHeroDirectBuyPrice(hero.tier);
    if (price === null) return;
    const wasOwned = isHeroOwned(hero.id, heroLevels, heroCopies, hero.tier);
    if (onBuyHeroDirect(heroId)) {
      showToast(
        wasOwned
          ? `Đã mua +1 bản sao ${hero.name} (${hero.tier})!`
          : `Đã mở khóa ${hero.name} (${hero.tier})!`
      );
    } else {
      showToast(`Cần ${price} Souls để mua ${hero.name}`);
    }
  };

  const handleFuseHero = (heroId: CharacterId) => {
    const name = CHARACTER_DEFINITIONS[heroId].name;
    const result = onFuseHeroShards(heroId);
    if (result.ok) {
      const reward = result.isNew
        ? `Mở khóa ${name}`
        : result.soulsOverflow ? `+${result.soulsOverflow} Souls` : `+1 bản sao ${name}`;
      showToast(`Đổi ${SHARDS_PER_HERO} mảnh → ${reward}`);
    } else {
      showToast(`Cần đủ ${SHARDS_PER_HERO} mảnh ${name} để đổi!`);
    }
  };

  const equippedCounts = useMemo(
    () => getEquippedCountsAcrossLoadouts(heroLoadouts),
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
      .filter(({ item }) => item && item.rarity !== 'rainbow')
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
    if (!res || res.length === 0) {
      showToast('Không đủ Souls để đúc Cổ Vật!');
      return;
    }
    setPullResults(res);
    setRevealBatch({ kind: 'gear', results: res });
  };

  const epicPct = Math.min(100, (gachaPity.pullsSinceEpic / EPIC_PITY_THRESHOLD) * 100);
  const legPct = Math.min(100, (gachaPity.pullsSinceLegendary / LEGENDARY_PITY_THRESHOLD) * 100);
  const heroSPct = Math.min(100, (heroGachaPity.pullsSinceS / HERO_S_PITY_THRESHOLD) * 100);
  const heroTopPct = Math.min(100, (heroGachaPity.pullsSinceTop / HERO_TOP_PITY_THRESHOLD) * 100);
  const emeraldPityPct = Math.min(
    100,
    (emeraldGachaPity.pullsSinceRare / EMERALD_RARE_PITY_THRESHOLD) * 100
  );

  const modalRef = useRef<HTMLDivElement>(null);
  useGsapOverlayEntrance(modalRef, true);

  return (
    <div className="center-overlay market" style={{ zIndex: 45 }}>
      <div className="shop-modal" data-tab={tab} ref={modalRef} style={{ visibility: revealBatch ? 'hidden' : undefined }}>
        {/* Header */}
        <div className="armory-header">
          <div>
            <div className="armory-title font-display" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShoppingBag size={25} /> {['heroes', 'emerald', 'gacha', 'shards'].includes(tab) ? 'CHIÊU MỘ' : 'CỬA HÀNG'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="souls-pill font-display">✦ {souls} SOULS</span>
            <span className="emerald-pill font-display">
              <img src={emeraldIcon} alt="" width={16} height={16} /> {emeralds} NGỌC
            </span>
            <button className="util-btn armory-highlight" onClick={onOpenArmory}>
              <Gem size={13} /> Kho Tướng
            </button>
            <button className="util-btn active" onClick={onClose}>
              <X size={14} /> Đóng
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="shop-tabs font-display" role="group" aria-label="Danh mục">
          <button
            className={`shop-tab-btn ${tab === 'heroes' ? 'active' : ''}`}
            aria-pressed={tab === 'heroes'} onClick={() => setTab('heroes')}
          >
            <Users size={14} /> Chiêu Mộ Tướng
          </button>
          <button
            className={`shop-tab-btn ${tab === 'shards' ? 'active' : ''}`}
            aria-pressed={tab === 'shards'} onClick={() => setTab('shards')}
          >
            <Layers size={14} /> Đổi mảnh
          </button>
          <button
            className={`shop-tab-btn emerald-tab ${tab === 'emerald' ? 'active' : ''}`}
            aria-pressed={tab === 'emerald'} onClick={() => setTab('emerald')}
          >
            <img src={emeraldIcon} alt="" width={16} height={16} /> Ngọc Lục Bảo
          </button>
          <button
            className={`shop-tab-btn ${tab === 'gacha' ? 'active' : ''}`}
            aria-pressed={tab === 'gacha'} onClick={() => setTab('gacha')}
          >
            <Sparkles size={14} /> Đúc Cổ Vật
          </button>
          <button
            className={`shop-tab-btn ${tab === 'fixed' ? 'active' : ''}`}
            aria-pressed={tab === 'fixed'} onClick={() => setTab('fixed')}
          >
            <Store size={14} /> Cửa Hàng
          </button>
          <button
            className={`shop-tab-btn ${tab === 'rotation' ? 'active' : ''}`}
            aria-pressed={tab === 'rotation'} onClick={() => setTab('rotation')}
          >
            <Flame size={14} /> Kệ Hiếm (4)
          </button>
          <button
            className={`shop-tab-btn ${tab === 'salvage' ? 'active' : ''}`}
            aria-pressed={tab === 'salvage'} onClick={() => setTab('salvage')}
          >
            <Trash2 size={14} /> Phân Giải
          </button>
        </div>

        {toast && <div className="shop-toast font-display" role="status">{toast}</div>}

        {/* ==================== TAB: GENERAL HERO GACHA (16% HERO / 64% SHARDS 1-5 / 20% EMERALDS) ==================== */}
        {tab === 'heroes' && (
          <div className="shop-body-scroll">
            <div className="gacha-hero-banner">
              <SummonPortal kind={tab} portraits={portraits} />
              <div className="gacha-pity-box">
                <div
                  className="font-display"
                  style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc', marginBottom: 6 }}
                >
                  ĐÃ CHIÊU MỘ {heroGachaPity.totalPulls} LẦN
                </div>

                <h2>Chiêu Mộ Tướng</h2>
                <div className="gacha-layer-summary font-display">
                  <span style={{ color: '#fde047' }}>Tướng: {GENERAL_GACHA_FULL_HERO_TOTAL_PCT}%</span>
                  <span>·</span>
                  <span style={{ color: '#38bdf8' }}>Mảnh (1–5): {GENERAL_GACHA_SHARD_TOTAL_PCT}%</span>
                  <span>·</span>
                  <span style={{ color: '#34d399' }}>Ngọc Lục Bảo: {GENERAL_GACHA_EMERALD_TOTAL_PCT}%</span>
                </div>

                {/* Formal Tier Percentage Table: Full Hero % + Shard % */}
                <div className="hero-rate-strip font-display" style={{ marginTop: 8 }}>
                  {HERO_TIER_ORDER.map((t) => {
                    const meta = HERO_TIER_META[t];
                    return (
                      <div
                        key={t}
                        className="hero-rate-cell"
                        style={{ borderColor: `${meta.color}55` }}
                        title={`Hạng ${t}: Tướng ${meta.fullHeroDropRatePct}% · Mảnh (1-5) ${meta.shardDropRatePct}%`}
                      >
                        <span className="hero-rate-rank" style={{ color: meta.color }}>
                          {t}
                        </span>
                        <span className="hero-rate-pct">{meta.fullHeroDropRatePct}%</span>
                        <span className="hero-rate-shard-pct">Mảnh {meta.shardDropRatePct}%</span>
                      </div>
                    );
                  })}
                </div>

                <div className="gacha-emerald-inline font-display">
                  <span style={{ color: '#34d399', fontWeight: 700 }}>◆ Ngọc Lục Bảo (20%):</span>{' '}
                  {GENERAL_GACHA_EMERALD_DROPS.map((d) => `${d.amount}◆ (${d.ratePct}%)`).join(' · ')}
                  <span style={{ color: '#94a3b8' }}> · Mảnh rơi 1–5 (nhiều mảnh tỷ lệ càng thấp)</span>
                </div>
                <div className="gacha-emerald-inline font-display" style={{ marginTop: 4 }}>
                  <span style={{ color: '#22d3ee', fontWeight: 700 }}>★ Hiếm đặc biệt — Enader (SS):</span>{' '}
                  <span style={{ color: '#bae6fd' }}>
                    Tướng {getHeroEffectivePullRatePct(CHARACTER_LIST, 'enader', 'hero').toFixed(4)}% · Mảnh{' '}
                    {getHeroEffectivePullRatePct(CHARACTER_LIST, 'enader', 'shards').toFixed(3)}% (hiếm hơn 4× so với SS thường)
                  </span>
                </div>

                {/* >= S Full Hero Pity */}
                <div className="pity-row" style={{ marginTop: 10 }}>
                  <div className="pity-row-top font-display">
                    <span style={{ color: '#facc15' }}>Bảo đảm Tướng ≥ S</span>
                    <span style={{ color: '#fef08a' }}>
                      {heroGachaPity.pullsSinceS}/{HERO_S_PITY_THRESHOLD} (còn{' '}
                      {Math.max(1, HERO_S_PITY_THRESHOLD - heroGachaPity.pullsSinceS)})
                    </span>
                  </div>
                  <div className="pity-track">
                    <div className="pity-fill epic" style={{ width: `${heroSPct}%` }} />
                  </div>
                </div>

                {/* S+ / SS Full Hero Pity */}
                <div className="pity-row" style={{ marginTop: 8 }}>
                  <div className="pity-row-top font-display">
                    <span style={{ color: '#ff4d8d' }}>Bảo đảm Tướng S+ / SS</span>
                    <span style={{ color: '#fda4af' }}>
                      {heroGachaPity.pullsSinceTop}/{HERO_TOP_PITY_THRESHOLD} (còn{' '}
                      {Math.max(1, HERO_TOP_PITY_THRESHOLD - heroGachaPity.pullsSinceTop)})
                    </span>
                  </div>
                  <div className="pity-track">
                    <div className="pity-fill legendary" style={{ width: `${heroTopPct}%` }} />
                  </div>
                </div>
              </div>

              <div className="gacha-cta-stack">
                <button
                  type="button"
                  className="gacha-roll-btn single font-display"
                  disabled={souls < HERO_RECRUIT_SINGLE_COST}
                  onClick={() => handleRecruit(1)}
                >
                  <Sparkles size={16} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>CHIÊU MỘ ×1</div>
                    <div style={{ fontSize: 11, opacity: 0.9 }}>✦ {HERO_RECRUIT_SINGLE_COST} SOULS</div>
                  </div>
                </button>
                <button
                  type="button"
                  className="gacha-roll-btn ten font-display"
                  disabled={souls < HERO_RECRUIT_TEN_COST}
                  onClick={() => handleRecruit(10)}
                >
                  <Flame size={18} />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>CHIÊU MỘ ×10</div>
                    <div style={{ fontSize: 11.5, opacity: 0.95 }}>✦ {HERO_RECRUIT_TEN_COST} SOULS (-10%)</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Latest General Pull Results (Full Heroes / Shards / Emeralds) */}
            {heroPullBatch && heroPullBatch.length > 0 && (
              <div className="hero-pull-results-box">
                <div className="hero-tier-directory-head font-display" style={{ marginTop: 12 }}>
                  <span style={{ color: '#fde047' }}>KẾT QUẢ CHIÊU MỘ ({heroPullBatch.length})</span>
                  <span>Bấm vào tên tướng để xem tạo hình</span>
                </div>
                <div className="hero-pull-chips">
                  {heroPullBatch.map((res, idx) => {
                    if (isFullHeroPull(res)) {
                      const hero = CHARACTER_DEFINITIONS[res.heroId];
                      const tMeta = HERO_TIER_META[res.tier];
                      return (
                        <button
                          key={`hero-${res.heroId}-${idx}`}
                          type="button"
                          className="hero-pull-chip font-display"
                          style={{
                            borderColor: tMeta.color,
                            boxShadow:
                              res.tier === 'SS' || res.tier === 'S+'
                                ? `0 0 14px ${tMeta.glow}`
                                : undefined,
                          }}
                          onClick={() => setActiveHeroPull(res)}
                        >
                          <TierBadge tier={res.tier} size="xs" />
                          <span style={{ color: tMeta.color, fontWeight: 700 }}>{hero.name}</span>
                          {res.isNew ? (
                            <span className="gacha-badge new">MỚI</span>
                          ) : res.addedSpareCopy ? (
                            <span className="gacha-badge copy">+1 BẢN SAO</span>
                          ) : (
                            <span className="gacha-badge pity">+{res.soulsOverflow}✦</span>
                          )}
                        </button>
                      );
                    }

                    if (res.kind === 'shards' && res.heroId && res.tier) {
                      const hero = CHARACTER_DEFINITIONS[res.heroId];
                      const tMeta = HERO_TIER_META[res.tier];
                      return (
                        <div
                          key={`shard-${res.heroId}-${idx}`}
                          className="hero-pull-chip shard font-display"
                          style={{ borderColor: `${tMeta.color}66` }}
                        >
                          <TierBadge tier={res.tier} size="xs" />
                          <span style={{ color: tMeta.color }}>
                            +{res.shardAmount} Mảnh {hero.name}
                          </span>
                          <span className="hero-chip-sub">
                            ({res.totalShardsAfter ?? 0}/{SHARDS_PER_HERO})
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={`emerald-${idx}`}
                        className="hero-pull-chip emerald font-display"
                      >
                        <img src={emeraldIcon} alt="" width={14} height={14} />
                        <span style={{ color: '#34d399', fontWeight: 700 }}>
                          +{res.emeraldAmount ?? 0} Ngọc Lục Bảo
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'shards' && (
          <HeroShardExchange
            heroes={SHOP_HEROES}
            heroLevels={heroLevels}
            heroCopies={heroCopies}
            heroShards={heroShards}
            onExchange={handleFuseHero}
          />
        )}

        {/* ==================== TAB: DEDICATED EMERALD GACHA ==================== */}
        {tab === 'emerald' && (
          <div className="shop-body-scroll">
            <div className="gacha-hero-banner">
              <SummonPortal kind={tab} portraits={portraits} />
              <div className="gacha-pity-box">
                <div
                  className="font-display"
                  style={{ fontSize: 13.5, fontWeight: 700, color: '#6ee7b7', marginBottom: 6 }}
                >
                  ĐÃ QUAY {emeraldGachaPity.totalPulls} LẦN
                </div>
                <h2>Ngọc Lục Bảo</h2>
                <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 10 }}>
                  Dùng Ngọc Lục Bảo cùng 1 bản sao trùng để nâng cấp tướng từ Cấp 1 lên Cấp 5 trong Kho Tướng.
                </div>

                {/* Formal Emerald Drop Table */}
                <div className="emerald-gacha-rates font-display">
                  {DEDICATED_EMERALD_DROPS.map((drop) => {
                    const rMeta = RARITY_META[drop.rarity];
                    return (
                      <div
                        key={drop.amount}
                        className="emerald-rate-cell"
                        style={{ borderColor: `${rMeta.color}66` }}
                      >
                        <span className="emerald-rate-amt" style={{ color: rMeta.color }}>
                          ◆ {drop.amount}
                        </span>
                        <span className="emerald-rate-pct">{drop.ratePct}%</span>
                      </div>
                    );
                  })}
                </div>

                <div className="pity-row" style={{ marginTop: 12 }}>
                  <div className="pity-row-top font-display">
                    <span style={{ color: '#34d399' }}>Bảo đảm ≥ {EMERALD_PITY_MIN_AMOUNT} Ngọc Lục Bảo</span>
                    <span style={{ color: '#a7f3d0' }}>
                      {emeraldGachaPity.pullsSinceRare}/{EMERALD_RARE_PITY_THRESHOLD} (còn{' '}
                      {Math.max(1, EMERALD_RARE_PITY_THRESHOLD - emeraldGachaPity.pullsSinceRare)})
                    </span>
                  </div>
                  <div className="pity-track">
                    <div
                      className="pity-fill emerald"
                      style={{ width: `${emeraldPityPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="gacha-cta-stack">
                <button
                  type="button"
                  className="gacha-roll-btn emerald-single font-display"
                  disabled={souls < EMERALD_GACHA_SINGLE_COST}
                  onClick={() => handleRollEmerald(1)}
                >
                  <img src={emeraldIcon} alt="" width={20} height={20} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>QUAY NGỌC ×1</div>
                    <div style={{ fontSize: 11, opacity: 0.9 }}>✦ {EMERALD_GACHA_SINGLE_COST} SOULS</div>
                  </div>
                </button>
                <button
                  type="button"
                  className="gacha-roll-btn emerald-ten font-display"
                  disabled={souls < EMERALD_GACHA_TEN_COST}
                  onClick={() => handleRollEmerald(10)}
                >
                  <Sparkles size={18} />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>QUAY NGỌC ×10</div>
                    <div style={{ fontSize: 11.5, opacity: 0.95 }}>✦ {EMERALD_GACHA_TEN_COST} SOULS (-10%)</div>
                  </div>
                </button>
              </div>
            </div>

            {emeraldPullBatch && emeraldPullBatch.length > 0 && (
              <div className="hero-pull-results-box" style={{ marginTop: 14 }}>
                <div className="hero-tier-directory-head font-display">
                  <span style={{ color: '#34d399' }}>
                    KẾT QUẢ NGỌC LỤC BẢO (+
                    {emeraldPullBatch.reduce((acc, r) => acc + r.amount, 0)} ◆)
                  </span>
                  <span>Kho hiện tại: ◆ {emeralds} Ngọc</span>
                </div>
                <div className="hero-pull-chips">
                  {emeraldPullBatch.map((res, idx) => {
                    const rMeta = RARITY_META[res.rarity];
                    return (
                      <div
                        key={`em-${idx}`}
                        className="hero-pull-chip emerald font-display"
                        style={{
                          borderColor: rMeta.color,
                          boxShadow: res.amount >= EMERALD_PITY_MIN_AMOUNT ? `0 0 14px ${rMeta.glow}` : undefined,
                        }}
                      >
                        <img src={emeraldIcon} alt="" width={16} height={16} />
                        <span style={{ color: rMeta.color, fontWeight: 800 }}>
                          +{res.amount} Ngọc
                        </span>
                        {res.pityTriggered && <span className="gacha-badge pity">PITY</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: GEAR / RUNE GACHA ==================== */}
        {tab === 'gacha' && (
          <div className="shop-body-scroll">
            <div className="gacha-hero-banner">
              <SummonPortal kind={tab} portraits={portraits} />
              <div className="gacha-pity-box">
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc', marginBottom: 8 }}>
                  ĐÃ ĐÚC {gachaPity.totalPulls} LẦN
                </div>
                <h2>Đúc Cổ Vật</h2>

                <div className="pity-row">
                  <div className="pity-row-top font-display">
                    <span style={{ color: '#c084fc' }}>≥ Sử Thi</span>
                    <span style={{ color: '#e9d5ff' }}>
                      {gachaPity.pullsSinceEpic}/{EPIC_PITY_THRESHOLD} (còn {Math.max(1, EPIC_PITY_THRESHOLD - gachaPity.pullsSinceEpic)})
                    </span>
                  </div>
                  <div className="pity-track">
                    <div className="pity-fill epic" style={{ width: `${epicPct}%` }} />
                  </div>
                </div>

                <div className="pity-row" style={{ marginTop: 10 }}>
                  <div className="pity-row-top font-display">
                    <span style={{ color: '#facc15' }}>Huyền Thoại / Thần Thoại</span>
                    <span style={{ color: '#fef08a' }}>
                      {gachaPity.pullsSinceLegendary}/{LEGENDARY_PITY_THRESHOLD} (còn {Math.max(1, LEGENDARY_PITY_THRESHOLD - gachaPity.pullsSinceLegendary)})
                    </span>
                  </div>
                  <div className="pity-track">
                    <div className="pity-fill legendary" style={{ width: `${legPct}%` }} />
                  </div>
                </div>

                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 10 }}>
                  Tỉ lệ đồ/ngọc thường: <span style={{ color: '#f43f5e' }}>Thần Thoại 2.5%</span> ·{' '}
                  <span style={{ color: '#facc15' }}>Huyền Thoại 8.5%</span> ·{' '}
                  <span style={{ color: '#c084fc' }}>Sử Thi 21%</span> ·{' '}
                  <span style={{ color: '#38bdf8' }}>Hiếm 36%</span> · Thường 32%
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
                    <div style={{ fontSize: 14, fontWeight: 800 }}>ĐÚC x1</div>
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
                    <div style={{ fontSize: 15, fontWeight: 800 }}>ĐÚC x10 (≥ SỬ THI)</div>
                    <div style={{ fontSize: 11.5, opacity: 0.95 }}>✦ {GACHA_TEN_COST} SOULS (-10%)</div>
                  </div>
                </button>
              </div>
            </div>

            <RainbowGearCollection gear={inventory.gear} showRate />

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
                        className={`gacha-result-card ${res.rarity === 'rainbow' ? 'rainbow-gear' : res.rarity === 'mythic' ? 'mythic-glow' : ''} ${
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

        {/* ==================== TAB: FIXED SHOP ==================== */}
        {tab === 'fixed' && (
          <div className="shop-body-scroll">
            <div className="market-shelves" role="group" aria-label="Loại hàng">
              <button aria-pressed={shelf === 'hero'} onClick={() => setShelf('hero')}>Tướng</button>
              <button aria-pressed={shelf === 'gear'} onClick={() => setShelf('gear')}>Trang Bị</button>
              <button aria-pressed={shelf === 'rune'} onClick={() => setShelf('rune')}>Ngọc</button>
            </div>
            {shelf === 'hero' && (
            <div className="shop-cards-grid shop-hero-purchase-grid">
              {SHOP_HEROES.map((hero) => {
                const price = getHeroDirectBuyPrice(hero.tier);
                if (price === null) return null;
                const owned = isHeroOwned(hero.id, heroLevels, heroCopies, hero.tier);
                const isMaxed = owned && getHeroLevel(hero.id, heroLevels) + (heroCopies[hero.id] ?? 0) >= MAX_HERO_LEVEL;

                return (
                  <div key={hero.id} className="shop-item-card shop-hero-purchase-card"
                    style={{ ['--tint' as string]: hero.accentHex }}>
                    {portraits.has(hero.id) ? <img src={portraits.get(hero.id)} alt="" /> : <Swords className="portrait-pending" aria-hidden="true" />}
                    <p>{hero.roleLabelVi}</p>
                    <div className="shop-hero-purchase-name font-display">
                      <TierBadge tier={hero.tier} size="xs" /> {hero.name}
                      {owned && <span className="shard-owned-tag">Đã có</span>}
                    </div>
                    <button
                      type="button"
                      className="upgrade-btn font-display"
                      disabled={souls < price || isMaxed}
                      onClick={() => handleBuyHero(hero.id)}
                    >
                      {isMaxed ? 'Đã đủ bản sao' : `${owned ? 'Mua bản sao' : 'Mua tướng'} · ✦ ${price}`}
                    </button>
                  </div>
                );
              })}
            </div>
            )}
            {shelf === 'gear' && <>
            <div className="font-display" style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 8 }}>
              TRANG BỊ CỐ ĐỊNH (THƯỜNG → SỬ THI)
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

            </>}
            {shelf === 'rune' && <>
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
            </>}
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
                4 món xoay vòng gồm <strong>Sử Thi</strong>, <strong>Huyền Thoại</strong> &amp; đồ{' '}
                <strong style={{ color: '#fb923c' }}>Đánh Đổi</strong> · Đã đổi {shopRotation.refreshCount} lần
              </div>
              <button
                className="util-btn armory-highlight"
                disabled={souls < SHOP_REFRESH_COST}
                style={{ opacity: souls < SHOP_REFRESH_COST ? 0.45 : 1 }}
                onClick={() => {
                  if (onRefreshShop()) showToast('Đã làm mới Kệ Hiếm');
                }}
              >
                <RefreshCw size={13} /> Đổi Kệ (✦ {SHOP_REFRESH_COST})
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

        {/* ==================== TAB: SALVAGE (30% REFUND) ==================== */}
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
                Hoàn <strong>30% Souls</strong> · Đồ đang mặc tự giữ lại 1 món.
              </div>
              <button
                className="util-btn armory-highlight"
                onClick={() => {
                  const res = onBulkSalvage();
                  if (res.itemsSalvaged > 0) {
                    showToast(`Phân giải ${res.itemsSalvaged} món thừa → +${res.soulsGained} Souls`);
                  } else {
                    showToast('Không có đồ Thường/Hiếm thừa');
                  }
                }}
              >
                <Trash2 size={13} /> Phân Giải Nhanh Đồ Thừa
              </button>
            </div>

            <div className="shop-cards-grid">
              {salvageGearEntries.map(({ item, count }) => {
                const rarity = RARITY_META[item.rarity];
                const equipped = equippedCounts.gear.get(item.id) ?? 0;
                const salvageable = Math.max(0, count - equipped);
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
                        {equipped > 0 && (
                          <span className="font-display" style={{ fontSize: 9.5, color: '#fde047' }}>
                            ĐANG MẶC (GIỮ {equipped})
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
                const equipped = equippedCounts.runes.get(rune.id) ?? 0;
                const salvageable = Math.max(0, count - equipped);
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
                        {equipped > 0 && (
                          <span className="font-display" style={{ fontSize: 9.5, color: '#fde047' }}>
                            ĐANG MẶC (GIỮ {equipped})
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

      {activeHeroPull && (
        <HeroRevealOverlay
          pull={activeHeroPull}
          muted={muted}
          canRollAgain={souls >= HERO_RECRUIT_SINGLE_COST}
          onRollAgain={() => handleRecruit(1)}
          onClose={() => setActiveHeroPull(null)}
        />
      )}
      {revealBatch && (
        <GachaRevealOverlay batch={revealBatch} onClose={() => setRevealBatch(null)} />
      )}
    </div>
  );
}
