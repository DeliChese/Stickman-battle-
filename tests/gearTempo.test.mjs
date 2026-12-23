import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { PLAYER_ATTACKS, ENEMY_ATTACKS } from '../src/game/attacks.ts';
import { EMPTY_LOADOUT, cloneLoadout, GEAR_BY_ID } from '../src/game/features/gearCatalog.ts';
import { canEquipGearInLoadout, collectLoadoutModifiers, computeHeroStatsWithLoadout } from '../src/game/features/gearEngine.ts';
import { applyGearAttackSlow, gearAttackSpeedMultiplier } from '../src/game/features/gearOnHitControl.ts';
import { normalizeSaveData } from '../src/game/features/relicsAndSave.ts';
import { runStepPostSimAndPvpSyncPhase } from '../src/game/features/stepPostSimAndPvpSyncPhase.ts';
import { pvpVis_applyPvpHitEffects } from '../src/game/features/localPvpHitAndVisuals.ts';

function training(t) {
  const muted = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = muted; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.characterId = 'kazetsu';
  game.mode = 'training';
  game.startGame();
  return game;
}

test('tempo builds increase attack speed across four slots while heavy weapons pay their speed costs', () => {
  const base = computeHeroStatsWithLoadout('kazetsu', EMPTY_LOADOUT);
  for (const id of ['wpn_gale_fangs', 'wpn_tempest_twins', 'arm_stormweave', 'mob_duelist_treads', 'cor_tempo_heart', 'wpn_rainbow_prismatic_edge', 'mob_rainbow_aurora']) {
    const item = GEAR_BY_ID[id];
    const loadout = cloneLoadout(EMPTY_LOADOUT);
    loadout.slots[item.slot] = id;
    const result = computeHeroStatsWithLoadout('kazetsu', loadout);
    assert.ok(result.attackSpeedMult > base.attackSpeedMult, id);
    assert.ok(result.attackSpeedMult <= 1.65, id);
  }
  for (const id of ['wpn_siege_cleaver', 'wpn_obsidian_sunder', 'wpn_glacial_maul']) {
    const loadout = cloneLoadout(EMPTY_LOADOUT);
    loadout.slots.weapon = id;
    const result = computeHeroStatsWithLoadout('kazetsu', loadout);
    assert.ok(result.attackSpeedMult < base.attackSpeedMult, id);
    assert.ok(result.effectiveAtk > base.effectiveAtk, id);
  }
  const loadout = cloneLoadout(EMPTY_LOADOUT);
  loadout.slots.weapon = 'wpn_glacial_maul';
  loadout.slots.armor = 'arm_frostguard';
  assert.equal(collectLoadoutModifiers(loadout).onHitAttackSlowSec, 1.2);
  assert.ok(computeHeroStatsWithLoadout('kazetsu', loadout).moveSpeed < base.moveSpeed);
});

test('attack slows refresh without stacking, respect immunity, and weaken on bosses', () => {
  const target = { attackSlowTimer: 0, isBoss: false };
  applyGearAttackSlow(target, { onHitAttackSlowSec: 1.2 }, false);
  applyGearAttackSlow(target, { onHitAttackSlowSec: 0.8 }, false);
  assert.equal(target.attackSlowTimer, 1.2);
  assert.equal(gearAttackSpeedMultiplier(target), 0.85);
  target.isBoss = true;
  assert.equal(gearAttackSpeedMultiplier(target), 0.925);
  target.attackSlowTimer = 0;
  applyGearAttackSlow(target, { onHitAttackSlowSec: 1.2 }, true);
  assert.equal(target.attackSlowTimer, 0);
  assert.equal(gearAttackSpeedMultiplier(target), 1);
});

