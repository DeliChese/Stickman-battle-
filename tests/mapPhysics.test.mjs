import assert from 'node:assert/strict';
import test from 'node:test';
import { generateSeededTerrain } from '../src/game/features/terrainGenerator.ts';
import { NaturalHazardController } from '../src/game/features/naturalHazards.ts';
import {
  MAP_PHYSICS_CONFIG,
  MapPhysicsController,
  resolveDominoCollisions,
  resolveWallBounce,
} from '../src/game/features/mapPhysics.ts';

const basePlayer = {
  x: 2500,
  y: 560,
  vx: 0,
  vy: 0,
  maxHp: 300,
  grounded: true,
  invincible: false,
  blocking: false,
  blockTime: 0,
  facing: 1,
};

const noopCb = {
  onDamagePlayer: () => {},
  onDrainPlayerEnergy: () => {},
  onGainPlayerEnergy: () => {},
  onDamageEnemy: () => {},
  onFloatingText: () => {},
};

test('Reduced platform layouts match map identities (Map 5 untouched)', () => {
  assert.equal(generateSeededTerrain('crimson_moon', 12345).platforms.length, 0);
  const m2 = generateSeededTerrain('sakura_ruins', 12345);
  assert.equal(m2.platforms.length, 2);
  assert.ok(m2.platforms.every((p) => p.elasticBounce));
  assert.equal(generateSeededTerrain('thunder_citadel', 12345).platforms.length, 2);
  assert.equal(generateSeededTerrain('obsidian_foundry', 12345).platforms.length, 0);
});

test('Map 1 Blood Moon Frenzy buffs BOTH mobs & Boss, lantern suppresses normal mobs only', () => {
  const mp = new MapPhysicsController();
  mp.setup('crimson_moon', 560, 0, 5000, 2500);
  const mob = { id: 1, x: 2500, y: 560, vx: 0, vy: 0, hp: 200, maxHp: 200, isBoss: false, isDummy: false, killed: false, state: 'idle', guardHp: 100 };
  const boss = { id: 2, x: 2520, y: 560, vx: 0, vy: 0, hp: 1000, maxHp: 1000, isBoss: true, isDummy: false, killed: false, state: 'idle', guardHp: 100 };

  // Advance 10.5s to trigger first Blood Moon Frenzy
  mp.update(10.5, basePlayer, [mob, boss], noopCb, false);
  assert.equal(mp.isBloodMoonActive(), true);
  assert.equal(mp.getEnemyDamageMult(1, false), MAP_PHYSICS_CONFIG.bloodMoonEnemyDmgMult);
  assert.equal(mp.getEnemyDamageMult(2, true), MAP_PHYSICS_CONFIG.bloodMoonEnemyDmgMult);
  assert.equal(mp.getEnemyMoveMult(1, false), MAP_PHYSICS_CONFIG.bloodMoonEnemyMoveMult);
  assert.equal(mp.getEnemyAttackSpeedMult(2, true), MAP_PHYSICS_CONFIG.bloodMoonEnemyAtkSpdMult);
  assert.equal(mp.getPlayerHealMult(), MAP_PHYSICS_CONFIG.bloodMoonPlayerHealMult);

  // Drop center hanging oil lantern -> suppresses normal mob frenzy, NOT boss
  assert.equal(mp.tryHitHangingLantern(2500, 385, 60), true);
  mp.update(0.6, basePlayer, [mob, boss], noopCb, false);
  assert.equal(mp.getEnemyDamageMult(1, false), 1);
  assert.equal(mp.getEnemyDamageMult(2, true), MAP_PHYSICS_CONFIG.bloodMoonEnemyDmgMult);
});

test('Map 2 Monsoon Wind pushes horizontally and alternates direction', () => {
  const mp = new MapPhysicsController();
  mp.setup('sakura_ruins', 560, 0, 5000, 2500);
  mp.update(5, basePlayer, [], noopCb, false);
  const f1 = mp.getExternalHorizontalForce(2500, true);
  assert.equal(f1, MAP_PHYSICS_CONFIG.windGroundPushPx);
  assert.ok(mp.getExternalHorizontalForce(2500, false) > f1);
  mp.update(12, basePlayer, [], noopCb, false);
  assert.equal(mp.getExternalHorizontalForce(2500, true), -MAP_PHYSICS_CONFIG.windGroundPushPx);
});

test('Map 3 Rain Puddles apply Overload when hit wet, and Perfect Deflect parries lightning', () => {
  const mp = new MapPhysicsController();
  mp.setup('thunder_citadel', 560, 0, 5000, 2500);
  let drained = 0;
  let dmgTaken = 0;
  mp.update(4.2, basePlayer, [], {
    ...noopCb,
    onDamagePlayer: (d) => { dmgTaken += d; },
    onDrainPlayerEnergy: (e) => { drained += e; },
  }, false);
  assert.ok(dmgTaken > 0);
  assert.equal(drained, MAP_PHYSICS_CONFIG.overloadEnergyDrain);
  assert.equal(mp.getPlayerIncomingDamageMult(), MAP_PHYSICS_CONFIG.overloadIncomingDmgMult);

  // Reset and test lightning parry
  mp.setup('thunder_citadel', 560, 0, 5000, 2500);
  let gained = 0;
  let parriedEnemyDmg = 0;
  const enemy = { id: 10, x: 2560, y: 560, vx: 0, vy: 0, hp: 500, maxHp: 500, isBoss: false, isDummy: false, killed: false, state: 'idle', guardHp: 100 };
  mp.update(4.2, { ...basePlayer, blocking: true, blockTime: 0.1 }, [enemy], {
    ...noopCb,
    onGainPlayerEnergy: (e) => { gained += e; },
    onDamageEnemy: (_id, d) => { parriedEnemyDmg += d; },
  }, false);
  assert.equal(gained, MAP_PHYSICS_CONFIG.lightningParryEnergyGain);
  assert.ok(parriedEnemyDmg > 0);
});

