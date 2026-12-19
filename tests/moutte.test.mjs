import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { MOUTTE, MoutteController } from '../src/game/heroes/moutte.ts';

const origin = { x: 0, y: 0 };

test('Moutte can strike and blink while aiming indefinitely, then lock a target inside the ring', () => {
  const kit = new MoutteController();
  const target = { id: 1, x: 200, y: 0 };
  kit.aiming = true;
  kit.update(60, origin, [target], () => assert.fail('Aiming should never deal damage'));
  assert.equal(kit.lock(origin, { ...target, x: MOUTTE.range + 1 }), false);
  const hits = [];
  kit.strike(origin, target, [target], (id) => { hits.push(id); return true; });
  kit.blink(origin, { x: MOUTTE.blink, y: 0 }, 215);
  assert.deepEqual(hits, [1]);
  assert.equal(kit.aiming, true);
  assert.equal(kit.lock(origin, target), true);
  assert.equal(kit.aiming, false);
  assert.equal(kit.hasVision, true);
});

test('Moutte launches from the caster, pursues an airborne target outside the ring and hits only that target', () => {
  const kit = new MoutteController();
  const target = { id: 1, x: 700, y: 0 };
  kit.aiming = true;
  assert.equal(kit.lock(origin, target), true);
  target.x = 1100;
  target.y = -225;
  const neighbors = [target, { id: 2, x: 1090, y: -225 }, { id: 3, x: 700, y: 0 }];
  const hits = [];
  const hit = (id, kind) => { hits.push([id, kind]); return true; };
  kit.update(MOUTTE.launchTime - 0.01, origin, neighbors, hit);
  assert.deepEqual(hits, []);
  assert.equal(kit.visuals(origin).some((fx) => fx.shape === 'moutteBird'), false);
  kit.update(0.11, origin, neighbors, hit);
  const bird = kit.visuals(origin).find((fx) => fx.shape === 'moutteBird');
  assert.ok(bird.x > origin.x && bird.x < target.x && bird.y < origin.y);
  assert.deepEqual(hits, []);
  kit.update(1, origin, neighbors, hit);
  assert.deepEqual(hits, [[1, 'q']]);
  assert.equal(kit.hasVision, false);
});

test('Moutte leaves a one-hit trail and the remaining shield expires after five seconds', () => {
  const kit = new MoutteController();
  const target = { id: 1, x: 130, y: 0 };
  kit.blink(origin, { x: MOUTTE.blink, y: 0 }, 200);
  assert.equal(kit.absorb(8), 0);
  assert.equal(kit.shield, 12);
  const hits = [];
  const hit = (id, kind) => { hits.push([id, kind]); return true; };
  kit.update(1, origin, [target], hit);
  kit.update(1, origin, [target], hit);
  assert.deepEqual(hits, [[1, 'e']]);
  assert.equal(kit.visuals(origin).some(({ shape }) => shape === 'moutteTrail'), false);
  kit.update(3, origin, [target], hit);
  assert.equal(kit.shield, 0);
});

test('Moutte E moves twelve meters and the trail still hits after the blink finishes', (t) => {
  t.mock.method(sound, 'setBgmScene', () => {});
  const previousMute = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = previousMute; });
  const game = new StickmanGameEngine({}, () => {});
  game.characterId = 'moutte';
  game.mode = 'training';
  game.startGame();
  const caster = game.player;
  const dummy = game.enemies[0];
  caster.x = 1100;
  caster.facing = 1;
  dummy.x = caster.x + 500;
  const startX = caster.x;
  const hp = dummy.hp;
  game.trySkillE();
  game.activateMoutte(caster, 'moutteSkillE');
  assert.equal(caster.x - startX, 600);
  game.updateMoutte(caster, game.moutte, 1 / 60, false);
  assert.ok(dummy.hp < hp);
  const after = dummy.hp;
  game.updateMoutte(caster, game.moutte, 1 / 60, false);
  assert.equal(dummy.hp, after);
});

test('Moutte Q locks a real LAN opponent and both clients agree on the damage', (t) => {
  t.mock.method(sound, 'setBgmScene', () => {});
  const previousMute = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = previousMute; });
  const match = {
    matchId: 'moutte-test', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 3,
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'moutte', loadout: null },
  };
  const side = (mySlot) => {
    const game = new StickmanGameEngine({}, () => {});
    game.attachFighterLayers();
    game.startLocalPvpMatch({ ...match, mySlot });
    game.pvpSync.roundCountdownTimer = game.otherSide.pvpSync.roundCountdownTimer = 0;
    return game;
  };
  const host = side('p1');
  const guest = side('p2');
  t.mock.method(localPvpClient, 'sendCombatPacket', (packet) => {
    (packet.type === 'pvp_input' ? host : guest).handleLocalPvpPacket(JSON.parse(JSON.stringify(packet)));
  });
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) {
      host.duelSession.advance(1);
      guest.duelSession.advance(1);
    }
  };
  host.player.x = guest.otherSide.player.x = 2000;
  guest.player.x = host.otherSide.player.x = 2500;
  host.player.hp = host.player.maxHp = guest.otherSide.player.hp = guest.otherSide.player.maxHp = 1000;
  guest.energy = host.otherSide.energy = 100;
  guest.virtualSkillQ(-1, 0);
  advance(4);
  assert.equal(guest.moutte.aiming, true);
  assert.equal(host.otherSide.moutte.aiming, true);
  guest.captureDuel({ kind: 'pointer', op: 'press', button: 0, x: host.player.x, y: host.player.y - 57 });
  advance(6);
  assert.equal(guest.moutte.aiming, false);
  assert.equal(host.player.hp, 1000);
  advance(42);
  assert.ok(host.player.hp < 1000);
  assert.equal(guest.otherSide.player.hp, host.player.hp);
});
