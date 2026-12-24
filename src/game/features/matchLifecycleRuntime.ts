import { setupSoloParty, clearSoloParty } from './soloParty';
import type { StickmanGameEngine } from '../engine';
import { LOBBY_DUMMY_X, LOBBY_PLAYER_X, ARENA_CENTER_X, DUMMY_PALETTE } from '../engineTypes';
import { isSonLam, sonLamAttack } from '../heroes/sonLamAttacks';
import { PLAYER_ATTACKS } from '../attacks';
import { sound } from '../audio';
import { resetLegacyWave0HeroState } from './legacyHeroReset';
import { DEFAULT_CLASSIC_WIDTH } from './arenaEnvironment';
import { computeCursedBoonMods } from './expeditionMode';
import { computeHeroStatsWithLoadout, generateBossLoadout, generateDuelAiLoadout, computeOpponentGearBonus } from './gearEngine';
import { getHeroLevel } from './heroProgression';
import { CHARACTER_DEFINITIONS } from '../classes';
import { computeRelicModifiers } from './relicsAndSave';
import { computeMutationMods } from './expeditionMutations';
import { computeStageTerrainSeed } from './terrainGenerator';
import { getCampaignStageDefinition, buildCampaignStageSpawns } from './campaignMode';
import { computePortalEntrySpawn } from './stageEntryPortal';
import { DUEL_BOT_BALANCE } from './pveBalance';
import { setupEliteBattleArenaAndSpawns } from './eliteBattleRuntime';
import { setupRescueBattleArenaAndSpawns } from './rescueRuntime';
import { createTeamSupportBuffState } from '../heroes/supportTeamBus';

