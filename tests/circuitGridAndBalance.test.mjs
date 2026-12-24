import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { EXPANSION_STAGE_SCALING } from '../src/config/balanceRules.ts';
import {
  CIRCUIT_CORE_LIMIT,
  CIRCUIT_FORGE_BASE_SOULS,
  CIRCUIT_FORGE_MAX_SOULS,
  CIRCUIT_FORGE_STEP_SOULS,
  CIRCUIT_MAX_POINTS,
  CIRCUIT_NODES,
  CIRCUIT_TACTIC_LIMIT,
  STARTER_CIRCUIT_CORES,
  STARTER_CRIMSON_RUBIES,
  canUnlockCircuitNode,
  computeCircuitModifiers,
  computeSpecializationMaterialDrop,
  getCircuitForgeCost,
  getCircuitSpentPoints,
  getHeroOwnedCircuitNodes,
  isSpecializationMaterialUnlocked,
  sanitizeHeroCircuitState,
} from '../src/game/features/heroCircuitGrid.ts';
import {
  ANTI_INFLATION_STAT_CAPS,
  computeHeroStatCapAudit,
  computeHeroStatsWithLoadout,
} from '../src/game/features/gearEngine.ts';
import { sellSelectedItemsInEconomy } from '../src/game/features/progressionEconomyService.ts';
import { TIER_POWER_CAP_TARGET } from '../src/game/features/heroProgression.ts';
import { normalizeSaveData } from '../src/game/features/relicsAndSave.ts';
import { FUTUGO_BALANCE } from '../src/game/heroes/futugoBalance.ts';
import {
  applyPlayerCritAndBurstMitigation,
  resolvePlayerStunResist,
  resolveTrueDamageProc,
} from '../src/game/features/combatDamageResolver.ts';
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
    SSS: 1140,
    'SSS Max': 1245,
  });
  assert.deepEqual(EXPANSION_STAGE_SCALING.baseMapMultipliers, {
    6: 2.25,
    7: 2.8,
    8: 3.5,
    9: 4.25,
    10: 5.05,
    11: 5.95,
    12: 7.0,
  });

  // Hard anti-inflation stat caps apply even with maxed specialization + mythic loadout
  const capped = computeHeroStatsWithLoadout(
    'alkone',
    {
      slots: { weapon: 'wpn_mythic_godslayer', armor: null, mobility: null, core: null },
      runes: { crimson: null, azure: null, amber: null },
    },
    5,
    { unlockedNodes: ['v_1', 'v_2a', 'v_3a', 'v_4a', 'o_1', 'o_2b'], resetCount: 0 }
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

test('Specialization Grid enforces 4-branch 80-node radial tree (24+5=29 pts, 12 tactical incl. Support Oath), 16 separate apex nodes, dual materials, legacy migration, and Map 5 / Hardcore Map 3+ unlock gating', (t) => {
  t.mock.method(sound, 'playUiClick', () => {});

  assert.equal(CIRCUIT_CORE_LIMIT, 24);
  assert.equal(CIRCUIT_TACTIC_LIMIT, 5);
  assert.equal(CIRCUIT_MAX_POINTS, 29);
  assert.equal(CIRCUIT_NODES.length, 80);
  assert.equal(CIRCUIT_NODES.filter((n) => !n.tactical).length, 68);
  assert.equal(CIRCUIT_NODES.filter((n) => n.tactical).length, 12);
  assert.equal(CIRCUIT_NODES.filter((n) => n.tier === 4).length, 16);
  for (const newId of [
    'v_2e', 'v_3e', 'v_2f', 'v_3f', 'v_4a', 'v_4b', 'v_4c', 'v_4d',
    'o_2e', 'o_3e', 'o_2f', 'o_3f', 'o_4a', 'o_4b', 'o_4c', 'o_4d',
    'b_2e', 'b_3e', 'b_2f', 'b_3f', 'b_4a', 'b_4b', 'b_4c', 'b_4d',
    'g_2e', 'g_3e', 'g_2f', 'g_3f', 'g_4a', 'g_4b', 'g_4c', 'g_4d',
    's_1', 's_2a', 's_2b',
  ]) {
    assert.ok(CIRCUIT_NODES.some((n) => n.id === newId), `missing expanded node ${newId}`);
  }
  assert.equal(STARTER_CIRCUIT_CORES, 0);
  assert.equal(STARTER_CRIMSON_RUBIES, 0);

  // Prerequisites, dual material requirement, and separate Tier-4 apex destinations
  assert.equal(canUnlockCircuitNode(null, 'v_2a', 100, 100, 100000).allowed, false);
  assert.equal(canUnlockCircuitNode(null, 'v_1', 3, 1, 500).allowed, false); // missing Ruby
  assert.equal(canUnlockCircuitNode(null, 'v_1', 2, 2, 500).allowed, false); // missing Quartz
  assert.equal(canUnlockCircuitNode(null, 'v_1', 3, 2, 500).allowed, true);
  assert.equal(canUnlockCircuitNode(null, 'g_1', 3, 2, 500).allowed, true); // 4th Agility branch root
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['g_1'], resetCount: 0 }, 'g_2c', 100, 100, 100000).allowed,
    true
  );
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1', 'v_2a', 'v_3a'], resetCount: 0 }, 'v_3b', 100, 100, 100000).allowed,
    false
  );
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1', 'v_2a', 'v_3a'], resetCount: 0 }, 'v_4a', 100, 100, 100000).allowed,
    true
  );
  // Separate apex destinations: v_3b unlocks v_4b ONLY, not v_4a
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1', 'v_2b', 'v_3b'], resetCount: 0 }, 'v_4b', 100, 100, 100000).allowed,
    true
  );
  assert.equal(
    canUnlockCircuitNode({ unlockedNodes: ['v_1', 'v_2b', 'v_3b'], resetCount: 0 }, 'v_4a', 100, 100, 100000).allowed,
    false
  );

  // Legacy node migration (v_2->v_2a, b_2->b_2a, o_2->o_2b, h_vb->g_2c, v_4->v_4a/v_4b/v_4c/v_4d) & cap enforcement
  const clean = sanitizeHeroCircuitState({
    unlockedNodes: ['v_3b', 'v_1', 'v_2', 'v_3a', 'b_1', 'b_2', 'o_1', 'o_2', 'g_1', 'h_vb', 'v_4'],
    resetCount: 2,
  });
  assert.ok(clean.unlockedNodes.includes('v_2a'));
  assert.ok(clean.unlockedNodes.includes('b_2a'));
  assert.ok(clean.unlockedNodes.includes('o_2b'));
  assert.ok(clean.unlockedNodes.includes('g_2c'));
  assert.ok(clean.unlockedNodes.includes('v_4a'));
  assert.ok(getCircuitSpentPoints(clean) <= CIRCUIT_MAX_POINTS);
  assert.equal(clean.resetCount, 2);
  assert.equal(clean.unlockedNodes.includes('v_3a') && clean.unlockedNodes.includes('v_3b'), false);

  const migratedApexB = sanitizeHeroCircuitState({
    unlockedNodes: ['v_1', 'v_2b', 'v_3b', 'v_4'],
    resetCount: 0,
  });
  assert.ok(migratedApexB.unlockedNodes.includes('v_4b'));
  assert.equal(migratedApexB.unlockedNodes.includes('v_4a'), false);

  // Global unlock gate: Map 5 Normal OR Hardcore Map 3+
  assert.equal(isSpecializationMaterialUnlocked(null), false);
  assert.equal(
    isSpecializationMaterialUnlocked({
      unlockedMaps: ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry'],
      hardcoreBestStyleByStage: { 'crimson_moon:15': 'S', 'sakura_ruins:14': 'A' },
    }),
    false
  );
  assert.equal(
    isSpecializationMaterialUnlocked({
      unlockedMaps: ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'],
      hardcoreBestStyleByStage: {},
    }),
    true
  );
  assert.equal(
    isSpecializationMaterialUnlocked({
      unlockedMaps: ['crimson_moon', 'sakura_ruins'],
      hardcoreBestStyleByStage: { 'sakura_ruins:15': 'A' },
    }),
    true
  );
  assert.equal(
    isSpecializationMaterialUnlocked({
      unlockedMaps: ['crimson_moon'],
      hardcoreBestStyleByStage: { 'thunder_citadel:1': 'B' },
    }),
    true
  );

  // Strict drop gating: Map 1–4 Normal & Map 1–2 Hardcore NEVER drop; secondary modes drop 0 until unlocked
  for (const mapId of ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry']) {
    assert.deepEqual(
      computeSpecializationMaterialDrop({ source: 'campaign', mapId, stage: 15, isHardcore: false, materialsUnlocked: true }),
      { cores: 0, rubies: 0 }
    );
  }
  for (const mapId of ['crimson_moon', 'sakura_ruins']) {
    assert.deepEqual(
      computeSpecializationMaterialDrop({ source: 'campaign', mapId, stage: 15, isHardcore: true, materialsUnlocked: true }),
      { cores: 0, rubies: 0 }
    );
  }
  const hcMap3 = computeSpecializationMaterialDrop({ source: 'campaign', mapId: 'thunder_citadel', stage: 1, isHardcore: true, materialsUnlocked: true });
  assert.ok(hcMap3.cores > 0 && hcMap3.rubies > 0);
  const m5 = computeSpecializationMaterialDrop({ source: 'campaign', mapId: 'astral_void_spire', stage: 1, isHardcore: false, materialsUnlocked: true });
  assert.ok(m5.cores > 0 && m5.rubies > 0);
  const m6 = computeSpecializationMaterialDrop({ source: 'expansion', mapId: 'map6', stage: 1, isHardcore: false, materialsUnlocked: true });
  assert.ok(m6.cores > 0 && m6.rubies > 0);

  // Secondary modes strictly gated by materialsUnlocked & lower yield than campaign endgame
  assert.deepEqual(computeSpecializationMaterialDrop({ source: 'expedition', act: 3, materialsUnlocked: false }), { cores: 0, rubies: 0 });
  assert.deepEqual(computeSpecializationMaterialDrop({ source: 'boss_rush', wave: 6, materialsUnlocked: false }), { cores: 0, rubies: 0 });
  assert.deepEqual(computeSpecializationMaterialDrop({ source: 'survival', wave: 9, materialsUnlocked: false }), { cores: 0, rubies: 0 });

  assert.deepEqual(computeSpecializationMaterialDrop({ source: 'expedition', act: 1, materialsUnlocked: true }), { cores: 0, rubies: 0 });
  const expAct2 = computeSpecializationMaterialDrop({ source: 'expedition', act: 2, materialsUnlocked: true });
  assert.deepEqual(expAct2, { cores: 1, rubies: 0 });
  const expAct2Boss = computeSpecializationMaterialDrop({ source: 'expedition', act: 2, isBoss: true, materialsUnlocked: true });
  assert.deepEqual(expAct2Boss, { cores: 1, rubies: 1 });
  assert.deepEqual(computeSpecializationMaterialDrop({ source: 'survival', wave: 3, materialsUnlocked: true }), { cores: 0, rubies: 0 });
  const surv6 = computeSpecializationMaterialDrop({ source: 'survival', wave: 6, materialsUnlocked: true });
  assert.deepEqual(surv6, { cores: 1, rubies: 0 });
  const surv9 = computeSpecializationMaterialDrop({ source: 'survival', wave: 9, materialsUnlocked: true });
  assert.deepEqual(surv9, { cores: 1, rubies: 1 });
  const br = computeSpecializationMaterialDrop({ source: 'boss_rush', wave: 5, materialsUnlocked: true });
  assert.deepEqual(br, { cores: 1, rubies: 1 });

  // Escalating forge cost
  assert.equal(getCircuitForgeCost(0), CIRCUIT_FORGE_BASE_SOULS);
  assert.equal(getCircuitForgeCost(1), CIRCUIT_FORGE_BASE_SOULS + CIRCUIT_FORGE_STEP_SOULS);
  assert.equal(getCircuitForgeCost(99), CIRCUIT_FORGE_MAX_SOULS);

  // Modifiers aggregate tradeoffs cleanly
  const mods = computeCircuitModifiers({ unlockedNodes: ['v_1', 'v_2a', 'v_3a', 'v_4a'], resetCount: 0 });
  assert.ok(Math.abs(mods.atkPct - 0.21) < 1e-6);
  assert.ok(Math.abs(mods.critRate - 0.16) < 1e-6);
  assert.ok(Math.abs(mods.hpPct + 0.12) < 1e-6);

  // Legacy save migration defaults both specialization materials to 0
  const migrated = normalizeSaveData({ version: 2, souls: 5000, emeralds: 100 });
  assert.equal(migrated.circuitCores, 0);
  assert.equal(migrated.crimsonRubies, 0);
  assert.equal(migrated.circuitForges, 0);
  assert.deepEqual(migrated.heroCircuits, {});

  // Library purchases are permanent. Only equipped nodes count toward 12 Core + 5 Tactical split cap.
  const engine = Object.create(StickmanGameEngine.prototype);
  Object.assign(engine, {
    secondary: true,
    characterId: 'kazetsu',
    souls: 60000,
    circuitCores: 120,
    crimsonRubies: 100,
    circuitForges: 0,
    campaignProgress: {
      unlockedMaps: ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'],
      hardcoreBestStyleByStage: {},
    },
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
  assert.equal(engine.circuitCores, 121);
  assert.equal(engine.crimsonRubies, 100); // forge NEVER mints Ruby
  assert.equal(engine.circuitForges, 1);

  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_1').ok, true); // 1
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_2a').ok, true); // 2
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_3a').ok, true); // 4
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_3b').ok, false);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_4a').ok, true); // 7
  // With 18 core points, player can complete a SECOND Tier-4 apex on another axis (7+7+4 = 18)!
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'g_1').ok, true); // 8
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'g_2a').ok, true); // 9
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'g_3a').ok, true); // 11
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'g_4a').ok, true); // 14
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'b_1').ok, true); // 15
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'b_2a').ok, true); // 16
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'o_1').ok, true); // 17
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'o_2a').ok, true); // 18
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'o_3a').ok, true); // 20
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'o_4a').ok, true); // 23
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'o_2b').ok, true); // 24
  assert.equal(getCircuitSpentPoints(engine.getHeroCircuit('kazetsu')), 24);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'o_2c').ok, false); // capped at 24 core

  for (const id of ['p_1', 'p_2a', 'p_2b']) assert.equal(engine.unlockHeroCircuitNode('kazetsu', id).ok, true);
  assert.equal(getCircuitSpentPoints(engine.getHeroCircuit('kazetsu')), 29);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'c_1').ok, false);
  // Independent per-hero progression: alkone starts at 0 owned & 0 spent despite kazetsu's unlocks.
  assert.equal(getCircuitSpentPoints(engine.getHeroCircuit('alkone')), 0);
  assert.deepEqual(getHeroOwnedCircuitNodes(engine.getHeroCircuit('alkone')), []);

  const coresBeforeAlkone = engine.circuitCores;
  const rubiesBeforeAlkone = engine.crimsonRubies;
  const soulsBeforeAlkone = engine.souls;
  assert.equal(engine.unlockHeroCircuitNode('alkone', 'v_1').ok, true);
  assert.ok(engine.circuitCores < coresBeforeAlkone, 'Unlocking on a second hero must charge materials independently');
  assert.ok(engine.crimsonRubies < rubiesBeforeAlkone);
  assert.ok(engine.souls < soulsBeforeAlkone);

  const coresBeforeKazetsuPreset = engine.circuitCores;
  const rubiesBeforeKazetsuPreset = engine.crimsonRubies;
  const soulsBeforeKazetsuPreset = engine.souls;
  assert.equal(engine.editCircuit('kazetsu', 1).ok, true);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'p_1').ok, true); // free re-equip for kazetsu on preset 2
  assert.equal(engine.circuitCores, coresBeforeKazetsuPreset);
  assert.equal(engine.crimsonRubies, rubiesBeforeKazetsuPreset);
  assert.equal(engine.souls, soulsBeforeKazetsuPreset);

  const saved = normalizeSaveData({ version: 2, heroCircuits: engine.heroCircuits, circuitLibrary: engine.circuitLibrary });
  assert.equal(saved.heroCircuits.kazetsu.slot, 1);
  assert.equal(getCircuitSpentPoints({ unlockedNodes: saved.heroCircuits.kazetsu.presets[0] }), 29);
  assert.deepEqual(getHeroOwnedCircuitNodes(saved.heroCircuits.alkone), ['v_1']);
  assert.ok(getHeroOwnedCircuitNodes(saved.heroCircuits.kazetsu).includes('v_4a'));
  engine.heroCircuits = saved.heroCircuits;
  assert.equal(engine.editCircuit('kazetsu', 0).ok, true);
  assert.equal(engine.editCircuit('kazetsu', 'v_1').ok, true);
  assert.deepEqual(
    engine.getHeroCircuit('kazetsu').unlockedNodes.sort(),
    ['b_1', 'b_2a', 'g_1', 'g_2a', 'g_3a', 'g_4a', 'o_1', 'o_2a', 'o_2b', 'o_3a', 'o_4a', 'p_1', 'p_2a', 'p_2b']
  );
  assert.equal(engine.resetHeroCircuit('kazetsu').ok, true);
  assert.equal(engine.circuitCores, coresBeforeKazetsuPreset);
  assert.equal(engine.crimsonRubies, rubiesBeforeKazetsuPreset);
  assert.equal(engine.souls, soulsBeforeKazetsuPreset);
  assert.ok(getHeroOwnedCircuitNodes(engine.getHeroCircuit('kazetsu')).includes('v_4a'));
  assert.equal(getHeroOwnedCircuitNodes(engine.getHeroCircuit('alkone')).includes('v_4a'), false);
  engine.phase = 'playing';
  assert.equal(engine.editCircuit('kazetsu', 1).ok, false);
  assert.equal(engine.unlockHeroCircuitNode('kazetsu', 'v_1').ok, false);
  assert.equal(engine.resetHeroCircuit('alkone').ok, false);
  assert.deepEqual(engine.getHeroCircuit('alkone').unlockedNodes, ['v_1']);
});

