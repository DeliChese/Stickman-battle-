import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { CHARACTER_LIST } from '../src/game/classes.ts';
import { HERO_ACTION_REGISTRY } from '../src/game/heroes/actions/heroActionRegistry.ts';
import {
  buildActiveHeroHud,
  HudMetaSliceCache,
  REGISTERED_HERO_HUD_IDS,
} from '../src/game/features/heroHudRegistry.ts';
import {
  BOSS_CC_SLOW_RATIO,
  BOSS_MARK_SCALE,
  CLASSIC_ARMOR_K,
  EXPANSION_ARMOR_K,
  evaluateEnemyPoiseResistance,
  resolveArmorPenetrationDamage,
  resolveBossControlEffect,
  resolveLethalRevivalOutcome,
  resolvePlayerIncomingMitigation,
} from '../src/game/features/combatDamageResolver.ts';
import {
  applyHeroLoadoutToEconomy,
  buyShopGearInEconomy,
  forgeCircuitCoreInEconomy,
  fuseHeroShardsInEconomy,
  salvageGearInEconomy,
  unlockCircuitNodeInEconomy,
  upgradeHeroLevelInEconomy,
} from '../src/game/features/progressionEconomyService.ts';
import { GEAR_CATALOG_LIST } from '../src/game/features/gearCatalog.ts';
import { CIRCUIT_NODES } from '../src/game/features/heroCircuitGrid.ts';
import { createDefaultSave } from '../src/game/features/relicsAndSave.ts';
import {
  computeRoninQCancelRefund,
  DEFAULT_DENRAI_MAX_AMMO,
  hasAnyActiveLegacyWave0State,
  resetLegacyWave0HeroState,
} from '../src/game/features/legacyHeroReset.ts';
import {
  advanceHudEmitThrottle,
  HUD_EMIT_INTERVAL_DEFAULT_SEC,
  HUD_EMIT_INTERVAL_PVP_SEC,
  isValidSimulationPhaseOrder,
  resolveHudEmitInterval,
  runOrderedSimulationPhases,
  SIMULATION_PIPELINE_PHASES,
} from '../src/game/features/simulationPipeline.ts';

const ROOT = process.cwd();

function makePoisonReaders(allowedHeroId, override) {
  const readers = {};
  for (const id of REGISTERED_HERO_HUD_IDS) {
    readers[id] = () => {
      if (id !== allowedHeroId) {
        throw new Error(`Lazy HUD reader violated isolation: unexpectedly invoked "${id}" while "${allowedHeroId}" is active`);
      }
      return override();
    };
  }
  return readers;
}

function makeBaseFrame(characterId) {
  return {
    characterId,
    accentHex: '#38bdf8',
    comboStep: 0,
    isAirborne: false,
    attackCooldown: 0,
    ultReady: true,
    combatResolveTimer: 0,
    combatResolveCooldown: 0,
    silencedByKohanoRemaining: 0,
  };
}

function makeEconomyBagFromDefaultSave() {
  const save = createDefaultSave();
  return {
    souls: 50000,
    emeralds: 5000,
    circuitCores: 20,
    crimsonRubies: 20,
    circuitForges: 0,
    inventory: {
      gear: { ...save.inventory.gear },
      runes: { ...save.inventory.runes },
    },
    heroLoadouts: { ...save.heroLoadouts },
    circuitLibrary: [...(save.circuitLibrary ?? [])],
    heroCircuits: { ...(save.heroCircuits ?? {}) },
    heroLevels: { ...save.heroLevels },
    heroCopies: { ...save.heroCopies },
    heroShards: { ...save.heroShards },
    heroGachaPity: { ...save.heroGachaPity },
    emeraldGachaPity: { ...save.emeraldGachaPity },
    gachaPity: { ...save.gachaPity },
    shopRotation: {
      gearIds: [...save.shopRotation.gearIds],
      runeIds: [...save.shopRotation.runeIds],
      refreshCount: save.shopRotation.refreshCount,
    },
  };
}

// ============================================================================
// 1. HUD Boundary, Lazy Active-Hero Registry & Meta Slice Caching
// ============================================================================

