import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { EMPTY_LOADOUT, GEAR_BY_ID, GEAR_CATALOG_LIST, RAINBOW_CARDS, cloneLoadout } from '../src/game/features/gearCatalog.ts';
import { EXPANSION_GEAR } from '../src/game/features/gearExpansion.ts';
import {
  canEquipGearInLoadout, computeHeroStatsWithLoadout, DEFAULT_GACHA_PITY,
  generateShopRotation, getGearSalvageValue, performGachaPulls, RAINBOW_DROP_RATE,
  sanitizeLoadoutForInventory,
} from '../src/game/features/gearEngine.ts';
import { createDefaultSave, loadSaveData } from '../src/game/features/relicsAndSave.ts';

const emptyInventory = { gear: {}, runes: {} };

test('the 34 standard additions have complete data and can each be drawn from their rarity', (t) => {
  const baseRolls = { epic: 0.2, legendary: 0.06, mythic: 0.01 };
  assert.equal(new Set(GEAR_CATALOG_LIST.map(({ id }) => id)).size, 68);
  assert.equal(RAINBOW_CARDS.length, 4);
  for (const [tier, expected] of Object.entries({ epic: 10, legendary: 10, mythic: 14 })) {
    const additions = EXPANSION_GEAR.filter(({ rarity }) => rarity === tier);
    const pool = GEAR_CATALOG_LIST.filter(({ rarity }) => rarity === tier);
    assert.equal(additions.length, expected);
    for (const item of additions) {
      const index = pool.findIndex(({ id }) => id === item.id);
      assert.ok(item.name && item.icon && item.passiveDesc && GEAR_BY_ID[item.id].statLines.length);
      const rolls = [0.9, baseRolls[tier], 0.9, (index + 0.5) / pool.length];
      const mock = t.mock.method(Math, 'random', () => rolls.shift());
      const pull = performGachaPulls(1, DEFAULT_GACHA_PITY, emptyInventory);
      mock.mock.restore();
      assert.equal(pull.results[0].id, item.id);
    }
  }
  assert.equal(GEAR_BY_ID.wpn_iron_edge.stats.atkPct, 0.03);
  assert.equal(GEAR_BY_ID.wpn_mythic_godslayer.stats.atkPct, 0.1);
  // Anti-burst, anti-crit, and mana/energy regen additions
  for (const id of [
    'arm_aegis_dampener',
    'cor_mana_wellspring',
    'arm_ironveil_anti_crit',
    'cor_astral_chalice',
    'arm_mythic_bastion_heart',
    'cor_mythic_eternal_font',
  ]) {
    assert.ok(GEAR_BY_ID[id], `missing new gear ${id}`);
  }
  const defensiveLoadout = cloneLoadout(EMPTY_LOADOUT);
  defensiveLoadout.slots.armor = 'arm_mythic_bastion_heart';
  defensiveLoadout.slots.core = 'cor_mythic_eternal_font';
  const stats = computeHeroStatsWithLoadout('kazetsu', defensiveLoadout);
  assert.ok(stats.burstMitigationPct > 0 && stats.burstMitigationPct <= 0.45);
  assert.ok(stats.critResistPct > 0 && stats.critResistPct <= 0.45);
  assert.ok(stats.energyRegenPerSec > 0 && stats.energyRegenPerSec <= 8.0);
});

