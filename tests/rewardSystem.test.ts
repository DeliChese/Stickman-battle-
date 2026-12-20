import assert from 'node:assert/strict';
import test from 'node:test';
import { BALANCE_RULES } from '../src/config/balanceRules';
import { CHARACTER_LIST } from '../src/game/classes';
import { createStarterInventory } from '../src/game/features/gearCatalog';
import {
  applyHardcoreMilestoneRewardToState,
  applyNormalRewardToState,
  formatDuplicateHeroConversionVi,
  isHardcoreMilestoneStage,
  resolveDuplicateHeroConversion,
  rollHardcoreMilestoneReward,
  rollNormalExpansionClearReward,
  type MutableRewardInventory,
} from '../src/game/features/rewardSystem';
import type { DuplicateHeroTier, ExpansionMapId } from '../src/types/mapExpansion';

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    // Mulberry32 deterministic PRNG
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFreshState(): MutableRewardInventory {
  return {
    souls: 0,
    emeralds: 0,
    heroLevels: { kazetsu: 1 },
    heroCopies: {},
    heroShards: {},
    inventory: createStarterInventory(),
  };
}

test('milestone stage detector matches only stages 5, 10, 15, 20', () => {
  for (let stage = 1; stage <= 20; stage++) {
    const expected = stage === 5 || stage === 10 || stage === 15 || stage === 20;
    assert.equal(isHardcoreMilestoneStage(stage), expected, `Stage ${stage} mismatch`);
  }
});

test('10,000 simulated Hardcore milestone rolls respect weight distribution, ranges, and single-reward rule', () => {
  const ROLLS = 10_000;
  const maps: Array<{ id: ExpansionMapId; num: 6 | 7 | 8 }> = [
    { id: 'map6', num: 6 },
    { id: 'map7', num: 7 },
    { id: 'map8', num: 8 },
  ];

  for (const { id, num } of maps) {
    const rng = createSeededRng(1000 + num * 77);
    const counts = { SOULS: 0, SHARDS: 0, EMERALDS: 0, FULL_HERO: 0 };
    const heroTierCounts: Record<DuplicateHeroTier, number> = { A: 0, S: 0, 'S+': 0 };

    const soulsRange = BALANCE_RULES.hardcoreMilestoneSouls[num];
    const shardsRange = BALANCE_RULES.hardcoreMilestoneShards[num];
    const emeraldsRange = BALANCE_RULES.hardcoreMilestoneEmeralds[num];
    const subWeights = BALANCE_RULES.hardcoreMilestoneFullHeroSubWeights[num];

    for (let i = 0; i < ROLLS; i++) {
      const reward = rollHardcoreMilestoneReward(id, 5, { heroLevels: { kazetsu: 1 } }, rng);
      counts[reward.kind] += 1;

      if (reward.kind === 'SOULS') {
        assert.ok(reward.soulsEarned >= soulsRange.min && reward.soulsEarned <= soulsRange.max);
        assert.equal(reward.emeraldsEarned, 0);
        assert.equal(reward.shardAmount, undefined);
        assert.equal(reward.heroId, undefined);
      } else if (reward.kind === 'SHARDS') {
        assert.ok(reward.shardAmount !== undefined);
        assert.ok(reward.shardAmount >= shardsRange.min && reward.shardAmount <= shardsRange.max);
        assert.equal(reward.soulsEarned, 0);
        assert.equal(reward.emeraldsEarned, 0);
        assert.ok(reward.heroTier === 'A' || reward.heroTier === 'S' || reward.heroTier === 'S+');
      } else if (reward.kind === 'EMERALDS') {
        assert.ok(reward.emeraldsEarned >= emeraldsRange.min && reward.emeraldsEarned <= emeraldsRange.max);
        assert.equal(reward.soulsEarned, 0);
        assert.equal(reward.shardAmount, undefined);
        assert.equal(reward.heroId, undefined);
      } else if (reward.kind === 'FULL_HERO') {
        assert.ok(reward.heroTier === 'A' || reward.heroTier === 'S' || reward.heroTier === 'S+');
        heroTierCounts[reward.heroTier] += 1;
        assert.equal(reward.emeraldsEarned, 0);
        assert.equal(reward.isDuplicate, false);
      }
    }

    assert.equal(counts.SOULS + counts.SHARDS + counts.EMERALDS + counts.FULL_HERO, ROLLS);

    const pct = (n: number) => n / ROLLS;
    // Statistical tolerance: ±2.0 percentage points for top-level 10k binomial trials
    assert.ok(Math.abs(pct(counts.SOULS) - 0.40) < 0.02, `${id} SOULS ratio ${pct(counts.SOULS)}`);
    assert.ok(Math.abs(pct(counts.SHARDS) - 0.30) < 0.02, `${id} SHARDS ratio ${pct(counts.SHARDS)}`);
    assert.ok(Math.abs(pct(counts.EMERALDS) - 0.22) < 0.02, `${id} EMERALDS ratio ${pct(counts.EMERALDS)}`);
    assert.ok(Math.abs(pct(counts.FULL_HERO) - 0.08) < 0.015, `${id} FULL_HERO ratio ${pct(counts.FULL_HERO)}`);

    // Check per-map sub-weights of Full Hero (out of all 10,000 rolls)
    assert.ok(
      Math.abs(pct(heroTierCounts.A) - subWeights.A) < 0.015,
      `${id} FULL_HERO A ratio ${pct(heroTierCounts.A)} vs ${subWeights.A}`
    );
    assert.ok(
      Math.abs(pct(heroTierCounts.S) - subWeights.S) < 0.01,
      `${id} FULL_HERO S ratio ${pct(heroTierCounts.S)} vs ${subWeights.S}`
    );
    assert.ok(
      Math.abs(pct(heroTierCounts['S+']) - subWeights['S+']) < 0.008,
      `${id} FULL_HERO S+ ratio ${pct(heroTierCounts['S+'])} vs ${subWeights['S+']}`
    );
  }
});

