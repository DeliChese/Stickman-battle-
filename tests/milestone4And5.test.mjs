import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { BESTIARY_CATALOG, BESTIARY_LIST } from '../src/game/features/bestiaryCatalog.ts';
import { buildCampaignStageSpawns } from '../src/game/features/campaignMode.ts';
import { EnemyHazardsManager } from '../src/game/features/enemiesAndBosses.ts';
import { ArenaEnvironmentController, ARENA_ENV_CONFIG } from '../src/game/features/arenaEnvironment.ts';
import { SpawnVortexController, SPAWN_VORTEX_RULES } from '../src/game/features/spawnVortex.ts';
import { classifyEnemyAttackTelegraph } from '../src/game/features/combatFeel.ts';
import { ENEMY_ATTACKS } from '../src/game/attacks.ts';
import {
  FROST_FREEZE_SEC,
  FROST_IMMUNE_SEC,
  FROST_MARK_DECAY_SEC,
  FROST_MARK_THRESHOLD,
  applyPlayerFrostMark,
  tryTransformMutantCocoon,
} from '../src/game/features/newEnemyMechanics.ts';
import { createDefaultSave } from '../src/game/features/relicsAndSave.ts';
import { CampaignJourney } from '../src/game/features/campaignJourney.ts';
import { TriggerZoneSpawner } from '../src/game/features/triggerZoneSpawner.ts';
import { EXPANSION_MAP_BY_ID } from '../src/config/balanceRules.ts';

function engineFixture(t, leader = 'kazetsu', reserve = null) {
  const muted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = muted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const state = { save: createDefaultSave() };
  state.save.selectedCharacter = leader;
  state.save.heroLevels[leader] = 2;
  if (reserve) state.save.heroLevels[reserve] = 1;
  const game = new StickmanGameEngine(
    {},
    (h) => { state.hud = h; },
    false,
    { load: () => state.save, save: (data) => { state.save = data; } }
  );
  game.setupLobbyStage();
  game.setPartyReserve(reserve);
  return { game, state };
}

test('Bestiary expands cleanly to 26 entries (4 common, 16 advanced, 6 boss) and Training Dummy stays excluded', (t) => {
  assert.equal(BESTIARY_LIST.length, 26);
  assert.equal(BESTIARY_LIST.filter((e) => e.category === 'common').length, 4);
  assert.equal(BESTIARY_LIST.filter((e) => e.category === 'advanced').length, 16);
  assert.equal(BESTIARY_LIST.filter((e) => e.category === 'boss').length, 6);

  const newIds = ['armor_breaker', 'pressure_sniper', 'frost_hunter', 'trap_setter', 'mutant_cocoon'];
  for (const id of newIds) {
    const entry = BESTIARY_CATALOG[id];
    assert.ok(entry, id);
    assert.ok(entry.skills.length > 0, `${id} skills`);
    assert.ok(entry.counterTip.length > 10, `${id} counterTip`);
    assert.ok(entry.lore.length > 10, `${id} lore`);
    assert.ok(entry.firstSeenHint.length > 5, `${id} firstSeenHint`);
  }
  // Mutant Cocoon documents both forms
  assert.ok(BESTIARY_CATALOG.mutant_cocoon.skills.some((s) => s.name.includes('Dạng 1')));
  assert.ok(BESTIARY_CATALOG.mutant_cocoon.skills.some((s) => s.name.includes('Dạng 2')));

  // Campaign stages include all 5 new enemies without removing slag_guard / void_archer
  assert.ok(buildCampaignStageSpawns('obsidian_foundry', 11).some((e) => e.archetype === 'slag_guard'));
  assert.ok(buildCampaignStageSpawns('astral_void_spire', 9).some((e) => e.archetype === 'void_archer'));
  assert.ok(buildCampaignStageSpawns('sakura_ruins', 8).some((e) => e.archetype === 'trap_setter'));
  assert.ok(buildCampaignStageSpawns('sakura_ruins', 9).some((e) => e.archetype === 'frost_hunter'));
  assert.ok(buildCampaignStageSpawns('thunder_citadel', 8).some((e) => e.archetype === 'armor_breaker'));
  assert.ok(buildCampaignStageSpawns('thunder_citadel', 9).some((e) => e.archetype === 'pressure_sniper'));
  assert.ok(buildCampaignStageSpawns('obsidian_foundry', 9).some((e) => e.archetype === 'mutant_cocoon'));

  // Training Dummy never unlocks Bestiary
  const { game, state } = engineFixture(t);
  game.startMatchWithMode('training');
  assert.equal(Object.keys(state.save.bestiaryProgress ?? {}).length, 0);
});

