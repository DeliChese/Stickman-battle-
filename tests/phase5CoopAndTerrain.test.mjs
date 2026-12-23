import assert from 'node:assert/strict';
import test from 'node:test';
import { EXPANSION_MAP_CONFIGS } from '../src/config/balanceRules.ts';
import {
  ARENA_ENV_CONFIG,
  ArenaEnvironmentController,
  DEFAULT_CLASSIC_WIDTH,
  PVE_WIDENED_CLASSIC_WIDTH,
  getBattleWidthForMap,
  sampleMapTerrainElevation,
} from '../src/game/features/arenaEnvironment.ts';
import {
  COOP_COMBAT_CONFIG,
  CoopCombatController,
  pickCoopAggroTarget,
  rollCoopEmeraldDrop,
  scaleCoopEnemyDamage,
  scaleCoopEnemyStats,
} from '../src/game/features/coopCombatSync.ts';
import { PVE_BALANCE, getMapEnemyPowerMult } from '../src/game/features/pveBalance.ts';
import { VoidFloatingRockField } from '../src/game/features/voidFloatingRocks.ts';
import { eaiRt_updateEnemyAI } from '../src/game/features/enemyAiRuntime.ts';
import { CoopPartyHub } from '../server/pvpRelayPlugin.mjs';

function makeMockClient(id) {
  const sent = [];
  return {
    id,
    open: true,
    onMessage: null,
    onClose: null,
    sent,
    send(msg) {
      sent.push(msg);
    },
  };
}

const basePlayer = {
  x: 1500,
  y: 560,
  vx: 0,
  vy: 0,
  maxHp: 300,
  grounded: true,
  invincible: false,
};

const noopCb = {
  onDamagePlayer: () => {},
  onDamageEnemy: () => {},
};

test('Phase 5: Widened battleground widths & EXPANSION_MAP_CONFIGS match', () => {
  assert.equal(getBattleWidthForMap('crimson_moon', true), PVE_WIDENED_CLASSIC_WIDTH);
  assert.equal(getBattleWidthForMap('sakura_ruins', true), PVE_WIDENED_CLASSIC_WIDTH);
  assert.equal(getBattleWidthForMap('thunder_citadel', true), PVE_WIDENED_CLASSIC_WIDTH);
  assert.equal(getBattleWidthForMap('obsidian_foundry', true), PVE_WIDENED_CLASSIC_WIDTH);
  assert.equal(getBattleWidthForMap('astral_void_spire', true), DEFAULT_CLASSIC_WIDTH);
  assert.equal(getBattleWidthForMap('crimson_moon', false), DEFAULT_CLASSIC_WIDTH);
  assert.equal(getBattleWidthForMap('map6', true), 6600);
  assert.equal(getBattleWidthForMap('map7', true), 7200);
  assert.equal(getBattleWidthForMap('map8', true), 7800);

  assert.equal(EXPANSION_MAP_CONFIGS[0].worldWidth, 6600);
  assert.equal(EXPANSION_MAP_CONFIGS[1].worldWidth, 7200);
  assert.equal(EXPANSION_MAP_CONFIGS[2].worldWidth, 7800);
});

test('Phase 5: Uneven terrain elevation is non-flat on Maps 1–4 & 6–8, flat on Map 5 & edges', () => {
  for (const mapKey of ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'map6', 'map7', 'map8']) {
    let min = Infinity;
    let max = -Infinity;
    for (let x = 300; x <= 5900; x += 120) {
      const y = sampleMapTerrainElevation(mapKey, x, 0, 6200);
      if (y < min) min = y;
      if (y > max) max = y;
    }
    assert.ok(min < -5, `${mapKey} should have elevated hills (< -5), got ${min}`);
    assert.ok(max > 5, `${mapKey} should have sunken basins (> 5), got ${max}`);
    assert.equal(sampleMapTerrainElevation(mapKey, 0, 0, 6200), 0);
    assert.equal(sampleMapTerrainElevation(mapKey, 6200, 0, 6200), 0);
  }
  assert.equal(sampleMapTerrainElevation('astral_void_spire', 2500, 0, 5000), 0);
});

