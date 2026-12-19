import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { ENEMY_ATTACKS } from '../src/game/attacks.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { withDuelSeed } from '../src/game/features/duelRandom.ts';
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

test('LAN uses the defender’s F state for incoming damage and hitstun', (t) => {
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
