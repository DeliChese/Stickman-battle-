import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { applyKeyDownInput } from '../src/game/features/playerInputController.ts';
import { createDefaultSave, normalizeSaveData } from '../src/game/features/relicsAndSave.ts';
import { CombatHudOverlay } from '../src/components/hud/CombatHudOverlay.tsx';
import { BattleHubOverlay } from '../src/components/BattleHubOverlay.tsx';
import { PartyPresetOverlay } from '../src/components/PartyPresetOverlay.tsx';
import { computeHeroTotalCombatPower, computeTeamCombatPower } from '../src/game/features/partyPresets.ts';
import { partyHud, withReserve } from '../src/game/features/soloParty.ts';
import { expansionSeed } from '../src/game/features/terrainGenerator.ts';

function fixture(t, leader = 'kazetsu', reserve = 'denrai') {
  const muted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = muted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const state = { save: createDefaultSave() };
  state.save.selectedCharacter = leader;
  state.save.heroLevels[leader] = 2;
  if (reserve) state.save.heroLevels[reserve] = 1;
  const game = new StickmanGameEngine({}, h => { state.hud = h; }, false,
    { load: () => state.save, save: data => { state.save = data; } });
  game.setupLobbyStage();
  game.setPartyReserve(reserve);
  return { game, state };
}

function train(game) {
  game.startMatchWithMode('training');
  game.entryPortal.clear();
  game.setTrainingDummyMode('stand');
}

test('one owned hero plays alone, BattleHub omits party editor, PartyPresetOverlay rejects locked/duplicate IDs and totals power', t => {
  const {game, state} = fixture(t, 'kazetsu', null);
  game.setPartyReserve('denrai');
  game.setPartyReserve('kazetsu');
  assert.equal(game.party.preset, null);
  const hubHtml = renderToStaticMarkup(createElement(BattleHubOverlay, {
    hud: state.hud, onNavigate() {}, onLaunchMode() {}, onOpenPvpModal() {},
  }));
  assert.ok(!hubHtml.includes('party-editor'));
  assert.ok(!hubHtml.includes('<select'));

  const overlayHtml = renderToStaticMarkup(createElement(PartyPresetOverlay, {
    characterId: state.hud.characterId,
    partyReserve: state.hud.partyReserve,
    partyPresets: state.hud.partyPresets,
    activePartyPresetIndex: state.hud.activePartyPresetIndex,
    heroLoadouts: state.hud.heroLoadouts,
    heroLevels: state.hud.heroLevels,
    heroCopies: state.hud.heroCopies,
    heroCircuits: state.hud.heroCircuits,
    onSelectPreset() {},
    onUpdatePreset() {},
    onEquipHero() {},
    onClose() {},
  }));
  assert.ok(overlayHtml.includes('ĐỘI HÌNH 2 TƯỚNG'));
  assert.ok(overlayHtml.includes('TỔNG SỨC MẠNH ĐỘI HÌNH'));
  assert.ok(!overlayHtml.includes('Denrai'));

  for (const partyReserve of [undefined, 'unknown', 'kazetsu', 'denrai']) {
    const save = normalizeSaveData({...state.save, partyReserve});
    assert.equal(save.partyReserve, null);
    assert.equal(save.souls, state.save.souls);
    assert.equal(save.partyPresets.length, 4);
  }
  train(game);
  assert.equal(game.switchPartyHero(2), false);
  assert.equal(partyHud(game), null);
});

