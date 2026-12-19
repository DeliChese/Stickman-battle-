import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import {
  getHeroEffectivePullRatePct,
  pickWeightedHeroFromBucket,
} from '../src/game/features/heroTierSystem.ts';
import {
  KOHANO_CONFIG,
  KohanoController,
  computeKohanoChokeSlamDamage,
  rollKohanoCloneCount,
} from '../src/game/heroes/kohano.ts';
import { ENADER_CONFIG, EnaderController } from '../src/game/heroes/enader.ts';

test('Enader has SS rank, 260 base HP, and 0.25 gacha weight (4x rarer than standard SS)', () => {
  const enader = CHARACTER_DEFINITIONS.enader;
  assert.equal(enader.tier, 'SS');
  assert.equal(enader.stats.maxHp, 260);
  assert.equal(enader.gachaWeight, 0.25);

  const otherSs = CHARACTER_LIST.find((h) => h.tier === 'SS' && h.id !== 'enader');
  assert.ok(otherSs, 'expected at least one standard SS hero for rate comparison');

  const enaderHeroPct = getHeroEffectivePullRatePct(CHARACTER_LIST, 'enader', 'hero');
  const standardHeroPct = getHeroEffectivePullRatePct(CHARACTER_LIST, otherSs.id, 'hero');
  assert.ok(Math.abs(enaderHeroPct * 4 - standardHeroPct) < 1e-6);

  const enaderShardPct = getHeroEffectivePullRatePct(CHARACTER_LIST, 'enader', 'shards');
  const standardShardPct = getHeroEffectivePullRatePct(CHARACTER_LIST, otherSs.id, 'shards');
  assert.ok(Math.abs(enaderShardPct * 4 - standardShardPct) < 1e-6);

  const ssBucket = CHARACTER_LIST.filter((h) => h.tier === 'SS');
  let enaderPicks = 0;
  const samples = 1000;
  for (let i = 0; i < samples; i++) {
    const picked = pickWeightedHeroFromBucket(ssBucket, () => i / samples);
    if (picked.id === 'enader') enaderPicks++;
  }
  const totalWeight = ssBucket.reduce((acc, h) => acc + (h.gachaWeight ?? 1), 0);
  const expectedShare = 0.25 / totalWeight;
  assert.ok(Math.abs(enaderPicks / samples - expectedShare) < 0.02);
});

test('Enader E spawns 10 NPCs at 150 HP, keeps city until all 10 die, and gates Q sniper', () => {
  const ctrl = new EnaderController();
  assert.equal(ctrl.canActivateSniper(), false);

  ctrl.activateCityIllusion(2500, 560, 5000);
  assert.equal(ctrl.cityActive, true);
  assert.equal(ctrl.npcs.length, 10);
  assert.ok(ctrl.npcs.every((npc) => npc.maxHp === ENADER_CONFIG.npcMaxHp && npc.hp === 150));
  assert.equal(ctrl.stealthTimer, 5.0);
  assert.equal(ctrl.canActivateSniper(), true);

  assert.equal(ctrl.activateSniper(), true);
  assert.equal(ctrl.sniperActive, true);

  // Move NPCs near Enader and damage them down to 1 remaining
  ctrl.npcs.forEach((npc) => {
    npc.x = 2500;
    npc.y = 560;
  });
  for (let i = 0; i < 9; i++) {
    const res = ctrl.interceptDamageNear(2500, 516, 150, 120);
    assert.equal(res.intercepted, true);
    assert.equal(res.npcKilled, true);
    assert.equal(res.cityEnded, false);
    assert.equal(ctrl.cityActive, true);
  }
  assert.equal(ctrl.npcs.length, 1);

  // Killing the 10th NPC ends both city illusion and sniper mode
  const last = ctrl.interceptDamageNear(2500, 516, 150, 120);
  assert.equal(last.cityEnded, true);
  assert.equal(ctrl.cityActive, false);
  assert.equal(ctrl.sniperActive, false);
  assert.equal(ctrl.cityCooldownPending, true);

  // When no NPCs are nearby, Enader takes damage normally even while stealth timer > 0
  ctrl.stealthTimer = 3;
  const unblocked = ctrl.interceptDamageNear(2500, 516, 50, 120);
  assert.equal(unblocked.intercepted, false);
});

test('Kohano has S+ rank, clone count 5-7, bossMarkScale 0.7 choke slam, escape window, and F blink cooldown', () => {
  const kohano = CHARACTER_DEFINITIONS.kohano;
  assert.equal(kohano.tier, 'S+');
  assert.equal(kohano.role, 'assassin');

  for (let i = 0; i < 40; i++) {
    const count = rollKohanoCloneCount(() => i / 40);
    assert.ok(count >= 5 && count <= 7);
  }

  const normalSlam = computeKohanoChokeSlamDamage(100, 1.0, false, true);
  const bossSlam = computeKohanoChokeSlamDamage(100, 1.0, true, true);
  const noBreakSlam = computeKohanoChokeSlamDamage(100, 1.0, false, false);
  assert.ok(normalSlam > noBreakSlam);
  assert.ok(Math.abs(bossSlam / normalSlam - KOHANO_CONFIG.bossMarkScale) < 0.02);

  const ctrl = new KohanoController();
  assert.equal(ctrl.consumeEscapeWindow(), false);
  ctrl.markEHit(5.0);
  assert.equal(ctrl.lastSilencedTimer, 5.0);
  assert.equal(ctrl.consumeEscapeWindow(), true);
  assert.equal(ctrl.consumeEscapeWindow(), false);

  const firstBlink = ctrl.triggerBlink(1000, 560, 1, { x: 1400, y: 560 }, 5000);
  assert.ok(firstBlink !== null && firstBlink.x > 1000);
  assert.equal(ctrl.blinkCooldown, KOHANO_CONFIG.fBlinkCooldown);
  assert.equal(ctrl.triggerBlink(1000, 560, 1, { x: 1400, y: 560 }, 5000), null);
});
