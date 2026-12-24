import assert from 'node:assert/strict';
import test from 'node:test';
import { battleRandom, withDuelSeed } from '../src/game/features/duelRandom.ts';
import { CHARACTER_LIST } from '../src/game/classes.ts';
import { computeSkeleton, evaluateTargetPose } from '../src/game/rig.ts';
import { denraiMotion } from '../src/game/rig/denraiMotion.ts';
import { buildActiveHeroHud } from '../src/game/features/heroHudRegistry.ts';
import { getLocale, setLocale } from '../src/i18n/i18n.ts';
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
  assert.equal(game.denraiStealthTimer, 2.4);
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

test('Denrai stealth lets a PvE projectile pass and suppresses damage already ticking', (t) => {
  const game = training(t);
  const fighter = game.player;
  game.virtualSkillEDown(1, 0);
  const hp = fighter.hp;
  fighter.burnTimer = 2;
  fighter.burnDps = 100;
  fighter.burnTickAcc = 0.49;
  game.hazards.spawnRangerOrb(fighter.x - 20, fighter.y - 48, fighter.x + 100, fighter.y - 48, 100);
  game.step(1 / 60, false);
  assert.equal(fighter.hp, hp);
  assert.equal(game.hazards.projectiles.length, 1);
  assert.equal(game.hazards.projectiles[0].hitPlayer, false);
  game.denraiStealthTimer = 0;
  game.step(1 / 60, false);
  assert.ok(fighter.hp < hp);
});

test('Denrai’s sixth round has 20% more base damage than a standard round', (t) => {
  const game = training(t);
  game.stats.damageMult = 1;
  game.fireDenraiShot(game.player, false);
  game.denraiAmmo = 1;
  game.fireDenraiShot(game.player, false);
  assert.deepEqual(game.bullets.map((bullet) => bullet.damage),
    [DENRAI_REVOLVER.shotDamage, Math.round(DENRAI_REVOLVER.shotDamage * 1.2)]);
});

test('PvP Denrai avoids pins while hidden and the lethal hit interrupts a running attack', (t) => {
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

  const hp = guest.player.hp;
  const forcedHit = {
    dmg: 100, heavy: true, isPhysical: true, dir: 1, kbX: 100, kbY: -100, stunSec: 1,
    slowSec: 0, burnSec: 0, poisonSec: 0, atkDebuffSec: 0, physVulnSec: 0, combatWeakenSec: 0,
  };
  const rival = guest.enemies[0];
  const priorStance = rival.stance;
  rival.stance = 'moutte';
  guest.handleIncomingPvpHit({ ...forcedHit, moutteLockedHit: true });
  rival.stance = priorStance;
  guest.duelSide().receiveOceanorCarry({ x: guest.player.x + 50, y: guest.player.y });
  assert.equal(guest.player.hp, hp);
  assert.notEqual(guest.player.state, 'impaled');
  assert.equal(guest.player.stunTimer, 0);
  assert.equal(host.moutteTargets(host.player).length, 0);
  advance(112);
  assert.ok(guest.denraiStealthTimer > 0, 'Denrai is still hidden past the old duration');
  guest.virtualAttack(-1, 0);
  advance(12);
  assert.equal(guest.tossedCoins.length, 0, 'the normal shot fired at the coin');
  assert.ok(guest.denraiStealthTimer > 0);
  assert.equal(host.otherSide.player.renderer.container.visible, false);
  assert.equal(host.buildMinimap().enemies.length, 0);

  const hpBeforeQ = host.player.hp;
  host.otherSide.energy = guest.energy = 100;
  host.player.invincibleTimer = 0.55;
  guest.virtualSkillQ(-1, 0);
  advance(1);
  assert.equal(guest.denraiStealthTimer, 0);
  assert.equal(host.otherSide.denraiStealthTimer, 0);
  assert.equal(host.otherSide.player.renderer.container.visible, true);
  assert.equal(host.otherSide.pvpPlayerMarker.visible, true);
  assert.equal(host.buildMinimap().enemies.length, 1);
  assert.ok(guest.player.denraiHighNoonPoint.x - host.player.x > 100);
  advance(26);
  assert.ok(guest.player.denraiHighNoonShotsFired > 0);
  assert.equal(host.player.hp, hpBeforeQ);
  advance(24);
  assert.ok(host.player.hp < hpBeforeQ);
  assert.equal(guest.otherSide.player.hp, host.player.hp);
  assert.equal(host.player.stunTimer, 0);

  host.otherSide.player.invincibleTimer = guest.player.invincibleTimer = 0;
  const step = host.step.bind(host);
  let firing = true;
  t.mock.method(host, 'step', (dt, draw) => {
    step(dt, draw);
    if (firing) {
      firing = false;
      assert.equal(host.otherSide.player.state, 'denraiHighNoon');
      host.pvpSync.sendHit({ ...forcedHit, dmg: 500 });
      host.pvpSync.sendHit({ ...forcedHit, dmg: 500 });
    }
  });
  advance(1);
  assert.equal(host.otherSide.player.hp, 0);
  assert.equal(guest.player.hp, 0);
  assert.equal(guest.player.currentAttack, null);
  assert.equal(guest.player.state, 'death');
  // Round-end slow motion precedes the longer kneel-collapse animation (0.88s).
  advance(96);
  for (const fighter of [guest.player, host.otherSide.player]) {
    assert.equal(fighter.state, 'death');
    // Both defeat animations stay down: classic falls backward, kneel_collapse forward.
    const collapseDirection = fighter.deathStyle === 'kneel_collapse' ? 1 : -1;
    assert.ok(fighter.pose.torso * collapseDirection > 1.4, 'the defeated fighter stays down');
  }
});

