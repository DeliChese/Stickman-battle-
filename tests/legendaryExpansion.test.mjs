import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import {
  HERO_TIER_META,
  getHeroDirectBuyPrice,
  getHeroEffectivePullRatePct,
  getHeroFrameClass,
  isHeroDirectBuyAllowed,
  isHeroGachaEligible,
} from '../src/game/features/heroTierSystem.ts';
import { computeHeroPowerRating } from '../src/game/features/heroProgression.ts';
import { MSCAPETANK_CONFIG } from '../src/game/heroes/mscapetank.ts';
import { PILERA_CONFIG } from '../src/game/heroes/pilera.ts';
import { BESTIARY_CATALOG } from '../src/game/features/bestiaryCatalog.ts';
import { DARITOD_BOSS_PROFILE } from '../src/game/features/enemiesAndBosses.ts';
import { TriggerZoneSpawner } from '../src/game/features/triggerZoneSpawner.ts';
import {
  CELESTIAL_STONES,
  CELESTIAL_STONE_DROP_RATE,
  canOpenCelestialGate,
  createDefaultCelestialGateState,
  openCelestialGateInState,
  rollCelestialStoneDrop,
  socketCelestialStoneInState,
} from '../src/game/features/celestialGate.ts';
import {
  EXPANSION_MAP_BY_ID,
  EXPANSION_MAP_CONFIGS,
  createDefaultExpansionProgress,
  isExpansionMapUnlocked,
} from '../src/config/balanceRules.ts';
import {
  CLUE_DIALOGUE_CATALOG,
  CROSS_MODE_SEALS,
  RESCUE_MISSIONS,
  RESCUE_MISSION_BY_HERO,
  canStartRescueMission,
  discoverCluesForArchetype,
  evaluateEarnedCrossModeSeals,
  isTrueBranchSelection,
  resolveRescueRunOutcome,
} from '../src/game/features/rescueMode.ts';
import { createDefaultEliteProgress } from '../src/game/features/eliteBattle.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';

// 1. MS-Capetank & Pilera Rebalance
test('MS-Capetank Tank Q enforces 10s duration, 11s post-tank CD, +20% cannon dmg, higher guard break, and blocks Shift dodge', (t) => {
  assert.equal(MSCAPETANK_CONFIG.tankDurationBase, 10);
  assert.equal(MSCAPETANK_CONFIG.tankDurationLv5, 10);
  assert.equal(MSCAPETANK_CONFIG.tankCooldownBase, 11);
  assert.ok(MSCAPETANK_CONFIG.cannonDamageScale >= 2.8); // +20% over 2.35
  assert.ok(MSCAPETANK_CONFIG.cannonPostureMultBase >= 2.1); // boosted shield/guard break

  const prevMuted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = prevMuted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.characterId = 'mscapetank';
  game.startMatchWithMode('training');
  game.player.energy = 100;
  game.triggerSkillQFromUi();
  assert.equal(game.mscapetank.isTankModeActive(), true);
  assert.equal(game.mscapetank.tankModeTimer, 10);

  // Verify Shift dodge is blocked in engine while MS-Capetank is inside Tank Mode
  const startState = game.player.state;
  game.triggerDodgeFromUi();
  assert.notEqual(game.player.state, 'dodge');
  assert.equal(game.player.state, startState);

  // Tick tank down past 10s -> exits tank and starts 11s cooldown
  for (let i = 0; i < 610; i++) {
    game.step(1 / 60, true);
  }
  assert.equal(game.mscapetank.isTankModeActive(), false);
  assert.ok(game.mscapetank.tankCooldown >= 10.5 && game.mscapetank.tankCooldown <= 11);
});

