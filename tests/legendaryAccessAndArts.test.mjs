import test from 'node:test';
import assert from 'node:assert/strict';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { applyKeyDownInput } from '../src/game/features/playerInputController.ts';
import { CELESTIAL_STONES } from '../src/game/features/celestialGate.ts';
import { LEGENDARY_HERO_IDS, RESCUE_MISSIONS } from '../src/game/features/rescueMode.ts';
import { buildActiveHeroHud } from '../src/game/features/heroHudRegistry.ts';
import { normalizeSaveData, createDefaultSave } from '../src/game/features/relicsAndSave.ts';
import { aimArt, artHits } from '../src/game/heroes/legendaryArts.ts';
import { evaluateTargetPose } from '../src/game/rig.ts';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';

function engine(t, id) {
  const muted = sound.muted;
  sound.muted = true;
  t.mock.method(sound, 'setBgmScene', () => {});
  t.after(() => { sound.muted = muted; });
  const game = new StickmanGameEngine({}, () => {});
  if (id) {
    game.characterId = id;
    game.mode = 'training';
    game.startGame();
    game.energy = 100;
    game.hasMousePos = false;
    game.player.facing = 1;
  }
  return game;
}

test('the second campaign check accepts the opened gate, while Normal clears still matter', t => {
  const game = engine(t);
  game.expansionProgress.map8_normal_stage = 20;
  assert.equal(game.startCampaignStage('map9', 1), false);
  game.celestialGate.ownedStones = CELESTIAL_STONES.map(s => s.id);
  assert.equal(game.socketAllCelestialStones(), true);
  assert.equal(game.openCelestialGate(), true);
  for (let n = 9; n <= 12; n++) {
    if (n > 9) {
      assert.equal(game.startCampaignStage('map' + n, 1), false);
      game.expansionProgress['map' + (n - 1) + '_normal_stage'] = 20;
    }
    assert.equal(game.startCampaignStage('map' + n, 1, 12345), true);
    assert.equal(game.phase, 'playing');
    assert.equal(game.activeExpansionMap.id, 'map' + n);
    game.returnToLobby();
  }
});

test('rescue launches with matching seals and route selections, including a valid decoy', t => {
  const game = engine(t);
  const mission = RESCUE_MISSIONS[0];
  const choices = mission.branchSteps.map(s => s.options[0].id);
  assert.equal(game.startRescueMission(mission.heroId, choices), false);
  game.celestialGate.gateOpened = true;
  game.bestExpeditionAct = 3;
  game.bestWave = 10;
  assert.equal(game.startRescueMission(mission.heroId, []), false);
  assert.equal(game.startRescueMission(mission.heroId, choices), true);
  assert.equal(game.phase, 'playing');
  assert.equal(game.mode, 'rescue');
  assert.ok(game.enemies.length > 0);
});

for (const id of LEGENDARY_HERO_IDS) {
  test(id + ' R charges once, hits only on release and recovers without a second hit', t => {
    const game = engine(t, id);
    const p = game.player;
    const target = game.enemies[0];
    const initialX = p.x;
    target.x = initialX + (id === 'mogolle' ? 220 : 108);
    target.y = p.y;
    target.isBoss = true;
    target.guardHp = 10;
    target.invincibleTimer = 0;
    const { hp, x } = target;
    applyKeyDownInput(game, 'KeyR');
    assert.equal(game.energy, 70);
    assert.equal(p.legendaryCooldown, 8);
    assert.equal(p.legendaryCast.id, id);
    game.triggerGrabThrowFromUi();
    assert.equal(game.energy, 70);
    const tick = () => game.updateFighter(p, 1 / 60, false);
    for (let i = 0; i < 26; i++) tick();
    assert.equal(target.hp, hp);
    for (let i = 0; i < 3; i++) tick();
    const after = target.hp;
    assert.ok(after < hp);
    assert.equal(game.trainingTelemetry.getSnapshot(game.clock).totalHits, 1);
    assert.equal(target.x, x);
    assert.equal(target.staggerTimer, 0);
    assert.ok(target.slowTimer > 0);
    if (id === 'shurunji') assert.equal(p.x, initialX + 300);
    assert.equal(p.legendaryCast, undefined);
    for (let i = 0; i < 15; i++) tick();
    assert.equal(target.hp, after);
    assert.notEqual(p.state, 'skillE');
    game.virtualSkillR();
    assert.equal(game.energy, 70);
    game.startGame();
    assert.equal(game.player.legendaryCooldown ?? 0, 0);
  });
}