test('party presets manage 4 named slots, swap 1<->2, persist cleanly, and compute combined 2-hero combat power', t => {
  const {game, state} = fixture(t, 'kazetsu', 'denrai');
  game.updatePartyPreset(1, { name: 'Công Boss', leader: 'denrai', reserve: 'kazetsu' });
  assert.equal(game.party.presets[1].name, 'Công Boss');
  assert.equal(game.party.presets[1].leader, 'denrai');
  assert.equal(game.party.presets[1].reserve, 'kazetsu');
  game.updatePartyPreset(1, { swap: true });
  assert.equal(game.party.presets[1].leader, 'kazetsu');
  assert.equal(game.party.presets[1].reserve, 'denrai');
  game.selectPartyPreset(1);
  assert.equal(game.party.activePresetIndex, 1);
  const reloaded = normalizeSaveData(state.save);
  assert.equal(reloaded.activePartyPresetIndex, 1);
  assert.equal(reloaded.partyPresets[1].name, 'Công Boss');

  const kPower = computeHeroTotalCombatPower('kazetsu', null, 2, null);
  const dPower = computeHeroTotalCombatPower('denrai', null, 1, null);
  const dGeared = computeHeroTotalCombatPower(
    'denrai',
    { slots: { weapon: 'wpn_mythic_godslayer', armor: null, mobility: null, core: null }, runes: { crimson: null, azure: null, amber: null } },
    1,
    { unlockedNodes: ['v_1', 'v_2a', 'v_3a', 'v_4a'], resetCount: 0 }
  );
  assert.ok(dGeared.gearPower > 0);
  assert.ok(dGeared.circuitPower > 0);
  assert.ok(dGeared.totalPower > dPower.totalPower);
  const team = computeTeamCombatPower('kazetsu', 'denrai', {}, { kazetsu: 2, denrai: 1 }, {});
  assert.equal(team.totalPower, kPower.totalPower + dPower.totalPower);
  assert.ok(team.synergyTags.includes('Đội 2 Tướng'));
});

test('1/2 preserves identity, debuffs, stats, HP and energy, ticks cooldowns without passive regeneration', t => {
  const {game, state} = fixture(t);
  assert.equal(normalizeSaveData(state.save).partyReserve, 'denrai');
  train(game);
  const first = game.player;
  first.hp = 47;
  first.slowTimer = 4;
  game.energy = 16;
  game.skillECooldown = 5;
  game.skillQCooldown = 7;
  game.dodgeCooldown = 4;
  first.state = 'stunned';
  assert.equal(game.switchPartyHero(2), false);
  first.state = 'idle';
  applyKeyDownInput(game,'Digit2');
  assert.equal(game.characterId, 'denrai');
  assert.equal(game.player.renderer.container.visible, true);
  assert.equal(first.renderer.container.visible, false);
  assert.equal(game.player.invincibleTimer, 0);
  assert.equal(game.switchPartyHero(1), false);
  game.persistSave();
  assert.equal(state.save.selectedCharacter, 'kazetsu');
  assert.equal(state.save.partyReserve, 'denrai');
  for (let i=0; i<125; i++) game.step(1/60, false);
  applyKeyDownInput(game, 'Digit1');
  assert.equal(game.player, first);
  assert.equal(first.hp, 47);
  assert.equal(game.energy, 16);
  assert.ok(first.slowTimer > 0);
  assert.ok(game.skillECooldown > 2.8 && game.skillECooldown < 3);
  assert.ok(game.skillQCooldown > 4.8 && game.skillQCooldown < 5);
  assert.ok(game.dodgeCooldown > 1.8 && game.dodgeCooldown < 2);
});

test('automatic switch bypasses cooldown and casting, then only a full wipe ends the run', t => {
  const {game} = fixture(t);
  game.startMatchWithMode('survival');
  game.entryPortal.clear();
  assert.ok(game.switchPartyHero(2));
  game.player.hp = 0;
  game.handleCoopOrSoloPlayerDeath();
  assert.equal(game.characterId,'kazetsu');
  assert.equal(game.phase, 'playing');
  game.party.cooldown = 0;
  assert.equal(game.switchPartyHero(2), false);
  game.player.hp = 0;
  game.handleCoopOrSoloPlayerDeath();
  assert.equal(game.phase,'gameover');
  game.restartGame();
  assert.ok(game.party.reserve.player.hp > 0);
  game.returnToLobby();
  assert.equal(game.party.reserve, null);
  assert.equal(game.characterId, 'kazetsu');
});

