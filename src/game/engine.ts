import {
  SoloParty,
  rescueParty,
  selectPartyPreset,
  setPartyReserve,
  stepReserve,
  switchPartyHero,
  updatePartyPreset,
} from './features/soloParty';
import { createDefaultPartyPresets } from './features/partyPresets';
import { hudRt_buildLazyHeroHudReaders, hudRt_emitHud } from './features/engineHudEmitter';
import { runStepTimeAndWorldPhase } from './features/stepTimeAndWorldPhase';
import { runStepTerrainAndVfxRenderPhase } from './features/stepTerrainAndVfxRenderPhase';
import { runStepHeroControllersPhase } from './features/stepHeroControllersPhase';
import { runStepPostSimAndPvpSyncPhase } from './features/stepPostSimAndPvpSyncPhase';
import { movRt_isPlayerActionLocked, movRt_syncArenaFloorAndVoidState, movRt_handleVoidAbyssFall, movRt_computePlayerEdgeAwareKnockback, movRt_isFighterGrounded, movRt_isAirborne, movRt_performPlayerJump, movRt_tryJump, movRt_tryDeflect, movRt_flushBufferedCombatAction, movRt_holdingRoninFollowup, movRt_waitForRoninRecovery, movRt_tryDodge, movRt_beginAttack, movRt_playAttackStartAudio, movRt_stopEndedAttackAudio } from './features/playerMovementAndAttackStart';
import { rndRt_renderFighterFrame, rndRt_renderShowcaseSpotlight, rndRt_updateCamera, rndRt_renderScreenFlash } from './features/fighterFrameRenderer';
import { phyRt_updateScarf, phyRt_updateFighter, phyRt_triggerTakayoRobotLandingQuake, phyRt_triggerAerialLandingImpact } from './features/fighterPhysicsRuntime';
import { cmbHit_applyHit, cmbHit_handleEnemyKilled, cmbHit_handleDuelRoundEnd } from './features/combatHitExecutor';
import { cmbDef_applyMagicDamage, cmbDef_applyEnemyPostureDamage, cmbDef_checkPlayerDefenseNegation, cmbDef_resolveIncomingHit, cmbDef_applyBlockedHit, cmbDef_tryEnemyReactiveDodge, cmbDef_triggerEnemyDodge, cmbDef_spawnDamageNumber, cmbDef_applyDirectDamage } from './features/combatDefenseAndDirectDamage';
import { eaiRt_updateEnemyAI, eaiRt_launchWalkingEnemyVoidJump } from './features/enemyAiRuntime';
import { spawnRt_createFighter, spawnRt_spawnEnemy, spawnRt_spawnModeWave } from './features/fighterSpawner';
import { lifeRt_previewSkill, lifeRt_clearProjectiles, lifeRt_setupLobbyStage, lifeRt_resetRun, lifeRt_triggerPvEPortalEntry, lifeRt_spawnDuelOpponent, lifeRt_startNextDuelRound } from './features/matchLifecycleRuntime';
import { terRt_buildTerrainCallbacks, terRt_updateNaturalHazards } from './features/stageTerrainRuntime';
import { expRt_activateExpansionStage, expRt_resolveExpansionStageVictory, expRt_buildEnemyTraitContext, expRt_spawnExpansionTriggerZone, expRt_chooseExpeditionEvent, expRt_enterExpeditionCombatNode, expRt_stepCinematicFinisher, expRt_renderFinisherSigil } from './features/expansionAndExpeditionRuntime';
import { pvpVis_handleIncomingPvpHit, pvpVis_applyPvpHitEffects, pvpVis_updateRemotePvpVisuals, pvpVis_spawnRemotePvpStateVfx } from './features/localPvpHitAndVisuals';
import { pvpSes_startLocalPvpMatch, pvpSes_duelSide, pvpSes_stopLocalPvpMatch, pvpSes_bindLocalPvpSyncCallbacks, pvpSes_startLocalPvpRound, pvpSes_buildLocalPvpVisualMeta, pvpSes_syncPvpDecoys, pvpSes_collectLocalPvpLiveFx } from './features/localPvpSessionRuntime';
import { coopRt_startCoopLanSession, coopRt_animateSyncedFighter, coopRt_handleCoopOrSoloPlayerDeath, coopRt_handleCoopRemoteCombatEnd, coopRt_stepCoopSync, coopRt_reconcileGuestEnemies } from './features/coopLanRuntime';
import { cancelHuyiyangChargeQAction, dispatchHeroBasicAttack, dispatchHeroSkillE, dispatchHeroSkillQ, releaseHuyiyangChargedQAction } from './heroes/actions/heroActionRegistry';
import { tickAttackState } from './heroes/actions/attackStateTick';
import { duelOpp_updateDuelOpponent } from './features/duelOpponentUpdater';
import { w0_buildRoninHost, w0_buildAlkoneHost, w0_buildDenraiHost, w0_buildChindHost, w0_buildAetherHost, w0_fireRoninAimedSwords, w0_summonRoninTenSwords, w0_updateFlyingSwords, w0_spawnAlkoneThrownDagger, w0_updateThrownDaggers, w0_updateTriangleDaggers, w0_tryAlkoneBlinkToDagger, w0_startDenraiReload, w0_getCoinAngleInfo, w0_fireDenraiShot, w0_updateBullets, w0_getDenraiHighNoonPath, w0_highNoonHits, w0_startDenraiHighNoon, w0_spawnDenraiCoin, w0_updateTossedCoins, w0_getChindRadarAngle, w0_fireChindSpearE, w0_tryChindSubstitute, w0_clearChindPetalsOnHit, w0_triggerChindSakuraShatter, w0_findSafeSakuraPetal, w0_performChindPetalBlinkSlash, w0_performChindPetalBlinkToPetal, w0_buildChinDMarksCtx, w0_completeChindPetalSlashRetreat, w0_tryChindGrabThrow, w0_toggleChindPetalRecall, w0_countNearbySakuraPetals, w0_updateSakuraPetals, w0_activateDenraiBackstepFocus, w0_spawnRoninFireWave, w0_updateFireWaves, w0_spawnAetherMagicPouch, w0_updateMagicPouches, w0_updateStormStrikes } from './heroes/hosts/wave0HostFactory';
import { w1_getComboStepNumber, w1_triggerGNyxPuppetSync, w1_applyGNyxDirectDamage, w1_juraenAimReach, w1_tryJuraenSprint, w1_confirmJuraenLeap, w1_tryJuraenTransform, w1_fireJuraenAimedSpear, w1_finishJuraenSpearThrow, w1_fireJuraenCannonBasic, w1_getJuraenEnemyTargets, w1_isJuraenAlternateBasic, w1_applyJuraenDirectDamage, w1_tryMujinkafuSheathe, w1_buildMujinkafuCtx, w1_applyNewHeroDirectDamage, w1_startTakayoRocketPunch, w1_aimTakayoRocketPose, w1_updateTakayoRocketPunch, w1_buildTakayoCtx, w1_buildOceanorCtx } from './heroes/hosts/wave1HostFactory';
import { w2_hideHuyiyangAimPreview, w2_buildHuyiyangCtx, w2_buildKenseiCtx, w2_buildChronosCtx, w2_buildNagozaeCtx, w2_buildZhiMingCtx, w2_buildTFuneonCtx, w2_buildVeldrisCtx } from './heroes/hosts/wave2HostFactory';
import { moutte_moutteCenter, moutte_mouttePoseOverride, moutte_lockMoutteTarget, moutte_fireMoutteQ, moutte_activateMoutte, moutte_updateMoutte, moutte_moutteTargets } from './heroes/moutteEngineBridge';
import { sl_releaseAchikoQ, sl_achikoAimPoint, sl_achikoAimEffect, sl_trySonLamAction, sl_cancelAodawaAim, sl_isAodawaPlacing, sl_aodawaPlacementY, sl_fighterHead, sl_sonLamTargets, sl_trackPvpShot, sl_stopSonLamShot, sl_sendSonLamHit, sl_applyAchikoBleed, sl_aodawaLeapRange, sl_prepareAodawaLeap, sl_aodawaLeapDestination, sl_aodawaFloorY, sl_aodawaLandingY, sl_limitAodawaMovement, sl_stoneStopsBlink, sl_aodawaRidgeBase, sl_applyAodawaImpact, sl_aodawaAttackMultiplier, sl_controlMoveMultiplier, sl_tickHeroControlDebuffs, sl_buildDuelSonLamContext, sl_buildSonLamContext, sl_updateSonLam, sl_setAodawaTerrain } from './heroes/sonLamEngineBridge';
import { cmdsetVirtualAim, cmdsetVirtualMove, cmdvirtualAttack, cmdvirtualDeflect, cmdvirtualDodge, cmdvirtualJump, cmdvirtualSkillEDown, cmdvirtualSkillEUp, cmdvirtualSkillF, cmdvirtualSkillQ, cmdvirtualSkillR, computeAimWorldFromVector, syncMouseScreenFromWorld } from './features/playerCommandDispatch';
import { applyKeyDownInput, applyKeyUpInput, buildMinimapSnapshot, captureDuelInput, capturePointerInput, extendDuelStrokeInput, inpgetMouseWorldPos, inphandleKeyDown, inphandleKeyUp, inphandleMouseDown, inphandleMouseMove, inphandleMouseUp, inpreplayDuelControl, pressPointerInput, releasePointerInput, screenToWorldPos } from './features/playerInputController';
import { type RoninEntry } from './rig/roninPoses';
import { MoutteController } from './heroes/moutte';
import { COMBAT_RESOLVE, hasCombatResolve } from './features/combatResolve';
import { battleRandom } from './features/duelRandom';
import { type MinimapSnapshot } from './features/minimap';
import { type DenraiCombatHost } from './heroes/denrai';
import { type RoninCombatHost, triggerRoninQLandingStunAction } from './heroes/ronin';
import { type AlkoneCombatHost, applyAlkoneBloodRageHitBonusAction } from './heroes/alkone';
import { type ChindCombatHost } from './heroes/chind';
import { type AetherCombatHost } from './heroes/aether';
import { PVE_BALANCE, isPveEnemy } from './features/pveBalance';
import { healLivingFighter } from './features/revivalRules';
import {
  MatchSummaryTracker,
  classifySkillBucket,
  type SkillDamageBucket,
} from './features/matchSummary';
import { buildMatchSummaryLabels, computeEffectiveArmorValue, computeEffectiveMagicArmorValue, mitigateArmorDamageBonus } from './features/engineCombatMath';
import { NATURAL_HAZARDS, NATURAL_LABELS } from './features/naturalHazards';
import { MapPhysicsController } from './features/mapPhysics';
import {
  ArenaEnvironmentController,
  DEFAULT_CLASSIC_WIDTH,
  getBattleWidthForMap,
} from './features/arenaEnvironment';
import { COOP_COMBAT_CONFIG, CoopCombatController, rollCoopEmeraldDrop } from './features/coopCombatSync';
import type { CoopLanClient } from './features/coopLanClient';
import type { CoopCombatEndPacket, CoopEnemyNetState, CoopLaunchPayload } from './features/coopLanTypes';
import { StageEntryPortalController } from './features/stageEntryPortal';
import { SquadAiDirector } from './features/squadAiDirector';
import { EXPEDITION_MUTATION_BY_ID, ExpeditionMutationDefinition, ExpeditionMutationId, computeMutationMods } from './features/expeditionMutations';
import { CIRCUIT_NODE_BY_ID, CircuitAdvisorStyleId, CircuitNodeId, HeroCircuitState, STARTER_CIRCUIT_CORES, STARTER_CRIMSON_RUBIES, circuitLibraryFromSave, isSpecializationMaterialUnlocked, sanitizeHeroCircuitState, sanitizeHeroCircuitsMap } from './features/heroCircuitGrid';
import { Application, Assets, Container, Graphics, Sprite, Text } from 'pixi.js';
import { FrameClock, FrameMonitor, STEP_SECONDS } from './features/frameTiming';
import 'pixi.js/prepare';
import { ARENA_THEMES, ArenaScene } from './arena';
import { BALANCE_RULES, EXPANSION_MAP_BY_ID, createDefaultExpansionProgress, isExpansionMapId, isExpansionStageUnlocked } from '../config/balanceRules';
import { CampaignJourney } from './features/campaignJourney';
import { enforceCampaignGateBounds, renderCampaignJourney, restoreCampaignCheckpoint, updateCampaignJourney, type CampaignEnemyCheckpoint } from './features/campaignJourneyRuntime';
import { SpawnVortexController } from './features/spawnVortex';
import type {
  DifficultyMode,
  ExpansionMapConfig,
  ExpansionMapId,
  ExpansionProgressState,
  ExpansionVictorySummary,
  HazardAlertHudState,
} from '../types/mapExpansion';
import { WideMapCameraController } from './features/wideMapCamera';
import { TrainingTelemetryTracker } from './features/trainingTelemetry';
import { TriggerZoneSpawner, killEntityTweens, type TriggerZoneDefinition } from './features/triggerZoneSpawner';
import { TacticalAiPacingManager } from './features/tacticalAiPacing';
import { HazardManager } from './features/hazardManager';
import { EnemyTraitSystem, type EnemyTraitUpdateContext } from './features/enemyTraits';
import { AttackSpec, PLAYER_ATTACKS } from './attacks';
import { BgmScene, sound } from './audio';
import {
  CHARACTER_DEFINITIONS,
  CHARACTER_LIST,
} from './classes';
import { tr, tx } from '../i18n/i18n';
import { EMPTY_LOADOUT, STARTER_SOULS, createStarterInventory } from './features/gearCatalog';
import { ComputedPlayerStats, DEFAULT_GACHA_PITY, computeHeroStatsWithLoadout, generateShopRotation, sanitizeLoadoutForInventory } from './features/gearEngine';
import {
  GachaPityState,
  GachaPullResult,
  HeroLoadout,
  InventoryState,
  OpponentGearSnapshot,
  ShopRotationState,
} from './features/gearTypes';
import {
  DEFAULT_EMERALD_GACHA_PITY,
  DEFAULT_HERO_GACHA_PITY,
  EmeraldGachaPullResult,
  HeroRecruitPullResult,
  STARTER_EMERALDS,
  STARTER_HERO_ID,
  isHeroOwned,
} from './features/heroTierSystem';
import { getHeroLevel } from './features/heroProgression';
import {
  applyCircuitAdvisorOwnedNodesInEconomy,
  applyHeroLoadoutToEconomy,
  bulkSalvageExtrasInEconomy,
  buyHeroDirectInEconomy,
  buyShopGearInEconomy,
  buyShopRuneInEconomy,
  consultCircuitAdvisorInEconomy,
  EconomyStateBag,
  editCircuitInEconomy,
  forgeCircuitCoreInEconomy,
  fuseHeroShardsInEconomy,
  useCircuitLineTicketInEconomy as redeemCircuitLineTicket,
  recruitHeroInEconomy,
  refreshShopRotationInEconomy,
  rollEmeraldGachaInEconomy,
  rollGearGachaInEconomy,
  salvageGearInEconomy,
  salvageRuneInEconomy,
  saveCircuitAdvisorBlueprintInEconomy,
  SellItemSelection,
  sellSelectedItemsInEconomy,
  unlockCircuitNodeInEconomy,
  upgradeHeroLevelInEconomy,
} from './features/progressionEconomyService';
import { FighterRenderer } from './fighterRenderer';
import { destroyPixiAppSafely, initPixiAppWithFallback } from './render/pixiBootstrap';
import { CinematicMotionController } from './features/gsapMotion';
import { HeroHudLazyReaders, HudMetaSliceCache } from './features/heroHudRegistry';
import { LegacyWave0HeroState } from './features/legacyHeroReset';
import {
  ArenaThemeId,
  CharacterId,
  CoinZone,
  EnemyArchetype,
  EmeraldGachaPityState,
  FighterPalette,
  FighterState,
  GameMode,
  HeroGachaPityState,
  HeroStatusPill,
  HudSnapshot,
  RelicDefinition,
  RelicId,
  TrainingDummyMode,
  TelegraphKind,
  Vec2,
} from './types';
import { ComputedRelicMods, clearSaveData, computeRelicModifiers, createDefaultSave, loadSaveData, normalizeSaveData, type PersistentSaveData, type ProgressStorage, saveProgress } from './features/relicsAndSave';
import { EnemyHazardsManager } from './features/enemiesAndBosses';
import { BESTIARY_CATALOG, BestiaryProgressData, isTrackableBestiaryArchetype } from './features/bestiaryCatalog';
import { CombatFeelController, STAGGER_FINISHER_HP_RATIO } from './features/combatFeel';
import { DuelAiController } from './features/duelAi';
import { LocalPvpSyncController } from './features/localPvpSync';
import { rollPvpWinReward, type PvpMatchReward } from './features/localPvpRewards';
import { LocalPvpDuel, type DuelControl, type DuelSide, type DuelWire, type OceanorCarry } from './features/localPvpDuel';
import { LocalPvpVfxRenderer } from './features/localPvpVfx';
import { PvpHeroBridge } from './features/pvpHeroBridge';
import { PvpHeroVisualMeta, PvpHitPacket, PvpLiveFxItem, PvpLoadout, PvpMatchStartPayload, PvpSlot } from './features/localPvpTypes';
import { preloadImpactFlare, VfxManager } from './vfx';
import { KazetsuController } from './heroes/kazetsu';
import { GNyxController } from './heroes/gnyx';
import { JuraenController } from './heroes/juraen';
import { PVP_TUNING, SkillEnv } from './heroes/sharedSkills';
import { MujinkafuController, MujinkafuUpdateContext } from './heroes/mujinkafu';

import { ARENA_CENTER_X, Fighter, FireWave, FlyingSword, LOBBY_PLAYER_X, MagicPouch, RevolverBullet, SakuraPetal, StormStrike, ThrownDagger, TossedCoin, TriangleDagger } from './engineTypes';
import { TakayoController, TAKAYO_ROBOT_BONUS_ARMOR, TAKAYO_ROBOT_BONUS_MAGIC_ARMOR } from './heroes/takayo';
import { OceanorController } from './heroes/oceanor';
import { HuyiyangController } from './heroes/huyiyang';
import { KenseiController } from './heroes/kensei';
import { ChronosController } from './heroes/chronos';
import { NagozaeController } from './heroes/nagozae';
import { ZhiMingController } from './heroes/zhiming';
import { TFuneonController } from './heroes/tfuneon';
import { VeldrisController, VeldrisUpdateContext } from './heroes/veldris';
import { KohanoController, KOHANO_CONFIG } from './heroes/kohano';
import { EnaderController, ENADER_CONFIG } from './heroes/enader';
import { TakiiroController } from './heroes/takiiro';
import { SonLamController, type SonLamContext, type SonLamHit, type SonLamShotPath } from './heroes/sonLam';
import { type AodawaRidge, type AodawaStoneStep } from './heroes/aodawa';
import { CentoneController } from './heroes/centone';
import { PileraController } from './heroes/pilera';
import { MsCapetankController } from './heroes/mscapetank';
import { LortenchaController } from './heroes/lortencha';
import {
  createTeamSupportBuffState,
  type LiveAllyRuntimeState,
  type LiveAllyStance,
} from './heroes/supportTeamBus';
import { BOESHOKO_CHARGE_SECONDS } from './heroes/boeshoko';
import { type SonLamAction, type SonLamId } from './heroes/sonLamAttacks';
import { ChinDMarksController } from './heroes/chindMarks';
import { StageTerrainCallbacks, StageTerrainManager } from './features/stageTerrain';
import { FinisherCandidate, StyleAndFinisherManager } from './features/styleAndFinisher';
import { ComputedCursedMods, ExpeditionRunManager, computeCursedBoonMods } from './features/expeditionMode';
import { STAGES_PER_MAP, createDefaultCampaignProgress, getCampaignStageDefinition, isCampaignStageUnlocked } from './features/campaignMode';
import type { Locale } from '../i18n/types';
import {
  createDefaultStoryProgress,
  markStorySceneSeen as markStorySceneSeenPure,
  type StoryProgressData,
} from './features/storyProgress';
import {
  createDefaultEliteProgress,
  isEliteContractUnlocked,
  type EliteContractId,
  type EliteProgressData,
  type EliteTier,
  type EliteVictorySummary,
} from './features/eliteBattle';
import {
  createDefaultCelestialGateState,
  openCelestialGateInState,
  socketAllOwnedCelestialStones,
  socketCelestialStoneInState,
  type CelestialGateState,
  type CelestialStoneDropEvent,
  type CelestialStoneId,
} from './features/celestialGate';
import {
  RESCUE_MISSION_BY_HERO,
  canStartRescueMission,
  isLegendaryRescueHeroId,
  createDefaultRescueProgress,
  discoverCluesForArchetype,
  evaluateEarnedCrossModeSeals,
  type LegendaryHeroId,
  type RescueProgressState,
  type RescueRunSummary,
} from './features/rescueMode';
import type { ActiveRescueRunState } from './features/rescueRuntime';
import {
  ArenaModifierId,
  CampaignProgressData,
  CampaignVictorySummary,
  ExpeditionNodeView,
  StyleRankGrade,
} from './types';

export class StickmanGameEngine {
  /** @internal */ app: Application | null = null;
  /** @internal */ hostEl: HTMLElement;
  /** @internal */ onHudUpdate: (snapshot: HudSnapshot) => void;

  /** @internal */ world = new Container();
  /** @internal */ lobbyArt?: Sprite;
  /** @internal */ arena = new ArenaScene();
  /** @internal */ fighterLayer = new Container();
  /** @internal */ vfx = new VfxManager();
  /** @internal */ screenFlash = new Graphics();

  /** @internal */ player!: Fighter;
  /** @internal */ enemies: Fighter[] = [];
  /** @internal */ flyingSwords: FlyingSword[] = [];
  /** @internal */ thrownDaggers: ThrownDagger[] = [];
  /** @internal */ triangleDaggers: TriangleDagger[] = [];
  /** @internal */ bullets: RevolverBullet[] = [];
  /** @internal */ tossedCoins: TossedCoin[] = [];
  /** @internal */ sakuraPetals: SakuraPetal[] = [];
  /** @internal */ fireWaves: FireWave[] = [];
  /** @internal */ magicPouches: MagicPouch[] = [];
  /** @internal */ stormStrikes: StormStrike[] = [];
  /** @internal */ nextId = 1;

