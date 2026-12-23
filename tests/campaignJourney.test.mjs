import assert from 'node:assert/strict';
import test from 'node:test';
import { CampaignJourney, recoverCheckpointMembers } from '../src/game/features/campaignJourney.ts';
import { updateCampaignJourney, enforceCampaignGateBounds } from '../src/game/features/campaignJourneyRuntime.ts';
import { TriggerZoneSpawner } from '../src/game/features/triggerZoneSpawner.ts';
import { EXPANSION_MAP_BY_ID } from '../src/config/balanceRules.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { CAMPAIGN_MAP_ORDER, sanitizeCampaignProgress } from '../src/game/features/campaignMode.ts';

function layout(seed, mapId = 'map6') {
  const config = EXPANSION_MAP_BY_ID[mapId];
  const spawner = new TriggerZoneSpawner();
  spawner.setup(config, 1, 'NORMAL');
  const journey = new CampaignJourney();
  journey.setup(seed, config.worldWidth, spawner.getZones());
  return { journey, spawner };
}

function seededGates(mapId = 'map6') {
  for (let seed = 1; seed < 200; seed++) {
    const { journey, spawner } = layout(seed, mapId);
    if (journey.gates.length >= 2 && journey.gates[0].keeperKey === `${spawner.getZones()[0].id}:0`) return seed;
  }
  throw new Error('Expected a seed with two accessible gates');
}

function member(heroId = 'kazetsu', hp = 75, energy = 80) {
  return { heroId, hp, maxHp: 100, energy, maxEnergy: 100, alive: hp > 0,
    cooldowns: { attack: 0.3, e: 4, q: 10, dodge: 0.5 } };
}

function gameFixture(t, mapId = 'map6', party = false) {
  const muted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = muted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.campaignProgress = sanitizeCampaignProgress({
    clearedStages: Object.fromEntries(CAMPAIGN_MAP_ORDER.map((id) => [id, 15])),
  });
  if (party) {
    game.heroLevels.denrai = 1;
    game.setPartyReserve('denrai');
  }
  game.expansionProgress.map6_normal_stage = 20;
  game.expansionProgress.map7_normal_stage = 20;
  assert.equal(game.startCampaignStage(mapId, 1, seededGates(mapId)), true);
  game.entryPortal.clear();
  game.triggerZones.update(0, (zone) => game.spawnExpansionTriggerZone(zone));
  return game;
}

function unlockNextGate(game) {
  const gate = game.campaignJourney.nextGate;
  const keeper = game.enemies.find((enemy) => enemy.campaignSpawnKey === gate.keeperKey);
  assert.ok(keeper, 'keeper is spawned in an accessible zone');
  game.handleEnemyKilled(game.player, keeper, 1);
  game.player.x = gate.keyX;
  game.player.y = game.aodawaFloorY(gate.keyX);
  updateCampaignJourney(game);
  game.player.x = gate.x - 50;
  game.player.y = game.aodawaFloorY(game.player.x);
  updateCampaignJourney(game);
  assert.equal(gate.state, 'open');
  return gate;
}

test('same seed reproduces gates and keepers, including valid runs without a locked door', () => {
  const counts = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const { journey, spawner } = layout(seed);
    assert.deepEqual(layout(seed).journey.gates, journey.gates);
    counts.add(journey.gates.length);
    for (const gate of journey.gates) {
      const zone = spawner.getZones().find((zone) => gate.keeperKey.startsWith(`${zone.id}:`));
      assert.ok(zone.triggerX < gate.x);
      const index = Number(gate.keeperKey.split(':').at(-1));
      assert.ok(zone.enemies[index].spawnX < gate.x);
    }
  }
  assert.ok(counts.has(0));
  assert.ok(counts.has(2) || counts.has(3));
});

test('a fresh launch chooses a new seed, while retrying before any gate retains the current seed', (t) => {
  const game = gameFixture(t);
  t.mock.method(Math, 'random', () => 0.12);
  game.startCampaignStage('map6', 1);
  const seed = game.campaignJourney.seed;
  game.phase = 'gameover';
  game.restartGame();
  assert.equal(game.campaignJourney.seed, seed);
  t.mock.method(Math, 'random', () => 0.42);
  game.startCampaignStage('map6', 1);
  assert.notEqual(game.campaignJourney.seed, seed);
});