test('a Denrai bullet hits exactly once under the original owner after swapping', t => {
  const {game} = fixture(t,'denrai','kazetsu');
  train(game);
  const original = game.player;
  const stats = game.stats;
  const dummy = game.enemies[0];
  dummy.invincibleTimer = 0;
  game.bullets.push({x: dummy.x - 45, y: dummy.y - 48, vx: 1200, vy: 0,
    damage: 30, life: 0.5, isCrit: false, isVenom: true, trail: []});
  const hits = [];
  const apply = game.applyHit.bind(game);
  game.applyHit = (...args) => {
    hits.push([game.characterId, args[0].id, game.stats.baseAtk]);
    apply(...args);
  };
  assert.ok(game.switchPartyHero(2));
  game.step(1/60,false);
  assert.deepEqual(hits,[['denrai', original.id, stats.baseAtk]]);
  assert.equal(game.bullets.length, 0);
  assert.equal(game.characterId,'kazetsu');
  assert.ok(dummy.poisonTimer > 0);
  const {partyDamage, totalDamageDealt} = game.matchSummary.buildSnapshot();
  assert.ok(totalDamageDealt > 0);
  assert.deepEqual(partyDamage, [
    {name: original.name, damage: totalDamageDealt},
    {name: game.player.name, damage: 0},
  ]);
  game.recordPlayerDamageOut(dummy, 12, 'skillE');
  assert.equal(game.matchSummary.buildSnapshot().partyDamage[1].damage,12);
  assert.deepEqual(game.getMatchSummaryLabels(),{});
});

test('placed clones, marks and controller updates retain their owner, even on exceptions', t => {
  const {game} = fixture(t,'nagozae','chind');
  train(game);
  game.nagozae.spawnClone(game.player.x + 100, game.player.y, 1);
  const cloneUpdates = t.mock.method(game.nagozae, 'update');
  const markUpdates = t.mock.method(game.chindMarks, 'update');
  assert.ok(game.switchPartyHero(2));
  game.step(1/60,true);
  assert.equal(cloneUpdates.mock.callCount(),1);
  assert.equal(markUpdates.mock.callCount(),1);
  assert.ok(game.nagozae.container.visible);
  const controlled = game.player;
  assert.throws(() => withReserve(game, () => { throw new Error('test'); }));
  assert.equal(game.player, controlled);
  assert.equal(game.party.updatingReserve, false);
});

test('all playable heroes can enter and leave the field, including two independent Sơn Lâm controllers', t => {
  const {game} = fixture(t,'achiko','futugo');
  for (const hero of Object.values(CHARACTER_DEFINITIONS).filter(h => h.playable)) {
    if (hero.id === 'achiko') continue;
    game.heroLevels[hero.id] = 1;
    game.setPartyReserve(hero.id);
    train(game);
    assert.notEqual(game.sonLam,game.party.reserve.sonLam);
    assert.ok(game.switchPartyHero(2), hero.id);
    game.step(1/60,false);
    assert.equal(game.characterId,hero.id);
    game.returnToLobby();
    assert.equal(game.characterId,'achiko');
  }
});

test('all solo modes support a preset, duel, PvP and active co-op absolutely exclude it', t => {
  const {game} = fixture(t);
  for (const mode of ['survival','boss_rush','expedition','training','duel']) {
    game.startMatchWithMode(mode);
    assert.equal(!!partyHud(game),mode !== 'duel');
  }
  train(game);
  game.mode = 'pvp_local';
  assert.equal(game.switchPartyHero(2),false);
  assert.equal(partyHud(game),null);
  game.mode = 'campaign';
  game.coopBypassUnlock = true;
  assert.equal(game.switchPartyHero(2),false);
  game.coopBypassUnlock = false;
  game.coopCombat.active = true;
  assert.equal(game.switchPartyHero(2),false);
  assert.equal(partyHud(game),null);
});