  /** @internal */ keys = new Set<string>();
  /** @internal */ phase: 'lobby' | 'playing' | 'gameover' = 'lobby';
  /** @internal */ paused = false;
  /** @internal */ mode: GameMode = 'survival';
  /** @internal */ trainingDummyMode: TrainingDummyMode = 'guard';
  /** @internal */ trainingSandbox = false;
  /** @internal */ trainingTelemetry = new TrainingTelemetryTracker();

  // Character Kit & Gear/Rune Build Progression
  /** @internal */ characterId: CharacterId = STARTER_HERO_ID;
  /** @internal */ inventory: InventoryState = createStarterInventory();
  private heroLoadouts: Partial<Record<CharacterId, HeroLoadout>> = {};
  private circuitLibrary: CircuitNodeId[] = [];
  /** @internal */ tacticDodgeUsed = false;
  private heroCircuits: Partial<Record<CharacterId, HeroCircuitState>> = {};
  /** @internal */ heroLevels: Partial<Record<CharacterId, number>> = { [STARTER_HERO_ID]: 1 };
  /** @internal */ heroCopies: Partial<Record<CharacterId, number>> = {};
  /** @internal */ heroShards: Partial<Record<CharacterId, number>> = {};
  private heroGachaPity: HeroGachaPityState = { ...DEFAULT_HERO_GACHA_PITY };
  private emeraldGachaPity: EmeraldGachaPityState = { ...DEFAULT_EMERALD_GACHA_PITY };
  private gachaPity: GachaPityState = { ...DEFAULT_GACHA_PITY };
  private shopRotation: ShopRotationState = generateShopRotation(0);
  /** @internal */ opponentGear: OpponentGearSnapshot | null = null;
  /** @internal */ opponentGearDamageScale = 1.0;
  /** @internal */ stats: ComputedPlayerStats = computeHeroStatsWithLoadout(STARTER_HERO_ID, null, 1);
  /** @internal */ souls = STARTER_SOULS;
  /** @internal */ emeralds = STARTER_EMERALDS;
  /** @internal */ circuitCores = STARTER_CIRCUIT_CORES;
  /** @internal */ crimsonRubies = STARTER_CRIMSON_RUBIES;
  /** @internal */ circuitForges = 0;
  /** @internal */ circuitLineTickets = 0;
  /** @internal */ playerShield = 0;
  /** @internal */ playerMaxShield = 0;

  // Combat resources & cooldowns
  /** @internal */ energy = 100;
  /** @internal */ readonly maxEnergy = 100;
  /** @internal */ attackCooldown = 0;
  /** @internal */ attackMaxCooldown = 0.55;
  /** @internal */ skillECooldown = 0;
  private readonly baseSkillECooldown = 4.5;
  /** @internal */ skillQCooldown = 0;
  /** @internal */ readonly baseSkillQCooldown = 8.0;
  /** @internal */ dodgeCooldown = 0;
  /** @internal */ readonly baseDodgeCooldown = 0.78;
  /** @internal */ readonly kazetsu = new KazetsuController();
  /** @internal */ readonly gnyx = new GNyxController();
  /** @internal */ readonly juraen = new JuraenController();
  /** @internal */ readonly mujinkafu = new MujinkafuController();
  /** @internal */ readonly takayo = new TakayoController();
  /** @internal */ readonly oceanor = new OceanorController();
  /** @internal */ oceanorCarry?: OceanorCarry;
  /** @internal */ readonly huyiyang = new HuyiyangController();
  /** @internal */ readonly cinematicMotion = new CinematicMotionController();
  /** @internal */ denraiAimAngle = 0;
  /** @internal */ denraiAimHoldTimer = 0;
  /** @internal */ huyiyangThrowAimAngle = -0.35;
  /** @internal */ readonly kensei = new KenseiController();
  /** @internal */ readonly chronos = new ChronosController();
  /** @internal */ readonly nagozae = new NagozaeController();
  /** @internal */ readonly zhiming = new ZhiMingController();
  /** @internal */ readonly tfuneon = new TFuneonController();
  /** @internal */ readonly veldris = new VeldrisController();
  /** @internal */ readonly kohano = new KohanoController();
  /** @internal */ readonly enader = new EnaderController();
  /** @internal */ readonly takiiro = new TakiiroController();
  /** @internal */ readonly centone = new CentoneController();
  /** @internal */ readonly pilera = new PileraController();
  /** @internal */ readonly mscapetank = new MsCapetankController();
  /** @internal */ readonly lortencha = new LortenchaController();
  /** @internal */ teamSupportBuffs = createTeamSupportBuffState();
  /** @internal */ liveAlly: LiveAllyRuntimeState<Fighter> | null = null;
  /** @internal */ opponentLiveAlly: LiveAllyRuntimeState<Fighter> | null = null;
  /** @internal */ liveAllyPreferredStance: LiveAllyStance = 'follow';
  /** @internal */ coopAllyShield = 0;
  /** @internal */ enaderAimAngle = 0;
  /** @internal */ kohanoBleedTargets = new Map<number, { timer: number; tickAcc: number; dps: number }>();
  /** @internal */ readonly pvpDecoyLayer = new Container();
  /** @internal */ readonly pvpDecoyHpGfx = new Graphics();
  /** @internal */ readonly pvpEnaderNpcRenderers = new Map<number, FighterRenderer>();
  /** @internal */ readonly moutte = new MoutteController();
  /** @internal */ readonly duelMoutte = new MoutteController();
  /** @internal */ sonLam = new SonLamController();
  /** @internal */ aodawaStoneSteps: AodawaStoneStep[] = [];
  /** @internal */ pvpAodawaImpact?: SonLamHit['aodawa'];
  /** @internal */ readonly pvpAodawaRidgeAges = new Map<AodawaRidge, number>();
  /** @internal */ readonly duelSonLam = new SonLamController();
  /** @internal */ readonly sonLamGraphics = new Graphics();
  /** @internal */ pvpShots: Array<{ path: SonLamShotPath; damage: number }> = [];
  /** @internal */ pvpAchikoBleed?: { seconds: number; dps: number };
  /** @internal */ lanTimeFrozen = false;
  /** @internal */ pvpMoutteLockedHit = false;
  /** @internal */ pvpAodawaTrueDamage = 0;
  /** @internal */ veldrisAimAngle = 0;
  /** @internal */ veldrisAimHoldTimer = 0;
  /** @internal */ readonly chindMarks = new ChinDMarksController();
  /** @internal */ readonly hazards = new EnemyHazardsManager();
  /** @internal */ readonly duelAi = new DuelAiController();
  /** @internal */ duelOpponentId: CharacterId = 'denrai';
  /** @internal */ readonly pvpSync = new LocalPvpSyncController();
  /** @internal */ duelSession?: LocalPvpDuel;
  /** @internal */ otherSide?: StickmanGameEngine;
  /** @internal */ duelPartner?: StickmanGameEngine;
  /** @internal */ duelAim?: Vec2;
  /** @internal */ sharedScreen?: { width: number; height: number };
  private pendingPvpPackets: DuelWire[] = [];
  /** @internal */ readonly pvpVfx = new LocalPvpVfxRenderer();
  /** @internal */ pvpPlayerMarker?: Text;
  /** @internal */ readonly pvpBridge = new PvpHeroBridge();
  /** @internal */ prevZhiMingDragonActive = false;
  /** @internal */ prevMujinkafuDrawingQ = false;
  /** @internal */ pvpPingMs = 0;
  /** @internal */ pvpMatchPayload: PvpMatchStartPayload | null = null;
  /** @internal */ pvpMatchReward: PvpMatchReward | null = null;
  /** @internal */ prePvpSelection: { character: CharacterId; arena: ArenaThemeId } | null = null;
  /** @internal */ lastRemotePvpState: FighterState = 'idle';
  /** @internal */ lastRemotePvpStateTime = 0;
  // Programmatic controls also used by deterministic duel input replay.
  /** @internal */ virtualMoveX: -1 | 0 | 1 = 0;
  /** @internal */ virtualMoveY: -1 | 0 | 1 = 0;
  /** @internal */ virtualAimActive = false;
  /** @internal */ virtualAimWorld: Vec2 | null = null;

  /** @internal */ readonly hudMetaCache = new HudMetaSliceCache();

  // Roguelike Relics, Arena Theme & Persistent Save State
  /** @internal */ arenaTheme: ArenaThemeId = 'crimson_moon';
  /** @internal */ activeRelics: RelicId[] = [];
  /** @internal */ relicMods: ComputedRelicMods = computeRelicModifiers([]);
  /** @internal */ pendingRelicChoices: RelicDefinition[] | null = null;
  /** @internal */ pendingMutationChoices: ExpeditionMutationDefinition[] | null = null;
  /** @internal */ mutationMods = computeMutationMods([]);
  /** @internal */ mutationHitCount = 0;
  /** @internal */ relicStormConduitCd = 0;
  /** @internal */ bestWave = 1;
  /** @internal */ bestBossKills = 0;
  /** @internal */ bestExpeditionAct = 1;
  /** @internal */ bestExpeditionStage = 0;
  /** @internal */ highestStyleRank: StyleRankGrade = 'D';
  /** @internal */ bossRushKillsThisRun = 0;

  // Multi-Tier Interactive Arena, Style Rank D-SSS & Sakuga Finisher, and 3-Act Expedition
  /** @internal */ readonly terrain = new StageTerrainManager(560);
  /** @internal */ readonly styleFinisher = new StyleAndFinisherManager();
  /** @internal */ readonly expedition = new ExpeditionRunManager();
  /** @internal */ readonly finisherSigilGfx = new Graphics();
  /** @internal */ readonly flyingTelegraphGfx = new Graphics();
  /** @internal */ readonly showcaseSpotlightGfx = new Graphics();
  /** @internal */ activeModifier: ArenaModifierId | null = null;
  /** @internal */ cursedMods: ComputedCursedMods = computeCursedBoonMods([]);
  /** @internal */ playerDropThroughTimer = 0;
  /** @internal */ playerCoyoteTimer = 0;
  /** @internal */ playerJumpBufferTimer = 0;
  /** @internal */ voidLives = 0;
  /** @internal */ voidMaxLives = 0;
  /** @internal */ revivalMapTheme: ArenaThemeId | null = null;
  private static readonly COYOTE_TIME_SEC = 0.12;
  private static readonly JUMP_BUFFER_SEC = 0.13;

  // 5-Map x 15-Stage Campaign, Bestiary Discovery & Solo Hero Showcase
  /** @internal */ campaignProgress: CampaignProgressData = createDefaultCampaignProgress();
  /** @internal */ expansionProgress: ExpansionProgressState = createDefaultExpansionProgress();
  /** @internal */ activeExpansionMap: ExpansionMapConfig | null = null;
  /** @internal */ readonly wideMapCamera = new WideMapCameraController();
  /** @internal */ readonly triggerZones = new TriggerZoneSpawner();
  /** @internal */ readonly tacticalAi = new TacticalAiPacingManager();
  /** @internal */ readonly enemyTraits = new EnemyTraitSystem();
  /** @internal */ readonly hazardManager = new HazardManager();
  /** @internal */ readonly mapPhysics = new MapPhysicsController();
  /** @internal */ readonly arenaEnv = new ArenaEnvironmentController();
  /** @internal */ readonly coopCombat = new CoopCombatController();
  /** @internal */ coopAlly: Fighter | null = null;
  /** @internal */ coopClient: CoopLanClient | null = null;
  /** @internal */ coopKeyFDown = false;
  /** @internal */ coopBypassUnlock = false;
  /** @internal */ readonly entryPortal = new StageEntryPortalController();
  /** @internal */ readonly squadAi = new SquadAiDirector();
  /** @internal */ lastHazardAlert: HazardAlertHudState = { active: false, label: null, type: null, countdownSec: 0 };
  /** @internal */ lastToxicCloudPlayerFlag = false;
  /** @internal */ campaignMapId: ArenaThemeId = 'crimson_moon';
  /** @internal */ campaignStage = 1;
  /** @internal */ campaignCustomSeed: number | null = null;
  /** @internal */ campaignVictory: CampaignVictorySummary | null = null;
  /** @internal */ expansionVictory: ExpansionVictorySummary | null = null;
  /** @internal */ eliteVictory: EliteVictorySummary | null = null;
  /** @internal */ readonly language: Locale = 'vi';
  /** @internal */ storyProgress: StoryProgressData = createDefaultStoryProgress();
  /** @internal */ eliteProgress: EliteProgressData = createDefaultEliteProgress();
  /** @internal */ celestialGate: CelestialGateState = createDefaultCelestialGateState();
  /** @internal */ recentCelestialStoneDrop: CelestialStoneDropEvent | null = null;
  /** @internal */ rescueProgress: RescueProgressState = createDefaultRescueProgress();
  /** @internal */ activeRescueRun: ActiveRescueRunState | null = null;
  /** @internal */ rescueVictory: RescueRunSummary | null = null;
  /** @internal */ activeEliteContract: { contractId: EliteContractId; tier: EliteTier } | null = null;
  /** @internal */ eliteRunTimer = 0;
  /** @internal */ activeBossCallout: { id: number; speakerName: string; textKey: string; accentHex: string; remainingSec: number } | null = null;
  /** @internal */ bossCalloutSeq = 0;
  /** @internal */ bossDreadTimer = 5.5;
  /** @internal */ runMaterialDrop: { cores: number; rubies: number } = { cores: 0, rubies: 0 };
  /** @internal */ activeExpansionStage = 1;
  /** @internal */ activeExpansionMode: DifficultyMode = 'NORMAL';
  /** @internal */ readonly campaignJourney = new CampaignJourney<CampaignEnemyCheckpoint>();
  /** @internal */ readonly campaignJourneyGraphics = new Graphics();
  /** @internal */ readonly spawnVortex = new SpawnVortexController();
  /** @internal */ campaignCheckpointRestoring = false;
  /** @internal */ runDifficulty: DifficultyMode = 'NORMAL';
  private bestiaryProgress: BestiaryProgressData = {};
  /** @internal */ showcaseMode = false;
  /** @internal */ readonly matchSummary = new MatchSummaryTracker();
  /** @internal */ activeDamageBucket: SkillDamageBucket | null = null;

  // Character-specific active buff states
  /** @internal */ roninConnected = false;
  /** @internal */ roninEntry: RoninEntry = 'ready';
  /** @internal */ roninDmgResistTimer = 0; // 3.0s 20% Damage Reduction after Q ground slam
  /** @internal */ roninSwordIntent = 0; // 0..5 stacks -> 5th triggers Twin Fire Wave + heal 12 HP + Speed!
  /** @internal */ roninAimingQTimer = 0; // 0..7.0s manual aerial aim window (cancel -> 90% Q CD refund!)
  /** @internal */ roninQSwordsFired = false;
  /** @internal */ roninQAimTarget: Vec2 | null = null;
  /** @internal */ roninQPostFireTimer = 0;
  /** @internal */ roninSpeedBoostTimer = 0; // 3.0s +15% Move Speed from Kiếm Ý!
  /** @internal */ alkoneBloodEdgeTimer = 0; // 4.0s +20% Phys DMG after 3-Dagger X-Cross!
  /** @internal */ denraiFocusTimer = 0; // 11.0s +30% Vision + Unblockable Basic Shots on step-back!
  /** @internal */ denraiRetreatAcc = 0;
  /** @internal */ alkoneBloodRageTimer = 0;
  /** @internal */ alkoneBloodRageElapsed = 0;
  /** @internal */ alkoneRageStacks = 0;
  /** @internal */ alkoneUltConnected = false;
  /** @internal */ alkoneDaggersCollected = 0;
  /** @internal */ alkonePrimedStabTimer = 0;
  /** @internal */ alkoneEyeFlashTimer = 0;
  /** @internal */ alkoneBasicStrikes = 0; // 0..5 -> every 5 basic attacks triggers 3.0s basic attack cooldown!
  /** @internal */ alkoneOverheatPending = false;
  /** @internal */ alkoneBlinkCooldown = 0; // [R] Blink directly to active dagger!

  // Denrai Cowboy Gunslinger states
  /** @internal */ denraiAmmo = 6;
  /** @internal */ readonly denraiMaxAmmo = 6;
  /** @internal */ denraiReloadTimer = 0;
  /** @internal */ denraiStealthTimer = 0;
  /** @internal */ shurunjiStealthTimer = 0;
  /** @internal */ denraiHatGlintTimer = 0;
  /** @internal */ highNoonSunsetAlpha = 0;
  /** @internal */ highNoonDiagonalSlash = 0;

  // ChinD Super-Assassin states
  /** @internal */ chindAimTimer = 0; // 3.0s real-time slow-mo radar aim!
  /** @internal */ chindRadarPhase = 0; // Continuous up/down oscillation (NO auto-aim!)
  /** @internal */ chindLockedAngle = 0;
  /** @internal */ chindFireChainTimer = 0;
  /** @internal */ chindFireEndX = 0;
  /** @internal */ chindFireEndY = 0;
  /** @internal */ chindSubstituteTimer = 0; // Up to 60s waiting for first incoming hit!
  /** @internal */ chindGrabCooldown = 0;
  /** @internal */ chindGrabbedEnemy: Fighter | null = null;
  /** @internal */ chindLobbyAutoFireE = false;
  /** @internal */ chindPetalSlashPendingRetreat = false;
  /** @internal */ chindPetalSlashHitAny = false;
  /** @internal */ chindBlossomDash: {
    startX: number;
    startY: number;
    destX: number;
    destY: number;
    timer: number;
    duration: number;
  } | null = null;
  /** @internal */ chindPetalRecallActive = false; // [F] Toggle: pull map petals into combat zone / cancel!

  // Aether Mage states (180° Sweeping Lightning Beam E + 7s Storm Shield Q!)
  /** @internal */ aetherBeamTimer = 0;
  /** @internal */ aetherBeamAngle = 0;
  /** @internal */ aetherBeamTickAcc = 0;
  /** @internal */ aetherBeamHitIds = new Set<number>();
  /** @internal */ aetherBeamBurstDone = false;
  /** @internal */ aetherStormTimer = 0; // 7.0s Impenetrable Protective Dome + Dark Storm Clouds + Wide Camera!
  /** @internal */ aetherStormStrikeAcc = 0;
  /** @internal */ aetherStormCloudAlpha = 0;
  /** @internal */ lobbyIdleTimer = 0;

  // Live mouse cursor tracking (for ChinD cursor-targeted air/ground Sakura Blink-Slash!)
  /** @internal */ mouseScreenX = 640;
  /** @internal */ mouseScreenY = 360;
  /** @internal */ hasMousePos = false;
  /** @internal */ leftMouseDown = false;

  /** @internal */ combo = 0;
  /** @internal */ comboTimer = 0;
  /** @internal */ passiveHpRegenAcc = 0;
  /** @internal */ maxCombo = 0;
  /** @internal */ wave = 1;
  /** @internal */ defeated = 0;
  /** @internal */ waveClearDelay = 0;

  // Juice, Game-Feel & Camera
  /** @internal */ combatFeel = new CombatFeelController();
  /** @internal */ lastFeelOffsets = { shakeX: 0, shakeY: 0, punchX: 0, punchY: 0 };
  /** @internal */ hitstopTimer = 0;
  /** @internal */ slowMoTimer = 0;
  /** @internal */ shakeIntensity = 0;
  /** @internal */ camX = 640;
  /** @internal */ camY = 440;
  /** @internal */ camZoom = 1;
  /** @internal */ targetZoom = 1;
  /** @internal */ minimapVisible = true;
  /** @internal */ camTilt = 0;
  /** @internal */ targetCamTilt = 0;
  /** @internal */ screenFlashAlpha = 0;
  /** @internal */ screenFlashColor = 0xffffff;
  /** @internal */ ultimateDimAlpha = 0;

  /** @internal */ showRig = false;
  /** @internal */ clock = 0;
  /** @internal */ hudThrottle = 0;
  private readonly frameClock = new FrameClock();
  /** @internal */ readonly frameMonitor = new FrameMonitor();
  private eventSeq = 0;
  /** @internal */ lastEvent: HudSnapshot['lastEvent'] = null;

