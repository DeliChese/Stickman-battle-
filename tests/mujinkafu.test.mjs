import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { PLAYER_ATTACKS } from '../src/game/attacks.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { MujinkafuController } from '../src/game/heroes/mujinkafu.ts';

test('Vô Hình Trảm damages moving and stationary PvE targets on the same stroke', () => {
  const kit = new MujinkafuController();
  const target = (id, x, y, state, isBoss = false) => ({ id, x, y, state, isBoss });
  const hits = [];
  const controlled = [];
  const context = {
    enemies: [
      target(1, 200, 400, 'idle'),
      target(2, 330, 400, 'run'),
      target(3, 550, 400, 'run', true),
      target(4, 650, 280, 'jump'),
      target(5, 700, 400, 'death'),
    ],
    playerX: 100, playerY: 400, playerFacing: 1, clock: 0, damageMult: 1,
    dealDirectDamage: (id, damage) => hits.push([id, damage]),
    stunOrSlowEnemy: (id, stun, slow) => controlled.push([id, stun, slow]),
    spawnAuraRing() {}, playBurst() {}, playSlash() {}, addShake() {},
    triggerScreenFlash() {}, pushEvent() {}, onQFinished() {},
  };
  kit.startUltQ(() => {});
  kit.beginDrawStroke({ x: 100, y: 352 });
  kit.extendDrawStroke({ x: 500, y: 352 });
  kit.extendDrawStroke({ x: 760, y: 352 });
  // The runner moves into the drawn route before the cast lands.
  context.enemies[1].x += 80;
  kit.update(0, kit.drawTimer, context);
  assert.deepEqual(hits, [[1, 22], [2, 22], [3, 22]]);
  assert.deepEqual(controlled, [[1, 1, 1], [2, 1, 1], [3, 1, 1]]);
});

test('Mujinkafu can return to the E afterimage after the old expiry', () => {
  const kit = new MujinkafuController();
  const moves = [];
  const context = {
    enemies: [], playerX: 600, playerY: 400, groundY: 400, clock: 0,
    movePlayerTo: (x) => moves.push(x),
    playSlash() {}, addShake() {}, spawnAuraRing() {}, pushEvent() {},
  };
  kit.startVoidStepE(300, 400, 600, 0, 1000, () => {}, () => {});
  assert.equal(kit.getAfterimageTimer(), 4.5);
  kit.update(3, 3, context);
  assert.equal(kit.getAfterimageTimer(), 1.5);
  assert.equal(kit.triggerVoidReturnE(context), true);
  assert.equal(moves.at(-1), 300);
  assert.equal(kit.getAfterimageTimer(), 0);
  assert.deepEqual(
    ['Atk1', 'Atk2', 'Atk3', 'DashSlash', 'AirSlash', 'AirPlunge'].map(
      (name) => PLAYER_ATTACKS[`mujinkafu${name}`].damage
    ),
    [6.6, 7.7, 11, 8.8, 8.8, 19.8]
  );
});

test('a P2 cast synchronizes its drawn PvP replay and early-release damage to P1', (t) => {
  t.mock.method(sound, 'setBgmScene', () => {});
  const wasMuted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = wasMuted; });

  const match = {
    matchId: 'mujinkafu-test', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 3,
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'mujinkafu', loadout: null },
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
  const advance = (steps = 1) => {
    host.duelSession.advance(steps);
    guest.duelSession.advance(steps);
  };
  const x = host.player.x;
  const y = host.player.y - 48;
  host.player.vx = 90;
  host.otherSide.energy = guest.energy = 100;
  guest.virtualSkillQ();
  advance();
  for (const [op, px, py] of [
    ['press', x - 140, y], ['move', x - 40, y - 30], ['move', x + 90, y],
    ['release', x + 90, y],
  ]) {
    guest.duelSession.capture({ kind: 'pointer', op, button: 0, x: px, y: py });
    advance();
  }
  const onHost = host.otherSide.mujinkafu;
  const onGuest = guest.mujinkafu;
  assert.deepEqual(onHost.strokes, [[{ x: x - 140, y }, { x: x - 40, y: y - 30 }, { x: x + 90, y }]]);
  assert.deepEqual(onHost.strokes, onGuest.strokes);
  assert.equal(onHost.gfx.context.instructions.length, 0);
  assert.ok(onGuest.gfx.context.instructions.length > 0);

  const before = host.player.hp;
  guest.virtualSkillR();
  advance();
  assert.ok(host.player.hp < before);
  assert.equal(guest.otherSide.player.hp, host.player.hp);
  assert.ok(onHost.gfx.context.instructions.length > 2, 'the replay includes more than the sheathe flash');
  assert.deepEqual(onHost.replayStrokes, onGuest.replayStrokes);
  const paths = (kit) => kit.gfx.context.instructions.map(({ data }) => data.path.instructions);
  assert.deepEqual(paths(onHost), paths(onGuest));
});