test('v2 saves preserve independent per-hero specialization ownership and every hero can run the same 29-point framework', () => {
  const save = normalizeSaveData({
    version: 2,
    heroCircuits: {
      ronin: { unlockedNodes: ['v_1', 'v_2'] },
      aether: { unlockedNodes: ['v_1', 'b_1', 'g_1', 'h_vb'] },
    },
  });
  assert.deepEqual(getHeroOwnedCircuitNodes(save.heroCircuits.ronin), ['v_1', 'v_2a']);
  assert.deepEqual(getHeroOwnedCircuitNodes(save.heroCircuits.aether), ['v_1', 'b_1', 'g_1', 'g_2c']);
  assert.deepEqual(getHeroOwnedCircuitNodes(save.heroCircuits.kazetsu), []);
  assert.deepEqual(save.heroCircuits.ronin.unlockedNodes, ['v_1', 'v_2a']);
  const core = ['v_1', 'v_2a', 'v_3a', 'v_4a', 'g_1', 'g_2a', 'g_3a', 'g_4a', 'b_1', 'b_2a', 'o_1', 'o_2a', 'o_3a', 'o_4a', 'o_2b'];
  const tactical = ['c_1', 'c_2a', 'c_2b'];
  const full = sanitizeHeroCircuitState({ unlockedNodes: [...core, ...tactical, 'constructor', '__proto__'] });
  assert.equal(getCircuitSpentPoints(full), 29);
  for (const hero of Object.keys(CHARACTER_DEFINITIONS)) {
    const base = computeHeroStatsWithLoadout(hero, null, 1, { unlockedNodes: core, resetCount: 0 });
    assert.deepEqual(computeHeroStatsWithLoadout(hero, null, 1, full), base, hero);
  }
  const tactics = CIRCUIT_NODES.filter((n) => n.tactical);
  for (let i = 0; i < 2 ** tactics.length; i++) {
    const picked = tactics.filter((_, j) => i & (1 << j)).map((n) => n.id);
    const clean = sanitizeHeroCircuitState({ unlockedNodes: [...core, ...picked, ...picked] });
    assert.ok(getCircuitSpentPoints(clean) <= 29);
    assert.deepEqual(sanitizeHeroCircuitState(clean), clean);
    for (const n of tactics) {
      if (n.requires && clean.unlockedNodes.includes(n.id)) {
        assert.ok(clean.unlockedNodes.includes(n.requires));
      }
    }
  }
});