test('Armor Breaker pierces armor and Pressure Sniper fires a telegraphed crit bolt', () => {
  assert.equal(ENEMY_ATTACKS.enemyArmorBreakChop.piercesArmor, true);
  assert.equal(classifyEnemyAttackTelegraph(ENEMY_ATTACKS.enemyArmorBreakChop, 'armor_breaker', false).kind, 'unblockable');
  assert.equal(classifyEnemyAttackTelegraph(ENEMY_ATTACKS.enemySniperCritShot, 'pressure_sniper', false).kind, 'unblockable');
  assert.ok(classifyEnemyAttackTelegraph(ENEMY_ATTACKS.enemySniperCritShot, 'pressure_sniper', false).duration >= 0.9);

  const mgr = new EnemyHazardsManager();
  mgr.spawnSniperCritBolt(7, { x: 400, y: 512 }, { x: 600, y: 512 }, 44);
  const hit = [];
  mgr.update(0.2, {
    playerX: 600, playerY: 560, playerInvincible: false, playerDodging: false,
    groundY: 560, arenaLeft: 0, arenaRight: 5000, clock: 1,
    damagePlayer: (dmg, _dir, label, sourceId, isCrit) => hit.push({ dmg, label, sourceId, isCrit }),
    triggerPerfectDodge: () => {}, addShake: () => {}, spawnAuraRing: () => {}, playBurst: () => {},
  });
  assert.equal(hit.length, 1);
  assert.equal(hit[0].isCrit, true);
  assert.equal(hit[0].sourceId, 7);
  assert.equal(hit[0].label, 'CHÍ MẠNG ĐIỂM HUYỆT!');
});

test('Frost Hunter stacks 3 frost marks to freeze, grants 5s immunity, and marks decay over time', (t) => {
  const { game } = engineFixture(t);
  game.startMatchWithMode('training');
  game.entryPortal.clear();
  const p = game.player;
  p.invincibleTimer = 0;

  assert.equal(applyPlayerFrostMark(game, p), 'marked');
  assert.equal(p.frostStacks, 1);
  assert.equal(applyPlayerFrostMark(game, p), 'marked');
  assert.equal(p.frostStacks, 2);

  // Decay 1 stack after FROST_MARK_DECAY_SEC without getting hit
  for (let i = 0; i < Math.ceil((FROST_MARK_DECAY_SEC + 0.1) * 60); i++) game.step(1 / 60, false);
  assert.equal(p.frostStacks, 1);

  // Re-stack up to threshold -> Freeze + immunity
  assert.equal(applyPlayerFrostMark(game, p), 'marked');
  assert.equal(applyPlayerFrostMark(game, p), 'frozen');
  assert.equal(p.frostStacks, 0);
  assert.equal(p.freezeTimer, FROST_FREEZE_SEC);
  assert.equal(p.freezeImmuneTimer, FROST_IMMUNE_SEC);
  assert.equal(p.state, 'stunned');
  assert.equal(game.isPlayerActionLocked(p), true);

  // Immediate re-application is blocked by freeze immunity
  assert.equal(applyPlayerFrostMark(game, p), 'immune');
  assert.equal(p.frostStacks, 0);
  assert.equal(FROST_MARK_THRESHOLD, 3);
});

test('Trap Setter caps visible slow traps at 2 per owner, slows grounded player, and traps can be broken', () => {
  const mgr = new EnemyHazardsManager();
  mgr.spawnSlowTrap(10, 500, 560, 12, 9);
  mgr.spawnSlowTrap(10, 700, 560, 12, 9);
  mgr.spawnSlowTrap(10, 900, 560, 12, 9);
  const traps = mgr.hazards.filter((h) => h.kind === 'slowTrap');
  assert.equal(traps.length, 2);
  assert.deepEqual(traps.map((h) => h.x), [700, 900]);

  // Activate traps past warnDuration
  let slowed = 0;
  mgr.update(0.7, {
    playerX: 700, playerY: 560, playerInvincible: false, playerDodging: false,
    groundY: 560, arenaLeft: 0, arenaRight: 5000, clock: 1,
    damagePlayer: () => {},
    slowPlayer: (d) => { slowed = Math.max(slowed, d); },
    triggerPerfectDodge: () => {}, addShake: () => {}, spawnAuraRing: () => {}, playBurst: () => {},
  });
  assert.ok(slowed > 0);

  // Player attack breaks nearby trap
  const broken = mgr.damageSlowTrapsInRadius(710, 550, 90);
  assert.equal(broken, 1);
  assert.equal(mgr.hazards.filter((h) => h.kind === 'slowTrap').length, 1);
});

