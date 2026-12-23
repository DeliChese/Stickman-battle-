import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import {
  CIRCUIT_CORE_LIMIT,
  CIRCUIT_NODE_BY_ID,
  CIRCUIT_TACTIC_LIMIT,
  canUnlockCircuitNode,
  getHeroOwnedCircuitNodes,
  sanitizeHeroCircuitState,
} from '../src/game/features/heroCircuitGrid.ts';
import {
  CIRCUIT_ADVISOR_COST_SOULS,
  HERO_CIRCUIT_PROFILES,
  computeBlueprintMissingCost,
  computeCircuitAdvisorContextHash,
  computeQuickApplyOwnedNodes,
  findNextBlueprintFocusNode,
  generateHeroCircuitRecommendations,
} from '../src/game/features/heroCircuitAdvisor.ts';
import {
  applyCircuitAdvisorOwnedNodesInEconomy,
  consultCircuitAdvisorInEconomy,
  editCircuitInEconomy,
  saveCircuitAdvisorBlueprintInEconomy,
  unlockCircuitNodeInEconomy,
} from '../src/game/features/progressionEconomyService.ts';
import { createDefaultSave, normalizeSaveData } from '../src/game/features/relicsAndSave.ts';
import { GEAR_CATALOG_LIST, RUNE_CATALOG_LIST } from '../src/game/features/gearCatalog.ts';

function assertTopologicalValidity(nodes, label) {
  const seen = new Set();
  let corePts = 0;
  let tacPts = 0;
  for (const id of nodes) {
    const def = CIRCUIT_NODE_BY_ID[id];
    assert.ok(def, `${label}: unknown node ${id}`);
    assert.equal(seen.has(id), false, `${label}: duplicate node ${id}`);
    if (def.requires) assert.ok(seen.has(def.requires), `${label}: ${id} appears before ${def.requires}`);
    if (def.requiresAny?.length) {
      assert.ok(def.requiresAny.some((r) => seen.has(r)), `${label}: ${id} missing requiresAny`);
    }
    if (def.requiresAll?.length) {
      assert.ok(def.requiresAll.every((r) => seen.has(r)), `${label}: ${id} missing requiresAll`);
    }
    if (def.exclusiveWith) {
      assert.equal(seen.has(def.exclusiveWith), false, `${label}: exclusive conflict ${id}`);
    }
    const check = canUnlockCircuitNode(
      { unlockedNodes: [...seen], resetCount: 0 },
      id,
      999,
      999,
      999999
    );
    assert.equal(check.allowed, true, `${label}: step ${id} invalid: ${check.reason}`);
    seen.add(id);
    if (def.tactical) tacPts += def.pointCost;
    else corePts += def.pointCost;
  }
  assert.ok(corePts <= CIRCUIT_CORE_LIMIT, `${label}: corePts ${corePts} > ${CIRCUIT_CORE_LIMIT}`);
  assert.equal(corePts, CIRCUIT_CORE_LIMIT, `${label}: expected full 24 corePts, got ${corePts}`);
  assert.equal(tacPts, CIRCUIT_TACTIC_LIMIT, `${label}: expected full 5 tacticalPts, got ${tacPts}`);

  const sanitized = sanitizeHeroCircuitState({ unlockedNodes: nodes, resetCount: 0 });
  assert.equal(sanitized.unlockedNodes.length, nodes.length, `${label}: sanitize dropped nodes`);
}

function makeEconomyBag(souls = 5000) {
  const save = createDefaultSave();
  return {
    ...save,
    souls,
    circuitCores: 100,
    crimsonRubies: 100,
  };
}

test('All 27 heroes have tailored profiles and generate 3 valid, distinct 24+5 blueprint lines', () => {
  assert.equal(Object.keys(HERO_CIRCUIT_PROFILES).length, CHARACTER_LIST.length);
  for (const hero of CHARACTER_LIST) {
    const profile = HERO_CIRCUIT_PROFILES[hero.id];
    assert.ok(profile, `missing profile for ${hero.id}`);
    const expectedDmg = hero.stats.damageType ?? 'physical';
    assert.equal(profile.damageType, expectedDmg, `${hero.id}: damageType mismatch`);

    const lines = generateHeroCircuitRecommendations(hero.id, 1, null);
    assert.equal(lines.length, 3, `${hero.id}: must return 3 lines`);
    assert.deepEqual(
      lines.map((l) => l.styleId),
      ['max_dps', 'balanced', 'skill_tempo']
    );

    const nodeSets = [];
    for (const line of lines) {
      assertTopologicalValidity(line.nodes, `${hero.id}:${line.styleId}`);
      assert.ok(line.reasons.length >= 2, `${hero.id}:${line.styleId}: expected reasons`);
      assert.ok(line.tradeoffSummary.length > 0, `${hero.id}:${line.styleId}: expected tradeoffSummary`);
      nodeSets.push([...line.nodes].sort().join(','));
    }

    // All 3 lines should be distinct per hero
    assert.equal(
      new Set(nodeSets).size,
      3,
      `${hero.id}: expected 3 distinct build lines`
    );
  }
});