test('HERO_HUD_ADAPTERS registers 100% of all 27 playable heroes in CHARACTER_LIST', () => {
  const playableIds = CHARACTER_LIST.filter((c) => c.playable).map((c) => c.id).sort();
  const registeredIds = [...REGISTERED_HERO_HUD_IDS].sort();
  assert.equal(playableIds.length, 27);
  assert.deepEqual(registeredIds, playableIds);
});

test('HERO_ACTION_REGISTRY registers 100% of all 27 playable heroes in CHARACTER_LIST', () => {
  const playableIds = CHARACTER_LIST.filter((c) => c.playable).map((c) => c.id).sort();
  const actionIds = Object.keys(HERO_ACTION_REGISTRY).sort();
  assert.equal(playableIds.length, 27);
  assert.deepEqual(actionIds, playableIds);
});

test('buildActiveHeroHud executes strictly lazily (only active hero reader is called)', () => {
  let kazetsuCalls = 0;
  const readers = makePoisonReaders('kazetsu', () => {
    kazetsuCalls += 1;
    return {
      kazetsuWind: 60,
      kazetsuWindPrimedTimer: 2.5,
      kazetsuStormActive: false,
      kazetsuPostQSpeedTimer: 0,
    };
  });

  const res = buildActiveHeroHud(makeBaseFrame('kazetsu'), readers);
  assert.equal(kazetsuCalls, 1);
  assert.ok(res.statusPills.some((p) => p.characterId === 'kazetsu'));
  assert.equal(res.skillHint.hudThemeVariant, 'default');
});

test('buildActiveHeroHud preserves Moutte aim pill, Son Lam pills, and ChinD aberrant theme variant', () => {
  // Moutte aim pill
  const moutteRes = buildActiveHeroHud(
    makeBaseFrame('moutte'),
    makePoisonReaders('moutte', () => ({ aiming: true, aimRemaining: 3.4, lockRemaining: 1.2 }))
  );
  assert.equal(moutteRes.statusPills[0]?.id, 'moutte.aim');
  assert.match(moutteRes.statusPills[0]?.value ?? '', /1\.2s/);

  // Aodawa Son Lam pill + aiming hint
  const aodawaRes = buildActiveHeroHud(
    makeBaseFrame('aodawa'),
    makePoisonReaders('aodawa', () => ({
      pill: {
        id: 'sonlam.aodawa',
        characterId: 'aodawa',
        kind: 'meter',
        label: 'Ao Đá',
        value: '2/3',
        tone: 'resource',
        icon: 'shield',
        priority: 30,
      },
      aodawaAimingQ: true,
    }))
  );
  assert.equal(aodawaRes.statusPills[0]?.id, 'sonlam.aodawa');

  // ChinD aberrant theme variant decouples React from hardcoded pill ID checks
  const chindAberrant = buildActiveHeroHud(
    makeBaseFrame('chind'),
    makePoisonReaders('chind', () => ({
      chindAberrationActive: true,
      chindAimingE: false,
      chindAimTimer: 0,
      chindSubstituteTimer: 0,
      chindBlossomPetals: 3,
      chindNearbyPetals: 2,
      chindPetalRecallActive: false,
      chindSwordMode: false,
      chindGrabCooldown: 0,
      chindBleedMarksMax: 2,
      chindWeakenedEnemies: 1,
    }))
  );
  assert.equal(chindAberrant.skillHint.hudThemeVariant, 'aberrant');

  const chindNormal = buildActiveHeroHud(
    makeBaseFrame('chind'),
    makePoisonReaders('chind', () => ({
      chindAberrationActive: false,
      chindAimingE: false,
      chindAimTimer: 0,
      chindSubstituteTimer: 0,
      chindBlossomPetals: 0,
      chindNearbyPetals: 0,
      chindPetalRecallActive: false,
      chindSwordMode: false,
      chindGrabCooldown: 0,
      chindBleedMarksMax: 0,
      chindWeakenedEnemies: 0,
    }))
  );
  assert.equal(chindNormal.skillHint.hudThemeVariant, 'default');
});

