import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { ENEMY_ATTACKS } from '../src/game/attacks.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { withDuelSeed } from '../src/game/features/duelRandom.ts';
import { AODAWA_Q } from '../src/game/heroes/aodawa.ts';
import { VeldrisController } from '../src/game/heroes/veldris.ts';
import {
  createDefaultCampaignProgress, getCampaignMapCounts, getCampaignStageCounts, getCampaignStageStyle, isCampaignStageUnlocked,
  recordCampaignStageClear, sanitizeCampaignProgress, STAGES_PER_MAP,
} from '../src/game/features/campaignMode.ts';
import {
  createDefaultExpansionProgress, isExpansionMapUnlocked, isExpansionStageUnlocked,
} from '../src/config/balanceRules.ts';

function training(t, hero) {
  const previousMute = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = previousMute; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.characterId = hero;
  game.mode = 'training';
  game.startGame();
  return game;
}

test('Hardcore can beat the current Normal frontier without unlocking another stage or map', () => {
  const map = 'crimson_moon';
  const nextMap = 'sakura_ruins';
  const defaultProgress = createDefaultCampaignProgress();
  const hcFirst = recordCampaignStageClear(defaultProgress, map, 1, 'A', 'HARDCORE');
  assert.equal(hcFirst.isFirstClear, true);
  assert.equal(hcFirst.unlockedNextStage, null);
  assert.equal(isCampaignStageUnlocked(hcFirst.nextProgress, map, 2), false);
  assert.equal(hcFirst.nextProgress.clearedStages[map], 0);
  assert.equal(getCampaignStageStyle(hcFirst.nextProgress, map, 1, 'NORMAL'), undefined);

  const normalFirst = recordCampaignStageClear(hcFirst.nextProgress, map, 1, 'B', 'NORMAL');
  assert.equal(normalFirst.unlockedNextStage, 2);
  assert.equal(normalFirst.isFirstClear, true);
  assert.equal(getCampaignStageStyle(normalFirst.nextProgress, map, 1, 'HARDCORE'), 'A');

  const penultimate = sanitizeCampaignProgress({ clearedStages: { [map]: STAGES_PER_MAP - 1 } });
  const hcBoss = recordCampaignStageClear(penultimate, map, STAGES_PER_MAP, 'S', 'HARDCORE');
  assert.equal(hcBoss.unlockedNextMapId, null);
  assert.equal(isCampaignStageUnlocked(hcBoss.nextProgress, nextMap, 1), false);
  assert.equal(getCampaignStageStyle(hcBoss.nextProgress, map, STAGES_PER_MAP - 1, 'HARDCORE'), undefined);
  const normalBoss = recordCampaignStageClear(hcBoss.nextProgress, map, STAGES_PER_MAP, 'A', 'NORMAL');
  assert.equal(normalBoss.unlockedNextMapId, nextMap);
  assert.equal(isCampaignStageUnlocked(normalBoss.nextProgress, nextMap, 1), true);
  const loaded = sanitizeCampaignProgress(JSON.parse(JSON.stringify(normalBoss.nextProgress)));
  assert.equal(getCampaignStageStyle(loaded, map, STAGES_PER_MAP, 'HARDCORE'), 'S');
});

test('campaign totals include all eight maps and count clears in the selected difficulty', () => {
  const campaign = recordCampaignStageClear(
    createDefaultCampaignProgress(), 'crimson_moon', 1, 'A', 'NORMAL',
  ).nextProgress;
  const progress = recordCampaignStageClear(campaign, 'crimson_moon', 1, 'S', 'HARDCORE').nextProgress;
  const expansion = {
    ...createDefaultExpansionProgress(),
    map6_normal_stage: 20, map7_normal_stage: 20, map8_normal_stage: 11,
    map6_hardcore_stage: 3, map7_hardcore_stage: 2, map8_hardcore_stage: 1,
  };
  assert.equal(getCampaignMapCounts(progress, expansion).total, 8);
  assert.deepEqual(getCampaignStageCounts(progress, expansion, 'NORMAL'), { cleared: 52, total: 135 });
  assert.deepEqual(getCampaignStageCounts(progress, expansion, 'HARDCORE'), { cleared: 7, total: 135 });
});

