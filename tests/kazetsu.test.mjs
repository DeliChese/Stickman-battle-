import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { KazetsuController, KAZETSU_Q_HIT_COOLDOWN, KAZETSU_Q_PULL_INTERVAL } from '../src/game/heroes/kazetsu.ts';

const noop = () => {};
const expectedDamage = [6, 6, 6, 6, ...Array(8).fill(22)];

function checkHitSpacing(times) {
  for (let i = 1; i < times.length; i++) {
    const interval = i < 4 ? KAZETSU_Q_PULL_INTERVAL : KAZETSU_Q_HIT_COOLDOWN;
    assert.ok(times[i] - times[i - 1] >= interval - 1e-6, `Hit ${i + 1} fired too soon`);
  }
}

test('Kazetsu PvE storm preserves the four pulses and eight slashes for each captured target', () => {
  for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
    const controller = new KazetsuController();
    controller.startStormQ(1000, 500, 0, 5000, 1);
    const target = { id: 1, x: 1000, y: 500, hp: 1000, state: 'idle' };
    const hits = new Map([[1, []], [2, []], [3, []]]);
    const knockbacks = [];
    let elapsed = 0;
    const context = {
      player: { state: 'idle', isAirborne: false, isMovingHorizontally: false },
      enemies: [target, { ...target }, { ...target, id: 2, x: 1100 }, { ...target, id: 3, x: 1600 }],
      groundY: 500, arenaLeft: 0, arenaRight: 5000, damageMult: 1, clock: 0,
      dealDirectDamage(id, damage, kbX, kbY) {
        hits.get(id).push({ elapsed, damage });
        if (kbX !== 0) knockbacks.push({ id, kbY });
      },
      trapEnemyInVortex: noop, moveStormSpinner: noop, spawnStormSlash: noop, endStormSlashPose: noop,
      addShake: noop, spawnAuraRing: noop, spawnFloatingText: noop, pushEvent: noop,
      playSlash: noop, playDash: noop, playBurst: noop,
    };
    while (controller.isStormActive() && elapsed < 5) {
      elapsed += dt;
      controller.update(dt, context);
    }
    for (const id of [1, 2]) {
      assert.deepEqual(hits.get(id).map((hit) => hit.damage), expectedDamage);
      checkHitSpacing(hits.get(id).map((hit) => hit.elapsed));
    }
    assert.deepEqual(hits.get(3), []);
    assert.deepEqual(knockbacks, [{ id: 1, kbY: -280 }, { id: 2, kbY: -280 }]);
    assert.equal(controller.isStormActive(), false);
    assert.equal(controller.postQSpeedTimer, 5);
  }
});

test('Kazetsu PvP Q sends only paced damaging hits and both sides see the continuous spin', (t) => {
  t.mock.method(sound, 'setBgmScene', noop);
  const wasMuted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = wasMuted; });
  const match = {
    matchId: 'kazetsu-storm-test', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 3,
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'kazetsu', loadout: null },
  };
  const createSide = (mySlot) => {
    const game = new StickmanGameEngine({}, noop);
    game.attachFighterLayers();
    game.startLocalPvpMatch({ ...match, mySlot });
    game.pvpSync.roundCountdownTimer = game.otherSide.pvpSync.roundCountdownTimer = 0;
    return game;
  };
  const host = createSide('p1');
  const guest = createSide('p2');
  host.player.x = guest.otherSide.player.x = 2200;
  guest.player.x = host.otherSide.player.x = 2300;
  host.player.hp = host.player.maxHp = guest.otherSide.player.hp = guest.otherSide.player.maxHp = 5000;
  host.playerShield = guest.otherSide.playerShield = 0;
  guest.energy = host.otherSide.energy = 100;

  const hits = [];
  t.mock.method(localPvpClient, 'sendCombatPacket', (packet) => {
    if (packet.type === 'pvp_frame') {
      for (const tick of packet.ticks) {
        for (const [slot, hit] of tick.hits) {
          if (slot === 'p2') hits.push({ elapsed: tick.id / 60, ...hit });
        }
      }
    }
    const recipient = packet.type === 'pvp_input' ? host : guest;
    recipient.handleLocalPvpPacket(JSON.parse(JSON.stringify(packet)));
  });
  const positions = new Set();
  let sawInvertedPose = false;
  guest.virtualSkillQ();
  for (let i = 0; i < 240; i++) {
    host.duelSession.advance(1);
    guest.duelSession.advance(1);
    if (guest.player.state === 'kazetsuStormSlash') {
      assert.equal(host.otherSide.player.state, guest.player.state);
      assert.equal(host.otherSide.player.x, guest.player.x);
      positions.add(`${Math.round(guest.player.x)},${Math.round(guest.player.y)}`);
      if (guest.player.joints.head.y > guest.player.joints.hip.y) sawInvertedPose = true;
    }
  }

  assert.equal(hits.length, 12);
  assert.ok(hits.every((hit) => hit.dmg > 0));
  checkHitSpacing(hits.map((hit) => hit.elapsed));
  assert.ok(positions.size > 10);
  assert.ok(sawInvertedPose);
  assert.equal(hits.at(-1).kbY, -280);
  assert.equal(5000 - host.player.hp, hits.reduce((total, hit) => total + hit.dmg, 0));
  assert.equal(guest.otherSide.player.hp, host.player.hp);
});
