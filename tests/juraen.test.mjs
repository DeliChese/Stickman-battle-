import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
import { JuraenController } from '../src/game/heroes/juraen.ts';

const noop = () => {};

function context(overrides = {}) {
  return {
    playerX: 1000, playerY: 500, playerFacing: 1,
    muzzlePos: { x: 1024, y: 450 }, mouseWorld: { x: 1650, y: 500 },
    enemies: [], groundY: 500, arenaLeft: 0, arenaRight: 5000,
    damageMult: 1, vfxScale: 1, skillEMaxCd: 6.6, clock: 0, rawDt: 0,
    dealDirectDamage: noop, stunEnemy: noop, executeHeadshot: noop, movePlayerTo: noop,
    finishLeapLanding: noop, finishAimQFire: noop, setSkillECooldown: noop,
    addEnergy: noop, addShake: noop, spawnAuraRing: noop, spawnFloatingText: noop,
    pushEvent: noop, playShoot: noop, playSlash: noop, playDash: noop, playBurst: noop,
    ...overrides,
  };
}

function engineFixture() {
  return Object.assign(Object.create(StickmanGameEngine.prototype), {
    characterId: 'juraen', juraen: new JuraenController(), mode: 'campaign',
    phase: 'playing', energy: 100, maxEnergy: 100, skillECooldown: 0, skillQCooldown: 0,
    player: { x: 1000, y: 500, facing: 1, state: 'idle', currentAttack: null },
    arena: { arenaLeft: 0, arenaRight: 5000 }, vfx: { spawnAuraRing: noop, spawnFloatingText: noop },
    getRadarAimFacing: () => 1, isFighterGrounded: () => true, getEffectiveCooldownMult: () => 1,
    applySkillHpCost: noop, pushEvent: noop,
    enemyTraits: { isSkillLocked: () => false },
    beginAttack(player, spec) { player.state = spec.state; player.currentAttack = spec; },
  });
}

test('Juraen can move during E targeting and can cancel without starting cooldown', (t) => {
  t.mock.method(sound, 'playJuraenHookBlast', noop);
  const game = engineFixture();
  game.trySkillE();
  assert.equal(game.juraen.aimingE, true);
  assert.equal(game.player.currentAttack, null);
  game.player.x += 100;
  game.player.state = 'run';
  game.tryDeflect();
  assert.equal(game.juraen.aimingE, false);
  assert.equal(game.skillECooldown, 0);
  assert.equal(game.player.state, 'run');
  game.trySkillE();
  game.trySkillE();
  assert.equal(game.player.state, 'juraenLeapDive');
  assert.equal(game.skillECooldown, 6.6);
});

test('Juraen moves while aiming E in PvP and the rival sees no reticle', (t) => {
  t.mock.method(sound, 'setBgmScene', noop);
  const wasMuted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = wasMuted; });
  const match = {
    matchId: 'juraen-test', roomId: 'TEST', arenaTheme: 'sakura_ruins', bestOf: 3,
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'juraen', loadout: null },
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
  const x = guest.player.x;
  guest.virtualSkillEDown(-1, 0);
  guest.setVirtualMove(-1, 0);
  advance(10);
  assert.ok(guest.player.x < x);
  assert.equal(guest.player.x, host.otherSide.player.x);
  assert.equal(host.otherSide.juraen.aimingE, true);
  assert.ok(guest.juraen.gfx.context.instructions.length > 0);
  assert.equal(host.otherSide.juraen.gfx.context.instructions.length, 0);
  guest.virtualDeflect();
  advance(1);
  assert.equal(guest.juraen.aimingE, false);
  assert.equal(host.otherSide.juraen.aimingE, false);
  assert.equal(guest.skillECooldown, 0);
});

test('Juraen Q cancels with Q and spends resources only when attacking to throw', (t) => {
  t.mock.method(sound, 'playJuraenTransform', noop);
  t.mock.method(sound, 'playGunshot', noop);
  const game = engineFixture();
  game.trySkillQ();
  assert.equal(game.juraen.aimingQ, true);
  game.trySkillQ();
  assert.equal(game.juraen.aimingQ, false);
  assert.equal(game.juraen.hasLance, true);
  assert.equal(game.energy, 100);
  assert.equal(game.skillQCooldown, 0);
  game.trySkillQ();
  game.tryPlayerAttack();
  assert.equal(game.player.state, 'juraenThrowQ');
  assert.equal(game.juraen.hasLance, false);
  assert.equal(game.energy, 0);
  assert.equal(game.skillQCooldown, 12);
});

test('Juraen spear can be picked up or falls back after two seconds on the ground', () => {
  const juraen = new JuraenController();
  juraen.ammo = 2;
  juraen.startQAim(1);
  juraen.fireQSpear(1000, 500, noop, noop, noop);
  juraen.update(0.6, context());
  const planted = juraen.getStuckSpearPos();
  assert.ok(planted);
  juraen.update(0, context({ playerX: planted.x, playerY: planted.y }));
  assert.equal(juraen.hasLance, true);
  assert.equal(juraen.ammo, 3);

  juraen.startQAim(1);
  juraen.fireQSpear(1000, 500, noop, noop, noop);
  juraen.update(0.6, context());
  juraen.update(0, context({ rawDt: 1.99 }));
  assert.ok(juraen.getStuckSpearPos());
  juraen.update(0, context({ rawDt: 0.02 }));
  assert.equal(juraen.getStuckSpearPos(), null);
  assert.equal(juraen.hasLance, false);
  juraen.update(0, context({ rawDt: 0.32, playerX: 1250 }));
  assert.equal(juraen.hasLance, true);
  assert.equal(juraen.ammo, 3);
});

test('Juraen F lasts three seconds and cannot restart before nine seconds', (t) => {
  t.mock.method(sound, 'playDash', noop);
  const game = engineFixture();
  game.virtualSkillF();
  assert.equal(game.juraen.getMoveSpeedMult(), 1.3);
  game.juraen.update(0, context({ rawDt: 3 }));
  assert.equal(game.juraen.getMoveSpeedMult(), 1);
  game.virtualSkillF();
  assert.equal(game.juraen.sprintCooldown, 6);
  game.juraen.update(0, context({ rawDt: 6 }));
  game.virtualSkillF();
  assert.equal(game.juraen.getMoveSpeedMult(), 1.3);
});

test('Juraen resists only follow-up hit reactions and only on a roll below 25%', () => {
  const juraen = new JuraenController();
  assert.equal(juraen.resistsChainHit(() => 0), false);
  assert.equal(juraen.resistsChainHit(() => 0.25), false);
  assert.equal(juraen.resistsChainHit(() => 0.24), true);
  juraen.update(0, context({ rawDt: 0.75 }));
  assert.equal(juraen.resistsChainHit(() => 0), false);
});

test('Juraen cannon crosses its old maximum range and applies the new armor penetration', () => {
  const juraen = new JuraenController();
  const penetrations = [];
  const frame = context({
    enemies: [{ id: 1, x: 1830, y: 500, state: 'idle' }],
    dealDirectDamage: (_id, _damage, penetration) => penetrations.push(penetration),
  });
  juraen.fireCannonShot(frame.muzzlePos, 1, false, null, noop, noop);
  for (let i = 0; i < 65; i++) juraen.update(0.01, frame);
  assert.deepEqual(penetrations, [0.3]);
});