test('Emeralds never drop in Normal mode across 10,000 clears on Maps 6–8', () => {
  const rng = createSeededRng(424242);
  const state = makeFreshState();
  const mapIds: ExpansionMapId[] = ['map6', 'map7', 'map8'];

  for (let i = 0; i < 10_000; i++) {
    const mapId = mapIds[i % mapIds.length];
    const stage = (i % 20) + 1;
    const reward = rollNormalExpansionClearReward(mapId, stage, rng);
    assert.equal(reward.mode, 'NORMAL');
    assert.equal(reward.emeraldsEarned, 0);
    assert.ok(reward.soulsEarned > 0);
    assert.ok(reward.gearDrop.gearId.length > 0);
    applyNormalRewardToState(state, reward);
  }

  assert.equal(state.emeralds, 0, 'Normal mode must never award Emeralds');
  assert.ok(state.souls > 0);
  const totalGearCount = Object.values(state.inventory.gear).reduce((acc, n) => acc + n, 0);
  assert.ok(totalGearCount >= 10_000);
});

test('duplicate hero conversion grants exact shards + Souls and exact Vietnamese message for A, S, S+', () => {
  const cases: Array<{
    heroId: 'huyiyang' | 'takayo' | 'ronin';
    heroName: string;
    tier: DuplicateHeroTier;
    expectedShards: number;
    expectedSouls: number;
  }> = [
    { heroId: 'huyiyang', heroName: 'HUYIYANG', tier: 'A', expectedShards: 15, expectedSouls: 500 },
    { heroId: 'takayo', heroName: 'TAKAYO', tier: 'S', expectedShards: 20, expectedSouls: 1200 },
    { heroId: 'ronin', heroName: 'RONIN', tier: 'S+', expectedShards: 25, expectedSouls: 2500 },
  ];

  for (const c of cases) {
    const conv = resolveDuplicateHeroConversion(c.heroId, c.heroName, c.tier);
    assert.equal(conv.shards, c.expectedShards);
    assert.equal(conv.souls, c.expectedSouls);
    assert.equal(
      conv.duplicateMessageVi,
      formatDuplicateHeroConversionVi(c.heroName, c.expectedShards, c.expectedSouls)
    );
    assert.equal(
      conv.duplicateMessageVi,
      `Đã sở hữu ${c.heroName} → Quy đổi thành +${c.expectedShards} mảnh & +${c.expectedSouls} Souls`
    );

    const state = makeFreshState();
    state.heroLevels[c.heroId] = 1;
    applyHardcoreMilestoneRewardToState(state, {
      mode: 'HARDCORE',
      mapId: 'map8',
      stage: 20,
      kind: 'FULL_HERO',
      soulsEarned: conv.souls,
      emeraldsEarned: 0,
      heroId: c.heroId,
      heroName: c.heroName,
      heroTier: c.tier,
      isDuplicate: true,
      conversionShards: conv.shards,
      conversionSouls: conv.souls,
      shardAmount: conv.shards,
      duplicateMessageVi: conv.duplicateMessageVi,
    });
    assert.equal(state.heroShards[c.heroId], c.expectedShards);
    assert.equal(state.souls, c.expectedSouls);
    assert.equal(state.emeralds, 0);
  }
});

test('rolling a full hero when all eligible heroes are owned always converts cleanly', () => {
  // Always lands inside FULL_HERO bucket (0.95) for roll, then mid-range for hero/tier picks
  const state = makeFreshState();
  // Mark every playable A/S/S+ hero as owned via heroLevels
  for (const hero of CHARACTER_LIST) {
    if (hero.playable && (hero.tier === 'A' || hero.tier === 'S' || hero.tier === 'S+')) {
      state.heroLevels[hero.id] = 1;
    }
  }

  let seq = 0;
  const fixedValues = [0.95, 0.99, 0.0]; // FULL_HERO -> S+ tier -> first S+ hero
  const reward = rollHardcoreMilestoneReward(
    'map8',
    20,
    { heroLevels: state.heroLevels, heroCopies: state.heroCopies },
    () => fixedValues[seq++ % fixedValues.length]
  );

  assert.equal(reward.kind, 'FULL_HERO');
  assert.equal(reward.heroTier, 'S+');
  assert.equal(reward.isDuplicate, true);
  assert.equal(reward.conversionShards, 25);
  assert.equal(reward.conversionSouls, 2500);
  assert.match(reward.duplicateMessageVi ?? '', /^Đã sở hữu .+ → Quy đổi thành \+25 mảnh & \+2500 Souls$/);
});
