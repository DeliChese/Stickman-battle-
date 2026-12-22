import { useEffect, useMemo, useRef, useState } from 'react';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import { useGsapOverlayEntrance } from '../hooks/useGsapOverlayEntrance';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Crosshair,
  Flame,
  Gem,
  Info,
  Layers,
  LayoutGrid,
  Lock,
  Package,
  Plus,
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
  computeHeroStatCapAudit,
  computeLoadoutStatDiffs,
  countMythicGearInLoadout,
  getEquippedCountsAcrossLoadouts,
  getEquippedHoldersForItem,
  getGearSalvageValue,
  getRuneSalvageValue,
  loadoutsEqual,
} from '../game/features/gearEngine';
import {
  QUICK_PRESETS,
  QuickPresetId,
  buildQuickPresetLoadout,
  buildSimpleStatSummary,
} from '../game/features/simpleStats';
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
import { CharacterId, HeroRole, HeroTier } from '../game/types';
import { HERO_TIER_META, HERO_TIER_ORDER, isHeroOwned } from '../game/features/heroTierSystem';
import {
  MAX_HERO_LEVEL,
  SHARDS_PER_HERO,
  computeHeroPowerRating,
  getHeroLevel,
  getHeroProgressionProfile,
  getHeroUpgradeCost,
} from '../game/features/heroProgression';
import { GearGlyph } from './GearIcon';
import { CircuitGridPanel } from './CircuitGridPanel';
import { RainbowGearCollection } from './RainbowGearCollection';
import { TierBadge } from './TierBadge';
import emeraldIcon from '../assets/images/emerald.webp';
import {
  CIRCUIT_MAX_POINTS,
  CircuitNodeId,
  HeroCircuitState,
  SPECIALIZATION_MATERIAL_ASSETS,
  createEmptyHeroCircuitState,
  getCircuitSpentPoints,
  getHeroOwnedCircuitNodes,
} from '../game/features/heroCircuitGrid';
import type { SellItemSelection } from '../game/features/progressionEconomyService';

interface ArmoryOverlayProps {
  characterId: CharacterId;
  souls: number;
  emeralds: number;
  activeLoadout: HeroLoadout;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  circuitCores: number;
  crimsonRubies: number;
  circuitForges: number;
  specializationMaterialsUnlocked?: boolean;
  circuitLibrary: CircuitNodeId[];
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>;
  inventory: InventoryState;
  fullInventory?: InventoryState;
  heroLoadouts?: Partial<Record<CharacterId, HeroLoadout>>;
  ownedGear: InventoryState['gear'];

  onSelectHero: (id: CharacterId) => void;
  onApplyLoadout: (id: CharacterId, loadout: HeroLoadout) => void;
  onUpgradeHeroLevel: (id: CharacterId) => boolean;
  onFuseHeroShards: (id: CharacterId) => boolean;
  onUnlockCircuitNode: (id: CharacterId, nodeId: CircuitNodeId) => { ok: boolean; reason?: string };
  onEditCircuit: (id: CharacterId, action: CircuitNodeId | number | 'clear') => { ok: boolean; reason?: string };
  onForgeCircuitCore: () => { ok: boolean; cost: number; reason?: string };
  onSellSelectedItems?: (selections: readonly SellItemSelection[]) => { soulsGained: number; itemsSold: number; skippedLocked: number };
  onPreviewSkill: (kind: 'basic' | 'skillE' | 'skillQ') => void;
  onOpenShop: () => void;
  onClose: () => void;
}

const SLOTS_ORDER: GearSlotType[] = ['weapon', 'armor', 'mobility', 'core'];
const RUNES_ORDER: RuneSlotColor[] = ['crimson', 'azure', 'amber'];

type InvTabFilter = 'all' | GearSlotType | 'runes';
type GroupFilter = 'all' | GearGroup;

/** Coordinates on the 600×460 SVG radial overlay surrounding the live PixiJS hero at (300, 212) */
const HERO_RING_CENTER = { x: 300, y: 212, radius: 92 };

const GEAR_NODE_COORDS: Record<GearSlotType, { x: number; y: number; side: 'left' | 'right' }> = {
  weapon: { x: 112, y: 112, side: 'left' },
  armor: { x: 488, y: 112, side: 'right' },
  mobility: { x: 112, y: 286, side: 'left' },
  core: { x: 488, y: 286, side: 'right' },
};

const RUNE_NODE_COORDS: Record<RuneSlotColor, { x: number; y: number }> = {
  crimson: { x: 176, y: 404 },
  azure: { x: 300, y: 416 },
  amber: { x: 424, y: 404 },
};