test('physical and magic hits apply gear control; attack timing, cleanse and expiry use it', (t) => {
  const game = training(t);
  const loadout = cloneLoadout(EMPTY_LOADOUT);
  loadout.slots.weapon = 'wpn_frost_saber';
  game.stats = computeHeroStatsWithLoadout('kazetsu', loadout);
  const target = game.enemies[0];
  game.applyHit(game.player, target, PLAYER_ATTACKS.kazetsuAttack1, false);
  assert.equal(target.attackSlowTimer, 0.8);
  assert.ok(target.slowTimer > 0);
  target.attackSlowTimer = 0;
  game.applyMagicDamage(game.player, target, 10, false, true);
  assert.equal(target.attackSlowTimer, 0.8);

  target.attackSlowTimer = 0;
  game.beginAttack(target, ENEMY_ATTACKS.attack1);
  const normalDuration = target.stateDuration;
  const normalSpeed = target.attackSpeedScale;
  target.attackSlowTimer = 1;
  game.beginAttack(target, ENEMY_ATTACKS.attack1);
  assert.ok(Math.abs(target.attackSpeedScale / normalSpeed - 0.85) < 1e-9);
  assert.ok(target.stateDuration > normalDuration);
  game.updateFighter(target, 1.1, false);
  assert.equal(target.attackSlowTimer, 0);
  target.attackSlowTimer = 1;
  game.clearFighterControl(target);
  assert.equal(target.attackSlowTimer, 0);
});

test('new rainbow gear survives save normalization in its own slot and shares the limited-item cap', () => {
  for (const id of ['wpn_rainbow_prismatic_edge', 'mob_rainbow_aurora']) {
    const loadout = cloneLoadout(EMPTY_LOADOUT);
    loadout.slots[GEAR_BY_ID[id].slot] = id;
    assert.equal(canEquipGearInLoadout(loadout, 'cor_rainbow_spectrum').allowed, false);
    assert.equal(canEquipGearInLoadout(loadout, 'cor_mythic_elder_heart').allowed, false);
    const saved = normalizeSaveData({ version: 2, inventory: { gear: { [id]: 7 }, runes: {} }, heroLoadouts: { kazetsu: loadout } });
    assert.equal(saved.inventory.gear[id], 1);
    assert.equal(saved.heroLoadouts.kazetsu.slots[GEAR_BY_ID[id].slot], id);
    assert.equal(computeHeroStatsWithLoadout('kazetsu', saved.heroLoadouts.kazetsu).onHitAttackSlowSec,
      id === 'mob_rainbow_aurora' ? 1 : 0);
  }
});

test('PvP extracts attack slow into confirmed hits; defenders accept old packets and resist while immune', (t) => {
  const game = training(t);
  game.mode = 'pvp_local';
  game.secondary = true;
  t.mock.method(game, 'renderScreenFlash', () => {});
  t.mock.method(game.pvpSync, 'shouldSendLocalState', () => false);
  let packet;
  t.mock.method(game.pvpSync, 'sendHit', hit => { packet = hit; });
  const rival = game.enemies[0];
  rival.attackSlowTimer = 1;
  const before = { ...rival, hp: rival.hp + 10, attackSlowTimer: 0 };
  runStepPostSimAndPvpSyncPhase(game, {
    dt: 0.016, rawDt: 0.016, draw: false, pvpRemote: rival, pvpRemoteBefore: before,
  });
  assert.equal(packet.attackSlowSec, 1);
  const player = game.player;
  player.attackSlowTimer = 0;
  pvpVis_applyPvpHitEffects(game, player, rival, packet, false);
  assert.equal(player.attackSlowTimer, 1);
  game.clearFighterControl(player);
  player.combatResolveTimer = 1;
  pvpVis_applyPvpHitEffects(game, player, rival, packet, false);
  assert.equal(player.attackSlowTimer, 0);
  player.combatResolveTimer = 0;
  delete packet.attackSlowSec;
  pvpVis_applyPvpHitEffects(game, player, rival, packet, false);
  assert.equal(player.attackSlowTimer, 0);
});
