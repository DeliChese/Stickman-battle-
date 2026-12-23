import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultSave } from '../src/game/features/relicsAndSave.ts';
import {
  applyAdminGrantsToSave,
  extractPlayerSaveSummary,
  summarizeGrantRewards,
} from '../src/game/features/cloudGrants.ts';
import { isExpansionMapUnlocked } from '../src/config/balanceRules.ts';
import { MAX_HERO_LEVEL } from '../src/game/features/heroProgression.ts';
import {
  CIRCUIT_NODES,
  getHeroOwnedCircuitNodes,
  resolveCircuitNodeLinePath,
} from '../src/game/features/heroCircuitGrid.ts';
import { useCircuitLineTicketInEconomy } from '../src/game/features/progressionEconomyService.ts';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { isHeroOwned } from '../src/game/features/heroTierSystem.ts';

test('applyAdminGrantsToSave grants coins, tickets, heroes, levels, maps, circuit unlock, and extra payload', () => {
  const base = createDefaultSave();
  const sampleNode = CIRCUIT_NODES[0];
  assert.ok(sampleNode);

  const { nextSave, appliedGrantIds, summaries } = applyAdminGrantsToSave(base, [
    {
      id: 101,
      user_id: 'u1',
      title: 'Thư chào mừng',
      message: 'Chúc bạn chơi vui!',
      add_coins: 5000,
      add_emeralds: 120,
      add_circuit_cores: 10,
      add_crimson_rubies: 6,
      add_circuit_line_tickets: 3,
      unlock_heroes: ['chronos', 'kensei'],
      hero_level_set: { chronos: 999 },
      unlock_expansion_map: 'map8',
      unlock_circuit_tier: true,
      extra_payload: {
        gear: { ronin_blade: 2 },
        runes: { crit_ruby: 1 },
        circuitNodes: {
          chronos: [sampleNode.id],
        },
      },
    },
    {
      id: 102,
      user_id: 'u1',
      title: 'Đã nhận trước đó',
      add_coins: 99999,
      claimed_at: '2026-12-23T00:00:00Z',
    },
  ]);

  assert.deepEqual(appliedGrantIds, [101]);
  assert.equal(summaries.length, 1);
  assert.match(summaries[0], /Thư chào mừng/);
  assert.match(summaries[0], /Coins/);
  assert.match(summaries[0], /Thẻ Mở Line/);

  assert.equal(nextSave.souls, base.souls + 5000);
  assert.equal(nextSave.emeralds, base.emeralds + 120);
  assert.equal(nextSave.circuitCores, (base.circuitCores ?? 0) + 10);
  assert.equal(nextSave.crimsonRubies, (base.crimsonRubies ?? 0) + 6);
  assert.equal(nextSave.circuitLineTickets, 3);

  assert.equal(isHeroOwned('chronos', nextSave.heroLevels, nextSave.heroCopies, CHARACTER_DEFINITIONS.chronos.tier), true);
  assert.equal(isHeroOwned('kensei', nextSave.heroLevels, nextSave.heroCopies, CHARACTER_DEFINITIONS.kensei.tier), true);
  assert.equal(nextSave.heroLevels.chronos, MAX_HERO_LEVEL);

  assert.ok(nextSave.campaignProgress.unlockedMaps.includes('astral_void_spire'));
  assert.equal(nextSave.campaignProgress.clearedStages.astral_void_spire, 15);
  assert.equal(isExpansionMapUnlocked(nextSave.campaignProgress, nextSave.expansionProgress, 'map6'), true);
  assert.equal(isExpansionMapUnlocked(nextSave.campaignProgress, nextSave.expansionProgress, 'map7'), true);
  assert.equal(isExpansionMapUnlocked(nextSave.campaignProgress, nextSave.expansionProgress, 'map8'), true);

  assert.equal(nextSave.inventory.gear.ronin_blade, (base.inventory.gear.ronin_blade ?? 0) + 2);
  assert.equal(nextSave.inventory.runes.crit_ruby, (base.inventory.runes.crit_ruby ?? 0) + 1);
  assert.ok(nextSave.heroCircuits.chronos.ownedNodes.includes(sampleNode.id));
  assert.ok(nextSave.heroCircuits.chronos.unlockedNodes.includes(sampleNode.id));

  const summary = extractPlayerSaveSummary(nextSave);
  assert.equal(summary.coins, nextSave.souls);
  assert.equal(summary.emeralds, nextSave.emeralds);
  assert.equal(summary.circuit_cores, nextSave.circuitCores);
  assert.equal(summary.crimson_rubies, nextSave.crimsonRubies);
  assert.equal(summary.circuit_line_tickets, 3);
  assert.ok(summary.owned_heroes_count >= 3);

  const badges = summarizeGrantRewards({ add_coins: 1000, add_circuit_line_tickets: 2 });
  assert.ok(badges.some((b) => b.includes('Xu Vàng (Coins)')));
  assert.ok(badges.some((b) => b.includes('Thẻ Mở Line')));
});

