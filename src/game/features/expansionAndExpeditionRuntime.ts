import type { StickmanGameEngine } from '../engine';
import type { ExpansionMapId, DifficultyMode, ExpansionVictorySummary } from '../../types/mapExpansion';
import { isExpansionStageUnlocked, EXPANSION_MAP_BY_ID, getExpansionStageKey } from '../../config/balanceRules';
import { clampWideMapEntityX } from './wideMapCamera';
import { compareStyleGrades, FinisherCandidate } from './styleAndFinisher';
import { isHardcoreMilestoneStage, rollHardcoreMilestoneReward, applyHardcoreMilestoneRewardToState, rollNormalExpansionClearReward, applyNormalRewardToState, rollBossGearDrop, resolvePileraExpansionStageReward, applyPileraExpansionStageRewardToState } from './rewardSystem';
import { COOP_COMBAT_CONFIG } from './coopCombatSync';
import { PVE_BALANCE } from './pveBalance';
import { computeSpecializationMaterialDrop, isSpecializationMaterialUnlocked } from './heroCircuitGrid';
import { ARENA_CENTER_X, ENEMY_STRIKER_PALETTE, BOSS_PALETTE, ENEMY_ASSASSIN_PALETTE } from '../engineTypes';
import { sound } from '../audio';
import { type EnemyTraitUpdateContext, type EnemyTraitEntity, getDefaultTraitsForArchetype } from './enemyTraits';
import { killEntityTweens, type TriggerZoneDefinition } from './triggerZoneSpawner';
import { BESTIARY_CATALOG, NECRO_SUMMONER_PALETTE, CRYOMANCER_ENEMY_PALETTE, BERSERKER_ENEMY_PALETTE, CHRONO_WARDEN_PALETTE } from './bestiaryCatalog';
import { computeCursedBoonMods, ARENA_MODIFIERS } from './expeditionMode';
import { rollRelicChoices } from './relicsAndSave';
import { ExpeditionNodeView, EnemyArchetype } from '../types';
import { computeStageTerrainSeed, expansionSeed } from './terrainGenerator';
import { EXPEDITION_HAZARD_COMBOS } from './expeditionMutations';
import { ECLIPSE_BOSS_PROFILE, BOSS_PROFILES, SHIELD_ENEMY_PALETTE, RANGER_ENEMY_PALETTE } from './enemiesAndBosses';
import { generateBossLoadout } from './gearEngine';
import { campaignEnemyKey } from './campaignJourney';
import { setupCampaignJourney } from './campaignJourneyRuntime';
import { rollCelestialStoneDrop } from './celestialGate';

export function expRt_activateExpansionStage(eng: StickmanGameEngine, mapId: ExpansionMapId, stage: number, mode?: DifficultyMode) : void {

  if (!eng.coopBypassUnlock && !isExpansionStageUnlocked(eng.campaignProgress, eng.expansionProgress, mapId, stage, eng.celestialGate.gateOpened)) return;
  const config = EXPANSION_MAP_BY_ID[mapId];
  const effectiveMode = mode ?? eng.expansionProgress.selectedDifficultyMode;
  eng.paused = false;
  eng.activeExpansionMap = config;
  eng.activeExpansionStage = stage;
  eng.activeExpansionMode = effectiveMode;
  // Nine digits, directly reusable in the seed field. Never borrow the previous theme.
  eng.campaignCustomSeed ??= 100000000 + Math.floor(Math.random() * 900000000);
  eng.arena.setExpansionBackdrop(mapId, expansionSeed(eng.campaignCustomSeed, `sky/${mapId}/${stage}`));
  eng.expansionVictory = null;
  const viewportWidth = eng.app?.screen.width ?? 1280;
  const startX = clampWideMapEntityX(240, config.worldWidth);
  if (eng.player) {
    eng.player.x = startX;
  }
  eng.wideMapCamera.activate(config, startX, viewportWidth);
  eng.terrain.clear();
  eng.syncArenaFloorAndVoidState(true);
  eng.triggerZones.setup(config, stage, effectiveMode);
  eng.hazardManager.setup(config, eng.arena.groundY);
  eng.mapPhysics.setup(config.id, eng.arena.groundY, 0, config.worldWidth, config.worldWidth * 0.5);
  eng.configureBattleArenaGeometry(config.id, true);
  eng.triggerPvEPortalEntry(config.id, true);
  setupCampaignJourney(eng);
  eng.lastHazardAlert = { active: false, label: null, type: null, countdownSec: 0 };
  eng.lastToxicCloudPlayerFlag = false;
  if (config.aiPacing === 'TACTICAL_SLOW') {
    eng.tacticalAi.activate(config.maxSimultaneousAttackers);
  } else {
    eng.tacticalAi.dispose();
  }
}

