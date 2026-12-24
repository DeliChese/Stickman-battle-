import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../classes';
import {
  CharacterId,
  EmeraldGachaPityState,
  HeroGachaPityState,
} from '../types';
import type {
  GachaPityState,
  GachaPullResult,
  HeroLoadout,
  InventoryState,
  ShopRotationState,
} from './gearTypes';
import {
  GEAR_BY_ID,
  RUNE_BY_ID,
} from './gearCatalog';
import {
  bulkSalvageExtraLowRarity,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  generateShopRotation,
  getEquippedCountsAcrossLoadouts,
  getGearSalvageValue,
  getInventoryForHero,
  getRuneSalvageValue,
  performGachaPulls,
  sanitizeLoadoutForInventory,
  SHOP_REFRESH_COST,
} from './gearEngine';
import {
  CIRCUIT_NODE_BY_ID,
  CircuitAdvisorStyleId,
  CircuitNodeId,
  HeroCircuitAdvisorState,
  resolveCircuitNodeLinePath,
  HeroCircuitState,
  canUnlockCircuitNode,
  getCircuitForgeCost,
  getHeroOwnedCircuitNodes,
  sanitizeHeroCircuitState,
} from './heroCircuitGrid';
import {
  CIRCUIT_ADVISOR_COST_SOULS,
  computeCircuitAdvisorContextHash,
  computeQuickApplyOwnedNodes,
  generateHeroCircuitRecommendations,
} from './heroCircuitAdvisor';
import {
  MAX_HERO_LEVEL,
  SHARDS_PER_HERO,
  getHeroLevel,
  getHeroUpgradeCost,
} from './heroProgression';
import {
  EMERALD_GACHA_SINGLE_COST,
  EMERALD_GACHA_TEN_COST,
  EmeraldGachaPullResult,
  HERO_RECRUIT_SINGLE_COST,
  HERO_RECRUIT_TEN_COST,
  HeroRecruitPullResult,
  getHeroDirectBuyPrice,
  grantFullHeroCopy,
  isHeroOwned,
  rollEmeraldGachaBatch,
  rollHeroRecruitBatch,
} from './heroTierSystem';

/**
 * Mutable progression & economy state operated on by `ProgressionEconomyService`.
 * Decouples shop, gacha, salvage, hero progression, and circuit grid mutations
 * from the PixiJS combat engine so all economy invariants can be unit-tested headlessly.
 */
export interface EconomyStateBag {
  souls: number;
  emeralds: number;
  circuitCores: number;
  crimsonRubies: number;
  circuitForges: number;
  circuitLineTickets?: number;
  inventory: InventoryState;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  circuitLibrary: CircuitNodeId[];
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  heroGachaPity: HeroGachaPityState;
  emeraldGachaPity: EmeraldGachaPityState;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
}

export function applyHeroLoadoutToEconomy(
  state: EconomyStateBag,
  characterId: CharacterId,
  nextLoadout: HeroLoadout
): HeroLoadout {
  const available = getInventoryForHero(state.inventory, state.heroLoadouts, characterId);
  const clean = sanitizeLoadoutForInventory(nextLoadout, available);
  state.heroLoadouts = {
    ...state.heroLoadouts,
    [characterId]: clean,
  };
  return clean;
}

export function unlockCircuitNodeInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId,
  nodeId: CircuitNodeId,
  inCombat: boolean
): { ok: boolean; reason?: string } {
  if (inCombat) return { ok: false, reason: 'Đã khóa chuyên môn trong trận.' };
  const cur = sanitizeHeroCircuitState(state.heroCircuits[heroId]);
  const heroOwned = getHeroOwnedCircuitNodes(cur);
  const check = canUnlockCircuitNode(cur, nodeId, state.circuitCores, state.crimsonRubies, state.souls, heroOwned);
  if (!check.allowed) return { ok: false, reason: check.reason };
  let nextOwned = heroOwned;
  if (!heroOwned.includes(nodeId)) {
    const { cost } = CIRCUIT_NODE_BY_ID[nodeId];
    state.circuitCores -= cost.cores;
    state.crimsonRubies -= cost.rubies;
    state.souls -= cost.souls;
    nextOwned = [...heroOwned, nodeId];
  }
  state.heroCircuits = {
    ...state.heroCircuits,
    [heroId]: sanitizeHeroCircuitState({
      ...cur,
      ownedNodes: nextOwned,
      unlockedNodes: [...cur.unlockedNodes, nodeId],
    }),
  };
  return { ok: true };
}

