import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import {
  EMERALD_GACHA_SINGLE_COST,
  EMERALD_GACHA_TEN_COST,
  rollEmeraldGachaBatch,
} from '../src/game/features/heroTierSystem.ts';
import { createDefaultSave, loadSaveData } from '../src/game/features/relicsAndSave.ts';

test('dedicated emerald gacha pays the configured tiers and resets pity on high drops', (t) => {
  let roll = 0;
  t.mock.method(Math, 'random', () => roll);
  for (const [random, amount] of [
    [0.1, 1], [0.5, 3], [0.8, 4], [0.9, 9], [0.98, 17], [0.999, 40],
  ]) {
    roll = random;
    const result = rollEmeraldGachaBatch({ pullsSinceRare: 3, totalPulls: 10 }, 1);
    assert.equal(result.results[0].amount, amount);
    assert.equal(result.results[0].label, `${amount} Ngọc`);
    assert.equal(result.totalEmeralds, amount);
    assert.equal(result.nextPity.pullsSinceRare, amount >= 9 ? 0 : 4);
  }
});

test('a saved pity streak carries into a ten-pull and its rewards credit the existing wallet', (t) => {
  let save = JSON.stringify({
    ...createDefaultSave(),
    souls: EMERALD_GACHA_TEN_COST + EMERALD_GACHA_SINGLE_COST,
    emeralds: 28,
    emeraldGachaPity: { pullsSinceRare: 18, totalPulls: 48 },
  });
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: {
      getItem: () => save,
      setItem: (_key, value) => { save = value; },
    } },
  });
  t.after(() => {
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else delete globalThis.window;
  });
  t.mock.method(sound, 'playUiClick', () => {});
  const game = new StickmanGameEngine({}, () => {});
  t.mock.method(Math, 'random', () => 0.5);
  const batch = game.rollEmeraldGacha(10);
  assert.equal(batch.length, 10);
  assert.deepEqual(batch.filter((pull) => pull.pityTriggered).map((pull) => pull.amount), [9]);
  assert.equal(batch[1].pityTriggered, true);
  const savedBatch = loadSaveData();
  assert.equal(savedBatch.emeralds, 64);
  assert.equal(savedBatch.souls, EMERALD_GACHA_SINGLE_COST);
  assert.deepEqual(savedBatch.emeraldGachaPity, { pullsSinceRare: 8, totalPulls: 58 });

  assert.equal(game.rollEmeraldGacha(1)[0].amount, 3);
  assert.equal(loadSaveData().emeralds, 67);
  assert.equal(loadSaveData().souls, 0);
  assert.equal(game.rollEmeraldGacha(1), null);
  assert.equal(loadSaveData().emeraldGachaPity.totalPulls, 59);
});