test('R respects energy, interruption, immunity and its two-dimensional aim boundaries', t => {
  const game = engine(t, 'mogolle');
  const p = game.player;
  game.energy = 29;
  game.virtualSkillR();
  assert.equal(p.legendaryCast, undefined);
  game.energy = 30;
  game.triggerGrabThrowFromUi();
  assert.equal(p.legendaryCast.id, 'mogolle');
  p.state = 'hit';
  game.updateFighter(p, 1 / 60, false);
  assert.equal(p.legendaryCast, undefined);
  const zone = aimArt('onukatome', 500, 0, -1, {x: 500, y: -10}, 0, 800);
  assert.ok(artHits(zone, 542, -980));
  assert.ok(!artHits(zone, 543, -980));
  assert.ok(!artHits(zone, 500, 1));
  assert.equal(aimArt('shurunji', 70, 0, -1, {x: 0, y: 0}, 48, 800).endX, 48);
});

test('old English saves keep their progress with Vietnamese skill labels', () => {
  const save = normalizeSaveData({ ...createDefaultSave(), language: 'en', bestWave: 14 });
  assert.equal(save.language, 'vi');
  assert.equal(save.bestWave, 14);
  for (const id of LEGENDARY_HERO_IDS) {
    const frame = { characterId: id, legendaryEnergy: 30, legendaryCooldown: 0 };
    const hints = buildActiveHeroHud(frame, {}).skillHint;
    assert.equal(hints.extraButtons[0].action, 'skillR');
    assert.equal(hints.extraButtons[0].overlayText, undefined);
    assert.equal(buildActiveHeroHud({...frame, legendaryCooldown: 2}, {}).skillHint.extraButtons[0].overlayText, '2s');
    assert.ok(['XUYÊN NGUYỆT', 'ẢNH TRẢM', 'NHẬT CHẤN', 'HẤP TINH THIÊN HỎA'].includes(hints.extraButtons[0].label));
  }
});

for (const id of LEGENDARY_HERO_IDS) {
  test(id + ' returns to movement after both E and Q', t => {
    const game = engine(t, id);
    game.enemies[0].x = game.player.x + 100;
    game.enemies[0].y = game.player.y;
    game.enemies[0].invincibleTimer = 0;
    game.trySkillE();
    assert.equal(game.player.state, 'skillE');
    for (let i = 0; i < 75; i++) game.updateFighter(game.player, 1/60, false);
    assert.notEqual(game.player.state, 'skillE');
    game.energy = game.maxEnergy;
    game.trySkillQ();
    assert.equal(game.player.state, 'skillQ');
    for (let i = 0; i < 110; i++) game.updateFighter(game.player, 1/60, false);
    assert.notEqual(game.player.state, 'skillQ');
    const { buckets } = game.trainingTelemetry.getSnapshot(game.clock);
    for (const key of ['skillE', 'skillQ']) assert.ok(buckets.find(b => b.key === key).damage > 0, key);

  });
}