export function editCircuitInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId,
  action: CircuitNodeId | number | 'clear',
  inCombat: boolean
): { ok: boolean; reason?: string } {
  if (inCombat) return { ok: false, reason: 'Đã khóa chuyên môn trong trận.' };
  const cur = sanitizeHeroCircuitState(state.heroCircuits[heroId]);
  if (typeof action === 'number') {
    if (![0, 1, 2].includes(action)) return { ok: false };
    const presets = cur.presets ?? [cur.unlockedNodes, [], []];
    state.heroCircuits = {
      ...state.heroCircuits,
      [heroId]: sanitizeHeroCircuitState({ ...cur, presets, slot: action, unlockedNodes: presets[action] }),
    };
    return { ok: true };
  }
  if (action === 'clear') {
    state.heroCircuits = {
      ...state.heroCircuits,
      [heroId]: sanitizeHeroCircuitState({ ...cur, unlockedNodes: [] }),
    };
    return { ok: true };
  }
  if (!cur.unlockedNodes.includes(action)) return { ok: false };
  state.heroCircuits = {
    ...state.heroCircuits,
    [heroId]: sanitizeHeroCircuitState({
      ...cur,
      unlockedNodes: cur.unlockedNodes.filter((n) => n !== action),
    }),
  };
  return { ok: true };
}

export function forgeCircuitCoreInEconomy(
  state: EconomyStateBag,
  materialsUnlocked = true
): { ok: boolean; cost: number; reason?: string } {
  const cost = getCircuitForgeCost(state.circuitForges);
  if (!materialsUnlocked) {
    return {
      ok: false,
      cost,
      reason: 'Cần mở Map 5 Thường hoặc Hardcore Map 3+ trước khi tinh luyện Thạch Anh Hư Không.',
    };
  }
  if (state.souls < cost) {
    return {
      ok: false,
      cost,
      reason: `Thiếu Xu Vàng để tinh luyện Thạch Anh Hư Không (cần ${cost.toLocaleString('en-US')}).`,
    };
  }
  state.souls -= cost;
  state.circuitCores += 1;
  state.circuitForges += 1;
  return { ok: true, cost };
}

export function useCircuitLineTicketInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId,
  targetNodes: readonly CircuitNodeId[],
  inCombat: boolean
): { ok: boolean; unlockedCount: number; equippedCount: number; reason?: string } {
  if (inCombat) {
    return { ok: false, unlockedCount: 0, equippedCount: 0, reason: 'Không thể dùng Thẻ Mở Line khi đang trong trận.' };
  }
  const available = Math.max(0, Math.floor(state.circuitLineTickets ?? 0));
  if (available < 1) {
    return { ok: false, unlockedCount: 0, equippedCount: 0, reason: 'Bạn không có Thẻ Mở Line Chuyên Môn Hóa.' };
  }

  const expandedSet = new Set<CircuitNodeId>();
  for (const nid of targetNodes) {
    for (const step of resolveCircuitNodeLinePath(nid)) {
      expandedSet.add(step);
    }
  }
  const expanded = [...expandedSet];
  if (expanded.length === 0) {
    return { ok: false, unlockedCount: 0, equippedCount: 0, reason: 'Không tìm thấy tuyến nút hợp lệ.' };
  }

  const cur = sanitizeHeroCircuitState(state.heroCircuits[heroId]);
  const ownedBefore = new Set<CircuitNodeId>(getHeroOwnedCircuitNodes(cur));
  const missing = expanded.filter((id) => !ownedBefore.has(id));
  if (missing.length === 0) {
    return { ok: false, unlockedCount: 0, equippedCount: 0, reason: 'Bạn đã sở hữu toàn bộ tuyến nút này rồi.' };
  }

  const nextOwned = [...new Set<CircuitNodeId>([...ownedBefore, ...missing])];
  const nextUnlockedSet = new Set<CircuitNodeId>(cur.unlockedNodes);
  // Equip in tier order up to budget / exclusivity constraints.
  let equippedCount = 0;
  for (const nid of missing) {
    const candidate = sanitizeHeroCircuitState({
      ...cur,
      ownedNodes: nextOwned,
      unlockedNodes: [...nextUnlockedSet, nid],
    });
    if (candidate.unlockedNodes.includes(nid)) {
      nextUnlockedSet.add(nid);
      equippedCount += 1;
    }
  }

  state.circuitLineTickets = available - 1;
  state.heroCircuits = {
    ...state.heroCircuits,
    [heroId]: sanitizeHeroCircuitState({
      ...cur,
      ownedNodes: nextOwned,
      unlockedNodes: [...nextUnlockedSet],
    }),
  };

  return { ok: true, unlockedCount: missing.length, equippedCount };
}