export function lifeRt_previewSkill(eng: StickmanGameEngine, kind: 'basic' | 'skillE' | 'skillQ') : void {

  if (eng.phase !== 'lobby' || !eng.player) return;
  lifeRt_clearProjectiles(eng);
  eng.lobbyIdleTimer = 0;

  // Position dummy reliably at stage right (hidden during Solo Hero Showcase)
  if (eng.enemies[0]) {
    eng.enemies[0].x = LOBBY_DUMMY_X;
    eng.enemies[0].y = eng.arena.groundY;
    eng.enemies[0].vx = 0;
    eng.enemies[0].vy = 0;
    eng.enemies[0].hp = eng.enemies[0].maxHp;
    eng.enemies[0].state = 'idle';
    eng.enemies[0].stunTimer = 0;
    eng.enemies[0].poisonTimer = 0;
    eng.enemies[0].renderer.container.visible = !eng.showcaseMode;
  }

  eng.player.y = eng.arena.groundY;
  eng.player.vx = 0;
  eng.player.vy = 0;
  eng.player.facing = 1;
  eng.player.currentAttack = null;
  eng.player.state = 'idle';
  eng.attackCooldown = 0;
  eng.skillECooldown = 0;
  eng.skillQCooldown = 0;
  eng.energy = 100;
  eng.denraiAmmo = eng.denraiMaxAmmo;
  eng.denraiReloadTimer = 0;

  if (kind === 'basic') {
    if (eng.showcaseMode) {
      eng.player.x = LOBBY_PLAYER_X;
      const basicSpec = isSonLam(eng.characterId) ? sonLamAttack(eng.characterId, 'basic') :
        eng.characterId === 'denrai'
          ? PLAYER_ATTACKS.denraiShoot
          : eng.characterId === 'aether'
          ? PLAYER_ATTACKS.aetherThrow
          : eng.characterId === 'alkone'
          ? PLAYER_ATTACKS.alkoneAttack1
          : eng.characterId === 'chind'
          ? PLAYER_ATTACKS.chindAttack1
          : eng.characterId === 'kazetsu'
          ? PLAYER_ATTACKS.kazetsuAttack1
          : eng.characterId === 'gnyx'
          ? PLAYER_ATTACKS.gnyxAttack1
          : eng.characterId === 'juraen'
          ? PLAYER_ATTACKS.juraenLance1
          : eng.characterId === 'mujinkafu'
          ? PLAYER_ATTACKS.mujinkafuAtk1
          : eng.characterId === 'takayo'
          ? PLAYER_ATTACKS.takayoAttack1
          : eng.characterId === 'oceanor'
          ? PLAYER_ATTACKS.oceanorAttack1
          : eng.characterId === 'huyiyang'
          ? PLAYER_ATTACKS.huyiyangThrow
          : eng.characterId === 'kensei'
          ? PLAYER_ATTACKS.kenseiAttack1
          : eng.characterId === 'chronos'
          ? PLAYER_ATTACKS.chronosCast
          : eng.characterId === 'nagozae'
          ? PLAYER_ATTACKS.nagozaeAttack1
          : eng.characterId === 'zhiming'
          ? PLAYER_ATTACKS.zhimingAttack1
          : eng.characterId === 'tfuneon'
          ? PLAYER_ATTACKS.tfuneonBaton1
          : eng.characterId === 'pilera'
          ? PLAYER_ATTACKS.pileraCast1
          : eng.characterId === 'mscapetank'
          ? PLAYER_ATTACKS.mscapetankHit1
          : eng.characterId === 'lortencha'
          ? PLAYER_ATTACKS.lortenchaSwing1
          : PLAYER_ATTACKS.attack1;
      if (isSonLam(eng.characterId)) {
        eng.player.facing = 1;
        const aim = { x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 };
        if (eng.characterId === 'moutte') eng.moutte.aim = aim;
        else eng.sonLam.prepare(aim);
      }
      eng.beginAttack(eng.player, eng.characterId === 'moutte' && eng.moutte.nextUsesLeftHand()
        ? PLAYER_ATTACKS.moutteStrikeL : basicSpec);
      eng.player.bufferedAttack = Boolean(basicSpec.nextCombo);
      return;
    }
    if (isSonLam(eng.characterId)) {
      eng.player.x = LOBBY_DUMMY_X - (eng.characterId === 'aodawa' || eng.characterId === 'moutte' ? 70 : 235);
      eng.trySonLamAction(eng.characterId, 'basic', { x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 });
    } else if (eng.characterId === 'denrai') {
      eng.player.x = LOBBY_PLAYER_X + 20;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.denraiShoot);
    } else if (eng.characterId === 'aether') {
      eng.player.x = LOBBY_PLAYER_X + 10;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.aetherThrow);
    } else if (eng.characterId === 'alkone') {
      eng.player.x = LOBBY_DUMMY_X - 70;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.alkoneAttack1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'chind') {
      eng.player.x = LOBBY_DUMMY_X - 160; // Medium-range chain spear reach!
      eng.beginAttack(eng.player, PLAYER_ATTACKS.chindAttack1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'kazetsu') {
      eng.player.x = LOBBY_DUMMY_X - 88;
      eng.kazetsu.addWind(100);
      eng.beginAttack(eng.player, PLAYER_ATTACKS.kazetsuAttack1);
      eng.kazetsu.tryTriggerPrimedCyclone(eng.player.x, eng.player.y, eng.player.facing);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'gnyx') {
      eng.player.x = LOBBY_DUMMY_X - 96;
      eng.gnyx.puppetX = LOBBY_DUMMY_X + 90;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.gnyxAttack1);
      eng.triggerGNyxPuppetSync(PLAYER_ATTACKS.gnyxAttack1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'juraen') {
      if (eng.juraen.form === 'cannon') {
        eng.player.x = LOBBY_PLAYER_X + 10;
        eng.fireJuraenCannonBasic(false);
      } else {
        eng.player.x = LOBBY_DUMMY_X - 110;
        eng.beginAttack(eng.player, PLAYER_ATTACKS.juraenLance1);
        eng.player.bufferedAttack = true;
      }
    } else if (eng.characterId === 'mujinkafu') {
      eng.player.x = LOBBY_DUMMY_X - 88;
      eng.mujinkafu.onBasicChainStart();
      eng.beginAttack(eng.player, PLAYER_ATTACKS.mujinkafuAtk1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'takayo') {
      eng.player.x = LOBBY_DUMMY_X - 96;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.takayoAttack1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'oceanor') {
      eng.player.x = LOBBY_DUMMY_X - 118;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.oceanorAttack1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'huyiyang') {
      eng.player.x = LOBBY_PLAYER_X + 10;
      eng.huyiyang.throwBasicFirecracker(eng.buildHuyiyangCtx({ x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 }), false);
      eng.beginAttack(eng.player, PLAYER_ATTACKS.huyiyangThrow);
    } else if (eng.characterId === 'kensei') {
      eng.player.x = LOBBY_DUMMY_X - 118;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.kenseiAttack1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'chronos') {
      eng.player.x = LOBBY_PLAYER_X + 10;
      eng.chronos.fireSandBolt(eng.buildChronosCtx({ x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 }), false);
      eng.beginAttack(eng.player, PLAYER_ATTACKS.chronosCast);
    } else if (eng.characterId === 'nagozae') {
      eng.player.x = LOBBY_DUMMY_X - 86;
      eng.nagozae.spawnClone(eng.player.x - 80, eng.player.y, 1);
      eng.beginAttack(eng.player, PLAYER_ATTACKS.nagozaeAttack1);
      eng.nagozae.onPlayerBasicAttack(1, PLAYER_ATTACKS.nagozaeAttack1.damage, eng.buildNagozaeCtx({ x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 }));
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'zhiming') {
      eng.player.x = LOBBY_DUMMY_X - 108;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.zhimingAttack1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'tfuneon') {
      eng.player.x = LOBBY_PLAYER_X + 10;
      eng.tfuneon.fireRifleShot(eng.buildTFuneonCtx({ x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 }));
      eng.beginAttack(eng.player, PLAYER_ATTACKS.tfuneonRifleShot);
    } else if (eng.characterId === 'pilera') {
      eng.player.x = LOBBY_PLAYER_X + 12;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.pileraCast1);
      eng.pilera.fireCrystalBolt(eng.player.x, eng.player.y, 1, false);
    } else if (eng.characterId === 'mscapetank') {
      eng.player.x = LOBBY_DUMMY_X - 96;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.mscapetankHit1);
      eng.player.bufferedAttack = true;
    } else if (eng.characterId === 'lortencha') {
      eng.player.x = LOBBY_DUMMY_X - 112;
      eng.beginAttack(eng.player, PLAYER_ATTACKS.lortenchaSwing1);
      eng.player.bufferedAttack = true;
    } else {
      eng.player.x = LOBBY_DUMMY_X - 95; // Longsword +10% extended reach!
      eng.beginAttack(eng.player, PLAYER_ATTACKS.attack1);
      eng.player.bufferedAttack = true;
    }
  } else if (kind === 'skillE') {
    eng.player.x = eng.showcaseMode
      ? LOBBY_PLAYER_X
      : eng.characterId === 'denrai'
      ? LOBBY_PLAYER_X + 25
      : eng.characterId === 'chind'
      ? LOBBY_PLAYER_X - 10
      : LOBBY_PLAYER_X + 40;
    eng.trySkillE();
    if (eng.characterId === 'denrai') {
      setTimeout(() => {
        if (eng.phase === 'lobby' && eng.tossedCoins[0]) {
          eng.tossedCoins[0].lobbyAutoShoot = true;
        }
      }, 160);
    } else if (eng.characterId === 'chind') {
      eng.chindLobbyAutoFireE = true;
    } else if (eng.characterId === 'juraen' && eng.juraen.aimingE) {
      // Auto-pin onto the Lobby Dummy so user sees Juraen's full parabolic leap slam immediately!
      const res = eng.juraen.confirmELeap(
        eng.player.x,
        eng.player.y,
        LOBBY_DUMMY_X,
        eng.arena.arenaLeft,
        eng.arena.arenaRight,
        () => sound.playJuraenHookBlast(),
        (label) => eng.pushEvent('juraen', label)
      );
      eng.beginAttack(eng.player, { ...PLAYER_ATTACKS.juraenLeapDive, duration: res.duration + 0.08 }, res.facing);
    } else if (eng.characterId === 'kensei') {
      // Lobby preview: briefly enter Parry stance then trigger the gleaming Vacuum Counter Slash!
      setTimeout(() => {
        if (eng.phase === 'lobby' && eng.characterId === 'kensei' && eng.kensei.isParryActive()) {
          eng.kensei.tryParryIncomingHit(LOBBY_DUMMY_X, eng.buildKenseiCtx({ x: LOBBY_DUMMY_X, y: eng.arena.groundY - 48 }));
        }
      }, 160);
    }
  } else if (kind === 'skillQ') {
    eng.player.x = eng.showcaseMode
      ? LOBBY_PLAYER_X
      : eng.characterId === 'alkone'
      ? LOBBY_DUMMY_X - 140
      : LOBBY_PLAYER_X + 25;
    if (eng.characterId === 'chind') {
      eng.triggerChindSakuraShatter();
    } else if (eng.characterId === 'zhiming') {
      // Lobby preview: showcase Múa Đường Rồng then auto-unleash a gorgeous S-curve Colossal Fire Dragon!
      eng.trySkillQ();
      setTimeout(() => {
        if (eng.phase === 'lobby' && eng.characterId === 'zhiming' && eng.zhiming.drawingQ) {
          eng.zhiming.finalizeDrawQ(eng.buildZhiMingCtx({ x: LOBBY_DUMMY_X, y: eng.arena.groundY - 60 }), true);
        }
      }, 420);
    } else if (eng.characterId === 'juraen') {
      eng.juraen.hasLance = true;
      eng.trySkillQ();
      setTimeout(() => {
        if (eng.phase === 'lobby' && eng.characterId === 'juraen' && eng.juraen.aimingQ) {
          eng.fireJuraenAimedSpear(() => sound.playJuraenSpearQ());
        }
      }, 420);
    } else {
      eng.trySkillQ();
    }
  }
}

