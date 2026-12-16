import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  Flame,
  Gem,
  LayoutGrid,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  CHARACTER_DEFINITIONS,
  CHARACTER_LIST,
  HERO_ROLE_FILTERS,
  MAX_DIFFICULTY_STARS,
} from '../game/classes';
import {
  EMPTY_LOADOUT,
  GEAR_BY_ID,
  RUNE_BY_ID,
  cloneLoadout,
} from '../game/features/gearCatalog';
import {
  canEquipGearInLoadout,
  computeHeroStatsWithLoadout,
  computeLoadoutStatDiffs,
  countMythicGearInLoadout,
  loadoutsEqual,
} from '../game/features/gearEngine';
import {
  GEAR_SLOT_LABELS,
  GearGroup,
  GearItemDefinition,
  GearSlotType,
  HeroLoadout,
  InventoryState,
  ItemRarity,
  RARITY_META,
  RARITY_ORDER,
  RUNE_COLOR_META,
  RuneDefinition,
  RuneSlotColor,
} from '../game/features/gearTypes';
import { CharacterId, HeroRole } from '../game/types';
import { GearGlyph } from './GearIcon';

interface ArmoryOverlayProps {
  characterId: CharacterId;
  souls: number;
  activeLoadout: HeroLoadout;
  inventory: InventoryState;
  isMobile?: boolean;
  onSelectHero: (id: CharacterId) => void;
  onApplyLoadout: (id: CharacterId, loadout: HeroLoadout) => void;
  onPreviewSkill: (kind: 'basic' | 'skillE' | 'skillQ') => void;
  onOpenShop: () => void;
  onClose: () => void;
}

const SLOTS_ORDER: GearSlotType[] = ['weapon', 'armor', 'mobility', 'core'];
const RUNES_ORDER: RuneSlotColor[] = ['crimson', 'azure', 'amber'];

type InvTabFilter = 'all' | GearSlotType | 'runes';
type GroupFilter = 'all' | GearGroup;

