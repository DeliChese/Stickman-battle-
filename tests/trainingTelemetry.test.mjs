import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TRAINING_BURST_IDLE_SEC,
  TRAINING_DPS_WINDOW_SEC,
  TrainingTelemetryTracker,
  mapSkillBucketToTrainingCategory,
} from '../src/game/features/trainingTelemetry.ts';
import { INITIAL_HUD } from '../src/game/features/hudDefaults.ts';
import { runStepTimeAndWorldPhase } from '../src/game/features/stepTimeAndWorldPhase.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';

test('TrainingTelemetryTracker maps 5 skill buckets into 4 training categories and keeps % sum at 100', () => {
  assert.equal(mapSkillBucketToTrainingCategory('basic'), 'basic');
  assert.equal(mapSkillBucketToTrainingCategory('skillE'), 'skillE');
  assert.equal(mapSkillBucketToTrainingCategory('skillQ'), 'skillQ');
  assert.equal(mapSkillBucketToTrainingCategory('skillSpecial'), 'other');
  assert.equal(mapSkillBucketToTrainingCategory('passiveProc'), 'other');

  const tracker = new TrainingTelemetryTracker();
  tracker.recordHit(100, 'basic', 1.0);
  tracker.recordHit(100, 'skillE', 1.5);
  tracker.recordHit(100, 'skillQ', 2.0);
  tracker.recordHit(50, 'skillSpecial', 2.2);
  tracker.recordHit(50, 'passiveProc', 2.4);

  const snap = tracker.getSnapshot(2.4);
  assert.equal(snap.totalDamage, 400);
  assert.equal(snap.totalHits, 5);
  assert.equal(snap.lastHitDamage, 50);
  const sumPct = snap.buckets.reduce((acc, b) => acc + b.sharePct, 0);
  assert.equal(sumPct, 100);
  assert.deepEqual(
    snap.buckets.map((b) => [b.key, b.damage, b.hits]),
    [
      ['basic', 100, 1],
      ['skillE', 100, 1],
      ['skillQ', 100, 1],
      ['other', 100, 2],
    ]
  );
});

test('TrainingTelemetryTracker computes rolling 3s DPS, preserves Peak DPS, and handles burst idle reset', () => {
  const tracker = new TrainingTelemetryTracker();

  tracker.recordHit(120, 'basic', 10.0);
  let snap = tracker.getSnapshot(10.0);
  assert.equal(snap.currentDps, 120);
  assert.equal(snap.peakDps, 120);
  assert.equal(snap.isBurstIdle, false);

  tracker.recordHit(180, 'skillE', 11.0);
  snap = tracker.getSnapshot(11.0);
  assert.equal(snap.currentDps, 300);
  assert.equal(snap.peakDps, 300);
  assert.equal(snap.comboDamage, 300);
  assert.equal(snap.comboHits, 2);

  // Move just past rolling window: currentDps decays to 0, peak stays 300, combo stays visible as idle
  snap = tracker.getSnapshot(11.0 + TRAINING_DPS_WINDOW_SEC + 0.1);
  assert.equal(snap.currentDps, 0);
  assert.equal(snap.peakDps, 300);
  assert.equal(snap.comboDamage, 300);
  assert.equal(snap.isBurstIdle, false);

  // Move past burst idle threshold: combo becomes idle but retains last numbers until next hit
  snap = tracker.getSnapshot(11.0 + TRAINING_BURST_IDLE_SEC + 0.1);
  assert.equal(snap.isBurstIdle, true);
  assert.equal(snap.comboDamage, 300);

  // Next hit starts a new burst while preserving totalDamage and peakDps
  tracker.recordHit(60, 'basic', 11.0 + TRAINING_BURST_IDLE_SEC + 0.5);
  snap = tracker.getSnapshot(11.0 + TRAINING_BURST_IDLE_SEC + 0.5);
  assert.equal(snap.isBurstIdle, false);
  assert.equal(snap.comboDamage, 60);
  assert.equal(snap.comboHits, 1);
  assert.equal(snap.totalDamage, 360);
  assert.equal(snap.peakDps, 300);

  tracker.reset();
  snap = tracker.getSnapshot(20.0);
  assert.equal(snap.currentDps, 0);
  assert.equal(snap.peakDps, 0);
  assert.equal(snap.totalDamage, 0);
  assert.equal(snap.comboHits, 0);
});

test('Training telemetry defaults are disabled outside training mode', () => {
  assert.equal(INITIAL_HUD.trainingSandbox, false);
  assert.equal(INITIAL_HUD.trainingTelemetry, null);
});