test('Pilera has +10% ranged attack, +30% healing, and 2.0s Q immortality blocking Void Tower lightning', (t) => {
  assert.equal(PILERA_CONFIG.obeliskImmortalSec, 2);
  assert.ok(PILERA_CONFIG.boltRangePx >= 505); // +10% above 460px
  assert.ok(PILERA_CONFIG.boltDamageScale >= 0.85); // +10% above 0.78
  assert.ok(PILERA_CONFIG.pylonPulseHealPct >= 0.071); // +30% above 0.055
  assert.ok(PILERA_CONFIG.obeliskHealPct >= 0.18); // +30% above 0.14

  // Verify Pilera Q triggers 2.0s immortality and completely blocks Void Tower lightning
  const prevMuted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = prevMuted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  t.mock.method(sound, 'playUltimateBlast', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.characterId = 'pilera';
  game.startMatchWithMode('training');
  game.player.x = 2500;
  game.player.y = 560;
  game.player.hp = 200;
  game.player.maxHp = 200;
  game.player.energy = 100;
  game.triggerSkillQFromUi();
  assert.ok(game.player.immortalTimer >= 1.9);
  assert.ok(game.teamSupportBuffs.immortalTimer >= 1.9);
  game.buildTerrainCallbacks().onVoidTowerLightningStrike(2500, 560, 160);
  assert.equal(game.player.hp, 200);
  assert.equal(Boolean(game.player.revivalBlocked), false);
});

// 2. Daritod Boss & 4 New Tactical AI Enemies
test('Daritod (Map 8 Stage 20) is pitch black #000000 with high HP/Guard and flying multi-hit Ulti 1/2, plus 4 tactical enemies', () => {
  const daritodBestiary = BESTIARY_CATALOG.boss_daritod;
  assert.ok(daritodBestiary, 'boss_daritod missing from Bestiary');
  assert.equal(daritodBestiary.category, 'boss');
  assert.equal(daritodBestiary.palette.core, 0x000000);
  assert.equal(daritodBestiary.palette.coreShadow, 0x000000);
  assert.equal(daritodBestiary.palette.coreHighlight, 0x000000);
  assert.equal(daritodBestiary.palette.glow, 0x000000);
  assert.equal(daritodBestiary.palette.aura, 0x000000);
  assert.ok(daritodBestiary.baseStats.hp >= 1400);

  assert.equal(DARITOD_BOSS_PROFILE.archetype, 'boss_daritod');
  assert.equal(DARITOD_BOSS_PROFILE.palette.core, 0x000000);
  assert.equal(DARITOD_BOSS_PROFILE.palette.aura, 0x000000);
  assert.equal(DARITOD_BOSS_PROFILE.palette.glow, 0x000000);

  // Map 8 Stage 20 spawns Daritod as the final boss
  const spawner = new TriggerZoneSpawner();
  spawner.setup(EXPANSION_MAP_BY_ID.map8, 20, 'NORMAL');
  const map8Stage20Archetypes = spawner.getZones().flatMap((z) => z.enemies.map((e) => e.archetype));
  assert.ok(map8Stage20Archetypes.includes('boss_daritod'));

  // 4 new tactical AI enemies exist in Bestiary
  for (const id of ['void_lancer', 'aegis_tactician', 'mirage_weaver', 'rift_stalker']) {
    const entry = BESTIARY_CATALOG[id];
    assert.ok(entry, `Missing tactical enemy ${id}`);
    assert.equal(entry.category, 'advanced');
    assert.ok(entry.skills.length >= 2);
  }
});

// 3. 8 Celestial Eclipse Stones Gate (15% HC Drop) & Maps 9-12
test('8 Celestial Eclipse Stones drop at 15% only on Hardcore Map 1-8 final Boss stages and unlock Maps 9-12 via circular gate', () => {
  assert.equal(CELESTIAL_STONES.length, 8);
  assert.equal(CELESTIAL_STONE_DROP_RATE, 0.15);
  assert.equal(EXPANSION_MAP_CONFIGS.length, 7); // Maps 6..12

  // Normal mode never drops a stone; non-final stage never drops a stone
  let gate = createDefaultCelestialGateState();
  assert.equal(rollCelestialStoneDrop('crimson_moon', 15, 'NORMAL', gate, () => 0.01).drop, null);
  assert.equal(rollCelestialStoneDrop('crimson_moon', 14, 'HARDCORE', gate, () => 0.01).drop, null);
  assert.equal(rollCelestialStoneDrop('map8', 19, 'HARDCORE', gate, () => 0.01).drop, null);
  // 15% threshold check on Hardcore final stage
  assert.equal(rollCelestialStoneDrop('crimson_moon', 15, 'HARDCORE', gate, () => 0.16).drop, null);

  // Collect and socket all 8 stones from HC Map 1-5 S15 and HC Map 6-8 S20
  const sources = [
    ['crimson_moon', 15],
    ['sakura_ruins', 15],
    ['thunder_citadel', 15],
    ['obsidian_foundry', 15],
    ['astral_void_spire', 15],
    ['map6', 20],
    ['map7', 20],
    ['map8', 20],
  ];

  const campaign = {
    clearedStages: {
      crimson_moon: 15,
      sakura_ruins: 15,
      thunder_citadel: 15,
      obsidian_foundry: 15,
      astral_void_spire: 15,
    },
    stageStars: {},
  };
  const expProgress = createDefaultExpansionProgress();
  expProgress.map6_normal_stage = 20;
  expProgress.map7_normal_stage = 20;
  expProgress.map8_normal_stage = 20;

  // Map 9 is strictly locked even after beating Map 8 Stage 20 until Gate opens!
  assert.equal(isExpansionMapUnlocked(campaign, expProgress, 'map9', false), false);

  for (const [mapId, stage] of sources) {
    const res = rollCelestialStoneDrop(mapId, stage, 'HARDCORE', gate, () => 0.05);
    assert.ok(res.drop, `Expected stone drop on HC ${mapId} stage ${stage}`);
    gate = socketCelestialStoneInState(res.nextState, res.drop.stoneId);
  }
  assert.equal(canOpenCelestialGate(gate), true);
  assert.equal(gate.gateOpened, false);

  gate = openCelestialGateInState(gate);
  assert.equal(gate.gateOpened, true);
  assert.equal(isExpansionMapUnlocked(campaign, expProgress, 'map9', true), true);
  assert.equal(isExpansionMapUnlocked(campaign, expProgress, 'map10', true), false);
  expProgress.map9_normal_stage = 20;
  assert.equal(isExpansionMapUnlocked(campaign, expProgress, 'map10', true), true);
});

// 4. Rescue Legendary Mode (Branching Choices, Enemy Dialogue Clues, Cross-Mode Seals, Strict 1 or None)
test('Rescue Legendary Mode uses branching choices + enemy dialogue clues + cross-mode seals with strict 1-or-None recruitment', () => {
  assert.equal(RESCUE_MISSIONS.length, 4);
  assert.equal(CROSS_MODE_SEALS.length, 5);
  assert.ok(CLUE_DIALOGUE_CATALOG.length >= 10);

  // Distinguish SSS (3 seals, 2 branches) vs SSS Max (5 seals, 3 branches)
  assert.equal(RESCUE_MISSION_BY_HERO.onukatome.requiredSealCount, 3);
  assert.equal(RESCUE_MISSION_BY_HERO.onukatome.branchSteps.length, 2);
  assert.equal(RESCUE_MISSION_BY_HERO.mogolle.requiredSealCount, 3);
  assert.equal(RESCUE_MISSION_BY_HERO.mogolle.branchSteps.length, 2);
  assert.equal(RESCUE_MISSION_BY_HERO.ruanguang.requiredSealCount, 5);
  assert.equal(RESCUE_MISSION_BY_HERO.ruanguang.branchSteps.length, 3);
  assert.equal(RESCUE_MISSION_BY_HERO.shurunji.requiredSealCount, 5);
  assert.equal(RESCUE_MISSION_BY_HERO.shurunji.branchSteps.length, 3);

  // Discovering clues from formidable enemy / boss dialogue
  const disc = discoverCluesForArchetype([], 'boss_daritod');
  assert.ok(disc.newlyDiscovered);
  assert.equal(disc.nextClueIds.length, 1);

  // Cross-mode seals evaluation
  const exp = createDefaultExpansionProgress();
  exp.map8_normal_stage = 20;
  const gate = { ...createDefaultCelestialGateState(), gateOpened: true };
  const elite = createDefaultEliteProgress();
  elite.clearedTiers.crimson_vanguard = [1];
  const seals = evaluateEarnedCrossModeSeals({
    expansionProgress: exp,
    celestialGate: gate,
    bestExpeditionAct: 3,
    bestExpeditionStage: 1,
    bestWave: 12,
    bestBossKills: 6,
    highestStyleRank: 'S',
    eliteProgress: elite,
  });
  assert.equal(seals.length, 5);
  assert.equal(canStartRescueMission(RESCUE_MISSION_BY_HERO.ruanguang, seals, gate, exp).unlocked, true);

  // Strict "1 or None": wrong branch -> 0 heroes recruited even on victory
  const mission = RESCUE_MISSION_BY_HERO.ruanguang;
  const wrongBranches = mission.branchSteps.map((s) => s.options.find((o) => !o.isTrueRoute).id);
  const trueBranches = mission.branchSteps.map((s) => s.options.find((o) => o.isTrueRoute).id);
  assert.equal(isTrueBranchSelection(mission, wrongBranches), false);
  assert.equal(isTrueBranchSelection(mission, trueBranches), true);

  const wrongOutcome = resolveRescueRunOutcome(
    mission,
    {
      won: true,
      playerHpRatio: 0.9,
      peakStyle: 'SSS',
      maxCombo: 40,
      perfectParryOrDodgeCount: 4,
      bossBreakCount: 2,
      elapsedSeconds: 50,
      selectedBranchIds: wrongBranches,
    },
    false
  );
  assert.equal(wrongOutcome.recruitedHeroId, null);

  // Missed Call-to-Team trial -> 0 heroes recruited
  const missedTrial = resolveRescueRunOutcome(
    mission,
    {
      won: true,
      playerHpRatio: 0.9,
      peakStyle: 'S',
      maxCombo: 10, // needs >= 25
      perfectParryOrDodgeCount: 0, // needs >= 2
      bossBreakCount: 1,
      elapsedSeconds: 55,
      selectedBranchIds: trueBranches,
    },
    false
  );
  assert.equal(missedTrial.recruitedHeroId, null);

  // True branch + Call-to-Team passed -> recruits ONLY the single targeted hero
  const success = resolveRescueRunOutcome(
    mission,
    {
      won: true,
      playerHpRatio: 0.8,
      peakStyle: 'SS',
      maxCombo: 30,
      perfectParryOrDodgeCount: 3,
      bossBreakCount: 2,
      elapsedSeconds: 65,
      selectedBranchIds: trueBranches,
    },
    false
  );
  assert.equal(success.recruitedHeroId, 'ruanguang');
});

// 5. 4 Non-Gacha, Not-For-Sale SSS / SSS Max Legendary Heroes with Animated Frames outclassing SS
test('4 Legendary SSS/SSS Max heroes are strictly 0% Gacha, not for sale, have animated mythic frames, and outclass SS', () => {
  const ssBestLv5 = Math.max(
    ...CHARACTER_LIST.filter((h) => h.tier === 'SS').map((h) => computeHeroPowerRating(h.id, 5).current)
  );

  for (const [id, tier, expectedFrame] of [
    ['ruanguang', 'SSS Max', 'hero-frame-sss-max'],
    ['onukatome', 'SSS', 'hero-frame-sss'],
    ['shurunji', 'SSS Max', 'hero-frame-sss-max'],
    ['mogolle', 'SSS', 'hero-frame-sss'],
  ]) {
    const def = CHARACTER_DEFINITIONS[id];
    assert.ok(def, `Missing legendary hero ${id}`);
    assert.equal(def.tier, tier);
    assert.equal(def.rescueOnly, true);
    assert.equal(def.directBuyDisabled, true);
    assert.equal(def.gachaWeight, 0);
    assert.equal(isHeroGachaEligible(def), false);
    assert.equal(isHeroDirectBuyAllowed(def), false);
    assert.equal(getHeroDirectBuyPrice(def.tier, def), null);
    assert.equal(getHeroEffectivePullRatePct(CHARACTER_LIST, id, 'hero'), 0);
    assert.equal(getHeroEffectivePullRatePct(CHARACTER_LIST, id, 'shards'), 0);
    assert.equal(getHeroFrameClass(def.tier), expectedFrame);
    assert.equal(HERO_TIER_META[def.tier].fullHeroDropRatePct, 0);
    assert.equal(HERO_TIER_META[def.tier].shardDropRatePct, 0);

    const lv5 = computeHeroPowerRating(id, 5).current;
    assert.ok(lv5 > ssBestLv5 + 100, `${id} (${tier}) Lv.5 power ${lv5} should decisively outclass SS (${ssBestLv5})`);
  }

  // SSS Max decisively outclasses SSS
  const ruanLv5 = computeHeroPowerRating('ruanguang', 5).current;
  const shurLv5 = computeHeroPowerRating('shurunji', 5).current;
  const onuLv5 = computeHeroPowerRating('onukatome', 5).current;
  const mogLv5 = computeHeroPowerRating('mogolle', 5).current;
  assert.ok(ruanLv5 > onuLv5 + 80 && shurLv5 > mogLv5 + 80);
});