export function ArmoryOverlay({
  characterId,
  souls,
  activeLoadout,
  inventory,
  isMobile = false,
  onSelectHero,
  onApplyLoadout,
  onPreviewSkill,
  onOpenShop,
  onClose,
}: ArmoryOverlayProps) {
  // Mobile Hero Picker popup & compact view state (declared unconditionally at top for Rules of Hooks)
  const [mobileHeroPickerOpen, setMobileHeroPickerOpen] = useState(false);
  // Left column: hero roster search & role filter
  const [roleFilter, setRoleFilter] = useState<'all' | HeroRole>('all');
  const [heroSearch, setHeroSearch] = useState('');

  // Mandatory Preview (Draft) Loadout state — changes here DO NOT apply until user clicks [ÁP DỤNG BỘ ĐỒ]!
  const [draftLoadout, setDraftLoadout] = useState<HeroLoadout>(() => cloneLoadout(activeLoadout));
  const [inspected, setInspected] = useState<
    { kind: 'gear'; item: GearItemDefinition } | { kind: 'rune'; rune: RuneDefinition } | null
  >(null);
  const [mythicWarning, setMythicWarning] = useState<{
    message: string;
    pendingItemId?: string;
    conflictingSlot?: GearSlotType;
  } | null>(null);

  // Right column: Inventory filters
  const [invFilter, setInvFilter] = useState<InvTabFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | ItemRarity>('all');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');

  // Stable key so periodic HUD snapshot updates from engine.ts don't wipe user's preview draft!
  const activeLoadoutKey = [
    characterId,
    activeLoadout.slots.weapon ?? '',
    activeLoadout.slots.armor ?? '',
    activeLoadout.slots.mobility ?? '',
    activeLoadout.slots.core ?? '',
    activeLoadout.runes.crimson ?? '',
    activeLoadout.runes.azure ?? '',
    activeLoadout.runes.amber ?? '',
  ].join('|');

  // Sync draft ONLY when user switches character or the equipped loadout actually changes
  useEffect(() => {
    setDraftLoadout(cloneLoadout(activeLoadout));
    setMythicWarning(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLoadoutKey]);

  const activeChar = CHARACTER_DEFINITIONS[characterId];
  const hasDraftChanges = useMemo(
    () => !loadoutsEqual(activeLoadout, draftLoadout),
    [activeLoadout, draftLoadout]
  );

  const statDiffs = useMemo(
    () => computeLoadoutStatDiffs(characterId, activeLoadout, draftLoadout),
    [characterId, activeLoadout, draftLoadout]
  );

  const previewStats = useMemo(
    () => computeHeroStatsWithLoadout(characterId, draftLoadout),
    [characterId, draftLoadout]
  );

  const mythicCount = useMemo(() => countMythicGearInLoadout(draftLoadout), [draftLoadout]);

  const filteredHeroes = useMemo(() => {
    const q = heroSearch.trim().toLowerCase();
    return CHARACTER_LIST.filter((c) => {
      if (roleFilter !== 'all' && c.role !== roleFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.titleVi.toLowerCase().includes(q) ||
        c.roleLabelVi.toLowerCase().includes(q) ||
        c.weaponName.toLowerCase().includes(q)
      );
    });
  }, [roleFilter, heroSearch]);

  // Build owned inventory lists sorted by rarity descending
  const ownedGearList = useMemo(() => {
    const list: { item: GearItemDefinition; count: number }[] = [];
    for (const [id, count] of Object.entries(inventory.gear)) {
      if (count <= 0) continue;
      const item = GEAR_BY_ID[id];
      if (!item) continue;
      if (invFilter === 'runes') continue;
      if (invFilter !== 'all' && item.slot !== invFilter) continue;
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) continue;
      if (groupFilter !== 'all' && item.group !== groupFilter) continue;
      list.push({ item, count });
    }
    return list.sort((a, b) => RARITY_META[b.item.rarity].rank - RARITY_META[a.item.rarity].rank);
  }, [inventory.gear, invFilter, rarityFilter, groupFilter]);

  const ownedRuneList = useMemo(() => {
    const list: { rune: RuneDefinition; count: number }[] = [];
    if (invFilter !== 'all' && invFilter !== 'runes') return list;
    for (const [id, count] of Object.entries(inventory.runes)) {
      if (count <= 0) continue;
      const rune = RUNE_BY_ID[id];
      if (!rune) continue;
      if (rarityFilter !== 'all' && rune.rarity !== rarityFilter) continue;
      if (groupFilter !== 'all' && rune.group !== groupFilter) continue;
      list.push({ rune, count });
    }
    return list.sort((a, b) => RARITY_META[b.rune.rarity].rank - RARITY_META[a.rune.rarity].rank);
  }, [inventory.runes, invFilter, rarityFilter, groupFilter]);

  const handlePreviewGear = (item: GearItemDefinition) => {
    setInspected({ kind: 'gear', item });
    setMythicWarning(null);
    // Toggle off if clicking the same item already in draft
    if (draftLoadout.slots[item.slot] === item.id) {
      setDraftLoadout((prev) => ({
        ...prev,
        slots: { ...prev.slots, [item.slot]: null },
      }));
      return;
    }
    const check = canEquipGearInLoadout(draftLoadout, item.id);
    if (!check.allowed) {
      setMythicWarning({
        message: check.reason ?? 'Chỉ được mang tối đa 1 món Thần Thoại.',
        pendingItemId: item.id,
        conflictingSlot: check.conflictingSlot,
      });
      return;
    }
    setDraftLoadout((prev) => ({
      ...prev,
      slots: { ...prev.slots, [item.slot]: item.id },
    }));
  };

  const handleSwapConflictingMythic = () => {
    if (!mythicWarning?.pendingItemId || !mythicWarning.conflictingSlot) return;
    const item = GEAR_BY_ID[mythicWarning.pendingItemId];
    if (!item) return;
    setDraftLoadout((prev) => ({
      ...prev,
      slots: {
        ...prev.slots,
        [mythicWarning.conflictingSlot!]: null,
        [item.slot]: item.id,
      },
    }));
    setMythicWarning(null);
  };

  const handlePreviewRune = (rune: RuneDefinition) => {
    setInspected({ kind: 'rune', rune });
    setMythicWarning(null);
    if (draftLoadout.runes[rune.color] === rune.id) {
      setDraftLoadout((prev) => ({
        ...prev,
        runes: { ...prev.runes, [rune.color]: null },
      }));
      return;
    }
    setDraftLoadout((prev) => ({
      ...prev,
      runes: { ...prev.runes, [rune.color]: rune.id },
    }));
  };

  const handleClearSlot = (slot: GearSlotType) => {
    setDraftLoadout((prev) => ({ ...prev, slots: { ...prev.slots, [slot]: null } }));
    setMythicWarning(null);
  };

  const handleClearRune = (color: RuneSlotColor) => {
    setDraftLoadout((prev) => ({ ...prev, runes: { ...prev.runes, [color]: null } }));
  };

  const handleUnequipAll = () => {
    setDraftLoadout(cloneLoadout(EMPTY_LOADOUT));
    setMythicWarning(null);
  };

  const handleDiscardDraft = () => {
    setDraftLoadout(cloneLoadout(activeLoadout));
    setMythicWarning(null);
  };

  const handleApply = () => {
    onApplyLoadout(characterId, draftLoadout);
    setMythicWarning(null);
  };

  // ==================== DEDICATED MOBILE ARMORY: 1/5 LIVE STATS + 2/5 SPOTLIGHT HERO + 2/5 GEAR ====================
  if (isMobile) {
    const playableList = CHARACTER_LIST.filter((c) => c.playable);
    const curIdx = Math.max(
      0,
      playableList.findIndex((c) => c.id === characterId)
    );
    const cycleHero = (delta: -1 | 1) => {
      const next = playableList[(curIdx + delta + playableList.length) % playableList.length];
      if (next) onSelectHero(next.id);
    };

    return (
      <div className="m-armory-shell">
        {/* Slim Native Top Bar */}
        <div className="m-armory-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              className={`m-grid9-btn ${mobileHeroPickerOpen ? 'active' : ''}`}
              title="Chọn nhân vật (17 tướng)"
              onClick={() => setMobileHeroPickerOpen((prev) => !prev)}
            >
              <LayoutGrid size={15} />
            </button>
            <span className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: activeChar.accentHex }}>
              {activeChar.name}
            </span>
            <span className="m-pill font-display">
              {activeChar.roleLabelVi} • {activeChar.difficultyStars}★
            </span>
            <span className="m-pill gold font-display">✦ {souls}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {hasDraftChanges && (
              <button className="m-top-btn armory font-display" onClick={handleApply}>
                <Check size={13} /> Áp Dụng
              </button>
            )}
            <button className="m-top-btn shop font-display" onClick={onOpenShop}>
              <ShoppingBag size={12} /> Shop
            </button>
            <button className="m-top-btn icon" onClick={onClose} aria-label="Đóng">
              <X size={14} />
            </button>
          </div>
        </div>

        {/* 1/5 Left Live Stats & Skills | 2/5 Center Spotlight Hero + ◀▶ | 2/5 Right Gear & Inventory */}
        <div className="m-armory-body-spotlight">
          {/* LEFT 1/5 (20%): Live Stat Diff + Compact Skill Summary (always visible when trying gear!) */}
          <div className="m-armory-left-1-5">
            <div className="m-left-title font-display" style={{ color: activeChar.accentHex }}>
              CHỈ SỐ &amp; CHIÊU
            </div>
            <div className="m-left-scroll">
              <div className="m-left-stats font-display">
                {statDiffs.map((row) => {
                  const changed = row.direction !== 'same';
                  return (
                    <div key={row.key} className={`m-left-stat-row ${changed ? 'changed' : ''}`}>
                      <span className="m-left-lbl">{row.label}</span>
                      <span
                        className="m-left-val"
                        style={{
                          color: changed ? (row.isBeneficial ? '#4ade80' : '#fb7185') : '#f8fafc',
                        }}
                      >
                        {changed ? row.afterText : row.beforeText}
                        {changed && row.deltaText ? (
                          <em className="m-left-delta">{row.deltaText}</em>
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="m-left-skills">
                <div><strong>Nội tại:</strong> {activeChar.skills.passive}</div>
                <div><strong>E:</strong> {activeChar.skills.skillE}</div>
                <div><strong>Q:</strong> {activeChar.skills.skillQ}</div>
              </div>
            </div>
          </div>

          {/* CENTER 2/5 (40%): Centered Hero Under Neon Spotlight + ◀ ▶ Arrows */}
          <div className="m-armory-spotlight">
            <div
              className="m-spotlight-cone"
              style={{
                background: `radial-gradient(ellipse 68% 85% at 50% 8%, ${activeChar.accentHex}38 0%, ${activeChar.accentHex}10 52%, transparent 80%)`,
              }}
            />
            <div
              className="m-spotlight-floor"
              style={{
                background: `radial-gradient(ellipse at center, ${activeChar.accentHex}55 0%, transparent 72%)`,
              }}
            />

            {/* Top Hero Title */}
            <div className="m-spotlight-header">
              <div className="font-display" style={{ fontSize: 11, color: '#cbd5e1', fontWeight: 700 }}>
                {activeChar.titleVi}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 2, marginTop: 2 }}>
                {Array.from({ length: MAX_DIFFICULTY_STARS }).map((_, i) => (
                  <Star
                    key={i}
                    size={9}
                    className={`diff-star ${i < activeChar.difficultyStars ? 'filled' : ''} ${
                      activeChar.difficultyStars >= 6 ? 'extreme' : ''
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Left & Right Hero Switch Arrows Flanking the Stickman! */}
            <div className="m-spotlight-arrows">
              <button
                className="m-arrow-btn"
                onClick={() => cycleHero(-1)}
                aria-label="Tướng trước"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                className="m-arrow-btn"
                onClick={() => cycleHero(1)}
                aria-label="Tướng tiếp theo"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            {/* Bottom Preview Skill Buttons */}
            <div className="m-spotlight-footer">
              <button className="m-mini-btn font-display" onClick={() => onPreviewSkill('basic')}>
                <Swords size={11} color={activeChar.accentHex} /> Đánh
              </button>
              <button className="m-mini-btn font-display" onClick={() => onPreviewSkill('skillE')}>
                <Zap size={11} color={activeChar.accentHex} /> Chiêu E
              </button>
              <button className="m-mini-btn font-display" onClick={() => onPreviewSkill('skillQ')}>
                <Flame size={11} color="#fde047" /> Chiêu Q
              </button>
            </div>
          </div>

          {/* RIGHT 2/5 (40%): 4 Gear Slots + 3 Rune Slots + Inventory Grid */}
          <div className="m-armory-panel">
            <div className="m-armory-scroll">
              <div className="m-armory-tab-content">
                {mythicWarning && (
                  <div className="armory3-warning" style={{ padding: '5px 7px', fontSize: 10 }}>
                    <AlertTriangle size={12} color="#fda4af" />
                    <span style={{ flex: 1 }}>{mythicWarning.message}</span>
                    {mythicWarning.pendingItemId && (
                      <button className="m-mini-btn font-display" onClick={handleSwapConflictingMythic}>
                        Đổi
                      </button>
                    )}
                  </div>
                )}

                {/* 4 Gear Slots */}
                <div className="m-slots-4">
                  {SLOTS_ORDER.map((slot) => {
                    const eqId = draftLoadout.slots[slot];
                    const item = eqId ? GEAR_BY_ID[eqId] : null;
                    const rarity = item ? RARITY_META[item.rarity] : null;
                    const modified = activeLoadout.slots[slot] !== draftLoadout.slots[slot];
                    return (
                      <button
                        key={slot}
                        className={`m-slot-pill ${modified ? 'modified' : ''}`}
                        style={{
                          borderColor: rarity ? rarity.color : 'rgba(148,163,184,0.28)',
                          background: rarity ? rarity.bg : 'rgba(15,23,42,0.75)',
                        }}
                        onClick={() => {
                          setInvFilter(slot);
                          if (item) setInspected({ kind: 'gear', item });
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                          <span className="font-display" style={{ fontSize: 8.5, color: '#94a3b8' }}>
                            {GEAR_SLOT_LABELS[slot].shortVi}
                          </span>
                          {item && (
                            <span
                              style={{ fontSize: 9.5, color: '#fda4af' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleClearSlot(slot);
                              }}
                            >
                              ✕
                            </span>
                          )}
                        </div>
                        {item && rarity ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 3, width: '100%' }}>
                            <GearGlyph icon={item.icon} size={12} color={rarity.color} />
                            <span className="font-display m-ellipsis" style={{ fontSize: 9.5, color: rarity.color, fontWeight: 700 }}>
                              {item.name}
                            </span>
                          </div>
                        ) : (
                          <span className="font-display" style={{ fontSize: 9.5, color: '#64748b' }}>+ Trống</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 3 Rune Slots */}
                <div className="m-runes-3">
                  {RUNES_ORDER.map((color) => {
                    const rid = draftLoadout.runes[color];
                    const rune = rid ? RUNE_BY_ID[rid] : null;
                    const rMeta = RUNE_COLOR_META[color];
                    const rarity = rune ? RARITY_META[rune.rarity] : null;
                    return (
                      <button
                        key={color}
                        className="m-rune-pill"
                        style={{
                          borderColor: rarity ? rarity.color : `${rMeta.color}44`,
                          background: rarity ? rarity.bg : 'rgba(15,23,42,0.7)',
                        }}
                        onClick={() => {
                          setInvFilter('runes');
                          if (rune) setInspected({ kind: 'rune', rune });
                        }}
                      >
                        <Gem size={10} color={rMeta.color} />
                        <span className="font-display m-ellipsis" style={{ fontSize: 9, color: rarity ? rarity.color : '#94a3b8' }}>
                          {rune ? rune.name : rMeta.shortVi}
                        </span>
                        {rune && (
                          <span
                            style={{ fontSize: 9, color: '#fda4af', marginLeft: 'auto' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearRune(color);
                            }}
                          >
                            ✕
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {inspected && (
                  <div className="m-inspect-strip">
                    <strong
                      className="font-display"
                      style={{
                        fontSize: 10.5,
                        color: RARITY_META[inspected.kind === 'gear' ? inspected.item.rarity : inspected.rune.rarity].color,
                      }}
                    >
                      {inspected.kind === 'gear' ? inspected.item.name : inspected.rune.name}:{' '}
                    </strong>
                    <span style={{ fontSize: 9.5, color: '#cbd5e1' }}>
                      {(inspected.kind === 'gear' ? inspected.item.statLines : inspected.rune.statLines)
                        .map((l) => l.text)
                        .join(' • ')}
                    </span>
                  </div>
                )}

                {/* Inventory Filter Chips */}
                <div className="m-chip-row">
                  {(['all', 'weapon', 'armor', 'mobility', 'core', 'runes'] as const).map((tab) => (
                    <button
                      key={tab}
                      className={`m-chip font-display ${invFilter === tab ? 'active' : ''}`}
                      onClick={() => setInvFilter(tab)}
                    >
                      {tab === 'all' ? 'Tất Cả' : tab === 'runes' ? 'Ngọc' : GEAR_SLOT_LABELS[tab].shortVi}
                    </button>
                  ))}
                </div>

                {/* Inventory Grid */}
                <div className="m-inv-grid-2">
                  {invFilter !== 'runes' &&
                    ownedGearList.map(({ item, count }) => {
                      const rarity = RARITY_META[item.rarity];
                      const eq = draftLoadout.slots[item.slot] === item.id;
                      return (
                        <button
                          key={item.id}
                          className={`m-inv-card ${eq ? 'equipped' : ''}`}
                          style={{ borderColor: eq ? '#4ade80' : `${rarity.color}77`, background: rarity.bg }}
                          onClick={() => handlePreviewGear(item)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                            <GearGlyph icon={item.icon} size={12} color={rarity.color} />
                            <span className="font-display" style={{ fontSize: 8.5, color: eq ? '#4ade80' : '#cbd5e1' }}>
                              {eq ? '✓ MẶC' : `x${count}`}
                            </span>
                          </div>
                          <div className="font-display m-ellipsis" style={{ fontSize: 10, fontWeight: 700, color: rarity.color, width: '100%' }}>
                            {item.name}
                          </div>
                          <div className="m-ellipsis" style={{ fontSize: 8.5, color: '#cbd5e1', width: '100%' }}>
                            {item.statLines[0]?.text ?? ''}
                          </div>
                        </button>
                      );
                    })}
                  {(invFilter === 'all' || invFilter === 'runes') &&
                    ownedRuneList.map(({ rune, count }) => {
                      const rarity = RARITY_META[rune.rarity];
                      const eq = draftLoadout.runes[rune.color] === rune.id;
                      return (
                        <button
                          key={rune.id}
                          className={`m-inv-card ${eq ? 'equipped' : ''}`}
                          style={{ borderColor: eq ? '#4ade80' : `${rarity.color}77`, background: rarity.bg }}
                          onClick={() => handlePreviewRune(rune)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                            <Gem size={11} color={RUNE_COLOR_META[rune.color].color} />
                            <span className="font-display" style={{ fontSize: 8.5, color: eq ? '#4ade80' : '#cbd5e1' }}>
                              {eq ? '✓ GẮN' : `x${count}`}
                            </span>
                          </div>
                          <div className="font-display m-ellipsis" style={{ fontSize: 10, fontWeight: 700, color: rarity.color, width: '100%' }}>
                            {rune.name}
                          </div>
                          <div className="m-ellipsis" style={{ fontSize: 8.5, color: '#cbd5e1', width: '100%' }}>
                            {rune.statLines[0]?.text ?? ''}
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="m-armory-footer">
              <button className="m-mini-btn font-display" onClick={handleUnequipAll} title="Gỡ hết đồ">
                <Trash2 size={11} />
              </button>
              {hasDraftChanges && (
                <button className="m-mini-btn font-display" onClick={handleDiscardDraft} title="Hoàn tác">
                  <RotateCcw size={11} />
                </button>
              )}
              <button
                className={`m-apply-btn font-display ${hasDraftChanges ? 'ready' : ''}`}
                disabled={!hasDraftChanges}
                onClick={handleApply}
              >
                <Check size={12} /> {hasDraftChanges ? 'ÁP DỤNG ĐỒ' : `MT ${mythicCount}/1`}
              </button>
            </div>
          </div>
        </div>

        {/* 9-Square Grid Hero Picker Modal (Opens when tapping top-left ⊞ button!) */}
        {mobileHeroPickerOpen && (
          <div className="m-picker-overlay" onClick={() => setMobileHeroPickerOpen(false)}>
            <div className="m-picker-modal" onClick={(e) => e.stopPropagation()}>
              <div className="m-picker-head">
                <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#fde047' }}>
                  CHỌN NHÂN VẬT ({playableList.length} TƯỚNG)
                </span>
                <button className="m-top-btn icon" onClick={() => setMobileHeroPickerOpen(false)}>
                  <X size={14} />
                </button>
              </div>
              <div className="m-chip-row" style={{ marginBottom: 6 }}>
                {HERO_ROLE_FILTERS.map((rf) => (
                  <button
                    key={rf.id}
                    className={`m-chip font-display ${roleFilter === rf.id ? 'active' : ''}`}
                    style={roleFilter === rf.id ? { borderColor: rf.color, color: rf.color } : undefined}
                    onClick={() => setRoleFilter(rf.id)}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>
              <div className="m-picker-grid">
                {filteredHeroes.map((h) => {
                  const sel = h.id === characterId;
                  return (
                    <button
                      key={h.id}
                      className={`m-hero-tile ${sel ? 'selected' : ''}`}
                      style={{
                        borderColor: sel ? h.accentHex : `${h.accentHex}44`,
                        boxShadow: sel ? `0 0 14px ${h.accentHex}55` : undefined,
                      }}
                      onClick={() => {
                        onSelectHero(h.id);
                        setMobileHeroPickerOpen(false);
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                        <span className="font-display" style={{ fontSize: 11.5, fontWeight: 700, color: sel ? h.accentHex : '#f8fafc' }}>
                          {h.name}
                        </span>
                        <span className="font-display" style={{ fontSize: 9, color: '#fde047' }}>
                          {h.difficultyStars}★
                        </span>
                      </div>
                      <div style={{ fontSize: 9, color: '#94a3b8' }}>{h.roleLabelVi}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="armory3-shell">
      {/* Top Bar */}
      <div className="armory3-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="armory-title font-display" style={{ fontSize: 19 }}>
            ARMORY — QUẢN LÝ TƯỚNG &amp; BUILD ĐỒ
          </span>
          <span
            className="lobby-subtag font-display"
            style={{ color: activeChar.accentHex, borderColor: `${activeChar.accentHex}66` }}
          >
            {activeChar.name} • {activeChar.roleLabelVi}
          </span>
          {hasDraftChanges && (
            <span className="armory-draft-pill font-display">
              <Eye size={12} /> ĐANG XEM TRƯỚC (CHƯA ÁP DỤNG)
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="souls-pill font-display">✦ {souls} SOULS</span>
          <button
            className="util-btn armory-highlight"
            onClick={onOpenShop}
            title="Mở Cửa Hàng & Gacha Đúc Cổ Vật"
          >
            <ShoppingBag size={14} /> Cửa Hàng &amp; Gacha
          </button>
          <button className="util-btn active" onClick={onClose}>
            <X size={14} /> Đóng [Esc]
          </button>
        </div>
      </div>

      {/* 3-Column Body */}
      <div className="armory3-body">
        {/* ==================== COLUMN 1: HERO ROSTER ==================== */}
        <aside className="armory3-col armory3-left">
          <div className="armory3-section-head font-display">
            <span>DANH SÁCH TƯỚNG ({CHARACTER_LIST.length})</span>
          </div>
          <div className="vault-search-wrap" style={{ flex: 'none' }}>
            <Search size={14} className="vault-search-icon" />
            <input
              type="text"
              className="vault-search-input"
              style={{ padding: '7px 10px 7px 32px', fontSize: 12 }}
              placeholder="Tìm tên tướng, vũ khí..."
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
            />
          </div>
          <div className="armory3-role-chips">
            {HERO_ROLE_FILTERS.map((rf) => (
              <button
                key={rf.id}
                className={`role-filter-btn ${roleFilter === rf.id ? 'active' : ''}`}
                style={{
                  padding: '4px 8px',
                  fontSize: 10.5,
                  borderColor: roleFilter === rf.id ? rf.color : undefined,
                  color: roleFilter === rf.id ? '#fff' : undefined,
                }}
                onClick={() => setRoleFilter(rf.id)}
              >
                {rf.label}
              </button>
            ))}
          </div>

          <div className="armory3-hero-list">
            {filteredHeroes.map((char) => {
              const selected = char.id === characterId;
              return (
                <button
                  key={char.id}
                  className={`armory3-hero-row ${selected ? 'selected' : ''}`}
                  style={{
                    borderColor: selected ? char.accentHex : undefined,
                    boxShadow: selected ? `0 0 16px ${char.accentHex}33` : undefined,
                  }}
                  onClick={() => {
                    if (!char.playable) return;
                    onSelectHero(char.id);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-display" style={{ fontSize: 14, fontWeight: 700, color: char.accentHex }}>
                      {char.name}
                    </span>
                    <span
                      className="font-display"
                      style={{
                        fontSize: 9.5,
                        padding: '1px 6px',
                        borderRadius: 99,
                        border: `1px solid ${char.accentHex}55`,
                        color: char.accentHex,
                      }}
                    >
                      {char.roleLabelVi}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 3,
                    }}
                  >
                    <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{char.titleVi}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                      {Array.from({ length: MAX_DIFFICULTY_STARS }).map((_, idx) => (
                        <Star
                          key={idx}
                          size={9}
                          className={`diff-star ${idx < char.difficultyStars ? 'filled' : ''} ${
                            char.difficultyStars >= 6 ? 'extreme' : ''
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ==================== COLUMN 2: TRANSPARENT LIVE STAGE + LIVE STATS DIFF ==================== */}
        <main className="armory3-center">
          {/* Transparent live PixiJS hero window */}
          <div className="armory3-stage-window">
            <div className="armory3-stage-badge font-display">
              <span style={{ color: activeChar.accentHex, fontWeight: 700 }}>{activeChar.name}</span>
              <span style={{ color: '#94a3b8', fontSize: 11 }}>{activeChar.weaponName}</span>
            </div>

            <div className="preview-dock" style={{ marginTop: 'auto' }}>
              <span className="preview-label font-display">TEST CHIÊU:</span>
              <button className="preview-btn" onClick={() => onPreviewSkill('basic')}>
                {characterId === 'denrai' ? (
                  <Crosshair size={12} color={activeChar.accentHex} />
                ) : (
                  <Swords size={12} color={activeChar.accentHex} />
                )}{' '}
                Đánh
              </button>
              <button className="preview-btn" onClick={() => onPreviewSkill('skillE')}>
                <Zap size={12} color={activeChar.accentHex} /> Chiêu E
              </button>
              <button className="preview-btn" onClick={() => onPreviewSkill('skillQ')}>
                <Flame size={12} color="#fde047" /> Chiêu Q
              </button>
            </div>
          </div>

          {/* Live Stats + Preview Diff + Inspected Item Card + Apply Actions */}
          <div className="armory3-stats-panel">
            {/* Mythic Limit Warning Banner */}
            {mythicWarning && (
              <div className="armory3-warning font-display">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={14} color="#fb7185" />
                  <span>{mythicWarning.message}</span>
                </div>
                {mythicWarning.pendingItemId && mythicWarning.conflictingSlot && (
                  <button
                    className="util-btn"
                    style={{ padding: '3px 8px', fontSize: 10.5, borderColor: '#f43f5e', color: '#fda4af' }}
                    onClick={handleSwapConflictingMythic}
                  >
                    Đổi sang món này
                  </button>
                )}
              </div>
            )}

            {/* Inspected / Previewed Item Card */}
            {inspected && (
              <div
                className="armory3-inspect-card"
                style={{
                  borderColor:
                    RARITY_META[inspected.kind === 'gear' ? inspected.item.rarity : inspected.rune.rarity]
                      .color,
                }}
              >
                {inspected.kind === 'gear' ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <GearGlyph
                          icon={inspected.item.icon}
                          size={16}
                          color={RARITY_META[inspected.item.rarity].color}
                        />
                        <span
                          className="font-display"
                          style={{
                            fontWeight: 700,
                            fontSize: 13.5,
                            color: RARITY_META[inspected.item.rarity].color,
                          }}
                        >
                          {inspected.item.name}
                        </span>
                        <span className="armory3-tag font-display">
                          {RARITY_META[inspected.item.rarity].labelVi} • {GEAR_SLOT_LABELS[inspected.item.slot].shortVi}
                        </span>
                      </div>
                      <span
                        className={`armory3-group-badge font-display ${inspected.item.group}`}
                      >
                        {inspected.item.group === 'tradeoff' ? 'TRADE-OFF' : 'BẢO ĐẢM'}
                      </span>
                    </div>
                    <div className="armory3-inspect-lines">
                      {inspected.item.statLines.map((l, i) => (
                        <span key={i} className={l.negative ? 'neg' : 'pos'}>
                          {l.text}
                        </span>
                      ))}
                    </div>
                    {inspected.item.passiveDesc && (
                      <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
                        <strong style={{ color: '#fde047' }}>{inspected.item.passiveTitle}:</strong>{' '}
                        {inspected.item.passiveDesc}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <Gem size={15} color={RUNE_COLOR_META[inspected.rune.color].color} />
                        <span
                          className="font-display"
                          style={{
                            fontWeight: 700,
                            fontSize: 13.5,
                            color: RARITY_META[inspected.rune.rarity].color,
                          }}
                        >
                          {inspected.rune.name}
                        </span>
                        <span className="armory3-tag font-display">
                          {RARITY_META[inspected.rune.rarity].labelVi} • Ngọc {RUNE_COLOR_META[inspected.rune.color].shortVi}
                        </span>
                      </div>
                      <span className={`armory3-group-badge font-display ${inspected.rune.group}`}>
                        {inspected.rune.group === 'tradeoff' ? 'TRADE-OFF' : 'BẢO ĐẢM'}
                      </span>
                    </div>
                    <div className="armory3-inspect-lines">
                      {inspected.rune.statLines.map((l, i) => (
                        <span key={i} className={l.negative ? 'neg' : 'pos'}>
                          {l.text}
                        </span>
                      ))}
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>
                      {inspected.rune.shortDesc}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Live Stats Table with Before -> After Preview Diff */}
            <div className="armory3-stats-grid font-display">
              {statDiffs.map((row) => {
                const changed = row.direction !== 'same';
                return (
                  <div key={row.key} className={`armory3-stat-row ${changed ? 'changed' : ''}`}>
                    <span className="stat-lbl">{row.label}</span>
                    {changed ? (
                      <span className="stat-val-diff">
                        <span className="old">{row.beforeText}</span>
                        <span className="arrow">→</span>
                        <span className={row.isBeneficial ? 'good' : 'bad'}>{row.afterText}</span>
                        <span className={`delta ${row.isBeneficial ? 'good' : 'bad'}`}>
                          ({row.deltaText})
                        </span>
                      </span>
                    ) : (
                      <span className="stat-val">{row.beforeText}</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Passive Effects Summary */}
            {(previewStats.openingShieldPct > 0 ||
              previewStats.killHealPct > 0 ||
              previewStats.skillHpCostPct > 0 ||
              previewStats.onHitBurnDps > 0 ||
              previewStats.onHitSlowSec > 0 ||
              previewStats.lowHpDmgBonus > 0) && (
              <div className="armory3-passives-bar font-display">
                {previewStats.openingShieldPct > 0 && (
                  <span className="pos">Khiên đầu trận {Math.round(previewStats.openingShieldPct * 100)}% HP</span>
                )}
                {previewStats.killHealPct > 0 && (
                  <span className="pos">Hạ địch hồi {Math.round(previewStats.killHealPct * 100)}% HP</span>
                )}
                {previewStats.onHitBurnDps > 0 && (
                  <span className="pos">Đốt {previewStats.onHitBurnDps} ST/s</span>
                )}
                {previewStats.onHitSlowSec > 0 && (
                  <span className="pos">Làm chậm {previewStats.onHitSlowSec}s</span>
                )}
                {previewStats.lowHpDmgBonus > 0 && (
                  <span className="pos">&lt;50% HP +{Math.round(previewStats.lowHpDmgBonus * 100)}% ST</span>
                )}
                {previewStats.skillHpCostPct > 0 && (
                  <span className="neg">Chiêu E/Q tốn {Math.round(previewStats.skillHpCostPct * 100)}% HP</span>
                )}
              </div>
            )}

            {/* Action Buttons: APPLY / DISCARD / UNEQUIP ALL */}
            <div className="armory3-actions-row">
              <button
                className={`armory3-apply-btn font-display ${hasDraftChanges ? 'ready' : ''}`}
                disabled={!hasDraftChanges}
                onClick={handleApply}
              >
                <Check size={16} /> ÁP DỤNG BỘ ĐỒ
              </button>
              <button
                className="util-btn"
                disabled={!hasDraftChanges}
                style={{ opacity: hasDraftChanges ? 1 : 0.45 }}
                onClick={handleDiscardDraft}
              >
                <RotateCcw size={13} /> Hủy Thử
              </button>
              <button className="util-btn" onClick={handleUnequipAll}>
                <Trash2 size={13} /> Tháo Tất Cả
              </button>
            </div>
          </div>
        </main>

        {/* ==================== COLUMN 3: 4 GEAR SLOTS + 3-RUNE RING + INVENTORY ==================== */}
        <aside className="armory3-col armory3-right">
          {/* Top: 4 Gear Slots */}
          <div className="armory3-section-head font-display">
            <span>4 SLOT TRANG BỊ</span>
            <span style={{ color: mythicCount >= 1 ? '#fb7185' : '#94a3b8', fontSize: 10.5 }}>
              THẦN THOẠI: {mythicCount}/1
            </span>
          </div>
          <div className="armory3-slots-grid">
            {SLOTS_ORDER.map((slot) => {
              const draftId = draftLoadout.slots[slot];
              const equippedId = activeLoadout.slots[slot];
              const item = draftId ? GEAR_BY_ID[draftId] : null;
              const isModified = draftId !== equippedId;
              const isSelectedFilter = invFilter === slot;
              const rarity = item ? RARITY_META[item.rarity] : null;
              return (
                <div
                  key={slot}
                  className={`armory3-slot-card ${isModified ? 'modified' : ''} ${
                    isSelectedFilter ? 'filter-active' : ''
                  } ${item?.rarity === 'mythic' ? 'mythic-glow' : ''}`}
                  style={{
                    borderColor: rarity ? rarity.color : undefined,
                    boxShadow: rarity ? `0 0 14px ${rarity.glow}` : undefined,
                  }}
                  onClick={() => {
                    setInvFilter(invFilter === slot ? 'all' : slot);
                    if (item) setInspected({ kind: 'gear', item });
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-display" style={{ fontSize: 9.5, color: '#94a3b8' }}>
                      {GEAR_SLOT_LABELS[slot].shortVi.toUpperCase()}
                    </span>
                    {item && (
                      <button
                        className="armory3-mini-x"
                        title="Tháo khỏi bản xem trước"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearSlot(slot);
                        }}
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                  {item ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <GearGlyph icon={item.icon} size={16} color={rarity!.color} />
                      <div style={{ minWidth: 0 }}>
                        <div
                          className="font-display"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: rarity!.color,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.name}
                        </div>
                        <div style={{ fontSize: 9.5, color: item.group === 'tradeoff' ? '#fb923c' : '#94a3b8' }}>
                          {rarity!.labelVi} • {item.group === 'tradeoff' ? 'Trade-off' : 'Bảo đảm'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>+ Trống</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 3-Color Rune Ring */}
          <div className="armory3-section-head font-display" style={{ marginTop: 4 }}>
            <span>VÒNG NGỌC (3 Ô)</span>
            <button
              className="armory3-link-btn font-display"
              onClick={() => setInvFilter(invFilter === 'runes' ? 'all' : 'runes')}
            >
              {invFilter === 'runes' ? 'Hiện tất cả' : 'Lọc Vòng Ngọc'}
            </button>
          </div>
          <div className="armory3-runes-row">
            {RUNES_ORDER.map((color) => {
              const meta = RUNE_COLOR_META[color];
              const draftId = draftLoadout.runes[color];
              const equippedId = activeLoadout.runes[color];
              const rune = draftId ? RUNE_BY_ID[draftId] : null;
              const rarity = rune ? RARITY_META[rune.rarity] : null;
              const isModified = draftId !== equippedId;
              return (
                <div
                  key={color}
                  className={`armory3-rune-slot ${isModified ? 'modified' : ''}`}
                  style={{
                    borderColor: rarity ? rarity.color : `${meta.color}55`,
                    boxShadow: rarity ? `0 0 12px ${rarity.glow}` : undefined,
                  }}
                  onClick={() => {
                    setInvFilter('runes');
                    if (rune) setInspected({ kind: 'rune', rune });
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-display" style={{ fontSize: 9.5, color: meta.color, fontWeight: 700 }}>
                      {meta.shortVi.toUpperCase()}
                    </span>
                    {rune && (
                      <button
                        className="armory3-mini-x"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearRune(color);
                        }}
                      >
                        <X size={9} />
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                    <Gem size={13} color={rune ? rarity!.color : meta.color} />
                    <span
                      className="font-display"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: rune ? rarity!.color : '#64748b',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {rune ? rune.name : 'Trống'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Inventory Filters */}
          <div className="armory3-section-head font-display" style={{ marginTop: 6 }}>
            <span>HÒM ĐỒ (BẤM ĐỂ XEM TRƯỚC)</span>
            <Sparkles size={12} color="#fde047" />
          </div>
          <div className="armory3-inv-filters">
            {(
              [
                ['all', 'Tất cả'],
                ['weapon', 'Vũ Khí'],
                ['armor', 'Giáp'],
                ['mobility', 'Cơ Động'],
                ['core', 'Lõi'],
                ['runes', 'Vòng Ngọc'],
              ] as [InvTabFilter, string][]
            ).map(([val, lbl]) => (
              <button
                key={val}
                className={`armory3-chip ${invFilter === val ? 'active' : ''}`}
                onClick={() => setInvFilter(val)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="armory3-inv-filters" style={{ marginTop: 2 }}>
            <button
              className={`armory3-chip ${groupFilter === 'all' ? 'active' : ''}`}
              onClick={() => setGroupFilter('all')}
            >
              Mọi nhóm
            </button>
            <button
              className={`armory3-chip ${groupFilter === 'safe' ? 'active' : ''}`}
              onClick={() => setGroupFilter('safe')}
            >
              Bảo Đảm
            </button>
            <button
              className={`armory3-chip ${groupFilter === 'tradeoff' ? 'active' : ''}`}
              onClick={() => setGroupFilter('tradeoff')}
            >
              Trade-off
            </button>
            <select
              className="armory3-rarity-select font-display"
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as 'all' | ItemRarity)}
            >
              <option value="all">Mọi bậc hiếm</option>
              {RARITY_ORDER.map((r) => (
                <option key={r} value={r}>
                  {RARITY_META[r].labelVi}
                </option>
              ))}
            </select>
          </div>

          {/* Inventory Grid */}
          <div className="armory3-inv-list">
            {ownedGearList.map(({ item, count }) => {
              const rarity = RARITY_META[item.rarity];
              const isInDraft = draftLoadout.slots[item.slot] === item.id;
              const isCurrentlyEquipped = activeLoadout.slots[item.slot] === item.id;
              return (
                <button
                  key={item.id}
                  className={`armory3-inv-item ${isInDraft ? 'in-draft' : ''} ${
                    item.rarity === 'mythic' ? 'mythic-glow' : ''
                  }`}
                  style={{
                    borderColor: isInDraft ? '#fde047' : `${rarity.color}88`,
                    background: rarity.bg,
                  }}
                  onClick={() => handlePreviewGear(item)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                      <GearGlyph icon={item.icon} size={14} color={rarity.color} />
                      <span
                        className="font-display"
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: rarity.color,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.name}
                      </span>
                    </span>
                    <span className="font-display" style={{ fontSize: 10, color: '#cbd5e1' }}>
                      x{count}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      width: '100%',
                      marginTop: 3,
                      fontSize: 9.5,
                    }}
                  >
                    <span style={{ color: item.group === 'tradeoff' ? '#fb923c' : '#94a3b8' }}>
                      {GEAR_SLOT_LABELS[item.slot].shortVi} • {item.group === 'tradeoff' ? 'Trade-off' : 'Bảo đảm'}
                    </span>
                    {isInDraft ? (
                      <span className="font-display" style={{ color: '#fde047', fontWeight: 700 }}>
                        {isCurrentlyEquipped ? 'ĐANG MẶC' : 'XEM TRƯỚC'}
                      </span>
                    ) : isCurrentlyEquipped ? (
                      <span className="font-display" style={{ color: '#94a3b8' }}>
                        SẼ THÁO
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}

            {ownedRuneList.map(({ rune, count }) => {
              const rarity = RARITY_META[rune.rarity];
              const colorMeta = RUNE_COLOR_META[rune.color];
              const isInDraft = draftLoadout.runes[rune.color] === rune.id;
              const isCurrentlyEquipped = activeLoadout.runes[rune.color] === rune.id;
              return (
                <button
                  key={rune.id}
                  className={`armory3-inv-item ${isInDraft ? 'in-draft' : ''}`}
                  style={{
                    borderColor: isInDraft ? '#fde047' : `${rarity.color}88`,
                    background: rarity.bg,
                  }}
                  onClick={() => handlePreviewRune(rune)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                      <Gem size={13} color={colorMeta.color} />
                      <span
                        className="font-display"
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: rarity.color,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {rune.name}
                      </span>
                    </span>
                    <span className="font-display" style={{ fontSize: 10, color: '#cbd5e1' }}>
                      x{count}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      width: '100%',
                      marginTop: 3,
                      fontSize: 9.5,
                    }}
                  >
                    <span style={{ color: colorMeta.color }}>
                      Ngọc {colorMeta.shortVi} • {rarity.labelVi}
                    </span>
                    {isInDraft && (
                      <span className="font-display" style={{ color: '#fde047', fontWeight: 700 }}>
                        {isCurrentlyEquipped ? 'ĐANG MẶC' : 'XEM TRƯỚC'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}

            {ownedGearList.length === 0 && ownedRuneList.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 20, color: '#94a3b8', fontSize: 12 }}>
                Không có món đồ nào khớp bộ lọc. Hãy vào <strong>Cửa Hàng &amp; Gacha</strong> để săn thêm!
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