test('rainbow rolls are exact, unique within x10 and preserve the standard guarantee', (t) => {
  assert.equal(RAINBOW_DROP_RATE, 1 / 10000);
  const rolls = RAINBOW_CARDS.flatMap(() => [0.00009, 0.999]);
  t.mock.method(Math, 'random', () => rolls.shift() ?? 0.5);
  const pity = { pullsSinceEpic: 9, pullsSinceLegendary: 29, totalPulls: 29 };
  const batch = performGachaPulls(10, pity, emptyInventory);
  assert.deepEqual(batch.results.slice(0, 4).map(({ id }) => id), RAINBOW_CARDS.map(({ id }) => id).reverse());
  assert.equal(batch.results[4].pityTriggered, 'legendary');
  assert.equal(batch.nextPity.totalPulls, 39);
  for (const card of RAINBOW_CARDS) assert.equal(batch.nextInventory.gear[card.id], 1);
  assert.deepEqual(emptyInventory.gear, {});

  rolls.push(RAINBOW_DROP_RATE, 0.9, 0.9, 0);
  assert.equal(performGachaPulls(1, DEFAULT_GACHA_PITY, emptyInventory).results[0].rarity, 'common');
});

test('rainbow cards are exclusive to gacha, save as one copy and share the Mythic limit', (t) => {
  const [card] = RAINBOW_CARDS;
  const engine = Object.create(StickmanGameEngine.prototype);
  engine.inventory = { gear: { [card.id]: 1 }, runes: {} };
  engine.souls = 10000;
  assert.equal(engine.buyShopGear(card.id), false);
  assert.equal(engine.salvageGear(card.id), 0);
  assert.equal(getGearSalvageValue(card.id), 0);
  assert.equal(engine.inventory.gear[card.id], 1);
  assert.equal(engine.souls, 10000);
  assert.ok(generateShopRotation().gearIds.every((id) => GEAR_BY_ID[id].rarity !== 'rainbow'));

  const set = cloneLoadout(EMPTY_LOADOUT);
  set.slots.weapon = 'wpn_mythic_godslayer';
  assert.equal(canEquipGearInLoadout(set, card.id).allowed, false);
  set.slots.core = card.id;
  const saved = createDefaultSave();
  saved.inventory.gear[card.id] = 9;
  saved.inventory.gear[set.slots.weapon] = 1;
  saved.heroLoadouts.kazetsu = set;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true, value: { localStorage: { getItem: () => JSON.stringify(saved) } },
  });
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  });
  const restored = loadSaveData();
  assert.equal(restored.inventory.gear[card.id], 1);
  assert.equal(restored.heroLoadouts.kazetsu.slots.core, null);
  set.slots.weapon = null;
  assert.equal(sanitizeLoadoutForInventory(set, restored.inventory).slots.core, card.id);
});

test('hidden stats activate with a card and reflection is capped and nonlethal', () => {
  const [defense, offense] = RAINBOW_CARDS;
  const loadout = cloneLoadout(EMPTY_LOADOUT);
  const base = computeHeroStatsWithLoadout('kazetsu', loadout);
  loadout.slots.core = defense.id;
  const defensive = computeHeroStatsWithLoadout('kazetsu', loadout);
  assert.ok(defensive.maxHp > base.maxHp);
  assert.equal(defensive.reflectPct, 0.1);
  assert.ok(defensive.lifestealPct > base.lifestealPct);
  loadout.slots.core = offense.id;
  const offensive = computeHeroStatsWithLoadout('kazetsu', loadout);
  assert.ok(offensive.effectiveAtk > base.effectiveAtk);
  assert.equal(offensive.lowHpDmgBonus, 0.12);
  assert.equal(offensive.reflectPct, 0);

  const engine = Object.create(StickmanGameEngine.prototype);
  const source = { hp: 100, x: 500, y: 500, stance: 'kazetsu', invincibleTimer: 0 };
  Object.assign(engine, {
    phase: 'playing', mode: 'campaign', player: { hp: 100 }, stats: defensive,
    vfx: { spawnFloatingText: () => {} },
  });
  engine.reflectGearDamage(0, source);
  assert.equal(source.hp, 100);
  engine.reflectGearDamage(1000, source);
  assert.equal(source.hp, 100 - Math.floor(defensive.baseAtk * 0.45));
  source.hp = 2;
  engine.reflectGearDamage(50, source);
  assert.equal(source.hp, 1);
});