export function lifeRt_clearProjectiles(eng: StickmanGameEngine) : void {

  sound.stopAllSkillAudio(0.07);
  eng.flyingSwords = [];
  eng.thrownDaggers = [];
  eng.triangleDaggers = [];
  eng.bullets = [];
  eng.tossedCoins = [];
  eng.sakuraPetals = [];
  eng.fireWaves = [];
  eng.magicPouches = [];
  eng.stormStrikes = [];
  resetLegacyWave0HeroState(eng.legacyWave0State, eng.denraiMaxAmmo);
  eng.camTilt = 0;
  eng.targetCamTilt = 0;
  eng.takayo.reset();
  eng.oceanor.reset();
  eng.huyiyang.reset();
  eng.cinematicMotion.reset();
  eng.kensei.reset();
  eng.moutte.reset();
  eng.sonLam.reset();
  eng.setAodawaTerrain([], true);
  eng.sonLamGraphics.clear();
  eng.chronos.reset(eng.player?.x ?? ARENA_CENTER_X, eng.arena.groundY, eng.stats.maxHp);
  eng.nagozae.reset();
  eng.zhiming.reset(eng.player?.x ?? ARENA_CENTER_X, eng.arena.groundY);
  eng.tfuneon.reset();
  eng.veldris.reset();
  eng.veldrisAimHoldTimer = 0;
  eng.kohano.reset();
  eng.kohanoBleedTargets.clear();
  eng.enader.reset();
  eng.takiiro.reset();
  eng.centone.reset();
  eng.pilera.reset();
  eng.mscapetank.reset();
  eng.lortencha.reset();
  eng.teamSupportBuffs = createTeamSupportBuffState();
  if (eng.player) eng.player.boeshokoCharge = 0;
  eng.clearPvpDecoys();
  eng.arena.setOverrideScene(null);
  eng.chindMarks.reset();
}