export function expRt_resolveExpansionStageVictory(eng: StickmanGameEngine, mapId: ExpansionMapId, stage: number, mode: DifficultyMode) : ExpansionVictorySummary {

  const config = EXPANSION_MAP_BY_ID[mapId];
  const key = getExpansionStageKey(mapId, mode);
  const prevCleared = eng.expansionProgress[key] ?? 0;
  const isFirstClear = stage > prevCleared;
  if (isFirstClear) {
    eng.expansionProgress = {
      ...eng.expansionProgress,
      [key]: stage,
    };
  }
  const unlockedNextStage = isExpansionStageUnlocked(eng.campaignProgress, eng.expansionProgress, mapId, stage + 1, eng.celestialGate.gateOpened)
    ? stage + 1 : null;

  if (compareStyleGrades(eng.styleFinisher.peakGrade, eng.highestStyleRank) > 0) {
    eng.highestStyleRank = eng.styleFinisher.peakGrade;
  }

  const rewardState = {
    souls: eng.souls,
    emeralds: eng.emeralds,
    heroLevels: eng.heroLevels,
    heroCopies: eng.heroCopies,
    heroShards: eng.heroShards,
    inventory: eng.inventory,
  };

  let summary: ExpansionVictorySummary;
  if (mode === 'HARDCORE' && isHardcoreMilestoneStage(stage)) {
    const milestone = rollHardcoreMilestoneReward(mapId, stage, {
      heroLevels: eng.heroLevels,
      heroCopies: eng.heroCopies,
    });
    applyHardcoreMilestoneRewardToState(rewardState, milestone);
    eng.souls = rewardState.souls;
    eng.emeralds = rewardState.emeralds;
    const coopExpBonusMult = eng.coopCombat?.active ? COOP_COMBAT_CONFIG.soulsBonusMult : 1;
    const extraMilestoneSouls = Math.round(
      milestone.soulsEarned * (PVE_BALANCE.nonPvpSoulsMult * coopExpBonusMult - 1)
    );
    if (extraMilestoneSouls > 0) eng.souls += extraMilestoneSouls;
    const totalMilestoneSouls = milestone.soulsEarned + extraMilestoneSouls;
    const bossGear = stage >= 20 ? rollBossGearDrop(mapId, 'HARDCORE') : null;
    if (bossGear) {
      eng.inventory.gear[bossGear.gearId] = (eng.inventory.gear[bossGear.gearId] ?? 0) + 1;
    }
    summary = {
      mapId,
      stage,
      mode,
      peakStyle: eng.styleFinisher.peakGrade,
      isFirstClear,
      unlockedNextStage,
      soulsEarned: totalMilestoneSouls,
      emeraldsEarned: milestone.emeraldsEarned,
      gearDrop: bossGear,
      milestoneReward: milestone,
      duplicateMessageVi: milestone.duplicateMessageVi ?? null,
    };
  } else {
    const normalReward = rollNormalExpansionClearReward(mapId, stage, mode);
    applyNormalRewardToState(rewardState, normalReward);
    eng.souls = rewardState.souls;
    eng.emeralds = rewardState.emeralds;
    const extraCoopExpSouls = eng.coopCombat?.active
      ? Math.round(normalReward.soulsEarned * (COOP_COMBAT_CONFIG.soulsBonusMult - 1))
      : 0;
    if (extraCoopExpSouls > 0) eng.souls += extraCoopExpSouls;
    summary = {
      mapId,
      stage,
      mode,
      peakStyle: eng.styleFinisher.peakGrade,
      isFirstClear,
      unlockedNextStage,
      soulsEarned: normalReward.soulsEarned + extraCoopExpSouls,
      emeraldsEarned: 0,
      gearDrop: normalReward.gearDrop,
      milestoneReward: null,
      duplicateMessageVi: null,
    };
  }

  const pileraReward = resolvePileraExpansionStageReward(stage, mode, isFirstClear, {
    heroLevels: eng.heroLevels,
    heroCopies: eng.heroCopies,
  });
  if (pileraReward) {
    const pileraBag = {
      souls: eng.souls,
      emeralds: eng.emeralds,
      heroLevels: eng.heroLevels,
      heroCopies: eng.heroCopies,
      heroShards: eng.heroShards,
      inventory: eng.inventory,
    };
    applyPileraExpansionStageRewardToState(pileraBag, pileraReward);
    eng.souls = pileraBag.souls;
    summary.soulsEarned += pileraReward.bonusSouls;
    summary.pileraReward = pileraReward;
  }

  const expDrop = computeSpecializationMaterialDrop({
    source: 'expansion',
    mapId,
    stage,
    isHardcore: mode === 'HARDCORE',
    materialsUnlocked: isSpecializationMaterialUnlocked(eng.campaignProgress),
  });
  summary.materialDrop = expDrop;
  const stoneRoll = rollCelestialStoneDrop(mapId, stage, mode, eng.celestialGate);
  if (stoneRoll.drop) {
    eng.celestialGate = stoneRoll.nextState;
    eng.recentCelestialStoneDrop = stoneRoll.drop;
    summary.celestialStoneDrop = stoneRoll.drop;
  } else {
    summary.celestialStoneDrop = null;
  }
  eng.expansionVictory = summary;
  eng.spawnVortex.clear();
  eng.circuitCores += expDrop.cores;
  eng.crimsonRubies += expDrop.rubies;
  eng.runMaterialDrop = {
    cores: eng.runMaterialDrop.cores + expDrop.cores,
    rubies: eng.runMaterialDrop.rubies + expDrop.rubies,
  };
  eng.paused = true;
  const expCoopEmeralds = eng.tryAwardCoopEmeraldDrop(
    true,
    true,
    eng.player?.x ?? ARENA_CENTER_X,
    eng.player?.y ?? eng.arena.groundY
  );
  eng.emitCoopCombatEndIfHost(
    'victory',
    summary.soulsEarned,
    `Vượt ${config.name} Stage ${stage}`,
    expCoopEmeralds
  );
  sound.stopAllSkillAudio(0.1);
  eng.persistSave();
  const expMatNote =
    expDrop.cores > 0 || expDrop.rubies > 0
      ? ` · +${expDrop.cores} Thạch Anh +${expDrop.rubies} Hồng Ngọc`
      : '';
  eng.pushEvent(
    'wave',
    pileraReward
      ? pileraReward.labelVi
      : summary.duplicateMessageVi
      ? summary.duplicateMessageVi
      : `VƯỢT ${config.name} STAGE ${stage} (${mode === 'HARDCORE' ? 'HARDCORE' : 'THƯỜNG'})!${expMatNote}`
  );
  eng.emitHud(true);
  return summary;
}