test('Damage-type discipline: pure magic avoids armor-pen branch, pure physical avoids magic-pen branch', () => {
  const pureMagic = ['aether', 'chronos', 'futugo', 'moutte', 'gnyx'];
  const pureArmorPen = new Set(['v_2b', 'v_3b', 'v_4b']);
  const pureMagicPen = new Set(['o_2c', 'o_3c', 'o_4b']);

  for (const id of pureMagic) {
    assert.equal(CHARACTER_DEFINITIONS[id].stats.damageType, 'magic');
    const lines = generateHeroCircuitRecommendations(id, 3, null);
    for (const line of lines) {
      for (const nid of line.nodes) {
        assert.equal(pureArmorPen.has(nid), false, `${id}:${line.styleId} should not pick pure armor-pen ${nid}`);
      }
    }
  }

  for (const hero of CHARACTER_LIST) {
    if ((hero.stats.damageType ?? 'physical') !== 'physical') continue;
    const lines = generateHeroCircuitRecommendations(hero.id, 3, null);
    for (const line of lines) {
      for (const nid of line.nodes) {
        assert.equal(pureMagicPen.has(nid), false, `${hero.id}:${line.styleId} should not pick pure magic-pen ${nid}`);
      }
    }
  }
});

test('Context hash reacts to hero level & gear and advisor shifts around stat caps', () => {
  const emptyLoadout = {
    slots: { weapon: null, armor: null, mobility: null, core: null },
    runes: { crimson: null, azure: null, amber: null },
  };
  const critGear = GEAR_CATALOG_LIST.filter((g) => (g.stats.critRate ?? 0) > 0).sort(
    (a, b) => (b.stats.critRate ?? 0) - (a.stats.critRate ?? 0)
  );
  const critRunes = RUNE_CATALOG_LIST.filter((r) => (r.stats.critRate ?? 0) > 0);
  const highCritLoadout = {
    slots: {
      weapon: critGear.find((g) => g.slot === 'weapon')?.id ?? null,
      armor: critGear.find((g) => g.slot === 'armor')?.id ?? null,
      mobility: critGear.find((g) => g.slot === 'mobility')?.id ?? null,
      core: critGear.find((g) => g.slot === 'core')?.id ?? null,
    },
    runes: {
      crimson: critRunes.find((r) => r.color === 'crimson')?.id ?? null,
      azure: critRunes.find((r) => r.color === 'azure')?.id ?? null,
      amber: critRunes.find((r) => r.color === 'amber')?.id ?? null,
    },
  };

  const hashA = computeCircuitAdvisorContextHash('alkone', 1, emptyLoadout);
  const hashB = computeCircuitAdvisorContextHash('alkone', 5, emptyLoadout);
  const hashC = computeCircuitAdvisorContextHash('alkone', 5, highCritLoadout);
  assert.notEqual(hashA, hashB);
  assert.notEqual(hashB, hashC);

  const linesEmpty = generateHeroCircuitRecommendations('alkone', 1, emptyLoadout);
  const linesHighCrit = generateHeroCircuitRecommendations('alkone', 5, highCritLoadout);
  assertTopologicalValidity(linesEmpty[0].nodes, 'alkone:empty');
  assertTopologicalValidity(linesHighCrit[0].nodes, 'alkone:highCrit');
});

