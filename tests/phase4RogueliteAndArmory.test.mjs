import assert from 'node:assert/strict';
import test from 'node:test';
import { getEquippedHoldersForItem, getInventoryForHero } from '../src/game/features/gearEngine.ts';
import { GEAR_CATALOG_LIST, RUNE_CATALOG_LIST, EMPTY_LOADOUT, cloneLoadout } from '../src/game/features/gearCatalog.ts';
import {
  buildActiveLoadoutKey,
  computeSellSummary,
  swapConflictingMythicInDraft,
  toggleGearInDraft,
} from '../src/components/armory/armoryHelpers.ts';
import {
  EXPEDITION_HAZARD_COMBOS,
  EXPEDITION_MUTATIONS,
  computeMutationMods,
  rollMutationChoices,
} from '../src/game/features/expeditionMutations.ts';
import { ExpeditionRunManager } from '../src/game/features/expeditionMode.ts';
import { MAP_PHYSICS_CONFIG, MapPhysicsController } from '../src/game/features/mapPhysics.ts';

test('Armory shared gear lookup identifies other-hero holders without hiding owned items', () => {
  const loadouts = {
    kazetsu: { slots: { weapon: 'wpn_1', armor: null, mobility: null, core: null }, runes: { crimson: 'rune_1', azure: null, amber: null } },
    alkone: { slots: { weapon: 'wpn_2', armor: null, mobility: null, core: null }, runes: { crimson: null, azure: null, amber: null } },
  };
  assert.deepEqual(getEquippedHoldersForItem(loadouts, 'wpn_1', 'gear', 'alkone'), ['kazetsu']);
  assert.deepEqual(getEquippedHoldersForItem(loadouts, 'wpn_1', 'gear', 'kazetsu'), []);
  assert.deepEqual(getEquippedHoldersForItem(loadouts, 'rune_1', 'rune', 'alkone'), ['kazetsu']);

  const inv = { gear: { wpn_1: 1, wpn_2: 2 }, runes: { rune_1: 1 } };
  const availForAlkone = getInventoryForHero(inv, loadouts, 'alkone');
  assert.equal(availForAlkone.gear.wpn_1, undefined); // locked by kazetsu (0 available)
  assert.equal(availForAlkone.gear.wpn_2, 2); // alkone still sees own copy
});

test('Expedition Roguelite Mutations roll unique unowned picks and reset cleanly per run', () => {
  assert.equal(EXPEDITION_MUTATIONS.length, 8);
  const owned = ['parry_shockwave', 'volt_blade'];
  const picks = rollMutationChoices(owned, 3, () => 0.25);
  assert.equal(picks.length, 3);
  assert.ok(picks.every((p) => !owned.includes(p.id)));
  assert.equal(new Set(picks.map((p) => p.id)).size, 3);

  const mods = computeMutationMods(['domino_launcher', 'risk_catalyst']);
  assert.equal(mods.dominoDmgMult, 1.6);
  assert.equal(mods.knockbackMult, 1.55);
  assert.equal(mods.riskCatalyst, true);
  assert.equal(mods.phantomDodge, false);

  const mgr = new ExpeditionRunManager();
  mgr.startNewRun();
  mgr.addMutation('parry_shockwave');
  mgr.addMutation('parry_shockwave'); // idempotent
  assert.deepEqual(mgr.activeMutations, ['parry_shockwave']);
  assert.deepEqual(mgr.getHudSnapshot()?.activeMutations, ['parry_shockwave']);

  // Act 1 graph includes at least one multi-map hazard combo room
  assert.ok(mgr.nodes.some((n) => Boolean(n.hazardComboId)));
  mgr.stop();
  assert.deepEqual(mgr.activeMutations, []);
});

test('MapPhysicsController.setupDual stacks Blood Moon Frenzy and Ice Physics simultaneously', () => {
  const combo = EXPEDITION_HAZARD_COMBOS.blood_frost;
  const mp = new MapPhysicsController();
  mp.setupDual(combo.primary, combo.secondary, 560, 0, 5000, 2500);

  const player = {
    x: 2500,
    y: 560,
    vx: 0,
    vy: 0,
    maxHp: 300,
    grounded: true,
    invincible: false,
    blocking: false,
    blockTime: 0,
    facing: 1,
  };
  const noopCb = {
    onDamagePlayer: () => {},
    onDrainPlayerEnergy: () => {},
    onGainPlayerEnergy: () => {},
    onDamageEnemy: () => {},
    onFloatingText: () => {},
  };

  assert.ok(mp.getGroundFrictionDamping() > 0.92); // Ice slide active
  mp.update(10.5, player, [], noopCb, false);
  assert.equal(mp.isBloodMoonActive(), true); // Blood Moon Frenzy active
  assert.equal(mp.getPlayerMoveMult(), MAP_PHYSICS_CONFIG.frostbiteMoveMult); // Chill buildup active
  assert.equal(mp.getPlayerHealMult(), MAP_PHYSICS_CONFIG.bloodMoonPlayerHealMult);
  const alert = mp.getHudAlert();
  assert.ok(alert && alert.label.includes('+')); // Combined dual-hazard alert
});

test('armoryHelpers pure functions handle loadout keys, mythic conflict swaps, and batch sell totals', () => {
  const mythicItems = GEAR_CATALOG_LIST.filter((g) => g.rarity === 'mythic');
  const normalRune = RUNE_CATALOG_LIST.find((r) => r.rarity === 'epic' || r.rarity === 'legendary');
  assert.ok(mythicItems.length >= 2 && normalRune);

  const [m1, m2] = mythicItems;
  const base = cloneLoadout(EMPTY_LOADOUT);
  const first = toggleGearInDraft(base, m1.id);
  assert.equal(first.warning, null);
  assert.equal(first.nextLoadout.slots[m1.slot], m1.id);

  // Equipping a second mythic triggers conflict warning when different slot
  const otherMythic = mythicItems.find((m) => m.slot !== m1.slot);
  assert.ok(otherMythic);
  const conflict = toggleGearInDraft(first.nextLoadout, otherMythic.id);
  assert.ok(conflict.warning);
  assert.equal(conflict.warning.conflictingSlot, m1.slot);
  assert.equal(conflict.warning.pendingItemId, otherMythic.id);

  const swapped = swapConflictingMythicInDraft(first.nextLoadout, conflict.warning);
  assert.equal(swapped.slots[m1.slot], null);
  assert.equal(swapped.slots[otherMythic.slot], otherMythic.id);

  // Toggling same item off clears the slot
  const removed = toggleGearInDraft(swapped, otherMythic.id);
  assert.equal(removed.nextLoadout.slots[otherMythic.slot], null);

  // Active loadout key changes deterministically with slot state
  assert.notEqual(buildActiveLoadoutKey('ronin', base), buildActiveLoadoutKey('ronin', swapped));

  // Batch sell totals compute souls & high-rarity confirmation flag accurately
  const summary = computeSellSummary({
    [`gear:${m2.id}`]: 1,
    [`rune:${normalRune.id}`]: 2,
  });
  assert.equal(summary.totalItems, 3);
  assert.equal(summary.hasHighRarity, true);
  assert.ok(summary.totalSouls > 0);
  assert.equal(summary.selections.length, 2);
});
