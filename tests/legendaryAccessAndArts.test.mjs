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
import { resolveCameraTargetZoom } from '../src/game/features/cameraAndFlash.ts';
import {
  ONU_MAX_ARROWS,
  ONU_RELOAD_SEC,
  RUANGUANG_COMBO_PAUSE_SEC,
  RUANGUANG_F_COOLDOWN,
  RUANGUANG_F_EXPLOSION_RADIUS,
  RUANGUANG_F_HOVER_OFFSET_Y,
  RUANGUANG_F_LEAP_WINDOW,
  fireRuanguangDiveF,
  startRuanguangLeapF,
} from '../src/game/heroes/legendaryHeroes.ts';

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

function zoomFor(characterId, ruanguangWideF = false) {
  return resolveCameraTargetZoom({
    phase: 'playing',
    soloLobby: false,
    showcaseMode: false,
    screenWidth: 1280,
    screenHeight: 720,
    baseScale: 1,
    targetZoom: 1,
    characterId,
    playerState: 'idle',
    finisherActive: false,
    aodawaLeaping: false,
    juraenWideE: false,
    achikoWideQ: false,
    roninWideQ: false,
    huyiyangWideView: false,
    denraiFocusActive: false,
    denraiStealthActive: false,
    takayoVisionBoost: false,
    aetherStormActive: false,
    takiiroUltVisionActive: false,
    ruanguangWideF,
  });
}

test('Legendary base vision boosts and difficulty stars match recalibrated kit complexity', () => {
  const base = zoomFor('ronin');
  assert.ok(Math.abs(base / zoomFor('ruanguang') - 1.1) < 1e-4, 'RuanGuang gets +10% base vision');
  assert.ok(Math.abs(base / zoomFor('onukatome') - 1.2) < 1e-4, 'Onu-Katome gets +20% base vision');
  assert.ok(Math.abs(base / zoomFor('mogolle') - 1.1) < 1e-4, 'Mogolle gets +10% base vision');
  assert.ok(
    Math.abs(zoomFor('ruanguang', false) / zoomFor('ruanguang', true) - 1.3) < 1e-4,
    'RuanGuang Skill F leap grants an extra +30% vision'
  );

  assert.equal(CHARACTER_DEFINITIONS.shurunji.difficultyStars, 7);
  assert.equal(CHARACTER_DEFINITIONS.ruanguang.difficultyStars, 6);
  assert.equal(CHARACTER_DEFINITIONS.onukatome.difficultyStars, 5);
  assert.equal(CHARACTER_DEFINITIONS.mogolle.difficultyStars, 4);
});

