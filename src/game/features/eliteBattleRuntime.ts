import type { StickmanGameEngine } from '../engine';
import { ARENA_CENTER_X } from '../engineTypes';
import { sound } from '../audio';
import { t } from '../../i18n/i18n';
import {
  ELITE_CONTRACT_BY_ID,
  getEliteTierScaling,
  getEliteTierTraits,
  recordEliteContractClear,
} from './eliteBattle';
import { BESTIARY_CATALOG } from './bestiaryCatalog';
import { generateBossLoadout } from './gearEngine';
import { computeStageTerrainSeed } from './terrainGenerator';
import { compareStyleGrades } from './styleAndFinisher';
import { lifeRt_triggerPvEPortalEntry } from './matchLifecycleRuntime';

export function setupEliteBattleArenaAndSpawns(eng: StickmanGameEngine): void {
  const active = eng.activeEliteContract;
  if (!active) return;

  const contract = ELITE_CONTRACT_BY_ID[active.contractId];
  const scaling = getEliteTierScaling(contract, active.tier);

  eng.arenaTheme = contract.arenaTheme;
  eng.arena.setTheme(contract.arenaTheme);
  eng.configureBattleArenaGeometry(contract.arenaTheme, true);
  eng.activeModifier = scaling.modifierId;
  const seed = computeStageTerrainSeed(contract.arenaTheme, 90 + contract.order * 3 + active.tier);
  eng.terrain.setupForTheme(contract.arenaTheme, eng.activeModifier, true, ARENA_CENTER_X, seed);
  eng.syncArenaFloorAndVoidState(true);
  const center = (eng.arena.arenaLeft + eng.arena.arenaRight) * 0.5;
  eng.mapPhysics.setup(contract.arenaTheme, eng.arena.groundY, eng.arena.arenaLeft, eng.arena.arenaRight, center);
  eng.snapFighterToVoidRockIfNeeded(eng.player);

  // Spawn Elite Commander (explicitly isBoss: false to preserve Boss CC immunity invariants!)
  const commanderName = t(`elite.contract.${contract.id}.name`);
  eng.spawnEnemy(
    commanderName,
    ARENA_CENTER_X + 210,
    contract.palette,
    scaling.hp,
    contract.commanderScale,
    false,
    scaling.dodgeChance,
    scaling.blockChance,
    scaling.guardHp,
    false,
    contract.commanderArchetype
  );
  const commander = eng.enemies[eng.enemies.length - 1];
  if (commander) {
    commander.isEliteCommander = true;
    commander.eliteContractId = contract.id;
    commander.eliteTier = active.tier;
    commander.phaseCalloutTriggered = false;
    eng.enemyTraits.attachTraits(commander, getEliteTierTraits(contract, active.tier));
    eng.opponentGear = generateBossLoadout(contract.commanderArchetype, commanderName, 5 + contract.order);
    eng.opponentGearDamageScale = scaling.atkMult;
  } else {
    eng.opponentGear = null;
    eng.opponentGearDamageScale = 1;
  }

  // Spawn escort unit(s)
  for (const esc of contract.escorts) {
    if (esc.archetype === 'duelist') continue;
    const entry = BESTIARY_CATALOG[esc.archetype];
    const escHp = Math.round(scaling.hp * esc.hpMult);
    eng.spawnEnemy(
      entry.titleVi,
      ARENA_CENTER_X + esc.offsetX,
      entry.palette,
      escHp,
      esc.scale,
      false,
      Math.max(0.08, scaling.dodgeChance - 0.1),
      Math.max(0.1, scaling.blockChance - 0.08),
      Math.round(scaling.guardHp * 0.55),
      false,
      esc.archetype
    );
    const escort = eng.enemies[eng.enemies.length - 1];
    if (escort && esc.traits.length > 0) {
      eng.enemyTraits.attachTraits(escort, [...esc.traits]);
    }
  }

  eng.wave = active.tier;
  eng.eliteRunTimer = 0;
  eng.activeBossCallout = null;
  eng.squadAi?.clear();
  lifeRt_triggerPvEPortalEntry(eng, contract.arenaTheme, false);
  sound.playEliteHorn();
  eng.syncBgmScene();
}

export function resolveEliteBattleVictory(eng: StickmanGameEngine): void {
  const active = eng.activeEliteContract;
  if (!active || eng.eliteVictory) return;

  const { nextProgress, summary } = recordEliteContractClear(
    eng.eliteProgress,
    active.contractId,
    active.tier,
    eng.styleFinisher.peakGrade,
    eng.characterId,
    eng.eliteRunTimer
  );
  eng.eliteProgress = nextProgress;
  eng.souls += summary.soulsEarned;
  eng.emeralds += summary.emeraldsEarned;
  if (summary.shardsEarned > 0) {
    eng.heroShards[summary.shardHeroId] = (eng.heroShards[summary.shardHeroId] ?? 0) + summary.shardsEarned;
  }
  if (compareStyleGrades(summary.peakStyle, eng.highestStyleRank) > 0) {
    eng.highestStyleRank = summary.peakStyle;
  }
  eng.eliteVictory = summary;
  eng.paused = true;
  sound.stopAllSkillAudio(0.1);
  sound.playEliteVictory();
  eng.persistSave();
  eng.pushEvent(
    'wave',
    `${t('postMatch.eliteWin')} +${summary.soulsEarned} ${t('common.gold')}` +
      (summary.emeraldsEarned > 0 ? ` · +${summary.emeraldsEarned} ${t('common.emeralds')}` : '')
  );
  eng.emitHud(true);
}
