import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { DENRAI_E, DENRAI_Q, DENRAI_REVOLVER } from '../src/game/heroes/denrai.ts';

function mute(t) {
  t.mock.method(sound, 'setBgmScene', () => {});
  const wasMuted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = wasMuted; });
}

function training(t) {
  mute(t);
  const game = new StickmanGameEngine({}, () => {});
  game.characterId = 'denrai';
  game.mode = 'training';
  game.startGame();
  return game;
}

test('High Noon damages all PvE bodies along a shot and stops at its extended range', (t) => {
  const game = training(t);
  const fighter = game.player;
  const muzzle = { x: fighter.joints.handR.x + 24, y: fighter.joints.handR.y };
  const aim = { x: muzzle.x + 300, y: muzzle.y };
  const dummy = game.enemies[0];
  const target = (id, distance, height = 0, invincibleTimer = 0) => {
    const x = muzzle.x + distance;
    const y = muzzle.y + height;
    return { ...dummy, id, x, y: y + 48, hp: 300, maxHp: 300, scale: 1, invincibleTimer,
      joints: { ...dummy.joints, head: { x, y: y - 42 } },
    };
  };
  const basicRange = DENRAI_REVOLVER.speed * DENRAI_REVOLVER.lifetime;
  game.enemies = [
    target(20, 140), target(21, 600), target(22, basicRange + 210),
    target(23, DENRAI_Q.range + 100), target(24, 180, -130), target(25, 170, 0, 1),
  ];
  game.app = { screen: { width: 1420, height: 840 } };
  game.updateCamera(4);
  const defaultZoom = game.world.scale.x;
  game.startDenraiHighNoon(fighter, aim);
  game.updateCamera(4);
  assert.ok(Math.abs(defaultZoom / game.world.scale.x - DENRAI_Q.vision) < 0.001);
  assert.equal(DENRAI_Q.range / basicRange, 1.25);
  fighter.stateTime = 0.16 * fighter.stateDuration + 0.001;
  game.updateAttackState(fighter, 1 / 60);
  assert.equal(fighter.denraiHighNoonShotsFired, 1);
  assert.deepEqual(game.enemies.map(({ hp }) => hp < 300), [true, true, true, false, false, false]);
  const beam = game.vfx.blinkBeams.at(-1);
  assert.ok(Math.abs(Math.hypot(beam.x2 - beam.x1, beam.y2 - beam.y1) - DENRAI_Q.range) < 0.001);
});

test('Denrai E widens PvE vision, speeds movement and throws a higher, longer-lived coin', (t) => {
  const game = training(t);
  const fighter = game.player;
  game.virtualMoveX = 1;
  game.updateFighter(fighter, 1 / 60, false);
  const normalVelocity = fighter.vx;
  fighter.vx = 0;
  game.app = { screen: { width: 1420, height: 840 } };
  game.updateCamera(4);
  const defaultZoom = game.world.scale.x;

  game.virtualSkillEDown(1, 0);
  assert.equal(game.denraiStealthTimer, DENRAI_E.stealthSeconds);
  game.updateCamera(4);
  assert.ok(Math.abs(defaultZoom / game.world.scale.x - DENRAI_E.vision) < 0.001);
  fighter.stateTime = fighter.stateDuration;
  game.updateAttackState(fighter, 1 / 60);
  fighter.vx = 0;
  game.updateFighter(fighter, 1 / 60, false);
  assert.ok(Math.abs(fighter.vx / normalVelocity - DENRAI_E.moveMultiplier) < 0.001);

  const coin = game.tossedCoins[0];
  const startY = coin.y;
  let peakY = startY;
  for (let i = 0; i < 165; i++) {
    game.updateTossedCoins(1 / 60);
    peakY = Math.min(peakY, coin.y);
  }
  assert.ok(startY - peakY > 300);
  assert.equal(game.tossedCoins.length, 1, 'the coin remains after the old 2.6-second lifetime');
  for (let i = 0; i < 40; i++) game.updateTossedCoins(1 / 60);
  assert.equal(game.tossedCoins.length, 0);
});

test('PvP hides Denrai from the rival during E and synchronizes Q hits past the aim point', (t) => {
  mute(t);
  const match = {
    matchId: 'denrai-test', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 3,
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'denrai', loadout: null },
  };
  const createSide = (mySlot) => {
    const game = new StickmanGameEngine({}, () => {});
    game.attachFighterLayers();
    game.startLocalPvpMatch({ ...match, mySlot });
    game.pvpSync.roundCountdownTimer = game.otherSide.pvpSync.roundCountdownTimer = 0;
    return game;
  };
  const host = createSide('p1');
  const guest = createSide('p2');
  t.mock.method(localPvpClient, 'sendCombatPacket', (packet) => {
    const recipient = packet.type === 'pvp_input' ? host : guest;
    recipient.handleLocalPvpPacket(JSON.parse(JSON.stringify(packet)));
  });
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) {
      host.duelSession.advance(1);
      guest.duelSession.advance(1);
    }
  };
  host.player.hp = host.player.maxHp = guest.otherSide.player.hp = guest.otherSide.player.maxHp = 1000;
  guest.virtualSkillEDown(-1, 0);
  advance(12);
  assert.equal(guest.player.renderer.container.visible, true);
  assert.equal(guest.pvpPlayerMarker.visible, true);
  assert.equal(host.otherSide.player.renderer.container.visible, false);
  assert.equal(host.otherSide.pvpPlayerMarker.visible, false);
  assert.equal(host.buildMinimap().enemies.length, 0);
  assert.equal(host.findNearestEnemy(host.player.x), null);
  assert.equal(host.otherSide.tossedCoins.length, 1);
  assert.deepEqual(host.otherSide.tossedCoins, guest.tossedCoins);

  advance(104);
  assert.equal(host.otherSide.player.renderer.container.visible, true);
  assert.equal(host.otherSide.pvpPlayerMarker.visible, true);
  assert.equal(host.buildMinimap().enemies.length, 1);
  host.otherSide.energy = guest.energy = 100;
  host.player.invincibleTimer = 0.55;
  guest.virtualSkillQ(-1, 0);
  advance(1);
  assert.ok(guest.player.denraiHighNoonPoint.x - host.player.x > 100);
  advance(26);
  assert.ok(guest.player.denraiHighNoonShotsFired > 0);
  assert.equal(host.player.hp, 1000);
  advance(24);
  assert.ok(host.player.hp < 1000);
  assert.equal(guest.otherSide.player.hp, host.player.hp);
  assert.equal(host.player.stunTimer, 0);
});