test('a seed without gates can trigger every zone and complete the stage', (t) => {
  const game = gameFixture(t);
  let seed = 1;
  while (layout(seed).journey.gates.length) seed++;
  game.startCampaignStage('map6', 1, seed);
  assert.equal(game.campaignJourney.gates.length, 0);
  game.triggerZones.update(game.activeExpansionMap.worldWidth, (zone) => game.spawnExpansionTriggerZone(zone));
  assert.equal(game.triggerZones.areAllZonesTriggered(), true);
  for (const enemy of [...game.enemies]) game.handleEnemyKilled(game.player, enemy, 1);
  game.slowMoTimer = game.hitstopTimer = 0;
  for (let frame = 0; frame < 100 && !game.expansionVictory; frame++) game.step(1 / 60, false);
  assert.ok(game.expansionVictory);
  assert.equal(game.expansionVictory.mapId, 'map6');
});

test('keeper always drops a reachable key, duplicates never consume a collected key or grant another reward', () => {
  const { journey } = layout(seededGates());
  const gate = journey.nextGate;
  assert.equal(journey.openNearbyGate(gate.x - 50), null);
  assert.equal(journey.onEnemyKilled(gate.keeperKey, Infinity), true);
  assert.equal(gate.state, 'dropped');
  assert.ok(gate.keyX > gate.areaLeft && gate.keyX < gate.x);
  assert.equal(journey.collectKey(NaN, 560, () => 560), null);
  assert.equal(journey.collectKey(gate.keyX, -999, () => 560), null);
  assert.equal(journey.collectKey(gate.keyX, 560, () => 560), gate);
  assert.equal(journey.onEnemyKilled(gate.keeperKey, -9999), false);
  assert.equal(gate.state, 'carried');
  assert.equal(journey.openNearbyGate(NaN), null);
  assert.equal(journey.openNearbyGate(gate.x - 50), gate);
  assert.equal(gate.state, 'open');
});

test('checkpoint healing handles 0, 79, 80, 81 and 100 percent independently for both members', () => {
  for (const value of [0, 79, 80, 81, 100]) {
    const input = [member('kazetsu', value, 90), member('ronin', 90, value)];
    const result = recoverCheckpointMembers(input);
    const expectedHp = value === 0 ? 0 : value <= 80 ? value + 20 : value;
    assert.equal(result[0].hp, expectedHp);
    assert.equal(result[0].alive, value > 0);
    assert.equal(result[0].energy, 90);
    assert.equal(result[1].hp, 90);
    assert.equal(result[1].energy, value <= 80 ? value + 20 : value);
    assert.equal(input[0].hp, value, 'snapshot operation cannot mutate the caller');
    assert.notEqual(result[0].cooldowns, input[0].cooldowns);
  }
  const dead = member('ronin', 0, 35);
  assert.equal(recoverCheckpointMembers([dead])[0].energy, 35);
});

test('checkpoint stores two heroes, is immutable across retries and never heals twice on the same gate', () => {
  const { journey } = layout(seededGates());
  const gate = journey.nextGate;
  journey.onEnemyKilled(gate.keeperKey, 700);
  journey.collectKey(gate.keyX, 560, () => 560);
  journey.openNearbyGate(gate.x - 50);
  const input = { x: gate.x + 80, members: [member(), member('ronin', 0, 40)],
    enemies: [], triggeredZones: [], defeatedCount: 1 };
  const saved = journey.saveCheckpoint(input, gate.id);
  assert.equal(saved.members[0].hp, 95);
  assert.equal(saved.members[0].energy, 100);
  assert.deepEqual(saved.members[1], input.members[1]);
  saved.members[0].hp = 1;
  for (let retry = 0; retry < 3; retry++) {
    const resume = journey.exportResume();
    journey.restore(resume);
    const checkpoint = journey.saveCheckpoint({ ...input, members: [member('kazetsu', 1, 1)] }, gate.id);
    assert.equal(checkpoint.members[0].hp, 95);
    assert.equal(checkpoint.members[1].alive, false);
  }
});