test('applyAdminGrantsToSave supports legacy add_souls fallback, unlock_heroes=all, and campaign maps', () => {
  const base = createDefaultSave();
  const { nextSave } = applyAdminGrantsToSave(base, [
    {
      id: 201,
      user_id: 'u2',
      add_souls: 750,
      unlock_heroes: ['all'],
      unlock_campaign_map: 'thunder_citadel',
    },
  ]);

  assert.equal(nextSave.souls, base.souls + 750);
  assert.ok(nextSave.campaignProgress.unlockedMaps.includes('crimson_moon'));
  assert.ok(nextSave.campaignProgress.unlockedMaps.includes('sakura_ruins'));
  assert.ok(nextSave.campaignProgress.unlockedMaps.includes('thunder_citadel'));
  assert.equal(nextSave.campaignProgress.unlockedMaps.includes('obsidian_foundry'), false);
  const summary = extractPlayerSaveSummary(nextSave);
  assert.equal(summary.owned_heroes_count, 27);
});

test('useCircuitLineTicketInEconomy unlocks full tier line for free and deducts 1 ticket', () => {
  const path = resolveCircuitNodeLinePath('v_3a');
  assert.ok(path.includes('v_1'));
  assert.ok(path.includes('v_2a'));
  assert.ok(path.includes('v_3a'));

  const bag = {
    souls: 100,
    emeralds: 0,
    circuitCores: 0,
    crimsonRubies: 0,
    circuitForges: 0,
    circuitLineTickets: 1,
    inventory: { gear: {}, runes: {} },
    heroLoadouts: {},
    circuitLibrary: [],
    heroCircuits: {},
    heroLevels: { ronin: 1 },
    heroCopies: { ronin: 1 },
    heroShards: {},
    heroGachaPity: { totalPulls: 0, pullsSinceS: 0, pullsSinceSPlus: 0 },
    emeraldGachaPity: { totalPulls: 0, pullsSinceSPlus: 0, pullsSinceSS: 0 },
    gachaPity: { pullsSinceEpic: 0, pullsSinceLegendary: 0, totalPulls: 0 },
    shopRotation: { gearIds: [], runeIds: [], refreshCount: 0 },
  };

  // Blocked during combat
  assert.equal(useCircuitLineTicketInEconomy(bag, 'ronin', ['v_3a'], true).ok, false);
  assert.equal(bag.circuitLineTickets, 1);

  const res = useCircuitLineTicketInEconomy(bag, 'ronin', ['v_3a'], false);
  assert.equal(res.ok, true);
  assert.ok(res.unlockedCount >= 3);
  assert.equal(bag.circuitLineTickets, 0);
  // Zero resources consumed
  assert.equal(bag.souls, 100);
  assert.equal(bag.circuitCores, 0);
  assert.equal(bag.crimsonRubies, 0);

  const owned = getHeroOwnedCircuitNodes(bag.heroCircuits.ronin);
  assert.ok(owned.includes('v_1'));
  assert.ok(owned.includes('v_2a'));
  assert.ok(owned.includes('v_3a'));

  // Fails when out of tickets
  assert.equal(useCircuitLineTicketInEconomy(bag, 'ronin', ['o_3a'], false).ok, false);
});