test('Economy flow: consult charges 1,000 gold, save keeps blueprint without granting ownership, quick-apply equips owned subset, save round-trips cleanly', () => {
  const bag = makeEconomyBag(500);
  // Insufficient gold
  const failLowGold = consultCircuitAdvisorInEconomy(bag, 'kazetsu', false);
  assert.equal(failLowGold.ok, false);
  assert.equal(failLowGold.cost, CIRCUIT_ADVISOR_COST_SOULS);
  assert.equal(bag.souls, 500);

  // Blocked during combat
  bag.souls = 3000;
  const failCombat = consultCircuitAdvisorInEconomy(bag, 'kazetsu', true);
  assert.equal(failCombat.ok, false);
  assert.equal(bag.souls, 3000);

  // Valid consultation charges exactly 1,000 gold and persists 3 lines immediately
  const consult1 = consultCircuitAdvisorInEconomy(bag, 'kazetsu', false);
  assert.equal(consult1.ok, true);
  assert.equal(bag.souls, 2000);
  assert.equal(bag.heroCircuits.kazetsu?.advisor?.lines.length, 3);
  assert.equal(bag.heroCircuits.kazetsu?.advisor?.savedStyleId, null);
  assert.equal(getHeroOwnedCircuitNodes(bag.heroCircuits.kazetsu).length, 0);

  // Save blueprint without granting node ownership
  const saveRes = saveCircuitAdvisorBlueprintInEconomy(bag, 'kazetsu', 'balanced', false);
  assert.equal(saveRes.ok, true);
  assert.equal(bag.heroCircuits.kazetsu?.advisor?.savedStyleId, 'balanced');
  const savedNodes = bag.heroCircuits.kazetsu?.advisor?.savedNodes ?? [];
  assert.ok(savedNodes.length > 0);
  assert.equal(getHeroOwnedCircuitNodes(bag.heroCircuits.kazetsu).length, 0);

  // Quick-apply fails cleanly when player owns 0 nodes from blueprint
  const emptyApply = applyCircuitAdvisorOwnedNodesInEconomy(bag, 'kazetsu', 'saved', false);
  assert.equal(emptyApply.ok, false);
  assert.equal(emptyApply.appliedCount, 0);

  // Unlock first 2 nodes of the saved blueprint
  const firstNode = savedNodes[0];
  const secondNode = savedNodes[1];
  const u1 = unlockCircuitNodeInEconomy(bag, 'kazetsu', firstNode, false);
  const u2 = unlockCircuitNodeInEconomy(bag, 'kazetsu', secondNode, false);
  assert.equal(u1.ok, true);
  assert.equal(u2.ok, true);
  // Advisor must stay intact after unlocking
  assert.equal(bag.heroCircuits.kazetsu?.advisor?.savedStyleId, 'balanced');

  // Missing cost calculation matches unowned nodes
  const missing = computeBlueprintMissingCost(savedNodes, [firstNode, secondNode]);
  assert.equal(missing.ownedCount, 2);
  assert.equal(missing.missingCount, savedNodes.length - 2);
  assert.ok(missing.cores > 0 && missing.rubies > 0 && missing.souls > 0);

  // Next focus node points to the 3rd blueprint node
  const nextFocus = findNextBlueprintFocusNode(savedNodes, [firstNode], [firstNode, secondNode]);
  assert.equal(nextFocus?.nodeId, secondNode);
  assert.equal(nextFocus?.status, 'owned_unequipped');

  // Clear preset and switch preset slots -> advisor preserved
  assert.equal(editCircuitInEconomy(bag, 'kazetsu', 'clear', false).ok, true);
  assert.equal(bag.heroCircuits.kazetsu?.unlockedNodes.length, 0);
  assert.equal(bag.heroCircuits.kazetsu?.advisor?.savedStyleId, 'balanced');

  // Quick-apply replaces current slot cleanly with owned valid subset
  const quickRes = applyCircuitAdvisorOwnedNodesInEconomy(bag, 'kazetsu', 'saved', false);
  assert.equal(quickRes.ok, true);
  assert.equal(quickRes.appliedCount, 2);
  assert.deepEqual(
    computeQuickApplyOwnedNodes(savedNodes, [firstNode, secondNode]),
    [firstNode, secondNode]
  );
  assert.deepEqual(bag.heroCircuits.kazetsu?.unlockedNodes, [firstNode, secondNode]);
  assert.equal(getHeroOwnedCircuitNodes(bag.heroCircuits.kazetsu).length, 2);

  // Re-consulting charges 1,000 gold and preserves previously saved blueprint until user saves a new one
  const soulsBeforeReconsult = bag.souls + 1500;
  bag.souls = soulsBeforeReconsult;
  const consult2 = consultCircuitAdvisorInEconomy(bag, 'kazetsu', false);
  assert.equal(consult2.ok, true);
  assert.equal(bag.souls, soulsBeforeReconsult - CIRCUIT_ADVISOR_COST_SOULS);
  assert.equal(bag.heroCircuits.kazetsu?.advisor?.savedStyleId, 'balanced');
  assert.deepEqual(bag.heroCircuits.kazetsu?.advisor?.savedNodes, savedNodes);

  // Save/load normalization round-trip preserves advisor and keeps backward compatibility
  const normalized = normalizeSaveData({ ...bag, version: 2 });
  assert.equal(normalized.heroCircuits.kazetsu?.advisor?.savedStyleId, 'balanced');
  assert.deepEqual(normalized.heroCircuits.kazetsu?.advisor?.savedNodes, savedNodes);
  assert.equal(normalized.heroCircuits.kazetsu?.advisor?.lines.length, 3);
  assert.equal(getHeroOwnedCircuitNodes(normalized.heroCircuits.kazetsu).length, 2);

  // Old save without advisor remains cleanly compatible
  const legacySave = createDefaultSave();
  legacySave.heroCircuits = { kazetsu: { unlockedNodes: ['v_1'], resetCount: 0 } };
  const normLegacy = normalizeSaveData(legacySave);
  assert.equal(normLegacy.heroCircuits.kazetsu?.advisor, undefined);
  assert.deepEqual(normLegacy.heroCircuits.kazetsu?.unlockedNodes, ['v_1']);
});
