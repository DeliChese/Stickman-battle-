import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GoldAmount } from '../src/components/GoldAmount.tsx';
import { CampaignMapPage } from '../src/components/CampaignMapPage.tsx';
import { BattleHubOverlay } from '../src/components/BattleHubOverlay.tsx';
import { INITIAL_HUD } from '../src/game/features/hudDefaults.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import {
  CAMPAIGN_MAP_ORDER, CAMPAIGN_WORLD_MAP_ORDER, getCampaignStageCounts,
  getNextCampaignMapId, recordCampaignStageClear, sanitizeCampaignProgress,
} from '../src/game/features/campaignMode.ts';
import { createDefaultSave, normalizeSaveData } from '../src/game/features/relicsAndSave.ts';

function fixture(t) {
  const muted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = muted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.campaignProgress = sanitizeCampaignProgress({
    clearedStages: Object.fromEntries(CAMPAIGN_MAP_ORDER.map((id) => [id, 15])),
  });
  return game;
}

test('one campaign has 215 stages and twelve sequential maps, with separate Hardcore clears', () => {
  const save = createDefaultSave();
  save.campaignProgress = sanitizeCampaignProgress({ clearedStages: { crimson_moon: 15 } });
  save.expansionProgress.map6_normal_stage = 20;
  save.expansionProgress.map7_normal_stage = 3;
  save.expansionProgress.map6_hardcore_stage = 7;
  save.campaignProgress.hardcoreBestStyleByStage['crimson_moon:1'] = 'A';
  assert.deepEqual(getCampaignStageCounts(save.campaignProgress, save.expansionProgress, 'NORMAL'), { cleared: 38, total: 215 });
  assert.deepEqual(getCampaignStageCounts(save.campaignProgress, save.expansionProgress, 'HARDCORE'), { cleared: 8, total: 215 });
  assert.equal(CAMPAIGN_WORLD_MAP_ORDER.length, 12);
  assert.equal(getNextCampaignMapId('astral_void_spire'), 'map6');
  assert.equal(getNextCampaignMapId('map6'), 'map7');
  assert.equal(getNextCampaignMapId('map7'), 'map8');
  assert.equal(getNextCampaignMapId('map8'), 'map9');
  assert.equal(getNextCampaignMapId('map11'), 'map12');
  assert.equal(getNextCampaignMapId('map12'), null);
});

test('locked or invalid expansion starts leave the current match untouched', (t) => {
  const game = fixture(t);
  game.startMatchWithMode('training');
  const player = game.player;
  for (const [map, stage] of [['map7', 1], ['map6', 2], ['map6', 0], ['map6', 21], ['map6', 1.5], ['map6', NaN]]) {
    assert.equal(game.startCampaignStage(map, stage), false);
    assert.equal(game.player, player);
    assert.equal(game.mode, 'training');
    assert.equal(game.activeExpansionMap, null);
  }
});

test('expansion start, next stage, replay and death restart all create a clean run on the same map', (t) => {
  const game = fixture(t);
  game.startMatchWithMode('training');
  const dummy = game.enemies[0];
  assert.equal(game.startCampaignStage('map6', 1, undefined, 'HARDCORE'), true);
  assert.equal(game.phase, 'playing');
  assert.equal(game.mode, 'campaign');
  assert.equal(game.runDifficulty, 'HARDCORE');
  assert.equal(game.activeExpansionMap.id, 'map6');
  assert.equal(game.activeExpansionMode, 'HARDCORE');
  assert.equal(game.enemies.includes(dummy), false);
  assert.equal(game.enemies.length, 0); // First zone spawns through the world update.
  const zoneCount = game.triggerZones.getRemainingZoneCount();
  assert.ok(zoneCount > 0);
  game.triggerZones.update(game.activeExpansionMap.worldWidth, (zone) => game.spawnExpansionTriggerZone(zone));
  assert.ok(game.enemies.length > 0);
  const oldEnemies = [...game.enemies];
  game.player.hp = 1;
  game.skillECooldown = 99;
  game.expansionProgress.map6_normal_stage = 1;
  game.expansionVictory = { mapId: 'map6', stage: 1 };
  assert.equal(game.startCampaignStage('map6', 2, undefined, 'NORMAL'), true);
  assert.equal(game.activeExpansionStage, 2);
  assert.equal(game.wave, 2);
  assert.equal(game.paused, false);
  assert.equal(game.expansionVictory, null);
  assert.equal(game.player.hp, game.player.maxHp);
  assert.equal(game.skillECooldown, 0);
  assert.ok(oldEnemies.every((e) => !game.enemies.includes(e)));
  assert.equal(game.triggerZones.getRemainingZoneCount(), zoneCount);
  for (const restart of [() => game.startCampaignStage('map6', 2), () => game.restartGame()]) {
    const oldPlayer = game.player;
    game.player.hp = 0;
    game.phase = 'gameover';
    restart();
    assert.notEqual(game.player, oldPlayer);
    assert.equal(game.player.hp, game.player.maxHp);
    assert.equal(game.activeExpansionMap.id, 'map6');
    assert.equal(game.activeExpansionStage, 2);
    assert.equal(game.triggerZones.getRemainingZoneCount(), zoneCount);
    assert.equal(game.phase, 'playing');
  }
});

test('switching back to classic campaign, Training or lobby disposes wide-map systems', (t) => {
  const game = fixture(t);
  for (const leave of [
    () => game.startCampaignStage('crimson_moon', 1),
    () => game.startMatchWithMode('training'),
    () => game.returnToLobby(),
  ]) {
    game.startCampaignStage('map6', 1);
    leave();
    assert.equal(game.activeExpansionMap, null);
    assert.equal(game.triggerZones.isActive(), false);
    assert.equal(game.hazardManager.isActive(), false);
    assert.equal(game.wideMapCamera.isActive(), false);
  }
});