test('computeHeroStatCapAudit reports hard caps and overcap excess across Gear + Runes + 4-branch Specialization', () => {
  const audit = computeHeroStatCapAudit(
    'alkone',
    {
      slots: {
        weapon: 'wpn_mythic_godslayer',
        armor: null,
        mobility: null,
        core: null,
      },
      runes: { crimson: 'rune_crimson_mythic', azure: 'rune_azure_rare', amber: null },
    },
    5,
    { unlockedNodes: ['v_1', 'v_2a', 'v_3a', 'v_4a', 'o_1', 'o_2a', 'o_3a'], resetCount: 0 }
  );
  assert.equal(audit.length, Object.keys(ANTI_INFLATION_STAT_CAPS).length);
  const cdr = audit.find((entry) => entry.key === 'cdrPct');
  assert.ok(cdr);
  assert.equal(cdr.cap, ANTI_INFLATION_STAT_CAPS.cdrPct);
  assert.ok(cdr.effective <= ANTI_INFLATION_STAT_CAPS.cdrPct + 1e-6);
  assert.equal(cdr.overcap > 0, cdr.status === 'overcapped');

  const crit = audit.find((entry) => entry.key === 'critRate');
  assert.ok(crit);
  assert.equal(crit.cap, ANTI_INFLATION_STAT_CAPS.critRate);
  assert.ok(crit.effective <= ANTI_INFLATION_STAT_CAPS.critRate + 1e-6);
  assert.ok(crit.raw >= crit.effective);
});

