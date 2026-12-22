import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { PLAYER_ATTACKS, ENEMY_ATTACKS } from '../src/game/attacks.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { withDuelSeed } from '../src/game/features/duelRandom.ts';
import { AODAWA_Q } from '../src/game/heroes/aodawa.ts';
import { VeldrisController } from '../src/game/heroes/veldris.ts';
import {
  createDefaultCampaignProgress, getCampaignStageStyle, isCampaignStageUnlocked,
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

test('Ronin hit-confirm respects active frames, keeps recovery cooldown and discards stale contact', t => {
  const game = training(t, 'ronin');
  const p = game.player, target = game.enemies[0];
  for (const action of ['dodge', 'skillE']) {
    p.state = 'idle';
    game.skillECooldown = game.dodgeCooldown = game.attackCooldown = game.hitstopTimer = 0;
    game.combatFeel.clearBuffer();
    game.beginAttack(p, PLAYER_ATTACKS.attack1);
    const attack = p.currentAttack;
    const cancel = () => action === 'dodge' ? game.tryDodge() : game.trySkillE();
    p.stateTime = attack.activeEnd / p.attackSpeedScale + 0.01;
    cancel();
    assert.equal(p.state, 'attack1', 'miss stays in recovery');
    assert.equal(game.skillECooldown + game.dodgeCooldown, 0);
    game.combatFeel.clearBuffer();
    p.stateTime = attack.activeStart / p.attackSpeedScale;
    game.applyHit(p, target, attack, false);
    assert.equal(game.roninConnected, true);
    cancel();
    assert.equal(p.state, 'attack1');
    assert.equal(game.combatFeel.peekBuffered(), action);
    game.hitstopTimer = 0;
    p.stateTime = attack.activeEnd / p.attackSpeedScale + 0.01;
    game.step(1 / 60, false);
    assert.equal(p.state, action);
    assert.ok(game.attackCooldown > 0);
    if (action === 'skillE') assert.equal(game.roninEntry, 'chain');
  }
});

test('Ronin can chain all five ground attacks, with a real recovery on the last swing', t => {
  const game = training(t, 'ronin');
  const p = game.player;
  game.beginAttack(p, PLAYER_ATTACKS.attack1);
  for (let n = 1; n <= 5; n++) {
    assert.equal(p.state, 'attack' + n);
    const attack = p.currentAttack;
    for (const frame of [0, attack.activeStart, attack.activeEnd]) {
      p.stateTime = frame / p.attackSpeedScale;
      game.updateFighter(p, 0.001, false);
      assert.ok(Object.values(p.pose).every(Number.isFinite));
    }
    p.stateTime = attack.cancelAfter / p.attackSpeedScale + 0.001;
    game.tryPlayerAttack();
  }
  assert.equal(p.state, 'attack5');
});

test('PvE tactical rewards do not stack on repeated contacts or carry over into duels', t => {
  const game = training(t, 'aether');
  game.heroCircuits.aether = { unlockedNodes: ['c_1','c_2a','p_1'], resetCount: 0 };
  const p = game.player, enemy = game.enemies[0];
  game.energy = 0;
  game.skillECooldown = 2;
  game.tryDodge();
  for (let i = 0; i < 2; i++) {
    enemy.perfectDodgedThisAttack = false;
    assert.ok(game.checkPlayerDefenseNegation(enemy,p));
  }
  assert.equal(game.skillECooldown, 1.7);
  assert.equal(game.energy, 50 * game.stats.energyGainMult + 3);
  for (const mode of ['duel','pvp_local']) {
    game.mode = mode;
    assert.equal(game.hasTactic('p_1'), false);
  }
});

test('Natural hazard mitigation is conditional, and boss tactics affect posture only', t => {
  const game = training(t, 'denrai');
  game.mode = 'campaign';
  const p = game.player;
  game.heroCircuits.denrai = { unlockedNodes: ['a_1','a_2a','a_2b'], resetCount: 0 };
  p.maxHp = 1000;
  p.hp = 300;
  game.energy = 50;
  t.mock.method(game.terrain.natural,'update', () => ({ hpRatio: 0.1, energy: 10 }));
  game.updateNaturalHazards(0.1);
  assert.equal(p.hp, 225);
  assert.equal(game.energy, 43);
  const boss = game.enemies[0];
  Object.assign(boss, { isBoss: true, guardHp: 200 });
  const hp = boss.hp;
  game.heroCircuits.denrai.unlockedNodes = ['p_1','p_2b'];
  game.applyEnemyPostureDamage(boss, 100, 1);
  assert.equal(boss.guardHp, 92);
  assert.equal(boss.hp, hp);
});

test('Ronin keeps an E pressed during hitstop through the longest swing, but never grants it on a guard', t => {
  const game = training(t, 'ronin');
  const p = game.player, target = game.enemies[0];
  target.x = p.x + 90;
  game.beginAttack(p, PLAYER_ATTACKS.attack5);
  const spec = p.currentAttack;
  p.stateTime = spec.activeStart / p.attackSpeedScale;
  target.state = 'block';
  target.facing = -1;
  target.guardHp = 999;
  game.resolveIncomingHit(p, target, spec);
  assert.equal(game.roninConnected, false);
  target.state = 'idle';
  game.applyHit(p, target, spec, false);
  game.hitstopTimer = spec.hitstop;
  game.trySkillE();
  for (let i = 0; i < 30 && p.state === 'attack5'; i++) game.step(1 / 60, false);
  assert.equal(p.state, 'skillE');
  assert.equal(game.combatFeel.peekBuffered(), null);
});

test('Ronin counter and dodge transitions pick different entry poses', t => {
  const game = training(t, 'ronin');
  const p = game.player;
  p.state = 'block';
  game.combatFeel.counterCritTimer = 1;
  game.beginAttack(p, PLAYER_ATTACKS.attack1);
  assert.equal(game.roninEntry, 'riposte');
  game.combatFeel.counterCritTimer = 0;
  p.state = 'dodge';
  game.beginAttack(p, PLAYER_ATTACKS.attack1);
  assert.equal(game.roninEntry, 'turn');
});

test('Expansion hazard callbacks apply Thích Ứng before shield absorption', t => {
  const game = training(t, 'ronin');
  game.campaignProgress.clearedStages.astral_void_spire = STAGES_PER_MAP;
  game.activateExpansionStage('map6', 1, 'NORMAL');
  assert.equal(game.activeExpansionMap.id, 'map6');
  game.heroCircuits.ronin = { unlockedNodes: ['a_1', 'a_2b'], resetCount: 0 };
  game.player.invincibleTimer = 0;
  game.player.hp = game.player.maxHp * 0.3;
  t.mock.method(game.hazardManager, 'isActive', () => true);
  t.mock.method(game.hazardManager, 'update', (_, ctx) => ctx.onDamagePlayer(40, 0, 'TRỤ SẬP'));
  const shield = t.mock.method(game, 'absorbPlayerDamageWithShield', () => 0);
  game.step(1 / 60, false);
  assert.equal(shield.mock.calls[0].arguments[0], 30);
});