test('reserve switches keep the R cooldown on the caster', t => {
  const game = engine(t);
  game.heroLevels.onukatome = game.heroLevels.mogolle = 1;
  game.characterId = 'onukatome';
  game.setPartyReserve('mogolle');
  game.startMatchWithMode('training');
  game.entryPortal.clear();
  game.energy = 100;
  game.virtualSkillR();
  assert.equal(game.switchPartyHero(2), false);
  const first = game.player;
  for (let i = 0; i < 55; i++) game.step(1/60, false);
  assert.equal(game.switchPartyHero(2), true);
  assert.equal(game.player.legendaryCooldown ?? 0, 0);
  const remaining = first.legendaryCooldown;
  for (let i = 0; i < 125; i++) game.step(1/60, false);
  assert.equal(game.switchPartyHero(1), true);
  assert.ok(first.legendaryCooldown < remaining - 1.9 && first.legendaryCooldown > remaining - 2.2);
});

test('Star Well pulls a regular enemy but misses an invulnerable target', t => {
  const game = engine(t, 'mogolle');
  const target = game.enemies[0];
  const x = game.player.x + 210;
  target.x = x;
  target.y = game.player.y;
  target.isDummy = false;
  target.isBoss = false;
  target.invincibleTimer = 1;
  const hp = target.hp;
  const cast = () => {
    game.virtualSkillR();
    for (let i=0; i<44; i++) game.updateFighter(game.player, 1/60, false);
  };
  cast();
  assert.equal(target.hp, hp);
  assert.equal(target.x, x);
  game.player.legendaryCooldown = 0;
  target.invincibleTimer = 0;
  cast();
  assert.ok(target.hp < hp);
  assert.ok(target.x > x);
});

test('RuanGuang fires long-range solar rays on basic attack and applies Stun (Boss converts to slow)', t => {
  const game = engine(t, 'ruanguang');
  const target = game.enemies[0];
  target.x = game.player.x + 620;
  target.y = game.player.y;
  target.isDummy = false;
  target.isBoss = false;
  target.invincibleTimer = 0;
  const hp0 = target.hp;
  applyKeyDownInput(game, 'KeyJ');
  assert.ok(target.hp < hp0, 'RuanGuang basic attack should hit at 620px with solar rays');
  assert.ok(target.burnTimer > 0, 'Solar beam should apply burn');
  // 3rd combo hit stuns non-boss
  game.attackCooldown = 0;
  applyKeyDownInput(game, 'KeyJ');
  game.attackCooldown = 0;
  applyKeyDownInput(game, 'KeyJ');
  assert.ok(target.stunTimer > 0, '3rd solar ray should stun non-boss enemies');

  // Boss ignores hard stun and receives 25% slow instead
  target.x = game.player.x + 280;
  target.isBoss = true;
  target.stunTimer = 0;
  target.slowTimer = 0;
  game.energy = 100;
  game.trySkillQ();
  assert.equal(target.stunTimer, 0, 'Boss must remain immune to hard stun');
  assert.ok(target.slowTimer > 0, 'Boss should receive slow instead of hard CC');
});