export function expRt_buildEnemyTraitContext(eng: StickmanGameEngine) : EnemyTraitUpdateContext {

  const minX = eng.activeExpansionMap ? 40 : eng.arena.arenaLeft + 40;
  const maxX = eng.activeExpansionMap ? eng.activeExpansionMap.worldWidth - 40 : eng.arena.arenaRight - 40;
  return {
    player: eng.player,
    enemies: eng.enemies as unknown as EnemyTraitEntity[],
    groundY: eng.arena.groundY,
    minX,
    maxX,
    difficultyMode: eng.activeExpansionMap ? eng.activeExpansionMode : eng.runDifficulty,
    onDamagePlayer: (amount, knockbackX, label, sourceId) => {
      if (!eng.player || eng.player.state === 'death' || eng.player.invincibleTimer > 0) return;
      if (eng.tryChindSubstitute()) return;
      const dmg = eng.absorbPlayerDamageWithShield(Math.max(1, Math.round(amount)));
      eng.subtractFighterHp(eng.player, dmg);
      eng.player.flashTimer = 0.12;
      if (Math.abs(knockbackX) > 1 && !eng.resistsHitReaction(eng.player)) {
        eng.player.vx = knockbackX;
      }
      eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, `${label} -${dmg}`, 0xf87171, 17);
      if (sourceId !== undefined && dmg > 0) {
        const src = eng.enemies.find((e) => e.id === sourceId);
        if (src) {
          eng.enemyTraits.onEnemyDealtDamageToPlayer(
            src as unknown as EnemyTraitEntity,
            dmg,
            false,
            eng.activeExpansionMap ? eng.activeExpansionMode : eng.runDifficulty,
            (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
            () => eng.emitHud(true)
          );
        }
      }
    },
    onDamageEnemy: (target, amount, sourceX, label) => {
      const enemy = eng.enemies.find((e) => e.id === target.id);
      if (!enemy || enemy.killed || enemy.state === 'death') return;
      const dmg = eng.enemyTraits.modifyIncomingEnemyDamage(enemy.id, Math.max(1, Math.round(amount)));
      eng.subtractFighterHp(enemy, dmg);
      enemy.flashTimer = 0.1;
      eng.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `${label} -${dmg}`, 0xfb923c, 16);
      if (enemy.hp <= 0 && !enemy.isDummy) {
        eng.handleEnemyKilled(eng.player, enemy, enemy.x >= sourceX ? 1 : -1);
      }
    },
    onSpawnMinion: (summoner, spawnX, countIndex) => {
      const prevCount = eng.enemies.length;
      const minionHp = Math.max(70, Math.round(summoner.maxHp * 0.28));
      eng.spawnEnemy(
        `TAY SAI #${countIndex + 1}`,
        spawnX,
        ENEMY_STRIKER_PALETTE,
        minionHp,
        0.86,
        false,
        0.12,
        0.12,
        65,
        false,
        'striker'
      );
      const spawned = eng.enemies[prevCount];
      if (spawned && eng.campaignJourney.active) {
        const parentKey = eng.enemies.find((enemy) => enemy.id === summoner.id)?.campaignSpawnKey;
        if (parentKey) spawned.campaignSpawnKey = eng.campaignJourney.nextSummonKey(parentKey);
      }
      return spawned ? (spawned as unknown as EnemyTraitEntity) : null;
    },
    onRemoveEnemyImmediate: (enemyId) => {
      const idx = eng.enemies.findIndex((e) => e.id === enemyId);
      if (idx === -1) return;
      const minion = eng.enemies[idx];
      minion.killed = true;
      minion.hp = 0;
      killEntityTweens(minion as unknown as { view?: unknown });
      killEntityTweens({ view: minion.renderer.container });
      eng.fighterLayer.removeChild(minion.renderer.container);
      eng.enemies.splice(idx, 1);
    },
    onDestroyHazardsInRadius: (x, y, radius) => {
      if (eng.hazardManager.isActive()) {
        eng.hazardManager.damageHazardsInRadius(
          x,
          y,
          radius,
          95,
          (tx, ty, text, color, size) => eng.vfx.spawnFloatingText(tx, ty, text, color, size)
        );
      }
    },
    onFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
    onSkillLockChange: () => eng.emitHud(true),
  };
}