test('Expansion unlocks also depend on Normal records and reject inaccessible starts', (t) => {
  const game = training(t, 'ronin');
  game.campaignProgress.clearedStages.astral_void_spire = STAGES_PER_MAP;
  game.expansionProgress = { ...createDefaultExpansionProgress(), map6_hardcore_stage: 20 };
  assert.equal(isExpansionMapUnlocked(game.campaignProgress, game.expansionProgress, 'map7'), false);
  assert.equal(isExpansionStageUnlocked(game.campaignProgress, game.expansionProgress, 'map6', 2), false);
  game.activateExpansionStage('map7', 1, 'HARDCORE');
  assert.equal(game.activeExpansionMap, null);
  game.activateExpansionStage('map6', 2, 'HARDCORE');
  assert.equal(game.activeExpansionMap, null);
  game.expansionProgress.map6_normal_stage = 20;
  assert.equal(isExpansionMapUnlocked(game.campaignProgress, game.expansionProgress, 'map7'), true);
});

test('all three F heroes break hitstun, halve burst damage and retain their cooldown', (t) => {
  const game = training(t, 'kensei');
  for (const hero of ['kensei', 'tfuneon', 'chronos']) {
    game.characterId = hero;
    game.restartGame();
    const p = game.player;
    const enemy = game.enemies[0];
    p.state = 'stunned';
    p.stunTimer = 3;
    p.slowTimer = 2;
    game.virtualSkillF();
    assert.equal(p.stunTimer, 0);
    assert.equal(p.slowTimer, 0);
    assert.notEqual(p.state, 'stunned');
    assert.equal(p.combatResolveTimer, 2);
    assert.equal(game.absorbPlayerDamageWithShield(40), 20);
    const hp = p.hp;
    game.applyHit(enemy, p, { ...ENEMY_ATTACKS.attack2, heavy: true }, false);
    assert.ok(p.hp < hp);
    assert.notEqual(p.state, 'knockback');
    p.combatResolveTimer = 0;
    game.virtualSkillF();
    assert.equal(p.combatResolveTimer, 0);
  }
  // A seeded sample verifies the passive uses the 50% roll in the normal reaction path.
  const rolls = withDuelSeed(42, () => Array.from({ length: 400 }, () => game.resistsHitReaction(game.player)));
  const resisted = rolls.filter(Boolean).length;
  assert.ok(resisted > 160 && resisted < 240);
});

test('LAN applies F protection and freezes only the opponent during Chronos Q', (t) => {
  const game = training(t, 'chronos');
  const match = {
    matchId: 'resolve', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 3,
    p1: { name: 'P1', heroId: 'ronin', loadout: null },
    p2: { name: 'P2', heroId: 'chronos', loadout: null },
  };
  const makeSide = (engine, mySlot) => {
    engine.attachFighterLayers();
    engine.startLocalPvpMatch({ ...match, mySlot });
    engine.pvpSync.roundCountdownTimer = engine.otherSide.pvpSync.roundCountdownTimer = 0;
    return engine;
  };
  const host = makeSide(new StickmanGameEngine({}, () => {}), 'p1');
  const guest = makeSide(game, 'p2');
  t.mock.method(localPvpClient, 'sendCombatPacket', (packet) => {
    (packet.type === 'pvp_input' ? host : guest).handleLocalPvpPacket(JSON.parse(JSON.stringify(packet)));
  });
  guest.player.state = host.otherSide.player.state = 'stunned';
  guest.player.stunTimer = host.otherSide.player.stunTimer = 2;
  guest.virtualSkillF();
  host.duelSession.advance(1);
  guest.duelSession.advance(1);
  assert.ok(guest.player.combatResolveTimer > 0);
  assert.notEqual(guest.player.state, 'stunned');
  const hp = guest.player.hp;
  guest.handleIncomingPvpHit({ dmg: 60, dir: 1, kbX: 300, kbY: -140, stunSec: 2, slowSec: 2, heavy: true });
  assert.equal(guest.player.hp, hp - 30);
  assert.equal(guest.player.slowTimer, 0);
  assert.notEqual(guest.player.state, 'stunned');

  guest.energy = host.otherSide.energy = guest.maxEnergy;
  host.energy = guest.otherSide.energy = host.maxEnergy;
  guest.virtualSkillQ();
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) {
      host.duelSession.advance(1);
      guest.duelSession.advance(1);
    }
  };
  advance(1);
  const frozenX = host.player.x;
  const casterX = guest.player.x;
  const frozenStateTime = host.player.stateTime;
  host.setVirtualMove(1, 0);
  host.virtualSkillQ();
  host.virtualAttack();
  guest.setVirtualMove(-1, 0);
  advance(24);
  assert.equal(host.player.x, frozenX);
  assert.equal(host.player.stateTime, frozenStateTime);
  assert.equal(guest.otherSide.player.x, frozenX);
  assert.equal(host.energy, host.maxEnergy);
  assert.ok(guest.player.x < casterX);
  advance(220);
  assert.ok(host.player.x > frozenX);
});