test('Mutant Cocoon transforms in-place without healing, double kill, double reward, or losing checkpoint form', (t) => {
  const { game } = engineFixture(t);
  game.startCampaignStage('map7', 2);
  game.entryPortal.clear();
  const baseCount = game.enemies.length;
  game.spawnEnemy('KÉN DỊ THỂ', game.player.x + 220, BESTIARY_CATALOG.mutant_cocoon.palette, 265, 1.12, false, 0.08, 0.3, 120, false, 'mutant_cocoon');
  const cocoon = game.enemies[baseCount];
  cocoon.campaignSpawnKey = 'test_cocoon_1';
  assert.equal(cocoon.mutantForm, 'cocoon');
  const initialArmor = cocoon.armor;
  const targetHp = Math.round(cocoon.maxHp * 0.5);
  cocoon.hp = targetHp;

  assert.equal(tryTransformMutantCocoon(game, cocoon), true);
  assert.equal(cocoon.mutantForm, 'predator');
  assert.equal(cocoon.hp, targetHp); // Never heals!
  assert.ok(cocoon.armor < initialArmor); // Armor sheds on transform
  assert.equal(tryTransformMutantCocoon(game, cocoon), false); // Transform happens only once

  // Killing predator counts as exactly 1 kill and 1 reward
  const defeatedBefore = game.defeated;
  game.handleEnemyKilled(game.player, cocoon, 1);
  assert.equal(game.defeated, defeatedBefore + 1);
  game.handleEnemyKilled(game.player, cocoon, 1);
  assert.equal(game.defeated, defeatedBefore + 1);
});

test('Finite Spawn Vortex telegraphs before spawning, finishes bounded waves, stays in front of locked gates, and clears cleanly', () => {
  const vortex = new SpawnVortexController();
  vortex.setupClassicCampaignStage({
    mapId: 'thunder_citadel', stage: 15, seed: 123456, arenaLeft: 0, arenaRight: 6200, groundY: 560, playerX: 2500,
  });
  assert.equal(vortex.hasPendingSpawns(), true);
  assert.equal(vortex.getActiveVortexes().length, 1);

  const spawned = [];
  const notices = [];
  // During initial dormant + warning window, zero enemies spawn on the notice frame
  vortex.update(7.6, 0, false, (req) => spawned.push(req), (_x, _y, text) => notices.push(text));
  assert.equal(spawned.length, 0);
  assert.equal(notices.length, 1);

  // Advance until all finite waves spawn and vortex closes
  for (let i = 0; i < 600; i++) {
    vortex.update(0.05, i * 0.05, false, (req) => spawned.push(req));
  }
  assert.equal(vortex.hasPendingSpawns(), false);
  assert.equal(vortex.getActiveVortexes().length, 0);
  assert.ok(spawned.length >= 1 && spawned.length <= 4);

  // Expansion gate safety: vortex never spawns behind a locked gate or on top of checkpoint
  const map7 = EXPANSION_MAP_BY_ID.map7;
  const tz = new TriggerZoneSpawner();
  tz.setup(map7, 4, 'NORMAL');
  const journey = new CampaignJourney();
  journey.setup(999, map7.worldWidth, tz.getZones());
  const gate = journey.nextGate;
  const expVortex = new SpawnVortexController();
  const areaRight = gate ? gate.x : map7.worldWidth;
  for (let s = 1; s <= 40; s++) {
    if (expVortex.tryScheduleExpansionZoneVortex({
      zoneId: `z_${s}`, zoneIndex: 1, mapNumber: 7, stage: 4, seed: s,
      areaLeft: 0, areaRight, groundY: 560, checkpointX: 240, playerX: 400,
    })) {
      const entry = expVortex.getActiveVortexes().at(-1);
      assert.ok(entry.x <= areaRight - SPAWN_VORTEX_RULES.gateBufferPx || entry.x <= areaRight - 140);
      assert.ok(Math.abs(entry.x - 240) >= SPAWN_VORTEX_RULES.minDistFromCheckpointPx);
      expVortex.clear();
    }
  }
});