test('High Noon traces use alternating authoritative paths even on catch-up and whiffs', (t) => {
  const game = training(t);
  const p = game.player;
  const aim = { x: p.x - 560, y: p.y - 390 };
  const target = game.enemies[0];
  target.invincibleTimer = 10;
  const hp = target.hp;
  const impact = t.mock.method(game.vfx, 'spawnImpact');
  game.startDenraiHighNoon(p, aim);
  const advance = norm => {
    p.stateTime = norm * p.stateDuration;
    game.updateAttackState(p, 1 / 60);
  };
  advance(0.159);
  assert.equal(game.vfx.blinkBeams.length, 0);
  advance(0.16);
  assert.equal(game.vfx.blinkBeams.length, 1);
  advance(0.71);
  assert.equal(game.vfx.blinkBeams.length, 12);
  for (const [i, b] of game.vfx.blinkBeams.entries()) {
    const path = game.getDenraiHighNoonPath(p, aim, i % 2 === 0);
    assert.equal(b.highNoon.index, i);
    assert.deepEqual([b.x1,b.y1,b.x2,b.y2], [path.from.x,path.from.y,path.to.x,path.to.y]);
  }
  assert.equal(target.hp, hp);
  assert.equal(impact.mock.calls.length, 0);
  game.vfx.update(0.2, false);
  assert.equal(game.vfx.blinkBeams.length, 0);
  game.vfx.spawnBlinkBeam(1,2,3,4);
  assert.equal(game.vfx.blinkBeams[0].highNoon, undefined);
  game.vfx.clear();
  assert.equal(game.vfx.blinkBeams.length, 0);
});

test('High Noon sight converges on the first shot and clears on interruption', (t) => {
  const game = training(t);
  const p = game.player, dummy = game.enemies[0];
  const sightings = [];
  t.mock.method(game.vfx, 'renderWorldEntities', (...args) => sightings.push(args[5]));
  game.startDenraiHighNoon(p, {x: dummy.x, y: dummy.y - 50});
  for (let i = 0; i < 26; i++) game.step(1/60, true);
  const visible = sightings.flat();
  assert.ok(visible.some(s => s.progress > 0 && s.progress < 1 && !s.shots));
  assert.equal(visible.find(s => s.shots === 1)?.progress, 1);
  p.state = 'idle';
  p.currentAttack = null;
  game.step(1/60, true);
  assert.deepEqual(sightings.at(-1), []);
});

