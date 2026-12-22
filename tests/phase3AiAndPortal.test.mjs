import assert from 'node:assert/strict';
import test from 'node:test';
import { PVE_BALANCE, DUEL_BOT_BALANCE, isPveEnemy } from '../src/game/features/pveBalance.ts';
import {
  STAGE_ENTRY_PORTAL_CONFIG,
  StageEntryPortalController,
  computePortalEntrySpawn,
  getEntryGateStyle,
} from '../src/game/features/stageEntryPortal.ts';
import {
  ELITE_AFFIX_META,
  SquadAiDirector,
  computeSquadTacticalDirective,
  shouldSpawnEliteForEncounter,
} from '../src/game/features/squadAiDirector.ts';

test('Phase 3 +20% AI enemy buff applies to PvE & Duel Bot only (never player or PvP)', () => {
  assert.equal(PVE_BALANCE.hp, 1.344);
  assert.equal(PVE_BALANCE.damage, 1.5);
  assert.equal(DUEL_BOT_BALANCE.damage, 1.344);
  assert.equal(DUEL_BOT_BALANCE.hp, 1.2);
  assert.equal(isPveEnemy({ isPlayer: true, isDummy: false, archetype: 'striker' }), false);
  assert.equal(isPveEnemy({ isPlayer: false, isDummy: false, archetype: 'duelist' }), false);
  assert.equal(isPveEnemy({ isPlayer: false, isDummy: false, archetype: 'shield' }), true);
});

test('Stage Entry Gate / Dimensional Portal spawns player left, holds enemy grace, and breaks early on engage', () => {
  assert.equal(getEntryGateStyle('crimson_moon'), 'temple_gate');
  assert.equal(getEntryGateStyle('sakura_ruins'), 'temple_gate');
  assert.equal(getEntryGateStyle('thunder_citadel'), 'tech_arch');
  assert.equal(getEntryGateStyle('obsidian_foundry'), 'tech_arch');
  assert.equal(getEntryGateStyle('astral_void_spire'), 'void_portal');
  assert.equal(getEntryGateStyle('map6'), 'void_portal');

  const classic = computePortalEntrySpawn({
    mapKey: 'crimson_moon',
    centerX: 2500,
    arenaLeft: 0,
    arenaRight: 5000,
    isExpansion: false,
  });
  assert.ok(classic.portalX < classic.landingX);
  assert.ok(classic.minEnemyX > classic.landingX + 250);

  const exp = computePortalEntrySpawn({
    mapKey: 'map6',
    centerX: 2750,
    arenaLeft: 0,
    arenaRight: 5500,
    isExpansion: true,
  });
  assert.equal(exp.portalX, 160);
  assert.equal(exp.minEnemyX, 680);

  const portal = new StageEntryPortalController();
  portal.activate('crimson_moon', classic.portalX, 560, 0xf97316, classic.landingX);
  assert.equal(portal.isWalkLocked(), true);
  assert.equal(portal.isEnemyAwarenessHeld(), true);

  portal.update(0.5, classic.landingX, 500, false);
  assert.equal(portal.isEnemyAwarenessHeld(), true);
  assert.equal(portal.canCancelWalk(), true);

  // Enemy entering engage range breaks grace immediately
  portal.update(0.05, classic.landingX, STAGE_ENTRY_PORTAL_CONFIG.engageDistancePx - 10, false);
  assert.equal(portal.isEnemyAwarenessHeld(), false);

  portal.update(STAGE_ENTRY_PORTAL_CONFIG.portalFadeSec, classic.landingX, 500, false);
  assert.equal(portal.active, false);
});

test('Squad AI coordinates Shield escort, Assassin flank bonus, and deterministic non-boss Elite affixes', () => {
  const caster = { id: 1, name: 'RANGER', archetype: 'ranger', x: 1400, y: 560, hp: 150, maxHp: 150, guardHp: 80, maxGuardHp: 80, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const shield = { id: 2, name: 'SHIELD', archetype: 'shield', x: 1320, y: 560, hp: 220, maxHp: 220, guardHp: 160, maxGuardHp: 160, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const assassin = { id: 3, name: 'ASSASSIN', archetype: 'assassin', x: 1180, y: 560, hp: 160, maxHp: 160, guardHp: 90, maxGuardHp: 90, isBoss: false, isDummy: false, killed: false, state: 'idle' };
  const boss = { id: 4, name: 'BOSS', archetype: 'boss_kurogane', x: 1500, y: 560, hp: 1200, maxHp: 1200, guardHp: 240, maxGuardHp: 240, isBoss: true, isDummy: false, killed: false, state: 'idle' };

  const shieldDir = computeSquadTacticalDirective(shield, [caster, shield, assassin], { x: 1220, y: 560 }, false);
  assert.equal(shieldDir.escortTargetX, 1290); // 110px toward player from caster
  assert.equal(shieldDir.guardBoost, true);

  const assaNormal = computeSquadTacticalDirective(assassin, [caster, shield, assassin], { x: 900, y: 560 }, false);
  const assaPunish = computeSquadTacticalDirective(assassin, [caster, shield, assassin], { x: 900, y: 560 }, true);
  assert.ok(assaPunish.flankBonusMult > assaNormal.flankBonusMult);

  assert.equal(shouldSpawnEliteForEncounter({ mode: 'training', stageOrWave: 10, isHardcore: true, enemyCount: 3 }), false);
  assert.equal(shouldSpawnEliteForEncounter({ mode: 'campaign', stageOrWave: 1, isHardcore: false, enemyCount: 3 }), false);
  assert.equal(shouldSpawnEliteForEncounter({ mode: 'campaign', stageOrWave: 1, isHardcore: true, enemyCount: 3 }), true);
  assert.equal(shouldSpawnEliteForEncounter({ mode: 'campaign', stageOrWave: 4, isHardcore: false, enemyCount: 3 }), true);

  const director = new SquadAiDirector();
  const eliteId = director.assignEliteToSquad([caster, shield, boss], 'campaign', 4, false);
  assert.ok(eliteId !== null && eliteId !== boss.id);
  const affix = director.getEliteAffix(eliteId);
  assert.ok(affix && ELITE_AFFIX_META[affix]);
  assert.ok(director.getEliteAtkMult(eliteId) > 1);
  assert.equal(director.isElite(boss.id), false);
});