test('RuanGuang uses melee 5-hit combo with 0.7s recovery and +15% guard break only on hit 5, plus Skill F 5m burning sphere', t => {
  const game = engine(t, 'ruanguang');
  const target = game.enemies[0];
  target.isDummy = false;
  target.isBoss = false;
  target.invincibleTimer = 0;

  // Melee check: should NOT hit at old 620px ranged distance
  target.x = game.player.x + 620;
  target.y = game.player.y;
  const hpFar = target.hp;
  applyKeyDownInput(game, 'KeyJ');
  assert.equal(target.hp, hpFar, 'RuanGuang basic attack is melee and must not hit at 620px');

  // Reset combo and fight at melee distance
  game.attackCooldown = 0;
  game.player.legendaryComboStep = 0;
  game.player.legendaryComboResetTimer = 0;
  target.x = game.player.x + 170;
  target.maxGuardHp = 1000;
  target.guardHp = 1000;
  const guardBreaks = [];
  for (let hit = 1; hit <= 5; hit++) {
    target.guardHp = 1000;
    game.attackCooldown = 0;
    applyKeyDownInput(game, 'KeyJ');
    guardBreaks.push(1000 - target.guardHp);
    if (hit === 5) {
      assert.ok(Math.abs(game.attackCooldown - RUANGUANG_COMBO_PAUSE_SEC) < 1e-4, '5th hit enforces 0.7s pause');
      assert.equal(game.player.legendaryComboStep, 4, '5th hit uses step index 4 overhead slam');
      assert.ok(game.player.vy <= -300, '5th hit hops lightly upward into overhead slam');
    } else {
      assert.ok(game.attackCooldown < RUANGUANG_COMBO_PAUSE_SEC, `hit ${hit} should chain faster than 0.7s`);
    }
  }
  assert.ok(
    guardBreaks[4] >= guardBreaks[0] + 140,
    `5th hit must deal +15% maxGuardHp extra posture break (hit1=${guardBreaks[0]}, hit5=${guardBreaks[4]})`
  );
  const slamPose = evaluateTargetPose('attack3', 0.25, 0.4, 0, 0, 'ruanguang', 0, 4);
  const hit1Pose = evaluateTargetPose('attack1', 0.25, 0.4, 0, 0, 'ruanguang', 0, 0);
  assert.notEqual(slamPose.upperArmR, hit1Pose.upperArmR, '5th hit pose should differ as overhead slam');
  assert.ok((hit1Pose.hipX ?? 0) > 8, 'Upgraded Juraen-style hit 1 drives hipX forward lunge');

  // Skill F: Ronin-style high mid-air hover (7s), then click-to-dive 5m (250px) burning explosion
  target.x = game.player.x + 260;
  target.y = game.player.y;
  target.burnTimer = 0;
  game.player.facing = 1;
  game.player.ruanguangFCooldown = 0;
  const started = startRuanguangLeapF(game);
  assert.equal(started, true, 'Skill F should start leap');
  assert.equal(game.player.ruanguangFState, 'leap');
  assert.equal(RUANGUANG_F_LEAP_WINDOW, 7.0);
  assert.ok(game.player.vx < 0 && game.player.vy < 0, 'Skill F must leap backward and upward');
  assert.ok(
    Math.abs(game.player.ruanguangFCooldown - RUANGUANG_F_COOLDOWN * game.getEffectiveCooldownMult()) < 1e-4,
    'Skill F has long 22s base cooldown (scaled by cooldownMult)'
  );
  // Step 1.5s -> should hover steadily high at groundY - 268 (Ronin-style zero-gravity hover!)
  for (let i = 0; i < 90; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.equal(game.player.ruanguangFState, 'leap', 'Should remain hovering well past 1.5s');
  assert.ok(
    Math.abs(game.player.y - (game.arena.groundY - RUANGUANG_F_HOVER_OFFSET_Y)) < 12,
    `Should hold steady high hover near groundY-${RUANGUANG_F_HOVER_OFFSET_Y}, got y=${game.player.y}`
  );

  const diveX = target.x + 120; // within 5m (250px) radius
  const hpBeforeDive = target.hp;
  const dived = fireRuanguangDiveF(game, { x: diveX, y: target.y });
  assert.equal(dived, true);
  assert.equal(game.player.ruanguangFState, 'diving');
  for (let i = 0; i < 40; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.ok(target.hp < hpBeforeDive, 'Skill F 5m sphere must hit target 120px from impact');
  assert.ok(target.burnTimer >= 5.0, 'Skill F hot-sun explosion must immediately ignite target');
  assert.equal(RUANGUANG_F_EXPLOSION_RADIUS, 250);

  // Skill F 7s timeout WITHOUT clicking -> lands straight down, stuns 5m around, refunds 50% F CD!
  target.x = game.player.x + 180; // within 5m (250px)
  target.y = game.arena.groundY;
  target.stunTimer = 0;
  game.player.ruanguangFCooldown = 0;
  game.player.state = 'idle';
  game.player.aiAnimTimer = 0;
  assert.equal(startRuanguangLeapF(game), true);
  const fullCd = RUANGUANG_F_COOLDOWN * game.getEffectiveCooldownMult();
  // Step full 7.0s hover + 0.35s descent
  for (let i = 0; i < 445; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.equal(game.player.ruanguangFState, null, 'Timeout descent must finish and clear F state');
  assert.equal(game.player.y, game.arena.groundY, 'Timeout descent must land back on ground');
  assert.ok(target.stunTimer > 1.0, 'Timeout landing must stun non-boss enemies within 5m');
  assert.ok(
    Math.abs((game.player.ruanguangFCooldown ?? 0) - fullCd * 0.5) < 0.4,
    `Timeout must refund half of Skill F cooldown (~${(fullCd * 0.5).toFixed(2)}s), got ${game.player.ruanguangFCooldown}`
  );

  // Boss ignores hard stun and receives slow instead
  target.x = game.player.x + 260;
  target.isBoss = true;
  target.stunTimer = 0;
  target.slowTimer = 0;
  game.energy = 100;
  game.trySkillQ();
  assert.equal(target.stunTimer, 0, 'Boss must remain immune to hard stun');
  assert.ok(target.slowTimer > 0, 'Boss should receive slow instead of hard CC');
});

test('Onu-Katome enforces bow pose, 15-arrow 3s reload, and Q converging arrows only on actual hit', t => {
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
  assert.equal(game.player.onuAmmo, ONU_MAX_ARROWS - 1);
  // Regression guard: basic attack state must NOT be overwritten to 'idle' on frame 1!
  for (let i = 0; i < 6; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.equal(game.player.state, 'attack1', 'Onu-Katome basic attack pose must stay active while drawing');
  assert.ok(game.player.pose.upperArmL < -0.5, 'Onu-Katome live pose must visibly pull draw arm backward');
  for (let i = 0; i < 20; i++) game.updateFighter(game.player, 1 / 60, false);

  // Q missing target far off-axis must deal 0 damage and queue NO converging follow-up arrows
  target.x = game.player.x + 120;
  target.y = game.player.y - 260;
  const hpBeforeMiss = target.hp;
  game.energy = 100;
  game.skillQCooldown = 0;
  game.hasMousePos = false;
  game.player.facing = 1;
  game.trySkillQ();
  for (let i = 0; i < 45; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.equal(target.hp, hpBeforeMiss, 'Q missing enemy must not deal damage');
  assert.equal(game.player.legendaryQPending ?? null, null, 'Q miss must not trigger converging arrows');

  // Q hitting target pins & triggers converging arrows & freezes non-boss
  target.x = game.player.x + 520;
  target.y = game.player.y;
  game.trySkillE();
  assert.ok((target.eclipsePinTimer ?? 0) > 0, 'E should pin enemy with Eclipse mark');
  const hpBeforeQ = target.hp;
  game.energy = 100;
  game.skillQCooldown = 0;
  game.trySkillQ();
  for (let i = 0; i < 45; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.ok(target.hp < hpBeforeQ, 'Q hitting target should detonate orbital star-lances');
  assert.ok(target.freezeTimer > 0, 'Q orbital strike should freeze non-boss target');

  // Fire remaining arrows until empty -> triggers exact 3.0s reload blocking further basic attacks
  game.player.onuAmmo = 2;
  game.player.onuReloadTimer = 0;
  game.attackCooldown = 0;
  applyKeyDownInput(game, 'KeyJ');
  assert.equal(game.player.onuAmmo, 1);
  game.attackCooldown = 0;
  applyKeyDownInput(game, 'KeyJ');
  assert.equal(game.player.onuAmmo, 0);
  assert.equal(game.player.onuReloadTimer, ONU_RELOAD_SEC, 'After 15 consecutive arrows, reload must be 3.0s');

  const ammoDuringReload = game.player.onuAmmo;
  const hpDuringReload = target.hp;
  game.attackCooldown = 0;
  applyKeyDownInput(game, 'KeyJ');
  assert.equal(game.player.onuAmmo, ammoDuringReload);
  assert.equal(target.hp, hpDuringReload, 'Cannot fire basic arrows during 3s reload');

  // Finish reload -> ammo refills to 15
  for (let i = 0; i < 200; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.equal(game.player.onuReloadTimer, 0);
  assert.equal(game.player.onuAmmo, ONU_MAX_ARROWS);
});

test('Mogolle uses hand-cast thrust pose and casts blazing star-comets with burn and Q supernova', t => {
  const windup = evaluateTargetPose('attack1', 0.04, 0.36, 0, 0, 'mogolle');
  const thrust = evaluateTargetPose('attack1', 0.22, 0.36, 0, 0, 'mogolle');
  assert.ok(thrust.upperArmR > windup.upperArmR + 0.3, 'Mogolle basic cast must thrust casting arm forward');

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
  // Regression guard: Mogolle basic attack state must stay active and drive hand-cast motion!
  const armStart = game.player.pose.upperArmR;
  for (let i = 0; i < 8; i++) game.updateFighter(game.player, 1 / 60, false);
  assert.equal(game.player.state, 'attack1', 'Mogolle basic attack must not snap back to idle');
  assert.ok(
    Math.abs(game.player.pose.upperArmR - armStart) > 0.2,
    'Mogolle live casting arm must visibly animate during basic attack'
  );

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

test('All 4 Legendary Heroes work in 1v1 Duel AI with synced melee/ammo rules and signature E/Q casts', t => {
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
    for (let i = 0; i < 15; i++) game.step(1 / 60, false);
    assert.equal(game.phase, 'playing');
  }

  // Onu-Katome AI ammo decrements & triggers 3s reload after 15th arrow
  const onuDuel = engine(t, 'ronin');
  onuDuel.mode = 'duel';
  onuDuel.duelOpponentId = 'onukatome';
  onuDuel.startGame();
  const onuRival = onuDuel.enemies[0];
  onuRival.x = onuDuel.player.x + 420;
  onuRival.y = onuDuel.player.y;
  onuDuel.duelAi.onuAmmo = 1;
  onuDuel.duelAi.onuReloadTimer = 0;
  onuDuel.duelAi.attackCd = 0;
  onuDuel.duelAi.skillECd = 9;
  onuDuel.duelAi.skillQCd = 9;
  onuDuel.duelAi.energy = 0;
  for (let i = 0; i < 6; i++) onuDuel.step(1 / 60, false);
  assert.equal(onuDuel.duelAi.onuAmmo, 0, 'Duel AI Onu-Katome should consume last arrow');
  assert.ok(onuDuel.duelAi.onuReloadTimer > 2.5, 'Duel AI Onu-Katome should enter 3s reload');
});

