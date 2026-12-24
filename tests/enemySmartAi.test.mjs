import test from 'node:test';
import assert from 'node:assert/strict';

import {
  assessPlayerOpening,
  buildSmartProfile,
  computeEnemySmartProfile,
  computePincerFlankTargetX,
  computeSmartHeavyBias,
  evaluateEnemyAiSmartnessBenchmark,
  predictTargetXSmart,
  selectSmartBossSkillIntent,
  shouldHoldSwingIntoCounter,
} from '../src/game/features/enemySmartAi.ts';
import { computeSquadTacticalDirective } from '../src/game/features/squadAiDirector.ts';

test('progressive smartness scales smoothly from early Campaign (+4) to Endgame/Hardcore/Elite (+20)', () => {
  const early = computeEnemySmartProfile({ mode: 'campaign', mapId: 'crimson_moon', stage: 1, isHardcore: false });
  const mid = computeEnemySmartProfile({ mode: 'campaign', mapId: 'thunder_citadel', stage: 10, isHardcore: false });
  const late = computeEnemySmartProfile({ mode: 'campaign', mapId: 'map8', stage: 20, isExpansion: true, isHardcore: false });
  const hardcoreEnd = computeEnemySmartProfile({ mode: 'campaign', mapId: 'astral_void_spire', stage: 15, isHardcore: true, isBoss: true, isPhase2: true });
  const eliteT3 = computeEnemySmartProfile({ mode: 'elite', eliteTier: 3 });

  assert.equal(early.smartBonus, 4);
  assert.ok(mid.smartBonus > early.smartBonus && mid.smartBonus < late.smartBonus);
  assert.ok(late.smartBonus >= 19 && late.smartBonus <= 20);
  assert.equal(hardcoreEnd.smartBonus, 20);
  assert.equal(eliteT3.smartBonus, 20);
  assert.ok(hardcoreEnd.predictionSeconds > early.predictionSeconds);
  assert.ok(hardcoreEnd.reactionMult > early.reactionMult);
  assert.ok(hardcoreEnd.hazardForesightRadius > early.hazardForesightRadius);
});

test('predictive aim, pincer flanking, opening assessment, and counter discipline work deterministically', () => {
  const smart20 = buildSmartProfile(20);
  const legacy = buildSmartProfile(0);

  // Lead prediction clamps safely inside arena bounds
  const lead = predictTargetXSmart(800, 320, 0, 2000, smart20);
  const leadLegacy = predictTargetXSmart(800, 320, 0, 2000, legacy);
  assert.ok(lead > leadLegacy);
  assert.equal(predictTargetXSmart(1980, 500, 0, 2000, smart20), 1925);

  // Pincer flanking places 2 melee enemies on opposite sides of the player
  const peers = [{ id: 10, x: 700 }, { id: 11, x: 720 }];
  const leftFlank = computePincerFlankTargetX(10, 700, 500, peers, 90, 0, 2000, smart20);
  const rightFlank = computePincerFlankTargetX(11, 720, 500, peers, 90, 0, 2000, smart20);
  assert.equal(leftFlank.isPincerAssigned, true);
  assert.equal(rightFlank.isPincerAssigned, true);
  assert.notEqual(leftFlank.side, rightFlank.side);

  // Opening assessment detects low-guard turtling & active i-frames
  const blocking = assessPlayerOpening(
    { state: 'block', staggerTimer: 0, guardHp: 20, maxGuardHp: 100, invincibleTimer: 0, currentAttack: null, y: 500 },
    500
  );
  assert.equal(blocking.isGuarding, true);
  assert.equal(blocking.isLowGuard, true);
  assert.ok(computeSmartHeavyBias(blocking, smart20) > computeSmartHeavyBias(blocking, legacy));

  const dodging = assessPlayerOpening(
    { state: 'dodge', staggerTimer: 0, guardHp: 100, maxGuardHp: 100, invincibleTimer: 0.25, currentAttack: null, y: 500 },
    500
  );
  assert.equal(shouldHoldSwingIntoCounter(dodging, smart20, 0.2), true);
  assert.equal(shouldHoldSwingIntoCounter(dodging, legacy, 0.2), false);
});

test('Boss situational AI adapts to range, verticality, and squad escort scaling', () => {
  const smart20 = buildSmartProfile(20);
  assert.equal(
    selectSmartBossSkillIntent({
      archetype: 'boss_vexa',
      distX: 130,
      playerAirborne: false,
      playerRecovering: false,
      phase2: true,
      profile: smart20,
      roll: 0.7,
    }),
    'reposition_cast'
  );
  assert.equal(
    selectSmartBossSkillIntent({
      archetype: 'boss_raiden',
      distX: 160,
      playerAirborne: true,
      playerRecovering: false,
      phase2: true,
      profile: smart20,
      roll: 0.7,
    }),
    'hazard_spell'
  );

  // Squad escort scales smoothly with smartNorm
  const shield = { id: 1, name: 'Shield', archetype: 'shield', x: 500, y: 500, hp: 100, maxHp: 100, guardHp: 80, maxGuardHp: 80, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const ranger = { id: 2, name: 'Ranger', archetype: 'ranger', x: 1100, y: 500, hp: 100, maxHp: 100, guardHp: 40, maxGuardHp: 40, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const dirLow = computeSquadTacticalDirective(shield, [shield, ranger], { x: 800, y: 500 }, false, 0);
  const dirHigh = computeSquadTacticalDirective(shield, [shield, ranger], { x: 800, y: 500 }, false, 1);
  assert.equal(dirLow.escortTargetX, undefined);
  assert.ok(dirHigh.escortTargetX !== undefined);
});

test('deterministic +20 Smart benchmark verifies >=20% tactical intelligence improvement over v0.1.0', () => {
  const bench = evaluateEnemyAiSmartnessBenchmark();
  assert.ok(bench.v02Score > bench.v01Score, `Expected v0.2 (${bench.v02Score}) > v0.1 (${bench.v01Score})`);
  assert.ok(bench.improvementPct >= 20, `Expected >=20% tactical smartness improvement, got ${bench.improvementPct}%`);
});