test('Denrai draw variants preserve both simulation skeletons and the other palettes', () => {
  assert.deepEqual(
    CHARACTER_LIST.filter(c => c.palette.coreHighlight !== undefined).map(c => c.id),
    ['ruanguang', 'shurunji', 'onukatome', 'mogolle', 'denrai']
  );
  assert.equal(CHARACTER_LIST.length, 34);
  for (const facing of [1, -1]) {
    const pose = evaluateTargetPose('idle', 0, 1, 0, 0, 'denrai', false, false);
    const base = computeSkeleton(200,300,facing,pose,1);
    const before = structuredClone(base);
    const sample = (clock, options = {}) => denraiMotion(base, facing, 1,
      { fighterState: 'idle', gunSpinning: true, clock, ...options });
    assert.equal(sample(1).joints, base);
    assert.notEqual(sample(3).rightAngle, sample(1).rightAngle);
    assert.deepEqual(sample(3), sample(12));
    assert.ok(sample(6.9).tip > 0.99);
    assert.equal(sample(6.9, {fighterState:'death'}).joints, base);
    assert.equal(sample(6.9, {revolverWorldAimAngle:0}).tip, 0);
    const preview = {fighterState:'denraiShoot', attackProgress:0.7};
    assert.notEqual(sample(1, preview).rightAngle, sample(1, {...preview, previewVariant:1}).rightAngle);
    const q = {fighterState:'denraiHighNoon', highNoonAim:{x:200, y:10}};
    assert.ok(sample(1,{...q,attackProgress:0.17}).dual);
    assert.equal(sample(1,{...q,attackProgress:0.8}).dual,false);
    assert.deepEqual(base,before);
  }
});

test('HUD keeps the cylinder count and reload phase separate from Q readiness in both locales', (t) => {
  const original = getLocale();
  t.after(() => setLocale(original));
  for (const locale of ['vi','en']) {
    setLocale(locale);
    const hud = reloading => buildActiveHeroHud({ characterId:'denrai', ultReady:true }, {
      denrai: () => ({denraiAmmo:1,denraiMaxAmmo:6,denraiReloading:reloading,denraiReloadProgress:0.4}),
    }).skillHint;
    assert.equal(hud(false).ammoChamber.label, locale === 'vi' ? 'Ổ ĐẠN 1/6' : 'AMMO 1/6');
    assert.ok(hud(false).ammoChamber.highlightLastCrit);
    assert.equal(hud(true).ammoChamber.label, locale === 'vi' ? 'NẠP ĐẠN' : 'RELOADING');
    assert.equal(hud(true).ammoChamber.reloadProgress,0.4);
    assert.equal(hud(true).ultReady,true);
  }
});

test('Denrai reload progress follows the independent timer through locomotion and ends cleanly', t => {
  const game = training(t);
  game.denraiAmmo = 0;
  game.startDenraiReload();
  game.denraiReloadTimer *= 0.5;
  game.player.state = 'run';
  const readers = game.buildLazyHeroHudReaders();
  const reloadProgress = readers.denrai().denraiReloadProgress;
  assert.equal(reloadProgress, 0.5);
  const draw = denraiMotion(game.player.joints, 1, 1, { clock: 3, fighterState: 'run', reloadProgress });
  assert.equal(draw.reload, 1);
  assert.equal(draw.cylinderAngle, Math.PI);
  game.denraiReloadTimer = 0;
  assert.equal(readers.denrai().denraiReloadProgress, undefined);
});

test('High Noon bounds impact shards without advancing the duel stream differently', t => {
  const { vfx, player } = training(t);
  const impact = highNoon => withDuelSeed(42, () => {
    vfx.clear();
    vfx.spawnImpact(80,120,1,player.palette,true,1,highNoon);
    return battleRandom();
  });
  const regular = impact(false);
  assert.equal(vfx.particles.length, 28);
  assert.equal(impact(true), regular);
  assert.ok(vfx.particles.length > 0 && vfx.particles.length <= 12);
  vfx.update(0.5, false);
  assert.equal(vfx.particles.length, 0);
});
