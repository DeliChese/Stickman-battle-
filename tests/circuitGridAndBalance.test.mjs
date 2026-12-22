import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { EXPANSION_STAGE_SCALING } from '../src/config/balanceRules.ts';
import {
  CIRCUIT_FORGE_BASE_SOULS,
  CIRCUIT_FORGE_MAX_SOULS,
  CIRCUIT_FORGE_STEP_SOULS,
  CIRCUIT_MAX_POINTS,
  CIRCUIT_NODES,
  STARTER_CIRCUIT_CORES,
  STARTER_CRIMSON_RUBIES,
  canUnlockCircuitNode,
  computeCircuitModifiers,
  computeSpecializationMaterialDrop,
  getCircuitForgeCost,
  getCircuitSpentPoints,
  sanitizeHeroCircuitState,
} from '../src/game/features/heroCircuitGrid.ts';
import { computeHeroStatsWithLoadout } from '../src/game/features/gearEngine.ts';
import { TIER_POWER_CAP_TARGET } from '../src/game/features/heroProgression.ts';
import { normalizeSaveData } from '../src/game/features/relicsAndSave.ts';
import { FUTUGO_BALANCE } from '../src/game/heroes/futugoBalance.ts';
import { CHIND_BASE_ATK, CHIND_WEAKEN_DURATION } from '../src/game/heroes/chindMarks.ts';
import { MOUTTE, MoutteController } from '../src/game/heroes/moutte.ts';
import { SonLamController } from '../src/game/heroes/sonLam.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';

test('Option A inflation compression caps hero tiers, stats, and expansion scaling', () => {
  assert.deepEqual(TIER_POWER_CAP_TARGET, {
    B: 880,
    A: 905,
    'A+': 930,
    S: 955,
    'S+': 980,
    SS: 1005,
  });
  assert.deepEqual(EXPANSION_STAGE_SCALING.baseMapMultipliers, { 6: 2.25, 7: 2.8, 8: 3.5 });

  // Hard anti-inflation stat caps apply even with maxed specialization + mythic loadout
  const capped = computeHeroStatsWithLoadout(
    'alkone',
    {
      slots: { weapon: 'wpn_mythic_godslayer', armor: null, mobility: null, core: null },
      runes: { crimson: null, azure: null, amber: null },
    },
    5,
    { unlockedNodes: ['v_1', 'v_2a', 'v_3a', 'v_4', 'o_1', 'o_2b'], resetCount: 0 }
  );
  assert.ok(capped.critRate <= 0.8);
  assert.ok(capped.critDamage <= 2.8);
  assert.ok(capped.attackSpeedMult <= 1.65);
  assert.ok(capped.cdrPct <= 0.4);
  assert.ok(capped.lifestealPct <= 0.25);
  assert.ok(capped.armorPenPct <= 0.5);
  assert.ok(capped.magicPenPct <= 0.5);
});