export function consultCircuitAdvisorInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId,
  inCombat: boolean
): { ok: boolean; cost: number; advisor?: HeroCircuitAdvisorState; reason?: string } {
  const cost = CIRCUIT_ADVISOR_COST_SOULS;
  if (inCombat) {
    return { ok: false, cost, reason: 'Đã khóa cố vấn chuyên môn khi đang trong trận.' };
  }
  if (state.souls < cost) {
    return {
      ok: false,
      cost,
      reason: `Thiếu Xu Vàng để phân tích chuyên môn (cần ${cost.toLocaleString('en-US')}).`,
    };
  }
  const cur = sanitizeHeroCircuitState(state.heroCircuits[heroId]);
  const heroLevel = Math.max(1, getHeroLevel(heroId, state.heroLevels));
  const loadout = state.heroLoadouts[heroId] ?? null;
  const contextHash = computeCircuitAdvisorContextHash(heroId, heroLevel, loadout);
  const lines = generateHeroCircuitRecommendations(heroId, heroLevel, loadout);

  const nextAdvisor: HeroCircuitAdvisorState = {
    contextHash,
    heroLevelAtAnalysis: heroLevel,
    generatedAt: Date.now(),
    lines,
    savedStyleId: cur.advisor?.savedStyleId ?? null,
    savedNodes: cur.advisor?.savedNodes ? [...cur.advisor.savedNodes] : [],
  };

  state.souls -= cost;
  state.heroCircuits = {
    ...state.heroCircuits,
    [heroId]: sanitizeHeroCircuitState({
      ...cur,
      advisor: nextAdvisor,
    }),
  };
  return { ok: true, cost, advisor: state.heroCircuits[heroId]?.advisor ?? nextAdvisor };
}

export function saveCircuitAdvisorBlueprintInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId,
  styleId: CircuitAdvisorStyleId,
  inCombat: boolean
): { ok: boolean; reason?: string } {
  if (inCombat) {
    return { ok: false, reason: 'Đã khóa lưu lộ trình khi đang trong trận.' };
  }
  const cur = sanitizeHeroCircuitState(state.heroCircuits[heroId]);
  const advisor = cur.advisor;
  if (!advisor || advisor.lines.length === 0) {
    return { ok: false, reason: 'Chưa có kết quả phân tích để lưu.' };
  }
  const picked = advisor.lines.find((l) => l.styleId === styleId);
  if (!picked || picked.nodes.length === 0) {
    return { ok: false, reason: 'Không tìm thấy hướng build đã chọn.' };
  }
  state.heroCircuits = {
    ...state.heroCircuits,
    [heroId]: sanitizeHeroCircuitState({
      ...cur,
      advisor: {
        ...advisor,
        savedStyleId: styleId,
        savedNodes: [...picked.nodes],
      },
    }),
  };
  return { ok: true };
}

export function applyCircuitAdvisorOwnedNodesInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId,
  target: CircuitAdvisorStyleId | 'saved',
  inCombat: boolean
): { ok: boolean; appliedCount: number; totalCount: number; reason?: string } {
  if (inCombat) {
    return { ok: false, appliedCount: 0, totalCount: 0, reason: 'Đã khóa chuyên môn trong trận.' };
  }
  const cur = sanitizeHeroCircuitState(state.heroCircuits[heroId]);
  const advisor = cur.advisor;
  if (!advisor) {
    return { ok: false, appliedCount: 0, totalCount: 0, reason: 'Chưa có lộ trình gợi ý cho tướng này.' };
  }
  const targetNodes =
    target === 'saved'
      ? advisor.savedNodes
      : advisor.lines.find((l) => l.styleId === target)?.nodes ?? [];
  if (targetNodes.length === 0) {
    return { ok: false, appliedCount: 0, totalCount: 0, reason: 'Lộ trình mục tiêu đang trống.' };
  }
  const heroOwned = getHeroOwnedCircuitNodes(cur);
  const applicable = computeQuickApplyOwnedNodes(targetNodes, heroOwned);
  if (applicable.length === 0) {
    return {
      ok: false,
      appliedCount: 0,
      totalCount: targetNodes.length,
      reason: 'Tướng này chưa sở hữu nút đầu tiên nào thuộc lộ trình gợi ý.',
    };
  }
  state.heroCircuits = {
    ...state.heroCircuits,
    [heroId]: sanitizeHeroCircuitState({
      ...cur,
      ownedNodes: heroOwned,
      unlockedNodes: applicable,
    }),
  };
  return { ok: true, appliedCount: applicable.length, totalCount: targetNodes.length };
}

export function buyShopGearInEconomy(state: EconomyStateBag, itemId: string): boolean {
  const item = GEAR_BY_ID[itemId];
  if (!item || item.rarity === 'rainbow' || state.souls < item.buyCost) return false;
  state.souls -= item.buyCost;
  state.inventory = {
    gear: {
      ...state.inventory.gear,
      [itemId]: (state.inventory.gear[itemId] ?? 0) + 1,
    },
    runes: { ...state.inventory.runes },
  };
  return true;
}

export function buyShopRuneInEconomy(state: EconomyStateBag, runeId: string): boolean {
  const rune = RUNE_BY_ID[runeId];
  if (!rune || state.souls < rune.buyCost) return false;
  state.souls -= rune.buyCost;
  state.inventory = {
    gear: { ...state.inventory.gear },
    runes: {
      ...state.inventory.runes,
      [runeId]: (state.inventory.runes[runeId] ?? 0) + 1,
    },
  };
  return true;
}

export function refreshShopRotationInEconomy(state: EconomyStateBag): boolean {
  if (state.souls < SHOP_REFRESH_COST) return false;
  state.souls -= SHOP_REFRESH_COST;
  state.shopRotation = generateShopRotation(state.shopRotation.refreshCount + 1);
  return true;
}

export function rollGearGachaInEconomy(
  state: EconomyStateBag,
  count: 1 | 10
): GachaPullResult[] | null {
  const cost = count === 10 ? GACHA_TEN_COST : GACHA_SINGLE_COST;
  if (state.souls < cost) return null;
  state.souls -= cost;
  const { results, nextPity, nextInventory } = performGachaPulls(
    count,
    state.gachaPity,
    state.inventory
  );
  state.gachaPity = nextPity;
  state.inventory = nextInventory;
  return results;
}

export function recruitHeroInEconomy(
  state: EconomyStateBag,
  count: 1 | 10 = 1
): HeroRecruitPullResult[] | null {
  const cost = count === 10 ? HERO_RECRUIT_TEN_COST : HERO_RECRUIT_SINGLE_COST;
  if (state.souls < cost) return null;
  state.souls -= cost;

  const {
    results,
    nextLevels,
    nextCopies,
    nextShards,
    nextPity,
    totalSoulsOverflow,
    totalEmeraldsGained,
  } = rollHeroRecruitBatch(
    CHARACTER_LIST,
    state.heroLevels,
    state.heroCopies,
    state.heroShards,
    state.heroGachaPity,
    count
  );
  state.heroLevels = nextLevels;
  state.heroCopies = nextCopies;
  state.heroShards = nextShards;
  state.heroGachaPity = nextPity;
  if (totalEmeraldsGained > 0) state.emeralds += totalEmeraldsGained;
  if (totalSoulsOverflow > 0) state.souls += totalSoulsOverflow;
  return results;
}

export function rollEmeraldGachaInEconomy(
  state: EconomyStateBag,
  count: 1 | 10 = 1
): EmeraldGachaPullResult[] | null {
  const cost = count === 10 ? EMERALD_GACHA_TEN_COST : EMERALD_GACHA_SINGLE_COST;
  if (state.souls < cost) return null;
  state.souls -= cost;

  const { results, nextPity, totalEmeralds } = rollEmeraldGachaBatch(
    state.emeraldGachaPity,
    count
  );
  state.emeraldGachaPity = nextPity;
  state.emeralds += totalEmeralds;
  return results;
}