  private destroyed = false;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundResize: () => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(hostEl: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void,
    /** @internal */ readonly secondary = false, private readonly progressStorage?: ProgressStorage) {
    this.hostEl = hostEl;
    this.onHudUpdate = onHudUpdate;

    const saved = this.progressStorage?.load() ?? loadSaveData();
    this.souls = saved.souls;
    this.emeralds = saved.emeralds;
    this.circuitCores = saved.circuitCores ?? STARTER_CIRCUIT_CORES;
    this.crimsonRubies = saved.crimsonRubies ?? STARTER_CRIMSON_RUBIES;
    this.circuitForges = saved.circuitForges ?? 0;
    this.circuitLineTickets = saved.circuitLineTickets ?? 0;
    this.inventory = {
      gear: { ...saved.inventory.gear },
      runes: { ...saved.inventory.runes },
    };
    this.heroLoadouts = { ...saved.heroLoadouts };
    this.heroCircuits = sanitizeHeroCircuitsMap(saved.heroCircuits);
    this.circuitLibrary = circuitLibraryFromSave(saved.circuitLibrary, this.heroCircuits);
    this.heroLevels = { ...saved.heroLevels };
    this.heroCopies = { ...saved.heroCopies };
    this.heroShards = { ...saved.heroShards };
    this.heroGachaPity = { ...saved.heroGachaPity };
    this.emeraldGachaPity = { ...saved.emeraldGachaPity };
    this.gachaPity = { ...saved.gachaPity };
    this.shopRotation = {
      gearIds: [...saved.shopRotation.gearIds],
      runeIds: [...saved.shopRotation.runeIds],
      refreshCount: saved.shopRotation.refreshCount,
    };
    const savedCharDef = CHARACTER_DEFINITIONS[saved.selectedCharacter];
    if (
      savedCharDef?.playable &&
      isHeroOwned(saved.selectedCharacter, this.heroLevels, this.heroCopies, savedCharDef.tier)
    ) {
      this.characterId = saved.selectedCharacter;
    } else {
      this.characterId = STARTER_HERO_ID;
    }
    this.party.preset = saved.partyReserve ?? null;
    this.party.presets = saved.partyPresets?.length
      ? saved.partyPresets.map((s) => ({ ...s }))
      : createDefaultPartyPresets(this.characterId, this.party.preset);
    this.party.activePresetIndex = saved.activePartyPresetIndex ?? 0;
    this.arenaTheme = saved.selectedArena;
    this.bestWave = saved.bestWave;
    this.bestBossKills = saved.bestBossKills;
    this.bestExpeditionAct = saved.bestExpeditionAct;
    this.bestExpeditionStage = saved.bestExpeditionStage;
    this.highestStyleRank = saved.highestStyleRank;
    this.campaignProgress = saved.campaignProgress;
    this.expansionProgress = saved.expansionProgress;
    this.bestiaryProgress = saved.bestiaryProgress ?? {};
    this.storyProgress = saved.storyProgress ?? createDefaultStoryProgress();
    this.eliteProgress = saved.eliteProgress ?? createDefaultEliteProgress();
    this.celestialGate = saved.celestialGate ?? createDefaultCelestialGateState();
    this.rescueProgress = saved.rescueProgress ?? createDefaultRescueProgress();
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    this.arena.setTheme(this.arenaTheme);

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundContextMenu = (e: MouseEvent) => e.preventDefault();
    this.boundResize = this.handleResize.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
    };
    this.boundContextRestored = () => {
      if (this.destroyed || !this.app) return;
      try {
        if (this.hostEl.clientWidth > 0 && this.hostEl.clientHeight > 0) {
          this.app.renderer.resize(this.hostEl.clientWidth, this.hostEl.clientHeight);
        }
        this.arena.setTheme(this.arenaTheme);
        if (this.player) {
          this.updateCamera(0);
          this.arena.update(0, this.camX, this.clock, true, Infinity);
          this.renderFighterFrame(this.player);
          this.renderScreenFlash(0);
        }
        this.app.render();
      } catch (err) {
        console.error('[StickmanBattle] WebGL context restore failed:', err);
      }
    };
    this.bindLocalPvpSyncCallbacks();
    this.vfx.onMirrorVfx = (evt) => {
      if (this.mode === 'pvp_local' && this.phase === 'playing') {
        this.pvpSync.sendVfx(evt);
      }
    };
  }

  /** @internal */ attachFighterLayers(): void {
    this.world.addChild(this.fighterLayer);
    this.world.addChild(this.vfx.container);
    this.world.addChild(this.kazetsu.container);
    this.world.addChild(this.gnyx.container);
    this.world.addChild(this.juraen.container);
    this.world.addChild(this.mujinkafu.container);
    this.world.addChild(this.takayo.container);
    this.world.addChild(this.oceanor.container);
    this.world.addChild(this.huyiyang.container);
    this.world.addChild(this.kensei.container);
    this.world.addChild(this.chronos.container);
    this.world.addChild(this.nagozae.container);
    this.world.addChild(this.zhiming.container);
    this.world.addChild(this.tfuneon.container);
    this.world.addChild(
      this.veldris.container,
      this.kohano.container,
      this.enader.container,
      this.takiiro.container,
      this.centone.container,
      this.pilera.layer,
      this.mscapetank.layer,
      this.lortencha.layer,
      this.pvpDecoyLayer,
      this.pvpDecoyHpGfx,
      this.sonLamGraphics
    );
    this.world.addChild(this.chindMarks.container);
    if (this.pvpPlayerMarker) this.world.addChild(this.pvpPlayerMarker);
  }

  public async init(): Promise<void> {
    const { app } = await initPixiAppWithFallback({
      resizeTo: this.hostEl,
      background: 0x070812,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    if (this.destroyed) {
      destroyPixiAppSafely(app);
      return;
    }

    this.app = app;
    this.hostEl.appendChild(app.canvas);
    void preloadImpactFlare().then((texture) => {
      if (texture && !this.destroyed) return app.renderer.prepare.upload(texture);
    }).catch(() => {});

    this.world.addChild(this.arena.root);
    this.attachFighterLayers();
    this.world.addChild(this.hazards.container);
    this.world.addChild(this.spawnVortex.container);
    this.world.addChild(this.hazardManager.container);
    this.world.addChild(this.mapPhysics.container);
    this.world.addChild(this.arenaEnv.worldContainer);
    this.world.addChild(this.coopCombat.container);
    this.world.addChild(this.entryPortal.container);
    this.world.addChild(this.squadAi.container);
    this.world.addChild(this.enemyTraits.container);
    this.world.addChild(this.duelAi.container);
    this.world.addChild(this.pvpVfx.container);
    this.world.addChild(this.pvpBridge.container);
    this.world.addChildAt(this.terrain.root, 1);
    this.showcaseSpotlightGfx.blendMode = 'add';
    this.world.addChildAt(this.showcaseSpotlightGfx, 2);
    this.flyingTelegraphGfx.blendMode = 'add';
    this.world.addChild(this.flyingTelegraphGfx);
    this.world.addChild(this.finisherSigilGfx);
    app.stage.addChild(this.world);
    // Keep the procedural arena as a fallback while the lobby illustration loads.
    void Assets.load(ARENA_THEMES[0].imageUrl).then((texture) => {
      if (this.destroyed) return;
      const art = new Sprite(texture);
      art.anchor.set(0.5);
      art.visible = false;
      this.lobbyArt = app.stage.addChildAt(art, 0);
    }).catch(() => {});
    app.stage.addChild(this.arenaEnv.screenOverlay);
    app.stage.addChild(this.screenFlash);

    this.arena.resize(app.screen.width, app.screen.height);
    this.setupLobbyStage();
    this.syncBgmScene();

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mouseup', this.boundMouseUp);
    app.canvas.addEventListener('mousedown', this.boundMouseDown);
    app.canvas.addEventListener('mousemove', this.boundMouseMove);
    app.canvas.addEventListener('contextmenu', this.boundContextMenu);
    app.canvas.addEventListener('webglcontextlost', this.boundContextLost, false);
    app.canvas.addEventListener('webglcontextrestored', this.boundContextRestored, false);
    window.addEventListener('resize', this.boundResize);

    const preferredResolution = app.renderer.resolution;
    let sinceDrawMs = 0;
    // Pixi's deltaMS is capped. Use real elapsed time, and submit only one
    // scene after catch-up (no duplicate GPU work on high-refresh screens).
    app.ticker.remove(app.render, app);
    app.ticker.add((ticker) => {
      const elapsedMs = ticker.elapsedMS;
      if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return;
      sinceDrawMs += elapsedMs;
      const steps = this.frameClock.advance(elapsedMs);
      if (!steps) return;
      try {
        if (this.duelSession) {
          if (this.phase === 'playing' && !this.pvpSync.disconnected) {
            const advanced = this.duelSession.advance(steps);
            if (!advanced && this.player) {
              const dtSec = Math.min(0.05, elapsedMs / 1000);
              this.updateCamera(dtSec);
              this.arena.update(0, this.camX, this.clock, true, Infinity);
              this.renderScreenFlash(0);
            }
          } else if (this.player) {
            const dtSec = Math.min(0.05, elapsedMs / 1000);
            this.updateCamera(dtSec);
            this.arena.update(0, this.camX, this.clock, true, Infinity);
            this.renderScreenFlash(dtSec);
          }
        } else {
          for (let i = 0; i < steps; i++) this.step(STEP_SECONDS, i === steps - 1);
        }
      } catch (err) {
        console.error('[StickmanBattle] Recovered from frame error:', err);
        this.hitstopTimer = 0;
        this.slowMoTimer = 0;
        if (this.player) {
          if (!Number.isFinite(this.player.x)) this.player.x = ARENA_CENTER_X;
          if (!Number.isFinite(this.player.y)) this.player.y = this.arena.groundY;
          if (!Number.isFinite(this.player.vx)) this.player.vx = 0;
          if (!Number.isFinite(this.player.vy)) this.player.vy = 0;
        }
      }
      if (this.destroyed) return;
      const resolution = app.renderer.resolution;
      const sampled = this.frameMonitor.record(sinceDrawMs, resolution);
      sinceDrawMs = 0;
      const adaptive = this.phase === 'playing';
      if (sampled || !adaptive) {
        const target = this.frameMonitor.nextResolution(resolution, preferredResolution, adaptive);
        if (target !== resolution) app.renderer.resize(this.hostEl.clientWidth, this.hostEl.clientHeight, target);
      }
      try {
        app.render();
      } catch (renderErr) {
        console.error('[StickmanBattle] Render error recovered:', renderErr);
      }
    });

    this.emitHud(true);
  }

  public destroy(): void {
    this.releaseDuel();
    this.stopCoopSession(false);
    this.disposeExpansionSystems();
    this.destroyed = true;
    this.cinematicMotion.reset();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('resize', this.boundResize);
    if (this.app) {
      this.app.canvas.removeEventListener('mousedown', this.boundMouseDown);
      this.app.canvas.removeEventListener('mousemove', this.boundMouseMove);
      this.app.canvas.removeEventListener('contextmenu', this.boundContextMenu);
      this.app.canvas.removeEventListener('webglcontextlost', this.boundContextLost, false);
      this.app.canvas.removeEventListener('webglcontextrestored', this.boundContextRestored, false);
      destroyPixiAppSafely(this.app);
      this.app = null;
    }
  }

  // --- Public Lobby & UI Controls ---

  public getHeroLoadout(id: CharacterId = this.characterId): HeroLoadout {
    return sanitizeLoadoutForInventory(this.heroLoadouts[id] ?? EMPTY_LOADOUT, this.inventory);
  }

  public getHeroCircuit(id: CharacterId = this.characterId): HeroCircuitState {
    return sanitizeHeroCircuitState(this.heroCircuits[id]);
  }

  /** @internal */ hasTactic(id: CircuitNodeId): boolean {
    return this.mode !== 'pvp_local' && this.mode !== 'duel' &&
      !!this.heroCircuits?.[this.characterId]?.unlockedNodes.includes(id);
  }

  private get economyState(): EconomyStateBag {
    // Live getter/setter facade over engine economy fields so ProgressionEconomyService
    // mutates state with zero copy/sync drift while remaining independently testable.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    return {
      get souls() { return self.souls; },
      set souls(v) { self.souls = v; },
      get emeralds() { return self.emeralds; },
      set emeralds(v) { self.emeralds = v; },
      get circuitCores() { return self.circuitCores; },
      set circuitCores(v) { self.circuitCores = v; },
      get crimsonRubies() { return self.crimsonRubies; },
      set crimsonRubies(v) { self.crimsonRubies = v; },
      get circuitForges() { return self.circuitForges; },
      set circuitForges(v) { self.circuitForges = v; },
      get circuitLineTickets() { return self.circuitLineTickets; },
      set circuitLineTickets(v) { self.circuitLineTickets = v; },
      get inventory() { return self.inventory; },
      set inventory(v) { self.inventory = v; },
      get heroLoadouts() { return self.heroLoadouts; },
      set heroLoadouts(v) { self.heroLoadouts = v; },
      get circuitLibrary() { return self.circuitLibrary; },
      set circuitLibrary(v) { self.circuitLibrary = v; },
      get heroCircuits() { return self.heroCircuits; },
      set heroCircuits(v) { self.heroCircuits = v; },
      get heroLevels() { return self.heroLevels; },
      set heroLevels(v) { self.heroLevels = v; },
      get heroCopies() { return self.heroCopies; },
      set heroCopies(v) { self.heroCopies = v; },
      get heroShards() { return self.heroShards; },
      set heroShards(v) { self.heroShards = v; },
      get heroGachaPity() { return self.heroGachaPity; },
      set heroGachaPity(v) { self.heroGachaPity = v; },
      get emeraldGachaPity() { return self.emeraldGachaPity; },
      set emeraldGachaPity(v) { self.emeraldGachaPity = v; },
      get gachaPity() { return self.gachaPity; },
      set gachaPity(v) { self.gachaPity = v; },
      get shopRotation() { return self.shopRotation; },
      set shopRotation(v) { self.shopRotation = v; },
    };
  }

  private commitEconomyMutation(recomputeHeroId?: CharacterId, playSummonSfx = false): void {
    if (recomputeHeroId && recomputeHeroId === this.characterId && this.mode !== 'pvp_local') {
      this.recomputePlayerStats(false);
    }
    if (playSummonSfx) sound.playSwordSummon();
    else sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
  }

  public unlockHeroCircuitNode(id: CharacterId, nodeId: CircuitNodeId): { ok: boolean; reason?: string } {
    const res = unlockCircuitNodeInEconomy(this.economyState, id, nodeId, this.phase === 'playing');
    if (res.ok) this.commitEconomyMutation(id);
    return res;
  }

  public editCircuit(id: CharacterId, action: CircuitNodeId | number | 'clear'): { ok: boolean; reason?: string } {
    const res = editCircuitInEconomy(this.economyState, id, action, this.phase === 'playing');
    if (res.ok) this.commitEconomyMutation(id);
    return res;
  }

  public resetHeroCircuit(id: CharacterId) {
    return this.editCircuit(id, 'clear');
  }

  public forgeCircuitCore(): { ok: boolean; cost: number; reason?: string } {
    const unlocked = isSpecializationMaterialUnlocked(this.campaignProgress);
    const res = forgeCircuitCoreInEconomy(this.economyState, unlocked);
    if (res.ok) this.commitEconomyMutation();
    return res;
  }

  public useCircuitLineTicket(
    id: CharacterId,
    targetNodes: readonly CircuitNodeId[]
  ): { ok: boolean; unlockedCount: number; equippedCount: number; reason?: string } {
    const res = redeemCircuitLineTicket(this.economyState, id, targetNodes, this.phase === 'playing');
    if (res.ok) this.commitEconomyMutation(id);
    return res;
  }

  public applyExternalSave(raw: PersistentSaveData): void {
    const saved = normalizeSaveData(raw);
    this.souls = saved.souls;
    this.emeralds = saved.emeralds;
    this.circuitCores = saved.circuitCores ?? STARTER_CIRCUIT_CORES;
    this.crimsonRubies = saved.crimsonRubies ?? STARTER_CRIMSON_RUBIES;
    this.circuitForges = saved.circuitForges ?? 0;
    this.circuitLineTickets = saved.circuitLineTickets ?? 0;
    this.inventory = {
      gear: { ...saved.inventory.gear },
      runes: { ...saved.inventory.runes },
    };
    this.heroLoadouts = { ...saved.heroLoadouts };
    this.heroCircuits = sanitizeHeroCircuitsMap(saved.heroCircuits);
    this.circuitLibrary = circuitLibraryFromSave(saved.circuitLibrary, this.heroCircuits);
    this.heroLevels = { ...saved.heroLevels };
    this.heroCopies = { ...saved.heroCopies };
    this.heroShards = { ...saved.heroShards };
    this.campaignProgress = saved.campaignProgress;
    this.expansionProgress = saved.expansionProgress;
    this.bestiaryProgress = saved.bestiaryProgress ?? {};
    this.storyProgress = saved.storyProgress ?? createDefaultStoryProgress();
    this.eliteProgress = saved.eliteProgress ?? createDefaultEliteProgress();
    this.celestialGate = saved.celestialGate ?? createDefaultCelestialGateState();
    this.rescueProgress = saved.rescueProgress ?? createDefaultRescueProgress();
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    this.hudMetaCache.markDirty();
    this.emitHud(true);
  }

  public consultHeroCircuitAdvisor(id: CharacterId): { ok: boolean; cost: number; reason?: string } {
    const res = consultCircuitAdvisorInEconomy(this.economyState, id, this.phase === 'playing');
    if (res.ok) this.commitEconomyMutation();
    return { ok: res.ok, cost: res.cost, reason: res.reason };
  }

  public saveHeroCircuitBlueprint(id: CharacterId, styleId: CircuitAdvisorStyleId): { ok: boolean; reason?: string } {
    const res = saveCircuitAdvisorBlueprintInEconomy(this.economyState, id, styleId, this.phase === 'playing');
    if (res.ok) this.commitEconomyMutation();
    return res;
  }

  public applyHeroCircuitBlueprintOwned(
    id: CharacterId,
    target: CircuitAdvisorStyleId | 'saved' = 'saved'
  ): { ok: boolean; appliedCount: number; totalCount: number; reason?: string } {
    const res = applyCircuitAdvisorOwnedNodesInEconomy(this.economyState, id, target, this.phase === 'playing');
    if (res.ok) this.commitEconomyMutation(id);
    return res;
  }

  public getPvpLoadout(id: CharacterId): PvpLoadout | null {
    if (!isHeroOwned(id, this.heroLevels, this.heroCopies)) return null;
    const circuit = this.getHeroCircuit(id);
    const base: PvpLoadout = {
      ...this.getHeroLoadout(id),
      heroLevel: getHeroLevel(id, this.heroLevels),
    };
    if (circuit.unlockedNodes.length > 0) {
      base.circuitNodes = circuit.unlockedNodes.filter(node => !CIRCUIT_NODE_BY_ID[node].tactical);
    }
    return base;
  }

  readonly party = new SoloParty();
  public setPartyReserve(id: CharacterId | null): void { setPartyReserve(this, id); }
  public setLiveAllyStance(stance: LiveAllyStance): void {
    this.liveAllyPreferredStance = stance;
    if (this.liveAlly) {
      this.liveAlly.stance = stance;
    }
    this.emitHud(true);
  }
  public selectPartyPreset(index: number): void { selectPartyPreset(this, index); }
  public updatePartyPreset(
    index: number,
    patch: Partial<import('./features/partyPresets').SoloPartyPresetSlot> & { swap?: boolean }
  ): void { updatePartyPreset(this, index, patch); }
  public switchPartyHero(slot: 1 | 2): boolean { return switchPartyHero(this, slot); }

  public selectCharacter(id: CharacterId): void {
    const def = CHARACTER_DEFINITIONS[id];
    if (!def || !def.playable) return;
    if (!isHeroOwned(id, this.heroLevels, this.heroCopies, def.tier)) return;
    if (id === this.party.preset) this.party.preset = this.characterId;
    this.characterId = id;
    const activeIdx = this.party.activePresetIndex;
    if (this.party.presets[activeIdx]) {
      this.party.presets = this.party.presets.map((slot, i) =>
        i === activeIdx
          ? {
              ...slot,
              leader: id,
              reserve: this.party.preset && this.party.preset !== id ? this.party.preset : null,
            }
          : slot
      );
    }
    if (!this.heroLoadouts[id]) {
      this.heroLoadouts[id] = this.getHeroLoadout(id);
    }
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    if (this.phase === 'lobby') {
      this.setupLobbyStage();
    } else {
      this.resetRun();
    }
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
  }

  public selectArenaTheme(themeId: ArenaThemeId): void {
    this.arenaTheme = themeId;
    this.arena.setTheme(themeId);
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
  }

  public setShowcaseMode(active: boolean): void {
    this.showcaseMode = active;
    if (!active) {
      this.showcaseSpotlightGfx.clear();
    }
    if (this.phase === 'lobby') {
      if (this.enemies[0]) {
        this.enemies[0].renderer.container.visible = !active;
      }
      if (active && this.player) {
        this.player.x = LOBBY_PLAYER_X;
        this.player.y = this.arena.groundY;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.facing = 1;
        this.player.currentAttack = null;
        this.player.state = 'idle';
      }
    }
  }

  public startCampaignStage(mapId: ArenaThemeId | ExpansionMapId, stage: number, customSeed?: number,
    difficulty = this.expansionProgress.selectedDifficultyMode): boolean {
    const expansion = isExpansionMapId(mapId) ? EXPANSION_MAP_BY_ID[mapId] : null;
    const unlocked = isExpansionMapId(mapId)
      ? isExpansionStageUnlocked(this.campaignProgress, this.expansionProgress, mapId, stage, this.celestialGate.gateOpened)
      : isCampaignStageUnlocked(this.campaignProgress, mapId, stage);
    if (!Number.isInteger(stage) || stage < 1 || stage > (expansion?.stageCount ?? STAGES_PER_MAP)
      || (!this.coopBypassUnlock && !unlocked)) {
      return false;
    }
    this.disposeExpansionSystems();
    this.showcaseMode = false;
    this.showcaseSpotlightGfx.clear();
    this.mode = 'campaign';
    this.expansionProgress = { ...this.expansionProgress, selectedDifficultyMode: difficulty };
    if (isExpansionMapId(mapId)) {
      this.activeExpansionMap = EXPANSION_MAP_BY_ID[mapId];
      this.activeExpansionStage = stage;
      this.activeExpansionMode = difficulty;
    } else {
      this.campaignMapId = mapId;
      this.campaignStage = stage;
      this.arenaTheme = mapId;
    }
    this.campaignCustomSeed =
      typeof customSeed === 'number' && Number.isFinite(customSeed) && customSeed > 0
        ? Math.floor(customSeed)
        : null;
    this.campaignVictory = null;
    this.arena.setTheme(this.arenaTheme);
    this.persistSave();
    this.startGame();
    return true;
  }

  public dismissCampaignVictory(): void {
    this.campaignVictory = null;
    this.returnToLobby();
  }

  public markStorySceneSeen(sceneId: string): void {
    const next = markStorySceneSeenPure(this.storyProgress, sceneId);
    if (next === this.storyProgress) return;
    this.storyProgress = next;
    this.persistSave();
    this.emitHud(true);
  }

  public startEliteContract(contractId: EliteContractId, tier: EliteTier): boolean {
    if (!isEliteContractUnlocked(contractId, this.campaignProgress, this.expansionProgress)) {
      return false;
    }
    this.activeExpansionMap = null;
    this.mode = 'elite_battle';
    this.activeEliteContract = { contractId, tier };
    this.eliteVictory = null;
    this.campaignVictory = null;
    this.expansionVictory = null;
    this.activeBossCallout = null;
    this.eliteRunTimer = 0;
    this.persistSave();
    this.startGame();
    return true;
  }

  public dismissEliteVictory(): void {
    this.eliteVictory = null;
    this.activeEliteContract = null;
    this.activeBossCallout = null;
    this.returnToLobby();
  }

  public socketCelestialStone(stoneId: CelestialStoneId): boolean {
    const next = socketCelestialStoneInState(this.celestialGate, stoneId);
    if (next === this.celestialGate) return false;
    this.celestialGate = next;
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return true;
  }

  public socketAllCelestialStones(): boolean {
    const next = socketAllOwnedCelestialStones(this.celestialGate);
    if (next.socketedStones.length === this.celestialGate.socketedStones.length) return false;
    this.celestialGate = next;
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return true;
  }

  public openCelestialGate(): boolean {
    const next = openCelestialGateInState(this.celestialGate);
    if (!next.gateOpened || this.celestialGate.gateOpened) return false;
    this.celestialGate = next;
    sound.playEliteVictory();
    this.persistSave();
    this.pushEvent('wave', 'CỔNG 8 ĐÁ THIÊN THỂ ĐÃ MỞ! MỞ KHÓA HỒI III (MAP 9–12)!');
    this.emitHud(true);
    return true;
  }

  public dismissCelestialStoneDrop(): void {
    if (!this.recentCelestialStoneDrop) return;
    this.recentCelestialStoneDrop = null;
    this.emitHud(true);
  }

  public startRescueMission(heroId: LegendaryHeroId, selectedBranchIds: string[]): boolean {
    const mission = RESCUE_MISSION_BY_HERO[heroId];
    if (!mission || selectedBranchIds.length !== mission.branchSteps.length ||
      mission.branchSteps.some((step, i) => !step.options.some(option => option.id === selectedBranchIds[i]))) return false;
    const earnedSeals = evaluateEarnedCrossModeSeals({
      expansionProgress: this.expansionProgress,
      celestialGate: this.celestialGate,
      bestExpeditionAct: this.bestExpeditionAct,
      bestExpeditionStage: this.bestExpeditionStage,
      bestWave: this.bestWave,
      bestBossKills: this.bestBossKills,
      highestStyleRank: this.highestStyleRank,
      eliteProgress: this.eliteProgress,
    });
    const gateCheck = canStartRescueMission(mission, earnedSeals, this.celestialGate, this.expansionProgress);
    if (!gateCheck.unlocked) return false;
    this.disposeExpansionSystems();
    this.activeExpansionMap = null;
    this.mode = 'rescue';
    this.activeRescueRun = {
      heroId,
      mission,
      selectedBranchIds: [...selectedBranchIds],
      waveIndex: 0,
      elapsedSeconds: 0,
      maxCombo: 0,
      perfectCount: 0,
      bossBreakCount: 0,
    };
    this.rescueVictory = null;
    this.campaignVictory = null;
    this.expansionVictory = null;
    this.eliteVictory = null;
    this.persistSave();
    this.startGame();
    return true;
  }

  public dismissRescueVictory(): void {
    this.rescueVictory = null;
    this.activeRescueRun = null;
    this.returnToLobby();
  }

  public setDifficultyMode(mode: DifficultyMode): void {
    if (this.expansionProgress.selectedDifficultyMode === mode) return;
    this.expansionProgress = {
      ...this.expansionProgress,
      selectedDifficultyMode: mode,
    };
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
  }

  /**
   * True when HARDCORE mode is selected for classic Maps 1–5 campaign, Survival Waves, or Boss Rush.
   * Excludes Maps 6–8 (whose trigger-zone spawner already bakes Hardcore multipliers in).
   */
  /** @internal */ isClassicHardcoreActive(): boolean {
    return (
      this.runDifficulty === 'HARDCORE' &&
      !this.activeExpansionMap &&
      (this.mode === 'campaign' || this.mode === 'survival' || this.mode === 'boss_rush')
    );
  }

  /**
   * Activates Phase 2 wide-map camera, trigger-zone spawning, and tactical AI pacing
   * strictly for Maps 6–8. Maps 1–5 never call this path.
   */
  public activateExpansionStage(mapId: ExpansionMapId, stage: number, mode?: DifficultyMode) : void { expRt_activateExpansionStage(this, mapId, stage, mode); }

  public resolveExpansionStageVictory(mapId: ExpansionMapId, stage: number, mode: DifficultyMode) : ExpansionVictorySummary { return expRt_resolveExpansionStageVictory(this, mapId, stage, mode); }

  public dismissExpansionVictory(): void {
    this.expansionVictory = null;
    this.returnToLobby();
  }

  public disposeExpansionSystems(): void {
    this.campaignJourney.clear();
    this.campaignJourneyGraphics.clear();
    this.spawnVortex.clear();
    for (const enemy of this.enemies) {
      killEntityTweens(enemy as unknown as { view?: unknown });
    }
    this.hazardManager.dispose();
    this.mapPhysics.clear();
    this.entryPortal?.clear();
    this.squadAi?.clear();
    this.enemyTraits.dispose();
    this.triggerZones.dispose();
    this.tacticalAi.dispose();
    this.wideMapCamera.dispose();
    if (this.activeExpansionMap) this.arena.setTheme(this.arenaTheme);
    this.activeExpansionMap = null;
    this.expansionVictory = null;
    this.lastHazardAlert = { active: false, label: null, type: null, countdownSec: 0 };
    this.lastToxicCloudPlayerFlag = false;
  }

  /** @internal */ buildEnemyTraitContext() : EnemyTraitUpdateContext { return expRt_buildEnemyTraitContext(this); }

  /** @internal */ spawnExpansionTriggerZone(zone: TriggerZoneDefinition) : void { expRt_spawnExpansionTriggerZone(this, zone); }

  public selectDuelOpponent(id: CharacterId): void {
    const def = CHARACTER_DEFINITIONS[id];
    if (!def || !def.playable) return;
    this.duelOpponentId = id;
    sound.playUiClick();
    this.emitHud(true);
  }

  public randomizeDuelOpponent(): void {
    const pick = CHARACTER_LIST[Math.floor(Math.random() * CHARACTER_LIST.length)];
    if (pick) {
      this.duelOpponentId = pick.id;
      sound.playUiClick();
      this.emitHud(true);
    }
  }

  public chooseRelic(relicId: RelicId): void {
    if (!this.pendingRelicChoices) return;
    if (!this.activeRelics.includes(relicId)) {
      this.activeRelics.push(relicId);
      this.relicMods = computeRelicModifiers(this.activeRelics);
      if (relicId === 'aegis_relic' && this.player) {
        this.player.maxHp += 35;
        this.healFighter(this.player, 35);
      }
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 48, 0xfacc15, 140);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 120, 'NHẬN CỔ VẬT!', 0xfef08a, 22);
    }
    this.pendingRelicChoices = null;
    this.paused = false;
    sound.playUiClick();
    this.emitHud(true);
  }

  public pickExpeditionMutation(mutationId: ExpeditionMutationId): void {
    if (!this.pendingMutationChoices) return;
    this.expedition.addMutation(mutationId);
    this.mutationMods = computeMutationMods(this.expedition.activeMutations);
    this.pendingMutationChoices = null;
    this.paused = false;
    sound.playUiClick();
    const meta = EXPEDITION_MUTATION_BY_ID[mutationId];
    if (meta && this.player) {
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 48, 0x38bdf8, 130);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, `BIẾN DỊ: ${meta.name}!`, 0x7dd3fc, 20);
    }
    this.emitHud(true);
  }

  public resetSavedProgress(): void {
    const fresh = this.progressStorage ? createDefaultSave() : clearSaveData();
    this.souls = fresh.souls;
    this.emeralds = fresh.emeralds;
    this.circuitCores = fresh.circuitCores;
    this.crimsonRubies = fresh.crimsonRubies;
    this.circuitForges = fresh.circuitForges;
    this.circuitLineTickets = fresh.circuitLineTickets ?? 0;
    this.inventory = {
      gear: { ...fresh.inventory.gear },
      runes: { ...fresh.inventory.runes },
    };
    this.heroLoadouts = { ...fresh.heroLoadouts };
    this.circuitLibrary = [];
    this.heroCircuits = {};
    this.heroLevels = { ...fresh.heroLevels };
    this.heroCopies = { ...fresh.heroCopies };
    this.heroShards = { ...fresh.heroShards };
    this.heroGachaPity = { ...fresh.heroGachaPity };
    this.emeraldGachaPity = { ...fresh.emeraldGachaPity };
    this.gachaPity = { ...fresh.gachaPity };
    this.characterId = STARTER_HERO_ID;
    this.party.preset = null;
    this.party.presets = createDefaultPartyPresets(STARTER_HERO_ID, null);
    this.party.activePresetIndex = 0;
    this.arenaTheme = fresh.selectedArena;
    this.arena.setTheme(this.arenaTheme);
    this.shopRotation = {
      gearIds: [...fresh.shopRotation.gearIds],
      runeIds: [...fresh.shopRotation.runeIds],
      refreshCount: fresh.shopRotation.refreshCount,
    };
    this.bestWave = fresh.bestWave;
    this.bestBossKills = fresh.bestBossKills;
    this.bestExpeditionAct = fresh.bestExpeditionAct;
    this.bestExpeditionStage = fresh.bestExpeditionStage;
    this.highestStyleRank = fresh.highestStyleRank;
    this.campaignProgress = fresh.campaignProgress;
    this.expansionProgress = fresh.expansionProgress;
    this.campaignVictory = null;
    this.expansionVictory = null;
    this.eliteVictory = null;
    this.rescueVictory = null;
    this.activeRescueRun = null;
    this.recentCelestialStoneDrop = null;
    this.activeEliteContract = null;
    this.activeBossCallout = null;
    this.storyProgress = fresh.storyProgress;
    this.eliteProgress = fresh.eliteProgress;
    this.celestialGate = fresh.celestialGate;
    this.rescueProgress = fresh.rescueProgress;
    this.bestiaryProgress = fresh.bestiaryProgress ?? {};
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    if (this.phase === 'lobby') this.setupLobbyStage();
    this.hudMetaCache.markDirty();
    if (!this.secondary) this.progressStorage?.save(fresh);
    this.emitHud(true);
  }

  /** @internal */ persistSave(): void {
    this.hudMetaCache.markDirty();
    if (this.secondary) return;
    const save = this.progressStorage?.save ?? saveProgress;
    save({
      version: 2,
      souls: this.souls,
      emeralds: this.emeralds,
      circuitCores: this.circuitCores,
      crimsonRubies: this.crimsonRubies,
      circuitForges: this.circuitForges,
      circuitLineTickets: this.circuitLineTickets,
      inventory: {
        gear: { ...this.inventory.gear },
        runes: { ...this.inventory.runes },
      },
      heroLoadouts: { ...this.heroLoadouts },
      circuitLibrary: [...this.circuitLibrary],
      heroCircuits: { ...this.heroCircuits },
      heroLevels: { ...this.heroLevels },
      heroCopies: { ...this.heroCopies },
      heroShards: { ...this.heroShards },
      heroGachaPity: { ...this.heroGachaPity },
      emeraldGachaPity: { ...this.emeraldGachaPity },
      gachaPity: { ...this.gachaPity },
      shopRotation: {
        gearIds: [...this.shopRotation.gearIds],
        runeIds: [...this.shopRotation.runeIds],
        refreshCount: this.shopRotation.refreshCount,
      },
      selectedCharacter: this.prePvpSelection?.character ?? this.party.leader ?? this.characterId,
      partyReserve: this.party.preset,
      partyPresets: this.party.presets.map((slot) => ({ ...slot })),
      activePartyPresetIndex: this.party.activePresetIndex,
      selectedArena: this.prePvpSelection?.arena ?? this.arenaTheme,
      bestWave: this.bestWave,
      bestBossKills: this.bestBossKills,
      bestExpeditionAct: this.bestExpeditionAct,
      bestExpeditionStage: this.bestExpeditionStage,
      highestStyleRank: this.highestStyleRank,
      campaignProgress: this.campaignProgress,
      expansionProgress: this.expansionProgress,
      bestiaryProgress: this.bestiaryProgress,
      language: this.language,
      storyProgress: this.storyProgress,
      eliteProgress: this.eliteProgress,
      celestialGate: this.celestialGate,
      rescueProgress: this.rescueProgress,
    });
  }

  /** @internal */ recordBestiaryEncounter(archetype: EnemyArchetype): void {
    if (!isTrackableBestiaryArchetype(archetype)) return;
    const prev = this.bestiaryProgress[archetype];
    const isNew = !prev;
    this.bestiaryProgress = {
      ...this.bestiaryProgress,
      [archetype]: {
        discoveredAt: prev?.discoveredAt ?? Date.now(),
        encounters: (prev?.encounters ?? 0) + 1,
        kills: prev?.kills ?? 0,
      },
    };
    const clueScan = discoverCluesForArchetype(this.rescueProgress.discoveredClueIds, archetype);
    if (clueScan.newlyDiscovered) {
      this.rescueProgress = {
        ...this.rescueProgress,
        discoveredClueIds: clueScan.nextClueIds,
      };
      this.pushEvent(
        'bestiary',
        `MANH MỐI ĐỊCH (${clueScan.newlyDiscovered.speakerNameVi}): ${clueScan.newlyDiscovered.quoteVi}`
      );
    }
    this.persistSave();
    if (isNew) {
      const entry = BESTIARY_CATALOG[archetype];
      this.pushEvent('bestiary', `MỞ KHÓA SỔ TAY: ${entry.titleVi.toUpperCase()}!`);
    }
  }

  /** @internal */ recordBestiaryKill(archetype: EnemyArchetype): void {
    if (!isTrackableBestiaryArchetype(archetype)) return;
    const prev = this.bestiaryProgress[archetype];
    this.bestiaryProgress = {
      ...this.bestiaryProgress,
      [archetype]: {
        discoveredAt: prev?.discoveredAt ?? Date.now(),
        encounters: Math.max(1, prev?.encounters ?? 1),
        kills: (prev?.kills ?? 0) + 1,
      },
    };
    this.persistSave();
  }

  public selectMode(mode: GameMode): void {
    this.mode = mode;
    if (mode !== 'training') {
      this.trainingSandbox = false;
      this.trainingTelemetry.reset();
    }
    this.emitHud(true);
  }

  public selectExpeditionNode(nodeId: string): void {
    if (this.mode !== 'expedition' || !this.expedition.active) return;
    const res = this.expedition.selectNode(nodeId);
    if (res.kind === 'invalid' || !res.node) return;
    sound.playUiClick();
    if (res.kind === 'combat') {
      this.enterExpeditionCombatNode(res.node);
    } else {
      this.paused = false;
      this.emitHud(true);
    }
  }

  public chooseExpeditionEvent(optionId: string) : void { expRt_chooseExpeditionEvent(this, optionId); }

  public tryFinisher(): boolean {
    if (this.phase !== 'playing' || this.paused || this.mode === 'pvp_local' || this.mode === 'training') return false;
    if (!this.player || this.player.hp <= 0 || this.styleFinisher.finisher.active) return false;
    const cand = this.findFinisherCandidate();
    if (!cand) return false;
    const target = this.enemies.find((e) => String(e.id) === cand.id && e.state !== 'death' && !e.killed);
    if (!target) return false;

    const charDef = CHARACTER_DEFINITIONS[this.characterId];
    const started = this.styleFinisher.startFinisher(cand, charDef.name, charDef.palette.outline);
    if (!started) return false;

    this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 1.55);
    this.player.currentAttack = null;
    this.player.vx = 0;
    this.player.vy = 0;
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.vx = 0;
    target.vy = 0;
    target.state = 'stunned';
    target.stunTimer = 1.6;
    sound.playFinisherCut(false);
    this.shakeIntensity = Math.max(this.shakeIntensity, 16);
    this.pushEvent('finisher', `TỬ ẤN KẾT LIỄU — ${target.name}!`);
    this.emitHud(true);
    return true;
  }

  /** @internal */ findFinisherCandidate() {
    if (CHARACTER_DEFINITIONS[this.characterId].role !== 'fighter') {
      this.styleFinisher.readyTarget = null;
      return null;
    }
    return this.styleFinisher.evaluateFinisherCandidate(
      this.player.x, this.player.y,
      this.enemies.filter((e) => e.hp > 0 && e.state !== 'death' && !e.killed && !e.isDummy).map((e) => ({
        id: String(e.id), name: e.name, x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp, isBoss: e.isBoss,
        isStunned: e.state === 'stunned' ||
          (e.staggerTimer > 0 && e.hp / Math.max(1, e.maxHp) <= STAGGER_FINISHER_HP_RATIO),
      })),
      this.cursedMods.executionVow,
    );
  }

  /** @internal */ isTerrainEnabled(): boolean {
    return (
      this.phase === 'playing' &&
      (this.mode === 'expedition' ||
        this.mode === 'campaign' ||
        this.mode === 'survival' ||
        this.mode === 'boss_rush' ||
        this.mode === 'training' ||
        (this.mode === 'pvp_local' && this.terrain.enabled))
    );
  }

  /** @internal */ updateExpeditionRecord(): void {
    if (
      this.expedition.act > this.bestExpeditionAct ||
      (this.expedition.act === this.bestExpeditionAct && this.expedition.stage > this.bestExpeditionStage)
    ) {
      this.bestExpeditionAct = this.expedition.act;
      this.bestExpeditionStage = this.expedition.stage;
    }
  }

  /** @internal */ enterExpeditionCombatNode(node: ExpeditionNodeView) : void { expRt_enterExpeditionCombatNode(this, node); }

  /** @internal */ buildTerrainCallbacks() : StageTerrainCallbacks { return terRt_buildTerrainCallbacks(this); }

  /** @internal */ stepCinematicFinisher(rawDt: number) : void { expRt_stepCinematicFinisher(this, rawDt); }

  /** @internal */ renderFinisherSigil(cand: FinisherCandidate | null) : void { expRt_renderFinisherSigil(this, cand); }

  public setTrainingDummyMode(dm: TrainingDummyMode): void {
    this.trainingDummyMode = dm;
    this.emitHud(true);
  }

  public setTrainingSandbox(enabled: boolean): void {
    const next = this.mode === 'training' && enabled;
    this.trainingSandbox = next;
    if (next) {
      this.energy = this.maxEnergy;
      if (this.player) this.player.legendaryCooldown = 0;
      this.skillECooldown = 0;
      this.skillQCooldown = 0;
      this.dodgeCooldown = 0;
      this.chindGrabCooldown = 0;
      this.alkoneBlinkCooldown = 0;
    }
    this.emitHud(true);
  }

  public resetTrainingSession(): void {
    this.trainingTelemetry.reset();
    this.combo = 0;
    this.comboTimer = 0;
    if (this.player) {
      this.player.hp = this.player.maxHp;
      this.energy = this.maxEnergy;
      if (this.player) this.player.legendaryCooldown = 0;
      this.skillECooldown = 0;
      this.skillQCooldown = 0;
      this.dodgeCooldown = 0;
      this.chindGrabCooldown = 0;
      this.alkoneBlinkCooldown = 0;
    }
    for (const enemy of this.enemies) {
      if (!enemy.isDummy) continue;
      enemy.hp = enemy.maxHp;
      enemy.guardHp = enemy.maxGuardHp;
      enemy.guardRegenDelay = 0;
      enemy.staggerTimer = 0;
      enemy.stunTimer = 0;
      enemy.slowTimer = 0;
      enemy.attackSlowTimer = 0;
    }
    this.emitHud(true);
  }

  /** Live Lobby Skill Preview directly on the PixiJS stage (fixed drift & hit range!) */
  public previewSkill(kind: 'basic' | 'skillE' | 'skillQ') : void { lifeRt_previewSkill(this, kind); }

  /** @internal */ syncBgmScene(): void {
    if (this.secondary) return;
    if (this.phase === 'lobby') {
      sound.setBgmPaused(false);
      sound.setBgmScene('lobby');
      return;
    }
    if (this.phase === 'gameover') {
      sound.setBgmPaused(true);
      return;
    }
    sound.setBgmPaused(this.paused);
    const hasBoss = this.enemies.some((e) => e.isBoss && e.state !== 'death');
    const scene: BgmScene = hasBoss
      ? 'boss'
      : this.mode === 'duel' || this.mode === 'pvp_local'
      ? 'duel'
      : 'battle';
    sound.setBgmScene(scene);
  }

  public startLocalPvpMatch(payload: PvpMatchStartPayload): void { pvpSes_startLocalPvpMatch(this, payload, () => new StickmanGameEngine(this.hostEl, () => {}, true)); }

  /** @internal */ releaseDuel(): void {
    this.duelSession = undefined;
    this.lanTimeFrozen = false;
    this.pendingPvpPackets = [];
    const peer = this.otherSide;
    if (!peer) return;
    this.otherSide = undefined;
    this.duelPartner = undefined;
    peer.duelPartner = undefined;
    peer.duelSession = undefined;
    peer.cinematicMotion.reset();
    peer.vfx.clear();
    peer.arenaEnv?.clear();
    peer.hazardManager?.dispose();
    peer.mapPhysics?.clear();
    peer.terrain?.clear();
    peer.screenFlash.removeFromParent();
    try { peer.screenFlash.destroy(); } catch { /* ignore */ }
    peer.world.removeFromParent();
    try { peer.world.destroy({ children: true }); } catch { /* ignore */ }
    try { peer.arena.root.destroy({ children: true }); } catch { /* ignore */ }
    try { peer.terrain.root.destroy({ children: true }); } catch { /* ignore */ }
  }

  /** @internal */ duelSide() : DuelSide { return pvpSes_duelSide(this); }

  public stopLocalPvpMatch() : void {
    this.pendingPvpPackets = [];
    pvpSes_stopLocalPvpMatch(this);
  }

  /** @internal */ flushPendingPvpPackets(matchId: string): void {
    const session = this.duelSession;
    if (!session || this.pendingPvpPackets.length === 0) return;
    const queued = this.pendingPvpPackets;
    this.pendingPvpPackets = [];
    for (const pkt of queued) {
      if (pkt.match === matchId) {
        session.receive(pkt);
      }
    }
  }

  public handleLocalPvpPacket(packet: DuelWire): void {
    const session = this.duelSession;
    if (!session) {
      if (this.pendingPvpPackets.length > 0 && this.pendingPvpPackets[0].match !== packet.match) {
        this.pendingPvpPackets = [];
      }
      if (this.pendingPvpPackets.length < 60) {
        this.pendingPvpPackets.push(packet);
      }
      return;
    }
    if (this.phase !== 'playing' || this.pvpSync.disconnected) return;
    const wasPaused = session.paused;
    session.receive(packet);
    if (session.paused !== wasPaused) this.emitHud(true);
  }

  public setLocalPvpPing(pingMs: number): void {
    this.pvpPingMs = pingMs;
  }

  public markLocalPvpDisconnected(message: string): void {
    if (!this.pvpSync.active) return;
    this.duelSession?.settlePendingMatchEnd();
    this.pvpSync.disconnected = true;
    this.phase = 'gameover';
    this.pvpSync.roundBanner = message;
    this.pvpSync.roundBannerTimer = 4.0;
    this.pushEvent('ko', message);
    this.emitHud(true);
  }

  public markLocalPvpReturnedToRoom(): void {
    if (this.phase === 'playing' && this.pvpSync.active) {
      this.markLocalPvpDisconnected('Đối thủ đã về phòng chờ.');
    }
  }

  // --- Player Command Dispatch & Virtual Controls API ---
  public setVirtualMove(x: -1 | 0 | 1, y: -1 | 0 | 1): void { cmdsetVirtualMove(this, x, y); }
  /** @internal */ computeAimWorldFromVector(dx?: number, dy?: number, reach?: number): Vec2 { return computeAimWorldFromVector(this, dx, dy, reach); }
  /** @internal */ syncMouseScreenFromWorld(worldPt: Vec2): void { syncMouseScreenFromWorld(this, worldPt); }
  public setVirtualAim(dx: number, dy: number, active: boolean): void { cmdsetVirtualAim(this, dx, dy, active); }
  public virtualAttack(aimDx?: number, aimDy?: number): void { cmdvirtualAttack(this, aimDx, aimDy); }
  public virtualJump(): void { cmdvirtualJump(this); }
  public virtualDodge(aimDx?: number, aimDy?: number): void { cmdvirtualDodge(this, aimDx, aimDy); }
  public virtualDeflect(): void { cmdvirtualDeflect(this); }
  public virtualSkillEDown(aimDx?: number, aimDy?: number): void { cmdvirtualSkillEDown(this, aimDx, aimDy); }
  public virtualSkillEUp(aimDx?: number, aimDy?: number): void { cmdvirtualSkillEUp(this, aimDx, aimDy); }
  public virtualSkillQ(aimDx?: number, aimDy?: number): void { cmdvirtualSkillQ(this, aimDx, aimDy); }
  public virtualSkillR(): void { cmdvirtualSkillR(this); }
  public virtualSkillF(): void { cmdvirtualSkillF(this); }

  public startMatchWithMode(mode: GameMode, arenaTheme?: ArenaThemeId): void {
    this.disposeExpansionSystems();
    if (arenaTheme) {
      this.arenaTheme = arenaTheme;
      this.arena.setTheme(arenaTheme);
    }
    this.mode = mode;
    if (mode !== 'training') {
      this.trainingSandbox = false;
      this.trainingTelemetry.reset();
    }
    this.persistSave();
    this.startGame();
  }

  public startGame(): void {
    if (this.mode === 'campaign' && !this.coopBypassUnlock) {
      const unlocked = this.activeExpansionMap
        ? isExpansionStageUnlocked(this.campaignProgress, this.expansionProgress, this.activeExpansionMap.id, this.activeExpansionStage, this.celestialGate.gateOpened)
        : isCampaignStageUnlocked(this.campaignProgress, this.campaignMapId, this.campaignStage);
      if (!unlocked) return;
    }
    this.runDifficulty = this.expansionProgress.selectedDifficultyMode;
    this.camZoom = 1;
    sound.stopAllSkillAudio(0.06);
    this.phase = 'playing';
    this.paused = false;
    this.resetRun();
    this.syncBgmScene();
    const modeLabel =
      this.mode === 'campaign'
        ? this.activeExpansionMap
          ? `${this.activeExpansionMap.name.toUpperCase()} · ẢI ${this.activeExpansionStage}/${this.activeExpansionMap.stageCount}`
          : `STAGE ${this.campaignStage} — ${getCampaignStageDefinition(this.campaignMapId, this.campaignStage).title.toUpperCase()}`
        : this.mode === 'rescue' && this.activeRescueRun
        ? tr(this.activeRescueRun.mission.titleVi, this.activeRescueRun.mission.titleEn)
        : this.mode === 'expedition'
        ? 'HÀNH TRÌNH ĐỘT KÍCH — CHƯƠNG I'
        : this.mode === 'boss_rush'
        ? 'BOSS RUSH — FIGHT!'
        : this.mode === 'training'
        ? 'TRAINING ROOM'
        : this.mode === 'duel'
        ? '1v1 HERO DUEL — FIGHT!'
        : `WAVE 1 — ${CHARACTER_DEFINITIONS[this.characterId].name}!`;
    this.pushEvent('wave', modeLabel);
    this.emitHud(true);
  }

  public returnToLobby(): void {
    sound.stopAllSkillAudio(0.06);
    if (this.mode === 'pvp_local') {
      this.stopLocalPvpMatch();
    }
    this.stopCoopSession(true);
    this.arenaEnv?.clear();
    this.arena.setBattleWidth?.(DEFAULT_CLASSIC_WIDTH);
    this.arena.setFloorElevation?.(null, this.arenaTheme, false);
    this.arena.setOverrideScene(null);
    this.arena.root.renderable = true;
    this.wideMapCamera.dispose();
    this.screenFlash.clear();
    this.screenFlashAlpha = 0;
    this.ultimateDimAlpha = 0;
    this.highNoonSunsetAlpha = 0;
    this.world.rotation = 0;
    this.disposeExpansionSystems();
    this.phase = 'lobby';
    this.paused = false;
    this.setupLobbyStage();
    this.syncBgmScene();
    if (this.player) {
      this.updateCamera(0);
      this.arena.update(0, this.camX, this.clock, true, Infinity);
      this.renderScreenFlash(0);
    }
    try { this.app?.render(); } catch { /* ignore */ }
    this.emitHud(true);
  }

  /** @internal */ configureBattleArenaGeometry(mapKey: string, isPvECombat: boolean): void {
    const width = getBattleWidthForMap(mapKey, isPvECombat);
    this.arena.setBattleWidth?.(width);
    this.arenaEnv?.setup(mapKey, this.arena.groundY, this.arena.arenaLeft, this.arena.arenaRight, isPvECombat);
    this.arena.setFloorElevation?.(
      isPvECombat && mapKey !== 'astral_void_spire' ? (x) => this.arenaEnv.getElevationOffset(x) : null,
      mapKey,
      isPvECombat
    );
  }

  /**
   * Launches a real-time Host-Authoritative 2-player Co-op LAN PvE combat session.
   */
  public startCoopLanSession(payload: CoopLaunchPayload, myClientId: string, client: CoopLanClient) : void { coopRt_startCoopLanSession(this, payload, myClientId, client); }

  public stopCoopSession(notifyReturn = false): void {
    if (this.coopAlly) {
      this.fighterLayer.removeChild(this.coopAlly.renderer.container);
      this.coopAlly = null;
    }
    if (this.coopClient) {
      if (notifyReturn && this.coopCombat?.active) {
        this.coopClient.returnToParty();
      }
      this.coopClient.clearCombatListeners();
      this.coopClient = null;
    }
    this.coopKeyFDown = false;
    this.coopCombat?.stopSession();
  }

  /** @internal */ getEnemyAttackTargets(): Fighter[] {
    if (this.coopCombat?.isHostActive() && this.coopAlly && !this.coopCombat.partnerDowned) {
      return [this.player, this.coopAlly];
    }
    return [this.player];
  }

  /** @internal */ animateSyncedFighter(f: Fighter, dt: number) : void { coopRt_animateSyncedFighter(this, f, dt); }

  /** @internal */ getNonPvpSoulsMult(): number {
    if (this.mode === 'pvp_local') return 1;
    const coopMult = this.coopCombat?.active ? COOP_COMBAT_CONFIG.soulsBonusMult : 1;
    return PVE_BALANCE.nonPvpSoulsMult * coopMult;
  }

  /** @internal */ tryAwardCoopEmeraldDrop(
    isBoss: boolean,
    isStageClear: boolean,
    fxX: number,
    fxY: number
  ): number {
    if (!this.coopCombat?.isHostActive()) return 0;
    const drop = rollCoopEmeraldDrop({ isBoss, isStageClear, rng: battleRandom });
    if (drop.emeralds <= 0) return 0;
    this.emeralds += drop.emeralds;
    this.persistSave();
    this.vfx.spawnFloatingText(fxX, fxY - 148, `+${drop.emeralds} NGỌC LỤC BẢO!`, 0x34d399, 21);
    if (drop.notice) this.pushEvent('gear', drop.notice);
    return drop.emeralds;
  }

  /** @internal */ getEnemyAiTarget(e: Fighter, dt = 0): Fighter {
    if (this.coopCombat?.isHostActive() && this.coopAlly && this.player) {
      const slot = this.coopCombat.resolveCoopTargetSlot(
        e.id,
        e.x,
        dt,
        { x: this.player.x, hp: this.player.hp, downed: this.coopCombat.selfDowned },
        { x: this.coopAlly.x, hp: this.coopAlly.hp, downed: this.coopCombat.partnerDowned }
      );
      return slot === 'guest' ? this.coopAlly : this.player;
    }
    return this.player;
  }

  /** @internal */ handleCoopOrSoloPlayerDeath() : void { coopRt_handleCoopOrSoloPlayerDeath(this); }

  /** @internal */ emitCoopCombatEndIfHost(
    outcome: 'victory' | 'defeat',
    soulsEarned: number,
    bonusText: string,
    emeraldsEarned = 0
  ): void {
    if (!this.coopCombat?.isHostActive() || !this.coopClient) return;
    this.coopClient.sendCombatEnd({
      sessionId: this.coopCombat.sessionId,
      outcome,
      soulsEarned,
      emeraldsEarned: emeraldsEarned > 0 ? emeraldsEarned : undefined,
      bonusText,
    });
    if (outcome === 'victory') {
      const emNote = emeraldsEarned > 0 ? ` · +${emeraldsEarned} Ngọc Lục Bảo` : '';
      this.pushEvent('wave', `CO-OP CHIẾN THẮNG! +${soulsEarned} XU VÀNG${emNote} · ${bonusText}`);
    }
  }

  /** @internal */ handleCoopRemoteCombatEnd(pkt: CoopCombatEndPacket) : void { coopRt_handleCoopRemoteCombatEnd(this, pkt); }

  /** @internal */ stepCoopSync(dt: number, draw: boolean) : void { coopRt_stepCoopSync(this, dt, draw); }

  /** @internal */ reconcileGuestEnemies(list: CoopEnemyNetState[], dt: number) : void { coopRt_reconcileGuestEnemies(this, list, dt); }

  public restartGame(): void {
    sound.stopAllSkillAudio(0.06);
    if (this.phase === 'gameover' && restoreCampaignCheckpoint(this)) return;
    this.phase = 'playing';
    this.paused = false;
    this.resetRun();
    this.syncBgmScene();
    this.pushEvent('wave', 'FIGHT!');
    this.emitHud(true);
  }

  public setPaused(p: boolean): void {
    if (this.mode === 'pvp_local') {
      if (this.phase !== 'playing' || !this.duelSession) return;
      this.duelSession.requestPause(p);
      this.emitHud(true);
      return;
    }
    if (
      !p &&
      ((this.pendingRelicChoices && this.pendingRelicChoices.length > 0) ||
        this.campaignVictory ||
        this.expansionVictory ||
        this.eliteVictory)
    ) {
      return;
    }
    this.paused = p;
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualAimActive = false;
    this.virtualAimWorld = null;
    this.leftMouseDown = false;
    if (p) sound.stopAllSkillAudio(0.08);
    sound.setBgmPaused(p);
    this.emitHud(true);
  }

  public applyHeroLoadout(characterId: CharacterId, nextLoadout: HeroLoadout): void {
    if (this.phase === 'playing') return;
    applyHeroLoadoutToEconomy(this.economyState, characterId, nextLoadout);
    if (characterId === this.characterId && this.mode !== 'pvp_local') {
      this.recomputePlayerStats(false);
      if (this.player) {
        this.player.hp = this.player.maxHp;
        this.refreshOpeningShield();
        this.vfx.spawnAuraRing(this.player.x, this.player.y - 42, this.player.palette.slashCore, 150);
      }
    }
    sound.playUiClick();
    this.persistSave();
    this.pushEvent('gear', `ĐÃ ÁP DỤNG BỘ ĐỒ — ${CHARACTER_DEFINITIONS[characterId].name}!`);
    this.emitHud(true);
  }

  public buyShopGear(itemId: string): boolean {
    const ok = buyShopGearInEconomy(this.economyState, itemId);
    if (ok) this.commitEconomyMutation();
    return ok;
  }

  public buyShopRune(runeId: string): boolean {
    const ok = buyShopRuneInEconomy(this.economyState, runeId);
    if (ok) this.commitEconomyMutation();
    return ok;
  }

  public refreshShopRotation(): boolean {
    const ok = refreshShopRotationInEconomy(this.economyState);
    if (ok) this.commitEconomyMutation();
    return ok;
  }

  public rollGacha(count: 1 | 10): GachaPullResult[] | null {
    const results = rollGearGachaInEconomy(this.economyState, count);
    if (results) this.commitEconomyMutation();
    return results;
  }

  public recruitHero(count: 1 | 10 = 1): HeroRecruitPullResult[] | null {
    const results = recruitHeroInEconomy(this.economyState, count);
    if (results) this.commitEconomyMutation();
    return results;
  }

  public rollEmeraldGacha(count: 1 | 10 = 1): EmeraldGachaPullResult[] | null {
    const results = rollEmeraldGachaInEconomy(this.economyState, count);
    if (results) this.commitEconomyMutation();
    return results;
  }

  public buyHeroDirect(heroId: CharacterId): boolean {
    const ok = buyHeroDirectInEconomy(this.economyState, heroId);
    if (ok) this.commitEconomyMutation(undefined, true);
    return ok;
  }

  public fuseHeroShards(heroId: CharacterId): {
    ok: boolean;
    isNew?: boolean;
    addedSpareCopy?: boolean;
    soulsOverflow?: number;
  } {
    const res = fuseHeroShardsInEconomy(this.economyState, heroId);
    if (res.ok) this.commitEconomyMutation(undefined, true);
    return res;
  }

  public upgradeHeroLevel(heroId: CharacterId): boolean {
    const res = upgradeHeroLevelInEconomy(this.economyState, heroId);
    if (!res.ok) return false;
    if (heroId === this.characterId && this.mode !== 'pvp_local') {
      this.recomputePlayerStats(true);
      if (this.player) {
        this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0x34d399, 175);
      }
    }
    sound.playSwordSummon();
    this.persistSave();
    this.pushEvent('gear', `${res.heroName ?? heroId} ĐỘT PHÁ CẤP ${res.nextLevel}/5!`);
    this.emitHud(true);
    return true;
  }

  public salvageGear(itemId: string, qty = 1): number {
    const refund = salvageGearInEconomy(this.economyState, itemId, qty);
    if (refund > 0) this.commitEconomyMutation();
    return refund;
  }

  public salvageRune(runeId: string, qty = 1): number {
    const refund = salvageRuneInEconomy(this.economyState, runeId, qty);
    if (refund > 0) this.commitEconomyMutation();
    return refund;
  }

  public bulkSalvageExtras(): { soulsGained: number; itemsSalvaged: number } {
    const res = bulkSalvageExtrasInEconomy(this.economyState);
    if (res.itemsSalvaged > 0) this.commitEconomyMutation();
    return res;
  }

  public sellSelectedItems(
    selections: readonly SellItemSelection[]
  ): { soulsGained: number; itemsSold: number; skippedLocked: number } {
    const res = sellSelectedItemsInEconomy(this.economyState, selections);
    if (res.itemsSold > 0) {
      this.commitEconomyMutation();
      this.pushEvent('gear', `ĐÃ BÁN ${res.itemsSold} VẬT PHẨM (+${res.soulsGained.toLocaleString('en-US')} LINH HỒN)`);
    }
    return res;
  }

  public toggleRig(): void {
    this.showRig = !this.showRig;
    this.emitHud(true);
  }

  public toggleMute(): void {
    sound.muted = !sound.muted;
    this.emitHud(true);
  }

  public toggleBgmMute(): void {
    sound.toggleBgmMute();
    this.emitHud(true);
  }

  public nextBgmTrack(): void {
    sound.nextBgmTrack();
    window.setTimeout(() => this.emitHud(true), 250);
  }

  public refillEnergy(): void {
    this.energy = this.maxEnergy;
    this.attackCooldown = 0;
    if (this.player) this.player.legendaryCooldown = 0;
    this.skillECooldown = 0;
    this.skillQCooldown = 0;
    this.chindGrabCooldown = 0;
    this.alkoneBlinkCooldown = 0;
    this.alkoneBasicStrikes = 0;
    this.alkoneOverheatPending = false;
    if (this.player) {
      this.player.hp = this.player.maxHp;
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 36, this.player.palette.outline, 130);
    }
    this.emitHud(true);
  }

  /** Handy Training Room button to immediately test ChinD <20% HP Aberration Form (Kasa Hat + Blue Eyes!) */
  public toggleLowHpTest(): void {
    if (!this.player) return;
    const isLow = this.player.hp / this.player.maxHp < 0.2;
    this.player.hp = isLow ? this.player.maxHp : Math.max(1, Math.floor(this.player.maxHp * 0.16));
    if (!isLow && this.characterId === 'chind') {
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0x38bdf8, 150);
      this.pushEvent('chind', 'DỊ THỂ KÍCH HOẠT! (<20% HP)');
    }
    this.emitHud(true);
  }

  public triggerGrabThrowFromUi(): void {
    if (this.captureDuelHudKey('KeyR')) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.characterId === 'chind') this.tryChindGrabThrow();
    else if (this.characterId === 'alkone') this.tryAlkoneBlinkToDagger();
    else if (this.characterId === 'gnyx') {
      this.gnyx.toggleMode(
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        (label) => this.pushEvent('gnyx', label)
      );
    } else if (this.characterId === 'juraen' && this.player) {
      this.tryJuraenTransform();
    } else if (this.characterId === 'mujinkafu' && this.player) {
      this.tryMujinkafuSheathe();
    } else if (this.characterId === 'zhiming' && this.zhiming.drawingQ && this.player) {
      const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 320, y: this.player.y - 60 };
      this.zhiming.finalizeDrawQ(this.buildZhiMingCtx(mw), false);
    } else if (this.characterId === 'tfuneon' && this.player && !this.isPlayerActionLocked(this.player)) {
      if (this.tfuneon.isFortifying()) {
        this.tfuneon.stopFortify();
      } else {
        const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 320, y: this.player.y - 48 };
        this.tfuneon.startFortify(this.buildTFuneonCtx(mw));
        this.beginAttack(this.player, PLAYER_ATTACKS.tfuneonFortifyE);
      }
    } else if (
      isLegendaryRescueHeroId(this.characterId) ||
      this.characterId === 'kohano' ||
      this.characterId === 'takiiro' ||
      this.characterId === 'enader' ||
      this.characterId === 'centone'
    ) {
      this.virtualSkillR();
    }
  }

  public triggerSkillEFromUi(): void {
    if (this.captureDuelHudKey('KeyE')) return;
    if (this.phase === 'playing' && !this.paused) this.trySkillE();
  }

  public triggerSkillQFromUi(): void {
    if (this.captureDuelHudKey('KeyQ')) return;
    if (this.phase === 'playing' && !this.paused) this.trySkillQ();
  }

  public triggerDodgeFromUi(): void {
    if (this.captureDuelHudKey('ShiftLeft')) return;
    if (this.phase === 'playing' && !this.paused) this.tryDodge();
  }

  public triggerDeflectFromUi(): void {
    if (this.captureDuelHudKey('KeyK')) return;
    if (this.phase === 'playing' && !this.paused) this.tryDeflect();
  }

  public triggerAttackFromUi(): void {
    if (this.captureDuelHudKey('KeyJ')) return;
    if (this.phase === 'playing' && !this.paused) this.tryPlayerAttack();
  }

  private captureDuelHudKey(code: string): boolean {
    if (!this.captureDuel({ kind: 'key', code, down: true })) return false;
    this.captureDuel({ kind: 'key', code, down: false });
    return true;
  }

  private recomputePlayerStats(healBonus: boolean): void {
    const prevMax = this.stats.maxHp;
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    if (this.player) {
      const targetMax = this.mode === 'duel' && this.phase === 'playing'
        ? Math.round(this.stats.maxHp * 3.2)
        : this.stats.maxHp;
      const diff = targetMax - prevMax;
      this.player.maxHp = targetMax;
      this.player.armor = this.stats.armor;
      this.player.magicArmor = this.stats.magicArmor;
      if (healBonus) {
        this.healFighter(this.player, Math.max(25, diff));
      } else {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp);
      }
    }
  }

  /** @internal */ refreshOpeningShield(): void {
    if (!this.player || this.stats.openingShieldPct <= 0) {
      this.playerShield = 0;
      this.playerMaxShield = 0;
      return;
    }
    const amt = Math.round(this.player.maxHp * this.stats.openingShieldPct);
    this.playerShield = amt;
    this.playerMaxShield = amt;
  }

  /** @internal */ absorbPlayerDamageWithShield(dmg: number): number {
    if (dmg <= 0) return dmg;
    if (this.isDenraiStealthed(this.player)) return 0;
    // Kohano Q grants boosted dodge chance during the 10s hunt window
    if (
      this.characterId === 'kohano' &&
      this.kohano.ultTimer > 0 &&
      battleRandom() < KOHANO_CONFIG.qDodgeBonus
    ) {
      if (this.player) {
        this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, 'NÉ!', 0x60a5fa, 18);
      }
      return 0;
    }
    // Enader City Illusion: 10 ordinary NPCs (150 HP each) intercept hits near Enader.
    // Note: Enader stealth remains HITTABLE/DAMAGEABLE when no NPC intercepts!
    if (this.characterId === 'enader' && this.enader.cityActive && this.player) {
      const hitNpc = this.enader.interceptDamageNear(
        this.player.x,
        this.player.y - 44,
        dmg,
        125
      );
      if (hitNpc.intercepted) {
        this.vfx.spawnFloatingText(
          hitNpc.npcX,
          hitNpc.npcY - 82,
          hitNpc.npcKilled ? 'NPC HY SINH!' : `-${Math.round(dmg)} NPC`,
          0x22d3ee,
          15
        );
        if (hitNpc.cityEnded) {
          if (!this.hasAnyEnaderCityActive()) this.arena.setOverrideScene(null);
          this.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * this.getEffectiveCooldownMult();
          this.pushEvent('enader', 'ẢO ẢNH THÀNH PHỐ TAN VỠ — E HỒI 10s');
        }
        return 0;
      }
    }
    this.clearChindPetalsOnHit();
    dmg = this.mitigateCombatResolveDamage(this.player, dmg);
    if (this.characterId === 'moutte') dmg = this.moutte.absorb(dmg);
    if (this.playerShield <= 0 || dmg <= 0) return dmg;
    const absorbed = Math.min(this.playerShield, dmg);
    this.playerShield -= absorbed;
    const leftover = dmg - absorbed;
    if (this.player && absorbed > 0) {
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, `KHIÊN -${absorbed}`, 0x38bdf8, 16);
    }
    return leftover;
  }

  /** @internal */ applySkillHpCost(): void {
    if (this.phase !== 'playing' || !this.player || this.stats.skillHpCostPct <= 0) return;
    if (this.player.hp <= 2) return;
    const hpCost = Math.max(1, Math.round(this.player.hp * this.stats.skillHpCostPct));
    this.player.hp = Math.max(1, this.player.hp - hpCost);
    this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, `-${hpCost} HP (KHẾ ƯỚC)`, 0xfb7185, 14);
  }

  private handleResize(): void {
    if (!this.app) return;
    this.arena.resize(this.app.screen.width, this.app.screen.height);
  }

  /** @internal */ get legacyWave0State(): LegacyWave0HeroState {
    // Live getter/setter facade binding all 5 Wave-0 legacy heroes' inline fields to one canonical reset contract.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    return {
      get roninConnected() { return self.roninConnected; },
      set roninConnected(v) { self.roninConnected = v; },
      get roninDmgResistTimer() { return self.roninDmgResistTimer; },
      set roninDmgResistTimer(v) { self.roninDmgResistTimer = v; },
      get roninSwordIntent() { return self.roninSwordIntent; },
      set roninSwordIntent(v) { self.roninSwordIntent = v; },
      get roninAimingQTimer() { return self.roninAimingQTimer; },
      set roninAimingQTimer(v) { self.roninAimingQTimer = v; },
      get roninQSwordsFired() { return self.roninQSwordsFired; },
      set roninQSwordsFired(v) { self.roninQSwordsFired = v; },
      get roninQAimTarget() { return self.roninQAimTarget; },
      set roninQAimTarget(v) { self.roninQAimTarget = v; },
      get roninQPostFireTimer() { return self.roninQPostFireTimer; },
      set roninQPostFireTimer(v) { self.roninQPostFireTimer = v; },
      get roninSpeedBoostTimer() { return self.roninSpeedBoostTimer; },
      set roninSpeedBoostTimer(v) { self.roninSpeedBoostTimer = v; },
      get alkoneBloodEdgeTimer() { return self.alkoneBloodEdgeTimer; },
      set alkoneBloodEdgeTimer(v) { self.alkoneBloodEdgeTimer = v; },
      get alkoneBloodRageTimer() { return self.alkoneBloodRageTimer; },
      set alkoneBloodRageTimer(v) { self.alkoneBloodRageTimer = v; },
      get alkoneBloodRageElapsed() { return self.alkoneBloodRageElapsed; },
      set alkoneBloodRageElapsed(v) { self.alkoneBloodRageElapsed = v; },
      get alkoneRageStacks() { return self.alkoneRageStacks; },
      set alkoneRageStacks(v) { self.alkoneRageStacks = v; },
      get alkoneUltConnected() { return self.alkoneUltConnected; },
      set alkoneUltConnected(v) { self.alkoneUltConnected = v; },
      get alkoneDaggersCollected() { return self.alkoneDaggersCollected; },
      set alkoneDaggersCollected(v) { self.alkoneDaggersCollected = v; },
      get alkonePrimedStabTimer() { return self.alkonePrimedStabTimer; },
      set alkonePrimedStabTimer(v) { self.alkonePrimedStabTimer = v; },
      get alkoneEyeFlashTimer() { return self.alkoneEyeFlashTimer; },
      set alkoneEyeFlashTimer(v) { self.alkoneEyeFlashTimer = v; },
      get alkoneBasicStrikes() { return self.alkoneBasicStrikes; },
      set alkoneBasicStrikes(v) { self.alkoneBasicStrikes = v; },
      get alkoneOverheatPending() { return self.alkoneOverheatPending; },
      set alkoneOverheatPending(v) { self.alkoneOverheatPending = v; },
      get alkoneBlinkCooldown() { return self.alkoneBlinkCooldown; },
      set alkoneBlinkCooldown(v) { self.alkoneBlinkCooldown = v; },
      get denraiFocusTimer() { return self.denraiFocusTimer; },
      set denraiFocusTimer(v) { self.denraiFocusTimer = v; },
      get denraiRetreatAcc() { return self.denraiRetreatAcc; },
      set denraiRetreatAcc(v) { self.denraiRetreatAcc = v; },
      get denraiAmmo() { return self.denraiAmmo; },
      set denraiAmmo(v) { self.denraiAmmo = v; },
      get denraiReloadTimer() { return self.denraiReloadTimer; },
      set denraiReloadTimer(v) { self.denraiReloadTimer = v; },
      get denraiStealthTimer() { return self.denraiStealthTimer; },
      set denraiStealthTimer(v) { self.denraiStealthTimer = v; },
      get denraiHatGlintTimer() { return self.denraiHatGlintTimer; },
      set denraiHatGlintTimer(v) { self.denraiHatGlintTimer = v; },
      get denraiAimHoldTimer() { return self.denraiAimHoldTimer; },
      set denraiAimHoldTimer(v) { self.denraiAimHoldTimer = v; },
      get highNoonSunsetAlpha() { return self.highNoonSunsetAlpha; },
      set highNoonSunsetAlpha(v) { self.highNoonSunsetAlpha = v; },
      get highNoonDiagonalSlash() { return self.highNoonDiagonalSlash; },
      set highNoonDiagonalSlash(v) { self.highNoonDiagonalSlash = v; },
      get chindAimTimer() { return self.chindAimTimer; },
      set chindAimTimer(v) { self.chindAimTimer = v; },
      get chindRadarPhase() { return self.chindRadarPhase; },
      set chindRadarPhase(v) { self.chindRadarPhase = v; },
      get chindLockedAngle() { return self.chindLockedAngle; },
      set chindLockedAngle(v) { self.chindLockedAngle = v; },
      get chindFireChainTimer() { return self.chindFireChainTimer; },
      set chindFireChainTimer(v) { self.chindFireChainTimer = v; },
      get chindFireEndX() { return self.chindFireEndX; },
      set chindFireEndX(v) { self.chindFireEndX = v; },
      get chindFireEndY() { return self.chindFireEndY; },
      set chindFireEndY(v) { self.chindFireEndY = v; },
      get chindSubstituteTimer() { return self.chindSubstituteTimer; },
      set chindSubstituteTimer(v) { self.chindSubstituteTimer = v; },
      get chindGrabCooldown() { return self.chindGrabCooldown; },
      set chindGrabCooldown(v) { self.chindGrabCooldown = v; },
      get chindGrabbedEnemy() { return self.chindGrabbedEnemy; },
      set chindGrabbedEnemy(v) { self.chindGrabbedEnemy = v; },
      get chindLobbyAutoFireE() { return self.chindLobbyAutoFireE; },
      set chindLobbyAutoFireE(v) { self.chindLobbyAutoFireE = v; },
      get chindPetalSlashPendingRetreat() { return self.chindPetalSlashPendingRetreat; },
      set chindPetalSlashPendingRetreat(v) { self.chindPetalSlashPendingRetreat = v; },
      get chindPetalSlashHitAny() { return self.chindPetalSlashHitAny; },
      set chindPetalSlashHitAny(v) { self.chindPetalSlashHitAny = v; },
      get chindBlossomDash() { return self.chindBlossomDash; },
      set chindBlossomDash(v) { self.chindBlossomDash = v; },
      get chindPetalRecallActive() { return self.chindPetalRecallActive; },
      set chindPetalRecallActive(v) { self.chindPetalRecallActive = v; },
      get aetherBeamTimer() { return self.aetherBeamTimer; },
      set aetherBeamTimer(v) { self.aetherBeamTimer = v; },
      get aetherBeamAngle() { return self.aetherBeamAngle; },
      set aetherBeamAngle(v) { self.aetherBeamAngle = v; },
      get aetherBeamTickAcc() { return self.aetherBeamTickAcc; },
      set aetherBeamTickAcc(v) { self.aetherBeamTickAcc = v; },
      get aetherBeamHitIds() { return self.aetherBeamHitIds; },
      set aetherBeamHitIds(v) { self.aetherBeamHitIds = v; },
      get aetherBeamBurstDone() { return self.aetherBeamBurstDone; },
      set aetherBeamBurstDone(v) { self.aetherBeamBurstDone = v; },
      get aetherStormTimer() { return self.aetherStormTimer; },
      set aetherStormTimer(v) { self.aetherStormTimer = v; },
      get aetherStormStrikeAcc() { return self.aetherStormStrikeAcc; },
      set aetherStormStrikeAcc(v) { self.aetherStormStrikeAcc = v; },
      get aetherStormCloudAlpha() { return self.aetherStormCloudAlpha; },
      set aetherStormCloudAlpha(v) { self.aetherStormCloudAlpha = v; },
    };
  }

  /** @internal */ clearProjectiles() : void { lifeRt_clearProjectiles(this); }

  /** @internal */ getCharacterStance(): CharacterId {
    return this.characterId;
  }

  /** @internal */ environmentStatusPills(): HeroStatusPill[] {
    const pills: HeroStatusPill[] = [];
    const immortalLeft = Math.max(this.teamSupportBuffs.immortalTimer, this.player?.immortalTimer ?? 0);
    if (immortalLeft > 0) pills.push({ id: 'pilera.immortal', characterId: this.characterId,
      kind: 'timer', label: 'BẤT TỬ THÁNH TRỤ', value: `${immortalLeft.toFixed(1)}s`, tone: 'empowered', icon: 'shield', priority: 0 });
    if (this.player?.revivalBlocked) pills.push({ id: 'void.noRevive', characterId: this.characterId,
      kind: 'text', label: 'CẤM HỒI SINH', value: 'HẾT MAP', tone: 'danger', icon: 'shield', priority: 0 });
    const zone = this.terrain.natural.zone;
    if (zone && zone.age < NATURAL_HAZARDS.telegraph) pills.push({ id: 'nature.warning', characterId: this.characterId,
      kind: 'timer', label: `⚠ ${NATURAL_LABELS[zone.kind]}`, value: `${(NATURAL_HAZARDS.telegraph - zone.age).toFixed(1)}s`,
      tone: 'danger', icon: 'flame', priority: 1 });
    for (const [kind, remaining] of this.terrain.natural.debuffs) pills.push({ id: `nature.${kind}`, characterId: this.characterId,
      kind: 'timer', label: NATURAL_LABELS[kind], value: `${remaining.toFixed(1)}s`, tone: 'danger', icon: 'flame', priority: 2 });
    return pills;
  }

  // Natural debuffs and expansion hazards only. Void Tower strikes use their own damage path.
  /** @internal */ hazardDamageMultiplier(): number {
    if (!this.hasTactic('a_1')) return 1;
    return this.player.hp < this.player.maxHp * 0.4 && this.hasTactic('a_2b') ? 0.75 : 0.9;
  }

  /** @internal */ updateNaturalHazards(dt: number) : void { terRt_updateNaturalHazards(this, dt); }

  /** @internal */ getEffectivePlayerArmor(): number {
    const inToxicCloud = Boolean(
      this.player &&
        this.hazardManager.isActive() &&
        this.hazardManager.isEntityInsideToxicCloud(this.player.x, this.player.y)
    );
    return computeEffectiveArmorValue({
      baseArmor: this.stats.armor,
      relicBonusArmor: this.relicMods.bonusArmor,
      heroBonusArmor:
        (this.characterId === 'takayo' ? this.takayo.getBonusArmor() : 0) +
        (this.characterId === 'mscapetank' ? this.mscapetank.getTankBonusArmor() : 0),
      tfBonusPct: this.characterId === 'tfuneon' ? this.tfuneon.getBonusArmorPct() : 0,
      corrosionActive: this.terrain.natural.active('corrosion'),
      corrosionMult: NATURAL_HAZARDS.armorMultiplier,
      inToxicCloud,
      toxicDefPenalty: BALANCE_RULES.toxicTankDefPenalty,
    });
  }

  /** @internal */ getEffectivePlayerMagicArmor(): number {
    return computeEffectiveMagicArmorValue({
      baseMagicArmor: this.stats.magicArmor,
      relicBonusMagicArmor: this.relicMods.bonusMagicArmor,
      heroBonusMagicArmor:
        (this.characterId === 'takayo' ? this.takayo.getBonusMagicArmor() : 0) +
        (this.characterId === 'mscapetank' ? this.mscapetank.getTankBonusMagicArmor() : 0),
      corrosionActive: this.terrain.natural.active('corrosion'),
      corrosionMult: NATURAL_HAZARDS.armorMultiplier,
    });
  }

  /** @internal */ isTakayoRobot(f: Fighter): boolean {
    if (f.stance !== 'takayo') return false;
    if (f.isPlayer) return this.takayo.isRobotActive();
    if (this.mode === 'pvp_local') return f.takayoRemoteRobot ?? Boolean(this.pvpSync.opponentMeta.takayoRobot);
    return f.archetype === 'duelist' && this.duelAi.newHeroes.isTakayoRobot();
  }

  /** @internal */ withDamageBucket<T>(bucket: SkillDamageBucket, fn: () => T): T {
    const prev = this.activeDamageBucket;
    this.activeDamageBucket = bucket;
    try {
      return fn();
    } finally {
      this.activeDamageBucket = prev;
    }
  }

  /** @internal */ inferPlayerDamageBucket(sourceHint?: string | null): SkillDamageBucket {
    if (this.activeDamageBucket) return this.activeDamageBucket;
    if (sourceHint) return classifySkillBucket(sourceHint);
    const attackState = this.player?.currentAttack?.state;
    if (attackState) return classifySkillBucket(attackState);
    const pState = this.player?.state;
    if (pState && pState !== 'idle' && pState !== 'run' && pState !== 'jump' && pState !== 'fall') {
      return classifySkillBucket(pState);
    }
    return 'basic';
  }

  /** @internal */ recordPlayerDamageOut(target: Fighter, damage: number, sourceHint?: string | null): void {
    if (this.phase !== 'playing' || damage <= 0) return;
    if (target.isPlayer || target === this.coopAlly) return;
    const bucket = this.inferPlayerDamageBucket(sourceHint);
    this.matchSummary?.recordDamage(damage, bucket, this.player?.name);
    if (this.mode === 'training') {
      this.trainingTelemetry.recordHit(damage, bucket, this.clock);
    }
  }

  /** @internal */ healFighter(target: Fighter, amount: number): number {
    const gained = healLivingFighter(target, amount);
    if (gained > 0 && target === this.player && this.phase === 'playing') {
      this.matchSummary?.recordHeal(gained);
    }
    return gained;
  }

  /** @internal */ getMatchSummaryLabels(): Partial<Record<SkillDamageBucket, string>> {
    if (this.party?.reserve) return {};
    return buildMatchSummaryLabels(CHARACTER_DEFINITIONS[this.characterId].skills);
  }

  /** @internal */ subtractFighterHp(target: Fighter, damage: number): void {
    if (this.campaignCheckpointRestoring) return;
    if (this.isDenraiStealthed(target)) return;
    if (this.mode === 'duel' && !target.isPlayer && target.stance === 'moutte') damage = this.duelMoutte.absorb(damage);
    if (this.phase === 'playing' && damage > 0) {
      if (target === this.player) {
        this.matchSummary?.recordDamageTaken(damage);
      } else if (this.activeDamageBucket !== null && !target.isPlayer && target !== this.coopAlly) {
        this.matchSummary?.recordDamage(damage, this.activeDamageBucket, this.player?.name);
        if (this.mode === 'training') {
          this.trainingTelemetry.recordHit(damage, this.activeDamageBucket, this.clock);
        }
      }
    }
    const remaining = target.hp - damage;
    // The local PvP defender applies armor and shield before confirming a K.O.
    target.hp = this.mode === 'pvp_local' && !target.isPlayer ? remaining : Math.max(target.isDummy ? 1 : 0, remaining);
  }

  /** @internal */ mitigateRobotBonus(damage: number, target: Fighter, isPhysical: boolean): number {
    if (damage <= 0 || !this.isTakayoRobot(target)) return damage;
    const armor = isPhysical ? target.armor : target.magicArmor;
    const bonus = isPhysical ? TAKAYO_ROBOT_BONUS_ARMOR : TAKAYO_ROBOT_BONUS_MAGIC_ARMOR;
    return mitigateArmorDamageBonus(damage, armor, bonus);
  }

  /** @internal */ activateCombatResolve(): void {
    if (this.isPlayerTimeFrozen()) return;
    const p = this.player;
    if (!p || p.hp <= 0 || p.state === 'death' || (p.combatResolveCooldown ?? 0) > 0) return;
    p.combatResolveTimer = COMBAT_RESOLVE.duration;
    p.combatResolveCooldown = COMBAT_RESOLVE.cooldown * this.getEffectiveCooldownMult();
    this.clearFighterControl(p);
    this.hitstopTimer = 0;
    this.vfx.spawnAuraRing(p.x, p.y - 50, COMBAT_RESOLVE.color, 116);
    this.pushEvent('deflect', 'GIẢI KHỐNG — KHÁNG KHỐNG CHẾ VÀ GIẢM 50% SÁT THƯƠNG');
    this.emitHud(true);
  }

  /** @internal */ mitigateCombatResolveDamage(target: Fighter, damage: number): number {
    if ((target.combatResolveTimer ?? 0) <= 0 || damage <= 0) return damage;
    return Math.max(1, Math.round(damage * COMBAT_RESOLVE.damageMultiplier));
  }

  /** @internal */ isStageEnemy(f: Fighter): boolean {
    return isPveEnemy(f) && (this.mode === 'campaign' || Boolean(this.activeExpansionMap));
  }

  /** @internal */ isEnemyHardControlImmune(f: Fighter): boolean {
    return !f.isPlayer && !f.isDummy &&
      (f.archetype === 'slag_guard' || (f.archetype === 'chrono_warden' && this.isStageEnemy(f)));
  }

  /** @internal */ isFighterControlImmune(f: Fighter): boolean {
    return this.isTakayoRobot(f) || this.isDenraiStealthed(f) || (f.combatResolveTimer ?? 0) > 0;
  }

  /** @internal */ resistsHitReaction(f: Fighter): boolean {
    if (f.isPlayer && this.isPlayerTimeFrozen()) return true;
    if (this.isFighterControlImmune(f) || this.isEnemyHardControlImmune(f)) return true;
    // The LAN defender rolls once when it applies the confirmed hit.
    if (f.hp <= 0 || (!f.isPlayer && this.mode === 'pvp_local')) return false;
    if (f.isPlayer && this.characterId === 'kohano' && this.kohano.ultTimer > 0 &&
      battleRandom() < KOHANO_CONFIG.qCcResistBonus) return true;
    return hasCombatResolve(f.stance) && battleRandom() < COMBAT_RESOLVE.flinchResistance;
  }

  /** @internal */ clearFighterControl(f: Fighter): void {
    f.attackSlowTimer = 0;
    f.staggerTimer = f.slowTimer = f.electrifiedTimer = 0;
    f.aodawaSlamSlow = f.bossControlSlowTimer = 0;
    this.clearFighterHardControl(f);
  }

  /** @internal */ clearFighterHardControl(f: Fighter): void {
    f.stunTimer = f.impaleTimer = 0;
    if (f.hp > 0 && (f.state === 'stunned' || f.state === 'hit' || f.state === 'knockback' ||
      f.state === 'thrown' || f.state === 'grabbed' || f.state === 'impaled' || f.state === 'getup')) {
      f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      f.stateTime = 0;
      f.currentAttack = null;
      f.vx = f.vy = 0;
    }
  }

  /** @internal */ clearRobotDebuffs(f: Fighter): void {
    f.slowTimer = f.electrifiedTimer = f.atkDebuffTimer = f.physVulnTimer = f.combatWeakenTimer = 0;
    f.burnTimer = f.burnTickAcc = f.burnDps = f.poisonTimer = f.poisonTickAcc = f.poisonTickCount = 0;
    f.shockTimer = f.shockTickAcc = f.shockDps = 0;
    this.clearFighterControl(f);
    f.aodawaWeaken = 0;
    f.achikoBleed = undefined;
  }

  /** @internal */ isChindAberration(): boolean {
    return (
      this.characterId === 'chind' &&
      Boolean(this.player) &&
      this.player.hp > 0 &&
      this.player.hp / this.player.maxHp < 0.2
    );
  }

  /** @internal */ getEffectiveDamageMult(): number {
    const isLowHp = Boolean(this.player && this.player.hp > 0 && this.player.hp / this.player.maxHp < 0.5);
    const lowHpBonus = isLowHp ? this.relicMods.lowHpDamageMult * (1 + this.stats.lowHpDmgBonus) : 1.0;
    const takayoBonus = this.characterId === 'takayo' ? this.takayo.getDamageMult() : 1.0;
    const alkoneEdge = this.characterId === 'alkone' && this.alkoneBloodEdgeTimer > 0 ? 1.12 : 1.0;
    const modDmg = this.activeModifier === 'blood_moon' ? 1.25 : 1.0;
    const inAir = Boolean(this.player && this.isAirborne(this.player));
    const airBonus =
      (inAir && this.activeModifier === 'void_gravity' ? 1.3 : 1.0) *
      (inAir ? this.cursedMods.airDamageMult : this.cursedMods.groundDamageMult);
    return (
      this.stats.damageMult *
      (this.isChindAberration() ? 1.15 : 1.0) *
      lowHpBonus *
      takayoBonus *
      alkoneEdge *
      this.cursedMods.damageMult *
      modDmg *
      airBonus * this.aodawaAttackMultiplier(this.player) *
      (this.terrain.natural.active('frailty') ? NATURAL_HAZARDS.damageMultiplier : 1)
    );
  }

  /** @internal */ reflectGearDamage(hpDamage: number, source?: Fighter): void {
    const player = this.player;
    if (this.phase !== 'playing' || !player || player.hp <= 0 || !source || source.isPlayer ||
        source.hp <= 0 || source.invincibleTimer > 0 || this.isTakayoRobot(source)) return;
    const damage = Math.floor(Math.min(hpDamage * (this.stats.reflectPct ?? 0), this.stats.baseAtk * 0.45));
    if (damage <= 0) return;
    if (this.mode === 'pvp_local') {
      this.pvpSync.sendReflect(damage, player.x, player.y);
      return;
    }
    const dealt = Math.min(damage, source.hp - 1);
    if (dealt <= 0) return;
    this.subtractFighterHp(source, dealt);
    this.vfx.spawnFloatingText(source.x, source.y - 108, `PHẢN ${dealt}`, 0xc4b5fd, 16);
  }

  /** @internal */ getEffectiveCooldownMult(): number {
    const takiiroLv4Cdr =
      this.characterId === 'takiiro'
        ? 1 - this.takiiro.getSpatialCdrBonus(this.stats.heroLevel)
        : 1.0;
    return (
      this.stats.cooldownMult *
      (this.isChindAberration() ? 0.9 : 1.0) *
      takiiroLv4Cdr *
      this.relicMods.skillCdMult *
      this.cursedMods.cdMult
    );
  }

  /** @internal */ getEffectiveDurationMult(): number {
    return this.isChindAberration() ? 1.05 : 1.0;
  }

  /** @internal */ setupLobbyStage() : void { lifeRt_setupLobbyStage(this); }

  /** @internal */ resetRun() : void { lifeRt_resetRun(this); }

  /** @internal */ triggerPvEPortalEntry(mapKey: string, isExpansion: boolean) : void { lifeRt_triggerPvEPortalEntry(this, mapKey, isExpansion); }

  /** @internal */ spawnDuelOpponent() : void { lifeRt_spawnDuelOpponent(this); }

  /** @internal */ startNextDuelRound() : void { lifeRt_startNextDuelRound(this); }

  /** @internal */ bindLocalPvpSyncCallbacks() : void { pvpSes_bindLocalPvpSyncCallbacks(this); }

  /** @internal */ grantLocalPvpWinReward(winnerSlot: PvpSlot | null): void {
    const match = this.pvpMatchPayload;
    if (!match || this.secondary || winnerSlot !== match.mySlot || this.pvpMatchReward) return;

    const reward = rollPvpWinReward(match.bestOf);
    this.pvpMatchReward = reward;
    this.souls += reward.souls;
    this.emeralds += reward.emeralds;
    this.inventory.gear[reward.gearId] = (this.inventory.gear[reward.gearId] ?? 0) + 1;
    this.persistSave();
  }

  /** @internal */ startLocalPvpRound(roundNumber: number) : void { pvpSes_startLocalPvpRound(this, roundNumber); }

  /** @internal */ buildLocalPvpVisualMeta() : PvpHeroVisualMeta { return pvpSes_buildLocalPvpVisualMeta(this); }

  /** @internal */ hasAnyEnaderCityActive(): boolean {
    return (
      this.enader.cityActive ||
      Boolean(this.duelPartner?.enader.cityActive) ||
      Boolean(this.pvpSync?.opponentMeta?.enaderCityActive)
    );
  }

  /** @internal */ hasActivePvpDecoys(): boolean {
    const p = this.duelPartner;
    const meta = this.pvpSync?.opponentMeta;
    return (
      this.enader.cityActive ||
      Boolean(p?.enader.cityActive) ||
      Boolean(meta?.enaderCityActive)
    );
  }

  /** @internal */ clearPvpDecoys(): void {
    for (const r of this.pvpEnaderNpcRenderers.values()) {
      this.pvpDecoyLayer.removeChild(r.container);
      r.container.destroy({ children: true });
    }
    this.pvpEnaderNpcRenderers.clear();
    this.pvpDecoyHpGfx.clear();
  }

  /** @internal */ syncPvpDecoys(fx: PvpLiveFxItem[]) : void { pvpSes_syncPvpDecoys(this, fx); }

  /** @internal */ handleIncomingPvpHit(hit: PvpHitPacket) : void { pvpVis_handleIncomingPvpHit(this, hit); }

  /** @internal */ startLocalPvpKnockout(f: Fighter, dir?: 1 | -1): void {
    if (f.state === 'death') return;
    if (f.currentAttack) this.stopEndedAttackAudio(f, f.currentAttack);
    f.currentAttack = null;
    f.bufferedAttack = false;
    f.aiAnimTimer = f.stunTimer = f.impaleTimer = 0;
    f.state = 'death';
    f.stateTime = 0;
    f.stateDuration = 0.55;
    f.vx = dir === undefined ? 0 : dir * 140;
    f.vy = Math.min(f.vy, 0);
    this.playerJumpBufferTimer = 0;
  }

  /** @internal */ applyPvpHitEffects(p: Fighter, rival: Fighter | undefined, hit: PvpHitPacket, piercing: boolean) : void { pvpVis_applyPvpHitEffects(this, p, rival, hit, piercing); }

  /** @internal */ updateRemotePvpVisuals(f: Fighter, dt: number, draw: boolean) : void { pvpVis_updateRemotePvpVisuals(this, f, dt, draw); }

  /** @internal */ getPvpBridgeVfxCallbacks(rival: Fighter) {
    return {
      spawnAuraRing: (x: number, y: number, color: number, radius: number) =>
        this.vfx.spawnAuraRing(x, y, color, radius),
      spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) =>
        this.vfx.spawnFloatingText(x, y, text, color, size),
      spawnGroundExplosion: (x: number, groundY: number, facing: 1 | -1, mega: boolean) =>
        this.vfx.spawnGroundExplosion(x, groundY, facing, rival.palette, mega, 1),
      spawnBlinkBeam: (x1: number, y1: number, x2: number, y2: number, color: number, coreColor?: number) =>
        this.vfx.spawnBlinkBeam(x1, y1, x2, y2, color, coreColor ?? 0xffffff),
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
    };
  }

  /** @internal */ collectLocalPvpLiveFx() : { fx: PvpLiveFxItem[]; domainSlow: number; domainColor: number } { return pvpSes_collectLocalPvpLiveFx(this); }

  /** Spawns crisp melee slashes, dodge arcs & hero SFX (while projectiles/dragons/tornadoes are mirrored 1-to-1 by liveFx!) */
  /** @internal */ spawnRemotePvpStateVfx(f: Fighter) : void { pvpVis_spawnRemotePvpStateVfx(this, f); }

  /** @internal */ clearFighters(): void {
    for (const enemy of this.enemies) {
      killEntityTweens(enemy as unknown as { view?: unknown });
    }
    this.hazardManager.dispose();
    this.mapPhysics.clear();
    this.entryPortal?.clear();
    this.squadAi?.clear();
    this.enemyTraits.dispose();
    this.triggerZones.dispose();
    this.tacticalAi.dispose();
    this.duelMoutte.reset();
    this.duelSonLam.reset();
    this.fighterLayer.removeChildren();
    this.enemies = [];
  }

  /** @internal */ createFighter(cfg: { isPlayer: boolean; isBoss: boolean; isDummy: boolean; archetype?: EnemyArchetype; stance: CharacterId; hasDualKatanas: boolean; hasSingleDagger: boolean; hasLongsword: boolean; hasRevolver: boolean; hasMagicStaff: boolean; name: string; x: number; facing: 1 | -1; scale: number; maxHp: number; armor: number; magicArmor: number; maxGuardHp: number; palette: FighterPalette; dodgeChance: number; blockChance: number; }) : Fighter { return spawnRt_createFighter(this, cfg); }

  /** @internal */ spawnEnemy(name: string, x: number, palette: FighterPalette, maxHp: number, scale: number, isBoss: boolean, dodgeChance: number, blockChance: number, maxGuardHp: number, isDummy = false, archetype: EnemyArchetype = 'striker', armorOverride?: number, magicArmorOverride?: number) : void { spawnRt_spawnEnemy(this, name, x, palette, maxHp, scale, isBoss, dodgeChance, blockChance, maxGuardHp, isDummy, archetype, armorOverride, magicArmorOverride); }

  /** @internal */ spawnModeWave(waveNum: number) : void { spawnRt_spawnModeWave(this, waveNum); }

  /** @internal */ pushEvent(type: NonNullable<HudSnapshot['lastEvent']>['type'], label: string, target?: Fighter): void {
    if (this.mode === 'rescue' && this.activeRescueRun) {
      if (type === 'dodge' || type === 'deflect') {
        this.activeRescueRun.perfectCount += 1;
      } else if (type === 'guardBreak' && target?.isBoss) {
        this.activeRescueRun.bossBreakCount += 1;
      }
    }
    this.lastEvent = { id: ++this.eventSeq, type, label: tx(label) };
    this.emitHud(true);
  }

  // --- Input Handling ---

  public toggleMinimap(): void {
    this.minimapVisible = !this.minimapVisible;
    this.emitHud(true);
  }

  /** @internal */ buildMinimap(): MinimapSnapshot { return buildMinimapSnapshot(this); }
  /** @internal */ captureDuel(c: DuelControl): boolean { return captureDuelInput(this, c); }
  /** @internal */ replayDuelControl(c: DuelControl): void { inpreplayDuelControl(this, c); }
  /** @internal */ handleKeyDown(e: KeyboardEvent): void { inphandleKeyDown(this, e); }
  /** @internal */ applyKeyDown(code: string): void { applyKeyDownInput(this, code); }
  /** @internal */ handleKeyUp(e: KeyboardEvent): void { inphandleKeyUp(this, e); }
  /** @internal */ applyKeyUp(code: string): void { applyKeyUpInput(this, code); }
  /** @internal */ handleMouseMove(e: MouseEvent): void { inphandleMouseMove(this, e); }
  /** @internal */ extendDuelStroke(): void { extendDuelStrokeInput(this); }
  /** @internal */ capturePointer(op: 'move' | 'press' | 'release', x: number, y: number, button = 0): boolean { return capturePointerInput(this, op, x, y, button); }
  /** @internal */ getMouseWorldPos(clampToArena = true): Vec2 { return inpgetMouseWorldPos(this, clampToArena); }
  /** @internal */ screenToWorld(x: number, y: number, clampToArena: boolean): Vec2 { return screenToWorldPos(this, x, y, clampToArena); }
  /** @internal */ handleMouseDown(e: MouseEvent): void { inphandleMouseDown(this, e); }
  /** @internal */ pressPointer(button: number): void { pressPointerInput(this, button); }
  /** @internal */ handleMouseUp(e: MouseEvent): void { inphandleMouseUp(this, e); }
  /** @internal */ releasePointer(button: number): void { releasePointerInput(this, button); }

  // --- Player Actions ---

  /** @internal */ isPlayerActionLocked(f: Fighter) : boolean { return movRt_isPlayerActionLocked(this, f); }

  /** @internal */ syncArenaFloorAndVoidState(resetLives: boolean) : void { movRt_syncArenaFloorAndVoidState(this, resetLives); }

  /** @internal */ snapFighterToVoidRockIfNeeded(f: Fighter | undefined): void {
    if (!f || !this.terrain.isVoidFloatingMode()) return;
    const rockSpawn = this.terrain.voidRocks.getSpawnSurfaceNear(f.x);
    if (rockSpawn) {
      f.x = rockSpawn.x;
      f.y = rockSpawn.y;
      f.vx = 0;
      f.vy = 0;
    }
  }

  /** @internal */ handleVoidAbyssFall(f: Fighter) : void { movRt_handleVoidAbyssFall(this, f); }

  /**
   * Reduces horizontal & upward knockback when the player is hit near a rock/platform edge
   * (especially toward the cliff edge) so ledge fights feel fair and controllable.
   */
  /** @internal */ computePlayerEdgeAwareKnockback(target: Fighter, rawVx: number, rawVy: number) : { vx: number; vy: number } { return movRt_computePlayerEdgeAwareKnockback(this, target, rawVx, rawVy); }

  /** @internal */ isFighterGrounded(f: Fighter) : boolean { return movRt_isFighterGrounded(this, f); }

  /** @internal */ isAirborne(f: Fighter) : boolean { return movRt_isAirborne(this, f); }

  /** @internal */ performPlayerJump() : void { movRt_performPlayerJump(this); }

  /** @internal */ tryJump() : void { movRt_tryJump(this); }

  /** Universal High-Skill Active Deflect (K / C / RMB): 0.24s Golden Perfect Window + 0.24s Guard Hold. */
  /** @internal */ tryDeflect() : void { movRt_tryDeflect(this); }

  /** @internal */ flushBufferedCombatAction() : void { movRt_flushBufferedCombatAction(this); }

  /** @internal */ holdingRoninFollowup() : boolean { return movRt_holdingRoninFollowup(this); }

  /** @internal */ waitForRoninRecovery(action: 'dodge' | 'skillE') : boolean { return movRt_waitForRoninRecovery(this, action); }

  /** @internal */ tryDodge() : void { movRt_tryDodge(this); }

  /** @internal */ releaseAchikoQ(aim?: Vec2): void { sl_releaseAchikoQ(this, aim); }
  /** @internal */ achikoAimPoint(): Vec2 { return sl_achikoAimPoint(this); }
  /** @internal */ achikoAimEffect(p: Fighter) { return sl_achikoAimEffect(this, p); }
  /** @internal */ trySonLamAction(hero: SonLamId, action: SonLamAction, clickWorld?: Vec2): void { sl_trySonLamAction(this, hero, action, clickWorld); }
  /** @internal */ cancelAodawaAim(): void { sl_cancelAodawaAim(this); }
  /** @internal */ isAodawaPlacing(): boolean { return sl_isAodawaPlacing(this); }
  /** @internal */ aodawaPlacementY(point: Vec2): number | undefined { return sl_aodawaPlacementY(this, point); }
  /** @internal */ fighterHead(f: Fighter) { return sl_fighterHead(this, f); }
  /** @internal */ sonLamTargets() { return sl_sonLamTargets(this); }
  /** @internal */ trackPvpShot(target: Fighter, hpBefore: number, path: SonLamShotPath): void { sl_trackPvpShot(this, target, hpBefore, path); }
  /** @internal */ stopSonLamShot(path: SonLamShotPath, damage: number): boolean { return sl_stopSonLamShot(this, path, damage); }
  /** @internal */ sendSonLamHit(dmg: number, dir: 1 | -1, stunSec = 0, piercingArrow = false): void { sl_sendSonLamHit(this, dmg, dir, stunSec, piercingArrow); }
  /** @internal */ applyAchikoBleed(target: Fighter, seconds: number, dps: number): void { sl_applyAchikoBleed(this, target, seconds, dps); }
  /** @internal */ aodawaLeapRange(): number { return sl_aodawaLeapRange(this); }
  /** @internal */ prepareAodawaLeap(f: Fighter, aimX: number, trackAim = false): void { sl_prepareAodawaLeap(this, f, aimX, trackAim); }
  /** @internal */ aodawaLeapDestination(originX: number, facing: 1 | -1, aimX: number, range: number): number { return sl_aodawaLeapDestination(this, originX, facing, aimX, range); }
  /** @internal */ aodawaFloorY(x: number): number { return sl_aodawaFloorY(this, x); }
  /** @internal */ aodawaLandingY(x: number, fromY: number): number { return sl_aodawaLandingY(this, x, fromY); }
  /** @internal */ limitAodawaMovement(fromX: number, toX: number, feetY: number): number { return sl_limitAodawaMovement(this, fromX, toX, feetY); }
  /** @internal */ stoneStopsBlink(fighter: Fighter, x: number, y: number, showCue = false): boolean { return sl_stoneStopsBlink(this, fighter, x, y, showCue); }
  /** @internal */ aodawaRidgeBase(x: number, feetY: number): number | undefined { return sl_aodawaRidgeBase(this, x, feetY); }
  /** @internal */ applyAodawaImpact(target: Fighter, impact: NonNullable<SonLamHit['aodawa']>, dir: 1 | -1, ridgeTopY?: number): void { sl_applyAodawaImpact(this, target, impact, dir, ridgeTopY); }
  /** @internal */ aodawaAttackMultiplier(f?: Fighter): number { return sl_aodawaAttackMultiplier(this, f); }
  /** @internal */ controlMoveMultiplier(f: Fighter): number { return sl_controlMoveMultiplier(this, f); }
  /** @internal */ tickHeroControlDebuffs(f: Fighter, dt: number): void { sl_tickHeroControlDebuffs(this, f, dt); }
  /** @internal */ buildDuelSonLamContext(rival: Fighter): SonLamContext { return sl_buildDuelSonLamContext(this, rival); }
  /** @internal */ buildSonLamContext(): SonLamContext { return sl_buildSonLamContext(this); }
  /** @internal */ moutteCenter(f: Fighter): Vec2 { return moutte_moutteCenter(this, f); }
  /** @internal */ mouttePoseOverride(f: Fighter, aiming: boolean, release?: number): { state: FighterState; time: number } | undefined { return moutte_mouttePoseOverride(this, f, aiming, release); }
  /** @internal */ lockMoutteTarget(point: Vec2): boolean { return moutte_lockMoutteTarget(this, point); }
  /** @internal */ fireMoutteQ(): boolean { return moutte_fireMoutteQ(this); }
  /** @internal */ activateMoutte(f: Fighter, state: FighterState): void { moutte_activateMoutte(this, f, state); }
  /** @internal */ updateMoutte(f: Fighter, kit: MoutteController, dt: number, draw: boolean): void { moutte_updateMoutte(this, f, kit, dt, draw); }
  /** @internal */ moutteTargets(f: Fighter) { return moutte_moutteTargets(this, f); }
  /** @internal */ updateSonLam(dt: number, draw: boolean, freezeRival = false): void { sl_updateSonLam(this, dt, draw, freezeRival); }
  /** @internal */ setAodawaTerrain(steps: AodawaStoneStep[], draw: boolean): void { sl_setAodawaTerrain(this, steps, draw); }

  /** @internal */ tryPlayerAttack(clickWorld?: Vec2): void { dispatchHeroBasicAttack(this, clickWorld); }

  /** @internal */ trySkillE(): void { dispatchHeroSkillE(this); }

  /** Môi trường thi triển chiêu dùng chung cho người chơi (isAi=false) và AI Duel (isAi=true). */
  /** @internal */ buildSharedSkillEnv(f: Fighter, isAi: boolean): SkillEnv {
    return {
      airborne: this.isAirborne(f),
      vfxScale: isAi ? 1 : this.stats.vfxScale,
      beginAttack: (spec) => this.beginAttack(f, spec),
      spawnAuraRing: (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnAerialVortex: (x, y, pal, s) => this.vfx.spawnAerialVortex(x, y, pal, s),
      playSkillE: () => sound.playSkillE(),
      pushEvent: isAi ? undefined : (kind, label) => this.pushEvent(kind, label),
      tuning: isAi ? PVP_TUNING : undefined,
    };
  }

  /** @internal */ trySkillQ(): void { dispatchHeroSkillQ(this); }

  /** @internal */ cancelHuyiyangChargeQ(showFeedback: boolean): void { cancelHuyiyangChargeQAction(this, showFeedback); }

  /** @internal */ releaseHuyiyangChargedQ(): void { releaseHuyiyangChargedQAction(this); }
  /** @internal */ beginAttack(f: Fighter, spec: AttackSpec, facing?: 1 | -1) : void { movRt_beginAttack(this, f, spec, facing); }

  /** @internal */ playAttackStartAudio(f: Fighter, spec: AttackSpec) : void { movRt_playAttackStartAudio(this, f, spec); }

  /** @internal */ stopEndedAttackAudio(f: Fighter, spec: AttackSpec) : void { movRt_stopEndedAttackAudio(this, f, spec); }

  /** @internal */ getMoveInput(): -1 | 0 | 1 {
    if (this.phase !== 'playing') return 0;
    if (this.enemyTraits.isPlayerRooted() || this.enemyTraits.isPlayerGrabbed()) return 0;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return 0;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualMoveX < 0;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualMoveX > 0;
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  /** @internal */ getPointFacing(fighter: Fighter, aim?: Vec2, deadzone = 12): 1 | -1 | undefined {
    if (!aim || Math.abs(aim.x - fighter.x) <= deadzone) return undefined;
    return aim.x > fighter.x ? 1 : -1;
  }

  /** @internal */ getRadarAimFacing(fighter: Fighter): 1 | -1 {
    const aim = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : undefined;
    return this.getPointFacing(fighter, aim) ?? (this.getMoveInput() || fighter.facing);
  }

  /** @internal */ findNearestEnemy(x: number): Fighter | null {
    let best: Fighter | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.killed || e.state === 'death' || this.isDenraiHiddenFromViewer(e)) continue;
      const d = Math.abs(e.x - x);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  /** @internal */ isPlayerStealthed(): boolean {
    return (
      (this.characterId === 'denrai' && this.denraiStealthTimer > 0) ||
      (this.characterId === 'shurunji' && this.shurunjiStealthTimer > 0)
    );
  }

  /** @internal */ isDenraiStealthed(f: Fighter): boolean {
    if (f.hp <= 0 || f.state === 'death') return false;
    if (f.stance === 'denrai') {
      if (f.isPlayer) return this.denraiStealthTimer > 0;
      if (this.mode === 'pvp_local') return Boolean(f.denraiStealthed);
      return this.mode === 'duel' && this.duelAi.denraiStealthTimer > 0;
    }
    if (f.stance === 'shurunji') {
      if (f.isPlayer) return this.shurunjiStealthTimer > 0;
      if (this.mode === 'pvp_local') return Boolean(f.shurunjiStealthed || f.denraiStealthed);
      return this.mode === 'duel' && this.duelAi.shurunjiStealthTimer > 0;
    }
    return false;
  }

  /** @internal */ targetableEnemies(): Fighter[] {
    if (this.mode !== 'pvp_local' && this.mode !== 'duel') return this.enemies;
    return this.enemies.filter((enemy) => !this.isDenraiStealthed(enemy));
  }

  /** @internal */ isDenraiHiddenFromViewer(f: Fighter): boolean {
    return (!f.isPlayer || (this.mode === 'pvp_local' && this.secondary)) && this.isDenraiStealthed(f);
  }

  /** @internal */ showFighterMovementVfx(f: Fighter): boolean {
    // Keep positional particles and their seeded random draws consistent on both PvP views.
    return (this.mode !== 'pvp_local' && this.mode !== 'duel') || !this.isDenraiStealthed(f);
  }

  /** @internal */ findRearEnemy(f: Fighter, maxDist: number): Fighter | null {
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      const dx = (e.x - f.x) * f.facing;
      if (dx < -10 && Math.abs(dx) <= maxDist) return e;
    }
    return null;
  }

  /** @internal */ findFrontEnemy(f: Fighter, maxDist: number): Fighter | null {
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      const dx = (e.x - f.x) * f.facing;
      if (dx >= -10 && dx <= maxDist) return e;
    }
    return null;
  }

  /** @internal */ updateDuelOpponent(dt: number, rawDt: number) : void { duelOpp_updateDuelOpponent(this, dt, rawDt); }
  /** @internal */ isPlayerTimeFrozen(): boolean {
    if (this.phase !== 'playing') return false;
    if (this.mode === 'pvp_local') return this.lanTimeFrozen && !this.pvpSync.roundTransitionTimer;
    return this.mode === 'duel' && !this.duelAi.roundTransitionTimer &&
      this.enemies[0]?.stance === 'chronos' && this.duelAi.wave2Heroes.isChronosTimeStop();
  }

  // --- Main Step ---

  /** @internal */ step(rawDt: number, draw: boolean): void {
    if (this.campaignCheckpointRestoring) return;
    enforceCampaignGateBounds(this);
    const ctx = runStepTimeAndWorldPhase(this, rawDt, draw);
    if (!ctx) return;
    runStepTerrainAndVfxRenderPhase(this, ctx);
    stepReserve(this, ctx);
    runStepHeroControllersPhase(this, ctx);
    if (this.party.reserve && this.player.hp <= 0 && this.phase === 'playing' && !rescueParty(this)) {
      this.handleCoopOrSoloPlayerDeath();
    }
    updateCampaignJourney(this);
    if (draw) renderCampaignJourney(this);
    runStepPostSimAndPvpSyncPhase(this, ctx);
  }

  // --- Wave-0 Hero Module Host Adapters & Delegators (Ronin, Alkone, Denrai, ChinD, Aether) ---

  /** @internal */ buildRoninHost() : RoninCombatHost { return w0_buildRoninHost(this); }
  /** @internal */ buildAlkoneHost() : AlkoneCombatHost { return w0_buildAlkoneHost(this); }
  /** @internal */ buildDenraiHost() : DenraiCombatHost { return w0_buildDenraiHost(this); }
  /** @internal */ buildChindHost() : ChindCombatHost { return w0_buildChindHost(this); }
  /** @internal */ buildAetherHost() : AetherCombatHost { return w0_buildAetherHost(this); }
  /** @internal */ fireRoninAimedSwords(targetPt: Vec2) : void { w0_fireRoninAimedSwords(this, targetPt); }
  /** @internal */ summonRoninTenSwords(f: Fighter) : void { w0_summonRoninTenSwords(this, f); }
  /** @internal */ updateFlyingSwords(dt: number) : void { w0_updateFlyingSwords(this, dt); }
  /** @internal */ spawnAlkoneThrownDagger(f: Fighter) : void { w0_spawnAlkoneThrownDagger(this, f); }
  /** @internal */ updateThrownDaggers(dt: number) : void { w0_updateThrownDaggers(this, dt); }
  /** @internal */ updateTriangleDaggers(dt: number) : void { w0_updateTriangleDaggers(this, dt); }
  /** @internal */ tryAlkoneBlinkToDagger() : void { w0_tryAlkoneBlinkToDagger(this); }
  /** @internal */ startDenraiReload() : void { w0_startDenraiReload(this); }
  /** @internal */ getCoinAngleInfo(c: TossedCoin) : {
    deg: number;
    zone: CoinZone;
    reflectDirX: number;
    reflectDirY: number;
  } { return w0_getCoinAngleInfo(this, c); }
  /** @internal */ fireDenraiShot(f: Fighter, isAerial: boolean) : void { w0_fireDenraiShot(this, f, isAerial); }
  /** @internal */ updateBullets(dt: number) : void { w0_updateBullets(this, dt); }
  /** @internal */ getDenraiHighNoonPath(f: Fighter, aim: Vec2, rightHand: boolean) : SonLamShotPath { return w0_getDenraiHighNoonPath(this, f, aim, rightHand); }
  /** @internal */ highNoonHits(target: Fighter, path: SonLamShotPath): boolean { return w0_highNoonHits(this, target, path); }
  /** @internal */ startDenraiHighNoon(f: Fighter, point: Vec2) : void { w0_startDenraiHighNoon(this, f, point); }
  /** @internal */ spawnDenraiCoin(f: Fighter) : void { w0_spawnDenraiCoin(this, f); }
  /** @internal */ updateTossedCoins(dt: number) : void { w0_updateTossedCoins(this, dt); }
  /** @internal */ getChindRadarAngle() : number { return w0_getChindRadarAngle(this); }
  /** @internal */ fireChindSpearE() : void { w0_fireChindSpearE(this); }
  /** @internal */ tryChindSubstitute() : boolean { return w0_tryChindSubstitute(this); }
  /** @internal */ clearChindPetalsOnHit() : void { w0_clearChindPetalsOnHit(this); }
  /** @internal */ triggerChindSakuraShatter() : void { w0_triggerChindSakuraShatter(this); }
  /** @internal */ findSafeSakuraPetal() : SakuraPetal | null { return w0_findSafeSakuraPetal(this); }
  /** @internal */ performChindPetalBlinkSlash(clickWorld?: Vec2) : void { w0_performChindPetalBlinkSlash(this, clickWorld); }
  /** @internal */ performChindPetalBlinkToPetal(clickWorld?: Vec2) : void { w0_performChindPetalBlinkToPetal(this, clickWorld); }
  /** @internal */ buildChinDMarksCtx() { return w0_buildChinDMarksCtx(this); }
  /** @internal */ completeChindPetalSlashRetreat() : void { w0_completeChindPetalSlashRetreat(this); }
  /** @internal */ tryChindGrabThrow() : void { w0_tryChindGrabThrow(this); }
  /** @internal */ toggleChindPetalRecall() : void { w0_toggleChindPetalRecall(this); }
  /** @internal */ countNearbySakuraPetals() : number { return w0_countNearbySakuraPetals(this); }
  /** @internal */ updateSakuraPetals(dt: number) : void { w0_updateSakuraPetals(this, dt); }
  /** @internal */ activateDenraiBackstepFocus() : void { w0_activateDenraiBackstepFocus(this); }
  /** @internal */ spawnRoninFireWave(f: Fighter) : void { w0_spawnRoninFireWave(this, f); }
  /** @internal */ updateFireWaves(dt: number) : void { w0_updateFireWaves(this, dt); }
  /** @internal */ spawnAetherMagicPouch(f: Fighter, isAerial: boolean) : void { w0_spawnAetherMagicPouch(this, f, isAerial); }
  /** @internal */ updateMagicPouches(dt: number) : void { w0_updateMagicPouches(this, dt); }
  /** @internal */ updateStormStrikes(dt: number) : void { w0_updateStormStrikes(this, dt); }

  /** Magic Damage Pipeline: mitigated by target's Magic Armor (Giáp Phép), reduced by magicPenPct (e.g. +15% on Aether E!) */
  /** @internal */ applyMagicDamage(attacker: Fighter, target: Fighter, rawDmg: number, heavy: boolean, keepStun: boolean, magicPenPct = 0, extraTag?: string) : void { cmbDef_applyMagicDamage(this, attacker, target, rawDmg, heavy, keepStun, magicPenPct, extraTag); }

  /** @internal */ updateScarf(f: Fighter, dt: number) : void { phyRt_updateScarf(this, f, dt); }

  /** @internal */ updateFighter(f: Fighter, dt: number, draw: boolean) : void { phyRt_updateFighter(this, f, dt, draw); }

  /** @internal */ renderFighterFrame(f: Fighter, renderState = f.state, chindSwordDrawn = f.isPlayer && f.stance === 'chind' && this.sakuraPetals.length > 0, isJuraenCannon = f.isPlayer && f.stance === 'juraen' && this.juraen.form === 'cannon', denraiUsingIkAim = false, veldrisUsingIkAim = false): void { rndRt_renderFighterFrame(this, f, renderState, chindSwordDrawn, isJuraenCannon, denraiUsingIkAim, veldrisUsingIkAim); }

  /** Takayo Giant Robot Landing Earthquake (works on both Ground and Elevated Platforms!) */
  /** @internal */ triggerTakayoRobotLandingQuake(f: Fighter, landY: number) : void { phyRt_triggerTakayoRobotLandingQuake(this, f, landY); }

  /** Ronin Q Ground/Platform Landing: 5m (~310px) 2.0s Stun + 3.0s 20% Damage Reduction! */
  /** @internal */ triggerRoninQLandingStun(f: Fighter): void {
    const impactY = f.y;
    triggerRoninQLandingStunAction(this.buildRoninHost(), f);
    if (this.terrain.enabled) {
      this.terrain.damagePillarsInRadius(f.x, impactY - 30, 190, 90, this.buildTerrainCallbacks());
    }
    this.vfx.spawnFloatingText(f.x, f.y - 122, '20% DMG RESIST (3s)', 0xfbbf24, 18);
  }

  /** @internal */ triggerAerialLandingImpact(f: Fighter, spec: AttackSpec) : void { phyRt_triggerAerialLandingImpact(this, f, spec); }

  /** @internal */ movePlayerDuringCast(f: Fighter, dt: number, turn: boolean): void {
    const move = this.getMoveInput();
    const grounded = this.isFighterGrounded(f);
    const speed = this.stats.moveSpeed * this.controlMoveMultiplier(f) * (grounded ? 1 : 0.92);
    f.vx += (move * speed - f.vx) * Math.min(1, dt * (grounded ? 18 : 10));
    if (move && turn) f.facing = move;
  }

  /** @internal */ updateAttackState(f: Fighter, dt: number): void { tickAttackState(this, f, dt); }

  /** Applies Posture (Giáp Thế) damage and triggers PHÁ THẾ (Stagger +35% Damage Taken) when empty! */
  /** @internal */ applyEnemyPostureDamage(target: Fighter, postureDmg: number, dir: 1 | -1) : void { cmbDef_applyEnemyPostureDamage(this, target, postureDmg, dir); }

  /** Queues an enemy melee or specialist strike with clear Gold ✦ (Parryable) or Red ⚠ (Unblockable) cue. */
  /** @internal */ queueEnemyTelegraph(
    e: Fighter,
    spec: AttackSpec,
    kind: TelegraphKind,
    duration: number,
    followups = 0
  ): void {
    e.pendingEnemyAttack = spec;
    e.telegraphTimer = duration;
    e.telegraphMax = duration;
    e.telegraphKind = kind;
    e.comboFollowupLeft = followups;
    sound.playTelegraphWarning(kind === 'unblockable');
  }

  /** Checks player-side dodge/i-frame/barrier/immunity against an incoming attack (shared by melee & aerial slam). */
  /** @internal */ checkPlayerDefenseNegation(attacker: Fighter, target: Fighter, undodgeable = false) : boolean { return cmbDef_checkPlayerDefenseNegation(this, attacker, target, undodgeable); }

  /** @internal */ resolveIncomingHit(attacker: Fighter, target: Fighter, spec: AttackSpec) : void { cmbDef_resolveIncomingHit(this, attacker, target, spec); }

  /** @internal */ applyBlockedHit(attacker: Fighter, target: Fighter, spec: AttackSpec) : void { cmbDef_applyBlockedHit(this, attacker, target, spec); }

  /** @internal */ tryEnemyReactiveDodge(enemy: Fighter, attacker: Fighter, spec: AttackSpec) : boolean { return cmbDef_tryEnemyReactiveDodge(this, enemy, attacker, spec); }

  /** @internal */ triggerEnemyDodge(enemy: Fighter, player: Fighter) : void { cmbDef_triggerEnemyDodge(this, enemy, player); }

  /** Unified clean color-coded floating damage numbers (no verbose skill/pen text clutter!). */
  /** @internal */ spawnDamageNumber(x: number, y: number, amount: number, opts: { kind: 'physical' | 'magic' | 'pierce' | 'burn' | 'poison' | 'shock' | 'playerHit'; isCrit?: boolean; heavy?: boolean; }) : void { cmbDef_spawnDamageNumber(this, x, y, amount, opts); }

  /** Helper for non-melee hits (Ronin's 15 swords, Alkone's 3-dagger burst) */
  /** @internal */ applyDirectDamage(attacker: Fighter, target: Fighter, rawDmg: number, heavy: boolean, keepStun: boolean) : void { cmbDef_applyDirectDamage(this, attacker, target, rawDmg, heavy, keepStun); }

  /** @internal */ applyAlkoneBloodRageHitBonus(
    attacker: Fighter,
    baseDmg: number
  ): { dmg: number; isRageCrit: boolean } {
    return applyAlkoneBloodRageHitBonusAction(this.buildAlkoneHost(), attacker, baseDmg);
  }

  /** @internal */ grantBoeshokoCharge(f: Fighter): void {
    if (f.boeshokoCharge !== BOESHOKO_CHARGE_SECONDS) {
      this.vfx.spawnAuraRing(f.x, f.y - 48, f.palette.bladeEdge, 53 * f.scale);
      sound.playSignature('boeshoko', 'passive');
    }
    f.boeshokoCharge = BOESHOKO_CHARGE_SECONDS;
  }


  /** @internal */ applyHit(attacker: Fighter, target: Fighter, spec: AttackSpec, fromGuardBreak: boolean) : void { cmbHit_applyHit(this, attacker, target, spec, fromGuardBreak); }

  /** @internal */ handleEnemyKilled(attacker: Fighter, target: Fighter, dir: 1 | -1) : void { cmbHit_handleEnemyKilled(this, attacker, target, dir); }

  /** @internal */ handleDuelRoundEnd(winner: 'player' | 'ai') : void { cmbHit_handleDuelRoundEnd(this, winner); }

  // --- Enemy AI ---

  /** @internal */ updateEnemyAI(e: Fighter, dt: number) : void { eaiRt_updateEnemyAI(this, e, dt); }

  /**
   * Computes a clean ballistic arc so a walking enemy jumps cleanly from its current floating rock
   * onto a verified reachable target rock across a void gap.
   */
  /** @internal */ launchWalkingEnemyVoidJump(e: Fighter, targetX: number, targetY: number, baseSpeed: number) : void { eaiRt_launchWalkingEnemyVoidJump(this, e, targetX, targetY, baseSpeed); }

  /** @internal */ renderShowcaseSpotlight() : void { rndRt_renderShowcaseSpotlight(this); }

  // --- Camera & Screen Flash ---

  /** @internal */ updateCamera(rawDt: number) : void { rndRt_updateCamera(this, rawDt); }

  /** @internal */ renderScreenFlash(rawDt: number) : void { rndRt_renderScreenFlash(this, rawDt); }

  /** @internal */ getComboStepNumber() : number { return w1_getComboStepNumber(this); }
  /** @internal */ triggerGNyxPuppetSync(spec: AttackSpec) : void { w1_triggerGNyxPuppetSync(this, spec); }
  /** @internal */ applyGNyxDirectDamage(enemyId: number, rawDmg: number, kbX: number, kbY: number, stunSec: number, heavy: boolean, isStageSpread: boolean) : void { w1_applyGNyxDirectDamage(this, enemyId, rawDmg, kbX, kbY, stunSec, heavy, isStageSpread); }
  /** @internal */ juraenAimReach(enteringE = false) : number { return w1_juraenAimReach(this, enteringE); }
  /** @internal */ tryJuraenSprint() : void { w1_tryJuraenSprint(this); }
  /** @internal */ confirmJuraenLeap(targetX?: number) : void { w1_confirmJuraenLeap(this, targetX); }
  /** @internal */ tryJuraenTransform() : void { w1_tryJuraenTransform(this); }
  /** @internal */ fireJuraenAimedSpear(playShoot: (heavy: boolean) => void) : void { w1_fireJuraenAimedSpear(this, playShoot); }
  /** @internal */ finishJuraenSpearThrow(facing: 1 | -1) : void { w1_finishJuraenSpearThrow(this, facing); }
  /** @internal */ fireJuraenCannonBasic(isAir: boolean, aimTarget?: Vec2) : void { w1_fireJuraenCannonBasic(this, isAir, aimTarget); }
  /** @internal */ getJuraenEnemyTargets() { return w1_getJuraenEnemyTargets(this); }
  /** @internal */ isJuraenAlternateBasic(state: FighterState) : boolean { return w1_isJuraenAlternateBasic(this, state); }
  /** @internal */ applyJuraenDirectDamage(enemyId: number, rawDmg: number, armorPenPct: number, kbX: number, kbY: number, heavy: boolean, tag?: string) : void { w1_applyJuraenDirectDamage(this, enemyId, rawDmg, armorPenPct, kbX, kbY, heavy, tag); }
  /** @internal */ tryMujinkafuSheathe() : void { w1_tryMujinkafuSheathe(this); }
  /** @internal */ buildMujinkafuCtx() : MujinkafuUpdateContext { return w1_buildMujinkafuCtx(this); }
  /** @internal */ applyNewHeroDirectDamage(enemyId: number, rawDmg: number, kbX: number, kbY: number, stunSec: number, heavy: boolean, opts?: Parameters<typeof w1_applyNewHeroDirectDamage>[7]): void { w1_applyNewHeroDirectDamage(this, enemyId, rawDmg, kbX, kbY, stunSec, heavy, opts); }
  /** @internal */ startTakayoRocketPunch(f: Fighter, aim: Vec2) : void { w1_startTakayoRocketPunch(this, f, aim); }
  /** @internal */ aimTakayoRocketPose(f: Fighter, pose: Fighter['pose'], angle?: number) : void { w1_aimTakayoRocketPose(this, f, pose, angle); }
  /** @internal */ updateTakayoRocketPunch(f: Fighter, spec: AttackSpec, dt: number, activeStart: number, activeEnd: number) : void { w1_updateTakayoRocketPunch(this, f, spec, dt, activeStart, activeEnd); }
  /** @internal */ buildTakayoCtx() { return w1_buildTakayoCtx(this); }
  /** @internal */ buildOceanorCtx(mouseWorld: Vec2) { return w1_buildOceanorCtx(this, mouseWorld); }
  /** @internal */ hideHuyiyangAimPreview() : boolean { return w2_hideHuyiyangAimPreview(this); }
  /** @internal */ buildHuyiyangCtx(mouseWorld: Vec2) { return w2_buildHuyiyangCtx(this, mouseWorld); }
  /** @internal */ buildKenseiCtx(mouseWorld: Vec2) { return w2_buildKenseiCtx(this, mouseWorld); }
  /** @internal */ buildChronosCtx(mouseWorld: Vec2) { return w2_buildChronosCtx(this, mouseWorld); }
  /** @internal */ buildNagozaeCtx(mouseWorld: Vec2) { return w2_buildNagozaeCtx(this, mouseWorld); }
  /** @internal */ buildZhiMingCtx(mouseWorld: Vec2) { return w2_buildZhiMingCtx(this, mouseWorld); }
  /** @internal */ buildTFuneonCtx(mouseWorld: Vec2) { return w2_buildTFuneonCtx(this, mouseWorld); }
  /** @internal */ buildVeldrisCtx(_mouseWorld: Vec2, aimAngle: number) : VeldrisUpdateContext { return w2_buildVeldrisCtx(this, _mouseWorld, aimAngle); }

  /** @internal */ buildLazyHeroHudReaders() : HeroHudLazyReaders { return hudRt_buildLazyHeroHudReaders(this); }

  /** @internal */ readMetaHudSlice() {
    return this.hudMetaCache.getSnapshot(() => ({
      heroLoadouts: this.heroLoadouts,
      circuitLibrary: this.circuitLibrary,
      heroCircuits: this.heroCircuits,
      heroLevels: this.heroLevels,
      heroCopies: this.heroCopies,
      heroShards: this.heroShards,
      heroGachaPity: this.heroGachaPity,
      emeraldGachaPity: this.emeraldGachaPity,
      inventory: this.inventory,
      gachaPity: this.gachaPity,
      shopRotation: this.shopRotation,
      campaignProgress: this.campaignProgress,
      expansionProgress: this.expansionProgress,
      bestiaryProgress: this.bestiaryProgress,
      storyProgress: this.storyProgress,
      eliteProgress: this.eliteProgress,
    }));
  }

  /** @internal */ emitHud(force: boolean): void { if (!this.party?.updatingReserve) hudRt_emitHud(this, force); }
}