test('Training sandbox refills energy/cooldowns while preserving attackCooldown and auto-disables outside training', () => {
  let emittedHud = null;
  const fakeEngine = {
    paused: false,
    mode: 'training',
    phase: 'playing',
    clock: 5.0,
    trainingSandbox: true,
    trainingTelemetry: new TrainingTelemetryTracker(),
    energy: 10,
    maxEnergy: 100,
    attackCooldown: 0.45,
    skillECooldown: 3.2,
    skillQCooldown: 8.5,
    dodgeCooldown: 0.7,
    chindGrabCooldown: 2.0,
    alkoneBlinkCooldown: 1.5,
    roninDmgResistTimer: 0,
    alkonePrimedStabTimer: 0,
    alkoneEyeFlashTimer: 0,
    denraiStealthTimer: 0,
    denraiHatGlintTimer: 0,
    chindFireChainTimer: 0,
    chindSubstituteTimer: 0,
    aetherBeamTimer: 0,
    aetherStormTimer: 0,
    aetherStormCloudAlpha: 0,
    hitstopTimer: 0,
    playerDropThroughTimer: 0,
    characterId: 'kazetsu',
    player: { state: 'idle', x: 100, y: 500, vx: 0, vy: 0 },
    stats: { energyGainMult: 1 },
    relicMods: { energyGainMult: 1 },
    combo: 0,
    comboTimer: 0,
    secondary: false,
    isPlayerTimeFrozen: () => false,
    renderScreenFlash: () => {},
    styleFinisher: { update: () => {}, finisher: { active: false } },
    terrain: { natural: { active: () => false } },
    arena: { update: () => {}, arenaLeft: 0, arenaRight: 5000, groundY: 560 },
    enemies: [],
    pvpShots: [],
    pvpAchikoBleed: undefined,
    pvpMoutteLockedHit: false,
    pvpAodawaTrueDamage: 0,
    updateCamera: () => {},
    emitHud: (force) => { emittedHud = force; },
    onHudUpdate: () => {},
  };

  // Call the real setTrainingSandbox & step logic using prototype/method binding
  StickmanGameEngine.prototype.setTrainingSandbox.call(fakeEngine, true);
  assert.equal(fakeEngine.trainingSandbox, true);
  assert.equal(fakeEngine.energy, 100);
  assert.equal(fakeEngine.skillECooldown, 0);
  assert.equal(fakeEngine.skillQCooldown, 0);
  assert.equal(fakeEngine.dodgeCooldown, 0);
  assert.equal(fakeEngine.attackCooldown, 0.45);
  assert.equal(emittedHud, true);

  // Re-dirty cooldowns and run time/world phase in training sandbox
  fakeEngine.energy = 20;
  fakeEngine.skillECooldown = 4.0;
  fakeEngine.skillQCooldown = 7.0;
  fakeEngine.dodgeCooldown = 0.6;
  fakeEngine.attackCooldown = 0.4;
  // Stop right after energy/cooldown section by keeping mode as training and checking sandbox invariants
  // via a minimal stub for the tail of runStepTimeAndWorldPhase if reached.
  fakeEngine.pvpSync = { remoteDomainSlow: 1, update: () => {} };
  fakeEngine.renderFighterFrame = () => {};
  fakeEngine.updateFighter = () => {};
  fakeEngine.updateDuelOpponent = () => {};
  fakeEngine.vfx = { update: () => {} };
  fakeEngine.chronos = { isTimeStopped: () => false };
  fakeEngine.mujinkafu = { drawingQ: false };
  fakeEngine.zhiming = { drawingQ: false };
  fakeEngine.juraen = { aimingQ: false };
  fakeEngine.combatFeel = { update: () => ({ x: 0, y: 0 }) };
  fakeEngine.holdingRoninFollowup = () => false;
  fakeEngine.alkoneBloodRageTimer = 0;
  fakeEngine.alkoneBloodRageElapsed = 0;
  fakeEngine.alkoneRageStacks = 0;
  fakeEngine.camX = 0;
  fakeEngine.camY = 0;
  fakeEngine.targetZoom = 1;
  fakeEngine.shakeIntensity = 0;
  fakeEngine.hitstopTimer = 0;
  fakeEngine.expedition = { active: false };
  fakeEngine.isTakayoRobot = () => false;
  fakeEngine.arenaEnv = null;
  fakeEngine.terrain.render = () => {};
  fakeEngine.terrain.update = () => {};
  fakeEngine.mapPhysics = { update: () => {} };
  fakeEngine.slowMoTimer = 0;
  fakeEngine.matchSummary = { tick: () => {} };
  fakeEngine.showcaseSpotlightGfx = { clear: () => {} };
  fakeEngine.denraiReloadTimer = 0;
  fakeEngine.aetherStormStrikeAcc = 0;
  fakeEngine.chindLobbyAutoFireE = false;
  fakeEngine.chindAimTimer = 0;
  fakeEngine.chindRadarPhase = 0;
  fakeEngine.getChindRadarAngle = () => 0;
  fakeEngine.fireChindSpearE = () => {};
  fakeEngine.aetherDomeAlpha = 0;
  fakeEngine.aetherStormLight = 0;
  fakeEngine.aetherStormLightningTimer = 0;
  fakeEngine.roninCounterWindow = 0;
  fakeEngine.roninDeflectTimer = 0;
  fakeEngine.roninParryFlash = 0;
  fakeEngine.denraiCritWindow = 0;
  fakeEngine.player.isGrounded = true;
  fakeEngine.player.hp = 100;
  fakeEngine.player.maxHp = 100;
  fakeEngine.player.shield = 0;
  fakeEngine.combatFeel = { update: () => ({ x: 0, y: 0 }), peekBuffered: () => null };
  fakeEngine.flushBufferedCombatAction = () => {};
  fakeEngine.pvpSync = { remoteDomainSlow: 1, update: () => {}, isInputLocked: () => false };

  try {
    runStepTimeAndWorldPhase(fakeEngine, 0.1, false);
  } catch (err) {
    // Only ignore failures occurring AFTER the training sandbox tick ran
    assert.equal(fakeEngine.energy, 100, `Unexpected early error before sandbox tick: ${err}`);
  }

  assert.equal(fakeEngine.energy, 100);
  assert.equal(fakeEngine.skillECooldown, 0);
  assert.equal(fakeEngine.skillQCooldown, 0);
  assert.equal(fakeEngine.dodgeCooldown, 0);
  assert.ok(fakeEngine.attackCooldown > 0.25 && fakeEngine.attackCooldown < 0.4);

  // Switching out of training auto-disables sandbox and resets telemetry
  fakeEngine.trainingTelemetry.recordHit(250, 'basic', 5.0);
  StickmanGameEngine.prototype.selectMode.call(fakeEngine, 'campaign');
  assert.equal(fakeEngine.trainingSandbox, false);
  assert.equal(fakeEngine.trainingTelemetry.getSnapshot(5.0).totalDamage, 0);

  // Trying to enable sandbox outside training stays false
  StickmanGameEngine.prototype.setTrainingSandbox.call(fakeEngine, true);
  assert.equal(fakeEngine.trainingSandbox, false);
});