test('Chronos stops Boss physics and attack timers while moving during Q', (t) => {
  const game = training(t, 'chronos');
  const boss = game.enemies[0];
  boss.isBoss = true;
  boss.vx = 250;
  boss.currentAttack = ENEMY_ATTACKS.attack2;
  boss.state = ENEMY_ATTACKS.attack2.state;
  boss.stateTime = 0.2;
  const x = boss.x;
  const playerX = game.player.x;
  game.energy = game.maxEnergy;
  game.virtualSkillQ();
  game.setVirtualMove(1, 0);
  for (let i = 0; i < 12; i++) game.step(1 / 60, false);
  assert.equal(boss.x, x);
  assert.equal(boss.stateTime, 0.2);
  assert.ok(game.player.x > playerX);
});

test('Kensei chains three fast swings, rests one second, and skips the rest during Q', (t) => {
  const game = training(t, 'kensei');
  game.enemies = [];
  const tick = () => game.step(1 / 60, false);
  const finishAttack = () => {
    for (let i = 0; i < 60 && game.player.currentAttack; i++) tick();
    assert.equal(game.player.currentAttack, null);
  };
  const swingThreeTimes = (inDomain) => {
    for (let i = 1; i <= 3; i++) {
      game.tryPlayerAttack();
      assert.equal(game.player.currentAttack?.state, `kenseiAttack${i}`);
      assert.ok(game.player.attackSpeedScale > game.stats.attackSpeedMult);
      finishAttack();
      assert.equal(game.attackCooldown, i === 3 && !inDomain ? 1 : 0);
    }
  };
  swingThreeTimes(false);
  game.tryPlayerAttack();
  assert.equal(game.player.currentAttack, null);
  for (let i = 0; i < 61; i++) tick();
  assert.equal(game.attackCooldown, 0);

  game.virtualSkillQ();
  finishAttack();
  assert.equal(game.kensei.isDomainActive(), true);
  swingThreeTimes(true);
  game.tryPlayerAttack();
  assert.equal(game.player.currentAttack?.state, 'kenseiAttack1');
});

test('Huyiyang sees 45% farther while aiming Q and through the Long Pháo volley', (t) => {
  const game = training(t, 'huyiyang');
  game.app = { screen: { width: 1420, height: 840 } };
  game.energy = game.maxEnergy;
  game.updateCamera(5);
  const normal = game.world.scale.x;
  const ratio = () => {
    game.updateCamera(5);
    return normal / game.world.scale.x;
  };
  const assertWide = () => assert.ok(Math.abs(ratio() - 1.45) < 1e-8);
  game.virtualSkillQ();
  assert.equal(game.huyiyang.chargeStanceActive, true);
  assertWide();
  game.virtualSkillQ();
  assert.ok(Math.abs(ratio() - 1) < 1e-8);

  game.virtualSkillQ();
  game.huyiyang.beginChargeHold();
  game.virtualSkillQ();
  assert.equal(game.huyiyang.isPendingThrowRelease(), true);
  assertWide();
  game.step(0.2, false);
  assert.equal(game.huyiyang.isPendingThrowRelease(), false);
  assert.equal(game.huyiyang.isUltActive(), true);
  assertWide();
  for (let i = 0; i < 200 && game.huyiyang.isUltActive(); i++) game.step(1 / 60, false);
  assert.equal(game.huyiyang.isUltActive(), false);
  assert.ok(Math.abs(ratio() - 1) < 1e-8);
});