test('sellSelectedItemsInEconomy locks equipped copies across all heroes and refunds 30% Souls for surplus', () => {
  const state = {
    souls: 1000,
    emeralds: 0,
    circuitCores: 0,
    crimsonRubies: 0,
    circuitForges: 0,
    circuitLibrary: [],
    heroCircuits: {},
    heroLoadouts: {
      kazetsu: {
        slots: { weapon: 'wpn_iron_edge', armor: null, mobility: null, core: null },
        runes: { crimson: 'rune_crimson_common', azure: null, amber: null },
      },
      ronin: {
        slots: { weapon: 'wpn_iron_edge', armor: null, mobility: null, core: null },
        runes: { crimson: null, azure: null, amber: null },
      },
    },
    heroLevels: { kazetsu: 1, ronin: 1 },
    heroCopies: { kazetsu: 1, ronin: 1 },
    heroShards: {},
    inventory: {
      gear: { wpn_iron_edge: 3, wpn_azure_blade: 2 },
      runes: { rune_crimson_common: 1, rune_azure_common: 2 },
    },
    gachaPity: { pullsSinceEpic: 0, pullsSinceLegendary: 0 },
    heroGachaPity: { pullsSinceS: 0, pullsSinceTop: 0 },
    emeraldGachaPity: { pullsSinceRare: 0 },
    shopRotation: { seed: 1, gearIds: [], runeIds: [], refreshCount: 0 },
  };

  // Requesting to sell 3x wpn_iron_edge (2 equipped across kazetsu+ronin -> only 1 sellable),
  // 1x rune_crimson_common (1 equipped -> 0 sellable, skippedLocked += 1), 2x rune_azure_common (0 equipped -> 2 sellable)
  const result = sellSelectedItemsInEconomy(state, [
    { kind: 'gear', id: 'wpn_iron_edge', qty: 3 },
    { kind: 'rune', id: 'rune_crimson_common', qty: 1 },
    { kind: 'rune', id: 'rune_azure_common', qty: 2 },
  ]);

  assert.equal(result.itemsSold, 3); // 1 blade + 2 azure runes
  assert.equal(result.skippedLocked, 1); // 1 fully locked selection (rune_crimson_common)
  assert.ok(result.soulsGained > 0);
  assert.equal(state.inventory.gear.wpn_iron_edge, 2); // equipped copies preserved
  assert.equal(state.inventory.runes.rune_crimson_common, 1); // equipped rune preserved
  assert.equal(state.inventory.runes.rune_azure_common, undefined); // sold out cleanly
  assert.equal(state.souls, 1000 + result.soulsGained);
});