export function lifeRt_setupLobbyStage(eng: StickmanGameEngine) : void {
  clearSoloParty(eng);

  eng.clearFighters();
  lifeRt_clearProjectiles(eng);
  eng.vfx.clear();
  eng.terrain.clear();
  eng.mapPhysics.clear();
  eng.arenaEnv?.clear();
  eng.arena.setBattleWidth?.(DEFAULT_CLASSIC_WIDTH);
  eng.arena.setFloorElevation?.(null, eng.arenaTheme, false);
  eng.entryPortal?.clear();
  eng.squadAi?.clear();
  eng.arena.setFlatFloorVisible(true);
  eng.voidLives = 0;
  eng.voidMaxLives = 0;
  eng.playerCoyoteTimer = 0;
  eng.playerJumpBufferTimer = 0;
  eng.styleFinisher.reset('D');
  eng.expedition.stop();
  eng.finisherSigilGfx.clear();
  eng.activeModifier = null;
  eng.cursedMods = computeCursedBoonMods([]);
  eng.playerDropThroughTimer = 0;
  eng.kazetsu.reset();
  eng.gnyx.reset(
    eng.phase === 'lobby' ? LOBBY_PLAYER_X : ARENA_CENTER_X,
    eng.arena.groundY,
    0
  );
  eng.juraen.reset();
  eng.mujinkafu.reset();
  eng.takayo.reset();
  eng.oceanor.reset();
  eng.huyiyang.reset();
  eng.kensei.reset();
  eng.moutte.reset();
  eng.sonLam.reset();
  eng.setAodawaTerrain([], true);
  eng.sonLamGraphics.clear();
  eng.chronos.reset(LOBBY_PLAYER_X, eng.arena.groundY, eng.stats.maxHp);
  eng.nagozae.reset();
  eng.zhiming.reset(LOBBY_PLAYER_X, eng.arena.groundY);
  eng.veldris.reset();
  eng.kohano.reset();
  eng.kohanoBleedTargets.clear();
  eng.enader.reset();
  eng.takiiro.reset();
  eng.centone.reset();
  eng.pilera.reset();
  eng.mscapetank.reset();
  eng.lortencha.reset();
  eng.teamSupportBuffs = createTeamSupportBuffState();
  eng.liveAlly = null;
  eng.opponentLiveAlly = null;
  eng.coopAllyShield = 0;
  if (eng.player) eng.player.boeshokoCharge = 0;
  eng.clearPvpDecoys();
  eng.arena.setOverrideScene(null);
  eng.chindMarks.reset();
  eng.hazards.clear();
  eng.spawnVortex.clear();
  eng.duelAi.clearAll();
  eng.pendingRelicChoices = null;
  eng.paused = false;
  eng.hitstopTimer = 0;
  eng.combatFeel.reset();
  eng.slowMoTimer = 0;
  eng.camTilt = 0;
  eng.targetCamTilt = 0;
  eng.world.rotation = 0;
  eng.targetZoom = 1;
  eng.chindAimTimer = 0;
  eng.chindGrabbedEnemy = null;
  eng.aetherStormTimer = 0;
  eng.aetherBeamTimer = 0;
  eng.alkoneBloodRageTimer = 0;
  eng.denraiStealthTimer = 0;
  eng.shurunjiStealthTimer = 0;
  eng.opponentGear = null;
  eng.opponentGearDamageScale = 1.0;
  eng.stats = computeHeroStatsWithLoadout(
    eng.characterId,
    eng.getHeroLoadout(eng.characterId),
    getHeroLevel(eng.characterId, eng.heroLevels),
    eng.getHeroCircuit(eng.characterId)
  );
  const char = CHARACTER_DEFINITIONS[eng.characterId];
  eng.player = eng.createFighter({
    isPlayer: true,
    isBoss: false,
    isDummy: false,
    stance: eng.getCharacterStance(),
    hasDualKatanas: char.weaponStyle === 'dual_katana',
    hasSingleDagger: char.weaponStyle === 'throwing_daggers',
    hasLongsword: char.weaponStyle === 'longsword',
    hasRevolver: char.weaponStyle === 'revolver',
    hasMagicStaff: char.weaponStyle === 'magic_staff',
    name: char.name,
    x: LOBBY_PLAYER_X,
    facing: 1,
    scale: 1.12,
    maxHp: eng.stats.maxHp,
    armor: eng.stats.armor,
    magicArmor: eng.stats.magicArmor,
    maxGuardHp: 100,
    palette: char.palette,
    dodgeChance: 0,
    blockChance: 0,
  });
  eng.spawnEnemy('PREVIEW DUMMY', LOBBY_DUMMY_X, DUMMY_PALETTE, 9999, 1.06, false, 0, 0, 120, true);
  eng.lobbyIdleTimer = 2;
  if (eng.enemies[0]) {
    eng.enemies[0].renderer.container.visible = false;
  }
  eng.camX = LOBBY_PLAYER_X;
  eng.camY = eng.arena.groundY - 94;
  eng.targetZoom = 1.04;
}