test('Alkone, Futugo, Moutte, and ChinD rebalance targets match runtime constants', () => {
  const alkone = CHARACTER_DEFINITIONS.alkone;
  assert.equal(alkone.tier, 'S');
  assert.equal(alkone.stats.damageMult, 1.05);
  assert.equal(alkone.stats.critRate, 0.24);
  assert.equal(alkone.stats.critDamage, 1.72);
  assert.equal(alkone.stats.armor, 4);
  assert.equal(alkone.stats.magicArmor, 8);

  const futugo = CHARACTER_DEFINITIONS.futugo;
  assert.equal(futugo.stats.maxHp, 260);
  assert.equal(futugo.stats.armor, 16);
  assert.equal(futugo.stats.magicArmor, 24);
  assert.equal(futugo.stats.reachMult, 1.15);
  assert.equal(FUTUGO_BALANCE.brambleHp, 180);
  assert.equal(FUTUGO_BALANCE.brambleDuration, 6);
  assert.equal(FUTUGO_BALANCE.qRange, 580);

  const kit = new SonLamController();
  const ctx = {
    player: { x: 100, y: 560, facing: 1 },
    targets: [],
    clampX: (x) => x,
    surfaceY: () => 560,
    hit: () => true,
    energy: () => {},
    recoil: () => {},
    cue: () => {},
  };
  kit.activate('futugoSkillE', ctx);
  assert.equal(kit.blockShot({ from: { x: 400, y: 460 }, to: { x: 100, y: 460 } }, 60), true);
  const melee = kit.blockMelee({ x: 300, y: 560 }, { x: 100, y: 560 }, 50);
  assert.equal(melee.blocked, true);
  assert.equal(melee.reflectDamage, 10);

  const moutte = CHARACTER_DEFINITIONS.moutte;
  assert.equal(moutte.tier, 'S');
  assert.equal(moutte.stats.baseCdE, 7.2);
  assert.equal(MOUTTE.blink, 750);
  assert.equal(MOUTTE.ePower, 2.9);
  assert.equal(MOUTTE.qPower, 3.4);
  assert.equal(MOUTTE.aimTime, 5);
  const mCtrl = new MoutteController();
  mCtrl.aiming = true;
  assert.equal(mCtrl.update(5, { x: 0, y: 0 }, [], () => false), true);
  assert.equal(mCtrl.aiming, false);

  assert.equal(CHIND_BASE_ATK, 31);
  assert.equal(CHIND_WEAKEN_DURATION, 9);
});