test('all late maps launch with their own stage and publish it to the combat HUD', (t) => {
  const game = fixture(t);
  game.expansionProgress.map6_normal_stage = 20;
  game.expansionProgress.map7_normal_stage = 20;
  game.expansionProgress.map8_normal_stage = 19;
  let hud;
  game.onHudUpdate = (snapshot) => { hud = snapshot; };
  for (const [mapId, stage] of [['map6', 20], ['map7', 20], ['map8', 20]]) {
    const balance = game.souls;
    const progress = structuredClone(game.expansionProgress);
    assert.equal(game.startCampaignStage(mapId, stage), true);
    assert.equal(game.activeExpansionMap.id, mapId);
    assert.equal(game.activeExpansionStage, stage);
    assert.deepEqual(hud.activeExpansionStage, { mapId, stage });
    assert.equal(game.souls, balance);
    assert.deepEqual(game.expansionProgress, progress);
  }
});

test('Co-op expansion launch keeps the session and its unlock bypass without spawning classic enemies', (t) => {
  const game = fixture(t);
  game.heroLevels.denrai = 1;
  game.setPartyReserve('denrai');
  // Match a guest who has not unlocked the host's selected campaign map.
  game.campaignProgress = createDefaultSave().campaignProgress;
  const member = (clientId, role) => ({ clientId, role, name: role, heroId: 'kazetsu', heroLevel: 1, circuitPoints: 0, ready: true });
  const payload = {
    partyId: 'party', sessionId: 'coop-expansion', seed: 123,
    config: { mode: 'expansion', mapId: 'map8', stage: 3, difficulty: 'HARDCORE' },
    host: member('host', 'host'), guest: member('guest', 'guest'),
  };
  const client = { setCombatListeners() {}, clearCombatListeners() {} };
  for (const clientId of ['host', 'guest']) {
    game.startCoopLanSession(payload, clientId, client);
    assert.equal(game.coopCombat.active, true);
    assert.equal(game.party.reserve, null);
    assert.equal(game.switchPartyHero(2), false);
    assert.equal(game.campaignJourney.active, false, 'solo checkpoint state cannot run inside a LAN session');
    assert.equal(game.coopCombat.sessionId, payload.sessionId);
    assert.equal(game.activeExpansionMap.id, 'map8');
    assert.equal(game.activeExpansionStage, 3);
    assert.equal(game.activeExpansionMode, 'HARDCORE');
    assert.equal(game.runDifficulty, 'HARDCORE');
    assert.equal(game.coopBypassUnlock, false);
    assert.equal(game.enemies.length, 0);
    assert.ok(game.coopAlly);
    game.stopCoopSession(false);
  }
});

test('old v2 saves retain balances, builds and expansion records without granting first-clear status again', () => {
  for (const balance of [0, 1, 3150, 987654]) {
    const oldSave = createDefaultSave();
    oldSave.souls = balance;
    oldSave.heroLevels.ronin = 3;
    oldSave.heroCopies.ronin = 1;
    oldSave.campaignProgress = sanitizeCampaignProgress({ clearedStages: { crimson_moon: 15 } });
    oldSave.expansionProgress.map6_normal_stage = 20;
    oldSave.expansionProgress.map7_hardcore_stage = 12;
    const loaded = normalizeSaveData(JSON.parse(JSON.stringify(oldSave)));
    assert.equal(loaded.souls, balance);
    assert.deepEqual(loaded.expansionProgress, oldSave.expansionProgress);
    assert.deepEqual(loaded.inventory, oldSave.inventory);
    assert.deepEqual(loaded.heroLoadouts, oldSave.heroLoadouts);
    assert.equal(loaded.heroLevels.ronin, 3);
    assert.equal(loaded.heroCopies.ronin, 1);
    assert.equal(recordCampaignStageClear(loaded.campaignProgress, 'crimson_moon', 15, 'A', 'NORMAL').isFirstClear, false);
    assert.deepEqual(normalizeSaveData(loaded), loaded);
    assert.equal('gold' in loaded, false);
  }
});

test('campaign and currency rendering expose 215 stages, twelve maps and a labeled gold coin', () => {
  const gold = renderToStaticMarkup(createElement(GoldAmount, null, '3.150'));
  assert.match(gold, /<svg[^>]*aria-label="Xu Vàng"/);
  assert.match(gold, /3\.150/);
  const markup = renderToStaticMarkup(createElement(CampaignMapPage, {
    hud: INITIAL_HUD, onBack() {}, onSelectArena() {}, onStartCampaignStage() {},
    onStartArenaMode() {}, onSetDifficultyMode() {},
  }));
  assert.match(markup, /0\/215 ải/);
  assert.match(markup, /1\/12 bản đồ/);
  assert.match(markup, /PHÁO ĐÀI BĂNG GIÁ/);
});

test('battle-mode card uses actual late-map progress and the selected difficulty', () => {
  const hud = structuredClone(INITIAL_HUD);
  hud.campaignProgress = sanitizeCampaignProgress({
    clearedStages: Object.fromEntries(CAMPAIGN_MAP_ORDER.map((id) => [id, 15])),
  });
  hud.expansionProgress.map6_normal_stage = 20;
  hud.expansionProgress.map7_normal_stage = 4;
  hud.expansionProgress.map6_hardcore_stage = 3;
  const render = () => renderToStaticMarkup(createElement(BattleHubOverlay, {
    hud, onNavigate() {}, onLaunchMode() {}, onOpenPvpModal() {},
  }));
  assert.match(render(), /99\/215 Ải · Thường/);
  hud.selectedDifficultyMode = 'HARDCORE';
  assert.match(render(), /3\/215 Ải · Hardcore/);
});