export function lifeRt_resetRun(eng: StickmanGameEngine) : void {
  clearSoloParty(eng);
  const expansion = eng.mode === 'campaign' && eng.activeExpansionMap
    ? { id: eng.activeExpansionMap.id, stage: eng.activeExpansionStage, mode: eng.activeExpansionMode }
    : null;
  eng.disposeExpansionSystems();
  eng.matchSummary.reset();
  eng.trainingTelemetry.reset();
  if (eng.mode !== 'training') {
    eng.trainingSandbox = false;
  }
  eng.runMaterialDrop = { cores: 0, rubies: 0 };
  eng.activeDamageBucket = null;
  eng.clearFighters();
  lifeRt_clearProjectiles(eng);
  eng.vfx.clear();
  eng.kazetsu.reset();
  eng.gnyx.reset(
    eng.phase === 'lobby' ? LOBBY_PLAYER_X : ARENA_CENTER_X,
    eng.arena.groundY,
    0
  );
  eng.juraen.reset();
  eng.mujinkafu.reset();
  eng.takayo.reset();
  eng.oceanor.reset();
  eng.huyiyang.reset();
  eng.kensei.reset();
  eng.moutte.reset();
  eng.sonLam.reset();
  eng.setAodawaTerrain([], true);
  eng.sonLamGraphics.clear();
  eng.chronos.reset(ARENA_CENTER_X, eng.arena.groundY, eng.stats.maxHp);
  eng.nagozae.reset();
  eng.zhiming.reset(ARENA_CENTER_X, eng.arena.groundY);
  eng.veldris.reset();
  eng.kohano.reset();
  eng.kohanoBleedTargets.clear();
  eng.enader.reset();
  eng.takiiro.reset();
  eng.centone.reset();
  eng.pilera.reset();
  eng.mscapetank.reset();
  eng.lortencha.reset();
  eng.teamSupportBuffs = createTeamSupportBuffState();
  eng.liveAlly = null;
  eng.opponentLiveAlly = null;
  eng.coopAllyShield = 0;
  if (eng.player) eng.player.boeshokoCharge = 0;
  eng.clearPvpDecoys();
  eng.arena.setOverrideScene(null);
  eng.chindMarks.reset();
  eng.hazards.clear();
  eng.spawnVortex.clear();
  eng.duelAi.clearAll();

  eng.stats = computeHeroStatsWithLoadout(
    eng.characterId,
    eng.getHeroLoadout(eng.characterId),
    getHeroLevel(eng.characterId, eng.heroLevels),
    eng.getHeroCircuit(eng.characterId)
  );
  eng.energy = eng.characterId === 'chind' ? 80 : eng.mode === 'duel' || eng.mode === 'pvp_local' ? 50 : 100;
  eng.attackCooldown = 0;
  eng.skillECooldown = 0;
  eng.skillQCooldown = 0;
  eng.dodgeCooldown = 0;
  eng.combo = 0;
  eng.comboTimer = 0;
  eng.passiveHpRegenAcc = 0;
  eng.maxCombo = 0;
  eng.wave = 1;
  eng.defeated = 0;
  eng.waveClearDelay = 0;
  eng.activeRelics = [];
  eng.relicMods = computeRelicModifiers([]);
  eng.pendingRelicChoices = null;
  eng.pendingMutationChoices = null;
  eng.mutationMods = computeMutationMods([]);
  eng.mutationHitCount = 0;
  eng.relicStormConduitCd = 0;
  eng.bossRushKillsThisRun = 0;
  eng.hitstopTimer = 0;
  eng.combatFeel.reset();
  eng.slowMoTimer = 0;
  eng.shakeIntensity = 0;
  eng.targetZoom = 1;
  eng.activeModifier = null;
  eng.cursedMods = computeCursedBoonMods([]);
  eng.styleFinisher.reset('D');
  eng.finisherSigilGfx.clear();
  eng.playerDropThroughTimer = 0;

  const createPlayer = () => {
    const char = CHARACTER_DEFINITIONS[eng.characterId];
    eng.player = eng.createFighter({
      isPlayer: true,
      isBoss: false,
      isDummy: false,
      stance: eng.getCharacterStance(),
      hasDualKatanas: char.weaponStyle === 'dual_katana',
      hasSingleDagger: char.weaponStyle === 'throwing_daggers',
      hasLongsword: char.weaponStyle === 'longsword',
      hasRevolver: char.weaponStyle === 'revolver',
      hasMagicStaff: char.weaponStyle === 'magic_staff',
      name: char.name,
      x: eng.mode === 'duel' ? ARENA_CENTER_X - 240 : ARENA_CENTER_X,
      facing: 1,
      scale: 1.06,
      maxHp: eng.mode === 'duel' ? Math.round(eng.stats.maxHp * 3.2) : eng.stats.maxHp,
      armor: eng.stats.armor,
      magicArmor: eng.stats.magicArmor,
      maxGuardHp: 100,
      palette: char.palette,
      dodgeChance: 0,
      blockChance: 0,
    });
    eng.refreshOpeningShield();
  };
  createPlayer();
  setupSoloParty(eng, createPlayer);

  if (eng.mode === 'expedition') {
    eng.expedition.startNewRun();
    eng.configureBattleArenaGeometry(eng.arenaTheme, true);
    const expInitSeed = computeStageTerrainSeed(eng.arenaTheme, 1);
    eng.terrain.setupForTheme(eng.arenaTheme, null, true, ARENA_CENTER_X, expInitSeed);
    eng.syncArenaFloorAndVoidState(true);
    eng.snapFighterToVoidRockIfNeeded(eng.player);
    eng.camX = ARENA_CENTER_X;
    return;
  } else {
    eng.expedition.stop();
  }

  if (eng.mode === 'duel') {
    eng.terrain.clear();
    eng.configureBattleArenaGeometry(eng.arenaTheme, false);
    eng.syncArenaFloorAndVoidState(true);
    eng.duelAi.startNewMatch(eng.duelOpponentId);
    lifeRt_spawnDuelOpponent(eng);
    eng.camX = ARENA_CENTER_X;
    return;
  }

  eng.campaignVictory = null;
  eng.expansionVictory = null;
  eng.eliteVictory = null;
  eng.rescueVictory = null;
  eng.activeBossCallout = null;
  eng.bossDreadTimer = 4.5 + Math.random() * 3.0;
  eng.eliteRunTimer = 0;
  if (eng.mode === 'elite_battle') {
    eng.expedition.stop();
    setupEliteBattleArenaAndSpawns(eng);
    return;
  }
  if (eng.mode === 'rescue') {
    eng.expedition.stop();
    setupRescueBattleArenaAndSpawns(eng);
    return;
  }
  if (eng.mode === 'campaign') {
    eng.expedition.stop();
    if (expansion) {
      eng.opponentGear = null;
      eng.opponentGearDamageScale = 1;
      eng.wave = expansion.stage;
      eng.activateExpansionStage(expansion.id, expansion.stage, expansion.mode);
      eng.syncBgmScene();
      return;
    }
    const stageDef = getCampaignStageDefinition(eng.campaignMapId, eng.campaignStage);
    eng.arenaTheme = eng.campaignMapId;
    eng.arena.setTheme(eng.campaignMapId);
    eng.configureBattleArenaGeometry(eng.campaignMapId, true);
    eng.activeModifier = stageDef.modifierId;
    const stageSeed = eng.campaignCustomSeed ?? stageDef.defaultSeed;
    eng.terrain.setupForTheme(eng.campaignMapId, eng.activeModifier, true, ARENA_CENTER_X, stageSeed);
    eng.syncArenaFloorAndVoidState(true);
    const campCenter = (eng.arena.arenaLeft + eng.arena.arenaRight) * 0.5;
    eng.mapPhysics.setup(
      eng.campaignMapId,
      eng.arena.groundY,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      campCenter
    );
    eng.snapFighterToVoidRockIfNeeded(eng.player);
    const spawns = buildCampaignStageSpawns(eng.campaignMapId, eng.campaignStage);
    for (const sp of spawns) {
      eng.spawnEnemy(
        sp.name,
        ARENA_CENTER_X + sp.offsetX,
        sp.palette,
        sp.hp,
        sp.scale,
        sp.isBoss,
        sp.dodgeChance,
        sp.blockChance,
        sp.guardHp,
        false,
        sp.archetype
      );
    }
    const spawnedBoss = eng.enemies.find((e) => e.isBoss && e.state !== 'death');
    if (spawnedBoss) {
      eng.opponentGear = generateBossLoadout(spawnedBoss.archetype, spawnedBoss.name, eng.campaignStage);
      eng.opponentGearDamageScale = 1.0;
    } else {
      eng.opponentGear = null;
      eng.opponentGearDamageScale = 1.0;
    }
    eng.wave = eng.campaignStage;
    if (!eng.coopCombat?.isGuestActive()) {
      eng.spawnVortex.setupClassicCampaignStage({
        mapId: eng.campaignMapId,
        stage: eng.campaignStage,
        seed: stageSeed,
        arenaLeft: eng.arena.arenaLeft,
        arenaRight: eng.arena.arenaRight,
        groundY: eng.arena.groundY,
        playerX: eng.player.x,
        resolveSafeX: eng.terrain.isVoidFloatingMode()
          ? (x) => eng.terrain.voidRocks.getSpawnSurfaceNear(x)?.x ?? x
          : undefined,
      });
    }
    eng.squadAi?.clear();
    eng.squadAi?.assignEliteToSquad(
      eng.enemies,
      'campaign',
      eng.campaignStage,
      eng.runDifficulty === 'HARDCORE'
    );
    lifeRt_triggerPvEPortalEntry(eng, eng.campaignMapId, false);
    eng.syncBgmScene();
    return;
  }

  const waveSeed = computeStageTerrainSeed(eng.arenaTheme, 50 + Math.max(1, eng.wave));
  eng.terrain.setupForTheme(
    eng.arenaTheme,
    eng.activeModifier,
    eng.isTerrainEnabled(),
    ARENA_CENTER_X,
    waveSeed
  );
  eng.syncArenaFloorAndVoidState(true);
  if (eng.mode === 'survival' || eng.mode === 'boss_rush') {
    eng.configureBattleArenaGeometry(eng.arenaTheme, true);
    eng.mapPhysics.setup(
      eng.arenaTheme,
      eng.arena.groundY,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      (eng.arena.arenaLeft + eng.arena.arenaRight) * 0.5
    );
  } else {
    eng.configureBattleArenaGeometry(eng.arenaTheme, false);
    eng.mapPhysics.clear();
  }
  eng.snapFighterToVoidRockIfNeeded(eng.player);
  eng.spawnModeWave(1);
  if (eng.mode === 'survival' || eng.mode === 'boss_rush') {
    eng.squadAi?.clear();
    eng.squadAi?.assignEliteToSquad(eng.enemies, eng.mode, 1, eng.runDifficulty === 'HARDCORE');
    lifeRt_triggerPvEPortalEntry(eng, eng.arenaTheme, false);
  } else {
    eng.entryPortal?.clear();
    eng.squadAi?.clear();
    eng.camX = ARENA_CENTER_X + 100;
  }
}