test('Specialization Grid enforces 15-pt cap, 30 nodes, dual materials, legacy migration, and Map 5+/Hardcore drop gating', (t) => {
  t.mock.method(sound, 'playUiClick', () => {});

  assert.equal(CIRCUIT_MAX_POINTS, 15);
  assert.equal(CIRCUIT_NODES.length, 30);
  assert.equal(STARTER_CIRCUIT_CORES, 0);
  assert.equal(STARTER_CRIMSON_RUBIES, 0);

  // Prerequisites, dual material requirement, and exclusive branch checks
  assert.equal(canUnlockCircuitNode(null, 'v_2a', 100, 100, 100000).allowed, false);
  assert.equal(canUnlockCircuitNode(null, 'v_1', 3, 1, 500).allowed, false); // missing Ruby
  assert.equal(canUnlockCircuitNode(null, 'v_1', 2, 2, 500).allowed, false); // missing Quartz
  assert.equal(canUnlockCircuitNode(null, 'v_1', 3, 2, 500).allowed, true);
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1'], resetCount: 0 }, 'h_vb', 100, 100, 100000).allowed,
    false
  ); // Bridge requires BOTH v_1 and b_1
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1', 'b_1'], resetCount: 0 }, 'h_vb', 100, 100, 100000).allowed,
    true
  );
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1', 'v_2a', 'v_3a'], resetCount: 0 }, 'v_3b', 100, 100, 100000).allowed,
    false
  );
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1', 'v_2a', 'v_3a'], resetCount: 0 }, 'v_4', 100, 100, 100000).allowed,
    true
  );

  // Legacy Phase-1 node migration (v_2 -> v_2a, b_2 -> b_2a, o_2 -> o_2b) & 10-pt cap
  const clean = sanitizeHeroCircuitState({
    unlockedNodes: ['v_3b', 'v_1', 'v_2', 'v_3a', 'b_1', 'b_2', 'o_1', 'o_2', 'v_4'],
    resetCount: 2,
  });
  assert.ok(clean.unlockedNodes.includes('v_2a'));
  assert.ok(clean.unlockedNodes.includes('b_2a'));
  assert.ok(clean.unlockedNodes.includes('o_2b'));
  assert.ok(getCircuitSpentPoints(clean) <= CIRCUIT_MAX_POINTS);
  assert.equal(clean.resetCount, 2);
  assert.equal(clean.unlockedNodes.includes('v_3a') && clean.unlockedNodes.includes('v_3b'), false);

  // Strict drop gating: Map 1–4 Normal NEVER drops materials
  for (const mapId of ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry']) {
    assert.deepEqual(
      computeSpecializationMaterialDrop({ source: 'campaign', mapId, stage: 15, isHardcore: false }),
      { cores: 0, rubies: 0 }
    );
    const hc = computeSpecializationMaterialDrop({ source: 'campaign', mapId, stage: 1, isHardcore: true });
    assert.ok(hc.cores > 0 && hc.rubies > 0);
  }
  const m5 = computeSpecializationMaterialDrop({ source: 'campaign', mapId: 'astral_void_spire', stage: 1, isHardcore: false });
  assert.ok(m5.cores > 0 && m5.rubies > 0);
  const m6 = computeSpecializationMaterialDrop({ source: 'expansion', mapId: 'map6', stage: 1, isHardcore: false });
  assert.ok(m6.cores > 0 && m6.rubies > 0);
  assert.deepEqual(computeSpecializationMaterialDrop({ source: 'expedition', act: 1 }), { cores: 0, rubies: 0 });
  assert.ok(computeSpecializationMaterialDrop({ source: 'expedition', act: 2 }).rubies > 0);
  assert.deepEqual(computeSpecializationMaterialDrop({ source: 'survival', wave: 3 }), { cores: 0, rubies: 0 });
  assert.ok(computeSpecializationMaterialDrop({ source: 'survival', wave: 6 }).rubies > 0);

  // Escalating forge cost
  assert.equal(getCircuitForgeCost(0), CIRCUIT_FORGE_BASE_SOULS);
  assert.equal(getCircuitForgeCost(1), CIRCUIT_FORGE_BASE_SOULS + CIRCUIT_FORGE_STEP_SOULS);
  assert.equal(getCircuitForgeCost(99), CIRCUIT_FORGE_MAX_SOULS);
  // Modifiers aggregate tradeoffs cleanly
  const mods = computeCircuitModifiers({ unlockedNodes: ['v_1', 'v_2a', 'v_3a', 'v_4'], resetCount: 0 });
  assert.ok(Math.abs(mods.atkPct - 0.15) < 1e-6);
  assert.ok(Math.abs(mods.critRate - 0.14) < 1e-6);
  assert.ok(Math.abs(mods.hpPct + 0.12) < 1e-6);

  // Legacy save migration defaults both specialization materials to 0
  const migrated = normalizeSaveData({ version: 2, souls: 5000, emeralds: 100 });
  assert.equal(migrated.circuitCores, 0);
  assert.equal(migrated.crimsonRubies, 0);
  assert.equal(migrated.circuitForges, 0);
  assert.deepEqual(migrated.heroCircuits, {});

  // Library purchases are permanent. Only the equipped nodes count toward the split cap.
  const engine = Object.create(StickmanGameEngine.prototype);
  Object.assign(engine, {
    secondary: true,
    characterId: 'kazetsu',
    souls: 30000,
    circuitCores: 50,
    crimsonRubies: 40,
    circuitForges: 0,
    heroCircuits: {},
    heroLoadouts: {},
    heroLevels: { kazetsu: 1, alkone: 1 },
    inventory: { gear: {}, runes: {} },
    stats: computeHeroStatsWithLoadout('kazetsu', null, 1),
    player: null,
    mode: 'training',
    phase: 'lobby',
    persistSave: () => {},
    emitHud: () => {},
  });

  assert.equal(engine.forgeCircuitCore().cost, 720);
  assert.equal(engine.circuitCores, 51);
  assert.equal(engine.crimsonRubies, 40); // forge NEVER mints Ruby
  assert.equal(engine.circuitForges, 1);

  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_1').ok, true); // 1
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_2a').ok, true); // 2
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_3a').ok, true); // 4
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_3b').ok, false);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_4').ok, true); // 7
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'b_1').ok, true); // 8
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'h_vb').ok, true); // 10
  assert.equal(getCircuitSpentPoints(engine.getHeroCircuit('kazetsu')), 10);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'o_1').ok, false); // capped at 10

  for (const id of ['p_1','p_2a','p_2b']) assert.equal(engine.unlockHeroCircuitNode('kazetsu', id).ok, true);
  assert.equal(getCircuitSpentPoints(engine.getHeroCircuit('kazetsu')), 15);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu','c_1').ok, false);
  // Empty loadout on another hero, same library.
  assert.equal(getCircuitSpentPoints(engine.getHeroCircuit('alkone')), 0);

  const coresBeforeReset = engine.circuitCores;
  const rubiesBeforeReset = engine.crimsonRubies;
  const soulsBeforeReset = engine.souls;
  assert.equal(engine.unlockHeroCircuitNode('alkone', 'v_1').ok, true);
  assert.equal(engine.editCircuit('kazetsu', 1).ok, true);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'p_1').ok, true);
  const saved = normalizeSaveData({ version: 2, heroCircuits: engine.heroCircuits, circuitLibrary: engine.circuitLibrary });
  assert.equal(saved.heroCircuits.kazetsu.slot, 1);
  assert.equal(getCircuitSpentPoints({ unlockedNodes: saved.heroCircuits.kazetsu.presets[0] }), 15);
  engine.heroCircuits = saved.heroCircuits;
  assert.equal(engine.editCircuit('kazetsu', 0).ok, true);
  assert.equal(engine.editCircuit('kazetsu', 'v_1').ok, true);
  assert.deepEqual(engine.getHeroCircuit('kazetsu').unlockedNodes.sort(), ['b_1','p_1','p_2a','p_2b']);
  assert.equal(engine.resetHeroCircuit('kazetsu').ok, true);
  assert.equal(engine.circuitCores, coresBeforeReset);
  assert.equal(engine.crimsonRubies, rubiesBeforeReset);
  assert.equal(engine.souls, soulsBeforeReset);
  assert.ok(engine.circuitLibrary.includes('v_4'));
  engine.phase = 'playing';
  assert.equal(engine.editCircuit('kazetsu', 1).ok, false);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu','v_1').ok, false);
  assert.equal(engine.resetHeroCircuit('alkone').ok, false);
  assert.deepEqual(engine.getHeroCircuit('alkone').unlockedNodes, ['v_1']);
});