test('Earthquake stuns grounded player and non-boss enemies while Boss remains exempt from stun and launch', () => {
  const env = new ArenaEnvironmentController();
  env.setup('obsidian_foundry', 560, 0, 6200, true);
  const player = { x: 1500, y: 560, vx: 0, vy: 0, maxHp: 500, grounded: true, invincible: false };
  const mob = { id: 1, x: 1600, y: env.getGroundYAt(1600), hp: 200, maxHp: 200, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const boss = { id: 2, x: 1700, y: env.getGroundYAt(1700), hp: 1000, maxHp: 1000, isBoss: true, isDummy: false, killed: false, state: 'idle' };

  let playerStun = 0;
  const enemyHits = [];
  env.update(ARENA_ENV_CONFIG.quakeCycleSec - ARENA_ENV_CONFIG.quakeWarningSec + 0.1, player, [mob, boss], {
    onDamagePlayer: () => {}, onDamageEnemy: () => {},
  }, 1280, 720, false);
  assert.equal(env.isQuakeWarning(), true);
  env.update(ARENA_ENV_CONFIG.quakeWarningSec, player, [mob, boss], {
    onDamagePlayer: (_d, _vy, _st, _l, _c, stun) => { playerStun = stun ?? 0; },
    onDamageEnemy: (id, _d, vy, _g, slow, _l, _c, stun) => enemyHits.push({ id, vy, slow, stun: stun ?? 0 }),
  }, 1280, 720, false);
  assert.equal(playerStun, ARENA_ENV_CONFIG.quakePlayerStunSec);
  assert.equal(enemyHits.find((e) => e.id === 1)?.stun, ARENA_ENV_CONFIG.quakeEnemyStunSec);
  assert.equal(enemyHits.find((e) => e.id === 2)?.stun, 0);
  assert.equal(enemyHits.find((e) => e.id === 2)?.vy, null);
  assert.ok((enemyHits.find((e) => e.id === 2)?.slow ?? 0) >= ARENA_ENV_CONFIG.quakeBossSlowSec);

  // Airborne player dodges stun and damage
  let airStun = 0;
  let airDmg = 0;
  env.update(ARENA_ENV_CONFIG.quakeCycleSec + 0.1, { ...player, grounded: false }, [], {
    onDamagePlayer: (d, _vy, _st, _l, _c, stun) => { airDmg += d; airStun = stun ?? 0; },
    onDamageEnemy: () => {},
  }, 1280, 720, false);
  assert.equal(airDmg, 0);
  assert.equal(airStun, 0);
});

test('Milestone 5: 2-hero party does not inflate enemy HP, and voluntary switch plays light VFX with zero i-frames', (t) => {
  const solo = engineFixture(t, 'kazetsu', null);
  solo.game.startCampaignStage('crimson_moon', 1);
  assert.equal(solo.game.phase, 'playing');
  const soloHps = solo.game.enemies.map((e) => e.maxHp);
  assert.ok(soloHps.length > 0);

  const duo = engineFixture(t, 'kazetsu', 'denrai');
  duo.game.startCampaignStage('crimson_moon', 1);
  assert.equal(duo.game.phase, 'playing');
  const duoHps = duo.game.enemies.map((e) => e.maxHp);
  assert.deepEqual(duoHps, soloHps);

  duo.game.entryPortal.clear();
  const afterimageCalls = [];
  const ringCalls = [];
  const emberCalls = [];
  const origAfterimage = duo.game.vfx.spawnAfterimage.bind(duo.game.vfx);
  const origRing = duo.game.vfx.spawnAuraRing.bind(duo.game.vfx);
  const origEmber = duo.game.vfx.spawnEmber.bind(duo.game.vfx);
  duo.game.vfx.spawnAfterimage = (...args) => { afterimageCalls.push(args); return origAfterimage(...args); };
  duo.game.vfx.spawnAuraRing = (...args) => { ringCalls.push(args); return origRing(...args); };
  duo.game.vfx.spawnEmber = (...args) => { emberCalls.push(args); return origEmber(...args); };

  assert.equal(duo.game.switchPartyHero(2), true);
  assert.equal(duo.game.player.invincibleTimer, 0);
  assert.ok(duo.game.party.cooldown > 0);
  assert.equal(afterimageCalls.length, 1);
  assert.ok(ringCalls.length >= 2);
  assert.ok(emberCalls.length >= 4);
});