test('combat HUD renders compact controls, party and skills in the real React overlay', t => {
  const {game, state} = fixture(t);
  train(game);
  const ref = {current:null};
  const html = renderToStaticMarkup(createElement(CombatHudOverlay, {
    hud: state.hud, activeChar: CHARACTER_DEFINITIONS.kazetsu, engineRef: ref, bannerRef: ref, comboRef: ref,
  }));
  assert.match(html,/reserve-switch/);
  assert.match(html,/skill-dock/);
  assert.match(html,/Tạm dừng/);
});

test('seed streams differ across stages, gates and scenes, including identical custom input', () => {
  const streams = ['sky/map6/1','sky/map7/1','sky/map8/1','sky/map6/2','gates/map6_s1_z1'];
  const values = streams.map(id => expansionSeed(101,id));
  assert.equal(new Set(values).size,streams.length);
  assert.ok(values.every(v=>v>999999999));
  assert.deepEqual(values,streams.map(id=>expansionSeed(101,id)));
});

test('a delayed poison kill is credited to the reserve shooter, not the replacement', t => {
  const {game} = fixture(t,'denrai','kazetsu');
  game.startMatchWithMode('survival');
  game.entryPortal.clear();
  const target = game.enemies[0];
  const source = game.player;
  assert.ok(game.switchPartyHero(2));
  target.hp = 1;
  target.poisonOwner = 'denrai';
  target.poisonTimer = 3;
  target.poisonTickAcc = 0.999;
  const kills = t.mock.method(game,'handleEnemyKilled');
  game.updateFighter(target,1/60,false);
  assert.equal(kills.mock.callCount(),1);
  assert.equal(kills.mock.calls[0].arguments[0].id,source.id);
  assert.equal(game.characterId,'kazetsu');
});

test('no off-field controller runs before first deployment, and a storm survives switching', t => {
  const {game} = fixture(t,'aether','gnyx');
  train(game);
  const puppet = t.mock.method(game.gnyx,'update');
  game.step(1/60,true);
  assert.equal(puppet.mock.callCount(),0);
  assert.equal(game.gnyx.container.visible,false);
  game.aetherStormTimer = 2;
  game.aetherStormStrikeAcc = 0.53;
  assert.ok(game.switchPartyHero(2));
  const owners = [];
  const tick = game.updateStormStrikes.bind(game);
  game.updateStormStrikes = dt => { owners.push(game.characterId); tick(dt); };
  game.step(1/60,true);
  assert.deepEqual(owners,['aether']);
  assert.ok(game.stormStrikes.length > 0);
  assert.equal(puppet.mock.callCount(),1);
});

test('solo 2-hero party stays strict tag-swap (no liveAlly summon) and Space cannot fly infinitely mid-air', t => {
  const {game} = fixture(t, 'kazetsu', 'denrai');
  game.startMatchWithMode('survival');
  game.entryPortal.clear();
  const lead = game.player;
  const reserve = game.party.reserve.player;

  assert.equal(game.liveAlly, null);
  assert.equal(lead.renderer.container.visible, true);
  assert.equal(reserve.renderer.container.visible, false);

  lead.x = 640;
  lead.facing = 1;
  lead.vx = 120;
  assert.ok(game.switchPartyHero(2));
  assert.equal(game.liveAlly, null);
  assert.equal(game.player, reserve);
  assert.equal(lead.renderer.container.visible, false);
  assert.equal(reserve.renderer.container.visible, true);
  assert.equal(reserve.x, 640);
  assert.equal(reserve.facing, 1);

  // Settle on uneven terrain before jumping, then spam Space mid-air — must NEVER re-launch vy
  game.player.y = game.aodawaFloorY(game.player.x);
  game.step(1 / 60, false);
  game.tryJump();
  const launchVy = game.player.vy;
  assert.ok(launchVy < -500);
  for (let i = 0; i < 12; i++) {
    game.step(1 / 60, false);
  }
  const midAirVy = game.player.vy;
  game.tryJump();
  game.step(1 / 60, false);
  assert.ok(game.player.vy > midAirVy, 'spamming Space mid-air must not reset upward jump velocity');
});