export function ArmoryOverlay({
  characterId,
  souls,
  emeralds,
  activeLoadout,
  heroLevels,
  heroCopies,
  heroShards,
  circuitCores,
  crimsonRubies,
  circuitForges,
  specializationMaterialsUnlocked = false,
  circuitLibrary: _circuitLibrary,
  heroCircuits,
  inventory,
  fullInventory,
  heroLoadouts,
  ownedGear,
  onSelectHero,
  onApplyLoadout,
  onUpgradeHeroLevel,
  onFuseHeroShards,
  onUnlockCircuitNode,
  onEditCircuit,
  onForgeCircuitCore,
  onSellSelectedItems,
  onPreviewSkill,
  onOpenShop,
  onClose,
}: ArmoryOverlayProps) {
  // Top-left square [⊞] Hero Filter & Direct Picker popover
  const [heroPickerOpen, setHeroPickerOpen] = useState(true);
  const [circuitOpen, setCircuitOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | HeroRole>('all');
  const [tierFilter, setTierFilter] = useState<'all' | HeroTier>('all');
  const [heroSearch, setHeroSearch] = useState('');

  // Left-pane mode: false = Live Hero + Radial [+] Diagram | true = Compact Grid Inventory
  // Right-pane ALWAYS stays visible with Combat Info & Live Before→After Stat Diffs!
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [focusedRuneColor, setFocusedRuneColor] = useState<RuneSlotColor | null>(null);
  const [expandedDetailKey, setExpandedDetailKey] = useState<string | null>(null);

  // Draft Loadout state — changes preview live in Right Stat Diffs until user clicks [ÁP DỤNG BỘ ĐỒ]
  const [draftLoadout, setDraftLoadout] = useState<HeroLoadout>(() => cloneLoadout(activeLoadout));
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);
  const [lastAppliedPreset, setLastAppliedPreset] = useState<QuickPresetId | null>(null);
  const [mythicWarning, setMythicWarning] = useState<{
    message: string;
    pendingItemId?: string;
    conflictingSlot?: GearSlotType;
  } | null>(null);

  // Inventory filters + Direct Sell Mode (replaces Shop Salvage)
  const [invFilter, setInvFilter] = useState<InvTabFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | ItemRarity>('all');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [sellMode, setSellMode] = useState(false);
  const [sellSelections, setSellSelections] = useState<Record<string, number>>({});
  const [sellConfirmRare, setSellConfirmRare] = useState(false);
  const [sellNotice, setSellNotice] = useState<string | null>(null);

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

  const [previewLevel, setPreviewLevel] = useState<number | null>(null);
  const currentHeroLevel = getHeroLevel(characterId, heroLevels);

  useEffect(() => {
    setDraftLoadout(cloneLoadout(activeLoadout));
    setMythicWarning(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLoadoutKey]);

  useEffect(() => {
    setPreviewLevel(null);
  }, [characterId, currentHeroLevel]);

  const effectivePreviewLevel =
    previewLevel !== null && previewLevel > currentHeroLevel ? previewLevel : currentHeroLevel;
  const isLevelPreviewing = effectivePreviewLevel > currentHeroLevel;

  const totalPlayableCount = useMemo(
    () => CHARACTER_LIST.filter((c) => c.playable).length,
    []
  );
  const playableHeroes = useMemo(
    () => CHARACTER_LIST.filter((c) => c.playable && isHeroOwned(c.id, heroLevels, heroCopies, c.tier)),
    [heroLevels, heroCopies]
  );
  const currentHeroIdx = useMemo(
    () => Math.max(0, playableHeroes.findIndex((c) => c.id === characterId)),
    [playableHeroes, characterId]
  );

  const cycleHero = (delta: -1 | 1) => {
    if (playableHeroes.length <= 1) return;
    const next = playableHeroes[(currentHeroIdx + delta + playableHeroes.length) % playableHeroes.length];
    if (next) onSelectHero(next.id);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        cycleHero(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        cycleHero(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentHeroIdx, playableHeroes]);

  const activeChar = CHARACTER_DEFINITIONS[characterId];
  const progressionProfile = useMemo(
    () => getHeroProgressionProfile(characterId),
    [characterId]
  );
  const curPower = useMemo(
    () => computeHeroPowerRating(characterId, currentHeroLevel),
    [characterId, currentHeroLevel]
  );
  const previewPower = useMemo(
    () => computeHeroPowerRating(characterId, effectivePreviewLevel),
    [characterId, effectivePreviewLevel]
  );
  const upgradeCost = useMemo(
    () => getHeroUpgradeCost(characterId, currentHeroLevel),
    [characterId, currentHeroLevel]
  );
  const spareCopies = Math.max(0, Math.floor(heroCopies[characterId] ?? 0));
  const currentShards = Math.max(0, Math.floor(heroShards[characterId] ?? 0));
  const canUpgradeLevel =
    upgradeCost !== null &&
    spareCopies >= upgradeCost.copiesRequired &&
    emeralds >= upgradeCost.emeraldsRequired;

  const hasDraftChanges = useMemo(
    () => !loadoutsEqual(activeLoadout, draftLoadout),
    [activeLoadout, draftLoadout]
  );
  const activeCircuitState = heroCircuits[characterId] ?? createEmptyHeroCircuitState();
  const activeCircuitPoints = useMemo(() => getCircuitSpentPoints(activeCircuitState), [activeCircuitState]);
  const statDiffs = useMemo(
    () =>
      computeLoadoutStatDiffs(
        characterId,
        activeLoadout,
        draftLoadout,
        currentHeroLevel,
        effectivePreviewLevel,
        activeCircuitState
      ),
    [characterId, activeLoadout, draftLoadout, currentHeroLevel, effectivePreviewLevel, activeCircuitState]
  );
  const simpleSummary = useMemo(
    () =>
      buildSimpleStatSummary(
        characterId,
        activeLoadout,
        draftLoadout,
        currentHeroLevel,
        effectivePreviewLevel,
        activeCircuitState
      ),
    [characterId, activeLoadout, draftLoadout, currentHeroLevel, effectivePreviewLevel, activeCircuitState]
  );
  const statCapAudit = useMemo(
    () => computeHeroStatCapAudit(characterId, draftLoadout, effectivePreviewLevel, activeCircuitState),
    [characterId, draftLoadout, effectivePreviewLevel, activeCircuitState]
  );
  const visibleCapAudit = useMemo(() => {
    const alwaysShow = new Set(['cdrPct', 'critRate', 'attackSpeedMult']);
    return statCapAudit.filter(
      (entry) => alwaysShow.has(entry.key) || entry.raw > 0.005 || entry.status !== 'normal'
    );
  }, [statCapAudit]);
  const overcappedCount = useMemo(
    () => statCapAudit.filter((entry) => entry.status === 'overcapped').length,
    [statCapAudit]
  );
  const mythicCount = useMemo(() => countMythicGearInLoadout(draftLoadout), [draftLoadout]);

  const handleQuickPreset = (presetId: QuickPresetId) => {
    const built = buildQuickPresetLoadout(presetId, characterId, inventory);
    setDraftLoadout(built);
    setMythicWarning(null);
    setLastAppliedPreset(presetId);
    onApplyLoadout(characterId, built);
  };

  const equippedPassives = useMemo(() => {
    const list: { itemName: string; title: string; desc: string; color: string }[] = [];
    for (const slot of SLOTS_ORDER) {
      const id = draftLoadout.slots[slot];
      if (!id) continue;
      const item = GEAR_BY_ID[id];
      if (item?.passiveTitle && item.passiveDesc) {
        list.push({
          itemName: item.name,
          title: item.passiveTitle,
          desc: item.passiveDesc,
          color: RARITY_META[item.rarity].color,
        });
      }
    }
    return list;
  }, [draftLoadout]);

  const filteredHeroes = useMemo(() => {
    const q = heroSearch.trim().toLowerCase();
    return CHARACTER_LIST.filter(c => c.playable)
      .filter((c) => {
        if (roleFilter !== 'all' && c.role !== roleFilter && !c.secondaryRoles?.includes(roleFilter)) return false;
        if (tierFilter !== 'all' && c.tier !== tierFilter) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.titleVi.toLowerCase().includes(q) ||
          c.roleLabelVi.toLowerCase().includes(q) ||
          c.weaponName.toLowerCase().includes(q) ||
          c.tier.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(playableHeroes.includes(b)) - Number(playableHeroes.includes(a))
        || HERO_TIER_META[b.tier].rankOrder - HERO_TIER_META[a.tier].rankOrder);
  }, [playableHeroes, roleFilter, tierFilter, heroSearch]);

  const portraitIds = useMemo(() => filteredHeroes.map(hero => hero.id), [filteredHeroes]);
  const portraits = useHeroPortraits(portraitIds);

  const effectiveFullInv = fullInventory ?? inventory;
  const effectiveLoadouts = useMemo(() => heroLoadouts ?? {}, [heroLoadouts]);

  const ownedGearList = useMemo(() => {
    const list: { item: GearItemDefinition; count: number; availableCount: number; holders: CharacterId[] }[] = [];
    for (const [id, totalCount] of Object.entries(effectiveFullInv.gear)) {
      if (totalCount <= 0) continue;
      const item = GEAR_BY_ID[id];
      if (!item) continue;
      if (invFilter === 'runes') continue;
      if (invFilter !== 'all' && item.slot !== invFilter) continue;
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) continue;
      if (groupFilter !== 'all' && item.group !== groupFilter) continue;
      const availableCount = inventory.gear[id] ?? 0;
      const holders = getEquippedHoldersForItem(effectiveLoadouts, id, 'gear', characterId);
      list.push({ item, count: totalCount, availableCount, holders });
    }
    return list.sort((a, b) => RARITY_META[b.item.rarity].rank - RARITY_META[a.item.rarity].rank);
  }, [effectiveFullInv.gear, inventory.gear, effectiveLoadouts, characterId, invFilter, rarityFilter, groupFilter]);

  const ownedRuneList = useMemo(() => {
    const list: { rune: RuneDefinition; count: number; availableCount: number; holders: CharacterId[] }[] = [];
    if (invFilter !== 'all' && invFilter !== 'runes') return list;
    for (const [id, totalCount] of Object.entries(effectiveFullInv.runes)) {
      if (totalCount <= 0) continue;
      const rune = RUNE_BY_ID[id];
      if (!rune) continue;
      if (invFilter === 'runes' && focusedRuneColor && rune.color !== focusedRuneColor) continue;
      if (rarityFilter !== 'all' && rune.rarity !== rarityFilter) continue;
      if (groupFilter !== 'all' && rune.group !== groupFilter) continue;
      const availableCount = inventory.runes[id] ?? 0;
      const holders = getEquippedHoldersForItem(effectiveLoadouts, id, 'rune', characterId);
      list.push({ rune, count: totalCount, availableCount, holders });
    }
    return list.sort((a, b) => RARITY_META[b.rune.rarity].rank - RARITY_META[a.rune.rarity].rank);
  }, [effectiveFullInv.runes, inventory.runes, effectiveLoadouts, characterId, invFilter, focusedRuneColor, rarityFilter, groupFilter]);

  const globalEquippedCounts = useMemo(
    () => getEquippedCountsAcrossLoadouts(effectiveLoadouts),
    [effectiveLoadouts]
  );

  const getLockedCopyCount = (kind: 'gear' | 'rune', id: string): number => {
    const savedEquipped =
      kind === 'gear'
        ? globalEquippedCounts.gear.get(id) ?? 0
        : globalEquippedCounts.runes.get(id) ?? 0;
    const savedOnCurrent =
      kind === 'gear'
        ? SLOTS_ORDER.some((s) => activeLoadout.slots[s] === id)
        : RUNES_ORDER.some((c) => activeLoadout.runes[c] === id);
    const draftedOnCurrent =
      kind === 'gear'
        ? SLOTS_ORDER.some((s) => draftLoadout.slots[s] === id)
        : RUNES_ORDER.some((c) => draftLoadout.runes[c] === id);
    return savedEquipped + (draftedOnCurrent && !savedOnCurrent ? 1 : 0);
  };

  const toggleSellSelection = (kind: 'gear' | 'rune', id: string, maxSellable: number) => {
    if (maxSellable <= 0) return;
    const key = `${kind}:${id}`;
    setSellConfirmRare(false);
    setSellNotice(null);
    setSellSelections((prev) => {
      if (prev[key]) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: 1 };
    });
  };

  const adjustSellQty = (kind: 'gear' | 'rune', id: string, delta: number, maxSellable: number) => {
    const key = `${kind}:${id}`;
    setSellConfirmRare(false);
    setSellSelections((prev) => {
      const nextVal = (prev[key] ?? 0) + delta;
      if (nextVal <= 0) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: Math.min(maxSellable, nextVal) };
    });
  };

  const sellSummary = useMemo(() => {
    let totalItems = 0;
    let totalSouls = 0;
    let hasHighRarity = false;
    const selections: SellItemSelection[] = [];
    for (const [key, qty] of Object.entries(sellSelections)) {
      if (qty <= 0) continue;
      const [kind, id] = key.split(':') as ['gear' | 'rune', string];
      const unitRefund = kind === 'gear' ? getGearSalvageValue(id) : getRuneSalvageValue(id);
      if (!unitRefund) continue;
      const rarity = kind === 'gear' ? GEAR_BY_ID[id]?.rarity : RUNE_BY_ID[id]?.rarity;
      if (rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic') {
        hasHighRarity = true;
      }
      totalItems += qty;
      totalSouls += qty * unitRefund;
      selections.push({ kind, id, qty });
    }
    return { totalItems, totalSouls, hasHighRarity, selections };
  }, [sellSelections]);

  const handleConfirmSell = () => {
    if (!onSellSelectedItems || sellSummary.selections.length === 0) return;
    if (sellSummary.hasHighRarity && !sellConfirmRare) {
      setSellConfirmRare(true);
      return;
    }
    const res = onSellSelectedItems(sellSummary.selections);
    setSellSelections({});
    setSellConfirmRare(false);
    if (res.itemsSold > 0) {
      setSellNotice(`Đã bán ${res.itemsSold} vật phẩm · +${res.soulsGained.toLocaleString('en-US')} Linh Hồn`);
    } else {
      setSellNotice('Không có vật phẩm nào hợp lệ để bán (đồ đang áp dụng đã được khóa).');
    }
  };

  const openInventoryForSlot = (slot: GearSlotType) => {
    setHeroPickerOpen(false);
    setFocusedRuneColor(null);
    setInvFilter(slot);
    setExpandedDetailKey(null);
    setInventoryOpen(true);
  };

  const openInventoryForRune = (color: RuneSlotColor) => {
    setHeroPickerOpen(false);
    setInvFilter('runes');
    setFocusedRuneColor(color);
    setExpandedDetailKey(null);
    setInventoryOpen(true);
  };

  const handleToggleInventory = () => {
    setHeroPickerOpen(false);
    if (!inventoryOpen) {
      setFocusedRuneColor(null);
      setInvFilter('all');
      setExpandedDetailKey(null);
      setInventoryOpen(true);
    } else {
      setInventoryOpen(false);
    }
  };

  const handlePreviewGear = (item: GearItemDefinition) => {
    setMythicWarning(null);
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
        message: check.reason ?? 'Chỉ được mang tối đa 1 món Thần Thoại hoặc Cầu Vồng.',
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

  const shellRef = useRef<HTMLDivElement>(null);
  useGsapOverlayEntrance(shellRef, true);

  return (
    <div
      ref={shellRef}
      className="arm-showcase-shell"
      role="dialog"
      aria-label="Kho Tướng & Sơ Đồ Trang Bị"
      style={{ ['--hero-accent' as string]: activeChar.accentHex }}
    >
      {circuitOpen ? (
        <div style={{ gridColumn: "1 / -1", pointerEvents: "auto", minHeight: 0 }}>
          <CircuitGridPanel
            characterId={characterId}
            heroName={activeChar.name}
            accentHex={activeChar.accentHex}
            souls={souls}
            circuitCores={circuitCores}
            crimsonRubies={crimsonRubies}
            circuitForges={circuitForges}
            materialsUnlocked={specializationMaterialsUnlocked}
            heroLevel={currentHeroLevel}
            activeLoadout={activeLoadout}
            circuitState={activeCircuitState}
            onUnlockNode={onUnlockCircuitNode}
            library={getHeroOwnedCircuitNodes(activeCircuitState)}
            onEditCircuit={onEditCircuit}
            onForgeCore={onForgeCircuitCore}
            onClose={() => setCircuitOpen(false)}
          />
        </div>
      ) : (
      <>
      {/* ==================== LEFT 52%: LIVE HERO + RADIAL [+] DIAGRAM  <->  COMPACT GRID INVENTORY ==================== */}
      {!inventoryOpen ? (
        <section className="arm-hero-stage" aria-label="Nhân vật sống và sơ đồ lắp đồ xung quanh">
          {/* Soft CSS Spotlight Glow complementing PixiJS Volumetric Spotlight */}
          <div
            className="arm-spotlight-beam"
            style={{
              background: `radial-gradient(ellipse 68% 72% at 50% 44%, ${activeChar.accentHex}2e 0%, ${activeChar.accentHex}0b 48%, transparent 78%)`,
            }}
          />
          <div
            className="arm-spotlight-floor"
            style={{
              background: `radial-gradient(ellipse 52% 24% at 50% 50%, ${activeChar.accentHex}66 0%, transparent 72%)`,
            }}
          />

          <div className="arm-stage-top">
            <div className="arm-stage-top-left">
              <span className="stage-label">KHO TƯỚNG</span>
            </div>

            <div className="arm-stage-top-right font-display" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="arm-circuit-launch-btn"
                onClick={() => setCircuitOpen(true)}
                style={{
                  borderColor: `${activeChar.accentHex}99`,
                  background: `linear-gradient(110deg, ${activeChar.accentHex}26, rgba(15, 23, 42, 0.88))`,
                }}
                title="Mở Bảng Chuyên Môn Hóa 4 nhánh xuyên tâm (12 điểm Nền Tảng + 5 điểm PvE)"
              >
                <Cpu size={13} color={activeChar.accentHex} />
                <span>CHUYÊN MÔN {activeCircuitPoints}/{CIRCUIT_MAX_POINTS}</span>
                <span className="arm-mat-pair">
                  <img src={SPECIALIZATION_MATERIAL_ASSETS.cores} alt="Thạch Anh" />
                  {circuitCores}
                </span>
                <span className="arm-mat-pair">
                  <img src={SPECIALIZATION_MATERIAL_ASSETS.rubies} alt="Hồng Ngọc" />
                  {crimsonRubies}
                </span>
              </button>
              <span className="arm-mythic-readout">
                Thần Thoại / Cầu Vồng{' '}
                <strong style={{ color: mythicCount > 0 ? '#f43f5e' : '#e2e8f0' }}>{mythicCount}/1</strong>
              </span>
            </div>
          </div>

          {/* Center Interactive Radial Diagram Directly Around Live PixiJS Hero */}
          <div className="arm-radial-hero-zone">
            {/* Outer Flanking Hero Cycle Arrows (only when player owns > 1 hero) */}
            {playableHeroes.length > 1 && (
              <>
                <button
                  type="button"
                  className="arm-cycle-arrow left"
                  aria-label="Nhân vật trước"
                  onClick={() => cycleHero(-1)}
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  className="arm-cycle-arrow right"
                  aria-label="Nhân vật tiếp theo"
                  onClick={() => cycleHero(1)}
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            {/* Radial Connector Line Canvas surrounding the Live Hero */}
            <div className="arm-radial-canvas">
              <svg
                className="arm-radial-svg"
                viewBox="0 0 600 460"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              >
                {/* Open Halo Rings framing the Live Stickman Hero */}
                <circle
                  cx={HERO_RING_CENTER.x}
                  cy={HERO_RING_CENTER.y}
                  r={HERO_RING_CENTER.radius}
                  fill="none"
                  stroke={activeChar.accentHex}
                  strokeOpacity="0.34"
                  strokeWidth="1.4"
                  strokeDasharray="6 7"
                />
                <circle
                  cx={HERO_RING_CENTER.x}
                  cy={HERO_RING_CENTER.y}
                  r={HERO_RING_CENTER.radius + 38}
                  fill="none"
                  stroke="#94a3b8"
                  strokeOpacity="0.14"
                  strokeWidth="1"
                />

                {/* Angled Connector Lines from Hero Halo Ring to 4 Gear Slots */}
                {SLOTS_ORDER.map((slot) => {
                  const pt = GEAR_NODE_COORDS[slot];
                  const eqId = draftLoadout.slots[slot];
                  const eqItem = eqId ? GEAR_BY_ID[eqId] : null;
                  const lineColor = eqItem ? RARITY_META[eqItem.rarity].color : activeChar.accentHex;
                  const angle = Math.atan2(pt.y - HERO_RING_CENTER.y, pt.x - HERO_RING_CENTER.x);
                  const sx = HERO_RING_CENTER.x + Math.cos(angle) * HERO_RING_CENTER.radius;
                  const sy = HERO_RING_CENTER.y + Math.sin(angle) * HERO_RING_CENTER.radius;
                  const elbowX = pt.side === 'left' ? HERO_RING_CENTER.x - 122 : HERO_RING_CENTER.x + 122;
                  const pathD = `M ${sx} ${sy} L ${elbowX} ${pt.y} L ${pt.x} ${pt.y}`;
                  return (
                    <g key={slot}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={lineColor}
                        strokeWidth={eqItem ? 2.1 : 1.4}
                        strokeOpacity={eqItem ? 0.82 : 0.42}
                        strokeDasharray={eqItem ? undefined : '5 5'}
                      />
                      <circle cx={sx} cy={sy} r={3.5} fill={lineColor} fillOpacity={0.85} />
                      <circle cx={elbowX} cy={pt.y} r={3} fill={lineColor} fillOpacity={eqItem ? 0.9 : 0.45} />
                    </g>
                  );
                })}

                {/* Lower Arc Connector Lines from Beneath Hero Halo to 3 Rune Slots */}
                {RUNES_ORDER.map((color) => {
                  const pt = RUNE_NODE_COORDS[color];
                  const eqId = draftLoadout.runes[color];
                  const runeMeta = RUNE_COLOR_META[color];
                  const startX =
                    color === 'crimson'
                      ? HERO_RING_CENTER.x - 42
                      : color === 'amber'
                      ? HERO_RING_CENTER.x + 42
                      : HERO_RING_CENTER.x;
                  const startY = HERO_RING_CENTER.y + HERO_RING_CENTER.radius - 4;
                  const elbowY = 344;
                  const pathD = `M ${startX} ${startY} L ${startX} ${elbowY} L ${pt.x} ${pt.y - 22}`;
                  return (
                    <g key={color}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={runeMeta.color}
                        strokeWidth={eqId ? 2 : 1.3}
                        strokeOpacity={eqId ? 0.85 : 0.38}
                        strokeDasharray={eqId ? undefined : '4 5'}
                      />
                      <circle cx={startX} cy={startY} r={3} fill={runeMeta.color} fillOpacity={0.8} />
                    </g>
                  );
                })}
              </svg>

              {/* 4 Radial Gear [+] Nodes Surrounding Hero */}
              {SLOTS_ORDER.map((slot) => {
                const pt = GEAR_NODE_COORDS[slot];
                const slotMeta = GEAR_SLOT_LABELS[slot];
                const eqId = draftLoadout.slots[slot];
                const eqItem = eqId ? GEAR_BY_ID[eqId] : null;
                const rarity = eqItem ? RARITY_META[eqItem.rarity] : null;
                const isDraftChanged = activeLoadout.slots[slot] !== draftLoadout.slots[slot];

                return (
                  <div
                    key={slot}
                    className={`arm-node-anchor gear ${pt.side}`}
                    style={{
                      left: `${(pt.x / 600) * 100}%`,
                      top: `${(pt.y / 460) * 100}%`,
                    }}
                  >
                    <button
                      type="button"
                      className={`arm-gear-node ${eqItem ? 'equipped' : 'empty'} ${
                        isDraftChanged ? 'changed' : ''
                      } ${eqItem?.rarity === 'rainbow' ? 'rainbow-gear' : ''}`}
                      style={{
                        borderColor: rarity ? rarity.color : undefined,
                        background: rarity ? rarity.bg : undefined,
                        boxShadow: rarity ? `0 0 18px ${rarity.glow}` : undefined,
                      }}
                      title={
                        eqItem
                          ? `${eqItem.name} (${rarity?.labelVi}) — Bấm để mở kho ${slotMeta.shortVi}`
                          : `Bấm [+] để chọn ${slotMeta.labelVi}`
                      }
                      onClick={() => openInventoryForSlot(slot)}
                    >
                      {eqItem && rarity ? (
                        <>
                          <GearGlyph icon={eqItem.icon} size={22} color={rarity.color} />
                          <span className="arm-node-item-name font-display" style={{ color: rarity.color }}>
                            {eqItem.name}
                          </span>
                        </>
                      ) : (
                        <>
                          <Plus size={22} className="arm-node-plus" />
                          <span className="arm-node-slot-label font-display">{slotMeta.shortVi}</span>
                        </>
                      )}
                    </button>

                    {eqItem && (
                      <button
                        type="button"
                        className="arm-node-clear"
                        aria-label={`Tháo ${slotMeta.shortVi}`}
                        title={`Tháo ${eqItem.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearSlot(slot);
                        }}
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>
                );
              })}

              {/* 3 Lower-Arc Rune [+] Nodes Beneath Hero */}
              {RUNES_ORDER.map((color) => {
                const pt = RUNE_NODE_COORDS[color];
                const meta = RUNE_COLOR_META[color];
                const eqId = draftLoadout.runes[color];
                const eqRune = eqId ? RUNE_BY_ID[eqId] : null;
                const rarity = eqRune ? RARITY_META[eqRune.rarity] : null;

                return (
                  <div
                    key={color}
                    className="arm-node-anchor rune"
                    style={{
                      left: `${(pt.x / 600) * 100}%`,
                      top: `${(pt.y / 460) * 100}%`,
                    }}
                  >
                    <button
                      type="button"
                      className={`arm-rune-node ${eqRune ? 'equipped' : 'empty'}`}
                      style={{
                        borderColor: eqRune ? meta.color : `${meta.color}66`,
                        background: rarity ? rarity.bg : undefined,
                      }}
                      title={
                        eqRune
                          ? `${eqRune.name} — Bấm để mở kho ${meta.labelVi}`
                          : `Bấm [+] để khảm ${meta.labelVi}`
                      }
                      onClick={() => openInventoryForRune(color)}
                    >
                      {eqRune ? (
                        <>
                          <Gem size={15} color={meta.color} />
                          <span className="arm-rune-name font-display" style={{ color: rarity?.color ?? meta.color }}>
                            {eqRune.name}
                          </span>
                        </>
                      ) : (
                        <>
                          <Plus size={15} color={meta.color} />
                          <span className="arm-rune-label font-display">Ngọc {meta.shortVi}</span>
                        </>
                      )}
                    </button>

                    {eqRune && (
                      <button
                        type="button"
                        className="arm-node-clear small"
                        aria-label={`Tháo Ngọc ${meta.shortVi}`}
                        title={`Tháo ${eqRune.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearRune(color);
                        }}
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Bar of Left Stage: Skill Preview + Apply/Reset Actions */}
          <div className="arm-stage-bottom">
            <div className="arm-stage-bottom-row">
              <div className="arm-preview-strip">
                <button
                  type="button"
                  className="arm-preview-btn font-display"
                  onClick={() => onPreviewSkill('basic')}
                >
                  {characterId === 'denrai' ? (
                    <Crosshair size={13} color={activeChar.accentHex} />
                  ) : characterId === 'aether' ? (
                    <Sparkles size={13} color={activeChar.accentHex} />
                  ) : (
                    <Swords size={13} color={activeChar.accentHex} />
                  )}
                  Đánh
                </button>
                <button
                  type="button"
                  className="arm-preview-btn font-display"
                  onClick={() => onPreviewSkill('skillE')}
                >
                  <Zap size={13} color={activeChar.accentHex} /> Chiêu E
                </button>
                <button
                  type="button"
                  className="arm-preview-btn font-display"
                  onClick={() => onPreviewSkill('skillQ')}
                >
                  <Flame size={13} color="#fde047" /> Chiêu Q
                </button>
              </div>

              <div className="arm-stage-loadout-actions">
                <button
                  type="button"
                  className={`arm-apply-btn compact font-display ${hasDraftChanges ? 'ready' : ''}`}
                  disabled={!hasDraftChanges}
                  style={
                    hasDraftChanges
                      ? {
                          background: `linear-gradient(135deg, ${activeChar.accentHex}, #ea580c)`,
                        }
                      : undefined
                  }
                  onClick={handleApply}
                >
                  <Check size={15} /> {hasDraftChanges ? 'ÁP DỤNG' : 'ĐÃ LƯU'}
                </button>
                {hasDraftChanges && (
                  <button
                    type="button"
                    className="arm-sec-btn compact font-display"
                    title="Hủy thay đổi đang thử"
                    onClick={handleDiscardDraft}
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
                <button
                  type="button"
                  className="arm-sec-btn compact font-display"
                  title="Tháo toàn bộ đồ & ngọc"
                  onClick={handleUnequipAll}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>

        </section>
      ) : (
        /* ==================== LEFT 52% SWAPPED: COMPACT GRID INVENTORY (RIGHT STATS STAY LIVE!) ==================== */
        <section className="arm-left-inv" aria-label="Kho Trang Bị & Ngọc Dạng Lưới Gọn">
          {/* Top Navigation Bar + Direct Sell Mode (Trash) Toggle */}
          <div className="arm-inv-topbar">
            <button
              type="button"
              className="arm-back-diagram-btn font-display"
              onClick={() => {
                setSellMode(false);
                setSellSelections({});
                setSellConfirmRare(false);
                setInventoryOpen(false);
              }}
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
            {onSellSelectedItems && (
              <button
                type="button"
                className={`arm-sell-toggle-btn font-display ${sellMode ? 'active' : ''}`}
                aria-pressed={sellMode}
                title="Bật chế độ chọn vật phẩm muốn bán lấy Linh Hồn (khóa toàn bộ đồ đang áp dụng)"
                onClick={() => {
                  setSellMode((v) => !v);
                  setSellSelections({});
                  setSellConfirmRare(false);
                  setSellNotice(null);
                  setExpandedDetailKey(null);
                }}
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
                  Chọn Trang bị / Ngọc muốn bán (hoàn <strong>30% Linh Hồn</strong>). Mọi đồ đã và đang áp dụng trên 27 tướng được <strong>khóa an toàn</strong>.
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
                    setInvFilter(slot);
                    setFocusedRuneColor(null);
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
                    setInvFilter('runes');
                    setFocusedRuneColor(color);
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
                  setInvFilter('all');
                  setFocusedRuneColor(null);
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
                    setInvFilter(slot);
                    setFocusedRuneColor(null);
                  }}
                >
                  {GEAR_SLOT_LABELS[slot].shortVi}
                </button>
              ))}
              <button
                type="button"
                className={`arm-tab ${invFilter === 'runes' ? 'active' : ''}`}
                onClick={() => {
                  setInvFilter('runes');
                  setFocusedRuneColor(null);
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
                    onClick={() => setFocusedRuneColor(null)}
                  >
                    Mọi màu
                  </button>
                  {RUNES_ORDER.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`arm-mini-chip ${focusedRuneColor === c ? 'active' : ''}`}
                      style={{ color: RUNE_COLOR_META[c].color }}
                      onClick={() => setFocusedRuneColor(c)}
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
                  onClick={() => setRarityFilter('all')}
                >
                  Mọi phẩm
                </button>
                {RARITY_ORDER.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`arm-mini-chip ${rarityFilter === r ? 'active' : ''}`}
                    style={{ color: RARITY_META[r].color }}
                    onClick={() => setRarityFilter(r)}
                  >
                    {RARITY_META[r].labelVi}
                  </button>
                ))}
                <span className="arm-mini-sep">|</span>
                <button
                  type="button"
                  className={`arm-mini-chip ${groupFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setGroupFilter('all')}
                >
                  Mọi loại
                </button>
                <button
                  type="button"
                  className={`arm-mini-chip ${groupFilter === 'safe' ? 'active' : ''}`}
                  onClick={() => setGroupFilter('safe')}
                >
                  Bảo Đảm
                </button>
                <button
                  type="button"
                  className={`arm-mini-chip ${groupFilter === 'tradeoff' ? 'active' : ''}`}
                  onClick={() => setGroupFilter('tradeoff')}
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
                  onClick={handleSwapConflictingMythic}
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
                          : `Chọn bán ${item.name} (+${unitRefund} Linh Hồn / món)`
                      }
                      onClick={() => toggleSellSelection('gear', item.id, sellableCount)}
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
                          <span className="arm-sell-price-badge">+{unitRefund}✦</span>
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
                            : `Có ${count} · +${unitRefund}✦`}
                        </span>
                      </div>
                    </button>
                    {selectedQty > 0 && sellableCount > 1 && (
                      <div className="arm-sell-stepper">
                        <button type="button" onClick={() => adjustSellQty('gear', item.id, -1, sellableCount)}>-</button>
                        <span>{selectedQty}/{sellableCount}</span>
                        <button type="button" onClick={() => adjustSellQty('gear', item.id, 1, sellableCount)}>+</button>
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
                                setExpandedDetailKey(null);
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
                            onClick={() => handlePreviewGear(item)}
                          >
                            {equippedInDraft ? 'Tháo Ra' : 'Lắp Thử'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="arm-icon-close"
                          aria-label="Thu gọn chi tiết"
                          onClick={() => setExpandedDetailKey(null)}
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
                    onClick={() => (isLockedByOther ? setExpandedDetailKey(detailKey) : handlePreviewGear(item))}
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
                      setExpandedDetailKey(detailKey);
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
                          : `Chọn bán ${rune.name} (+${unitRefund} Linh Hồn / viên)`
                      }
                      onClick={() => toggleSellSelection('rune', rune.id, sellableCount)}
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
                          <span className="arm-sell-price-badge">+{unitRefund}✦</span>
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
                            : `Có ${count} · +${unitRefund}✦`}
                        </span>
                      </div>
                    </button>
                    {selectedQty > 0 && sellableCount > 1 && (
                      <div className="arm-sell-stepper">
                        <button type="button" onClick={() => adjustSellQty('rune', rune.id, -1, sellableCount)}>-</button>
                        <span>{selectedQty}/{sellableCount}</span>
                        <button type="button" onClick={() => adjustSellQty('rune', rune.id, 1, sellableCount)}>+</button>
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
                                setExpandedDetailKey(null);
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
                            onClick={() => handlePreviewRune(rune)}
                          >
                            {equippedInDraft ? 'Tháo Ngọc' : 'Khảm Thử'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="arm-icon-close"
                          aria-label="Thu gọn chi tiết"
                          onClick={() => setExpandedDetailKey(null)}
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
                    onClick={() => (isLockedByOther ? setExpandedDetailKey(detailKey) : handlePreviewRune(rune))}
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
                      setExpandedDetailKey(detailKey);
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
                  +{sellSummary.totalSouls.toLocaleString('en-US')} ✦ Linh Hồn
                </span>
              </div>
              <div className="arm-sell-footer-btns">
                {sellSummary.totalItems > 0 && (
                  <button
                    type="button"
                    className="arm-sec-btn font-display"
                    onClick={() => {
                      setSellSelections({});
                      setSellConfirmRare(false);
                    }}
                  >
                    Bỏ chọn
                  </button>
                )}
                <button
                  type="button"
                  className={`arm-sell-confirm-btn font-display ${sellConfirmRare ? 'warn' : ''}`}
                  disabled={sellSummary.totalItems <= 0}
                  onClick={handleConfirmSell}
                >
                  <Trash2 size={14} />
                  {sellConfirmRare
                    ? `XÁC NHẬN BÁN ĐỒ HIẾM (+${sellSummary.totalSouls.toLocaleString('en-US')}✦)`
                    : `BÁN ${sellSummary.totalItems} MÓN (+${sellSummary.totalSouls.toLocaleString('en-US')}✦)`}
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
                onClick={handleApply}
              >
                <Check size={16} /> {hasDraftChanges ? 'ÁP DỤNG' : 'ĐÃ LƯU'}
              </button>
              {hasDraftChanges && (
                <button type="button" className="arm-sec-btn font-display" onClick={handleDiscardDraft}>
                  <RotateCcw size={14} /> Hủy Thử
                </button>
              )}
              <button type="button" className="arm-sec-btn font-display" onClick={handleUnequipAll}>
                <Trash2 size={14} /> Tháo Hết
              </button>
            </div>
          )}
        </section>
      )}

      {/* ==================== RIGHT 48%: ALWAYS-VISIBLE COMBAT INFO, LIVE STAT DIFFS & SKILL KIT ==================== */}
      <aside className="arm-workspace" aria-label="Thông tin chiến đấu và chỉ số thực chiến">
        <header className="arm-header">
          <div className="arm-header-identity">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 className="arm-hero-heading font-display" style={{ color: activeChar.accentHex }}>
                {activeChar.name}
              </h2>
              <TierBadge tier={activeChar.tier} size="sm" />
            </div>
            <div className="arm-header-meta font-display">
              <span>{activeChar.roleLabelVi}</span>
              <span>·</span>
              <span>{activeChar.weaponName}</span>
              <span>·</span>
              <span
                className="arm-stars-inline"
                title={`Độ khó ${activeChar.difficultyStars}/${MAX_DIFFICULTY_STARS} sao`}
              >
                {Array.from({ length: MAX_DIFFICULTY_STARS }).map((_, idx) => (
                  <Star
                    key={idx}
                    size={11}
                    className={`diff-star ${idx < activeChar.difficultyStars ? 'filled' : ''} ${
                      activeChar.difficultyStars >= 6 ? 'extreme' : ''
                    }`}
                  />
                ))}
                <span>
                  {activeChar.difficultyStars}/{MAX_DIFFICULTY_STARS}
                </span>
              </span>
            </div>
          </div>

          <div className="arm-header-actions">
            <span className="arm-souls-readout font-display">✦ {souls}</span>
            <span className="arm-emerald-readout font-display">
              <img src={emeraldIcon} alt="" /> {emeralds}
            </span>
            <button
              type="button"
              className={`arm-action-btn font-display ${inventoryOpen ? 'active' : ''}`}
              onClick={handleToggleInventory}
            >
              <Package size={15} /> {inventoryOpen ? 'Về Sơ Đồ' : 'Mở Kho Đồ'}
            </button>
            <button type="button" className="arm-action-btn shop font-display" onClick={onOpenShop}>
              <ShoppingBag size={15} /> Cửa Hàng
            </button>
            <button
              type="button"
              className="arm-close-btn font-display"
              aria-label="Đóng Kho Tướng"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="arm-pages">
          <button aria-pressed={heroPickerOpen} onClick={() => { setInventoryOpen(false); setHeroPickerOpen(true); }}>
            <LayoutGrid size={16} /> Chọn Tướng · {playableHeroes.length}/{totalPlayableCount}
          </button>
          <button aria-pressed={!heroPickerOpen} onClick={() => setHeroPickerOpen(false)}>
            <ArrowUpCircle size={16} /> Nâng Cấp &amp; Chỉ Số
          </button>
        </div>
        {heroPickerOpen ? (
          <section className="arm-roster" aria-label="Danh sách tướng">
              <div className="arm-popover-search">
                <Search size={14} color="#94a3b8" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  aria-label="Tìm tướng"
                  placeholder="Tìm tên tướng, vũ khí, vai trò..."
                />
              </div>

              <div className="arm-role-tabs font-display">
                {HERO_ROLE_FILTERS.map((rf) => (
                  <button
                    key={rf.id}
                    type="button"
                    className={`arm-role-btn ${roleFilter === rf.id ? 'active' : ''}`}
                    onClick={() => setRoleFilter(rf.id)}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>

              <div className="arm-role-tabs font-display" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className={`arm-role-btn ${tierFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setTierFilter('all')}
                >
                  Mọi Hạng
                </button>
                {HERO_TIER_ORDER.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`arm-role-btn ${tierFilter === t ? 'active' : ''}`}
                    style={{ color: tierFilter === t ? '#fff' : HERO_TIER_META[t].color }}
                    onClick={() => setTierFilter(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="arm-hero-picker-grid">
                {!filteredHeroes.length && <p>Không tìm thấy tướng phù hợp.</p>}
                {filteredHeroes.map((hero) => {
                  const selected = hero.id === characterId;
                  const owned = playableHeroes.includes(hero);
                  return (
                    <button
                      key={hero.id}
                      type="button"
                      className={`arm-hero-tile ${selected ? 'selected' : ''}`}
                      aria-pressed={selected}
                      disabled={!owned}
                      title={owned ? hero.titleVi : hero.titleVi + ' · Chưa sở hữu'}
                      style={{ ['--tint' as string]: hero.accentHex }}
                      onClick={() => onSelectHero(hero.id)}
                    >
                      {portraits.has(hero.id) ? <img src={portraits.get(hero.id)} alt="" /> : <Swords className="portrait-pending" aria-hidden="true" />}
                      {!owned && <Lock className="roster-lock" size={14} />}
                      <div className="arm-hero-tile-top">
                        <TierBadge tier={hero.tier} size="xs" />
                        <span
                          className="arm-hero-tile-name font-display"
                          style={{ color: selected ? hero.accentHex : '#f8fafc' }}
                        >
                          {hero.name}
                        </span>
                      </div>
                      <div className="arm-hero-tile-meta">
                        <span>{hero.roleLabelVi}</span>
                        <span>·</span>
                        <span style={{ color: hero.difficultyStars >= 6 ? '#f43f5e' : '#facc15' }}>
                          {hero.difficultyStars}★
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

          </section>
        ) : (
        <div className="arm-info-scroll">
          {/* Overall Hero Power Rating (Hero + Lv.1-5 ONLY) & 5-Level Progression Preview */}
          <section className="arm-info-section arm-level-panel">
            <div className="arm-pane-head font-display">
              <span>SỨC MẠNH TƯỚNG &amp; CẤP {currentHeroLevel}/{MAX_HERO_LEVEL}</span>
              <span style={{ color: '#64748b' }}>Chỉ tính Tướng &amp; Cấp 1–5</span>
            </div>

            <div className="arm-power-box">
              <div className="arm-power-top font-display">
                <span className="arm-power-label">SỨC MẠNH TỔNG THỂ</span>
                <div className="arm-power-val">
                  {isLevelPreviewing ? (
                    <>
                      <span className="arm-stat-old">{curPower.current}</span>
                      <span className="arm-stat-arrow">→</span>
                      <strong style={{ color: '#4ade80' }}>{previewPower.current}</strong>
                      <span className="arm-stat-delta" style={{ color: '#4ade80' }}>
                        (+{previewPower.current - curPower.current})
                      </span>
                      <span className="arm-power-cap">/ {curPower.maxCap}</span>
                    </>
                  ) : (
                    <>
                      <strong style={{ color: '#f8fafc' }}>{curPower.current}</strong>
                      <span className="arm-power-cap">/ {curPower.maxCap}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="arm-power-track">
                {isLevelPreviewing && (
                  <div
                    className="arm-power-fill preview"
                    style={{ width: `${Math.round(previewPower.ratio * 100)}%` }}
                  />
                )}
                <div
                  className="arm-power-fill current"
                  style={{
                    width: `${Math.round(curPower.ratio * 100)}%`,
                    background: `linear-gradient(90deg, ${activeChar.accentHex}, #34d399)`,
                  }}
                />
              </div>
            </div>

            {/* 5-Level Preview Stepper (click any level > current to preview live stat diffs below) */}
            <div className="arm-level-steps font-display">
              {[1, 2, 3, 4, 5].map((lv) => {
                const isReached = lv <= currentHeroLevel;
                const isSelectedPreview = effectivePreviewLevel === lv && isLevelPreviewing;
                const canPreview = lv > currentHeroLevel;
                return (
                  <button
                    key={lv}
                    type="button"
                    className={`arm-lv-step ${isReached ? 'reached' : ''} ${
                      lv === currentHeroLevel ? 'current' : ''
                    } ${isSelectedPreview ? 'previewing' : ''}`}
                    disabled={!canPreview && !isLevelPreviewing}
                    title={
                      canPreview
                        ? `Bấm để xem trước chỉ số & sức mạnh ở Cấp ${lv}`
                        : isReached
                        ? `Đã đạt Cấp ${lv}`
                        : undefined
                    }
                    onClick={() => {
                      if (!canPreview) {
                        setPreviewLevel(null);
                      } else {
                        setPreviewLevel((prev) => (prev === lv ? null : lv));
                      }
                    }}
                  >
                    <span>Cấp {lv}</span>
                    <small>{isReached ? '✓' : isSelectedPreview ? 'Xem' : 'Thử'}</small>
                  </button>
                );
              })}
            </div>

            {/* Duplicate Copies, Shards (40 = 1) & Emerald Upgrade Action */}
            <div className="arm-upgrade-bar font-display">
              <div className="arm-upgrade-resources">
                <span>
                  Bản sao dư: <strong style={{ color: '#fde047' }}>{spareCopies}</strong>
                </span>
                <span>·</span>
                <span>
                  Mảnh:{' '}
                  <strong style={{ color: currentShards >= SHARDS_PER_HERO ? '#34d399' : '#cbd5e1' }}>
                    {currentShards}/{SHARDS_PER_HERO}
                  </strong>
                </span>
                {currentShards >= SHARDS_PER_HERO && (
                  <button
                    type="button"
                    className="arm-fuse-inline-btn font-display"
                    onClick={() => onFuseHeroShards(characterId)}
                  >
                    <Layers size={11} /> Ghép +1 Bản sao
                  </button>
                )}
              </div>

              {upgradeCost ? (
                <button
                  type="button"
                  className={`arm-upgrade-btn font-display ${canUpgradeLevel ? 'ready' : ''}`}
                  disabled={!canUpgradeLevel}
                  onMouseEnter={() => {
                    if (previewLevel === null) setPreviewLevel(upgradeCost.nextLevel);
                  }}
                  onClick={() => onUpgradeHeroLevel(characterId)}
                >
                  <ArrowUpCircle size={15} />
                  <span>
                    Nâng Cấp {upgradeCost.nextLevel} · {upgradeCost.copiesRequired} Bản sao · ◆{' '}
                    {upgradeCost.emeraldsRequired} Ngọc
                  </span>
                </button>
              ) : (
                <div className="arm-max-level-badge font-display">
                  <Check size={13} /> ĐÃ ĐẠT CẤP TỐI ĐA ({MAX_HERO_LEVEL}/{MAX_HERO_LEVEL})
                </div>
              )}
            </div>

            {/* Hero-Specific Passive Milestones (Lv.2 -> Lv.5) */}
            <div className="arm-milestone-list">
              {progressionProfile.passiveMilestones.map((ms) => {
                const unlocked = currentHeroLevel >= ms.level;
                const previewUnlocked = !unlocked && effectivePreviewLevel >= ms.level;
                return (
                  <div
                    key={ms.level}
                    className={`arm-milestone-row ${
                      unlocked ? 'unlocked' : previewUnlocked ? 'preview' : 'locked'
                    }`}
                  >
                    <span className="arm-ms-lv font-display">C{ms.level}</span>
                    <div className="arm-ms-body">
                      <strong className="font-display">{ms.title}</strong>
                      <span>{ms.effectText}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 1-Click Playstyle Presets (auto-equips best owned Gear & Runes!) */}
          <section className="arm-info-section">
            <div className="arm-pane-head font-display">
              <span>GỢI Ý LÊN ĐỒ NHANH (1 CHẠM)</span>
              <span style={{ color: '#64748b' }}>Tự chọn từ kho hiện có</span>
            </div>
            <div className="arm-preset-row">
              {QUICK_PRESETS.map((preset) => {
                const isActive = lastAppliedPreset === preset.id && !hasDraftChanges;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`arm-preset-btn font-display ${isActive ? 'active' : ''}`}
                    style={{
                      borderColor: isActive ? preset.accent : `${preset.accent}44`,
                    }}
                    title={preset.shortDesc}
                    onClick={() => handleQuickPreset(preset.id)}
                  >
                    <strong style={{ color: preset.accent }}>{preset.label}</strong>
                    <span>{preset.shortDesc}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4 Core Pillars + Max 2 Plain-Language Effects + Collapsible Detail */}
          <section className="arm-info-section">
            <div className="arm-pane-head font-display">
              <span>CHỈ SỐ CỐT LÕI</span>
              {isLevelPreviewing ? (
                <span style={{ color: '#4ade80' }}>XEM TRƯỚC CẤP {effectivePreviewLevel}</span>
              ) : hasDraftChanges ? (
                <span style={{ color: '#fde047' }}>XEM TRƯỚC ĐỒ</span>
              ) : (
                <span style={{ color: '#64748b' }}>4 thông số chính</span>
              )}
            </div>
            <div className="arm-pillar-grid font-display">
              {simpleSummary.pillars.map((pillar) => (
                <div
                  key={pillar.key}
                  className={`arm-pillar-card ${
                    pillar.direction !== 'same' ? (pillar.isBeneficial ? 'diff-up' : 'diff-down') : ''
                  }`}
                  title={pillar.hint}
                >
                  <span className="arm-stat-label">{pillar.label}</span>
                  <div className="arm-pillar-val">
                    {pillar.direction !== 'same' ? (
                      <>
                        <span className="arm-stat-old">{pillar.beforeText}</span>
                        <span className="arm-stat-arrow">→</span>
                        <strong style={{ color: pillar.isBeneficial ? '#4ade80' : '#fb7185' }}>
                          {pillar.afterText}
                        </strong>
                        <span
                          className="arm-stat-delta"
                          style={{ color: pillar.isBeneficial ? '#4ade80' : '#fb7185' }}
                        >
                          ({pillar.deltaText})
                        </span>
                      </>
                    ) : (
                      <strong>{pillar.afterText}</strong>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {simpleSummary.effects.length > 0 && (
              <div className="arm-effects-line font-display">
                {simpleSummary.effects.map((eff) => (
                  <span key={eff.key} style={{ color: eff.accent }}>
                    ◆ {eff.text}
                  </span>
                ))}
              </div>
            )}

            {/* Anti-Inflation Stat Cap & Overcap Audit */}
            <div className="arm-cap-audit">
              <div className="arm-cap-audit-head font-display">
                <span>TRẦN CHỈ SỐ (ĐỒ + NGỌC + CHUYÊN MÔN)</span>
                {overcappedCount > 0 ? (
                  <span className="arm-cap-alert-count">
                    <AlertTriangle size={12} /> {overcappedCount} chỉ số bị dư
                  </span>
                ) : (
                  <span style={{ color: '#6ee7b7' }}>Tối ưu · Không dư trần</span>
                )}
              </div>
              <div className="arm-cap-grid">
                {visibleCapAudit.map((entry) => (
                  <div key={entry.key} className={`arm-cap-item status-${entry.status}`}>
                    <div className="arm-cap-item-top font-display">
                      <span className="arm-cap-label">{entry.shortLabel}</span>
                      <span className="arm-cap-nums">
                        <strong>{entry.effectiveText}</strong>
                        <small>/{entry.capText}</small>
                        {entry.status === 'overcapped' && (
                          <em className="arm-cap-over">Dư {entry.overcapText}</em>
                        )}
                        {entry.status === 'capped' && (
                          <em className="arm-cap-exact">Trần</em>
                        )}
                      </span>
                    </div>
                    <div className="arm-cap-track">
                      <div
                        className="arm-cap-fill"
                        style={{ width: `${Math.round(entry.fillRatio * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="arm-adv-toggle font-display"
              onClick={() => setShowAdvancedStats((v) => !v)}
            >
              <span>{showAdvancedStats ? 'Thu gọn chi tiết' : `Chi tiết nâng cao (${statDiffs.length})`}</span>
              <span>{showAdvancedStats ? '▲' : '▼'}</span>
            </button>

            {showAdvancedStats && (
              <div className="arm-stats-grid font-display" style={{ marginTop: 8 }}>
                {statDiffs.map((entry) => (
                  <div
                    key={entry.key}
                    className={`arm-stat-row ${
                      entry.direction !== 'same' ? (entry.isBeneficial ? 'diff-up' : 'diff-down') : ''
                    }`}
                  >
                    <span className="arm-stat-label">{entry.label}</span>
                    <span className="arm-stat-val">
                      {entry.direction !== 'same' ? (
                        <>
                          <span className="arm-stat-old">{entry.beforeText}</span>
                          <span className="arm-stat-arrow">→</span>
                          <strong style={{ color: entry.isBeneficial ? '#4ade80' : '#fb7185' }}>
                            {entry.afterText}
                          </strong>
                          <span
                            className="arm-stat-delta"
                            style={{ color: entry.isBeneficial ? '#4ade80' : '#fb7185' }}
                          >
                            ({entry.deltaText})
                          </span>
                        </>
                      ) : (
                        <strong>{entry.afterText}</strong>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active Gear Passives (updates live when trying gear!) */}
          {equippedPassives.length > 0 && (
            <section className="arm-info-section">
              <div className="arm-pane-head font-display">
                <span>NỘI TẠI ĐỒ</span>
              </div>
              <div className="arm-passive-list">
                {equippedPassives.map((p) => (
                  <div key={`${p.itemName}-${p.title}`} className="arm-passive-item">
                    <div className="arm-passive-title font-display" style={{ color: p.color }}>
                      {p.title} · <span style={{ color: '#cbd5e1' }}>{p.itemName}</span>
                    </div>
                    <p>{p.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Combat Bio */}
          <section className="arm-info-section">
            <div className="arm-pane-head font-display">
              <span>TỔNG QUAN</span>
            </div>
            <p className="arm-hero-desc">{activeChar.description}</p>
          </section>

          {/* Skill Kit */}
          <section className="arm-info-section">
            <div className="arm-pane-head font-display">
              <span>BỘ KỸ NĂNG</span>
            </div>
            <div className="arm-skill-list">
              <div className="arm-skill-item">
                <span className="arm-skill-key font-display">NỘI TẠI</span>
                <p>{activeChar.skills.passive}</p>
              </div>
              <div className="arm-skill-item">
                <span className="arm-skill-key font-display">ĐÁNH THƯỜNG</span>
                <p>{activeChar.skills.basic}</p>
              </div>
              <div className="arm-skill-item">
                <span className="arm-skill-key font-display" style={{ color: activeChar.accentHex }}>
                  CHIÊU E
                </span>
                <p>{activeChar.skills.skillE}</p>
              </div>
              <div className="arm-skill-item">
                <span className="arm-skill-key font-display" style={{ color: '#fde047' }}>
                  CHIÊU Q
                </span>
                <p>{activeChar.skills.skillQ}</p>
              </div>
            </div>
          </section>
        </div>
        )}
      </aside>
      </>
      )}
    </div>
  );
}