test('Map 4 Collapsing Steel Bridge collapses after 1.8s and lava launches fighters', () => {
  const mp = new MapPhysicsController();
  mp.setup('obsidian_foundry', 560, 0, 5000, 2500);
  const bridgePlayer = { ...basePlayer, x: 2500 - 420 };
  let lavaDmg = 0;
  let lavaLaunch = null;
  mp.update(1.9, bridgePlayer, [], {
    ...noopCb,
    onDamagePlayer: (d, vy) => { lavaDmg += d; lavaLaunch = vy; },
  }, false);
  mp.update(0.1, bridgePlayer, [], {
    ...noopCb,
    onDamagePlayer: (d, vy) => { lavaDmg += d; lavaLaunch = vy; },
  }, false);
  assert.ok(lavaDmg > 0);
  assert.equal(lavaLaunch, MAP_PHYSICS_CONFIG.lavaLaunchVy);
});

test('Maps 6, 7, 8 implement real Ice Friction/Chill, Ash Geysers/Scorch, and Alternating Void Gravity', () => {
  // Map 6
  const m6 = new MapPhysicsController();
  m6.setup('map6', 560, 0, 5500, 2750);
  assert.ok(m6.getGroundFrictionDamping() > 0.92);
  m6.update(2.4, basePlayer, [], noopCb, false);
  assert.equal(m6.getPlayerMoveMult(), MAP_PHYSICS_CONFIG.frostbiteMoveMult);
  assert.equal(m6.getPlayerAttackSpeedMult(), MAP_PHYSICS_CONFIG.frostbiteAtkSpdMult);

  // Map 7
  const m7 = new MapPhysicsController();
  m7.setup('map7', 560, 0, 6000, 3000);
  let scorched = false;
  m7.update(3.6, basePlayer, [], noopCb, false); // spawn warning
  m7.update(1.6, basePlayer, [], noopCb, false); // erupt
  m7.update(0.1, basePlayer, [], { ...noopCb, onDamagePlayer: () => { scorched = true; } }, false);
  assert.equal(scorched, true);
  assert.equal(m7.getPlayerHealMult(), MAP_PHYSICS_CONFIG.scorchHealMult);

  // Map 8
  const m8 = new MapPhysicsController();
  m8.setup('map8', 560, 0, 6500, 3250);
  assert.equal(m8.getGravityMult(), MAP_PHYSICS_CONFIG.heavyGravityMult);
  m8.update(8.5, basePlayer, [], noopCb, false);
  assert.equal(m8.getGravityMult(), MAP_PHYSICS_CONFIG.lightGravityMult);
});

test('Universal Domino Knockback, Wall Bounce, and Two-Way Natural Hazards obey Boss CC rules', () => {
  const pairCd = new Map();
  const enemies = [
    { id: 1, x: 500, y: 560, vx: 380, vy: 0, hp: 200, maxHp: 200, isBoss: false, isDummy: false, killed: false, state: 'knockback', guardHp: 100 },
    { id: 2, x: 530, y: 560, vx: 0, vy: 0, hp: 200, maxHp: 200, isBoss: false, isDummy: false, killed: false, state: 'idle', guardHp: 100 },
    { id: 3, x: 525, y: 560, vx: 0, vy: 0, hp: 1000, maxHp: 1000, isBoss: true, isDummy: false, killed: false, state: 'idle', guardHp: 100 },
  ];
  const hits = resolveDominoCollisions(enemies, 1.0, pairCd, 30);
  assert.equal(hits.length, 2);
  const bossHit = hits.find((h) => h.victimId === 3);
  assert.equal(bossHit.vy, 0); // Boss never launched!

  assert.ok(resolveWallBounce({ ...enemies[0], x: 40, vx: -300 }, 0, 5000));
  assert.equal(resolveWallBounce({ ...enemies[2], x: 40, vx: -300, state: 'knockback' }, 0, 5000), null);

  const nat = new NaturalHazardController();
  nat.setup('sakura_ruins', true);
  nat.update(14.5, { x: 2500, y: 560 }, () => 0);
  const caught = nat.collectEnemyZoneHits([{ id: 7, x: 2500, y: 560, killed: false, state: 'idle' }]);
  assert.deepEqual(caught, { kind: 'blight', enemyIds: [7] });
  assert.equal(nat.collectEnemyZoneHits([{ id: 7, x: 2500, y: 560, killed: false, state: 'idle' }]), null);
});