test('HudMetaSliceCache preserves exact object references on clean ticks and increments metaRevision on dirty', () => {
  const cache = new HudMetaSliceCache();
  let readCount = 0;
  const bag = makeEconomyBagFromDefaultSave();
  const readRaw = () => {
    readCount += 1;
    return {
      heroLoadouts: bag.heroLoadouts,
      circuitLibrary: bag.circuitLibrary,
      heroCircuits: bag.heroCircuits,
      heroLevels: bag.heroLevels,
      heroCopies: bag.heroCopies,
      heroShards: bag.heroShards,
      heroGachaPity: bag.heroGachaPity,
      emeraldGachaPity: bag.emeraldGachaPity,
      inventory: bag.inventory,
      gachaPity: bag.gachaPity,
      shopRotation: bag.shopRotation,
      campaignProgress: { unlockedStage: 1, clearedStages: {}, hardcoreUnlocked: false, hardcoreClearedStages: {} },
      expansionProgress: { unlockedMaps: [], clearedStages: {} },
      bestiaryProgress: { encountered: {}, defeated: {} },
    };
  };

  const first = cache.getSnapshot(readRaw);
  const second = cache.getSnapshot(readRaw);
  assert.equal(readCount, 1);
  assert.strictEqual(first, second);
  assert.strictEqual(first.inventory, second.inventory);
  assert.equal(first.metaRevision, 1);

  cache.markDirty();
  const third = cache.getSnapshot(readRaw);
  assert.equal(readCount, 2);
  assert.notStrictEqual(third, first);
  assert.equal(third.metaRevision, 2);
});

test('Architectural guardrail: HudSnapshot drops dead flat fields & App.tsx delegates lobby and aberrant theme cleanly', () => {
  const typesSrc = fs.readFileSync(path.join(ROOT, 'src/game/types.ts'), 'utf8');
  const hudStart = typesSrc.indexOf('export interface HudSnapshot');
  const hudEnd = typesSrc.indexOf('\n}', hudStart);
  const hudBlock = typesSrc.slice(hudStart, hudEnd);

  for (const deadField of [
    'resolveActiveTimer',
    'resolveCooldown',
    'mouttePinned',
    'mouttePinTimeLeft',
    'moutteSkin',
  ]) {
    assert.equal(
      hudBlock.includes(`${deadField}:`),
      false,
      `Dead legacy flat field "${deadField}" must not exist on HudSnapshot`
    );
  }
  assert.ok(hudBlock.includes('metaRevision: number;'), 'HudSnapshot must expose metaRevision');

  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
  assert.equal(appSrc.includes("'chind.aberrant'"), false, 'App.tsx must use skillHint.hudThemeVariant instead of hardcoded chind.aberrant check');
  assert.ok(appSrc.includes('<LobbyStageView'), 'App.tsx must render memoized LobbyStageView');
});

// ============================================================================
// 2. Pure Combat Damage Resolver & Studio Combat Invariants
// ============================================================================

test('resolveArmorPenetrationDamage preserves classic (K=100), expansion (K=200), and 85% cap parity', () => {
  assert.equal(resolveArmorPenetrationDamage(100, 0, 0.5, CLASSIC_ARMOR_K), 100);
  // 100 armor with K=100 -> base mit 0.5; 50% pen -> 50 armor -> mit 100/150 = 0.6667 -> 100 * (0.6667/0.5) = 133
  assert.equal(resolveArmorPenetrationDamage(100, 100, 0.5, CLASSIC_ARMOR_K), 133);
  // Expansion K=200: 200 armor -> base mit 0.5; 50% pen -> 100 armor -> mit 200/300 -> 133
  assert.equal(resolveArmorPenetrationDamage(100, 200, 0.5, EXPANSION_ARMOR_K), 133);
  // Penetration above 85% clamps to 85%
  assert.equal(
    resolveArmorPenetrationDamage(100, 100, 1.0, CLASSIC_ARMOR_K),
    resolveArmorPenetrationDamage(100, 100, 0.85, CLASSIC_ARMOR_K)
  );
});