test('resetTrainingSession clears DPS telemetry, restores dummy HP/guard, and never unlocks Bestiary', () => {
  const dummy = {
    isDummy: true,
    hp: 10,
    maxHp: 5000,
    guardHp: 5,
    maxGuardHp: 100,
    guardRegenDelay: 1.8,
    staggerTimer: 2,
    stunTimer: 1,
    slowTimer: 1.5,
  };
  const fakeEngine = {
    mode: 'training',
    phase: 'playing',
    clock: 3.0,
    combo: 12,
    comboTimer: 2.1,
    energy: 15,
    maxEnergy: 100,
    skillECooldown: 2,
    skillQCooldown: 5,
    dodgeCooldown: 0.4,
    chindGrabCooldown: 1,
    alkoneBlinkCooldown: 1,
    trainingTelemetry: new TrainingTelemetryTracker(),
    bestiaryProgress: {},
    player: { hp: 40, maxHp: 250 },
    enemies: [dummy],
    inferPlayerDamageBucket: () => 'skillE',
    matchSummary: { recordDamage: () => {} },
    emitHud: () => {},
  };

  StickmanGameEngine.prototype.recordPlayerDamageOut.call(fakeEngine, dummy, 320, 'skillE');
  assert.equal(fakeEngine.trainingTelemetry.getSnapshot(3.0).totalDamage, 320);

  StickmanGameEngine.prototype.resetTrainingSession.call(fakeEngine);
  assert.equal(fakeEngine.trainingTelemetry.getSnapshot(3.0).totalDamage, 0);
  assert.equal(fakeEngine.combo, 0);
  assert.equal(fakeEngine.player.hp, 250);
  assert.equal(fakeEngine.energy, 100);
  assert.equal(fakeEngine.skillECooldown, 0);
  assert.equal(fakeEngine.skillQCooldown, 0);
  assert.equal(dummy.hp, 5000);
  assert.equal(dummy.guardHp, 100);
  assert.equal(dummy.guardRegenDelay, 0);
  assert.equal(dummy.staggerTimer, 0);
  assert.equal(dummy.stunTimer, 0);
  assert.equal(dummy.slowTimer, 0);
  assert.deepEqual(fakeEngine.bestiaryProgress, {});
});