export function buyHeroDirectInEconomy(state: EconomyStateBag, heroId: CharacterId): boolean {
  const def = CHARACTER_DEFINITIONS[heroId];
  if (!def || !def.playable || def.directBuyDisabled) return false;
  const price = getHeroDirectBuyPrice(def.tier, def);
  if (price === null) return false;
  const owned = isHeroOwned(heroId, state.heroLevels, state.heroCopies, def.tier);
  const curLv = owned ? getHeroLevel(heroId, state.heroLevels) : 0;
  const spareCopies = state.heroCopies[heroId] ?? 0;
  const copiesNeededToMax = Math.max(0, MAX_HERO_LEVEL - Math.max(1, curLv));
  if (owned && (curLv >= MAX_HERO_LEVEL || spareCopies >= copiesNeededToMax)) {
    return false;
  }
  if (state.souls < price) return false;

  state.souls -= price;
  const nextLevels = { ...state.heroLevels };
  const nextCopies = { ...state.heroCopies };
  grantFullHeroCopy(def, nextLevels, nextCopies);
  state.heroLevels = nextLevels;
  state.heroCopies = nextCopies;
  return true;
}

export function fuseHeroShardsInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId
): {
  ok: boolean;
  isNew?: boolean;
  addedSpareCopy?: boolean;
  soulsOverflow?: number;
} {
  const def = CHARACTER_DEFINITIONS[heroId];
  if (!def || !def.playable) return { ok: false };
  const curShards = state.heroShards[heroId] ?? 0;
  if (curShards < SHARDS_PER_HERO) return { ok: false };

  const nextShards = { ...state.heroShards };
  const rem = curShards - SHARDS_PER_HERO;
  if (rem > 0) nextShards[heroId] = rem;
  else delete nextShards[heroId];

  const nextLevels = { ...state.heroLevels };
  const nextCopies = { ...state.heroCopies };
  const grant = grantFullHeroCopy(def, nextLevels, nextCopies);
  state.heroShards = nextShards;
  state.heroLevels = nextLevels;
  state.heroCopies = nextCopies;
  if (grant.soulsOverflow > 0) {
    state.souls += grant.soulsOverflow;
  }
  return {
    ok: true,
    isNew: grant.isNew,
    addedSpareCopy: grant.addedSpareCopy,
    soulsOverflow: grant.soulsOverflow,
  };
}

export function upgradeHeroLevelInEconomy(
  state: EconomyStateBag,
  heroId: CharacterId
): { ok: boolean; nextLevel?: number; heroName?: string } {
  const def = CHARACTER_DEFINITIONS[heroId];
  if (!def || !def.playable) return { ok: false };
  if (!isHeroOwned(heroId, state.heroLevels, state.heroCopies, def.tier)) return { ok: false };
  const curLv = Math.max(1, getHeroLevel(heroId, state.heroLevels));
  if (curLv >= MAX_HERO_LEVEL) return { ok: false };

  const cost = getHeroUpgradeCost(heroId, curLv);
  if (!cost) return { ok: false };
  const spareCopies = state.heroCopies[heroId] ?? 0;
  if (spareCopies < cost.copiesRequired || state.emeralds < cost.emeraldsRequired) {
    return { ok: false };
  }

  const nextCopies = { ...state.heroCopies };
  const remCopies = spareCopies - cost.copiesRequired;
  if (remCopies > 0) nextCopies[heroId] = remCopies;
  else delete nextCopies[heroId];

  state.emeralds -= cost.emeraldsRequired;
  state.heroCopies = nextCopies;
  state.heroLevels = {
    ...state.heroLevels,
    [heroId]: curLv + 1,
  };
  return { ok: true, nextLevel: curLv + 1, heroName: def.name };
}

export function salvageGearInEconomy(
  state: EconomyStateBag,
  itemId: string,
  qty = 1
): number {
  const unitValue = getGearSalvageValue(itemId);
  if (!unitValue) return 0;
  const owned = state.inventory.gear[itemId] ?? 0;
  if (owned <= 0) return 0;
  const minKeep = getEquippedCountsAcrossLoadouts(state.heroLoadouts).gear.get(itemId) ?? 0;
  const maxSalvage = Math.max(0, owned - minKeep);
  const actual = Math.min(Math.max(1, qty), maxSalvage);
  if (actual <= 0) return 0;
  const refund = actual * unitValue;
  const nextGear = { ...state.inventory.gear };
  nextGear[itemId] = owned - actual;
  if (nextGear[itemId] <= 0) delete nextGear[itemId];
  state.inventory = { gear: nextGear, runes: { ...state.inventory.runes } };
  state.souls += refund;
  return refund;
}