test('resolvePlayerIncomingMitigation enforces deterministic DR order, arena modifiers, shield absorption, and piercesArmor bypass', () => {
  const normal = resolvePlayerIncomingMitigation({
    rawDamage: 200,
    effectiveArmor: 100, // 200 * 0.5 = 100
    piercesArmor: false,
    roninDmgResistActive: true, // 100 * 0.8 = 80
    alkoneBloodRageActive: true, // 80 * 0.7 = 56
    kazetsuStormReduced: false,
    tfuneonDmgMult: 1,
    playingPhase: true,
    cursedIncomingMult: 1,
    activeModifier: 'blood_moon', // 56 * 1.25 = 70
    currentShield: 30,
  });
  assert.equal(normal.mitigatedDamage, 70);
  assert.equal(normal.shieldAbsorbed, 30);
  assert.equal(normal.hpDamageBeforeResolve, 40);
  assert.equal(normal.remainingShield, 0);
  assert.equal(normal.alkoneReduced, true);

  const trueDmg = resolvePlayerIncomingMitigation({
    rawDamage: 120,
    effectiveArmor: 300,
    piercesArmor: true,
    roninDmgResistActive: true,
    alkoneBloodRageActive: true,
    kazetsuStormReduced: false,
    tfuneonDmgMult: 0.5,
    playingPhase: false,
    cursedIncomingMult: 1,
    activeModifier: null,
    currentShield: 500,
  });
  assert.equal(trueDmg.mitigatedDamage, 120);
  assert.equal(trueDmg.shieldAbsorbed, 0);
  assert.equal(trueDmg.hpDamageBeforeResolve, 120);
  assert.equal(trueDmg.remainingShield, 500);
  assert.equal(trueDmg.alkoneReduced, false);
});

test('resolveBossControlEffect enforces Boss CC immunity -> 25% slow and bossMarkScale = 0.7', () => {
  const bossCc = resolveBossControlEffect({
    isBoss: true,
    requestedStunSec: 1.8,
    requestedRootSec: 1.5,
    requestedPull: true,
    requestedKnockup: true,
    markBurstDamage: 100,
  });
  assert.equal(bossCc.stunSec, 0);
  assert.equal(bossCc.rootSec, 0);
  assert.equal(bossCc.applyPull, false);
  assert.equal(bossCc.applyKnockup, false);
  assert.equal(bossCc.slowRatio, BOSS_CC_SLOW_RATIO);
  assert.equal(bossCc.slowSec, 1.8);
  assert.equal(bossCc.convertedHardCcToSlow, true);
  assert.equal(bossCc.resolvedMarkBurstDamage, Math.round(100 * BOSS_MARK_SCALE));

  const mobCc = resolveBossControlEffect({
    isBoss: false,
    requestedStunSec: 1.2,
    requestedPull: true,
    markBurstDamage: 100,
  });
  assert.equal(mobCc.stunSec, 1.2);
  assert.equal(mobCc.applyPull, true);
  assert.equal(mobCc.convertedHardCcToSlow, false);
  assert.equal(mobCc.resolvedMarkBurstDamage, 100);
});