export function lifeRt_triggerPvEPortalEntry(eng: StickmanGameEngine, mapKey: string, isExpansion: boolean) : void {

  if (!eng.player || !eng.entryPortal) return;
  if (eng.mode === 'training' || eng.mode === 'duel' || eng.mode === 'pvp_local') return;
  const arenaLeft = isExpansion ? 0 : eng.arena.arenaLeft;
  const arenaRight = isExpansion ? (eng.activeExpansionMap?.worldWidth ?? 6600) : eng.arena.arenaRight;
  const centerX = isExpansion ? arenaRight * 0.5 : (arenaLeft + arenaRight) * 0.5;
  const voidSafePos =
    mapKey === 'astral_void_spire' && eng.terrain.isVoidFloatingMode()
      ? eng.terrain.voidRocks.getSpawnSurfaceNear(centerX - 480)
      : null;
  const spawn = computePortalEntrySpawn({
    mapKey,
    centerX,
    arenaLeft,
    arenaRight,
    isExpansion,
    voidSafePos,
  });
  eng.player.x = spawn.portalX;
  if (voidSafePos) eng.player.y = voidSafePos.y;
  eng.player.facing = 1;
  eng.player.vx = 0;
  eng.player.invincibleTimer = Math.max(eng.player.invincibleTimer, 0.9);
  let shiftIdx = 0;
  for (const e of eng.enemies) {
    if (e.killed || e.state === 'death' || e.isDummy) continue;
    if (e.x < spawn.minEnemyX) {
      const targetX = Math.min(arenaRight - 140, spawn.minEnemyX + shiftIdx * 95);
      if (mapKey === 'astral_void_spire' && eng.terrain.isVoidFloatingMode()) {
        const rock = eng.terrain.voidRocks.getSpawnSurfaceNear(targetX);
        if (rock) {
          e.x = rock.x;
          e.y = rock.y;
        }
      } else {
        e.x = targetX;
      }
      shiftIdx++;
    }
    e.facing = e.x >= eng.player.x ? -1 : 1;
  }
  const accent = isExpansion
    ? Number.parseInt((eng.activeExpansionMap?.accentHex ?? '#a855f7').replace('#', ''), 16)
    : eng.arena.getThemeMeta().floorLineColor;
  eng.entryPortal.activate(mapKey, spawn.portalX, eng.arena.groundY, accent, spawn.landingX);
  eng.camX = Math.min(arenaRight - 360, Math.max(arenaLeft + 360, spawn.landingX + 140));
}