export function expRt_spawnExpansionTriggerZone(eng: StickmanGameEngine, zone: TriggerZoneDefinition) : void {

  for (const [index, spec] of zone.enemies.entries()) {
    const spawnKey = campaignEnemyKey(zone.id, index);
    if (eng.campaignJourney.active && eng.campaignJourney.defeatedKeys.has(spawnKey)) continue;
    const clampedX = clampWideMapEntityX(spec.spawnX, eng.activeExpansionMap?.worldWidth ?? eng.arena.arenaRight);
    const lateEnemy = (
      spec.archetype === 'slag_guard' ||
      spec.archetype === 'void_archer' ||
      spec.archetype === 'armor_breaker' ||
      spec.archetype === 'pressure_sniper' ||
      spec.archetype === 'frost_hunter' ||
      spec.archetype === 'trap_setter' ||
      spec.archetype === 'mutant_cocoon'
    )
      ? BESTIARY_CATALOG[spec.archetype] : undefined;
    const baseHp = lateEnemy?.baseStats.hp ?? (spec.isBoss ? 720 : 210);
    const baseArmor = lateEnemy?.baseStats.armor ?? (spec.isBoss ? 48 : 22);
    const baseMagicArmor = lateEnemy?.baseStats.magicArmor ?? (spec.isBoss ? 44 : 20);
    const palette = lateEnemy?.palette ?? (spec.isBoss ? BOSS_PALETTE : ENEMY_STRIKER_PALETTE);
    const prevCount = eng.enemies.length;
    eng.spawnEnemy(
      spec.name,
      clampedX,
      palette,
      Math.round(baseHp * spec.hpMult),
      spec.scale,
      spec.isBoss,
      spec.isBoss ? 0.34 : 0.2,
      spec.isBoss ? 0.42 : 0.26,
      spec.isBoss ? 240 : 140,
      false,
      spec.archetype,
      Math.round(baseArmor * spec.defMult),
      Math.round(baseMagicArmor * spec.defMult)
    );
    const spawned = eng.enemies[prevCount];
    if (spawned) {
      if (eng.campaignJourney.active) spawned.campaignSpawnKey = spawnKey;
      eng.triggerZones.registerEntity(spawned as unknown as { view?: unknown });
      eng.enemyTraits.attachTraits(
        spawned as unknown as EnemyTraitEntity,
        getDefaultTraitsForArchetype(spec.archetype, spec.isBoss, eng.activeExpansionMap ? eng.activeExpansionMode : eng.runDifficulty)
      );
    }
  }
  if (eng.activeExpansionMap && !eng.coopCombat?.isGuestActive()) {
    const areaLeft = eng.campaignJourney.active
      ? (eng.campaignJourney.gates.filter((g) => g.state === 'open').at(-1)?.x ?? 0)
      : 0;
    const areaRight = eng.campaignJourney.active
      ? (eng.campaignJourney.nextGate?.x ?? eng.activeExpansionMap.worldWidth)
      : eng.activeExpansionMap.worldWidth;
    eng.spawnVortex.tryScheduleExpansionZoneVortex({
      zoneId: zone.id,
      zoneIndex: zone.index,
      mapNumber: eng.activeExpansionMap.mapNumber,
      stage: eng.activeExpansionStage,
      seed: eng.campaignCustomSeed ?? 1,
      areaLeft,
      areaRight,
      groundY: eng.arena.groundY,
      checkpointX: eng.campaignJourney.checkpoint?.x ?? eng.player.x,
      playerX: eng.player.x,
    });
  }
  eng.pushEvent('wave', zone.label);
}

export function expRt_chooseExpeditionEvent(eng: StickmanGameEngine, optionId: string) : void {

  if (eng.mode !== 'expedition' || !eng.expedition.active) return;
  const outcome = eng.expedition.resolveEventChoice(optionId);
  sound.playUiClick();
  if (outcome.healPct && eng.player) {
    const heal = Math.round(eng.player.maxHp * outcome.healPct * eng.cursedMods.healMult);
    eng.healFighter(eng.player, heal);
  }
  if (outcome.damagePct && eng.player) {
    const lost = Math.round(eng.player.hp * outcome.damagePct);
    eng.player.hp = Math.max(12, eng.player.hp - lost);
  }
  if (outcome.soulsDelta) {
    eng.souls += outcome.soulsDelta;
  }
  if (outcome.grantCursedBoon) {
    eng.cursedMods = computeCursedBoonMods(eng.expedition.cursedBoons);
    if (eng.player) {
      const nextMax = Math.max(80, Math.round((eng.stats.maxHp + eng.relicMods.bonusMaxHp) * eng.cursedMods.maxHpMult));
      eng.player.maxHp = nextMax;
      eng.player.hp = Math.min(nextMax, eng.player.hp);
    }
  }
  if (outcome.grantRelicDraft) {
    const choices = rollRelicChoices(eng.activeRelics, 3);
    if (choices.length > 0) {
      eng.pendingRelicChoices = choices;
    }
  }
  eng.updateExpeditionRecord();
  eng.persistSave();
  eng.pushEvent('expedition', outcome.toastLabel);

  const curNode = eng.expedition.getCurrentNode();
  if (outcome.enterCombatAfterEvent && curNode) {
    expRt_enterExpeditionCombatNode(eng, curNode);
    if (eng.pendingRelicChoices && eng.pendingRelicChoices.length > 0) {
      eng.paused = true;
    }
    eng.emitHud(true);
    return;
  }

  eng.emitHud(true);
}