export function salvageRuneInEconomy(
  state: EconomyStateBag,
  runeId: string,
  qty = 1
): number {
  const owned = state.inventory.runes[runeId] ?? 0;
  if (owned <= 0) return 0;
  const minKeep = getEquippedCountsAcrossLoadouts(state.heroLoadouts).runes.get(runeId) ?? 0;
  const maxSalvage = Math.max(0, owned - minKeep);
  const actual = Math.min(Math.max(1, qty), maxSalvage);
  if (actual <= 0) return 0;
  const refund = actual * getRuneSalvageValue(runeId);
  const nextRunes = { ...state.inventory.runes };
  nextRunes[runeId] = owned - actual;
  if (nextRunes[runeId] <= 0) delete nextRunes[runeId];
  state.inventory = { gear: { ...state.inventory.gear }, runes: nextRunes };
  state.souls += refund;
  return refund;
}

export function bulkSalvageExtrasInEconomy(
  state: EconomyStateBag
): { soulsGained: number; itemsSalvaged: number } {
  const res = bulkSalvageExtraLowRarity(state.inventory, state.heroLoadouts);
  if (res.itemsSalvaged > 0) {
    state.inventory = res.nextInventory;
    state.souls += res.soulsGained;
  }
  return { soulsGained: res.soulsGained, itemsSalvaged: res.itemsSalvaged };
}

export interface SellItemSelection {
  kind: 'gear' | 'rune';
  id: string;
  qty?: number;
}

/**
 * Batch-sells selected gear and runes directly from Armory while strictly locking
 * every copy currently equipped on ANY hero across the entire roster.
 */
export function sellSelectedItemsInEconomy(
  state: EconomyStateBag,
  selections: readonly SellItemSelection[]
): { soulsGained: number; itemsSold: number; skippedLocked: number } {
  if (!selections.length) {
    return { soulsGained: 0, itemsSold: 0, skippedLocked: 0 };
  }
  const equipped = getEquippedCountsAcrossLoadouts(state.heroLoadouts);
  const nextGear = { ...state.inventory.gear };
  const nextRunes = { ...state.inventory.runes };
  let soulsGained = 0;
  let itemsSold = 0;
  let skippedLocked = 0;

  for (const sel of selections) {
    const reqQty = Math.max(1, Math.floor(sel.qty ?? 1));
    if (sel.kind === 'gear') {
      const unitValue = getGearSalvageValue(sel.id);
      const owned = nextGear[sel.id] ?? 0;
      const minKeep = equipped.gear.get(sel.id) ?? 0;
      const sellable = Math.max(0, owned - minKeep);
      if (!unitValue || owned <= 0 || sellable <= 0) {
        if (owned > 0 && sellable <= 0) skippedLocked += 1;
        continue;
      }
      const actual = Math.min(reqQty, sellable);
      nextGear[sel.id] = owned - actual;
      if (nextGear[sel.id] <= 0) delete nextGear[sel.id];
      soulsGained += actual * unitValue;
      itemsSold += actual;
    } else {
      const unitValue = getRuneSalvageValue(sel.id);
      const owned = nextRunes[sel.id] ?? 0;
      const minKeep = equipped.runes.get(sel.id) ?? 0;
      const sellable = Math.max(0, owned - minKeep);
      if (!unitValue || owned <= 0 || sellable <= 0) {
        if (owned > 0 && sellable <= 0) skippedLocked += 1;
        continue;
      }
      const actual = Math.min(reqQty, sellable);
      nextRunes[sel.id] = owned - actual;
      if (nextRunes[sel.id] <= 0) delete nextRunes[sel.id];
      soulsGained += actual * unitValue;
      itemsSold += actual;
    }
  }

  if (itemsSold > 0) {
    state.inventory = { gear: nextGear, runes: nextRunes };
    state.souls += soulsGained;
  }
  return { soulsGained, itemsSold, skippedLocked };
}
