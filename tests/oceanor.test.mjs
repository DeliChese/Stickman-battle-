import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { sound } from '../src/game/audio.ts';
import { OceanorController } from '../src/game/heroes/oceanor.ts';

const noop = () => {};

test('Oceanor Q pursues distant airborne targets in both directions and carries more than three', () => {
  const oceanor = new OceanorController();
  const enemies = [140, 180, 2500, 2570, 2730, 2810].map((x, id) => ({
    id, x, y: id > 1 ? 220 : 500, hp: 5000, state: 'idle',
  }));
  const hits = new Map();
  const carried = new Set();
  const ctx = {
    playerX: 1400, playerY: 500, playerFacing: 1, mouseWorld: { x: 2200, y: 500 },
    arenaLeft: 0, arenaRight: 3000, groundY: 500, enemies,
    damageMult: 1, critRate: 0, critDamage: 1, vfxScale: 1, clock: 0,
    dealOceanDamage(id) { hits.set(id, (hits.get(id) ?? 0) + 1); },
    moveEnemyTo(id, x, y) { carried.add(id); Object.assign(enemies[id], { x, y }); },
    addShake: noop, spawnAuraRing: noop, spawnFloatingText: noop, pushEvent: noop,
    playSharkRoar: noop, playSplash: noop, playLightning: noop,
  };
  oceanor.summonGreatWhiteSharkQ(ctx);
  for (let i = 0; i < 720 && oceanor.isSharkActive(); i++) {
    ctx.clock += 1 / 60;
    oceanor.update(1 / 60, ctx);
  }
  assert.equal(oceanor.isSharkActive(), false);
  assert.equal(hits.size, 6);
  assert.equal(carried.size, 6);
  assert.ok([...hits.values()].every((count) => count >= 3));
});

test('Oceanor E damages the real PvP opponent and Q carries them across the caster', (t) => {
  t.mock.method(sound, 'setBgmScene', noop);
  const muted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = muted; });
  const match = {
    matchId: 'oceanor-test', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 3,
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'oceanor', loadout: null },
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
  host.player.x = guest.otherSide.player.x = 2600;
  guest.player.x = host.otherSide.player.x = 2300;
  host.player.hp = host.player.maxHp = guest.otherSide.player.hp = guest.otherSide.player.maxHp = 5000;
  host.playerShield = guest.otherSide.playerShield = 0;
  t.mock.method(localPvpClient, 'sendCombatPacket', (packet) => {
    const recipient = packet.type === 'pvp_input' ? host : guest;
    recipient.handleLocalPvpPacket(JSON.parse(JSON.stringify(packet)));
  });
  const advance = () => {
    host.duelSession.advance(1);
    guest.duelSession.advance(1);
  };
  guest.virtualSkillEDown();
  advance();
  assert.ok(host.player.hp < 5000);
  assert.equal(guest.otherSide.player.hp, host.player.hp);
  for (let i = 0; i < 100; i++) advance();
  guest.energy = host.otherSide.energy = 100;
  guest.virtualSkillQ();
  let crossed = false;
  for (let i = 0; i < 420; i++) {
    advance();
    if (host.player.state === 'impaled' && host.player.x < guest.player.x - 25) crossed = true;
    assert.equal(guest.otherSide.player.x, host.player.x);
  }
  assert.ok(crossed);
  assert.equal(guest.oceanor.isSharkActive(), false);
  assert.ok(host.player.hp < 4800);
});