export function expRt_enterExpeditionCombatNode(eng: StickmanGameEngine, node: ExpeditionNodeView) : void {

  eng.clearProjectiles();
  eng.vfx.clear();
  eng.hazards.clear();
  for (const e of eng.enemies) {
    eng.fighterLayer.removeChild(e.renderer.container);
  }
  eng.enemies = [];

  eng.arenaTheme = node.arenaTheme;
  eng.arena.setTheme(node.arenaTheme);
  eng.configureBattleArenaGeometry(node.arenaTheme, true);
  eng.activeModifier = node.modifierId;
  eng.cursedMods = computeCursedBoonMods(eng.expedition.cursedBoons);
  const expSeed = computeStageTerrainSeed(
    node.arenaTheme,
    eng.expedition.act * 10 + Math.max(1, eng.expedition.stage)
  );
  eng.terrain.setupForTheme(node.arenaTheme, eng.activeModifier, true, ARENA_CENTER_X, expSeed);
  eng.syncArenaFloorAndVoidState(true);
  const hazardCombo = node.hazardComboId ? EXPEDITION_HAZARD_COMBOS[node.hazardComboId] : null;
  if (hazardCombo) {
    eng.mapPhysics.setupDual(
      hazardCombo.primary,
      hazardCombo.secondary,
      eng.arena.groundY,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      ARENA_CENTER_X
    );
    eng.pushEvent('expedition', `ĐA HIỆU ỨNG: ${hazardCombo.name.toUpperCase()} (${hazardCombo.desc})`);
  } else {
    eng.mapPhysics.setup(
      node.arenaTheme,
      eng.arena.groundY,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      ARENA_CENTER_X
    );
  }

  const startStyle = eng.expedition.nextRoomStartStyle;
  eng.expedition.nextRoomStartStyle = 'D';
  eng.styleFinisher.reset(startStyle);

  if (eng.player) {
    const rockSpawn = eng.terrain.isVoidFloatingMode()
      ? eng.terrain.voidRocks.getSpawnSurfaceNear(ARENA_CENTER_X - 180)
      : null;
    eng.player.x = rockSpawn ? rockSpawn.x : ARENA_CENTER_X - 180;
    eng.player.y = rockSpawn ? rockSpawn.y : eng.arena.groundY;
    eng.player.vx = 0;
    eng.player.vy = 0;
    eng.player.facing = 1;
    eng.player.state = 'idle';
    eng.player.currentAttack = null;
    eng.player.invincibleTimer = 0.6;
  }

  eng.refreshOpeningShield();
  if (eng.expedition.nextRoomBonusShield > 0) {
    eng.playerShield += eng.expedition.nextRoomBonusShield;
    eng.playerMaxShield = Math.max(eng.playerMaxShield, eng.playerShield);
    eng.expedition.nextRoomBonusShield = 0;
  }
  if (eng.cursedMods.startFullEnergyShield) {
    eng.energy = eng.maxEnergy;
    eng.playerShield += 65;
    eng.playerMaxShield = Math.max(eng.playerMaxShield, eng.playerShield);
  }
  if (eng.expedition.nextRoomFullEnergy) {
    eng.energy = eng.maxEnergy;
    eng.expedition.nextRoomFullEnergy = false;
  }

  const act = eng.expedition.act;
  const stg = node.stage;
  const hpScale = (1 + (act - 1) * 0.42 + stg * 0.08) * eng.cursedMods.enemyHpMult;
  const px = eng.player?.x ?? ARENA_CENTER_X - 180;

  if (node.type === 'boss') {
    const profile =
      act === 3
        ? ECLIPSE_BOSS_PROFILE
        : act === 2
        ? BOSS_PROFILES[3] // IGNIS TITAN / RAIDEN-X escalated in Act 2
        : BOSS_PROFILES[0];
    const bossHp = Math.round((460 + act * 185) * profile.hpMult * eng.cursedMods.enemyHpMult);
    eng.spawnEnemy(
      profile.name,
      px + 460,
      profile.palette,
      bossHp,
      act === 3 ? 1.34 : 1.28,
      true,
      profile.dodgeChance,
      profile.blockChance,
      195,
      false,
      profile.archetype,
      profile.armor,
      profile.magicArmor
    );
    if (act >= 2) {
      const escortArch: EnemyArchetype = act === 3 ? 'necro_summoner' : 'cryomancer';
      const escortPal = act === 3 ? NECRO_SUMMONER_PALETTE : CRYOMANCER_ENEMY_PALETTE;
      eng.spawnEnemy(
        act === 3 ? 'TỬ LINH HỘ VỆ' : 'BĂNG SƯ HỘ VỆ',
        px + 680,
        escortPal,
        Math.round(145 * hpScale),
        1.05,
        false,
        0.3,
        0.22,
        85,
        false,
        escortArch
      );
    }
    eng.opponentGear = generateBossLoadout(profile.archetype, profile.name, act * 3);
    eng.pushEvent('expedition', `${node.title}!`);
  } else if (node.type === 'elite') {
    const frontArch: EnemyArchetype = act >= 2 ? 'berserker' : 'shield';
    const frontPal = act >= 2 ? BERSERKER_ENEMY_PALETTE : SHIELD_ENEMY_PALETTE;
    const midArch: EnemyArchetype = act >= 2 ? 'chrono_warden' : 'assassin';
    const midPal = act >= 2 ? CHRONO_WARDEN_PALETTE : ENEMY_ASSASSIN_PALETTE;
    const backArch: EnemyArchetype = act === 3 ? 'necro_summoner' : act === 2 ? 'cryomancer' : 'ranger';
    const backPal =
      act === 3 ? NECRO_SUMMONER_PALETTE : act === 2 ? CRYOMANCER_ENEMY_PALETTE : RANGER_ENEMY_PALETTE;
    eng.spawnEnemy(
      act >= 2 ? 'TINH ANH CUỒNG CHIẾN' : 'TINH ANH THIẾT KHIÊN',
      px + 380,
      frontPal,
      Math.round(195 * hpScale),
      1.15,
      false,
      0.16,
      act >= 2 ? 0.28 : 0.7,
      155,
      false,
      frontArch
    );
    eng.spawnEnemy(
      act >= 2 ? 'TINH ANH TRỌNG LỰC' : 'TINH ANH ÁM SÁT',
      px + 540,
      midPal,
      Math.round(165 * hpScale),
      1.1,
      false,
      0.38,
      0.3,
      105,
      false,
      midArch
    );
    eng.spawnEnemy(
      act === 3 ? 'TINH ANH TỬ LINH' : act === 2 ? 'TINH ANH BĂNG SƯ' : 'PHÁP SƯ TINH ANH',
      px - 360,
      backPal,
      Math.round(145 * hpScale),
      1.05,
      false,
      0.3,
      0.18,
      80,
      false,
      backArch
    );
    eng.opponentGear = null;
    eng.pushEvent(
      'expedition',
      `TINH ANH · ${node.modifierId ? ARENA_MODIFIERS[node.modifierId].name.toUpperCase() : 'TẦNG ' + stg}`
    );
  } else if (node.type === 'cursed') {
    const c1Arch: EnemyArchetype = act >= 2 ? 'chrono_warden' : 'shield';
    const c1Pal = act >= 2 ? CHRONO_WARDEN_PALETTE : SHIELD_ENEMY_PALETTE;
    const c3Arch: EnemyArchetype = act >= 2 ? 'necro_summoner' : 'cryomancer';
    const c3Pal = act >= 2 ? NECRO_SUMMONER_PALETTE : CRYOMANCER_ENEMY_PALETTE;
    eng.spawnEnemy(
      act >= 2 ? 'VỆ BINH TRỌNG LỰC' : 'VỆ BINH NGUYỀN RỦA',
      px + 370,
      c1Pal,
      Math.round(180 * hpScale),
      1.12,
      false,
      0.24,
      0.5,
      135,
      false,
      c1Arch
    );
    eng.spawnEnemy(
      'SÁT THỦ HẮC ẤN',
      px + 520,
      ENEMY_ASSASSIN_PALETTE,
      Math.round(145 * hpScale),
      1.06,
      false,
      0.44,
      0.22,
      80,
      false,
      'assassin'
    );
    eng.spawnEnemy(
      act >= 2 ? 'TỬ LINH NGUYỀN RỦA' : 'BĂNG SƯ NGUYỀN RỦA',
      px - 360,
      c3Pal,
      Math.round(135 * hpScale),
      1.02,
      false,
      0.28,
      0.16,
      75,
      false,
      c3Arch
    );
    eng.opponentGear = null;
    eng.pushEvent('expedition', `VỆ BINH KHO BÁU NGUYỀN RỦA · TẦNG ${stg}`);
  } else if (node.type === 'anomaly') {
    const a1Arch: EnemyArchetype = act >= 2 ? 'berserker' : 'assassin';
    const a1Pal = act >= 2 ? BERSERKER_ENEMY_PALETTE : ENEMY_ASSASSIN_PALETTE;
    const a3Arch: EnemyArchetype = act >= 2 ? 'cryomancer' : 'ranger';
    const a3Pal = act >= 2 ? CRYOMANCER_ENEMY_PALETTE : RANGER_ENEMY_PALETTE;
    eng.spawnEnemy(
      act >= 2 ? 'CUỒNG CHIẾN DỊ BIẾN' : 'DỊ BIẾN ĐỘT KÍCH',
      px + 340,
      a1Pal,
      Math.round(155 * hpScale),
      1.08,
      false,
      0.3,
      0.25,
      95,
      false,
      a1Arch
    );
    eng.spawnEnemy(
      'CHIẾN BINH DỊ THƯỜNG',
      px - 340,
      ENEMY_STRIKER_PALETTE,
      Math.round(150 * hpScale),
      1.06,
      false,
      0.24,
      0.42,
      100,
      false,
      'striker'
    );
    eng.spawnEnemy(
      act >= 2 ? 'BĂNG SƯ DỊ THƯỜNG' : 'XẠ THỦ DỊ THƯỜNG',
      px + 520,
      a3Pal,
      Math.round(130 * hpScale),
      1.0,
      false,
      0.28,
      0.18,
      75,
      false,
      a3Arch
    );
    eng.opponentGear = null;
    eng.pushEvent('expedition', `PHỤC KÍCH BIẾN CỐ · TẦNG ${stg}`);
  } else {
    const count = Math.min(4, 2 + Math.floor((act + stg) * 0.4));
    const pool: EnemyArchetype[] =
      act === 3
        ? ['berserker', 'cryomancer', 'chrono_warden', 'necro_summoner', 'assassin']
        : act === 2
        ? ['striker', 'berserker', 'cryomancer', 'chrono_warden', 'assassin', 'shield']
        : ['striker', 'assassin', 'shield', 'ranger', 'berserker'];
    for (let i = 0; i < count; i++) {
      const offset = i % 2 === 0 ? 340 + i * 110 : -(320 + i * 95);
      const arch = pool[(act + stg + i) % pool.length];
      if (arch === 'berserker') {
        eng.spawnEnemy('CRIMSON BERSERKER', px + offset, BERSERKER_ENEMY_PALETTE, Math.round(175 * hpScale), 1.12, false, 0.1, 0.22, 115, false, 'berserker', 16, 8);
      } else if (arch === 'cryomancer') {
        eng.spawnEnemy('FROST CRYOMANCER', px + offset, CRYOMANCER_ENEMY_PALETTE, Math.round(138 * hpScale), 1.02, false, 0.26, 0.2, 85, false, 'cryomancer', 10, 26);
      } else if (arch === 'chrono_warden') {
        eng.spawnEnemy('GRAVITY WARDEN', px + offset, CHRONO_WARDEN_PALETTE, Math.round(162 * hpScale), 1.08, false, 0.3, 0.38, 120, false, 'chrono_warden', 18, 24);
      } else if (arch === 'necro_summoner') {
        eng.spawnEnemy('SOUL NECROMANCER', px + offset, NECRO_SUMMONER_PALETTE, Math.round(145 * hpScale), 1.02, false, 0.24, 0.16, 80, false, 'necro_summoner', 10, 28);
      } else if (arch === 'assassin') {
        eng.spawnEnemy('ABYSS ASSASSIN', px + offset, ENEMY_ASSASSIN_PALETTE, Math.round(125 * hpScale), 1.0, false, 0.42, 0.2, 72, false, 'assassin');
      } else if (arch === 'shield') {
        eng.spawnEnemy('IRON SHIELDBEARER', px + offset, SHIELD_ENEMY_PALETTE, Math.round(160 * hpScale), 1.1, false, 0.1, 0.65, 140, false, 'shield');
      } else if (arch === 'ranger') {
        eng.spawnEnemy('ARCANE RANGER', px + offset, RANGER_ENEMY_PALETTE, Math.round(115 * hpScale), 0.98, false, 0.3, 0.16, 65, false, 'ranger');
      } else {
        eng.spawnEnemy('SHADOW STRIKER', px + offset, ENEMY_STRIKER_PALETTE, Math.round(135 * hpScale), 1.06, false, 0.22, 0.42, 95, false, 'striker');
      }
    }
    eng.opponentGear = null;
    eng.pushEvent('expedition', `CHƯƠNG ${act} · TẦNG ${stg} — ${node.title.toUpperCase()}`);
  }

  eng.wave = (act - 1) * 5 + stg;
  eng.waveClearDelay = 0;
  eng.paused = false;
  eng.squadAi?.clear();
  eng.squadAi?.assignEliteToSquad(eng.enemies, 'expedition', stg, eng.runDifficulty === 'HARDCORE');
  eng.triggerPvEPortalEntry(node.arenaTheme, false);
  eng.syncBgmScene();
  eng.emitHud(true);
}