test('barrier bounds stop movement, dashes, aim and teleport attempts before future zones spawn', (t) => {
  const game = gameFixture(t);
  const gate = game.campaignJourney.nextGate;
  const initialZones = game.triggerZones.getRemainingZoneCount();
  game.player.x = gate.x + 1200;
  game.player.vx = 2000;
  enforceCampaignGateBounds(game);
  assert.equal(game.player.x, gate.x - 44);
  assert.equal(game.player.vx, 0);
  game.player.x = game.activeExpansionMap.worldWidth;
  game.step(1 / 60, false);
  assert.ok(game.player.x <= gate.x - 44);
  assert.equal(game.triggerZones.getRemainingZoneCount(), initialZones);
  game.mouseScreenX = 99999;
  game.mouseScreenY = 400;
  assert.ok(game.getMouseWorldPos(false).x < gate.x);
  game.player.y = -1000;
  game.player.x = gate.x + 200;
  game.updateFighter(game.player, 1 / 60, false);
  assert.ok(game.player.x < gate.x, 'jumping above a gate cannot bypass the barrier');
});

test('gameover retry restores the seed, opened gate, survivor stats, HP/energy and cooldowns without replaying rewards', (t) => {
  const game = gameFixture(t);
  game.player.hp = game.player.maxHp * 0.75;
  game.energy = 79;
  game.skillECooldown = 6;
  const gate = unlockNextGate(game);
  const checkpoint = structuredClone(game.campaignJourney.checkpoint);
  const survivor = game.enemies.find((enemy) => !enemy.killed);
  assert.ok(survivor);
  const survivorKey = survivor.campaignSpawnKey;
  const survivorMaxHp = survivor.maxHp;
  game.handleEnemyKilled(game.player, survivor, 1);
  const balance = game.souls;
  const seed = game.campaignJourney.seed;
  const oldPlayer = game.player;
  const oldEnemy = survivor;
  game.bullets.push({ id: 9999 });
  for (let retry = 0; retry < 3; retry++) {
    game.phase = 'gameover';
    game.player.hp = 0;
    game.restartGame();
    assert.equal(game.campaignJourney.seed, seed);
    assert.equal(game.campaignJourney.gates[0].state, 'open');
    assert.equal(game.player.hp, checkpoint.members[0].hp);
    assert.equal(game.energy, checkpoint.members[0].energy);
    assert.equal(game.skillECooldown, checkpoint.members[0].cooldowns.e);
    assert.equal(game.player.x, gate.x + 80);
    assert.notEqual(game.player, oldPlayer);
    assert.equal(game.bullets.length, 0);
    const respawned = game.enemies.find((enemy) => enemy.campaignSpawnKey === survivorKey);
    assert.ok(respawned);
    assert.notEqual(respawned, oldEnemy);
    assert.equal(respawned.maxHp, survivorMaxHp, 'PvE stats cannot be scaled again during restore');
    game.handleEnemyKilled(game.player, respawned, 1);
    assert.equal(game.souls, balance);
    assert.equal(game.enemies.some((enemy) => enemy.campaignSpawnKey === gate.keeperKey), false);
  }
});

test('a second gate replaces the checkpoint once and backtracking cannot overwrite or re-heal it', (t) => {
  const game = gameFixture(t);
  const first = unlockNextGate(game);
  const next = game.campaignJourney.nextGate;
  game.triggerZones.update(next.x - 60, (zone) => game.spawnExpansionTriggerZone(zone));
  game.player.hp = game.player.maxHp * 0.5;
  unlockNextGate(game);
  const checkpoint = structuredClone(game.campaignJourney.checkpoint);
  assert.equal(checkpoint.gateId, next.id);
  for (const x of [first.x - 55, first.x + 55, next.x - 50, next.x + 50]) {
    game.player.x = x;
    updateCampaignJourney(game);
  }
  assert.deepEqual(game.campaignJourney.checkpoint, checkpoint);
});