export function lifeRt_spawnDuelOpponent(eng: StickmanGameEngine) : void {

  const oppDef = CHARACTER_DEFINITIONS[eng.duelOpponentId];
  eng.opponentGear = generateDuelAiLoadout(eng.duelOpponentId);
  const oppBonus = computeOpponentGearBonus(eng.opponentGear);
  eng.opponentGearDamageScale = oppBonus.damageScale;
  const oppHp = Math.round(oppDef.stats.maxHp * 3.6 * oppBonus.hpScale * DUEL_BOT_BALANCE.hp);
  const opp = eng.createFighter({
    isPlayer: false,
    isBoss: false,
    isDummy: false,
    archetype: 'duelist',
    stance: oppDef.id,
    hasDualKatanas: oppDef.weaponStyle === 'dual_katana',
    hasSingleDagger: oppDef.weaponStyle === 'throwing_daggers',
    hasLongsword: oppDef.weaponStyle === 'longsword',
    hasRevolver: oppDef.weaponStyle === 'revolver',
    hasMagicStaff: oppDef.weaponStyle === 'magic_staff',
    name: `${oppDef.name} [AI]`,
    x: ARENA_CENTER_X + 240,
    facing: -1,
    scale: 1.06,
    maxHp: oppHp,
    armor: oppDef.stats.armor + oppBonus.bonusArmor,
    magicArmor: oppDef.stats.magicArmor + oppBonus.bonusMagicArmor,
    maxGuardHp: 110,
    palette: oppDef.palette,
    dodgeChance: 0.42,
    blockChance: 0.35,
  });
  eng.enemies = [opp];
  eng.pushEvent('wave', `ROUND ${eng.duelAi.roundNumber} — VS ${oppDef.name}!`);
}