export function expRt_stepCinematicFinisher(eng: StickmanGameEngine, rawDt: number) : void {

  const fin = eng.styleFinisher.finisher;
  if (!fin.active || !eng.player) return;
  fin.timer += rawDt;
  const t = fin.timer;
  const target = eng.enemies.find((e) => String(e.id) === fin.targetId);

  if (target && target.hp > 0 && !target.killed && target.state !== 'death') {
    fin.targetX = target.x;
    fin.targetY = target.y;
    target.vx = 0;
    target.vy = 0;
    target.state = 'stunned';
  }
  eng.player.invincibleTimer = 0.45;

  // Phase 0: Snap behind/in front of target & tilt camera
  if (!fin.phaseTriggered[0]) {
    fin.phaseTriggered[0] = true;
    const side: 1 | -1 = eng.player.x <= fin.targetX ? -1 : 1;
    eng.player.x = fin.targetX + side * 66;
    eng.player.y = fin.targetY;
    eng.player.facing = (side * -1) as 1 | -1;
    eng.player.state = 'attack3';
    eng.player.stateTime = 0;
    eng.player.stateDuration = 0.45;
    eng.targetCamTilt = side * -0.045;
    eng.vfx.spawnAuraRing(fin.targetX, fin.targetY - 56, fin.heroAccent, 165);
  }

  // Phase 1 (0.34s): Dash-through X-Slash + Sakuga Impact Frame 2
  if (t >= 0.34 && !fin.phaseTriggered[1]) {
    fin.phaseTriggered[1] = true;
    const newSide: 1 | -1 = eng.player.x <= fin.targetX ? 1 : -1;
    eng.vfx.spawnBlinkBeam(eng.player.x, eng.player.y - 52, fin.targetX + newSide * 92, fin.targetY - 52, fin.heroAccent, 0xffffff);
    eng.player.x = fin.targetX + newSide * 92;
    eng.player.facing = (newSide * -1) as 1 | -1;
    eng.player.state = 'attack2';
    eng.player.stateTime = 0;
    eng.player.stateDuration = 0.36;
    eng.vfx.spawnXSlash(fin.targetX, fin.targetY - 54, eng.player.facing, 155, eng.player.palette, 1.35, true);
    eng.styleFinisher.triggerImpactFrame(0.085, false, -0.32, fin.heroAccent);
    sound.playFinisherCut(false);
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 18);
    eng.targetCamTilt = newSide * 0.055;
  }

  // Phase 2 (0.78s): CLIMAX Screen-Cleave + Sakuga Inverted Impact Frame 3 + Execute Target!
  if (t >= 0.78 && !fin.phaseTriggered[2]) {
    fin.phaseTriggered[2] = true;
    eng.styleFinisher.triggerImpactFrame(0.145, true, 0.24, fin.heroAccent);
    sound.playFinisherCut(true);
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 28);
    eng.vfx.spawnImpactFlareAsset(fin.targetX, fin.targetY - 54, fin.heroAccent, 0.68);
    eng.vfx.spawnAuraRing(fin.targetX, fin.targetY - 54, 0xffffff, 240);
    eng.vfx.spawnFloatingText(fin.targetX, fin.targetY - 142, 'KẾT LIỄU TUYỆT ĐỐI!', 0xfef08a, 26);

    if (target) eng.handleEnemyKilled(eng.player, target, eng.player.facing);

    // Finisher Hardcore Rewards: Heal 30% HP, +35 Energy, +40 Souls, +120 Style
    const healAmt = Math.round(eng.player.maxHp * 0.3 * eng.cursedMods.healMult);
    eng.healFighter(eng.player, healAmt);
    eng.energy = Math.min(eng.maxEnergy, eng.energy + 35);
    const bonusSouls = Math.round(18 * eng.styleFinisher.getSoulsBonusMult() * eng.cursedMods.soulsMult);
    eng.souls += bonusSouls;
    const stRes = eng.styleFinisher.registerMove('cinematic_finisher', 140, 'KẾT LIỄU ĐIỆN ẢNH!', true);
    if (stRes.promoted) {
      sound.playStyleUp(eng.styleFinisher.getGradeIndex());
    }
    if (compareStyleGrades(eng.styleFinisher.peakGrade, eng.highestStyleRank) > 0) {
      eng.highestStyleRank = eng.styleFinisher.peakGrade;
    }
    eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 122, `+${healAmt} HP · +${bonusSouls} XU VÀNG`, 0x4ade80, 17);
    eng.persistSave();
  }

  // Phase 3 (1.38s): Cleanly finish cinematic & return control
  if (t >= fin.duration) {
    fin.active = false;
    eng.targetCamTilt = 0;
    eng.player.state = 'idle';
    eng.player.invincibleTimer = 0.55;
    eng.emitHud(true);
  }
}