test('restored summoner keeps its minions and removes them on death, without duplicate gold', (t) => {
  const game = gameFixture(t, 'map8');
  const summoner = game.enemies.find((enemy) => enemy.archetype === 'necro_summoner');
  const ctx = game.buildEnemyTraitContext();
  const minion = ctx.onSpawnMinion(summoner, summoner.x + 100, 0);
  game.enemyTraits.restoreSummonedMinion(summoner.id, minion.id);
  unlockNextGate(game);
  const summonerKey = summoner.campaignSpawnKey;
  const minionKey = minion.campaignSpawnKey;
  game.handleEnemyKilled(game.player, summoner, 1);
  const balance = game.souls;
  game.phase = 'gameover';
  game.restartGame();
  const restored = game.enemies.find((enemy) => enemy.campaignSpawnKey === summonerKey);
  assert.ok(game.enemies.some((enemy) => enemy.campaignSpawnKey === minionKey));
  game.handleEnemyKilled(game.player, restored, 1);
  assert.equal(game.enemies.some((enemy) => enemy.campaignSpawnKey === minionKey), false);
  assert.equal(game.souls, balance);
});

test('loading checkpoint ignores hits and simulation; leaving the map clears all gate state', (t) => {
  const game = gameFixture(t);
  const hp = game.player.hp;
  const clock = game.clock;
  game.campaignCheckpointRestoring = true;
  game.subtractFighterHp(game.player, 999);
  const balance = game.souls;
  game.handleEnemyKilled(game.player, game.enemies[0], 1);
  game.step(1, false);
  assert.equal(game.player.hp, hp);
  assert.equal(game.souls, balance);
  assert.equal(game.clock, clock);
  game.campaignCheckpointRestoring = false;
  game.returnToLobby();
  assert.equal(game.campaignJourney.active, false);
  assert.equal(game.campaignJourney.checkpoint, null);
  assert.equal(game.campaignJourneyGraphics.context.instructions.length, 0);
  game.startCampaignStage('crimson_moon', 1);
  assert.equal(game.campaignJourney.active, false);
});

test('checkpoint recovers both heroes once and restores the second active slot after a wipe', t => {
  const game = gameFixture(t,'map6',true);
  game.energy = 75;
  game.player.hp = game.player.maxHp * 0.8;
  game.skillECooldown = 4;
  assert.ok(game.switchPartyHero(2));
  game.energy = 81;
  game.player.hp = game.player.maxHp * 0.5;
  game.skillQCooldown = 3;
  unlockNextGate(game);
  assert.equal(game.party.reserve.energy, 95);
  assert.equal(game.party.reserve.player.hp, game.party.reserve.player.maxHp);
  const expected = game.player.hp;
  assert.ok(Math.abs(expected / game.player.maxHp - 0.7) < 1e-6);
  for (let i=0;i<2;i++) {
    for (let j=0;j<2;j++) {
      game.player.hp=0;
      game.handleCoopOrSoloPlayerDeath();
    }
    assert.equal(game.phase,'gameover');
    game.restartGame();
    assert.equal(game.characterId,'denrai');
    assert.equal(game.player.hp,expected);
    assert.equal(game.energy,81);
    assert.equal(game.skillQCooldown,3);
    assert.equal(game.party.reserve.energy,95);
    assert.equal(game.party.reserve.skillECooldown,4);
  }
});

test('a hero already dead before a gate stays dead on opening it and on retry', t => {
  const game = gameFixture(t,'map7',true);
  game.player.hp=0;
  game.handleCoopOrSoloPlayerDeath();
  unlockNextGate(game);
  assert.equal(game.party.reserve.player.hp,0);
  game.player.hp=0;
  game.handleCoopOrSoloPlayerDeath();
  game.restartGame();
  assert.equal(game.characterId,'denrai');
  assert.equal(game.party.reserve.player.hp,0);
  assert.equal(game.party.reserve.player.state,'death');
});

test('late maps replace the classic backdrop and preserve it through scene overrides and retries', t => {
  const game = gameFixture(t);
  const sky = game.arena.parallax;
  const seeds = new Set();
  for (const id of ['map6','map7','map8']) {
    game.startCampaignStage(id,1,101);
    assert.equal(sky.themeId,id);
    seeds.add(sky.expansionSeed);
    game.arena.setOverrideScene('enader_city');
    game.arena.setOverrideScene(null);
    assert.equal(sky.themeId,id);
    const seed = sky.expansionSeed;
    game.phase='gameover';
    game.restartGame();
    assert.equal(sky.themeId,id);
    assert.equal(sky.expansionSeed,seed);
    assert.equal(game.terrain.currentSeed,0);
  }
  assert.equal(seeds.size,3);
  game.returnToLobby();
  assert.equal(sky.themeId,game.arenaTheme);
});