test('evaluateEnemyPoiseResistance preserves lazy RNG call count for PvP determinism and 4th-hit flinch guarantee', () => {
  let rngCalls = 0;
  const rng = () => {
    rngCalls += 1;
    return 0.01;
  };

  // Rocket punch on boss short-circuits without consuming RNG
  assert.equal(
    evaluateEnemyPoiseResistance({
      targetIsPlayer: false,
      targetIsDummy: false,
      targetIsBoss: true,
      targetArchetype: 'boss',
      targetHp: 500,
      targetState: 'idle',
      targetStaggerTimer: 0,
      consecutiveHitsTaken: 1,
      isHeavy: false,
      fromGuardBreak: false,
      isCounterCrit: false,
      isRocketPunchOnBoss: true,
      isStageEnemy: true,
      nextRandom: rng,
    }),
    true
  );
  assert.equal(rngCalls, 0);

  // Heavy + counterCrit on non-stage enemy consumes zero RNG and flinches
  assert.equal(
    evaluateEnemyPoiseResistance({
      targetIsPlayer: false,
      targetIsDummy: false,
      targetIsBoss: false,
      targetArchetype: 'melee',
      targetHp: 100,
      targetState: 'idle',
      targetStaggerTimer: 0,
      consecutiveHitsTaken: 2,
      isHeavy: true,
      fromGuardBreak: false,
      isCounterCrit: true,
      isRocketPunchOnBoss: false,
      isStageEnemy: false,
      nextRandom: rng,
    }),
    false
  );
  assert.equal(rngCalls, 0);

  // 4th consecutive light hit bypasses base poise check (guaranteed flinch on non-stage enemy)
  assert.equal(
    evaluateEnemyPoiseResistance({
      targetIsPlayer: false,
      targetIsDummy: false,
      targetIsBoss: false,
      targetArchetype: 'melee',
      targetHp: 100,
      targetState: 'idle',
      targetStaggerTimer: 0,
      consecutiveHitsTaken: 4,
      isHeavy: false,
      fromGuardBreak: false,
      isCounterCrit: false,
      isRocketPunchOnBoss: false,
      isStageEnemy: false,
      nextRandom: rng,
    }),
    false
  );
  assert.equal(rngCalls, 0);
});

test('resolveLethalRevivalOutcome protects Training Dummy from Bestiary unlock and enforces Void Tower revivalBlocked', () => {
  const dummyHit = resolveLethalRevivalOutcome({
    isDummy: true,
    currentHp: 50,
    incomingDamage: 99999,
    hasRevivalSource: false,
  });
  assert.equal(dummyHit.nextHp, 1);
  assert.equal(dummyHit.killed, false);
  assert.equal(dummyHit.allowBestiaryKillRecord, false);

  const voidBlocked = resolveLethalRevivalOutcome({
    isDummy: false,
    currentHp: 50,
    incomingDamage: 120,
    revivalBlocked: true,
    hasRevivalSource: true,
  });
  assert.equal(voidBlocked.killed, true);
  assert.equal(voidBlocked.revived, false);
  assert.equal(voidBlocked.nextHp, 0);

  const normalRevive = resolveLethalRevivalOutcome({
    isDummy: false,
    currentHp: 50,
    incomingDamage: 120,
    revivalBlocked: false,
    hasRevivalSource: true,
  });
  assert.equal(normalRevive.killed, false);
  assert.equal(normalRevive.revived, true);
  assert.equal(normalRevive.nextHp, 1);
});

// ============================================================================
// 3. Headless Progression & Economy Service
// ============================================================================