test('Anti-burst, anti-crit, stun resist, and true damage proc combat resolvers respect caps and Boss scaling', () => {
  // Crit resist + anti-burst above 20% Max HP
  const mit = applyPlayerCritAndBurstMitigation({
    damage: 200,
    maxHp: 300, // 20% threshold = 60
    isCrit: true,
    critResistPct: 0.2, // 200 -> 160
    burstMitigationPct: 0.25, // excess 100 -> 75, total = 135
  });
  assert.equal(mit.critReduced, 40);
  assert.equal(mit.burstReduced, 25);
  assert.equal(mit.damage, 135);

  const pierced = applyPlayerCritAndBurstMitigation({
    damage: 200,
    maxHp: 300,
    isCrit: true,
    critResistPct: 0.4,
    burstMitigationPct: 0.4,
    piercesArmor: true,
  });
  assert.equal(pierced.damage, 200);
  assert.equal(pierced.critReduced, 0);
  assert.equal(pierced.burstReduced, 0);

  // Stun resist: full negate when rng < r * 0.6, otherwise reduce duration
  const negated = resolvePlayerStunResist(1.0, 0.4, () => 0.1);
  assert.equal(negated.resisted, true);
  assert.equal(negated.stunSec, 0);

  const reduced = resolvePlayerStunResist(1.0, 0.4, () => 0.9);
  assert.equal(reduced.resisted, false);
  assert.equal(reduced.stunSec, 0.6);

  // True damage proc: normal vs Boss 0.7 scaling
  assert.equal(
    resolveTrueDamageProc({ baseAtk: 100, trueDamageChance: 0.2, isBoss: false, nextRandom: () => 0.5 }),
    0
  );
  assert.equal(
    resolveTrueDamageProc({ baseAtk: 100, trueDamageChance: 0.2, isBoss: false, nextRandom: () => 0.1 }),
    35
  );
  assert.equal(
    resolveTrueDamageProc({ baseAtk: 100, trueDamageChance: 0.2, isBoss: true, nextRandom: () => 0.1 }),
    Math.round(35 * 0.7)
  );
});