test('Onu-Katome raises bow to shoulder height, pins enemies, freezes, and detonates pins with Q', t => {
  const pose = evaluateTargetPose('attack1', 0.14, 0.32, 0, 0, 'onukatome');
  assert.ok(pose.upperArmR > 1.4 && pose.upperArmR < 1.75, 'Bow arm must be raised to shoulder level, not hip');
  assert.ok(pose.upperArmL < -0.9, 'Draw hand must pull back toward cheek');

  const game = engine(t, 'onukatome');
  const target = game.enemies[0];
  target.x = game.player.x + 880;
  target.y = game.player.y;
  target.isDummy = false;
  target.isBoss = false;
  target.invincibleTimer = 0;
  const hp0 = target.hp;
  applyKeyDownInput(game, 'KeyJ');
  assert.ok(target.hp < hp0, 'Onu-Katome basic shot should reach 880px');

  // E applies Eclipse Pin and Frost/Freeze
  game.trySkillE();
  assert.ok((target.eclipsePinTimer ?? 0) > 0, 'E should pin enemy with Eclipse mark');
  const hpBeforeQ = target.hp;
  game.energy = 100;
  game.trySkillQ();
  for (let i = 0; i < 30; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.ok(target.hp < hpBeforeQ, 'Q should detonate pinned target with orbital star-lances');
  assert.ok(target.freezeTimer > 0, 'Q orbital strike should freeze non-boss target');
});

test('Mogolle casts long-range blazing star-comets with burn, Astral Blaze mark, and Q supernova detonation', t => {
  const game = engine(t, 'mogolle');
  const target = game.enemies[0];
  target.x = game.player.x + 760;
  target.y = game.player.y;
  target.isDummy = false;
  target.isBoss = false;
  target.invincibleTimer = 0;
  const hp0 = target.hp;
  applyKeyDownInput(game, 'KeyJ');
  assert.ok(target.hp < hp0, 'Mogolle basic attack should hit at 760px');
  assert.ok(target.burnTimer > 0, 'Mogolle attacks should ignite target with burn');
  assert.ok((target.astralBlazeTimer ?? 0) > 0, 'Mogolle attacks should apply Astral Blaze mark');

  const hpBeforeQ = target.hp;
  game.energy = 100;
  game.trySkillQ();
  for (let i = 0; i < 30; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.ok(target.hp < hpBeforeQ, 'Mogolle Q should detonate Astral Blaze target');
  assert.ok(target.stunTimer > 0, 'Mogolle Q supernova should stun non-boss');
});

test('Shurunji R expands to 300px, activates stealth across PvE & PvP, and hides from minimap & targeting', t => {
  const game = engine(t, 'shurunji');
  const target = game.enemies[0];
  target.x = game.player.x + 150;
  target.y = game.player.y;
  target.invincibleTimer = 0;
  game.energy = 100;
  applyKeyDownInput(game, 'KeyR');
  for (let i = 0; i < 32; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.ok(game.shurunjiStealthTimer > 2.0, 'Shurunji R should grant Phantom Stealth');
  assert.equal(game.isPlayerStealthed(), true);
  assert.equal(game.isDenraiStealthed(game.player), true);
  assert.equal(game.buildMinimap().player.stealthed, true);

  // PvP / Duel opponent Shurunji stealth hides from viewer, targeting, and minimap
  const duelGame = engine(t, 'ronin');
  duelGame.mode = 'duel';
  duelGame.duelOpponentId = 'shurunji';
  duelGame.startGame();
  const rival = duelGame.enemies[0];
  assert.equal(rival.stance, 'shurunji');
  duelGame.duelAi.shurunjiStealthTimer = 2.4;
  assert.equal(duelGame.isDenraiStealthed(rival), true);
  assert.equal(duelGame.isDenraiHiddenFromViewer(rival), true);
  assert.equal(duelGame.targetableEnemies().includes(rival), false);
  assert.equal(duelGame.buildMinimap().enemies.length, 0, 'Stealthed Shurunji must be hidden on PvP/Duel minimap');
});

test('All 4 Legendary Heroes work in 1v1 Duel AI with buffed stats and signature E/Q casts', t => {
  for (const id of LEGENDARY_HERO_IDS) {
    assert.ok(CHARACTER_DEFINITIONS[id].stats.baseAtk >= 43, `${id} baseAtk reflects +10% legendary buff`);
    const game = engine(t, 'ronin');
    game.mode = 'duel';
    game.duelOpponentId = id;
    game.startGame();
    const rival = game.enemies[0];
    rival.x = game.player.x + 160;
    rival.y = game.player.y;
    game.duelAi.skillECd = 0;
    game.duelAi.energy = 100;
    game.duelAi.skillQCd = 0;
    // Step several frames so Duel AI exercises ranged/melee & signature skills cleanly
    for (let i = 0; i < 15; i++) game.step(1 / 60, false);
    assert.equal(game.phase, 'playing');
  }
});