export function expRt_renderFinisherSigil(eng: StickmanGameEngine, cand: FinisherCandidate | null) : void {

  const g = eng.finisherSigilGfx;
  g.clear();
  if (!cand || eng.styleFinisher.finisher.active || eng.phase !== 'playing') return;
  const pulse = 1 + Math.sin(eng.clock * 11) * 0.14;
  const cx = cand.x;
  const cy = cand.y - 118;
  const r = 16 * pulse;

  // Outer crimson diamond sigil
  g.poly([cx, cy - r * 1.35, cx + r * 1.15, cy, cx, cy + r * 1.35, cx - r * 1.15, cy]);
  g.fill({ color: 0xf43f5e, alpha: 0.28 });
  g.stroke({ width: 2.6, color: 0xfacc15, alpha: 0.95 });

  // Crosshair cuts
  g.moveTo(cx - r * 1.65, cy);
  g.lineTo(cx - r * 0.7, cy);
  g.moveTo(cx + r * 0.7, cy);
  g.lineTo(cx + r * 1.65, cy);
  g.moveTo(cx, cy - r * 1.8);
  g.lineTo(cx, cy - r * 0.75);
  g.moveTo(cx, cy + r * 0.75);
  g.lineTo(cx, cy + r * 1.8);
  g.stroke({ width: 2, color: 0xfef08a, alpha: 0.95 });

  // Inner bright core
  g.circle(cx, cy, 4.2);
  g.fill({ color: 0xffffff, alpha: 0.95 });
}
