import { GoldAmount } from './GoldAmount';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { useHeroPortraits } from '../hooks/useHeroPortraits';
import { useGsapOverlayEntrance } from '../hooks/useGsapOverlayEntrance';
import {
  ArrowUpCircle,
  LayoutGrid,
  Package,
  ShoppingBag,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  CHARACTER_DEFINITIONS,
  CHARACTER_LIST,
  MAX_DIFFICULTY_STARS,
} from '../game/classes';
import {
  EMPTY_LOADOUT,
  GEAR_BY_ID,
  RUNE_BY_ID,
  cloneLoadout,
} from '../game/features/gearCatalog';
import {
  computeHeroStatCapAudit,
  computeLoadoutStatDiffs,
  countMythicGearInLoadout,
  getEquippedCountsAcrossLoadouts,
  getEquippedHoldersForItem,
  loadoutsEqual,
} from '../game/features/gearEngine';
import {
  QuickPresetId,
  buildQuickPresetLoadout,
  buildSimpleStatSummary,
} from '../game/features/simpleStats';
import {
  GearItemDefinition,
  GearSlotType,
  HeroLoadout,
  InventoryState,
  ItemRarity,
  RARITY_META,
  RuneDefinition,
  RuneSlotColor,
} from '../game/features/gearTypes';
import { CharacterId, HeroRole, HeroTier } from '../game/types';
import { HERO_TIER_META, isHeroOwned } from '../game/features/heroTierSystem';
import {
  computeHeroPowerRating,
  getHeroLevel,
  getHeroProgressionProfile,
  getHeroUpgradeCost,
} from '../game/features/heroProgression';
import { CircuitGridPanel } from './CircuitGridPanel';
import { TierBadge } from './TierBadge';
import emeraldIcon from '../assets/images/emerald.webp';
import {
  CircuitAdvisorStyleId,
  CircuitNodeId,
  HeroCircuitState,
  createEmptyHeroCircuitState,
  getCircuitSpentPoints,
  getHeroOwnedCircuitNodes,
} from '../game/features/heroCircuitGrid';
import type { SellItemSelection } from '../game/features/progressionEconomyService';
import {
  GroupFilter,
  InvTabFilter,
  MythicConflictWarning,
  SLOTS_ORDER,
  buildActiveLoadoutKey,
  computeLockedCopyCount,
  computeSellSummary,
  swapConflictingMythicInDraft,
  toggleGearInDraft,
} from './armory/armoryHelpers';
import { ArmoryRadialStage } from './armory/ArmoryRadialStage';
import { ArmoryInventoryGrid } from './armory/ArmoryInventoryGrid';
import { ArmoryHeroRoster, ArmoryProgressionPanel } from './armory/ArmoryProgressionPanel';
import { ArmoryStatAuditPanel, EquippedPassiveEntry } from './armory/ArmoryStatAuditPanel';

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
  circuitLineTickets?: number;
  specializationMaterialsUnlocked?: boolean;
  circuitLibrary: CircuitNodeId[];
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>;
  partyReserve?: CharacterId | null;
  teamTotalPower?: number;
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
  onUseCircuitLineTicket?: (
    id: CharacterId,
    targetNodes: readonly CircuitNodeId[]
  ) => { ok: boolean; unlockedCount: number; equippedCount: number; reason?: string };
  onConsultCircuitAdvisor?: (id: CharacterId) => { ok: boolean; cost: number; reason?: string };
  onSaveCircuitBlueprint?: (id: CharacterId, styleId: CircuitAdvisorStyleId) => { ok: boolean; reason?: string };
  onApplyCircuitBlueprintOwned?: (
    id: CharacterId,
    target: CircuitAdvisorStyleId | 'saved'
  ) => { ok: boolean; appliedCount: number; totalCount: number; reason?: string };
  onSellSelectedItems?: (selections: readonly SellItemSelection[]) => { soulsGained: number; itemsSold: number; skippedLocked: number };
  onPreviewSkill: (kind: 'basic' | 'skillE' | 'skillQ') => void;
  onOpenPartyOverlay?: () => void;
  onOpenShop: () => void;
  onClose: () => void;
}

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
  circuitLineTickets = 0,
  specializationMaterialsUnlocked = false,
  circuitLibrary: _circuitLibrary,
  heroCircuits,
  partyReserve = null,
  teamTotalPower = 0,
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
  onUseCircuitLineTicket,
  onConsultCircuitAdvisor,
  onSaveCircuitBlueprint,
  onApplyCircuitBlueprintOwned,
  onSellSelectedItems,
  onPreviewSkill,
  onOpenPartyOverlay,
  onOpenShop,
  onClose,
}: ArmoryOverlayProps) {
  const { t } = useI18n();
  const [heroPickerOpen, setHeroPickerOpen] = useState(true);
  const [circuitOpen, setCircuitOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | HeroRole>('all');
  const [tierFilter, setTierFilter] = useState<'all' | HeroTier>('all');
  const [heroSearch, setHeroSearch] = useState('');

  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [focusedRuneColor, setFocusedRuneColor] = useState<RuneSlotColor | null>(null);
  const [expandedDetailKey, setExpandedDetailKey] = useState<string | null>(null);

  const [draftLoadout, setDraftLoadout] = useState<HeroLoadout>(() => cloneLoadout(activeLoadout));
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);
  const [lastAppliedPreset, setLastAppliedPreset] = useState<QuickPresetId | null>(null);
  const [mythicWarning, setMythicWarning] = useState<MythicConflictWarning | null>(null);

  const [invFilter, setInvFilter] = useState<InvTabFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | ItemRarity>('all');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [sellMode, setSellMode] = useState(false);
  const [sellSelections, setSellSelections] = useState<Record<string, number>>({});
  const [sellConfirmRare, setSellConfirmRare] = useState(false);
  const [sellNotice, setSellNotice] = useState<string | null>(null);

  const activeLoadoutKey = buildActiveLoadoutKey(characterId, activeLoadout);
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
  const ownedHeroIds = useMemo(
    () => new Set<CharacterId>(playableHeroes.map((h) => h.id)),
    [playableHeroes]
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
  const progressionProfile = useMemo(() => getHeroProgressionProfile(characterId), [characterId]);
  const curPower = useMemo(() => computeHeroPowerRating(characterId, currentHeroLevel), [characterId, currentHeroLevel]);
  const previewPower = useMemo(() => computeHeroPowerRating(characterId, effectivePreviewLevel), [characterId, effectivePreviewLevel]);
  const upgradeCost = useMemo(() => getHeroUpgradeCost(characterId, currentHeroLevel), [characterId, currentHeroLevel]);
  const spareCopies = Math.max(0, Math.floor(heroCopies[characterId] ?? 0));
  const currentShards = Math.max(0, Math.floor(heroShards[characterId] ?? 0));
  const canUpgradeLevel =
    upgradeCost !== null &&
    spareCopies >= upgradeCost.copiesRequired &&
    emeralds >= upgradeCost.emeraldsRequired;

  const hasDraftChanges = useMemo(() => !loadoutsEqual(activeLoadout, draftLoadout), [activeLoadout, draftLoadout]);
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

  const equippedPassives = useMemo(() => {
    const list: EquippedPassiveEntry[] = [];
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
    return CHARACTER_LIST.filter((c) => c.playable)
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
      .sort((a, b) => Number(ownedHeroIds.has(b.id)) - Number(ownedHeroIds.has(a.id))
        || HERO_TIER_META[b.tier].rankOrder - HERO_TIER_META[a.tier].rankOrder);
  }, [ownedHeroIds, roleFilter, tierFilter, heroSearch]);

  const portraitIds = useMemo(() => filteredHeroes.map((hero) => hero.id), [filteredHeroes]);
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

  const getLockedCopyCount = (kind: 'gear' | 'rune', id: string): number =>
    computeLockedCopyCount(kind, id, globalEquippedCounts, activeLoadout, draftLoadout);

  const sellSummary = useMemo(() => computeSellSummary(sellSelections), [sellSelections]);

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
      setSellNotice(`Đã bán ${res.itemsSold} vật phẩm · +${res.soulsGained.toLocaleString('en-US')} Xu Vàng`);
    } else {
      setSellNotice('Không có vật phẩm nào hợp lệ để bán (đồ đang áp dụng đã được khóa).');
    }
  };

  const handleQuickPreset = (presetId: QuickPresetId) => {
    const built = buildQuickPresetLoadout(presetId, characterId, inventory);
    setDraftLoadout(built);
    setMythicWarning(null);
    setLastAppliedPreset(presetId);
    onApplyLoadout(characterId, built);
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
    const { nextLoadout, warning } = toggleGearInDraft(draftLoadout, item.id);
    setDraftLoadout(nextLoadout);
    setMythicWarning(warning);
  };

  const handleSwapConflictingMythic = () => {
    setDraftLoadout((prev) => swapConflictingMythicInDraft(prev, mythicWarning));
    setMythicWarning(null);
  };

  const handlePreviewRune = (rune: RuneDefinition) => {
    setMythicWarning(null);
    setDraftLoadout((prev) => ({
      ...prev,
      runes: {
        ...prev.runes,
        [rune.color]: prev.runes[rune.color] === rune.id ? null : rune.id,
      },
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
        <div style={{ gridColumn: '1 / -1', pointerEvents: 'auto', minHeight: 0 }}>
          <CircuitGridPanel
            characterId={characterId}
            heroName={activeChar.name}
            accentHex={activeChar.accentHex}
            souls={souls}
            circuitCores={circuitCores}
            crimsonRubies={crimsonRubies}
            circuitForges={circuitForges}
            circuitLineTickets={circuitLineTickets}
            materialsUnlocked={specializationMaterialsUnlocked}
            heroLevel={currentHeroLevel}
            activeLoadout={activeLoadout}
            circuitState={activeCircuitState}
            onUnlockNode={onUnlockCircuitNode}
            library={getHeroOwnedCircuitNodes(activeCircuitState)}
            onEditCircuit={onEditCircuit}
            onForgeCore={onForgeCircuitCore}
            onUseLineTicket={onUseCircuitLineTicket}
            onConsultAdvisor={onConsultCircuitAdvisor}
            onSaveBlueprint={onSaveCircuitBlueprint}
            onApplyBlueprintOwned={onApplyCircuitBlueprintOwned}
            onClose={() => setCircuitOpen(false)}
          />
        </div>
      ) : (
        <>
          {!inventoryOpen ? (
            <ArmoryRadialStage
              characterId={characterId}
              activeChar={activeChar}
              activeCircuitPoints={activeCircuitPoints}
              circuitCores={circuitCores}
              crimsonRubies={crimsonRubies}
              partyCount={partyReserve ? 2 : 1}
              teamTotalPower={teamTotalPower}
              mythicCount={mythicCount}
              canCycleHeroes={playableHeroes.length > 1}
              activeLoadout={activeLoadout}
              draftLoadout={draftLoadout}
              hasDraftChanges={hasDraftChanges}
              onOpenCircuit={() => setCircuitOpen(true)}
              onOpenPartyOverlay={onOpenPartyOverlay}
              onCycleHero={cycleHero}
              onOpenSlot={openInventoryForSlot}
              onOpenRune={openInventoryForRune}
              onClearSlot={handleClearSlot}
              onClearRune={handleClearRune}
              onPreviewSkill={onPreviewSkill}
              onApply={handleApply}
              onDiscardDraft={handleDiscardDraft}
              onUnequipAll={handleUnequipAll}
            />
          ) : (
            <ArmoryInventoryGrid
              activeChar={activeChar}
              draftLoadout={draftLoadout}
              ownedGear={ownedGear}
              ownedGearList={ownedGearList}
              ownedRuneList={ownedRuneList}
              invFilter={invFilter}
              focusedRuneColor={focusedRuneColor}
              rarityFilter={rarityFilter}
              groupFilter={groupFilter}
              mythicCount={mythicCount}
              mythicWarning={mythicWarning}
              expandedDetailKey={expandedDetailKey}
              sellEnabled={Boolean(onSellSelectedItems)}
              sellMode={sellMode}
              sellSelections={sellSelections}
              sellConfirmRare={sellConfirmRare}
              sellNotice={sellNotice}
              sellSummary={sellSummary}
              hasDraftChanges={hasDraftChanges}
              getLockedCopyCount={getLockedCopyCount}
              onCloseInventory={() => {
                setSellMode(false);
                setSellSelections({});
                setSellConfirmRare(false);
                setInventoryOpen(false);
              }}
              onToggleSellMode={() => {
                setSellMode((v) => !v);
                setSellSelections({});
                setSellConfirmRare(false);
                setSellNotice(null);
                setExpandedDetailKey(null);
              }}
              onChangeInvFilter={setInvFilter}
              onChangeFocusedRuneColor={setFocusedRuneColor}
              onChangeRarityFilter={setRarityFilter}
              onChangeGroupFilter={setGroupFilter}
              onChangeExpandedDetailKey={setExpandedDetailKey}
              onSelectHero={onSelectHero}
              onPreviewGear={handlePreviewGear}
              onPreviewRune={handlePreviewRune}
              onSwapConflictingMythic={handleSwapConflictingMythic}
              onToggleSellSelection={toggleSellSelection}
              onAdjustSellQty={adjustSellQty}
              onClearSellSelections={() => {
                setSellSelections({});
                setSellConfirmRare(false);
              }}
              onConfirmSell={handleConfirmSell}
              onOpenShop={onOpenShop}
              onApply={handleApply}
              onDiscardDraft={handleDiscardDraft}
              onUnequipAll={handleUnequipAll}
            />
          )}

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
                <span className="arm-souls-readout font-display"><GoldAmount>{souls}</GoldAmount></span>
                <span className="arm-emerald-readout font-display">
                  <img src={emeraldIcon} alt="" /> {emeralds}
                </span>
                {onOpenPartyOverlay && (
                  <button
                    type="button"
                    className="arm-action-btn font-display"
                    title="Mở Overlay Đội Hình 2 Tướng"
                    onClick={onOpenPartyOverlay}
                  >
                    <Users size={15} /> Đội Hình {partyReserve ? '2/2' : '1/2'}
                  </button>
                )}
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
                  aria-label={t('armory.close')}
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
              <ArmoryHeroRoster
                characterId={characterId}
                filteredHeroes={filteredHeroes}
                ownedHeroIds={ownedHeroIds}
                portraits={portraits}
                heroSearch={heroSearch}
                roleFilter={roleFilter}
                tierFilter={tierFilter}
                onSearchChange={setHeroSearch}
                onRoleFilterChange={setRoleFilter}
                onTierFilterChange={setTierFilter}
                onSelectHero={onSelectHero}
              />
            ) : (
              <div className="arm-info-scroll">
                <ArmoryProgressionPanel
                  characterId={characterId}
                  activeChar={activeChar}
                  currentHeroLevel={currentHeroLevel}
                  previewLevel={previewLevel}
                  effectivePreviewLevel={effectivePreviewLevel}
                  isLevelPreviewing={isLevelPreviewing}
                  curPower={curPower}
                  previewPower={previewPower}
                  upgradeCost={upgradeCost}
                  spareCopies={spareCopies}
                  currentShards={currentShards}
                  canUpgradeLevel={canUpgradeLevel}
                  progressionProfile={progressionProfile}
                  lastAppliedPreset={lastAppliedPreset}
                  hasDraftChanges={hasDraftChanges}
                  simpleSummary={simpleSummary}
                  onSetPreviewLevel={setPreviewLevel}
                  onTogglePreviewLevel={(lv) => setPreviewLevel((prev) => (prev === lv ? null : lv))}
                  onFuseHeroShards={onFuseHeroShards}
                  onUpgradeHeroLevel={onUpgradeHeroLevel}
                  onQuickPreset={handleQuickPreset}
                />
                <ArmoryStatAuditPanel
                  activeChar={activeChar}
                  visibleCapAudit={visibleCapAudit}
                  overcappedCount={overcappedCount}
                  showAdvancedStats={showAdvancedStats}
                  statDiffs={statDiffs}
                  equippedPassives={equippedPassives}
                  onToggleAdvancedStats={() => setShowAdvancedStats((v) => !v)}
                />
              </div>
            )}
          </aside>
        </>
      )}
    </div>
  );
}