test('Phase 5: Mud/Bog slows grounded fighters, Tornado & Earthquake obey Boss CC immunity', () => {
  // Map 1: Mud + blood_smoke
  const m1 = new ArenaEnvironmentController();
  m1.setup('crimson_moon', 560, 0, 6200, true);
  assert.equal(m1.getWeatherMode(), 'blood_smoke');
  const firstMud = m1.getMudPatches()[0];
  assert.equal(m1.getPlayerMoveSpeedMult(firstMud.x, true), ARENA_ENV_CONFIG.mudPlayerMoveMult);
  assert.equal(m1.getPlayerMoveSpeedMult(firstMud.x, false), 1);
  assert.equal(m1.getPlayerMoveSpeedMult(100, true), 1);

  // Map 2: Roaming Tornado lifts non-boss, NEVER lifts or pulls Boss
  const m2 = new ArenaEnvironmentController();
  m2.setup('sakura_ruins', 560, 0, 6200, true);
  const tStart = m2.getTornadoes()[0].x;
  let playerLaunch = null;
  const enemyHits = [];
  const mob = { id: 1, x: tStart + 10, y: 560, hp: 200, maxHp: 200, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const boss = { id: 2, x: tStart + 10, y: 560, hp: 1000, maxHp: 1000, isBoss: true, isDummy: false, killed: false, state: 'idle' };
  assert.equal(m2.getTornadoPullForce(boss.x + 80, 560, true), 0);
  assert.notEqual(m2.getTornadoPullForce(mob.x + 80, 560, false), 0);
  m2.update(0.05, { ...basePlayer, x: tStart + 5 }, [mob, boss], {
    onDamagePlayer: (_d, vy) => { playerLaunch = vy; },
    onDamageEnemy: (id, dmg, vy, _g, slow) => { enemyHits.push({ id, dmg, vy, slow }); },
  }, 1280, 720, false);
  assert.equal(playerLaunch, ARENA_ENV_CONFIG.tornadoLiftVy);
  assert.equal(enemyHits.find((h) => h.id === 1)?.vy, ARENA_ENV_CONFIG.tornadoLiftVy);
  assert.equal(enemyHits.find((h) => h.id === 2)?.vy, null);
  assert.ok((enemyHits.find((h) => h.id === 2)?.slow ?? 0) > 1);

  // Map 4: Earthquake warns, hurts grounded player, dodged by jumping, Boss exempt from launch
  const m4 = new ArenaEnvironmentController();
  m4.setup('obsidian_foundry', 560, 0, 6200, true);
  assert.equal(m4.getWeatherMode(), 'foundry_smoke');
  m4.update(13.0, basePlayer, [], noopCb, 1280, 720, false);
  assert.equal(m4.isQuakeWarning(), true);
  let groundedDmg = 0;
  const gMob = { id: 3, x: 1500, y: m4.getGroundYAt(1500), hp: 200, maxHp: 200, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const gBoss = { id: 4, x: 1600, y: m4.getGroundYAt(1600), hp: 1000, maxHp: 1000, isBoss: true, isDummy: false, killed: false, state: 'idle' };
  const qHits = [];
  m4.update(1.1, basePlayer, [gMob, gBoss], {
    onDamagePlayer: (d) => { groundedDmg += d; },
    onDamageEnemy: (id, _d, vy, _g, slow) => { qHits.push({ id, vy, slow }); },
  }, 1280, 720, false);
  assert.ok(groundedDmg > 0);
  assert.equal(qHits.find((h) => h.id === 3)?.vy, ARENA_ENV_CONFIG.quakeEnemyLaunchVy);
  assert.equal(qHits.find((h) => h.id === 4)?.vy, null);

  // Airborne player dodges Earthquake completely
  m4.update(13.5, { ...basePlayer, grounded: false }, [], noopCb, 1280, 720, false);
  let airDmg = 0;
  m4.update(0.6, { ...basePlayer, grounded: false }, [], {
    onDamagePlayer: (d) => { airDmg += d; },
    onDamageEnemy: () => {},
  }, 1280, 720, false);
  assert.equal(airDmg, 0);

  // Weather modes on Maps 3, 6, 7
  const m3 = new ArenaEnvironmentController();
  m3.setup('thunder_citadel', 560, 0, 6200, true);
  assert.equal(m3.getWeatherMode(), 'storm_rain');

  const m6 = new ArenaEnvironmentController();
  m6.setup('map6', 560, 0, 6600, true);
  assert.equal(m6.getWeatherMode(), 'blizzard_fog');
  assert.equal(m6.getMudPatches().length, 3);

  const m7 = new ArenaEnvironmentController();
  m7.setup('map7', 560, 0, 7200, true);
  assert.equal(m7.getWeatherMode(), 'ash_smoke');

  // Map 5: NO roaming tornadoes; only Map 2 & Map 8 have tornadoes
  const m5 = new ArenaEnvironmentController();
  m5.setup('astral_void_spire', 560, 0, 5000, true);
  assert.equal(m5.getTornadoes().length, 0);
  const m8 = new ArenaEnvironmentController();
  m8.setup('map8', 560, 0, 7800, true);
  assert.equal(m8.getTornadoes().length, 2);
  assert.equal(m1.getTornadoes().length, 0);
  assert.equal(m3.getTornadoes().length, 0);
  assert.equal(m4.getTornadoes().length, 0);
  assert.equal(m6.getTornadoes().length, 0);
  assert.equal(m7.getTornadoes().length, 0);

  // Map 5 floating rock archipelago density & Tier 3 + decorative shard increase
  const field = new VoidFloatingRockField();
  field.setup(12345, 560, 2500);
  assert.ok(field.rocks.length >= 24, `expected >= 24 void rocks, got ${field.rocks.length}`);
  assert.ok(field.shards.length >= 50, `expected >= 50 void shards, got ${field.shards.length}`);
  assert.ok(field.rocks.some((r) => r.tier === 3), 'expected at least 1 Tier 3 spire rock');

  // Map 5 enemy strength -10%
  assert.equal(PVE_BALANCE.map5PowerMult, 0.9);
  assert.equal(getMapEnemyPowerMult('astral_void_spire'), 0.9);
  assert.equal(getMapEnemyPowerMult('crimson_moon'), 1);

  // Enemies do NOT flee roaming tornadoes
  const tornadoEnv = new ArenaEnvironmentController();
  tornadoEnv.setup('sakura_ruins', 560, 0, 6200, true);
  const tx = tornadoEnv.getTornadoes()[0].x;
  const enemy = {
    id: 99,
    isPlayer: false,
    isBoss: false,
    isDummy: false,
    archetype: 'striker',
    x: tx + 30,
    y: 560,
    vx: 0,
    vy: 0,
    hp: 200,
    maxHp: 200,
    guardHp: 100,
    scale: 1,
    facing: 1,
    state: 'idle',
    stateTime: 0,
    stateDuration: 0,
    staggerTimer: 0,
    stunTimer: 0,
    blockCooldown: 1,
    enemyDodgeCooldown: 1,
    enemyBlockChance: 0,
    enemyDodgeChance: 0,
    aiCooldown: 1,
    aiStrafeTimer: 1,
    aiStrafeDir: 1,
    aiJumpCooldown: 1,
    specialCooldown: 5,
    combatWeakenTimer: 0,
    currentAttack: null,
    pendingEnemyAttack: null,
    telegraphTimer: 0,
    dropThroughTimer: 0,
  };
  const fakePlayer = { x: tx - 200, y: 560, vx: 0, vy: 0, staggerTimer: 0, state: 'idle' };
  const fakeEng = {
    mode: 'campaign',
    wave: 1,
    denraiStealthTimer: 0,
    aetherStormTimer: 0,
    characterId: 'ronin',
    player: fakePlayer,
    enemies: [enemy],
    stormStrikes: [],
    arena: { arenaLeft: 0, arenaRight: 6200, groundY: 560 },
    arenaEnv: tornadoEnv,
    enemyTraits: {
      isEnemyInvulnerable: () => false,
      isEnemySelfHealing: () => false,
      isEnemyInRecovery: () => false,
    },
    entryPortal: { isEnemyAwarenessHeld: () => false },
    mapPhysics: { getHudAlert: () => null, getEnemyMoveMult: () => 1 },
    squadAi: null,
    tacticalAi: { isActive: () => false },
    terrain: { enabled: false, isVoidFloatingMode: () => false, isStandingOnPlatform: () => false, hazards: [] },
    getEnemyAiTarget: () => fakePlayer,
    controlMoveMultiplier: () => 1,
    isFighterGrounded: () => true,
    isStageEnemy: () => true,
  };
  eaiRt_updateEnemyAI(fakeEng, enemy, 0.016);
  // Facing toward player on the LEFT (tx - 200), NOT fleeing right away from tornado at tx!
  assert.equal(enemy.facing, -1);
});

test('Phase 5: CoopPartyHub relays combat packets strictly between Host & Guest and resets on end', () => {
  const hub = new CoopPartyHub();
  const host = makeMockClient('host_1');
  const guest = makeMockClient('guest_1');
  hub.attachClient(host);
  hub.attachClient(guest);
  host.onMessage({ type: 'coop_register', profile: { name: 'HostHero', heroId: 'ronin', heroLevel: 2, circuitPoints: 3 } });
  guest.onMessage({ type: 'coop_register', profile: { name: 'GuestHero', heroId: 'denrai', heroLevel: 2, circuitPoints: 4 } });
  host.onMessage({ type: 'coop_invite', targetClientId: 'guest_1' });
  const inv = guest.sent.find((m) => m.type === 'coop_invite_received').invite;
  guest.onMessage({ type: 'coop_invite_response', inviteId: inv.inviteId, accept: true });
  host.onMessage({ type: 'coop_toggle_ready', ready: true });
  guest.onMessage({ type: 'coop_toggle_ready', ready: true });
  host.onMessage({ type: 'coop_launch_request' });

  const launch = host.sent.find((m) => m.type === 'coop_launch').payload;
  assert.ok(launch.sessionId);

  // Guest state -> Host ONLY
  guest.onMessage({ type: 'coop_guest_state', sessionId: launch.sessionId, seq: 1, actor: { x: 400 }, hits: [] });
  assert.ok(host.sent.some((m) => m.type === 'coop_guest_state' && m.seq === 1));
  assert.equal(guest.sent.some((m) => m.type === 'coop_guest_state'), false);

  // Host snapshot -> Guest ONLY
  host.onMessage({ type: 'coop_host_snapshot', sessionId: launch.sessionId, seq: 2, enemies: [] });
  assert.ok(guest.sent.some((m) => m.type === 'coop_host_snapshot' && m.seq === 2));
  assert.equal(host.sent.some((m) => m.type === 'coop_host_snapshot'), false);

  // Combat end resets party to forming / not ready
  host.onMessage({ type: 'coop_combat_end', sessionId: launch.sessionId, outcome: 'victory', soulsEarned: 150, bonusText: 'Clear!' });
  assert.ok(guest.sent.some((m) => m.type === 'coop_combat_end' && m.outcome === 'victory'));
  const lastPartyUpdate = host.sent.filter((m) => m.type === 'coop_party_update').at(-1).party;
  assert.equal(lastPartyUpdate.phase, 'forming');
  assert.equal(lastPartyUpdate.host.ready, false);
  assert.equal(lastPartyUpdate.guest.ready, false);
});

test('Phase 5: CoopCombatController scales HP/DMG, picks nearest living aggro, handles Downed & Revive', () => {
  assert.equal(scaleCoopEnemyStats(100, false), Math.round(100 * COOP_COMBAT_CONFIG.enemyHpMult));
  assert.equal(scaleCoopEnemyStats(1000, true), Math.round(1000 * COOP_COMBAT_CONFIG.bossHpMult));
  assert.equal(scaleCoopEnemyDamage(100), Math.round(100 * COOP_COMBAT_CONFIG.enemyDmgMult));

  const h = { name: 'H', x: 1000, y: 560, hp: 200, downed: false };
  const g = { name: 'G', x: 1200, y: 560, hp: 200, downed: false };
  assert.equal(pickCoopAggroTarget(1180, h, g).name, 'G');
  assert.equal(pickCoopAggroTarget(1180, h, { ...g, downed: true }).name, 'H');

  const ctrl = new CoopCombatController();
  ctrl.startSession(
    {
      partyId: 'P1',
      sessionId: 'S1',
      seed: 123,
      config: { mode: 'campaign', mapId: 'crimson_moon', stage: 1, difficulty: 'NORMAL' },
      host: { clientId: 'h1', role: 'host', name: 'H', heroId: 'ronin', heroLevel: 1, circuitPoints: 0, ready: true },
      guest: { clientId: 'g1', role: 'guest', name: 'G', heroId: 'denrai', heroLevel: 1, circuitPoints: 0, ready: true },
    },
    'h1'
  );

  // First down enters rescue state (NOT both_dead)
  assert.equal(ctrl.tryEnterDownedState('partner'), 'downed');
  assert.equal(ctrl.partnerDowned, true);
  assert.equal(ctrl.partnerBleedoutLeft, COOP_COMBAT_CONFIG.bleedoutSec);

  // Second down while partner is downed -> both_dead
  const ctrl2 = new CoopCombatController();
  ctrl2.startSession(ctrl.payload, 'h1');
  assert.equal(ctrl2.tryEnterDownedState('partner'), 'downed');
  assert.equal(ctrl2.tryEnterDownedState('self'), 'both_dead');

  // Standing in revive ring with [F] held completes rescue faster
  let revived = false;
  for (let i = 0; i < 20; i++) {
    const r = ctrl.stepReviveAndBleedout(0.12, { x: 500, y: 560 }, { x: 530, y: 560 }, true);
    if (r.partnerRevived) {
      revived = true;
      break;
    }
  }
  assert.equal(revived, true);
  assert.equal(ctrl.partnerDowned, false);

  // Host interpolating Guest with syncHp = false preserves authoritative HP
  const allyActor = { x: 100, y: 560, vx: 0, vy: 0, facing: 1, state: 'idle', stateTime: 0, hp: 120, maxHp: 300, flashTimer: 0 };
  ctrl.interpolateActor(allyActor, {
    x: 200, y: 560, vx: 0, vy: 0, facing: -1, state: 'run', stateTime: 0.2,
    hp: 300, maxHp: 300, shield: 0, downed: false, bleedoutLeft: 0, revivingPartner: false, reviveProgress: 0, flash: false,
  }, 0.05, false);
  assert.equal(allyActor.hp, 120);

  // Phase 5.1: Souls +30% non-PvP, Co-op +20%, Boss -5%, Flinch -10%, Emerald drop notice
  assert.equal(PVE_BALANCE.nonPvpSoulsMult, 1.3);
  assert.equal(PVE_BALANCE.bossOverallPowerMult, 0.95);
  assert.equal(PVE_BALANCE.stageFlinchScale, 0.3);
  assert.equal(COOP_COMBAT_CONFIG.soulsBonusMult, 1.2);
  const mobDrop = rollCoopEmeraldDrop({ isBoss: false, rng: () => 0.01 });
  assert.equal(mobDrop.emeralds, 1);
  assert.ok(mobDrop.notice?.includes('NGỌC LỤC BẢO'));
  assert.equal(rollCoopEmeraldDrop({ isBoss: false, rng: () => 0.95 }).emeralds, 0);
  const bossDrop = rollCoopEmeraldDrop({ isBoss: true, rng: () => 0.1 });
  assert.ok(bossDrop.emeralds >= 2 && bossDrop.emeralds <= 3);
  assert.ok(rollCoopEmeraldDrop({ isBoss: true, isStageClear: true, rng: () => 0.2 }).emeralds >= 2);

  // Zero-stutter dynamic multi-target Co-op aggro: splits enemies across Host & Guest, holds lock smoothly
  const hostPos = { x: 1000, hp: 300, downed: false };
  const guestPos = { x: 1100, hp: 300, downed: false };
  const slot1 = ctrl.resolveCoopTargetSlot(101, 1060, 0.016, hostPos, guestPos);
  const slot2 = ctrl.resolveCoopTargetSlot(102, 1060, 0.016, hostPos, guestPos);
  assert.notEqual(slot1, slot2); // Splits evenly across both players instead of dogpiling P1

  // Slight movement does NOT cause target oscillation while locked
  const lockedCheck = ctrl.resolveCoopTargetSlot(101, 1060, 0.1, hostPos, { x: 1040, hp: 300, downed: false });
  assert.equal(lockedCheck, slot1);

  // Heavy retaliation breaks lock early & switches cleanly
  const otherSlot = slot1 === 'host' ? 'guest' : 'host';
  ctrl.markEnemyHitBySlot(101, otherSlot, true);
  const switched = ctrl.resolveCoopTargetSlot(101, 1060, 0.1, hostPos, { x: 1050, hp: 300, downed: false });
  assert.equal(switched, otherSlot);

  // Downed current target switches immediately to survivor
  const downSwitch = ctrl.resolveCoopTargetSlot(
    101,
    1060,
    0.016,
    { ...hostPos, downed: switched === 'host' },
    { ...guestPos, downed: switched === 'guest' }
  );
  assert.equal(downSwitch, switched === 'host' ? 'guest' : 'host');
});