test('Aodawa clicks the same living column again while running', (t) => {
  const game = training(t, 'aodawa');
  game.energy = game.maxEnergy;
  const player = game.player;
  const ground = { x: player.x + 1350, y: game.arena.groundY };
  game.virtualSkillQ();
  game.setVirtualMove(1, 0);
  game.trySonLamAction('aodawa', 'basic', ground);
  assert.equal(player.aodawaColumnsLeft, AODAWA_Q.columns - 1);
  const startX = player.x;
  for (let i = 0; i < 38; i++) game.step(1 / 60, false);
  assert.ok(player.x > startX);
  const raised = { x: ground.x, y: game.aodawaFloorY(ground.x) };
  assert.ok(raised.y < ground.y);
  game.trySonLamAction('aodawa', 'basic', raised);
  assert.equal(player.aodawaColumnsLeft, AODAWA_Q.columns - 2);
  const afterClick = player.x;
  game.step(1 / 60, false);
  assert.ok(player.x > afterClick);
});

test('Veldris Q calls exactly one satellite beam and only after E hits its target', () => {
  const veldris = new VeldrisController();
  const origin = { x: 0, y: -54 };
  const hit = [];
  const noop = () => {};
  const enemy = { id: 1, x: 280, y: 0, hp: 1000, state: 'idle' };
  const bystander = { ...enemy, id: 2, x: 310, y: 0 };
  const ctx = {
    playerX: 0, playerY: 0, playerFacing: 1, aimAngle: 0, heroLevel: 1, enemies: [enemy, bystander],
    damageMult: 1, skillDmgMult: 1, passiveProcMult: 1, arenaLeft: -200, arenaRight: 2000, groundY: 0,
    addShake: noop, addEnergy: noop, slowEnemy: noop, triggerScreenFlash: noop, spawnAuraRing: noop,
    playRailShot: noop, playDetonate: noop, pushEvent: noop, spawnFloatingText: noop, reduceSkillECooldown: noop,
    dealVeldrisDamage: (id, _dmg, _x, _y, _stun, _heavy, _guard, tag) => {
      if (tag === 'VỆ TINH') hit.push(id);
    },
  };
  veldris.fireOrbitalQ(origin, Math.PI, ctx);
  veldris.update(0.5, ctx, false);
  assert.deepEqual(hit, []);
  veldris.fireTetherE(origin, 0, ctx);
  for (let i = 0; i < 15; i++) veldris.update(1 / 60, ctx, false);
  veldris.fireOrbitalQ(origin, Math.PI, ctx);
  veldris.update(0.5, ctx, false);
  assert.deepEqual(hit, [enemy.id]);
});

test('ChinD substitutes a damaging skill, then another skill takes HP and removes all 34 petals', (t) => {
  const game = training(t, 'chind');
  game.energy = game.maxEnergy;
  game.virtualSkillQ();
  const hp = game.player.hp;
  game.buildEnemyTraitContext().onDamagePlayer(40, 0, 'Phép');
  assert.equal(game.player.hp, hp);
  assert.equal(game.sakuraPetals.length, 34);
  game.player.invincibleTimer = 0;
  game.buildEnemyTraitContext().onDamagePlayer(40, 0, 'Phép');
  assert.equal(game.player.hp, hp - 40);
  assert.equal(game.sakuraPetals.length, 0);
});

test('a thrown sword hitting only the head applies damage along its swept path', (t) => {
  const game = training(t, 'ronin');
  const enemy = game.enemies[0];
  enemy.joints.head = { x: enemy.x, y: enemy.y - 150 };
  const hp = enemy.hp;
  const hitIds = new Set();
  game.flyingSwords = [{
    phase: 'launch', x: enemy.x - 90, y: enemy.joints.head.y, vx: 1800, vy: 0,
    timer: 0, life: 1, trail: [], hitIds,
  }];
  game.updateFlyingSwords(0.1);
  assert.ok(enemy.hp < hp);
  assert.equal(hitIds.has(enemy.id), true);
});

test('Takayo Robot preserves actions against damaging heavy attacks throughout the buff', (t) => {
  const game = training(t, 'takayo');
  game.energy = game.maxEnergy;
  game.virtualSkillQ();
  assert.equal(game.isTakayoRobot(game.player), true);
  game.player.invincibleTimer = 0;
  const enemy = game.enemies[0];
  const hp = game.player.hp;
  game.applyHit(enemy, game.player, { ...ENEMY_ATTACKS.attack2, heavy: true }, false);
  assert.ok(game.player.hp < hp);
  assert.notEqual(game.player.state, 'knockback');
  assert.equal(game.player.stunTimer, 0);
});