test('v2 purchases merge across heroes and every hero can run the same 15-point build', () => {
  const save = normalizeSaveData({ version: 2, heroCircuits: {
    ronin: { unlockedNodes: ['v_1','v_2'] },
    aether: { unlockedNodes: ['v_1','b_1','h_vb'] },
  } });
  assert.deepEqual(save.circuitLibrary.sort(), ['b_1', 'h_vb', 'v_1', 'v_2a']);
  assert.deepEqual(save.heroCircuits.ronin.unlockedNodes, ['v_1','v_2a']);
  const core = ['v_1','v_2a','v_3a','v_4','b_1','h_vb'];
  const tactical = ['c_1','c_2a','c_2b'];
  const full = sanitizeHeroCircuitState({ unlockedNodes: [...core, ...tactical, 'constructor', '__proto__'] });
  assert.equal(getCircuitSpentPoints(full), 15);
  for (const hero of Object.keys(CHARACTER_DEFINITIONS)) {
    const base = computeHeroStatsWithLoadout(hero, null, 1, { unlockedNodes: core, resetCount: 0 });
    assert.deepEqual(computeHeroStatsWithLoadout(hero, null, 1, full), base, hero);
  }
  const tactics = CIRCUIT_NODES.filter(n => n.tactical);
  for (let i = 0; i < 2 ** tactics.length; i++) {
    const picked = tactics.filter((_, j) => i & (1 << j)).map(n => n.id);
    const clean = sanitizeHeroCircuitState({ unlockedNodes: [...core, ...picked, ...picked] });
    assert.ok(getCircuitSpentPoints(clean) <= 15);
    assert.deepEqual(sanitizeHeroCircuitState(clean), clean);
    for (const n of tactics) if (n.requires && clean.unlockedNodes.includes(n.id))
      assert.ok(clean.unlockedNodes.includes(n.requires));
  }
});