export function lifeRt_startNextDuelRound(eng: StickmanGameEngine) : void {

  eng.moutte.reset();
  eng.sonLam.reset();
  eng.setAodawaTerrain([], true);
  const char = CHARACTER_DEFINITIONS[eng.characterId];
  const oppDef = CHARACTER_DEFINITIONS[eng.duelOpponentId];
  eng.clearFighters();
  lifeRt_clearProjectiles(eng);
  eng.hazards.clear();
  eng.juraen.reset();
  eng.kazetsu.reset();
  eng.gnyx.reset();
  eng.mujinkafu.reset();
  eng.pilera.reset();
  eng.mscapetank.reset();
  eng.lortencha.reset();
  eng.teamSupportBuffs = createTeamSupportBuffState();
  eng.liveAlly = null;
  eng.opponentLiveAlly = null;
  eng.hitstopTimer = 0;
  eng.combatFeel.reset();
  eng.slowMoTimer = 0;
  eng.camTilt = 0;
  eng.targetCamTilt = 0;
  eng.world.rotation = 0;
  eng.targetZoom = 1;
  eng.chindAimTimer = 0;
  eng.chindGrabbedEnemy = null;
  eng.aetherStormTimer = 0;
  eng.aetherBeamTimer = 0;
  eng.alkoneBloodRageTimer = 0;
  eng.denraiStealthTimer = 0;
  eng.shurunjiStealthTimer = 0;
  eng.paused = false;
  eng.energy = eng.characterId === 'chind' ? 80 : 50;
  eng.skillECooldown = 0;
  eng.skillQCooldown = 0;
  eng.dodgeCooldown = 0;
  eng.attackCooldown = 0;
  eng.combo = 0;

  eng.player = eng.createFighter({
    isPlayer: true,
    isBoss: false,
    isDummy: false,
    stance: eng.getCharacterStance(),
    hasDualKatanas: char.weaponStyle === 'dual_katana',
    hasSingleDagger: char.weaponStyle === 'throwing_daggers',
    hasLongsword: char.weaponStyle === 'longsword',
    hasRevolver: char.weaponStyle === 'revolver',
    hasMagicStaff: char.weaponStyle === 'magic_staff',
    name: char.name,
    x: ARENA_CENTER_X - 240,
    facing: 1,
    scale: 1.06,
    maxHp: Math.round(eng.stats.maxHp * 3.2),
    armor: eng.stats.armor,
    magicArmor: eng.stats.magicArmor,
    maxGuardHp: 100,
    palette: char.palette,
    dodgeChance: 0,
    blockChance: 0,
  });
  eng.refreshOpeningShield();

  eng.duelAi.resetRoundState(
    eng.duelAi.roundNumber >= 3
      ? `FINAL ROUND — VS ${oppDef.name}!`
      : `ROUND ${eng.duelAi.roundNumber} — VS ${oppDef.name}!`
  );
  lifeRt_spawnDuelOpponent(eng);
  eng.camX = ARENA_CENTER_X;
  eng.emitHud(true);
}
