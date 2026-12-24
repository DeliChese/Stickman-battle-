import type { StickmanGameEngine } from '../engine';
import { ARENA_CENTER_X, BOSS_PALETTE, ENEMY_STRIKER_PALETTE } from '../engineTypes';
import { sound } from '../audio';
import { EXPANSION_MAP_BY_ID } from '../../config/balanceRules';
import { BESTIARY_CATALOG } from './bestiaryCatalog';
import { generateBossLoadout } from './gearEngine';
import { getDefaultTraitsForArchetype, type EnemyTraitEntity } from './enemyTraits';
import { compareStyleGrades } from './styleAndFinisher';
import { lifeRt_triggerPvEPortalEntry } from './matchLifecycleRuntime';
import {
  RESCUE_MISSION_BY_HERO,
  isTrueBranchSelection,
  resolveRescueRunOutcome,
  type LegendaryHeroId,
  type RescueMissionDefinition,
} from './rescueMode';
import type { EnemyArchetype } from '../types';

export interface ActiveRescueRunState {
  heroId: LegendaryHeroId;
  mission: RescueMissionDefinition;
  selectedBranchIds: string[];
  waveIndex: number; // 0..enemyWaves.length (last index is Boss wave)
  elapsedSeconds: number;
  maxCombo: number;
  perfectCount: number;
  bossBreakCount: number;
}

function spawnRescueUnit(
  eng: StickmanGameEngine,
  archetype: EnemyArchetype,
  spawnX: number,
  mission: RescueMissionDefinition,
  isBoss: boolean,
  decoyPenaltyMult: number
): void {
  const catalog = (BESTIARY_CATALOG as Record<string, (typeof BESTIARY_CATALOG)['striker'] | undefined>)[archetype];
  const baseHp = catalog?.baseStats.hp ?? (isBoss ? 1280 : 280);
  const baseArmor = catalog?.baseStats.armor ?? (isBoss ? 42 : 24);
  const baseMagicArmor = catalog?.baseStats.magicArmor ?? (isBoss ? 40 : 22);
  const palette = catalog?.palette ?? (isBoss ? BOSS_PALETTE : ENEMY_STRIKER_PALETTE);
  const name = isBoss
    ? mission.bossNameVi
    : (catalog?.titleVi ?? 'TINH BINH GIAM NGỤC');

  const hp = Math.round(baseHp * mission.hpMult * (isBoss ? 0.52 : 0.42) * decoyPenaltyMult);
  const armor = Math.round(baseArmor * mission.defMult * 0.45);
  const magicArmor = Math.round(baseMagicArmor * mission.defMult * 0.45);
  const guardHp = isBoss ? Math.max(420, Math.round(baseHp * 0.36)) : 165;

  const prevLen = eng.enemies.length;
  eng.spawnEnemy(
    name,
    spawnX,
    palette,
    hp,
    isBoss ? 1.32 : 1.06,
    isBoss,
    isBoss ? 0.42 : 0.24,
    isBoss ? 0.56 : 0.34,
    guardHp,
    false,
    archetype,
    armor,
    magicArmor
  );
  const spawned = eng.enemies[prevLen];
  if (spawned) {
    eng.enemyTraits.attachTraits(
      spawned as unknown as EnemyTraitEntity,
      getDefaultTraitsForArchetype(archetype, isBoss, 'HARDCORE')
    );
    if (isBoss) {
      eng.opponentGear = generateBossLoadout(archetype, name, 10);
      eng.opponentGearDamageScale = Math.max(1.25, mission.atkMult * 0.32 * decoyPenaltyMult);
    }
  }
}

export function setupRescueBattleArenaAndSpawns(eng: StickmanGameEngine): void {
  const run = eng.activeRescueRun;
  if (!run) return;
  const mission = run.mission;
  const mapCfg = EXPANSION_MAP_BY_ID[mission.arenaMapId];

  eng.arenaTheme = 'astral_void_spire';
  eng.arena.setExpansionBackdrop(mission.arenaMapId, 900100 + mission.heroId.length * 73);
  eng.configureBattleArenaGeometry(mission.arenaMapId, true);
  eng.activeModifier = 'blood_moon';
  eng.terrain.clear();
  eng.syncArenaFloorAndVoidState(true);
  eng.hazardManager.setup(mapCfg, eng.arena.groundY);
  const center = (eng.arena.arenaLeft + eng.arena.arenaRight) * 0.5;
  eng.mapPhysics.setup(mission.arenaMapId, eng.arena.groundY, eng.arena.arenaLeft, eng.arena.arenaRight, center);
  eng.snapFighterToVoidRockIfNeeded(eng.player);

  run.waveIndex = 0;
  run.elapsedSeconds = 0;
  run.maxCombo = 0;
  run.perfectCount = 0;
  run.bossBreakCount = 0;
  eng.wave = 1;
  eng.activeBossCallout = null;
  eng.squadAi?.clear();

  spawnCurrentRescueWave(eng);
  lifeRt_triggerPvEPortalEntry(eng, mission.arenaMapId, true);
  sound.playEliteHorn();
  eng.syncBgmScene();
}