test('ProgressionEconomyService enforces shop rainbow block, equipped salvage protection, circuit combat lock, and hero progression', () => {
  const bag = makeEconomyBagFromDefaultSave();

  // Rainbow gear cannot be directly bought from shop
  const rainbowItem = GEAR_CATALOG_LIST.find((g) => g.rarity === 'rainbow');
  const normalItem = GEAR_CATALOG_LIST.find(
    (g) => g.rarity !== 'rainbow' && g.buyCost > 0 && !(bag.inventory.gear[g.id] > 0)
  );
  assert.ok(rainbowItem && normalItem);

  const soulsBefore = bag.souls;
  assert.equal(buyShopGearInEconomy(bag, rainbowItem.id), false);
  assert.equal(bag.souls, soulsBefore);

  // Buying valid gear deducts exact buyCost and increments inventory (0 -> 1)
  assert.equal(buyShopGearInEconomy(bag, normalItem.id), true);
  assert.equal(bag.souls, soulsBefore - normalItem.buyCost);
  assert.equal(bag.inventory.gear[normalItem.id], 1);

  // Equip the single copy onto ronin -> salvage MUST protect it (return 0)
  const loadout = {
    slots: { weapon: null, armor: null, mobility: null, core: null },
    runes: { crimson: null, azure: null, amber: null },
  };
  loadout.slots[normalItem.slot] = normalItem.id;
  applyHeroLoadoutToEconomy(bag, 'ronin', loadout);
  assert.equal(salvageGearInEconomy(bag, normalItem.id, 1), 0);
  assert.equal(bag.inventory.gear[normalItem.id], 1);

  // Circuit unlock: blocked during combat; charges independently per hero (same framework, separate progress)
  const rootNode = CIRCUIT_NODES.find((n) => n.id === 'v_1');
  assert.ok(rootNode);
  const blocked = unlockCircuitNodeInEconomy(bag, 'ronin', rootNode.id, true);
  assert.equal(blocked.ok, false);

  const coresBefore = bag.circuitCores;
  const unlockFirst = unlockCircuitNodeInEconomy(bag, 'ronin', rootNode.id, false);
  assert.equal(unlockFirst.ok, true);
  assert.equal(bag.circuitCores, coresBefore - rootNode.cost.cores);
  assert.ok(bag.heroCircuits.ronin?.ownedNodes?.includes(rootNode.id));
  assert.equal(bag.heroCircuits.alkone?.ownedNodes?.includes(rootNode.id) ?? false, false);

  const coresAfterFirst = bag.circuitCores;
  const unlockSecondHero = unlockCircuitNodeInEconomy(bag, 'alkone', rootNode.id, false);
  assert.equal(unlockSecondHero.ok, true);
  assert.equal(
    bag.circuitCores,
    coresAfterFirst - rootNode.cost.cores,
    'Unlocking a circuit node on another hero must charge independently per hero'
  );

  // Circuit core forge increments cores and forge counter
  const forgesBefore = bag.circuitForges;
  const forgeRes = forgeCircuitCoreInEconomy(bag);
  assert.equal(forgeRes.ok, true);
  assert.equal(bag.circuitForges, forgesBefore + 1);

  // Shard fusion (40 shards -> unlock unowned hero at Lv.1; next 40 shards -> spare copy -> Lv.2 upgrade)
  bag.heroShards.ronin = 85;
  const fuseUnlock = fuseHeroShardsInEconomy(bag, 'ronin');
  assert.equal(fuseUnlock.ok, true);
  assert.equal(fuseUnlock.isNew, true);
  assert.equal(bag.heroLevels.ronin, 1);
  assert.equal(bag.heroShards.ronin, 45);

  const fuseCopy = fuseHeroShardsInEconomy(bag, 'ronin');
  assert.equal(fuseCopy.ok, true);
  assert.equal(fuseCopy.addedSpareCopy, true);
  assert.equal(bag.heroShards.ronin, 5);
  assert.equal(bag.heroCopies.ronin, 1);

  const upRes = upgradeHeroLevelInEconomy(bag, 'ronin');
  assert.equal(upRes.ok, true);
  assert.equal(bag.heroLevels.ronin, 2);
});

// ============================================================================
// 4. Legacy Wave-0 Hero Reset & Deterministic Simulation Pipeline
// ============================================================================