export function spawnCurrentRescueWave(eng: StickmanGameEngine): void {
  const run = eng.activeRescueRun;
  if (!run) return;
  const mission = run.mission;
  const trueRoute = isTrueBranchSelection(mission, run.selectedBranchIds);
  const decoyPenaltyMult = trueRoute ? 1.0 : 1.15;
  const totalStandardWaves = mission.enemyWaves.length;
  const center = eng.player?.x ?? ARENA_CENTER_X;

  if (run.waveIndex < totalStandardWaves) {
    const waveArchs = mission.enemyWaves[run.waveIndex];
    waveArchs.forEach((arch, idx) => {
      const side = idx % 2 === 0 ? 1 : -1;
      const offset = side * (260 + Math.floor(idx / 2) * 140);
      const spawnX = Math.max(eng.arena.arenaLeft + 140, Math.min(eng.arena.arenaRight - 140, center + offset));
      spawnRescueUnit(eng, arch, spawnX, mission, false, decoyPenaltyMult);
    });
    eng.pushEvent(
      'wave',
      `GIẢI CỨU ${mission.heroId.toUpperCase()} · ĐỢT ${run.waveIndex + 1}/${totalStandardWaves + 1}`
    );
  } else {
    // Final Boss wave + tactical support escort
    const bossX = Math.max(eng.arena.arenaLeft + 240, Math.min(eng.arena.arenaRight - 240, center + 340));
    spawnRescueUnit(eng, mission.bossArchetype, bossX, mission, true, decoyPenaltyMult);
    const escortArch: EnemyArchetype = mission.tier === 'SSS Max' ? 'aegis_tactician' : 'mirage_weaver';
    const escortX = Math.max(eng.arena.arenaLeft + 180, Math.min(eng.arena.arenaRight - 180, center - 300));
    spawnRescueUnit(eng, escortArch, escortX, mission, false, decoyPenaltyMult);
    eng.pushEvent('wave', `CAI NGỤC XUẤT HIỆN: ${mission.bossNameVi}!`);
    sound.playAbyssRoar();
  }
}

export function advanceOrResolveRescueBattle(eng: StickmanGameEngine): void {
  const run = eng.activeRescueRun;
  if (!run || eng.rescueVictory) return;

  const totalWaves = run.mission.enemyWaves.length + 1;
  if (run.waveIndex + 1 < totalWaves) {
    run.waveIndex += 1;
    eng.wave = run.waveIndex + 1;
    spawnCurrentRescueWave(eng);
    eng.emitHud(true);
    return;
  }

  resolveRescueRunAndPersist(eng, true);
}

export function resolveRescueRunAndPersist(eng: StickmanGameEngine, won: boolean): void {
  const run = eng.activeRescueRun;
  if (!run || eng.rescueVictory) return;

  const mission = RESCUE_MISSION_BY_HERO[run.heroId];
  const alreadyOwned =
    eng.rescueProgress.rescuedHeroIds.includes(run.heroId) ||
    Boolean((eng.heroLevels[run.heroId] ?? 0) >= 1);

  const playerHpRatio = eng.player
    ? Math.max(0, eng.player.hp / Math.max(1, eng.player.maxHp))
    : 0;
  const maxCombo = Math.max(run.maxCombo, eng.maxCombo);

  const summary = resolveRescueRunOutcome(
    mission,
    {
      won,
      playerHpRatio,
      peakStyle: eng.styleFinisher.peakGrade,
      maxCombo,
      perfectParryOrDodgeCount: run.perfectCount,
      bossBreakCount: run.bossBreakCount,
      elapsedSeconds: run.elapsedSeconds,
      selectedBranchIds: run.selectedBranchIds,
    },
    alreadyOwned
  );

  eng.souls += summary.soulsEarned;
  eng.emeralds += summary.emeraldsEarned;

  const nextAttempts = {
    ...eng.rescueProgress.attemptsByHero,
    [run.heroId]: (eng.rescueProgress.attemptsByHero[run.heroId] ?? 0) + 1,
  };
  let nextRescued = [...eng.rescueProgress.rescuedHeroIds];
  if (summary.recruitedHeroId) {
    // STRICT "1 or None": unlock ONLY the single rescued Legendary hero!
    eng.heroLevels = {
      ...eng.heroLevels,
      [summary.recruitedHeroId]: Math.max(1, eng.heroLevels[summary.recruitedHeroId] ?? 1),
    };
    if (!nextRescued.includes(summary.recruitedHeroId)) {
      nextRescued = [...nextRescued, summary.recruitedHeroId];
    }
  }
  eng.rescueProgress = {
    ...eng.rescueProgress,
    rescuedHeroIds: nextRescued,
    attemptsByHero: nextAttempts,
    lastFailureHintVi: summary.recruitedHeroId ? null : summary.reasonVi,
  };

  if (won && compareStyleGrades(eng.styleFinisher.peakGrade, eng.highestStyleRank) > 0) {
    eng.highestStyleRank = eng.styleFinisher.peakGrade;
  }

  eng.rescueVictory = summary;
  eng.paused = true;
  sound.stopAllSkillAudio(0.1);
  if (summary.recruitedHeroId) {
    sound.playEliteVictory();
  }
  eng.persistSave();
  eng.pushEvent('wave', summary.reasonVi);
  eng.emitHud(true);
}