test('resetLegacyWave0HeroState clears 100% of all 5 Wave-0 heroes state with zero leakage', () => {
  const dirty = {
    roninConnected: true,
    roninDmgResistTimer: 2.5,
    roninSwordIntent: 4,
    roninAimingQTimer: 5.0,
    roninQSwordsFired: true,
    roninQAimTarget: { x: 400, y: 120 },
    roninQPostFireTimer: 0.9,
    roninSpeedBoostTimer: 1.5,
    alkoneBloodEdgeTimer: 3.0,
    alkoneBloodRageTimer: 8.0,
    alkoneBloodRageElapsed: 4.0,
    alkoneRageStacks: 5,
    alkoneUltConnected: true,
    alkoneDaggersCollected: 3,
    alkonePrimedStabTimer: 2.0,
    alkoneEyeFlashTimer: 0.4,
    alkoneBasicStrikes: 4,
    alkoneOverheatPending: true,
    alkoneBlinkCooldown: 1.2,
    denraiFocusTimer: 6.0,
    denraiRetreatAcc: 1.4,
    denraiAmmo: 1,
    denraiReloadTimer: 0.8,
    denraiStealthTimer: 2.0,
    denraiHatGlintTimer: 0.5,
    denraiAimHoldTimer: 1.1,
    highNoonSunsetAlpha: 0.8,
    highNoonDiagonalSlash: 0.6,
    chindAimTimer: 2.2,
    chindRadarPhase: 1.7,
    chindLockedAngle: 0.45,
    chindFireChainTimer: 0.9,
    chindFireEndX: 600,
    chindFireEndY: 220,
    chindSubstituteTimer: 15.0,
    chindGrabCooldown: 2.5,
    chindGrabbedEnemy: { id: 99 },
    chindLobbyAutoFireE: true,
    chindPetalSlashPendingRetreat: true,
    chindPetalSlashHitAny: true,
    chindBlossomDash: { startX: 0, startY: 0, destX: 100, destY: 0, timer: 0.1, duration: 0.2 },
    chindPetalRecallActive: true,
    aetherBeamTimer: 1.4,
    aetherBeamAngle: 0.9,
    aetherBeamTickAcc: 0.1,
    aetherBeamHitIds: new Set([1, 2, 3]),
    aetherBeamBurstDone: true,
    aetherStormTimer: 5.5,
    aetherStormStrikeAcc: 0.4,
    aetherStormCloudAlpha: 0.9,
  };

  assert.equal(hasAnyActiveLegacyWave0State(dirty), true);
  resetLegacyWave0HeroState(dirty, DEFAULT_DENRAI_MAX_AMMO);
  assert.equal(hasAnyActiveLegacyWave0State(dirty), false);
  assert.equal(dirty.denraiAmmo, 6);
  assert.equal(dirty.aetherBeamHitIds.size, 0);
});

test('computeRoninQCancelRefund enforces 90% refund with 0.5s floor', () => {
  assert.equal(computeRoninQCancelRefund(8.0), 0.8);
  assert.equal(computeRoninQCancelRefund(3.0), 0.5);
});

test('SimulationPipeline enforces deterministic phase ordering, secondary suppression, and HUD throttle cadence', () => {
  const order = [];
  const handlers = {};
  for (const phase of SIMULATION_PIPELINE_PHASES) {
    handlers[phase] = () => order.push(phase);
  }

  const executedPrimary = runOrderedSimulationPhases(handlers, { isSecondary: false, draw: true });
  assert.deepEqual(executedPrimary, [...SIMULATION_PIPELINE_PHASES]);
  assert.deepEqual(order, [...SIMULATION_PIPELINE_PHASES]);
  assert.equal(isValidSimulationPhaseOrder(executedPrimary), true);
  assert.equal(isValidSimulationPhaseOrder(['render_and_vfx', 'physics_and_terrain']), false);

  // Secondary PvP engine must never run throttled_hud_emit
  const executedSecondary = runOrderedSimulationPhases(handlers, { isSecondary: true, draw: true });
  assert.equal(executedSecondary.includes('throttled_hud_emit'), false);

  // Headless catch-up step (draw = false) must not emit HUD
  const executedNoDraw = runOrderedSimulationPhases(handlers, { isSecondary: false, draw: false });
  assert.equal(executedNoDraw.includes('throttled_hud_emit'), false);

  // HUD throttle cadence parity: 20Hz PvE (0.05s), 12.5Hz PvP LAN (0.08s), silent on secondary
  assert.equal(resolveHudEmitInterval('campaign'), HUD_EMIT_INTERVAL_DEFAULT_SEC);
  assert.equal(resolveHudEmitInterval('pvp_local'), HUD_EMIT_INTERVAL_PVP_SEC);
  assert.deepEqual(advanceHudEmitThrottle(0.04, 0.016, 'campaign', true, false), {
    nextAccumulator: 0,
    shouldEmit: true,
  });
  assert.deepEqual(advanceHudEmitThrottle(0.04, 0.016, 'pvp_local', true, false), {
    nextAccumulator: 0.056,
    shouldEmit: false,
  });
  assert.deepEqual(advanceHudEmitThrottle(0.09, 0.016, 'campaign', true, true), {
    nextAccumulator: 0.09,
    shouldEmit: false,
  });
});
