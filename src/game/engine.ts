import { roninArcTime, roninMotion, roninStroke, type RoninEntry } from './rig/roninPoses';
import { MOUTTE, MoutteController } from './heroes/moutte';
import { COMBAT_RESOLVE, hasCombatResolve } from './features/combatResolve';
import { battleRandom } from './features/duelRandom';
import { defaultGameplayZoom, minimapEnemies, type MinimapSnapshot } from './features/minimap';
import { DENRAI_E, DENRAI_Q, DENRAI_REVOLVER, denraiHighNoonPath } from './heroes/denrai';
import { PVE_BALANCE, DUEL_BOT_BALANCE, isPveEnemy, resistSlow, safeEvadeDirection } from './features/pveBalance';
import { blockRevival, canRevive, reviveFighter, healLivingFighter } from './features/revivalRules';
import { NATURAL_HAZARDS, NATURAL_LABELS } from './features/naturalHazards';
import {
  MAP_PHYSICS_CONFIG,
  MapPhysicsController,
  resolveDominoCollisions,
  resolveWallBounce,
} from './features/mapPhysics';
import {
  ArenaEnvironmentController,
  DEFAULT_CLASSIC_WIDTH,
  getBattleWidthForMap,
} from './features/arenaEnvironment';
import {
  COOP_COMBAT_CONFIG,
  CoopCombatController,
  rollCoopEmeraldDrop,
  scaleCoopEnemyDamage,
  scaleCoopEnemyStats,
} from './features/coopCombatSync';
import type { CoopLanClient } from './features/coopLanClient';
import type {
  CoopCombatEndPacket,
  CoopEnemyNetState,
  CoopGuestStatePacket,
  CoopHostSnapshotPacket,
  CoopLaunchPayload,
} from './features/coopLanTypes';
import {
  StageEntryPortalController,
  computePortalEntrySpawn,
} from './features/stageEntryPortal';
import {
  SquadAiDirector,
  computeSquadTacticalDirective,
} from './features/squadAiDirector';
import {
  EXPEDITION_HAZARD_COMBOS,
  EXPEDITION_MUTATION_BY_ID,
  ExpeditionMutationDefinition,
  ExpeditionMutationId,
  computeMutationMods,
  rollMutationChoices,
} from './features/expeditionMutations';
import { VOID_TOWER_DAMAGE_MULTIPLIER } from './features/voidTowerHazard';
import { KENSEI_Q, kenseiQAction } from './heroes/kenseiQ';
import {
  CIRCUIT_NODE_BY_ID,
  CircuitNodeId,
  HeroCircuitState,
  STARTER_CIRCUIT_CORES,
  STARTER_CRIMSON_RUBIES,
  canUnlockCircuitNode,
  computeSpecializationMaterialDrop,
  getCircuitForgeCost,
  circuitLibraryFromSave,
  sanitizeHeroCircuitState,
  sanitizeHeroCircuitsMap,
} from './features/heroCircuitGrid';
import { Application, Assets, Container, Graphics, Sprite, Text } from 'pixi.js';
import { FrameClock, FrameMonitor, STEP_SECONDS } from './features/frameTiming';
import 'pixi.js/prepare';
import { ARENA_THEMES, ArenaScene, PIXELS_PER_METER } from './arena';
import { buildHeroRenderOptions, buildHeroSkeletonOptions } from './render/heroRenderOptions';
import {
  BALANCE_RULES,
  HARDCORE_RULES,
  createDefaultExpansionProgress,
  EXPANSION_MAP_BY_ID,
  getExpansionStageKey,
  isExpansionStageUnlocked,
} from '../config/balanceRules';
import type {
  DifficultyMode,
  ExpansionMapConfig,
  ExpansionMapId,
  ExpansionProgressState,
  ExpansionVictorySummary,
  HazardAlertHudState,
} from '../types/mapExpansion';
import {
  applyHardcoreMilestoneRewardToState,
  applyNormalRewardToState,
  isHardcoreMilestoneStage,
  rollHardcoreMilestoneReward,
  rollNormalExpansionClearReward,
} from './features/rewardSystem';
import { WideMapCameraController, clampWideMapEntityX } from './features/wideMapCamera';
import { TriggerZoneSpawner, killEntityTweens, type TriggerZoneDefinition } from './features/triggerZoneSpawner';
import { TacticalAiPacingManager } from './features/tacticalAiPacing';
import {
  HazardManager,
  buildActiveMapDebuffHudItems,
  type HazardTargetEntity,
} from './features/hazardManager';
import {
  EnemyTraitSystem,
  getDefaultTraitsForArchetype,
  type EnemyTraitEntity,
  type EnemyTraitUpdateContext,
} from './features/enemyTraits';
import { AttackSpec, ENEMY_ATTACKS, PLAYER_ATTACKS } from './attacks';
import { BgmScene, sound } from './audio';
import {
  CHARACTER_DEFINITIONS,
  CHARACTER_LIST,
} from './classes';
import {
  GEAR_BY_ID,
  RUNE_BY_ID,
  EMPTY_LOADOUT,
  STARTER_SOULS,
  cloneLoadout,
  createStarterInventory,
} from './features/gearCatalog';
import {
  ComputedPlayerStats,
  DEFAULT_GACHA_PITY,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  SHOP_REFRESH_COST,
  bulkSalvageExtraLowRarity,
  computeHeroStatsWithLoadout,
  computeOpponentGearBonus,
  generateBossLoadout,
  generateDuelAiLoadout,
  generateShopRotation,
  getEquippedCountsAcrossLoadouts,
  getInventoryForHero,
  getGearSalvageValue,
  getRuneSalvageValue,
  performGachaPulls,
  sanitizeLoadoutForInventory,
} from './features/gearEngine';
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
  EMERALD_GACHA_SINGLE_COST,
  EMERALD_GACHA_TEN_COST,
  EmeraldGachaPullResult,
  HERO_RECRUIT_SINGLE_COST,
  HERO_RECRUIT_TEN_COST,
  HeroRecruitPullResult,
  STARTER_EMERALDS,
  STARTER_HERO_ID,
  getHeroDirectBuyPrice,
  grantFullHeroCopy,
  isHeroOwned,
  rollEmeraldGachaBatch,
  rollHeroRecruitBatch,
} from './features/heroTierSystem';
import {
  MAX_HERO_LEVEL,
  SHARDS_PER_HERO,
  getHeroLevel,
  getHeroUpgradeCost,
} from './features/heroProgression';
import { FighterRenderer } from './fighterRenderer';
import { applyOrganicMotion, computeSkeleton, createNeutralPose, evaluateTargetPose, lerpPose, RIG_DIMS } from './rig';
import { applyAimIKToPose } from './rig/ikSolver';
import { destroyPixiAppSafely, initPixiAppWithFallback } from './render/pixiBootstrap';
import { CinematicMotionController } from './features/gsapMotion';
import { buildHeroStatusPills } from './features/heroStatusPills';
import { buildHeroSkillHint, HeroSkillHintSource } from './features/heroSkillHints';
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
  HudSnapshot,
  RelicDefinition,
  RelicId,
  TrainingDummyMode,
  TelegraphKind,
  Vec2,
} from './types';
import {
  ComputedRelicMods,
  clearSaveData,
  computeRelicModifiers,
  createDefaultSave,
  loadSaveData,
  type ProgressStorage,
  rollRelicChoices,
  saveProgress,
} from './features/relicsAndSave';
import { EnemyHazardsManager } from './features/enemiesAndBosses';
import {
  BERSERKER_ENEMY_PALETTE,
  BESTIARY_CATALOG,
  BestiaryProgressData,
  CHRONO_WARDEN_PALETTE,
  CRYOMANCER_ENEMY_PALETTE,
  NECRO_SUMMONER_PALETTE,
  isTrackableBestiaryArchetype,
} from './features/bestiaryCatalog';
import {
  hasEnemyAttackToken,
  selectEnemyMeleeAttack,
  tryRunEnemySpecialBehavior,
} from './features/enemyAiController';
import {
  isFlyingArchetype,
  renderFlyingEnemyTelegraphs,
  updateFlyingEnemyAI,
} from './features/flyingEnemyAi';
import {
  CombatFeelController,
  STAGGER_DAMAGE_MULT,
  STAGGER_DURATION_BOSS,
  STAGGER_DURATION_NORMAL,
  STAGGER_FINISHER_HP_RATIO,
  computePostureCrackDamage,
} from './features/combatFeel';
import { DuelAiController } from './features/duelAi';
import { LocalPvpSyncController } from './features/localPvpSync';
import { rollPvpWinReward, type PvpMatchReward } from './features/localPvpRewards';
import { LocalPvpDuel, type DuelControl, type DuelSide, type DuelWire, type OceanorCarry } from './features/localPvpDuel';
import { LocalPvpVfxRenderer } from './features/localPvpVfx';
import { PvpHeroBridge } from './features/pvpHeroBridge';
import { localPvpClient } from './features/localPvpClient';
import {
  PvpActionPacket,
  PvpHeroVisualMeta,
  PvpHitPacket,
  PvpLiveFxItem,
  PvpLoadout,
  PvpMatchStartPayload,
  PVP_SLOT_COLORS,
  PvpSlot,
  PvpVfxPacket,
} from './features/localPvpTypes';
import {
  preloadImpactFlare,
  RenderableBullet,
  RenderableChain,
  RenderableCoin,
  RenderableFireWave,
  RenderableLightningBeam,
  RenderableLockOn,
  RenderableMagicPouch,
  RenderableRadar,
  RenderableSakuraPetal,
  RenderableStormStrike,
  RenderableSword,
  RenderableThrownDagger,
  RenderableTriangleDagger,
  VfxManager,
} from './vfx';
import { KazetsuController, KAZETSU_Q_HIT_COOLDOWN, rotateKazetsuStormPose } from './heroes/kazetsu';
import { GNyxController } from './heroes/gnyx';
import { JuraenController, JURAEN_E_VISION_MULT } from './heroes/juraen';
import { PVP_TUNING, SHARED_SKILL_KITS, SkillEnv, castRoninSkillE } from './heroes/sharedSkills';
import {
  DRAWN_ULTIMATE_RANGE_MULT,
  MUJINKAFU_BASIC_MANA_COST,
  MUJINKAFU_DASH_MANA_COST,
  MUJINKAFU_Q_DRAW_DURATION,
  MujinkafuController,
  MujinkafuUpdateContext,
} from './heroes/mujinkafu';

import {
  ARENA_CENTER_X,
  BOSS_PALETTE,
  CHIND_E_RANGE_PX,
  DODGE_SPEED,
  DUMMY_PALETTE,
  Fighter,
  FireWave,
  FlyingSword,
  GRAVITY,
  JUMP_VELOCITY,
  LOBBY_CAM_X,
  LOBBY_DUMMY_X,
  LOBBY_PLAYER_X,
  MIN_AIR_Y,
  MagicPouch,
  RevolverBullet,
  SakuraPetal,
  StormStrike,
  ThrownDagger,
  TossedCoin,
  TriangleDagger,
} from './engineTypes';
import { spawnWaveEnemies } from './features/waveSpawner';
import { TakayoController, TAKAYO_ROBOT_BONUS_ARMOR, TAKAYO_ROBOT_BONUS_MAGIC_ARMOR, TAKAYO_ROBOT_E_CD, TAKAYO_ROCKET_PUNCH } from './heroes/takayo';
import { OceanorController, oceanorTridentTip } from './heroes/oceanor';
import { HUYIYANG_Q_VISION, HuyiyangController } from './heroes/huyiyang';
import {
  KENSEI_BASIC_COOLDOWN, KENSEI_BASIC_SPEED, KENSEI_DOMAIN_RUN_SPEED,
  KENSEI_DOMAIN_STUN_CHANCE, KENSEI_DOMAIN_STUN_SECONDS, KenseiController,
} from './heroes/kensei';
import { CHRONOS_TIME_STOP_SECONDS, ChronosController } from './heroes/chronos';
import { NagozaeController } from './heroes/nagozae';
import { ZhiMingController, ZHIMING_Q_DRAW_DURATION, ZHIMING_Q_VISION_MULT } from './heroes/zhiming';
import { TFuneonController } from './heroes/tfuneon';
import { VeldrisController, VeldrisUpdateContext } from './heroes/veldris';
import { KohanoController, KOHANO_CONFIG, type KohanoTargetView } from './heroes/kohano';
import { EnaderController, ENADER_CONFIG, drawEnaderCityHudOverlay } from './heroes/enader';
import {
  TakiiroController,
  TAKIIRO_CONFIG,
  drawTakiiroUltHudOverlay,
  type TakiiroTargetView,
} from './heroes/takiiro';
import { boxHitsHead, segmentDistance, segmentHitsHead } from './features/hurtboxes';
import { SonLamController, type SonLamContext, type SonLamHit, type SonLamShotPath } from './heroes/sonLam';
import {
  AODAWA_BASIC, AODAWA_E, AODAWA_Q, aodawaBlocksBlink, aodawaLeapPoint, aodawaRidgeSteps, aodawaStoneHeight, aodawaWallLimit,
  type AodawaRidge, type AodawaStoneStep,
} from './heroes/aodawa';
import { CENTONE_CONFIG, CentoneController, inResonance } from './heroes/centone';
import {
  BOESHOKO_CHARGE_SECONDS,
  BOESHOKO_SHOCK_BASIC_DPS,
  BOESHOKO_SHOCK_HEAVY_DPS,
  BOESHOKO_SHOCK_SECONDS,
  BOESHOKO_SHOCK_TICK,
  spendBoeshokoCharge,
} from './heroes/boeshoko';
import { isSonLam, isSonLamAction, sonLamAttack, type SonLamAction, type SonLamId } from './heroes/sonLamAttacks';
import { drawSonLamEffect } from './render/sonLamEffects';
import { ACHIKO_E, ACHIKO_Q } from './heroes/achiko';
import { ChinDMarksController } from './heroes/chindMarks';
import {
  ExplosiveProp,
  PillarEffectKind,
  StageTerrainCallbacks,
  StageTerrainManager,
} from './features/stageTerrain';
import { computeStageTerrainSeed } from './features/terrainGenerator';
import {
  VOID_MAX_LIVES,
  VOID_RESPAWN_HP_RATIO,
  VOID_RESPAWN_INVINCIBLE_SEC,
} from './features/voidFloatingRocks';
import {
  FinisherCandidate,
  StyleAndFinisherManager,
  compareStyleGrades,
} from './features/styleAndFinisher';
import {
  ARENA_MODIFIERS,
  ComputedCursedMods,
  ExpeditionRunManager,
  computeCursedBoonMods,
} from './features/expeditionMode';
import {
  buildCampaignStageSpawns,
  createDefaultCampaignProgress,
  getCampaignStageDefinition,
  isCampaignStageUnlocked,
  recordCampaignStageClear,
} from './features/campaignMode';
import {
  ECLIPSE_BOSS_PROFILE,
  BOSS_PROFILES,
  RANGER_ENEMY_PALETTE,
  SHIELD_ENEMY_PALETTE,
} from './features/enemiesAndBosses';
import {
  ENEMY_ASSASSIN_PALETTE,
  ENEMY_STRIKER_PALETTE,
} from './engineTypes';
import {
  ArenaModifierId,
  CampaignProgressData,
  CampaignVictorySummary,
  ExpeditionNodeView,
  StyleRankGrade,
} from './types';

export class StickmanGameEngine {
  private app: Application | null = null;
  private hostEl: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private world = new Container();
  private lobbyArt?: Sprite;
  private arena = new ArenaScene();
  private fighterLayer = new Container();
  private vfx = new VfxManager();
  private screenFlash = new Graphics();

  private player!: Fighter;
  private enemies: Fighter[] = [];
  private flyingSwords: FlyingSword[] = [];
  private thrownDaggers: ThrownDagger[] = [];
  private triangleDaggers: TriangleDagger[] = [];
  private bullets: RevolverBullet[] = [];
  private tossedCoins: TossedCoin[] = [];
  private sakuraPetals: SakuraPetal[] = [];
  private fireWaves: FireWave[] = [];
  private magicPouches: MagicPouch[] = [];
  private stormStrikes: StormStrike[] = [];
  private nextId = 1;

  private keys = new Set<string>();
  private phase: 'lobby' | 'playing' | 'gameover' = 'lobby';
  private paused = false;
  private mode: GameMode = 'survival';
  private trainingDummyMode: TrainingDummyMode = 'guard';

  // Character Kit & Gear/Rune Build Progression
  private characterId: CharacterId = STARTER_HERO_ID;
  private inventory: InventoryState = createStarterInventory();
  private heroLoadouts: Partial<Record<CharacterId, HeroLoadout>> = {};
  private circuitLibrary: CircuitNodeId[] = [];
  private tacticDodgeUsed = false;
  private heroCircuits: Partial<Record<CharacterId, HeroCircuitState>> = {};
  private heroLevels: Partial<Record<CharacterId, number>> = { [STARTER_HERO_ID]: 1 };
  private heroCopies: Partial<Record<CharacterId, number>> = {};
  private heroShards: Partial<Record<CharacterId, number>> = {};
  private heroGachaPity: HeroGachaPityState = { ...DEFAULT_HERO_GACHA_PITY };
  private emeraldGachaPity: EmeraldGachaPityState = { ...DEFAULT_EMERALD_GACHA_PITY };
  private gachaPity: GachaPityState = { ...DEFAULT_GACHA_PITY };
  private shopRotation: ShopRotationState = generateShopRotation(0);
  private opponentGear: OpponentGearSnapshot | null = null;
  private opponentGearDamageScale = 1.0;
  private stats: ComputedPlayerStats = computeHeroStatsWithLoadout(STARTER_HERO_ID, null, 1);
  private souls = STARTER_SOULS;
  private emeralds = STARTER_EMERALDS;
  private circuitCores = STARTER_CIRCUIT_CORES;
  private crimsonRubies = STARTER_CRIMSON_RUBIES;
  private circuitForges = 0;
  private playerShield = 0;
  private playerMaxShield = 0;

  // Combat resources & cooldowns
  private energy = 100;
  private readonly maxEnergy = 100;
  private attackCooldown = 0;
  private attackMaxCooldown = 0.55;
  private skillECooldown = 0;
  private readonly baseSkillECooldown = 4.5;
  private skillQCooldown = 0;
  private readonly baseSkillQCooldown = 8.0;
  private dodgeCooldown = 0;
  private readonly baseDodgeCooldown = 0.78;
  private readonly kazetsu = new KazetsuController();
  private readonly gnyx = new GNyxController();
  private readonly juraen = new JuraenController();
  private readonly mujinkafu = new MujinkafuController();
  private readonly takayo = new TakayoController();
  private readonly oceanor = new OceanorController();
  private oceanorCarry?: OceanorCarry;
  private readonly huyiyang = new HuyiyangController();
  private readonly cinematicMotion = new CinematicMotionController();
  private denraiAimAngle = 0;
  private denraiAimHoldTimer = 0;
  private huyiyangThrowAimAngle = -0.35;
  private readonly kensei = new KenseiController();
  private readonly chronos = new ChronosController();
  private readonly nagozae = new NagozaeController();
  private readonly zhiming = new ZhiMingController();
  private readonly tfuneon = new TFuneonController();
  private readonly veldris = new VeldrisController();
  private readonly kohano = new KohanoController();
  private readonly enader = new EnaderController();
  private readonly takiiro = new TakiiroController();
  private readonly centone = new CentoneController();
  private pendingCentoneDetonate: { x: number; y: number } | null = null;
  private enaderAimAngle = 0;
  private kohanoBleedTargets = new Map<number, { timer: number; tickAcc: number; dps: number }>();
  private readonly pvpDecoyLayer = new Container();
  private readonly pvpDecoyHpGfx = new Graphics();
  private readonly pvpEnaderNpcRenderers = new Map<number, FighterRenderer>();
  private readonly moutte = new MoutteController();
  private readonly duelMoutte = new MoutteController();
  private readonly sonLam = new SonLamController();
  private aodawaStoneSteps: AodawaStoneStep[] = [];
  private pvpAodawaImpact?: SonLamHit['aodawa'];
  private readonly pvpAodawaRidgeAges = new Map<AodawaRidge, number>();
  private readonly duelSonLam = new SonLamController();
  private readonly sonLamGraphics = new Graphics();
  private pvpShots: Array<{ path: SonLamShotPath; damage: number }> = [];
  private pvpAchikoBleed?: { seconds: number; dps: number };
  private lanTimeFrozen = false;
  private pvpMoutteLockedHit = false;
  private pvpAodawaTrueDamage = 0;
  private veldrisAimAngle = 0;
  private veldrisAimHoldTimer = 0;
  private readonly chindMarks = new ChinDMarksController();
  private readonly hazards = new EnemyHazardsManager();
  private readonly duelAi = new DuelAiController();
  private duelOpponentId: CharacterId = 'denrai';
  private readonly pvpSync = new LocalPvpSyncController();
  private duelSession?: LocalPvpDuel;
  private otherSide?: StickmanGameEngine;
  private duelPartner?: StickmanGameEngine;
  private duelAim?: Vec2;
  private sharedScreen?: { width: number; height: number };
  private readonly pvpVfx = new LocalPvpVfxRenderer();
  private pvpPlayerMarker?: Text;
  private readonly pvpBridge = new PvpHeroBridge();
  private prevZhiMingDragonActive = false;
  private prevMujinkafuDrawingQ = false;
  private pvpPingMs = 0;
  private pvpMatchPayload: PvpMatchStartPayload | null = null;
  private pvpMatchReward: PvpMatchReward | null = null;
  private prePvpSelection: { character: CharacterId; arena: ArenaThemeId } | null = null;
  private lastRemotePvpState: FighterState = 'idle';
  private lastRemotePvpStateTime = 0;
  // Programmatic controls also used by deterministic duel input replay.
  private virtualMoveX: -1 | 0 | 1 = 0;
  private virtualMoveY: -1 | 0 | 1 = 0;
  private virtualAimActive = false;
  private virtualAimWorld: Vec2 | null = null;

  // Roguelike Relics, Arena Theme & Persistent Save State
  private arenaTheme: ArenaThemeId = 'crimson_moon';
  private activeRelics: RelicId[] = [];
  private relicMods: ComputedRelicMods = computeRelicModifiers([]);
  private pendingRelicChoices: RelicDefinition[] | null = null;
  private pendingMutationChoices: ExpeditionMutationDefinition[] | null = null;
  private mutationMods = computeMutationMods([]);
  private mutationHitCount = 0;
  private relicStormConduitCd = 0;
  private bestWave = 1;
  private bestBossKills = 0;
  private bestExpeditionAct = 1;
  private bestExpeditionStage = 0;
  private highestStyleRank: StyleRankGrade = 'D';
  private bossRushKillsThisRun = 0;

  // Multi-Tier Interactive Arena, Style Rank D-SSS & Sakuga Finisher, and 3-Act Expedition
  private readonly terrain = new StageTerrainManager(560);
  private readonly styleFinisher = new StyleAndFinisherManager();
  private readonly expedition = new ExpeditionRunManager();
  private readonly finisherSigilGfx = new Graphics();
  private readonly flyingTelegraphGfx = new Graphics();
  private readonly showcaseSpotlightGfx = new Graphics();
  private activeModifier: ArenaModifierId | null = null;
  private cursedMods: ComputedCursedMods = computeCursedBoonMods([]);
  private playerDropThroughTimer = 0;
  private playerCoyoteTimer = 0;
  private playerJumpBufferTimer = 0;
  private voidLives = 0;
  private voidMaxLives = 0;
  private revivalMapTheme: ArenaThemeId | null = null;
  private static readonly COYOTE_TIME_SEC = 0.12;
  private static readonly JUMP_BUFFER_SEC = 0.13;

  // 5-Map x 15-Stage Campaign, Bestiary Discovery & Solo Hero Showcase
  private campaignProgress: CampaignProgressData = createDefaultCampaignProgress();
  private expansionProgress: ExpansionProgressState = createDefaultExpansionProgress();
  private activeExpansionMap: ExpansionMapConfig | null = null;
  private readonly wideMapCamera = new WideMapCameraController();
  private readonly triggerZones = new TriggerZoneSpawner();
  private readonly tacticalAi = new TacticalAiPacingManager();
  private readonly enemyTraits = new EnemyTraitSystem();
  private readonly hazardManager = new HazardManager();
  private readonly mapPhysics = new MapPhysicsController();
  private readonly arenaEnv = new ArenaEnvironmentController();
  private readonly coopCombat = new CoopCombatController();
  private coopAlly: Fighter | null = null;
  private coopClient: CoopLanClient | null = null;
  private coopKeyFDown = false;
  private coopBypassUnlock = false;
  private readonly entryPortal = new StageEntryPortalController();
  private readonly squadAi = new SquadAiDirector();
  private lastHazardAlert: HazardAlertHudState = { active: false, label: null, type: null, countdownSec: 0 };
  private lastToxicCloudPlayerFlag = false;
  private campaignMapId: ArenaThemeId = 'crimson_moon';
  private campaignStage = 1;
  private campaignCustomSeed: number | null = null;
  private campaignVictory: CampaignVictorySummary | null = null;
  private expansionVictory: ExpansionVictorySummary | null = null;
  private activeExpansionStage = 1;
  private activeExpansionMode: DifficultyMode = 'NORMAL';
  private runDifficulty: DifficultyMode = 'NORMAL';
  private bestiaryProgress: BestiaryProgressData = {};
  private showcaseMode = false;

  // Character-specific active buff states
  private roninConnected = false;
  private roninEntry: RoninEntry = 'ready';
  private roninDmgResistTimer = 0; // 3.0s 20% Damage Reduction after Q ground slam
  private roninSwordIntent = 0; // 0..5 stacks -> 5th triggers Twin Fire Wave + heal 12 HP + Speed!
  private roninAimingQTimer = 0; // 0..7.0s manual aerial aim window (cancel -> 90% Q CD refund!)
  private roninQSwordsFired = false;
  private roninQAimTarget: Vec2 | null = null;
  private roninQPostFireTimer = 0;
  private roninSpeedBoostTimer = 0; // 3.0s +15% Move Speed from Kiếm Ý!
  private alkoneBloodEdgeTimer = 0; // 4.0s +20% Phys DMG after 3-Dagger X-Cross!
  private denraiFocusTimer = 0; // 11.0s +30% Vision + Unblockable Basic Shots on step-back!
  private denraiRetreatAcc = 0;
  private alkoneBloodRageTimer = 0;
  private alkoneBloodRageElapsed = 0;
  private alkoneRageStacks = 0;
  private alkoneUltConnected = false;
  private alkoneDaggersCollected = 0;
  private alkonePrimedStabTimer = 0;
  private alkoneEyeFlashTimer = 0;
  private alkoneBasicStrikes = 0; // 0..5 -> every 5 basic attacks triggers 3.0s basic attack cooldown!
  private alkoneOverheatPending = false;
  private alkoneBlinkCooldown = 0; // [R] Blink directly to active dagger!

  // Denrai Cowboy Gunslinger states
  private denraiAmmo = 6;
  private readonly denraiMaxAmmo = 6;
  private denraiReloadTimer = 0;
  private denraiStealthTimer = 0;
  private denraiHatGlintTimer = 0;
  private highNoonSunsetAlpha = 0;
  private highNoonDiagonalSlash = 0;

  // ChinD Super-Assassin states
  private chindAimTimer = 0; // 3.0s real-time slow-mo radar aim!
  private chindRadarPhase = 0; // Continuous up/down oscillation (NO auto-aim!)
  private chindLockedAngle = 0;
  private chindFireChainTimer = 0;
  private chindFireEndX = 0;
  private chindFireEndY = 0;
  private chindSubstituteTimer = 0; // Up to 60s waiting for first incoming hit!
  private chindGrabCooldown = 0;
  private chindGrabbedEnemy: Fighter | null = null;
  private chindLobbyAutoFireE = false;
  private chindPetalSlashPendingRetreat = false;
  private chindPetalSlashHitAny = false;
  private chindBlossomDash: {
    startX: number;
    startY: number;
    destX: number;
    destY: number;
    timer: number;
    duration: number;
  } | null = null;
  private chindPetalRecallActive = false; // [F] Toggle: pull map petals into combat zone / cancel!

  // Aether Mage states (180° Sweeping Lightning Beam E + 7s Storm Shield Q!)
  private aetherBeamTimer = 0;
  private aetherBeamAngle = 0;
  private aetherBeamTickAcc = 0;
  private aetherBeamHitIds = new Set<number>();
  private aetherBeamBurstDone = false;
  private aetherStormTimer = 0; // 7.0s Impenetrable Protective Dome + Dark Storm Clouds + Wide Camera!
  private aetherStormStrikeAcc = 0;
  private aetherStormCloudAlpha = 0;
  private lobbyIdleTimer = 0;

  // Live mouse cursor tracking (for ChinD cursor-targeted air/ground Sakura Blink-Slash!)
  private mouseScreenX = 640;
  private mouseScreenY = 360;
  private hasMousePos = false;
  private leftMouseDown = false;

  private combo = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private wave = 1;
  private defeated = 0;
  private waveClearDelay = 0;

  // Juice, Game-Feel & Camera
  private readonly combatFeel = new CombatFeelController();
  private lastFeelOffsets = { shakeX: 0, shakeY: 0, punchX: 0, punchY: 0 };
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private shakeIntensity = 0;
  private camX = 640;
  private camY = 440;
  private camZoom = 1;
  private targetZoom = 1;
  private minimapVisible = true;
  private camTilt = 0;
  private targetCamTilt = 0;
  private screenFlashAlpha = 0;
  private screenFlashColor = 0xffffff;
  private ultimateDimAlpha = 0;

  private showRig = false;
  private clock = 0;
  private hudThrottle = 0;
  private readonly frameClock = new FrameClock();
  private readonly frameMonitor = new FrameMonitor();
  private eventSeq = 0;
  private lastEvent: HudSnapshot['lastEvent'] = null;

  private destroyed = false;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundResize: () => void;

  constructor(hostEl: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void,
    private readonly secondary = false, private readonly progressStorage?: ProgressStorage) {
    this.hostEl = hostEl;
    this.onHudUpdate = onHudUpdate;

    const saved = this.progressStorage?.load() ?? loadSaveData();
    this.souls = saved.souls;
    this.emeralds = saved.emeralds;
    this.circuitCores = saved.circuitCores ?? STARTER_CIRCUIT_CORES;
    this.crimsonRubies = saved.crimsonRubies ?? STARTER_CRIMSON_RUBIES;
    this.circuitForges = saved.circuitForges ?? 0;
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
    this.arenaTheme = saved.selectedArena;
    this.bestWave = saved.bestWave;
    this.bestBossKills = saved.bestBossKills;
    this.bestExpeditionAct = saved.bestExpeditionAct;
    this.bestExpeditionStage = saved.bestExpeditionStage;
    this.highestStyleRank = saved.highestStyleRank;
    this.campaignProgress = saved.campaignProgress;
    this.expansionProgress = saved.expansionProgress;
    this.bestiaryProgress = saved.bestiaryProgress ?? {};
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
    this.bindLocalPvpSyncCallbacks();
    this.vfx.onMirrorVfx = (evt) => {
      if (this.mode === 'pvp_local' && this.phase === 'playing') {
        this.pvpSync.sendVfx(evt);
      }
    };
  }

  private attachFighterLayers(): void {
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
          if (this.phase === 'playing' && !this.pvpSync.disconnected && !this.duelSession.advance(steps)) return;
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
      app.render();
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

  private hasTactic(id: CircuitNodeId): boolean {
    return this.mode !== 'pvp_local' && this.mode !== 'duel' &&
      !!this.heroCircuits?.[this.characterId]?.unlockedNodes.includes(id);
  }

  private saveCircuit(id: CharacterId, state: HeroCircuitState) {
    this.heroCircuits = { ...this.heroCircuits, [id]: sanitizeHeroCircuitState(state) };
    if (id === this.characterId) this.recomputePlayerStats(false);
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return { ok: true };
  }

  public unlockHeroCircuitNode(id: CharacterId, nodeId: CircuitNodeId): { ok: boolean; reason?: string } {
    if (this.phase === 'playing') return { ok: false, reason: 'Đã khóa chuyên môn trong trận.' };
    const cur = this.getHeroCircuit(id);
    const library = this.circuitLibrary ?? [];
    const check = canUnlockCircuitNode(cur, nodeId, this.circuitCores, this.crimsonRubies, this.souls, library);
    if (!check.allowed) return { ok: false, reason: check.reason };
    if (!library.includes(nodeId)) {
      const { cost } = CIRCUIT_NODE_BY_ID[nodeId];
      this.circuitCores -= cost.cores;
      this.crimsonRubies -= cost.rubies;
      this.souls -= cost.souls;
      this.circuitLibrary = [...library, nodeId];
    }
    return this.saveCircuit(id, { ...cur, unlockedNodes: [...cur.unlockedNodes, nodeId] });
  }

  public editCircuit(id: CharacterId, action: CircuitNodeId | number | 'clear'): { ok: boolean; reason?: string } {
    if (this.phase === 'playing') return { ok: false, reason: 'Đã khóa chuyên môn trong trận.' };
    const cur = this.getHeroCircuit(id);
    if (typeof action === 'number') {
      if (![0, 1, 2].includes(action)) return { ok: false };
      const presets = cur.presets ?? [cur.unlockedNodes, [], []];
      return this.saveCircuit(id, { ...cur, presets, slot: action, unlockedNodes: presets[action] });
    }
    if (action === 'clear') return this.saveCircuit(id, { ...cur, unlockedNodes: [] });
    if (!cur.unlockedNodes.includes(action)) return { ok: false };
    // Sanitizing the remainder removes descendants whose last prerequisite was detached.
    return this.saveCircuit(id, { ...cur, unlockedNodes: cur.unlockedNodes.filter(n => n !== action) });
  }

  public resetHeroCircuit(id: CharacterId) {
    return this.editCircuit(id, 'clear');
  }

  public forgeCircuitCore(): { ok: boolean; cost: number; reason?: string } {
    const cost = getCircuitForgeCost(this.circuitForges);
    if (this.souls < cost) {
      return {
        ok: false,
        cost,
        reason: `Thiếu Souls để tinh luyện Thạch Anh Hư Không (cần ${cost.toLocaleString('en-US')}).`,
      };
    }
    this.souls -= cost;
    this.circuitCores += 1;
    this.circuitForges += 1;
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return { ok: true, cost };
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

  public selectCharacter(id: CharacterId): void {
    const def = CHARACTER_DEFINITIONS[id];
    if (!def || !def.playable) return;
    if (!isHeroOwned(id, this.heroLevels, this.heroCopies, def.tier)) return;
    this.characterId = id;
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

  public startCampaignStage(mapId: ArenaThemeId, stage: number, customSeed?: number,
    difficulty = this.expansionProgress.selectedDifficultyMode): boolean {
    if (!this.coopBypassUnlock && !isCampaignStageUnlocked(this.campaignProgress, mapId, stage)) {
      return false;
    }
    this.showcaseMode = false;
    this.showcaseSpotlightGfx.clear();
    this.mode = 'campaign';
    this.expansionProgress = { ...this.expansionProgress, selectedDifficultyMode: difficulty };
    this.campaignMapId = mapId;
    this.campaignStage = stage;
    this.campaignCustomSeed =
      typeof customSeed === 'number' && Number.isFinite(customSeed) && customSeed > 0
        ? Math.floor(customSeed)
        : null;
    this.campaignVictory = null;
    this.arenaTheme = mapId;
    this.arena.setTheme(mapId);
    this.persistSave();
    this.startGame();
    return true;
  }

  public dismissCampaignVictory(): void {
    this.campaignVictory = null;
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
  private isClassicHardcoreActive(): boolean {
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
  public activateExpansionStage(mapId: ExpansionMapId, stage: number, mode?: DifficultyMode): void {
    if (!this.coopBypassUnlock && !isExpansionStageUnlocked(this.campaignProgress, this.expansionProgress, mapId, stage)) return;
    const config = EXPANSION_MAP_BY_ID[mapId];
    const effectiveMode = mode ?? this.expansionProgress.selectedDifficultyMode;
    this.paused = false;
    this.activeExpansionMap = config;
    this.activeExpansionStage = stage;
    this.activeExpansionMode = effectiveMode;
    this.expansionVictory = null;
    const viewportWidth = this.app?.screen.width ?? 1280;
    const startX = clampWideMapEntityX(240, config.worldWidth);
    if (this.player) {
      this.player.x = startX;
    }
    this.wideMapCamera.activate(config, startX, viewportWidth);
    this.terrain.clear();
    this.syncArenaFloorAndVoidState(true);
    this.triggerZones.setup(config, stage, effectiveMode);
    this.hazardManager.setup(config, this.arena.groundY);
    this.mapPhysics.setup(config.id, this.arena.groundY, 0, config.worldWidth, config.worldWidth * 0.5);
    this.configureBattleArenaGeometry(config.id, true);
    this.triggerPvEPortalEntry(config.id, true);
    this.lastHazardAlert = { active: false, label: null, type: null, countdownSec: 0 };
    this.lastToxicCloudPlayerFlag = false;
    if (config.aiPacing === 'TACTICAL_SLOW') {
      this.tacticalAi.activate(config.maxSimultaneousAttackers);
    } else {
      this.tacticalAi.dispose();
    }
  }

  public resolveExpansionStageVictory(
    mapId: ExpansionMapId,
    stage: number,
    mode: DifficultyMode
  ): ExpansionVictorySummary {
    const config = EXPANSION_MAP_BY_ID[mapId];
    const key = getExpansionStageKey(mapId, mode);
    const prevCleared = this.expansionProgress[key] ?? 0;
    const isFirstClear = stage > prevCleared;
    if (isFirstClear) {
      this.expansionProgress = {
        ...this.expansionProgress,
        [key]: stage,
      };
    }
    const unlockedNextStage = isExpansionStageUnlocked(this.campaignProgress, this.expansionProgress, mapId, stage + 1)
      ? stage + 1 : null;

    if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
      this.highestStyleRank = this.styleFinisher.peakGrade;
    }

    const rewardState = {
      souls: this.souls,
      emeralds: this.emeralds,
      heroLevels: this.heroLevels,
      heroCopies: this.heroCopies,
      heroShards: this.heroShards,
      inventory: this.inventory,
    };

    let summary: ExpansionVictorySummary;
    if (mode === 'HARDCORE' && isHardcoreMilestoneStage(stage)) {
      const milestone = rollHardcoreMilestoneReward(mapId, stage, {
        heroLevels: this.heroLevels,
        heroCopies: this.heroCopies,
      });
      applyHardcoreMilestoneRewardToState(rewardState, milestone);
      this.souls = rewardState.souls;
      this.emeralds = rewardState.emeralds;
      const coopExpBonusMult = this.coopCombat?.active ? COOP_COMBAT_CONFIG.soulsBonusMult : 1;
      const extraMilestoneSouls = Math.round(
        milestone.soulsEarned * (PVE_BALANCE.nonPvpSoulsMult * coopExpBonusMult - 1)
      );
      if (extraMilestoneSouls > 0) this.souls += extraMilestoneSouls;
      const totalMilestoneSouls = milestone.soulsEarned + extraMilestoneSouls;
      summary = {
        mapId,
        stage,
        mode,
        peakStyle: this.styleFinisher.peakGrade,
        isFirstClear,
        unlockedNextStage,
        soulsEarned: totalMilestoneSouls,
        emeraldsEarned: milestone.emeraldsEarned,
        gearDrop: null,
        milestoneReward: milestone,
        duplicateMessageVi: milestone.duplicateMessageVi ?? null,
      };
    } else {
      const normalReward = rollNormalExpansionClearReward(mapId, stage);
      applyNormalRewardToState(rewardState, normalReward);
      this.souls = rewardState.souls;
      this.emeralds = rewardState.emeralds;
      const extraCoopExpSouls = this.coopCombat?.active
        ? Math.round(normalReward.soulsEarned * (COOP_COMBAT_CONFIG.soulsBonusMult - 1))
        : 0;
      if (extraCoopExpSouls > 0) this.souls += extraCoopExpSouls;
      summary = {
        mapId,
        stage,
        mode,
        peakStyle: this.styleFinisher.peakGrade,
        isFirstClear,
        unlockedNextStage,
        soulsEarned: normalReward.soulsEarned + extraCoopExpSouls,
        emeraldsEarned: 0,
        gearDrop: normalReward.gearDrop,
        milestoneReward: null,
        duplicateMessageVi: null,
      };
    }

    this.expansionVictory = summary;
    const expDrop = computeSpecializationMaterialDrop({
      source: 'expansion',
      mapId,
      stage,
      isHardcore: mode === 'HARDCORE',
    });
    this.circuitCores += expDrop.cores;
    this.crimsonRubies += expDrop.rubies;
    this.paused = true;
    const expCoopEmeralds = this.tryAwardCoopEmeraldDrop(
      true,
      true,
      this.player?.x ?? ARENA_CENTER_X,
      this.player?.y ?? this.arena.groundY
    );
    this.emitCoopCombatEndIfHost(
      'victory',
      summary.soulsEarned,
      `Vượt ${config.name} Stage ${stage}`,
      expCoopEmeralds
    );
    sound.stopAllSkillAudio(0.1);
    this.persistSave();
    const expMatNote =
      expDrop.cores > 0 || expDrop.rubies > 0
        ? ` · +${expDrop.cores} Thạch Anh +${expDrop.rubies} Hồng Ngọc`
        : '';
    this.pushEvent(
      'wave',
      summary.duplicateMessageVi
        ? summary.duplicateMessageVi
        : `VƯỢT ${config.name} STAGE ${stage} (${mode === 'HARDCORE' ? 'HARDCORE' : 'THƯỜNG'})!${expMatNote}`
    );
    this.emitHud(true);
    return summary;
  }

  public dismissExpansionVictory(): void {
    this.expansionVictory = null;
    this.returnToLobby();
  }

  public disposeExpansionSystems(): void {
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
    this.activeExpansionMap = null;
    this.expansionVictory = null;
    this.lastHazardAlert = { active: false, label: null, type: null, countdownSec: 0 };
    this.lastToxicCloudPlayerFlag = false;
  }

  private buildEnemyTraitContext(): EnemyTraitUpdateContext {
    const minX = this.activeExpansionMap ? 40 : this.arena.arenaLeft + 40;
    const maxX = this.activeExpansionMap ? this.activeExpansionMap.worldWidth - 40 : this.arena.arenaRight - 40;
    return {
      player: this.player,
      enemies: this.enemies as unknown as EnemyTraitEntity[],
      groundY: this.arena.groundY,
      minX,
      maxX,
      difficultyMode: this.activeExpansionMap ? this.activeExpansionMode : this.runDifficulty,
      onDamagePlayer: (amount, knockbackX, label, sourceId) => {
        if (!this.player || this.player.state === 'death' || this.player.invincibleTimer > 0) return;
        if (this.tryChindSubstitute()) return;
        const dmg = this.absorbPlayerDamageWithShield(Math.max(1, Math.round(amount)));
        this.subtractFighterHp(this.player, dmg);
        this.player.flashTimer = 0.12;
        if (Math.abs(knockbackX) > 1 && !this.resistsHitReaction(this.player)) {
          this.player.vx = knockbackX;
        }
        this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, `${label} -${dmg}`, 0xf87171, 17);
        if (sourceId !== undefined && dmg > 0) {
          const src = this.enemies.find((e) => e.id === sourceId);
          if (src) {
            this.enemyTraits.onEnemyDealtDamageToPlayer(
              src as unknown as EnemyTraitEntity,
              dmg,
              false,
              this.activeExpansionMap ? this.activeExpansionMode : this.runDifficulty,
              (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
              () => this.emitHud(true)
            );
          }
        }
      },
      onDamageEnemy: (target, amount, sourceX, label) => {
        const enemy = this.enemies.find((e) => e.id === target.id);
        if (!enemy || enemy.killed || enemy.state === 'death') return;
        const dmg = this.enemyTraits.modifyIncomingEnemyDamage(enemy.id, Math.max(1, Math.round(amount)));
        this.subtractFighterHp(enemy, dmg);
        enemy.flashTimer = 0.1;
        this.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `${label} -${dmg}`, 0xfb923c, 16);
        if (enemy.hp <= 0 && !enemy.isDummy) {
          this.handleEnemyKilled(this.player, enemy, enemy.x >= sourceX ? 1 : -1);
        }
      },
      onSpawnMinion: (summoner, spawnX, countIndex) => {
        const prevCount = this.enemies.length;
        const minionHp = Math.max(70, Math.round(summoner.maxHp * 0.28));
        this.spawnEnemy(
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
        const spawned = this.enemies[prevCount];
        return spawned ? (spawned as unknown as EnemyTraitEntity) : null;
      },
      onRemoveEnemyImmediate: (enemyId) => {
        const idx = this.enemies.findIndex((e) => e.id === enemyId);
        if (idx === -1) return;
        const minion = this.enemies[idx];
        minion.killed = true;
        minion.hp = 0;
        killEntityTweens(minion as unknown as { view?: unknown });
        killEntityTweens({ view: minion.renderer.container });
        this.fighterLayer.removeChild(minion.renderer.container);
        this.enemies.splice(idx, 1);
      },
      onDestroyHazardsInRadius: (x, y, radius) => {
        if (this.hazardManager.isActive()) {
          this.hazardManager.damageHazardsInRadius(
            x,
            y,
            radius,
            95,
            (tx, ty, text, color, size) => this.vfx.spawnFloatingText(tx, ty, text, color, size)
          );
        }
      },
      onFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
      onSkillLockChange: () => this.emitHud(true),
    };
  }

  private spawnExpansionTriggerZone(zone: TriggerZoneDefinition): void {
    for (const spec of zone.enemies) {
      const clampedX = clampWideMapEntityX(spec.spawnX, this.activeExpansionMap?.worldWidth ?? this.arena.arenaRight);
      const lateEnemy = spec.archetype === 'slag_guard' || spec.archetype === 'void_archer'
        ? BESTIARY_CATALOG[spec.archetype] : undefined;
      const baseHp = lateEnemy?.baseStats.hp ?? (spec.isBoss ? 720 : 210);
      const baseArmor = lateEnemy?.baseStats.armor ?? (spec.isBoss ? 48 : 22);
      const baseMagicArmor = lateEnemy?.baseStats.magicArmor ?? (spec.isBoss ? 44 : 20);
      const palette = lateEnemy?.palette ?? (spec.isBoss ? BOSS_PALETTE : ENEMY_STRIKER_PALETTE);
      const prevCount = this.enemies.length;
      this.spawnEnemy(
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
      const spawned = this.enemies[prevCount];
      if (spawned) {
        this.triggerZones.registerEntity(spawned as unknown as { view?: unknown });
        this.enemyTraits.attachTraits(
          spawned as unknown as EnemyTraitEntity,
          getDefaultTraitsForArchetype(spec.archetype, spec.isBoss, this.activeExpansionMap ? this.activeExpansionMode : this.runDifficulty)
        );
      }
    }
    this.pushEvent('wave', zone.label);
  }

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
        healLivingFighter(this.player, 35);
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
    this.bestiaryProgress = fresh.bestiaryProgress ?? {};
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    if (this.phase === 'lobby') this.setupLobbyStage();
    if (!this.secondary) this.progressStorage?.save(fresh);
    this.emitHud(true);
  }

  private persistSave(): void {
    if (this.secondary) return;
    const save = this.progressStorage?.save ?? saveProgress;
    save({
      version: 2,
      souls: this.souls,
      emeralds: this.emeralds,
      circuitCores: this.circuitCores,
      crimsonRubies: this.crimsonRubies,
      circuitForges: this.circuitForges,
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
      selectedCharacter: this.prePvpSelection?.character ?? this.characterId,
      selectedArena: this.prePvpSelection?.arena ?? this.arenaTheme,
      bestWave: this.bestWave,
      bestBossKills: this.bestBossKills,
      bestExpeditionAct: this.bestExpeditionAct,
      bestExpeditionStage: this.bestExpeditionStage,
      highestStyleRank: this.highestStyleRank,
      campaignProgress: this.campaignProgress,
      expansionProgress: this.expansionProgress,
      bestiaryProgress: this.bestiaryProgress,
    });
  }

  private recordBestiaryEncounter(archetype: EnemyArchetype): void {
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
    this.persistSave();
    if (isNew) {
      const entry = BESTIARY_CATALOG[archetype];
      this.pushEvent('bestiary', `MỞ KHÓA SỔ TAY: ${entry.titleVi.toUpperCase()}!`);
    }
  }

  private recordBestiaryKill(archetype: EnemyArchetype): void {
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

  public chooseExpeditionEvent(optionId: string): void {
    if (this.mode !== 'expedition' || !this.expedition.active) return;
    const outcome = this.expedition.resolveEventChoice(optionId);
    sound.playUiClick();
    if (outcome.healPct && this.player) {
      const heal = Math.round(this.player.maxHp * outcome.healPct * this.cursedMods.healMult);
      healLivingFighter(this.player, heal);
    }
    if (outcome.damagePct && this.player) {
      const lost = Math.round(this.player.hp * outcome.damagePct);
      this.player.hp = Math.max(12, this.player.hp - lost);
    }
    if (outcome.soulsDelta) {
      this.souls += outcome.soulsDelta;
    }
    if (outcome.grantCursedBoon) {
      this.cursedMods = computeCursedBoonMods(this.expedition.cursedBoons);
      if (this.player) {
        const nextMax = Math.max(80, Math.round((this.stats.maxHp + this.relicMods.bonusMaxHp) * this.cursedMods.maxHpMult));
        this.player.maxHp = nextMax;
        this.player.hp = Math.min(nextMax, this.player.hp);
      }
    }
    if (outcome.grantRelicDraft) {
      const choices = rollRelicChoices(this.activeRelics, 3);
      if (choices.length > 0) {
        this.pendingRelicChoices = choices;
      }
    }
    this.updateExpeditionRecord();
    this.persistSave();
    this.pushEvent('expedition', outcome.toastLabel);

    const curNode = this.expedition.getCurrentNode();
    if (outcome.enterCombatAfterEvent && curNode) {
      this.enterExpeditionCombatNode(curNode);
      if (this.pendingRelicChoices && this.pendingRelicChoices.length > 0) {
        this.paused = true;
      }
      this.emitHud(true);
      return;
    }

    this.emitHud(true);
  }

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

  private findFinisherCandidate() {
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

  private isTerrainEnabled(): boolean {
    return (
      this.phase === 'playing' &&
      (this.mode === 'expedition' ||
        this.mode === 'campaign' ||
        this.mode === 'survival' ||
        this.mode === 'boss_rush' ||
        this.mode === 'training')
    );
  }

  private updateExpeditionRecord(): void {
    if (
      this.expedition.act > this.bestExpeditionAct ||
      (this.expedition.act === this.bestExpeditionAct && this.expedition.stage > this.bestExpeditionStage)
    ) {
      this.bestExpeditionAct = this.expedition.act;
      this.bestExpeditionStage = this.expedition.stage;
    }
  }

  private enterExpeditionCombatNode(node: ExpeditionNodeView): void {
    this.clearProjectiles();
    this.vfx.clear();
    this.hazards.clear();
    for (const e of this.enemies) {
      this.fighterLayer.removeChild(e.renderer.container);
    }
    this.enemies = [];

    this.arenaTheme = node.arenaTheme;
    this.arena.setTheme(node.arenaTheme);
    this.activeModifier = node.modifierId;
    this.cursedMods = computeCursedBoonMods(this.expedition.cursedBoons);
    const expSeed = computeStageTerrainSeed(
      node.arenaTheme,
      this.expedition.act * 10 + Math.max(1, this.expedition.stage)
    );
    this.terrain.setupForTheme(node.arenaTheme, this.activeModifier, true, ARENA_CENTER_X, expSeed);
    this.syncArenaFloorAndVoidState(true);
    const hazardCombo = node.hazardComboId ? EXPEDITION_HAZARD_COMBOS[node.hazardComboId] : null;
    if (hazardCombo) {
      this.mapPhysics.setupDual(
        hazardCombo.primary,
        hazardCombo.secondary,
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        ARENA_CENTER_X
      );
      this.pushEvent('expedition', `ĐA HIỆU ỨNG: ${hazardCombo.name.toUpperCase()} (${hazardCombo.desc})`);
    } else {
      this.mapPhysics.setup(
        node.arenaTheme,
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        ARENA_CENTER_X
      );
    }

    const startStyle = this.expedition.nextRoomStartStyle;
    this.expedition.nextRoomStartStyle = 'D';
    this.styleFinisher.reset(startStyle);

    if (this.player) {
      const rockSpawn = this.terrain.isVoidFloatingMode()
        ? this.terrain.voidRocks.getSpawnSurfaceNear(ARENA_CENTER_X - 180)
        : null;
      this.player.x = rockSpawn ? rockSpawn.x : ARENA_CENTER_X - 180;
      this.player.y = rockSpawn ? rockSpawn.y : this.arena.groundY;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.facing = 1;
      this.player.state = 'idle';
      this.player.currentAttack = null;
      this.player.invincibleTimer = 0.6;
    }

    this.refreshOpeningShield();
    if (this.expedition.nextRoomBonusShield > 0) {
      this.playerShield += this.expedition.nextRoomBonusShield;
      this.playerMaxShield = Math.max(this.playerMaxShield, this.playerShield);
      this.expedition.nextRoomBonusShield = 0;
    }
    if (this.cursedMods.startFullEnergyShield) {
      this.energy = this.maxEnergy;
      this.playerShield += 65;
      this.playerMaxShield = Math.max(this.playerMaxShield, this.playerShield);
    }
    if (this.expedition.nextRoomFullEnergy) {
      this.energy = this.maxEnergy;
      this.expedition.nextRoomFullEnergy = false;
    }

    const act = this.expedition.act;
    const stg = node.stage;
    const hpScale = (1 + (act - 1) * 0.42 + stg * 0.08) * this.cursedMods.enemyHpMult;
    const px = this.player?.x ?? ARENA_CENTER_X - 180;

    if (node.type === 'boss') {
      const profile =
        act === 3
          ? ECLIPSE_BOSS_PROFILE
          : act === 2
          ? BOSS_PROFILES[3] // IGNIS TITAN / RAIDEN-X escalated in Act 2
          : BOSS_PROFILES[0];
      const bossHp = Math.round((460 + act * 185) * profile.hpMult * this.cursedMods.enemyHpMult);
      this.spawnEnemy(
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
        this.spawnEnemy(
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
      this.opponentGear = generateBossLoadout(profile.archetype, profile.name, act * 3);
      this.pushEvent('expedition', `${node.title}!`);
    } else if (node.type === 'elite') {
      const frontArch: EnemyArchetype = act >= 2 ? 'berserker' : 'shield';
      const frontPal = act >= 2 ? BERSERKER_ENEMY_PALETTE : SHIELD_ENEMY_PALETTE;
      const midArch: EnemyArchetype = act >= 2 ? 'chrono_warden' : 'assassin';
      const midPal = act >= 2 ? CHRONO_WARDEN_PALETTE : ENEMY_ASSASSIN_PALETTE;
      const backArch: EnemyArchetype = act === 3 ? 'necro_summoner' : act === 2 ? 'cryomancer' : 'ranger';
      const backPal =
        act === 3 ? NECRO_SUMMONER_PALETTE : act === 2 ? CRYOMANCER_ENEMY_PALETTE : RANGER_ENEMY_PALETTE;
      this.spawnEnemy(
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
      this.spawnEnemy(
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
      this.spawnEnemy(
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
      this.opponentGear = null;
      this.pushEvent(
        'expedition',
        `TINH ANH · ${node.modifierId ? ARENA_MODIFIERS[node.modifierId].name.toUpperCase() : 'TẦNG ' + stg}`
      );
    } else if (node.type === 'cursed') {
      const c1Arch: EnemyArchetype = act >= 2 ? 'chrono_warden' : 'shield';
      const c1Pal = act >= 2 ? CHRONO_WARDEN_PALETTE : SHIELD_ENEMY_PALETTE;
      const c3Arch: EnemyArchetype = act >= 2 ? 'necro_summoner' : 'cryomancer';
      const c3Pal = act >= 2 ? NECRO_SUMMONER_PALETTE : CRYOMANCER_ENEMY_PALETTE;
      this.spawnEnemy(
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
      this.spawnEnemy(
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
      this.spawnEnemy(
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
      this.opponentGear = null;
      this.pushEvent('expedition', `VỆ BINH KHO BÁU NGUYỀN RỦA · TẦNG ${stg}`);
    } else if (node.type === 'anomaly') {
      const a1Arch: EnemyArchetype = act >= 2 ? 'berserker' : 'assassin';
      const a1Pal = act >= 2 ? BERSERKER_ENEMY_PALETTE : ENEMY_ASSASSIN_PALETTE;
      const a3Arch: EnemyArchetype = act >= 2 ? 'cryomancer' : 'ranger';
      const a3Pal = act >= 2 ? CRYOMANCER_ENEMY_PALETTE : RANGER_ENEMY_PALETTE;
      this.spawnEnemy(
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
      this.spawnEnemy(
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
      this.spawnEnemy(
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
      this.opponentGear = null;
      this.pushEvent('expedition', `PHỤC KÍCH BIẾN CỐ · TẦNG ${stg}`);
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
          this.spawnEnemy('CRIMSON BERSERKER', px + offset, BERSERKER_ENEMY_PALETTE, Math.round(175 * hpScale), 1.12, false, 0.1, 0.22, 115, false, 'berserker', 16, 8);
        } else if (arch === 'cryomancer') {
          this.spawnEnemy('FROST CRYOMANCER', px + offset, CRYOMANCER_ENEMY_PALETTE, Math.round(138 * hpScale), 1.02, false, 0.26, 0.2, 85, false, 'cryomancer', 10, 26);
        } else if (arch === 'chrono_warden') {
          this.spawnEnemy('GRAVITY WARDEN', px + offset, CHRONO_WARDEN_PALETTE, Math.round(162 * hpScale), 1.08, false, 0.3, 0.38, 120, false, 'chrono_warden', 18, 24);
        } else if (arch === 'necro_summoner') {
          this.spawnEnemy('SOUL NECROMANCER', px + offset, NECRO_SUMMONER_PALETTE, Math.round(145 * hpScale), 1.02, false, 0.24, 0.16, 80, false, 'necro_summoner', 10, 28);
        } else if (arch === 'assassin') {
          this.spawnEnemy('ABYSS ASSASSIN', px + offset, ENEMY_ASSASSIN_PALETTE, Math.round(125 * hpScale), 1.0, false, 0.42, 0.2, 72, false, 'assassin');
        } else if (arch === 'shield') {
          this.spawnEnemy('IRON SHIELDBEARER', px + offset, SHIELD_ENEMY_PALETTE, Math.round(160 * hpScale), 1.1, false, 0.1, 0.65, 140, false, 'shield');
        } else if (arch === 'ranger') {
          this.spawnEnemy('ARCANE RANGER', px + offset, RANGER_ENEMY_PALETTE, Math.round(115 * hpScale), 0.98, false, 0.3, 0.16, 65, false, 'ranger');
        } else {
          this.spawnEnemy('SHADOW STRIKER', px + offset, ENEMY_STRIKER_PALETTE, Math.round(135 * hpScale), 1.06, false, 0.22, 0.42, 95, false, 'striker');
        }
      }
      this.opponentGear = null;
      this.pushEvent('expedition', `CHƯƠNG ${act} · TẦNG ${stg} — ${node.title.toUpperCase()}`);
    }

    this.wave = (act - 1) * 5 + stg;
    this.waveClearDelay = 0;
    this.paused = false;
    this.squadAi?.clear();
    this.squadAi?.assignEliteToSquad(this.enemies, 'expedition', stg, this.runDifficulty === 'HARDCORE');
    this.triggerPvEPortalEntry(node.arenaTheme, false);
    this.syncBgmScene();
    this.emitHud(true);
  }

  private buildTerrainCallbacks(): StageTerrainCallbacks {
    return {
      onWallCrash: (targetId, pillarX, pillarY, bounceVx, bonusDamage, _effectKind, shattered) => {
        const target = this.enemies.find((e) => String(e.id) === targetId && e.state !== 'death');
        if (!target || !this.player) return;
        const scaledDmg = Math.round(bonusDamage * this.getEffectiveDamageMult());
        target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - scaledDmg);
        target.flashTimer = 0.16;
        target.guardHp = Math.max(0, target.guardHp - 75);
        target.vx = bounceVx;
        target.vy = -210;
        if (target.isBoss) {
          // Boss immune to hard stun/pull per project rules — apply slow + guard break instead
          target.slowTimer = Math.max(target.slowTimer, 2.2);
        } else {
          target.state = 'stunned';
          target.stunTimer = Math.max(target.stunTimer, shattered ? 1.25 : 0.78);
        }
        sound.playWallCrash(shattered);
        this.shakeIntensity = Math.max(this.shakeIntensity, shattered ? 20 : 13);
        this.hitstopTimer = Math.max(this.hitstopTimer, shattered ? 0.085 : 0.05);
        this.vfx.spawnAuraRing(pillarX, pillarY - 56, shattered ? 0xf97316 : 0xfacc15, shattered ? 155 : 105);
        this.vfx.spawnFloatingText(
          target.x,
          target.y - 122,
          shattered ? `VỠ TRỤ! +${scaledDmg}` : `WALL CRASH! +${scaledDmg}`,
          shattered ? 0xf97316 : 0xfef08a,
          shattered ? 22 : 19
        );
        this.styleFinisher.wallCrashes += 1;
        const styleRes = this.styleFinisher.registerMove(
          shattered ? 'pillar_shatter' : 'wall_crash',
          shattered ? 135 : 95,
          shattered ? 'PHÁ VỠ ĐỊA HÌNH!' : 'WALL CRASH!',
          true
        );
        if (styleRes.promoted) {
          sound.playStyleUp(this.styleFinisher.getGradeIndex());
        }
        this.styleFinisher.triggerImpactFrame(
          shattered ? 0.095 : 0.065,
          shattered,
          bounceVx > 0 ? 0.28 : -0.28,
          shattered ? 0xf97316 : 0xfacc15
        );
        this.pushEvent('wallCrash', shattered ? 'PHÁ VỠ TRỤ ĐẤU TRƯỜNG!' : 'WALL CRASH!');
        if (target.hp <= 0 && !target.isDummy) {
          this.handleEnemyKilled(this.player, target, bounceVx >= 0 ? 1 : -1);
        }
      },
      onPillarShatterEffect: (x, y, effectKind: PillarEffectKind) => {
        if (!this.player) return;
        const dmgMult = this.getEffectiveDamageMult();
        if (effectKind === 'ember_blast') {
          this.vfx.spawnAuraRing(x, y - 48, 0xf43f5e, 195);
          for (const en of this.enemies) {
            if (en.state === 'death') continue;
            if (Math.abs(en.x - x) <= 215) {
              const burnDmg = Math.round(42 * dmgMult);
              en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - burnDmg);
              en.burnTimer = Math.max(en.burnTimer, 3.2);
              en.burnDps = Math.max(en.burnDps, 14);
              en.flashTimer = 0.12;
              this.vfx.spawnFloatingText(en.x, en.y - 96, `BÙNG CHÁY ${burnDmg}`, 0xfb7185, 16);
              if (en.hp <= 0 && !en.isDummy) this.handleEnemyKilled(this.player, en, en.x >= x ? 1 : -1);
            }
          }
        } else if (effectKind === 'sakura_updraft') {
          this.vfx.spawnAuraRing(x, y - 40, 0xf472b6, 170);
          for (const en of this.enemies) {
            if (en.state === 'death' || en.isBoss) continue;
            if (Math.abs(en.x - x) <= 185) {
              en.vy = -540;
              en.flashTimer = 0.1;
            }
          }
          if (Math.abs(this.player.x - x) <= 185) {
            this.player.vy = Math.min(this.player.vy, -560);
            this.vfx.spawnFloatingText(this.player.x, this.player.y - 115, 'LUỒNG GIÓ ANH ĐÀO!', 0xf9a8d4, 17);
          }
        } else if (effectKind === 'thunder_chain') {
          const targets = this.enemies
            .filter((e) => e.state !== 'death' && Math.abs(e.x - x) <= 340)
            .slice(0, 3);
          let prevX = x;
          let prevY = y - 56;
          for (const en of targets) {
            const arcDmg = Math.round(48 * dmgMult);
            en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - arcDmg);
            en.flashTimer = 0.14;
            en.slowTimer = Math.max(en.slowTimer, 1.8);
            this.vfx.spawnBlinkBeam(prevX, prevY, en.x, en.y - 48, 0x38bdf8, 0xe0f2fe);
            this.vfx.spawnFloatingText(en.x, en.y - 98, `LÔI XÍCH ${arcDmg}`, 0x7dd3fc, 17);
            prevX = en.x;
            prevY = en.y - 48;
            if (en.hp <= 0 && !en.isDummy) this.handleEnemyKilled(this.player, en, en.x >= x ? 1 : -1);
          }
        } else if (effectKind === 'molten_pool') {
          this.vfx.spawnAuraRing(x, y - 24, 0xf97316, 185);
          for (const en of this.enemies) {
            if (en.state === 'death') continue;
            if (Math.abs(en.x - x) <= 175) {
              en.burnTimer = Math.max(en.burnTimer, 4.0);
              en.burnDps = Math.max(en.burnDps, 18);
              en.slowTimer = Math.max(en.slowTimer, 1.6);
            }
          }
        } else if (effectKind === 'void_vortex') {
          this.vfx.spawnAuraRing(x, y - 56, 0xa855f7, 210);
          for (const en of this.enemies) {
            if (en.state === 'death') continue;
            const dx = x - en.x;
            if (Math.abs(dx) <= 290) {
              if (!en.isBoss) {
                en.x += Math.sign(dx) * Math.min(Math.abs(dx) * 0.62, 135);
                en.vy = -240;
              } else {
                en.slowTimer = Math.max(en.slowTimer, 2.0);
              }
              const voidDmg = Math.round(36 * dmgMult);
              en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - voidDmg);
              en.flashTimer = 0.12;
              this.vfx.spawnFloatingText(en.x, en.y - 96, `HƯ KHÔNG ${voidDmg}`, 0xd8b4fe, 16);
              if (en.hp <= 0 && !en.isDummy) this.handleEnemyKilled(this.player, en, en.x >= x ? 1 : -1);
            }
          }
        }
      },
      onHazardStrike: (kind, x, width, damage, hitsPlayerToo) => {
        const half = width * 0.5;
        const color = kind === 'lightning' ? 0x38bdf8 : 0xf97316;
        this.vfx.spawnAuraRing(x, this.arena.groundY - 40, color, Math.max(90, half * 1.15));
        this.shakeIntensity = Math.max(this.shakeIntensity, kind === 'molten_pool' ? 4 : 11);
        for (const en of this.enemies) {
          if (en.state === 'death') continue;
          if (Math.abs(en.x - x) <= half + 24 && Math.abs(en.y - this.arena.groundY) <= (kind === 'molten_pool' ? 28 : 190)) {
            const eDmg = Math.round(damage * 1.15);
            en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - eDmg);
            en.flashTimer = 0.1;
            if (kind === 'geyser' && !en.isBoss) en.vy = -420;
            this.vfx.spawnFloatingText(en.x, en.y - 90, `${eDmg}`, color, 15);
            if (en.hp <= 0 && !en.isDummy && this.player) {
              this.handleEnemyKilled(this.player, en, 1);
            }
          }
        }
        if (
          hitsPlayerToo &&
          this.player &&
          !(kind === 'molten_pool' && this.isTakayoRobot(this.player)) &&
          !this.isDenraiStealthed(this.player) &&
          this.player.hp > 0 &&
          this.player.invincibleTimer <= 0 &&
          Math.abs(this.player.x - x) <= half &&
          Math.abs(this.player.y - this.arena.groundY) <= (kind === 'molten_pool' ? 24 : 155)
        ) {
          const finalDmg = this.absorbPlayerDamageWithShield(damage);
          this.player.hp = Math.max(0, this.player.hp - finalDmg);
          this.player.flashTimer = 0.12;
          this.spawnDamageNumber(this.player.x, this.player.y - 96, damage, { kind: 'playerHit' });
          if (finalDmg > 0) {
            this.styleFinisher.onPlayerHit();
          }
          if (this.player.hp <= 0) {
            this.phase = 'gameover';
            this.slowMoTimer = 0.45;
            sound.stopAllSkillAudio(0.12);
            this.syncBgmScene();
            this.emitHud(true);
          }
        }
      },
      onUpdraftLaunch: (targetId, boostVy) => {
        if (this.player && String(this.player.id) === targetId) {
          if (this.player.vy > boostVy * 0.5) {
            this.player.vy = boostVy;
          }
        }
      },
      onJumpPadLaunch: (targetId, padX, padY, boostVy, color) => {
        const fighter =
          this.player && String(this.player.id) === targetId
            ? this.player
            : this.enemies.find((e) => String(e.id) === targetId && e.state !== 'death');
        if (!fighter) return;
        fighter.vy = boostVy;
        fighter.y = Math.min(fighter.y, padY - 6);
        fighter.airComboUsed = false;
        fighter.airSkillUsed = false;
        if (!fighter.currentAttack && fighter.state !== 'stunned' && fighter.state !== 'knockback') {
          fighter.state = 'jump';
          fighter.stateTime = 0;
        }
        sound.playJump();
        sound.playDash(true);
        this.vfx.spawnAuraRing(padX, padY - 8, color, 92);
        this.vfx.spawnDust(padX, padY, 0, 9);
        if (fighter.isPlayer) {
          this.vfx.spawnFloatingText(padX, padY - 68, 'BẬT NHẢY!', color, 16);
        }
      },
      onExplosiveDetonate: (prop: ExplosiveProp, triggeredByKnockback: boolean) => {
        if (!this.player) return;
        const dmgMult = this.getEffectiveDamageMult();
        const blastRadius = 225;
        const baseBlastDmg = Math.round((triggeredByKnockback ? 74 : 58) * dmgMult);

        sound.playUltimateBlast();
        this.shakeIntensity = Math.max(this.shakeIntensity, 21);
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.065);
        this.vfx.spawnAuraRing(prop.x, prop.y - 26, prop.primaryColor, blastRadius);
        this.vfx.spawnGroundExplosion(prop.x, prop.y, 1, this.player.palette, true, 1.05);
        this.vfx.spawnFloatingText(prop.x, prop.y - 108, `${prop.name.toUpperCase()} NỔ!`, prop.glowColor, 21);

        const stRes = this.styleFinisher.registerMove(
          `explosive_${prop.kind}`,
          triggeredByKnockback ? 125 : 95,
          'KÍCH NỔ ĐỊA HÌNH!',
          true
        );
        if (stRes.promoted) {
          sound.playStyleUp(this.styleFinisher.getGradeIndex());
        }
        this.styleFinisher.triggerImpactFrame(0.075, false, 0.24, prop.primaryColor);
        this.pushEvent('wallCrash', `${prop.name} PHÁT NỔ!`);

        if (prop.kind === 'void_orb') {
          this.energy = Math.min(this.maxEnergy, this.energy + 22);
          this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, '+22 NĂNG LƯỢNG Q!', 0xd8b4fe, 18);
        }

        for (const en of this.enemies) {
          if (en.state === 'death' || en.killed) continue;
          const dist = Math.hypot(en.x - prop.x, en.y - 40 - (prop.y - 26));
          if (dist > blastRadius) continue;

          en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - baseBlastDmg);
          en.flashTimer = 0.16;
          en.guardHp = Math.max(0, en.guardHp - 65);
          const dir: 1 | -1 = en.x >= prop.x ? 1 : -1;

          if (prop.kind === 'fire_keg' || prop.kind === 'magma_core') {
            en.burnTimer = Math.max(en.burnTimer, 3.6);
            en.burnDps = Math.max(en.burnDps, 16);
            if (!en.isBoss) {
              en.vx = dir * 320;
              en.vy = -260;
            }
          } else if (prop.kind === 'sakura_lantern') {
            if (!en.isBoss) {
              en.vy = -560;
              en.vx = dir * 160;
            } else {
              en.slowTimer = Math.max(en.slowTimer, 1.8);
            }
          } else if (prop.kind === 'tesla_coil') {
            this.vfx.spawnBlinkBeam(prop.x, prop.y - 36, en.x, en.y - 48, 0x38bdf8, 0xe0f2fe);
            if (en.isBoss) {
              en.slowTimer = Math.max(en.slowTimer, 2.2);
            } else {
              en.state = 'stunned';
              en.stateTime = 0;
              en.stunTimer = Math.max(en.stunTimer, 1.4);
            }
          } else if (prop.kind === 'void_orb') {
            if (en.isBoss) {
              en.slowTimer = Math.max(en.slowTimer, 2.2);
            } else {
              const pullDx = prop.x - en.x;
              en.x += Math.sign(pullDx) * Math.min(Math.abs(pullDx) * 0.65, 130);
              en.vy = -260;
            }
          }

          this.spawnDamageNumber(en.x, en.y - 96 * en.scale, baseBlastDmg, { kind: 'burn', heavy: true });
          if (en.hp <= 0 && !en.isDummy) {
            this.handleEnemyKilled(this.player, en, dir);
          }
        }
      },
      onVoidTowerTelegraphStart: (towerX, crownY) => {
        sound.playUltimateCharge();
        this.vfx.spawnAuraRing(towerX, crownY, 0xc084fc, 165);
        this.screenFlashColor = 0xa855f7;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.14);
        this.pushEvent('wave', '⚡ THÁP HƯ KHÔNG TỤ SÉT TÍM — DI CHUYỂN TRONG 2 GIÂY!');
      },
      onVoidTowerLightningStrike: (targetX, targetY, radius) => {
        sound.playUltimateBlast();
        this.shakeIntensity = Math.max(this.shakeIntensity, 24);
        this.screenFlashColor = 0xc084fc;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.32);
        this.vfx.spawnAuraRing(targetX, targetY - 24, 0xe879f9, radius * 1.15);
        this.vfx.spawnAuraRing(targetX, targetY - 24, 0x9333ea, radius * 0.72);
        this.vfx.spawnFloatingText(targetX, targetY - 125, '⚡ SÉT TÍM HƯ KHÔNG!', 0xf0abfc, 22);

        // Strikes BOTH living enemies/Boss AND the player if caught in the pinned blast zone!
        for (const en of this.enemies) {
          if (en.state === 'death' || en.killed) continue;
          const distX = Math.abs(en.x - targetX);
          const distY = Math.abs(en.y - targetY);
          if (distX > radius + 24 || distY > 175) continue;

          if (this.terrain.voidRocks.lightningCover(this.terrain.voidTower.towerX,
            this.terrain.voidTower.crownY, en.x, en.y - 48)) continue;
          blockRevival(en);
          const dmg = VOID_TOWER_DAMAGE_MULTIPLIER * (en.isBoss
            ? Math.round(Math.max(115, Math.min(240, en.maxHp * 0.14)))
            : Math.round(Math.max(95, Math.min(210, en.maxHp * 0.28))));
          const dir: 1 | -1 = en.x >= targetX ? 1 : -1;
          en.hp = Math.max(en.isDummy ? 1 : 0, en.hp - dmg);
          en.flashTimer = 0.2;
          en.currentAttack = null;
          en.pendingEnemyAttack = null;
          if (en.isBoss) {
            // Bosses resist hard stun -> apply heavy slow + stagger + knockback
            en.slowTimer = Math.max(en.slowTimer, 2.4);
            en.staggerTimer = Math.max(en.staggerTimer, 0.85);
            en.vx = dir * 220;
            en.vy = -125;
            this.vfx.spawnFloatingText(en.x, en.y - 118, `CHOÁNG PHÁ THẾ -${dmg}`, 0xe879f9, 18);
          } else {
            en.state = 'stunned';
            en.stateTime = 0;
            en.stunTimer = Math.max(en.stunTimer, 1.6);
            en.vx = dir * 420;
            en.vy = -220;
            this.vfx.spawnFloatingText(en.x, en.y - 112, `CHOÁNG -${dmg}`, 0xf0abfc, 18);
          }
          if (en.hp <= 0 && !en.isDummy && this.player) {
            this.handleEnemyKilled(this.player, en, dir);
          }
        }

        if (
          this.player &&
          this.player.hp > 0 &&
          this.player.state !== 'death' &&
          this.player.invincibleTimer <= 0
        ) {
          if (this.isDenraiStealthed(this.player)) return;
          const pDistX = Math.abs(this.player.x - targetX);
          const pDistY = Math.abs(this.player.y - targetY);
          if (pDistX <= radius + 16 && pDistY <= 165 &&
            !this.terrain.voidRocks.lightningCover(this.terrain.voidTower.towerX,
              this.terrain.voidTower.crownY, this.player.x, this.player.y - 48)) {
            if (this.tryChindSubstitute()) return;
            blockRevival(this.player);
            this.voidLives = 0;
            this.pushEvent('wave', 'SÉT HƯ KHÔNG: CẤM HỒI SINH ĐẾN HẾT MAP!');
            const rawDmg = VOID_TOWER_DAMAGE_MULTIPLIER * Math.round(Math.max(48, Math.min(115, this.player.maxHp * 0.24)));
            const finalDmg = this.absorbPlayerDamageWithShield(rawDmg);
            const kbDir: 1 | -1 = this.player.x >= targetX ? 1 : -1;
            const kb = this.computePlayerEdgeAwareKnockback(this.player, kbDir * 460, -235);
            this.player.hp = Math.max(0, this.player.hp - finalDmg);
            this.player.flashTimer = 0.22;
            const resistsFlinch = this.resistsHitReaction(this.player);
            if (!resistsFlinch) {
              this.player.vx = kb.vx;
              this.player.vy = kb.vy;
            }
            this.spawnDamageNumber(this.player.x, this.player.y - 102, rawDmg, {
              kind: 'playerHit',
              heavy: true,
            });
            if (finalDmg > 0) {
              this.styleFinisher.onPlayerHit();
            }
            if (this.player.hp <= 0) {
              this.player.state = 'knockback';
              this.player.stateTime = 0;
              this.player.stateDuration = 0.7;
              this.phase = 'gameover';
              this.slowMoTimer = 0.45;
              sound.stopAllSkillAudio(0.12);
              this.syncBgmScene();
              this.emitHud(true);
            } else if (!resistsFlinch) {
              this.player.currentAttack = null;
              this.player.state = 'stunned';
              this.player.stateTime = 0;
              this.player.stunTimer = Math.max(this.player.stunTimer, 1.35);
              this.vfx.spawnFloatingText(this.player.x, this.player.y - 128, '⚡ CHOÁNG SÉT TÍM!', 0xf0abfc, 20);
            }
          }
        }
      },
    };
  }

  private stepCinematicFinisher(rawDt: number): void {
    const fin = this.styleFinisher.finisher;
    if (!fin.active || !this.player) return;
    fin.timer += rawDt;
    const t = fin.timer;
    const target = this.enemies.find((e) => String(e.id) === fin.targetId);

    if (target && target.hp > 0 && !target.killed && target.state !== 'death') {
      fin.targetX = target.x;
      fin.targetY = target.y;
      target.vx = 0;
      target.vy = 0;
      target.state = 'stunned';
    }
    this.player.invincibleTimer = 0.45;

    // Phase 0: Snap behind/in front of target & tilt camera
    if (!fin.phaseTriggered[0]) {
      fin.phaseTriggered[0] = true;
      const side: 1 | -1 = this.player.x <= fin.targetX ? -1 : 1;
      this.player.x = fin.targetX + side * 66;
      this.player.y = fin.targetY;
      this.player.facing = (side * -1) as 1 | -1;
      this.player.state = 'attack3';
      this.player.stateTime = 0;
      this.player.stateDuration = 0.45;
      this.targetCamTilt = side * -0.045;
      this.vfx.spawnAuraRing(fin.targetX, fin.targetY - 56, fin.heroAccent, 165);
    }

    // Phase 1 (0.34s): Dash-through X-Slash + Sakuga Impact Frame 2
    if (t >= 0.34 && !fin.phaseTriggered[1]) {
      fin.phaseTriggered[1] = true;
      const newSide: 1 | -1 = this.player.x <= fin.targetX ? 1 : -1;
      this.vfx.spawnBlinkBeam(this.player.x, this.player.y - 52, fin.targetX + newSide * 92, fin.targetY - 52, fin.heroAccent, 0xffffff);
      this.player.x = fin.targetX + newSide * 92;
      this.player.facing = (newSide * -1) as 1 | -1;
      this.player.state = 'attack2';
      this.player.stateTime = 0;
      this.player.stateDuration = 0.36;
      this.vfx.spawnXSlash(fin.targetX, fin.targetY - 54, this.player.facing, 155, this.player.palette, 1.35, true);
      this.styleFinisher.triggerImpactFrame(0.085, false, -0.32, fin.heroAccent);
      sound.playFinisherCut(false);
      this.shakeIntensity = Math.max(this.shakeIntensity, 18);
      this.targetCamTilt = newSide * 0.055;
    }

    // Phase 2 (0.78s): CLIMAX Screen-Cleave + Sakuga Inverted Impact Frame 3 + Execute Target!
    if (t >= 0.78 && !fin.phaseTriggered[2]) {
      fin.phaseTriggered[2] = true;
      this.styleFinisher.triggerImpactFrame(0.145, true, 0.24, fin.heroAccent);
      sound.playFinisherCut(true);
      this.shakeIntensity = Math.max(this.shakeIntensity, 28);
      this.vfx.spawnImpactFlareAsset(fin.targetX, fin.targetY - 54, fin.heroAccent, 0.68);
      this.vfx.spawnAuraRing(fin.targetX, fin.targetY - 54, 0xffffff, 240);
      this.vfx.spawnFloatingText(fin.targetX, fin.targetY - 142, 'KẾT LIỄU TUYỆT ĐỐI!', 0xfef08a, 26);

      if (target) this.handleEnemyKilled(this.player, target, this.player.facing);

      // Finisher Hardcore Rewards: Heal 30% HP, +35 Energy, +40 Souls, +120 Style
      const healAmt = Math.round(this.player.maxHp * 0.3 * this.cursedMods.healMult);
      healLivingFighter(this.player, healAmt);
      this.energy = Math.min(this.maxEnergy, this.energy + 35);
      const bonusSouls = Math.round(18 * this.styleFinisher.getSoulsBonusMult() * this.cursedMods.soulsMult);
      this.souls += bonusSouls;
      const stRes = this.styleFinisher.registerMove('cinematic_finisher', 140, 'KẾT LIỄU ĐIỆN ẢNH!', true);
      if (stRes.promoted) {
        sound.playStyleUp(this.styleFinisher.getGradeIndex());
      }
      if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
        this.highestStyleRank = this.styleFinisher.peakGrade;
      }
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, `+${healAmt} HP · +${bonusSouls} SOULS`, 0x4ade80, 17);
      this.persistSave();
    }

    // Phase 3 (1.38s): Cleanly finish cinematic & return control
    if (t >= fin.duration) {
      fin.active = false;
      this.targetCamTilt = 0;
      this.player.state = 'idle';
      this.player.invincibleTimer = 0.55;
      this.emitHud(true);
    }
  }

  private renderFinisherSigil(cand: FinisherCandidate | null): void {
    const g = this.finisherSigilGfx;
    g.clear();
    if (!cand || this.styleFinisher.finisher.active || this.phase !== 'playing') return;
    const pulse = 1 + Math.sin(this.clock * 11) * 0.14;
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

  public setTrainingDummyMode(dm: TrainingDummyMode): void {
    this.trainingDummyMode = dm;
    this.emitHud(true);
  }

  /** Live Lobby Skill Preview directly on the PixiJS stage (fixed drift & hit range!) */
  public previewSkill(kind: 'basic' | 'skillE' | 'skillQ'): void {
    if (this.phase !== 'lobby' || !this.player) return;
    this.clearProjectiles();
    this.lobbyIdleTimer = 0;

    // Position dummy reliably at stage right (hidden during Solo Hero Showcase)
    if (this.enemies[0]) {
      this.enemies[0].x = LOBBY_DUMMY_X;
      this.enemies[0].y = this.arena.groundY;
      this.enemies[0].vx = 0;
      this.enemies[0].vy = 0;
      this.enemies[0].hp = this.enemies[0].maxHp;
      this.enemies[0].state = 'idle';
      this.enemies[0].stunTimer = 0;
      this.enemies[0].poisonTimer = 0;
      this.enemies[0].renderer.container.visible = !this.showcaseMode;
    }

    this.player.y = this.arena.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.currentAttack = null;
    this.player.state = 'idle';
    this.attackCooldown = 0;
    this.skillECooldown = 0;
    this.skillQCooldown = 0;
    this.energy = 100;
    this.denraiAmmo = this.denraiMaxAmmo;
    this.denraiReloadTimer = 0;

    if (kind === 'basic') {
      if (this.showcaseMode) {
        this.player.x = LOBBY_PLAYER_X;
        const basicSpec = isSonLam(this.characterId) ? sonLamAttack(this.characterId, 'basic') :
          this.characterId === 'denrai'
            ? PLAYER_ATTACKS.denraiShoot
            : this.characterId === 'aether'
            ? PLAYER_ATTACKS.aetherThrow
            : this.characterId === 'alkone'
            ? PLAYER_ATTACKS.alkoneAttack1
            : this.characterId === 'chind'
            ? PLAYER_ATTACKS.chindAttack1
            : this.characterId === 'kazetsu'
            ? PLAYER_ATTACKS.kazetsuAttack1
            : this.characterId === 'gnyx'
            ? PLAYER_ATTACKS.gnyxAttack1
            : this.characterId === 'juraen'
            ? PLAYER_ATTACKS.juraenLance1
            : this.characterId === 'mujinkafu'
            ? PLAYER_ATTACKS.mujinkafuAtk1
            : this.characterId === 'takayo'
            ? PLAYER_ATTACKS.takayoAttack1
            : this.characterId === 'oceanor'
            ? PLAYER_ATTACKS.oceanorAttack1
            : this.characterId === 'huyiyang'
            ? PLAYER_ATTACKS.huyiyangThrow
            : this.characterId === 'kensei'
            ? PLAYER_ATTACKS.kenseiAttack1
            : this.characterId === 'chronos'
            ? PLAYER_ATTACKS.chronosCast
            : this.characterId === 'nagozae'
            ? PLAYER_ATTACKS.nagozaeAttack1
            : this.characterId === 'zhiming'
            ? PLAYER_ATTACKS.zhimingAttack1
            : this.characterId === 'tfuneon'
            ? PLAYER_ATTACKS.tfuneonBaton1
            : PLAYER_ATTACKS.attack1;
        if (isSonLam(this.characterId)) {
          this.player.facing = 1;
          const aim = { x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 };
          if (this.characterId === 'moutte') this.moutte.aim = aim;
          else this.sonLam.prepare(aim);
        }
        this.beginAttack(this.player, this.characterId === 'moutte' && this.moutte.nextUsesLeftHand()
          ? PLAYER_ATTACKS.moutteStrikeL : basicSpec);
        this.player.bufferedAttack = Boolean(basicSpec.nextCombo);
        return;
      }
      if (isSonLam(this.characterId)) {
        this.player.x = LOBBY_DUMMY_X - (this.characterId === 'aodawa' || this.characterId === 'moutte' ? 70 : 235);
        this.trySonLamAction(this.characterId, 'basic', { x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 });
      } else if (this.characterId === 'denrai') {
        this.player.x = LOBBY_PLAYER_X + 20;
        this.beginAttack(this.player, PLAYER_ATTACKS.denraiShoot);
      } else if (this.characterId === 'aether') {
        this.player.x = LOBBY_PLAYER_X + 10;
        this.beginAttack(this.player, PLAYER_ATTACKS.aetherThrow);
      } else if (this.characterId === 'alkone') {
        this.player.x = LOBBY_DUMMY_X - 70;
        this.beginAttack(this.player, PLAYER_ATTACKS.alkoneAttack1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'chind') {
        this.player.x = LOBBY_DUMMY_X - 160; // Medium-range chain spear reach!
        this.beginAttack(this.player, PLAYER_ATTACKS.chindAttack1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'kazetsu') {
        this.player.x = LOBBY_DUMMY_X - 88;
        this.kazetsu.addWind(100);
        this.beginAttack(this.player, PLAYER_ATTACKS.kazetsuAttack1);
        this.kazetsu.tryTriggerPrimedCyclone(this.player.x, this.player.y, this.player.facing);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'gnyx') {
        this.player.x = LOBBY_DUMMY_X - 96;
        this.gnyx.puppetX = LOBBY_DUMMY_X + 90;
        this.beginAttack(this.player, PLAYER_ATTACKS.gnyxAttack1);
        this.triggerGNyxPuppetSync(PLAYER_ATTACKS.gnyxAttack1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'juraen') {
        if (this.juraen.form === 'cannon') {
          this.player.x = LOBBY_PLAYER_X + 10;
          this.fireJuraenCannonBasic(false);
        } else {
          this.player.x = LOBBY_DUMMY_X - 110;
          this.beginAttack(this.player, PLAYER_ATTACKS.juraenLance1);
          this.player.bufferedAttack = true;
        }
      } else if (this.characterId === 'mujinkafu') {
        this.player.x = LOBBY_DUMMY_X - 88;
        this.mujinkafu.onBasicChainStart();
        this.beginAttack(this.player, PLAYER_ATTACKS.mujinkafuAtk1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'takayo') {
        this.player.x = LOBBY_DUMMY_X - 96;
        this.beginAttack(this.player, PLAYER_ATTACKS.takayoAttack1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'oceanor') {
        this.player.x = LOBBY_DUMMY_X - 118;
        this.beginAttack(this.player, PLAYER_ATTACKS.oceanorAttack1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'huyiyang') {
        this.player.x = LOBBY_PLAYER_X + 10;
        this.huyiyang.throwBasicFirecracker(this.buildHuyiyangCtx({ x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 }), false);
        this.beginAttack(this.player, PLAYER_ATTACKS.huyiyangThrow);
      } else if (this.characterId === 'kensei') {
        this.player.x = LOBBY_DUMMY_X - 118;
        this.beginAttack(this.player, PLAYER_ATTACKS.kenseiAttack1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'chronos') {
        this.player.x = LOBBY_PLAYER_X + 10;
        this.chronos.fireSandBolt(this.buildChronosCtx({ x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 }), false);
        this.beginAttack(this.player, PLAYER_ATTACKS.chronosCast);
      } else if (this.characterId === 'nagozae') {
        this.player.x = LOBBY_DUMMY_X - 86;
        this.nagozae.spawnClone(this.player.x - 80, this.player.y, 1);
        this.beginAttack(this.player, PLAYER_ATTACKS.nagozaeAttack1);
        this.nagozae.onPlayerBasicAttack(1, PLAYER_ATTACKS.nagozaeAttack1.damage, this.buildNagozaeCtx({ x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 }));
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'zhiming') {
        this.player.x = LOBBY_DUMMY_X - 108;
        this.beginAttack(this.player, PLAYER_ATTACKS.zhimingAttack1);
        this.player.bufferedAttack = true;
      } else if (this.characterId === 'tfuneon') {
        this.player.x = LOBBY_PLAYER_X + 10;
        this.tfuneon.fireRifleShot(this.buildTFuneonCtx({ x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 }));
        this.beginAttack(this.player, PLAYER_ATTACKS.tfuneonRifleShot);
      } else {
        this.player.x = LOBBY_DUMMY_X - 95; // Longsword +10% extended reach!
        this.beginAttack(this.player, PLAYER_ATTACKS.attack1);
        this.player.bufferedAttack = true;
      }
    } else if (kind === 'skillE') {
      this.player.x = this.showcaseMode
        ? LOBBY_PLAYER_X
        : this.characterId === 'denrai'
        ? LOBBY_PLAYER_X + 25
        : this.characterId === 'chind'
        ? LOBBY_PLAYER_X - 10
        : LOBBY_PLAYER_X + 40;
      this.trySkillE();
      if (this.characterId === 'denrai') {
        setTimeout(() => {
          if (this.phase === 'lobby' && this.tossedCoins[0]) {
            this.tossedCoins[0].lobbyAutoShoot = true;
          }
        }, 160);
      } else if (this.characterId === 'chind') {
        this.chindLobbyAutoFireE = true;
      } else if (this.characterId === 'juraen' && this.juraen.aimingE) {
        // Auto-pin onto the Lobby Dummy so user sees Juraen's full parabolic leap slam immediately!
        const res = this.juraen.confirmELeap(
          this.player.x,
          this.player.y,
          LOBBY_DUMMY_X,
          this.arena.arenaLeft,
          this.arena.arenaRight,
          () => sound.playJuraenHookBlast(),
          (label) => this.pushEvent('juraen', label)
        );
        this.beginAttack(this.player, { ...PLAYER_ATTACKS.juraenLeapDive, duration: res.duration + 0.08 }, res.facing);
      } else if (this.characterId === 'kensei') {
        // Lobby preview: briefly enter Parry stance then trigger the gleaming Vacuum Counter Slash!
        setTimeout(() => {
          if (this.phase === 'lobby' && this.characterId === 'kensei' && this.kensei.isParryActive()) {
            this.kensei.tryParryIncomingHit(LOBBY_DUMMY_X, this.buildKenseiCtx({ x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 }));
          }
        }, 160);
      }
    } else if (kind === 'skillQ') {
      this.player.x = this.showcaseMode
        ? LOBBY_PLAYER_X
        : this.characterId === 'alkone'
        ? LOBBY_DUMMY_X - 140
        : LOBBY_PLAYER_X + 25;
      if (this.characterId === 'chind') {
        this.triggerChindSakuraShatter();
      } else if (this.characterId === 'zhiming') {
        // Lobby preview: showcase Múa Đường Rồng then auto-unleash a gorgeous S-curve Colossal Fire Dragon!
        this.trySkillQ();
        setTimeout(() => {
          if (this.phase === 'lobby' && this.characterId === 'zhiming' && this.zhiming.drawingQ) {
            this.zhiming.finalizeDrawQ(this.buildZhiMingCtx({ x: LOBBY_DUMMY_X, y: this.arena.groundY - 60 }), true);
          }
        }, 420);
      } else if (this.characterId === 'juraen') {
        this.juraen.hasLance = true;
        this.trySkillQ();
        setTimeout(() => {
          if (this.phase === 'lobby' && this.characterId === 'juraen' && this.juraen.aimingQ) {
            this.fireJuraenAimedSpear(() => sound.playJuraenSpearQ());
          }
        }, 420);
      } else {
        this.trySkillQ();
      }
    }
  }

  private syncBgmScene(): void {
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

  public startLocalPvpMatch(payload: PvpMatchStartPayload): void {
    this.releaseDuel();
    sound.stopAllSkillAudio(0.06);
    this.prePvpSelection ??= { character: this.characterId, arena: this.arenaTheme };
    if (this.pvpMatchPayload?.matchId !== payload.matchId) this.pvpMatchReward = null;
    this.pvpMatchPayload = payload;
    this.mode = 'pvp_local';
    this.arenaTheme = payload.arenaTheme;
    this.arena.setTheme(this.arenaTheme);
    const me = payload.mySlot === 'p1' ? payload.p1 : payload.p2;
    const opp = payload.mySlot === 'p1' ? payload.p2 : payload.p1;
    this.characterId = me.heroId;
    this.duelOpponentId = opp.heroId;
    this.pvpSync.startMatch(payload);
    this.camZoom = 1;
    this.phase = 'playing';
    this.paused = false;
    this.pendingRelicChoices = null;
    this.campaignVictory = null;
    this.expansionVictory = null;
    this.startLocalPvpRound(1);
    this.configureBattleArenaGeometry(this.arenaTheme, false);
    if (!this.secondary) {
      const peer = this.otherSide = new StickmanGameEngine(this.hostEl, () => {}, true);
      const host = payload.mySlot === 'p1';
      peer.startLocalPvpMatch({ ...payload, mySlot: host ? 'p2' : 'p1' });
      peer.attachFighterLayers();
      const index = this.world.getChildIndex(host ? this.chindMarks.container : this.fighterLayer);
      this.world.addChildAt(peer.world, host ? index + 1 : index);
      if (this.app) {
        peer.sharedScreen = this.app.screen;
        const flashIndex = this.app.stage.getChildIndex(this.screenFlash);
        this.app.stage.addChildAt(peer.screenFlash, host ? flashIndex + 1 : flashIndex);
      }
      const first = host ? this : peer;
      const second = host ? peer : this;
      this.duelPartner = peer;
      peer.duelPartner = this;
      this.duelSession = peer.duelSession = new LocalPvpDuel(payload.mySlot, payload.matchId,
        first.duelSide(), second.duelSide(), packet => localPvpClient.sendCombatPacket(packet));
    }
    this.syncBgmScene();
    this.pushEvent('wave', `PVP LOCAL — ${me.name} VS ${opp.name}!`);
    this.emitHud(true);
  }

  private releaseDuel(): void {
    this.duelSession = undefined;
    this.lanTimeFrozen = false;
    const peer = this.otherSide;
    if (!peer) return;
    this.otherSide = undefined;
    this.duelPartner = undefined;
    peer.duelPartner = undefined;
    peer.duelSession = undefined;
    peer.cinematicMotion.reset();
    peer.vfx.clear();
    peer.screenFlash.destroy();
    peer.world.removeFromParent();
    peer.world.destroy({ children: true });
  }

  private duelSide(): DuelSide {
    return {
      sync: this.pvpSync,
      fighter: () => this.player,
      read: () => {
        const { x, y, vx, vy, facing, hp, maxHp, state, stateTime, stateDuration,
          stunTimer, invincibleTimer, slowTimer, dodgeDir, dodgeStyle } = this.player;
        return { x, y, vx, vy, facing, hp, maxHp, state, stateTime, stateDuration,
          stunTimer, invincibleTimer, slowTimer, shield: this.playerShield, energy: this.energy,
          e: this.skillECooldown, q: this.skillQCooldown, dodge: this.dodgeCooldown, attack: this.attackCooldown,
          dodgeDir, dodgeStyle, denraiStealthed: this.characterId === 'denrai' && this.denraiStealthTimer > 0 };
      },
      correct: ({ shield, energy, e, q, dodge, attack, ...body }) => {
        if (this.player.state !== body.state) this.player.currentAttack = null;
        Object.assign(this.player, body);
        if (body.hp <= 0) this.startLocalPvpKnockout(this.player);
        this.playerShield = shield;
        this.energy = energy;
        this.skillECooldown = e;
        this.skillQCooldown = q;
        this.dodgeCooldown = dodge;
        this.attackCooldown = attack;
      },
      target: (actor, { shield, energy, e, q, dodge, attack, ...body }) => {
        const target = this.enemies[0];
        Object.assign(target, body, {
          scale: actor.scale, joints: actor.joints, takayoRemoteRobot: actor.takayoRemoteRobot,
          flashTimer: actor.flashTimer, burnTimer: actor.burnTimer,
          shockTimer: actor.shockTimer ?? 0, shockDps: actor.shockDps ?? 0,
          electrifiedTimer: actor.electrifiedTimer,
          poisonTimer: actor.poisonTimer, atkDebuffTimer: actor.atkDebuffTimer,
          physVulnTimer: actor.physVulnTimer, combatWeakenTimer: actor.combatWeakenTimer,
        });
        this.pvpSync.opponentEnergy = energy;
        this.pvpSync.opponentShield = shield;
      },
      timeStopActive: () => this.characterId === 'chronos' && this.chronos.isTimeStopped() &&
        this.player.hp > 0 && !this.pvpSync.isInputLocked(),
      setTimeFrozen: (frozen) => { this.lanTimeFrozen = frozen; },
      input: c => this.replayDuelControl(c),
      step: draw => {
        this.oceanorCarry = undefined;
        this.step(STEP_SECONDS, draw);
      },
      oceanorCarry: () => this.oceanorCarry,
      receiveOceanorCarry: ({ x, y, caughtDuringDodge }) => {
        const p = this.player;
        const caughtDodger = caughtDuringDodge === true && p.state === 'dodge';
        if (p.hp <= 0 || (p.invincibleTimer > 0 && !caughtDodger) ||
          this.isFighterControlImmune(p) || this.isPlayerTimeFrozen()) return;
        if (caughtDodger) p.invincibleTimer = 0;
        p.x = x;
        p.y = y;
        p.vx = p.vy = 0;
        p.currentAttack = null;
        p.state = 'impaled';
        p.stateTime = 0;
        p.impaleTimer = 0.25;
        this.terrain.clearFighterStanding(String(p.id));
      },
      finish: () => {
        if (this.pvpSync.matchWinnerSlot && this.pvpSync.roundTransitionTimer <= 0) {
          this.phase = 'gameover';
          this.emitHud(true);
        }
      },
    };
  }

  public stopLocalPvpMatch(): void {
    this.releaseDuel();
    this.pvpPlayerMarker?.destroy();
    this.pvpPlayerMarker = undefined;
    this.vfx.mirrorEnabled = false;
    this.pvpSync.stop();
    this.pvpVfx.clear();
    this.pvpBridge.clear();
    this.pvpMatchPayload = null;
    this.pvpMatchReward = null;
    if (this.prePvpSelection) {
      this.characterId = this.prePvpSelection.character;
      this.arenaTheme = this.prePvpSelection.arena;
      this.arena.setTheme(this.arenaTheme);
      this.prePvpSelection = null;
    }
    if (this.mode === 'pvp_local') {
      this.mode = 'survival';
    }
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualAimActive = false;
    this.virtualAimWorld = null;
  }

  public handleLocalPvpPacket(packet: DuelWire): void {
    const session = this.duelSession;
    if (!session || this.phase !== 'playing' || this.pvpSync.disconnected) return;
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

  // --- Mobile AOV (Liên Quân Mobile) Virtual Controls API ---

  public setVirtualMove(x: -1 | 0 | 1, y: -1 | 0 | 1): void {
    if (this.captureDuel({ kind: 'move', x, y })) return;
    this.virtualMoveX = x;
    this.virtualMoveY = y;
  }

  private computeAimWorldFromVector(dx?: number, dy?: number, reach = this.juraenAimReach()): Vec2 {
    if (!this.player) return { x: ARENA_CENTER_X, y: this.arena.groundY - 50 };
    const mag = dx !== undefined && dy !== undefined ? Math.hypot(dx, dy) : 0;
    if (mag > 0.14 && dx !== undefined && dy !== undefined) {
      const nx = dx / mag;
      const ny = dy / mag;
      const dist = reach * Math.min(1.35, Math.max(0.55, mag));
      return {
        x: Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, this.player.x + nx * dist)),
        y: Math.max(MIN_AIR_Y + 25, Math.min(this.arena.groundY - 4, this.player.y - 48 + ny * dist)),
      };
    }
    const nearest = this.findNearestEnemy(this.player.x);
    if (nearest) {
      return { x: nearest.x, y: nearest.y - 46 };
    }
    return {
      x: this.player.x + this.player.facing * 290,
      y: this.player.y - 48,
    };
  }

  private syncMouseScreenFromWorld(worldPt: Vec2): void {
    if (this.duelSession) this.duelAim = worldPt;
    const zoom = this.world.scale.x || 1;
    const dx = worldPt.x - this.world.pivot.x;
    const dy = worldPt.y - this.world.pivot.y;
    const cos = Math.cos(this.world.rotation);
    const sin = Math.sin(this.world.rotation);
    this.mouseScreenX = this.world.x + (dx * cos - dy * sin) * zoom;
    this.mouseScreenY = this.world.y + (dx * sin + dy * cos) * zoom;
    this.hasMousePos = true;
  }

  public setVirtualAim(dx: number, dy: number, active: boolean): void {
    if (this.captureDuel({ kind: 'aim', x: dx, y: dy, active })) return;
    this.virtualAimActive = active;
    if (!active) {
      this.virtualAimWorld = null;
      return;
    }
    const worldPt = this.computeAimWorldFromVector(dx, dy);
    this.virtualAimWorld = worldPt;
    this.syncMouseScreenFromWorld(worldPt);
  }

  public virtualAttack(aimDx?: number, aimDy?: number): void {
    if (this.captureDuel({ kind: 'attack', x: aimDx, y: aimDy })) return;
    if (this.isPlayerTimeFrozen()) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    const worldPt = this.computeAimWorldFromVector(aimDx, aimDy);
    this.syncMouseScreenFromWorld(worldPt);
    if (this.characterId === 'moutte' && (this.moutte.lockRemaining > 0
      ? this.fireMoutteQ() : this.moutte.aiming && this.lockMoutteTarget(worldPt))) return;
    this.tryPlayerAttack(worldPt);
  }

  public virtualJump(): void {
    if (this.captureDuel({ kind: 'jump' })) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    this.tryJump();
  }

  public virtualDodge(aimDx?: number, aimDy?: number): void {
    if (this.captureDuel({ kind: 'dodge', x: aimDx, y: aimDy })) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    if (this.characterId === 'chind' && this.sakuraPetals.length > 0) {
      const worldPt = this.computeAimWorldFromVector(aimDx, aimDy);
      this.syncMouseScreenFromWorld(worldPt);
      this.performChindPetalBlinkToPetal(worldPt);
      return;
    }
    this.tryDodge();
  }

  public virtualDeflect(): void {
    if (this.captureDuel({ kind: 'deflect' })) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    this.tryDeflect();
  }

  public virtualSkillEDown(aimDx?: number, aimDy?: number): void {
    if (this.captureDuel({ kind: 'eDown', x: aimDx, y: aimDy })) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    if (this.characterId === 'aodawa') {
      this.trySonLamAction('aodawa', 'e', this.computeAimWorldFromVector(aimDx, aimDy, this.aodawaLeapRange()));
      return;
    }
    const reach = this.characterId === 'achiko' ? ACHIKO_E.range : this.juraenAimReach(true);
    const worldPt = this.computeAimWorldFromVector(aimDx, aimDy, reach);
    this.syncMouseScreenFromWorld(worldPt);
    if (this.characterId === 'gnyx') {
      this.gnyx.beginHoldE(this.skillECooldown, this.phase);
      return;
    }
    if (this.characterId === 'tfuneon' && this.player) {
      if (this.isAirborne(this.player)) {
        this.trySkillE();
      } else {
        this.tfuneon.holdingE = true;
        this.tfuneon.holdETimer = 0;
      }
      return;
    }
    this.trySkillE();
  }

  public virtualSkillEUp(aimDx?: number, aimDy?: number): void {
    if (this.captureDuel({ kind: 'eUp', x: aimDx, y: aimDy })) return;
    if (this.phase !== 'playing' || this.paused || !this.player) return;
    const worldPt = this.computeAimWorldFromVector(aimDx, aimDy);
    this.syncMouseScreenFromWorld(worldPt);
    if (this.characterId === 'tfuneon' && this.tfuneon.holdingE) {
      const wasHold = this.tfuneon.holdETimer >= 0.25;
      this.tfuneon.holdingE = false;
      this.tfuneon.holdETimer = 0;
      if (wasHold) {
        this.tfuneon.stopFortify();
        if (this.player.state === 'tfuneonFortifyE') {
          this.player.currentAttack = null;
          this.player.state = 'idle';
        }
      } else {
        this.trySkillE();
      }
      return;
    }
    if (this.characterId === 'gnyx' && this.gnyx.holdingE) {
      const gnyxMaxE = 6.0 * this.getEffectiveCooldownMult();
      const didCast = this.gnyx.releaseHoldE(
        this.player.x,
        this.player.y,
        worldPt,
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        gnyxMaxE,
        {
          setSkillECooldown: (cd) => {
            this.skillECooldown = cd;
          },
          spawnAuraRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
          spawnFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
          pushEvent: (label) => this.pushEvent('gnyx', label),
          playDash: () => sound.playGNyxPuppetYank(),
        }
      );
      if (didCast) {
        this.beginAttack(this.player, PLAYER_ATTACKS.gnyxSkillE);
      }
    }
  }

  public virtualSkillQ(aimDx?: number, aimDy?: number): void {
    if (this.captureDuel({ kind: 'q', x: aimDx, y: aimDy })) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    const worldPt = this.computeAimWorldFromVector(aimDx, aimDy);
    this.syncMouseScreenFromWorld(worldPt);
    this.trySkillQ();
  }

  public virtualSkillR(): void {
    if (this.captureDuel({ kind: 'r' })) return;
    if (this.isPlayerTimeFrozen()) return;
    if (this.phase !== 'playing' || this.paused || !this.player) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    if (this.characterId === 'chind') this.tryChindGrabThrow();
    else if (this.characterId === 'alkone') this.tryAlkoneBlinkToDagger();
    else if (this.characterId === 'juraen') this.tryJuraenTransform();
    else if (this.characterId === 'mujinkafu') this.tryMujinkafuSheathe();
    else if (this.characterId === 'tfuneon') {
      if (this.tfuneon.isFortifying()) {
        this.tfuneon.stopFortify();
        if (this.player.state === 'tfuneonFortifyE') {
          this.player.currentAttack = null;
          this.player.state = 'idle';
        }
      } else {
        const mw = this.computeAimWorldFromVector();
        this.tfuneon.startFortify(this.buildTFuneonCtx(mw));
        this.beginAttack(this.player, PLAYER_ATTACKS.tfuneonFortifyE);
      }
    } else if (this.characterId === 'zhiming' && this.zhiming.drawingQ) {
      const mw = this.computeAimWorldFromVector();
      this.zhiming.finalizeDrawQ(this.buildZhiMingCtx(mw), false);
    } else if (this.characterId === 'gnyx') {
      this.gnyx.toggleMode(
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        (label) => this.pushEvent('gnyx', label)
      );
    } else if (this.characterId === 'kohano' && this.player) {
      if (this.kohano.consumeEscapeWindow(this.stats.heroLevel)) {
        this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 0.36);
        this.player.vx = -this.player.facing * KOHANO_CONFIG.rEscapeSpeed;
        this.player.vy = KOHANO_CONFIG.rEscapeVy;
        this.kohano.addAfterimage(this.player.x, this.player.y, this.player.facing, 0x38bdf8, true);
        this.beginAttack(this.player, PLAYER_ATTACKS.kohanoEscapeR);
        sound.playDash();
        this.pushEvent('kohano', 'R: BẬT NGƯỢC THOÁT THÂN!');
      }
    } else if (this.characterId === 'takiiro' && this.player) {
      if (this.takiiro.isSpatialRActive()) {
        if (this.takiiro.canTriggerSphereSlam()) {
          const near = this.findNearestEnemy(this.player.x);
          if (near && Math.abs(near.x - this.player.x) <= 235) {
            this.player.facing = near.x >= this.player.x ? 1 : -1;
            const started = this.takiiro.startSphereSlam(
              this.player.x,
              this.player.y,
              this.player.facing,
              {
                id: near.id,
                x: near.x,
                y: near.y,
                hp: near.hp,
                maxHp: near.maxHp,
                isBoss: near.isBoss,
                isDummy: near.isDummy,
                state: near.state,
              },
              this.arena.groundY,
              this.stats.heroLevel
            );
            if (started) {
              this.beginAttack(this.player, PLAYER_ATTACKS.takiiroSphereSlam);
              sound.playSkillE();
              this.vfx.spawnAuraRing(near.x, near.y - 46, 0x4ade80, 96);
              this.pushEvent(
                'takiiro',
                near.isBoss
                  ? 'R: NGHIỀN CẦU ĐÁ!'
                  : 'R: QUẢ CẦU ĐÁ HẮC DIỆN THẠCH!'
              );
            }
          } else {
            this.vfx.spawnFloatingText(this.player.x, this.player.y - 114, 'ÁP SÁT ĐỊCH ĐỂ ĐẬP CẦU ĐÁ!', 0x4ade80, 14);
          }
        }
      } else if (this.takiiro.activateSpatialR()) {
        this.beginAttack(this.player, PLAYER_ATTACKS.takiiroSpatialR);
        sound.playUltimateCharge();
        this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0x22c55e, 145);
        this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0xa855f7, 108);
        this.pushEvent('takiiro', 'R: KHÔNG GIAN LỰC TRƯỜNG!');
      } else if (this.takiiro.rCooldown > 0) {
        this.vfx.spawnFloatingText(
          this.player.x,
          this.player.y - 114,
          `LỰC TRƯỜNG [R] HỒI ${this.takiiro.rCooldown.toFixed(1)}s`,
          0x94a3b8,
          14
        );
      }
    } else if (this.characterId === 'enader' && this.player) {
      if (!this.enader.cityActive) {
        this.vfx.spawnFloatingText(this.player.x, this.player.y - 114, 'CẦN BẬT [E] ẢO ẢNH THÀNH PHỐ!', 0x22d3ee, 14);
      } else if (!this.enader.sniperUnlocked) {
        this.vfx.spawnFloatingText(this.player.x, this.player.y - 114, 'ĐANG DÙNG SÚNG LỤC (BẬT [Q] MỞ SNIPER)', 0x22d3ee, 14);
      } else {
        const nextMode = this.enader.toggleWeaponMode();
        if (nextMode) {
          if (
            nextMode === 'pistol' &&
            (this.player.state === 'enaderSniperQ' || this.player.state === 'enaderSniperFire')
          ) {
            this.player.currentAttack = null;
            this.player.state = this.isFighterGrounded(this.player) ? 'idle' : 'fall';
          }
          sound.playUiClick();
          this.vfx.spawnAuraRing(this.player.x, this.player.y - 48, nextMode === 'sniper' ? 0xf59e0b : 0x22d3ee, 56);
          this.vfx.spawnFloatingText(
            this.player.x,
            this.player.y - 116,
            nextMode === 'pistol' ? 'R: CHUYỂN SÚNG LỤC!' : 'R: CHUYỂN SNIPER!',
            nextMode === 'pistol' ? 0x22d3ee : 0xfacc15,
            15
          );
          this.pushEvent(
            'enader',
            nextMode === 'pistol'
              ? 'R: CHUYỂN SÚNG LỤC (NẠP -30% · TỐC +14%)'
              : 'R: CHUYỂN SÚNG TỈA SCOUTER'
          );
        }
      }
    } else if (this.characterId === 'centone' && this.player) {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : null;
      const res = this.centone.plantOrDetonatePylon(
        this.player.x,
        this.arena.groundY,
        this.player.facing,
        mw,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        this.getEffectiveCooldownMult(),
        this.stats.heroLevel
      );
      if (res.action === 'cooldown') {
        this.vfx.spawnFloatingText(
          this.player.x,
          this.player.y - 114,
          `TRỤ ÂM [R] HỒI ${this.centone.pylonCooldown.toFixed(1)}s`,
          0xc084fc,
          14
        );
      } else if (res.action === 'planted') {
        this.beginAttack(this.player, PLAYER_ATTACKS.centoneSkillR);
        sound.playSignature('centone', 'passive');
        this.vfx.spawnAuraRing(res.x, res.y - 36, 0x78fff4, CENTONE_CONFIG.pylonAuraRadius);
        this.pushEvent('centone', `R: ĐẶT TRỤ CỘNG HƯỞNG (${this.centone.getPylonDuration(this.stats.heroLevel)}s) — BẤM [R] KÍCH NỔ!`);
      } else if (res.action === 'detonated') {
        this.beginAttack(this.player, PLAYER_ATTACKS.centoneSkillR);
        if (this.mode === 'pvp_local') {
          this.pendingCentoneDetonate = { x: res.x, y: res.y };
        } else {
          this.triggerCentonePylonBlast(res.x, res.y, CENTONE_CONFIG.pylonDetonateRadius, 1.0, true);
        }
      }
    }
  }

  public virtualSkillF(): void {
    if (this.captureDuel({ kind: 'f' })) return;
    if (this.isPlayerTimeFrozen()) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    if (this.characterId === 'chind') this.toggleChindPetalRecall();
    else if (this.characterId === 'juraen') this.tryJuraenSprint();
    else if (this.characterId === 'kohano' && this.player) {
      const mw = this.hasMousePos
        ? this.getMouseWorldPos()
        : { x: this.player.x + this.player.facing * 260, y: this.player.y - 48 };
      const dest = this.kohano.triggerBlink(
        this.player.x,
        this.player.y,
        this.player.facing,
        mw,
        this.arena.arenaRight - this.arena.arenaLeft,
        this.getEffectiveCooldownMult(),
        this.stats.heroLevel
      );
      if (dest) {
        this.player.x = dest.x;
        this.player.facing = dest.facing;
        this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 0.2);
        this.beginAttack(this.player, PLAYER_ATTACKS.kohanoBlinkF);
        sound.playDash();
        this.vfx.spawnAuraRing(dest.x, this.player.y - 46, 0x38bdf8, 52);
        this.pushEvent('kohano', 'F: TỐC BIẾN!');
      }
    } else if (hasCombatResolve(this.characterId)) this.activateCombatResolve();
  }

  public startMatchWithMode(mode: GameMode, arenaTheme?: ArenaThemeId): void {
    if (arenaTheme) {
      this.arenaTheme = arenaTheme;
      this.arena.setTheme(arenaTheme);
    }
    this.mode = mode;
    this.persistSave();
    this.startGame();
  }

  public startGame(): void {
    if (this.mode === 'campaign' && !isCampaignStageUnlocked(this.campaignProgress, this.campaignMapId, this.campaignStage)) return;
    this.runDifficulty = this.expansionProgress.selectedDifficultyMode;
    this.camZoom = 1;
    sound.stopAllSkillAudio(0.06);
    this.phase = 'playing';
    this.paused = false;
    this.resetRun();
    this.syncBgmScene();
    const modeLabel =
      this.mode === 'campaign'
        ? `STAGE ${this.campaignStage} — ${getCampaignStageDefinition(this.campaignMapId, this.campaignStage).title.toUpperCase()}`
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
    this.disposeExpansionSystems();
    this.phase = 'lobby';
    this.paused = false;
    this.setupLobbyStage();
    this.syncBgmScene();
    this.emitHud(true);
  }

  private configureBattleArenaGeometry(mapKey: string, isPvECombat: boolean): void {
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
  public startCoopLanSession(payload: CoopLaunchPayload, myClientId: string, client: CoopLanClient): void {
    this.stopCoopSession(false);
    this.coopClient = client;
    this.coopCombat.startSession(payload, myClientId);
    const myMember = this.coopCombat.role === 'host' ? payload.host : payload.guest;
    const partnerMember = this.coopCombat.partner!;

    this.characterId = myMember.heroId;
    this.coopBypassUnlock = true;
    try {
      const { mode, mapId, stage, difficulty } = payload.config;
      this.runDifficulty = difficulty;
      if (mode === 'campaign') {
        this.startCampaignStage(mapId as ArenaThemeId, Math.max(1, Math.min(15, stage)), payload.seed, difficulty);
      } else if (mode === 'expansion') {
        const expId = (mapId === 'map6' || mapId === 'map7' || mapId === 'map8' ? mapId : 'map6') as ExpansionMapId;
        this.mode = 'campaign';
        this.arenaTheme = 'astral_void_spire';
        this.startGame();
        this.activateExpansionStage(expId, Math.max(1, Math.min(20, stage)), difficulty);
      } else if (mode === 'expedition') {
        this.mode = 'expedition';
        this.arenaTheme = (['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].includes(mapId) ? mapId : 'crimson_moon') as ArenaThemeId;
        this.arena.setTheme(this.arenaTheme);
        this.startGame();
      } else if (mode === 'boss_rush') {
        this.mode = 'boss_rush';
        this.arenaTheme = (['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].includes(mapId) ? mapId : 'crimson_moon') as ArenaThemeId;
        this.arena.setTheme(this.arenaTheme);
        this.startGame();
      } else {
        this.mode = 'survival';
        this.arenaTheme = (['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].includes(mapId) ? mapId : 'crimson_moon') as ArenaThemeId;
        this.arena.setTheme(this.arenaTheme);
        this.startGame();
      }
    } finally {
      this.coopBypassUnlock = false;
    }

    // Guest clears local wave enemies and renders Host-authoritative enemies strictly.
    if (this.coopCombat.isGuestActive()) {
      for (const e of this.enemies) {
        this.enemyTraits.removeEnemy(e.id, e.renderer.container);
        this.fighterLayer.removeChild(e.renderer.container);
      }
      this.enemies = [];
    }

    // Spawn teammate Stickman right beside player
    const partnerDef = CHARACTER_DEFINITIONS[partnerMember.heroId] ?? CHARACTER_DEFINITIONS.kazetsu;
    const allyStartX = (this.player?.x ?? ARENA_CENTER_X) + 46;
    const ally = this.createFighter({
      isPlayer: false,
      isBoss: false,
      isDummy: false,
      archetype: 'duelist',
      stance: partnerMember.heroId === 'ronin' ? 'ronin' : partnerMember.heroId,
      hasDualKatanas: partnerDef.weaponStyle === 'dual_katana',
      hasSingleDagger: partnerDef.weaponStyle === 'throwing_daggers',
      hasLongsword: partnerDef.weaponStyle === 'longsword',
      hasRevolver: partnerDef.weaponStyle === 'revolver',
      hasMagicStaff: partnerDef.weaponStyle === 'magic_staff',
      name: partnerMember.name,
      x: allyStartX,
      facing: 1,
      scale: 1.06,
      maxHp: Math.max(250, partnerDef.stats.maxHp),
      armor: partnerDef.stats.armor,
      magicArmor: partnerDef.stats.magicArmor,
      maxGuardHp: 100,
      palette: partnerDef.palette,
      dodgeChance: 0,
      blockChance: 0,
    });
    ally.y = this.player?.y ?? this.aodawaFloorY(allyStartX);
    this.coopAlly = ally;
    this.fighterLayer.addChild(ally.renderer.container);

    client.setCombatListeners({
      onGuestState: (pkt) => this.coopCombat.onReceiveGuestState(pkt),
      onHostSnapshot: (pkt) => this.coopCombat.onReceiveHostSnapshot(pkt),
      onCombatEnd: (pkt) => this.handleCoopRemoteCombatEnd(pkt),
    });

    this.pushEvent('wave', `CO-OP LAN · ${this.coopCombat.role === 'host' ? 'CHỦ ĐỘI' : 'ĐỒNG ĐỘI'} — ${partnerMember.name}`);
    this.emitHud(true);
  }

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

  private getEnemyAttackTargets(): Fighter[] {
    if (this.coopCombat?.isHostActive() && this.coopAlly && !this.coopCombat.partnerDowned) {
      return [this.player, this.coopAlly];
    }
    return [this.player];
  }

  private animateSyncedFighter(f: Fighter, dt: number): void {
    const rawTargetPose = evaluateTargetPose(
      f.state,
      f.stateTime,
      Math.max(0.2, f.stateDuration || 0.6),
      f.animClock,
      f.vy,
      f.stance,
      f.stance === 'chind' && this.sakuraPetals.length > 0,
      false,
      !f.isPlayer && !f.isDummy && f.archetype !== 'duelist' ? f.archetype : undefined,
      f.dodgeDir,
      f.dodgeStyle
    );
    const targetPose =
      f.state === 'dodge' || f.state === 'death'
        ? rawTargetPose
        : applyOrganicMotion(rawTargetPose, f.vx, f.vy, f.landSquash, f.facing);
    f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-18 * Math.min(dt, 0.05)));
    f.joints = computeSkeleton(f.x, f.y, f.facing, f.pose, f.scale, {
      hasDualKatanas: f.hasDualKatanas,
      hasSingleDagger: f.hasSingleDagger,
      hasLongsword: f.hasLongsword,
      hasSingleKatana: f.stance === 'kazetsu',
      bladeLengthMult: 0.94,
      bladeCurvature: 6.2,
    });
    this.updateScarf(f, dt);
    this.renderFighterFrame(f);
  }

  private getNonPvpSoulsMult(): number {
    if (this.mode === 'pvp_local') return 1;
    const coopMult = this.coopCombat?.active ? COOP_COMBAT_CONFIG.soulsBonusMult : 1;
    return PVE_BALANCE.nonPvpSoulsMult * coopMult;
  }

  private tryAwardCoopEmeraldDrop(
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

  private getEnemyAiTarget(e: Fighter, dt = 0): Fighter {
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

  private handleCoopOrSoloPlayerDeath(): void {
    if (!this.player) return;
    if (this.coopCombat?.active) {
      if (this.coopCombat.isHostActive()) {
        const res = this.coopCombat.tryEnterDownedState('self');
        if (res === 'downed') {
          this.player.hp = 1;
          this.player.state = 'stunned';
          this.player.vx = 0;
          this.vfx.spawnFloatingText(this.player.x, this.player.y - 126, 'GỤC NGÃ! CHỜ ĐỒNG ĐỘI HỒI SINH!', 0xf59e0b, 20);
          this.emitHud(true);
          return;
        }
        this.emitCoopCombatEndIfHost('defeat', 0, 'Cả 2 chiến binh đều gục ngã!');
      } else {
        this.player.hp = 1;
        this.player.state = 'stunned';
        this.emitHud(true);
        return;
      }
    }
    this.player.state = 'death';
    this.phase = 'gameover';
    this.slowMoTimer = 0.45;
    sound.stopAllSkillAudio(0.12);
    this.syncBgmScene();
    this.emitHud(true);
  }

  private emitCoopCombatEndIfHost(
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
      this.pushEvent('wave', `CO-OP CHIẾN THẮNG! +${soulsEarned} SOULS${emNote} · ${bonusText}`);
    }
  }

  private handleCoopRemoteCombatEnd(pkt: CoopCombatEndPacket): void {
    if (!this.coopCombat?.isGuestActive() || pkt.sessionId !== this.coopCombat.sessionId) return;
    if (pkt.outcome === 'victory') {
      this.souls += Math.max(0, Math.round(pkt.soulsEarned));
      const bonusEmeralds = Math.max(0, Math.round(pkt.emeraldsEarned ?? 0));
      if (bonusEmeralds > 0) {
        this.emeralds += bonusEmeralds;
        this.pushEvent('gear', `◆ RƠI THÊM +${bonusEmeralds} NGỌC LỤC BẢO (CO-OP)!`);
      }
      this.persistSave();
      this.paused = true;
      const emNote = bonusEmeralds > 0 ? ` · +${bonusEmeralds} Ngọc Lục Bảo` : '';
      this.pushEvent('wave', `CO-OP CHIẾN THẮNG! +${pkt.soulsEarned} SOULS${emNote} · ${pkt.bonusText}`);
      sound.stopAllSkillAudio(0.12);
    } else {
      this.phase = 'gameover';
      this.slowMoTimer = 0.45;
      sound.stopAllSkillAudio(0.12);
      this.syncBgmScene();
    }
    this.stopCoopSession(false);
    this.emitHud(true);
  }

  private stepCoopSync(dt: number, draw: boolean): void {
    if (!this.coopCombat?.active || !this.player || !this.coopAlly || this.phase !== 'playing') return;
    this.coopCombat.tickConnectionWatchdog(dt);

    if (this.coopCombat.isHostActive()) {
      const guestPkt = this.coopCombat.consumeGuestState();
      if (guestPkt) {
        this.coopCombat.interpolateActor(this.coopAlly, guestPkt.actor, dt, false);
        for (const hr of guestPkt.hits) {
          const enemy = this.enemies.find((en) => en.id === hr.enemyId && !en.killed && en.state !== 'death');
          if (!enemy) continue;
          const dmg = Math.max(1, Math.round(hr.dmg));
          this.subtractFighterHp(enemy, dmg);
          enemy.guardHp = Math.max(0, enemy.guardHp - hr.guardDmg);
          enemy.flashTimer = 0.12;
          if (!enemy.isBoss && Math.abs(hr.knockbackX) > 20) enemy.vx = hr.knockbackX;
          if (!enemy.isBoss && hr.knockbackY < -80) enemy.vy = hr.knockbackY;
          this.coopCombat.markEnemyHitBySlot(enemy.id, 'guest', hr.guardDmg >= 20);
          this.vfx.spawnFloatingText(enemy.x, enemy.y - 104, `${hr.label ?? 'ĐỒNG ĐỘI'} -${dmg}`, hr.color ?? 0x34d399, 17);
          if (enemy.hp <= 0 && !enemy.isDummy) {
            this.handleEnemyKilled(this.coopAlly, enemy, hr.knockbackX >= 0 ? 1 : -1);
          }
        }
      }

      const rev = this.coopCombat.stepReviveAndBleedout(
        dt,
        { x: this.player.x, y: this.player.y },
        { x: this.coopAlly.x, y: this.coopAlly.y },
        this.coopKeyFDown,
        Boolean(guestPkt?.actor.revivingPartner)
      );
      if (rev.selfRevived) {
        this.player.hp = Math.max(1, Math.round(this.player.maxHp * COOP_COMBAT_CONFIG.reviveHpRatio));
        this.player.invincibleTimer = Math.max(this.player.invincibleTimer, COOP_COMBAT_CONFIG.reviveInvulnSec);
        this.player.state = 'idle';
        this.vfx.spawnAuraRing(this.player.x, this.player.y - 40, 0x34d399, 120);
        this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, 'ĐÃ HỒI SINH!', 0x34d399, 22);
      }
      if (rev.partnerRevived) {
        this.coopAlly.hp = Math.max(1, Math.round(this.coopAlly.maxHp * COOP_COMBAT_CONFIG.reviveHpRatio));
        this.vfx.spawnAuraRing(this.coopAlly.x, this.coopAlly.y - 40, 0x34d399, 120);
        this.vfx.spawnFloatingText(this.coopAlly.x, this.coopAlly.y - 122, 'ĐÃ CỨU ĐỒNG ĐỘI!', 0x34d399, 22);
      }
      if (rev.bothDead) {
        this.emitCoopCombatEndIfHost('defeat', 0, 'Cả 2 đã kiệt sức!');
        this.player.state = 'death';
        this.phase = 'gameover';
        sound.stopAllSkillAudio(0.12);
        this.emitHud(true);
        return;
      }

      if (this.coopCombat.shouldSendHostSnapshot(dt) && this.coopClient) {
        const enemiesNet: CoopEnemyNetState[] = this.enemies
          .filter((en) => !en.killed && en.state !== 'death' && !en.isDummy)
          .slice(0, 24)
          .map((en) => ({
            id: en.id,
            archetype: en.archetype,
            name: en.name,
            isBoss: en.isBoss,
            scale: en.scale,
            x: Math.round(en.x),
            y: Math.round(en.y),
            vx: Math.round(en.vx),
            vy: Math.round(en.vy),
            facing: en.facing,
            state: en.state,
            stateTime: Number(en.stateTime.toFixed(2)),
            hp: Math.round(en.hp),
            maxHp: Math.round(en.maxHp),
            guardHp: Math.round(en.guardHp),
            maxGuardHp: Math.round(en.maxGuardHp),
            flash: en.flashTimer > 0,
            telegraph: en.telegraphTimer > 0 ? Math.min(1, en.telegraphTimer / Math.max(0.16, en.telegraphMax)) : 0,
            palette: {
              primary: en.palette.core,
              secondary: en.palette.glow,
              accent: en.palette.outline,
              eye: en.palette.eye,
            },
          }));
        const snap: CoopHostSnapshotPacket = {
          sessionId: this.coopCombat.sessionId,
          seq: this.coopCombat.nextHostSeq(),
          phase: 'playing',
          wave: this.wave,
          host: {
            x: Math.round(this.player.x),
            y: Math.round(this.player.y),
            vx: Math.round(this.player.vx),
            vy: Math.round(this.player.vy),
            facing: this.player.facing,
            state: this.player.state,
            stateTime: Number(this.player.stateTime.toFixed(2)),
            hp: Math.round(this.player.hp),
            maxHp: Math.round(this.player.maxHp),
            shield: Math.round(this.playerShield),
            downed: this.coopCombat.selfDowned,
            bleedoutLeft: this.coopCombat.selfBleedoutLeft,
            revivingPartner: this.coopCombat.revivingPartner,
            reviveProgress: this.coopCombat.reviveProgress,
            flash: this.player.flashTimer > 0,
          },
          guestAuth: {
            hp: Math.round(this.coopAlly.hp),
            maxHp: Math.round(this.coopAlly.maxHp),
            downed: this.coopCombat.partnerDowned,
            bleedoutLeft: this.coopCombat.partnerBleedoutLeft,
            reviveProgress: this.coopCombat.reviveProgress,
            flash: this.coopCombat.guestPendingFlash,
            knockbackVx: this.coopCombat.guestPendingKnockVx || undefined,
            knockbackVy: this.coopCombat.guestPendingKnockVy || undefined,
          },
          enemies: enemiesNet,
          hazardAlert: this.mapPhysics.getHudAlert(),
        };
        this.coopCombat.guestPendingFlash = false;
        this.coopCombat.guestPendingKnockVx = 0;
        this.coopCombat.guestPendingKnockVy = 0;
        this.coopClient.sendHostSnapshot(snap);
      }
    } else if (this.coopCombat.isGuestActive()) {
      const snap = this.coopCombat.consumeHostSnapshot();
      if (snap) {
        this.wave = snap.wave;
        this.coopCombat.interpolateActor(this.coopAlly, snap.host, dt);
        this.coopCombat.partnerDowned = snap.host.downed;
        this.coopCombat.partnerBleedoutLeft = snap.host.bleedoutLeft;
        this.coopCombat.selfDowned = snap.guestAuth.downed;
        this.coopCombat.selfBleedoutLeft = snap.guestAuth.bleedoutLeft;
        this.coopCombat.reviveProgress = snap.guestAuth.reviveProgress;
        if (snap.guestAuth.downed) {
          this.player.hp = 1;
          this.player.state = 'stunned';
        } else if (snap.guestAuth.hp > 0) {
          this.player.hp = Math.min(this.player.maxHp, snap.guestAuth.hp);
        }
        if (snap.guestAuth.flash) this.player.flashTimer = Math.max(this.player.flashTimer, 0.12);
        this.reconcileGuestEnemies(snap.enemies, dt);
      }

      if (this.coopCombat.shouldSendGuestState(dt) && this.coopClient) {
        const pkt: CoopGuestStatePacket = {
          sessionId: this.coopCombat.sessionId,
          seq: this.coopCombat.nextGuestSeq(),
          actor: {
            x: Math.round(this.player.x),
            y: Math.round(this.player.y),
            vx: Math.round(this.player.vx),
            vy: Math.round(this.player.vy),
            facing: this.player.facing,
            state: this.player.state,
            stateTime: Number(this.player.stateTime.toFixed(2)),
            hp: Math.round(this.player.hp),
            maxHp: Math.round(this.player.maxHp),
            shield: Math.round(this.playerShield),
            downed: this.coopCombat.selfDowned,
            bleedoutLeft: this.coopCombat.selfBleedoutLeft,
            revivingPartner: this.coopKeyFDown,
            reviveProgress: this.coopCombat.reviveProgress,
            flash: this.player.flashTimer > 0,
          },
          hits: this.coopCombat.flushGuestHits(),
        };
        this.coopClient.sendGuestState(pkt);
      }
    }

    if (draw) {
      this.coopAlly.animClock += dt;
      this.animateSyncedFighter(this.coopAlly, dt);
      this.coopCombat.renderOverlay(
        { x: this.player.x, y: this.player.y },
        { x: this.coopAlly.x, y: this.coopAlly.y, hp: this.coopAlly.hp, maxHp: this.coopAlly.maxHp }
      );
    }
  }

  private reconcileGuestEnemies(list: CoopEnemyNetState[], dt: number): void {
    const aliveIds = new Set<number>();
    for (const net of list) {
      aliveIds.add(net.id);
      let existing = this.enemies.find((en) => en.id === net.id);
      if (!existing) {
        existing = this.createFighter({
          isPlayer: false,
          isBoss: net.isBoss,
          isDummy: false,
          archetype: net.archetype as EnemyArchetype,
          stance: 'ronin',
          hasDualKatanas: net.isBoss || net.archetype === 'assassin',
          hasSingleDagger: false,
          hasLongsword: net.archetype === 'shield' || net.archetype === 'striker',
          hasRevolver: false,
          hasMagicStaff: net.archetype === 'ranger' || net.archetype === 'boss_vexa',
          name: net.name,
          x: net.x,
          facing: net.facing,
          scale: net.scale,
          maxHp: net.maxHp,
          armor: 10,
          magicArmor: 10,
          maxGuardHp: net.maxGuardHp,
          palette: {
            core: net.palette.primary,
            outline: net.palette.accent,
            glow: net.palette.secondary,
            slashOuter: net.palette.accent,
            slashMid: net.palette.secondary,
            slashCore: 0xffffff,
            eye: net.palette.eye,
            aura: net.palette.accent,
            bladeEdge: net.palette.accent,
            bladeHilt: net.palette.primary,
          },
          dodgeChance: 0,
          blockChance: 0,
        });
        existing.id = net.id;
        existing.y = net.y;
        this.enemies.push(existing);
        this.fighterLayer.addChild(existing.renderer.container);
      }
      this.coopCombat.interpolateActor(existing, net, dt);
      existing.guardHp = net.guardHp;
      existing.maxGuardHp = net.maxGuardHp;
      if (net.telegraph > 0) existing.telegraphTimer = Math.max(0.05, net.telegraph * Math.max(0.2, existing.telegraphMax));
      else existing.telegraphTimer = 0;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (!aliveIds.has(en.id)) {
        this.enemyTraits.removeEnemy(en.id, en.renderer.container);
        this.fighterLayer.removeChild(en.renderer.container);
        this.enemies.splice(i, 1);
      }
    }
  }

  public restartGame(): void {
    sound.stopAllSkillAudio(0.06);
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
        this.expansionVictory)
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
    const available = getInventoryForHero(this.inventory, this.heroLoadouts, characterId);
    const clean = sanitizeLoadoutForInventory(nextLoadout, available);
    this.heroLoadouts = {
      ...this.heroLoadouts,
      [characterId]: clean,
    };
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
    const item = GEAR_BY_ID[itemId];
    if (!item || item.rarity === 'rainbow' || this.souls < item.buyCost) return false;
    this.souls -= item.buyCost;
    this.inventory = {
      gear: {
        ...this.inventory.gear,
        [itemId]: (this.inventory.gear[itemId] ?? 0) + 1,
      },
      runes: { ...this.inventory.runes },
    };
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return true;
  }

  public buyShopRune(runeId: string): boolean {
    const rune = RUNE_BY_ID[runeId];
    if (!rune || this.souls < rune.buyCost) return false;
    this.souls -= rune.buyCost;
    this.inventory = {
      gear: { ...this.inventory.gear },
      runes: {
        ...this.inventory.runes,
        [runeId]: (this.inventory.runes[runeId] ?? 0) + 1,
      },
    };
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return true;
  }

  public refreshShopRotation(): boolean {
    if (this.souls < SHOP_REFRESH_COST) return false;
    this.souls -= SHOP_REFRESH_COST;
    this.shopRotation = generateShopRotation(this.shopRotation.refreshCount + 1);
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return true;
  }

  public rollGacha(count: 1 | 10): GachaPullResult[] | null {
    const cost = count === 10 ? GACHA_TEN_COST : GACHA_SINGLE_COST;
    if (this.souls < cost) return null;
    this.souls -= cost;
    const { results, nextPity, nextInventory } = performGachaPulls(
      count,
      this.gachaPity,
      this.inventory
    );
    this.gachaPity = nextPity;
    this.inventory = nextInventory;
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return results;
  }

  public recruitHero(count: 1 | 10 = 1): HeroRecruitPullResult[] | null {
    const cost = count === 10 ? HERO_RECRUIT_TEN_COST : HERO_RECRUIT_SINGLE_COST;
    if (this.souls < cost) return null;
    this.souls -= cost;

    const {
      results,
      nextLevels,
      nextCopies,
      nextShards,
      nextPity,
      totalSoulsOverflow,
      totalEmeraldsGained,
    } = rollHeroRecruitBatch(
      CHARACTER_LIST,
      this.heroLevels,
      this.heroCopies,
      this.heroShards,
      this.heroGachaPity,
      count
    );
    this.heroLevels = nextLevels;
    this.heroCopies = nextCopies;
    this.heroShards = nextShards;
    this.heroGachaPity = nextPity;
    if (totalEmeraldsGained > 0) {
      this.emeralds += totalEmeraldsGained;
    }
    if (totalSoulsOverflow > 0) {
      this.souls += totalSoulsOverflow;
    }
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return results;
  }

  public rollEmeraldGacha(count: 1 | 10 = 1): EmeraldGachaPullResult[] | null {
    const cost = count === 10 ? EMERALD_GACHA_TEN_COST : EMERALD_GACHA_SINGLE_COST;
    if (this.souls < cost) return null;
    this.souls -= cost;

    const { results, nextPity, totalEmeralds } = rollEmeraldGachaBatch(
      this.emeraldGachaPity,
      count
    );
    this.emeraldGachaPity = nextPity;
    this.emeralds += totalEmeralds;
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return results;
  }

  public buyHeroDirect(heroId: CharacterId): boolean {
    const def = CHARACTER_DEFINITIONS[heroId];
    if (!def || !def.playable) return false;
    const price = getHeroDirectBuyPrice(def.tier);
    if (price === null) return false; // S+ and SS are Gacha/Shard-only, C is starter
    const owned = isHeroOwned(heroId, this.heroLevels, this.heroCopies, def.tier);
    const curLv = owned ? getHeroLevel(heroId, this.heroLevels) : 0;
    const spareCopies = this.heroCopies[heroId] ?? 0;
    const copiesNeededToMax = Math.max(0, MAX_HERO_LEVEL - Math.max(1, curLv));
    if (owned && (curLv >= MAX_HERO_LEVEL || spareCopies >= copiesNeededToMax)) {
      return false;
    }
    if (this.souls < price) return false;

    this.souls -= price;
    const nextLevels = { ...this.heroLevels };
    const nextCopies = { ...this.heroCopies };
    grantFullHeroCopy(def, nextLevels, nextCopies);
    this.heroLevels = nextLevels;
    this.heroCopies = nextCopies;
    sound.playSwordSummon();
    this.persistSave();
    this.emitHud(true);
    return true;
  }

  public fuseHeroShards(heroId: CharacterId): {
    ok: boolean;
    isNew?: boolean;
    addedSpareCopy?: boolean;
    soulsOverflow?: number;
  } {
    const def = CHARACTER_DEFINITIONS[heroId];
    if (!def || !def.playable) return { ok: false };
    const curShards = this.heroShards[heroId] ?? 0;
    if (curShards < SHARDS_PER_HERO) return { ok: false };

    const nextShards = { ...this.heroShards };
    const rem = curShards - SHARDS_PER_HERO;
    if (rem > 0) nextShards[heroId] = rem;
    else delete nextShards[heroId];

    const nextLevels = { ...this.heroLevels };
    const nextCopies = { ...this.heroCopies };
    const grant = grantFullHeroCopy(def, nextLevels, nextCopies);
    this.heroShards = nextShards;
    this.heroLevels = nextLevels;
    this.heroCopies = nextCopies;
    if (grant.soulsOverflow > 0) {
      this.souls += grant.soulsOverflow;
    }
    sound.playSwordSummon();
    this.persistSave();
    this.emitHud(true);
    return {
      ok: true,
      isNew: grant.isNew,
      addedSpareCopy: grant.addedSpareCopy,
      soulsOverflow: grant.soulsOverflow,
    };
  }

  public upgradeHeroLevel(heroId: CharacterId): boolean {
    const def = CHARACTER_DEFINITIONS[heroId];
    if (!def || !def.playable) return false;
    if (!isHeroOwned(heroId, this.heroLevels, this.heroCopies, def.tier)) return false;
    const curLv = Math.max(1, getHeroLevel(heroId, this.heroLevels));
    if (curLv >= MAX_HERO_LEVEL) return false;

    const cost = getHeroUpgradeCost(heroId, curLv);
    if (!cost) return false;
    const spareCopies = this.heroCopies[heroId] ?? 0;
    if (spareCopies < cost.copiesRequired || this.emeralds < cost.emeraldsRequired) return false;

    const nextCopies = { ...this.heroCopies };
    const remCopies = spareCopies - cost.copiesRequired;
    if (remCopies > 0) nextCopies[heroId] = remCopies;
    else delete nextCopies[heroId];

    this.emeralds -= cost.emeraldsRequired;
    this.heroCopies = nextCopies;
    this.heroLevels = {
      ...this.heroLevels,
      [heroId]: curLv + 1,
    };

    if (heroId === this.characterId && this.mode !== 'pvp_local') {
      this.recomputePlayerStats(true);
      if (this.player) {
        this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0x34d399, 175);
      }
    }
    sound.playSwordSummon();
    this.persistSave();
    this.pushEvent('gear', `${def.name} ĐỘT PHÁ CẤP ${curLv + 1}/5!`);
    this.emitHud(true);
    return true;
  }

  public salvageGear(itemId: string, qty = 1): number {
    const unitValue = getGearSalvageValue(itemId);
    if (!unitValue) return 0;
    const owned = this.inventory.gear[itemId] ?? 0;
    if (owned <= 0) return 0;
    const minKeep = getEquippedCountsAcrossLoadouts(this.heroLoadouts).gear.get(itemId) ?? 0;
    const maxSalvage = Math.max(0, owned - minKeep);
    const actual = Math.min(Math.max(1, qty), maxSalvage);
    if (actual <= 0) return 0;
    const refund = actual * unitValue;
    const nextGear = { ...this.inventory.gear };
    nextGear[itemId] = owned - actual;
    if (nextGear[itemId] <= 0) delete nextGear[itemId];
    this.inventory = { gear: nextGear, runes: { ...this.inventory.runes } };
    this.souls += refund;
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return refund;
  }

  public salvageRune(runeId: string, qty = 1): number {
    const owned = this.inventory.runes[runeId] ?? 0;
    if (owned <= 0) return 0;
    const minKeep = getEquippedCountsAcrossLoadouts(this.heroLoadouts).runes.get(runeId) ?? 0;
    const maxSalvage = Math.max(0, owned - minKeep);
    const actual = Math.min(Math.max(1, qty), maxSalvage);
    if (actual <= 0) return 0;
    const refund = actual * getRuneSalvageValue(runeId);
    const nextRunes = { ...this.inventory.runes };
    nextRunes[runeId] = owned - actual;
    if (nextRunes[runeId] <= 0) delete nextRunes[runeId];
    this.inventory = { gear: { ...this.inventory.gear }, runes: nextRunes };
    this.souls += refund;
    sound.playUiClick();
    this.persistSave();
    this.emitHud(true);
    return refund;
  }

  public bulkSalvageExtras(): { soulsGained: number; itemsSalvaged: number } {
    const res = bulkSalvageExtraLowRarity(this.inventory, this.heroLoadouts);
    if (res.itemsSalvaged > 0) {
      this.inventory = res.nextInventory;
      this.souls += res.soulsGained;
      sound.playUiClick();
      this.persistSave();
      this.emitHud(true);
    }
    return { soulsGained: res.soulsGained, itemsSalvaged: res.itemsSalvaged };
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
        healLivingFighter(this.player, Math.max(25, diff));
      } else {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp);
      }
    }
  }

  private refreshOpeningShield(): void {
    if (!this.player || this.stats.openingShieldPct <= 0) {
      this.playerShield = 0;
      this.playerMaxShield = 0;
      return;
    }
    const amt = Math.round(this.player.maxHp * this.stats.openingShieldPct);
    this.playerShield = amt;
    this.playerMaxShield = amt;
  }

  private absorbPlayerDamageWithShield(dmg: number): number {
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
    dmg = this.moutte.absorb(dmg);
    if (this.playerShield <= 0 || dmg <= 0) return dmg;
    const absorbed = Math.min(this.playerShield, dmg);
    this.playerShield -= absorbed;
    const leftover = dmg - absorbed;
    if (this.player && absorbed > 0) {
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, `KHIÊN -${absorbed}`, 0x38bdf8, 16);
    }
    return leftover;
  }

  private applySkillHpCost(): void {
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

  private clearProjectiles(): void {
    sound.stopAllSkillAudio(0.07);
    this.flyingSwords = [];
    this.thrownDaggers = [];
    this.triangleDaggers = [];
    this.bullets = [];
    this.tossedCoins = [];
    this.sakuraPetals = [];
    this.chindSubstituteTimer = 0;
    this.fireWaves = [];
    this.magicPouches = [];
    this.stormStrikes = [];
    this.aetherBeamTimer = 0;
    this.aetherBeamTickAcc = 0;
    this.aetherBeamHitIds.clear();
    this.aetherBeamBurstDone = false;
    this.aetherStormTimer = 0;
    this.aetherStormStrikeAcc = 0;
    this.aetherStormCloudAlpha = 0;
    this.alkoneDaggersCollected = 0;
    this.alkonePrimedStabTimer = 0;
    this.alkoneEyeFlashTimer = 0;
    this.alkoneBasicStrikes = 0;
    this.alkoneOverheatPending = false;
    this.alkoneBlinkCooldown = 0;
    this.roninConnected = false;
    this.roninDmgResistTimer = 0;
    this.roninSwordIntent = 0;
    this.roninAimingQTimer = 0;
    this.roninQSwordsFired = false;
    this.roninQAimTarget = null;
    this.roninQPostFireTimer = 0;
    this.roninSpeedBoostTimer = 0;
    this.alkoneBloodEdgeTimer = 0;
    this.denraiFocusTimer = 0;
    this.denraiRetreatAcc = 0;
    this.alkoneBloodRageTimer = 0;
    this.alkoneBloodRageElapsed = 0;
    this.alkoneRageStacks = 0;
    this.denraiAmmo = this.denraiMaxAmmo;
    this.denraiReloadTimer = 0;
    this.denraiStealthTimer = 0;
    this.denraiHatGlintTimer = 0;
    this.highNoonSunsetAlpha = 0;
    this.highNoonDiagonalSlash = 0;
    this.camTilt = 0;
    this.targetCamTilt = 0;
    this.chindAimTimer = 0;
    this.chindFireChainTimer = 0;
    this.chindSubstituteTimer = 0;
    this.chindGrabCooldown = 0;
    this.chindGrabbedEnemy = null;
    this.chindLobbyAutoFireE = false;
    this.chindPetalSlashPendingRetreat = false;
    this.chindPetalSlashHitAny = false;
    this.chindBlossomDash = null;
    this.chindPetalRecallActive = false;
    this.takayo.reset();
    this.oceanor.reset();
    this.huyiyang.reset();
    this.cinematicMotion.reset();
    this.denraiAimHoldTimer = 0;
    this.kensei.reset();
    this.moutte.reset();
    this.sonLam.reset();
    this.setAodawaTerrain([], true);
    this.sonLamGraphics.clear();
    this.chronos.reset(this.player?.x ?? ARENA_CENTER_X, this.arena.groundY, this.stats.maxHp);
    this.nagozae.reset();
    this.zhiming.reset(this.player?.x ?? ARENA_CENTER_X, this.arena.groundY);
    this.tfuneon.reset();
    this.veldris.reset();
    this.veldrisAimHoldTimer = 0;
    this.kohano.reset();
    this.kohanoBleedTargets.clear();
    this.enader.reset();
    this.takiiro.reset();
    this.centone.reset();
    this.pendingCentoneDetonate = null;
    if (this.player) this.player.boeshokoCharge = 0;
    this.clearPvpDecoys();
    this.arena.setOverrideScene(null);
    this.chindMarks.reset();
  }

  private getCharacterStance(): CharacterId {
    return this.characterId;
  }

  private environmentStatusPills(): ReturnType<typeof buildHeroStatusPills> {
    const pills: ReturnType<typeof buildHeroStatusPills> = [];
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
  private hazardDamageMultiplier(): number {
    if (!this.hasTactic('a_1')) return 1;
    return this.player.hp < this.player.maxHp * 0.4 && this.hasTactic('a_2b') ? 0.75 : 0.9;
  }

  private updateNaturalHazards(dt: number): void {
    if (this.mode === 'training' || this.mode === 'duel' || this.mode === 'pvp_local') return;
    if (this.player.hp <= 0 || this.player.state === 'death') return;
    const tick = this.terrain.natural.update(dt, this.player);
    // Two-way hazard: enemies lured or knocked into active natural hazard zones also suffer penalties
    const enemyHits = this.terrain.natural.collectEnemyZoneHits(this.enemies);
    if (enemyHits) {
      for (const eid of enemyHits.enemyIds) {
        const enemy = this.enemies.find((en) => en.id === eid && !en.killed && en.state !== 'death');
        if (!enemy) continue;
        if (enemyHits.kind === 'blight') {
          const dmg = Math.max(8, Math.round(enemy.maxHp * (enemy.isBoss ? 0.03 : 0.09)));
          this.subtractFighterHp(enemy, dmg);
          this.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `ĐỘC KHÍ -${dmg}`, 0x4ade80, 15);
          if (enemy.hp <= 0 && !enemy.isDummy) this.handleEnemyKilled(this.player, enemy, enemy.facing);
        } else if (enemyHits.kind === 'corrosion') {
          enemy.guardHp = Math.max(0, enemy.guardHp - (enemy.isBoss ? 25 : 40));
          this.vfx.spawnFloatingText(enemy.x, enemy.y - 102, 'ĂN MÒN!', 0xfbbf24, 15);
        } else {
          enemy.slowTimer = Math.max(enemy.slowTimer, 3.5);
          enemy.combatWeakenTimer = Math.max(enemy.combatWeakenTimer, 3.5);
          this.vfx.spawnFloatingText(enemy.x, enemy.y - 102, 'SUY YẾU!', 0xc084fc, 15);
        }
      }
    }
    if (this.isDenraiStealthed(this.player)) return;
    const drain = tick.energy * (this.hasTactic('a_2a') ? 0.7 : 1);
    this.energy = Math.max(0, this.energy - drain);
    if (this.characterId === 'mujinkafu') this.mujinkafu.mana = Math.max(0, this.mujinkafu.mana - drain);
    if (tick.hpRatio <= 0) return;
    this.clearChindPetalsOnHit();
    const damage = this.player.maxHp * tick.hpRatio * this.hazardDamageMultiplier() *
      ((this.player.combatResolveTimer ?? 0) > 0 ? COMBAT_RESOLVE.damageMultiplier : 1);
    this.player.hp = Math.max(0, this.player.hp - damage);
    if (this.player.hp <= 0) {
      this.player.currentAttack = null;
      this.player.state = 'death';
      this.player.stateTime = 0;
      this.phase = 'gameover';
      this.slowMoTimer = 0.45;
      sound.stopAllSkillAudio(0.12);
      this.pushEvent('ko', 'GỤC NGÃ TRONG ĐỘC KHÍ!');
      this.syncBgmScene();
      this.emitHud(true);
    }
  }

  private getEffectivePlayerArmor(): number {
    const base =
      this.stats.armor +
      this.relicMods.bonusArmor +
      (this.characterId === 'takayo' ? this.takayo.getBonusArmor() : 0);
    const tfBonus = this.characterId === 'tfuneon' ? Math.round(base * this.tfuneon.getBonusArmorPct()) : 0;
    const toxicDefMult =
      this.player && this.hazardManager.isActive() && this.hazardManager.isEntityInsideToxicCloud(this.player.x, this.player.y)
        ? 1 - BALANCE_RULES.toxicTankDefPenalty
        : 1;
    return (base + tfBonus) * (this.terrain.natural.active('corrosion') ? NATURAL_HAZARDS.armorMultiplier : 1) * toxicDefMult;
  }

  private getEffectivePlayerMagicArmor(): number {
    return (
      this.stats.magicArmor +
      this.relicMods.bonusMagicArmor +
      (this.characterId === 'takayo' ? this.takayo.getBonusMagicArmor() : 0)
    ) * (this.terrain.natural.active('corrosion') ? NATURAL_HAZARDS.armorMultiplier : 1);
  }

  private isTakayoRobot(f: Fighter): boolean {
    if (f.stance !== 'takayo') return false;
    if (f.isPlayer) return this.takayo.isRobotActive();
    if (this.mode === 'pvp_local') return f.takayoRemoteRobot ?? Boolean(this.pvpSync.opponentMeta.takayoRobot);
    return f.archetype === 'duelist' && this.duelAi.newHeroes.isTakayoRobot();
  }

  private subtractFighterHp(target: Fighter, damage: number): void {
    if (this.isDenraiStealthed(target)) return;
    if (this.mode === 'duel' && !target.isPlayer && target.stance === 'moutte') damage = this.duelMoutte.absorb(damage);
    const remaining = target.hp - damage;
    // The local PvP defender applies armor and shield before confirming a K.O.
    target.hp = this.mode === 'pvp_local' && !target.isPlayer ? remaining : Math.max(target.isDummy ? 1 : 0, remaining);
  }

  private mitigateRobotBonus(damage: number, target: Fighter, isPhysical: boolean): number {
    if (damage <= 0 || !this.isTakayoRobot(target)) return damage;
    const armor = isPhysical ? target.armor : target.magicArmor;
    const bonus = isPhysical ? TAKAYO_ROBOT_BONUS_ARMOR : TAKAYO_ROBOT_BONUS_MAGIC_ARMOR;
    return Math.max(1, Math.round(damage * (100 + armor) / (100 + armor + bonus)));
  }

  private activateCombatResolve(): void {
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

  private mitigateCombatResolveDamage(target: Fighter, damage: number): number {
    if ((target.combatResolveTimer ?? 0) <= 0 || damage <= 0) return damage;
    return Math.max(1, Math.round(damage * COMBAT_RESOLVE.damageMultiplier));
  }

  private isStageEnemy(f: Fighter): boolean {
    return isPveEnemy(f) && (this.mode === 'campaign' || Boolean(this.activeExpansionMap));
  }

  private isEnemyHardControlImmune(f: Fighter): boolean {
    return !f.isPlayer && !f.isDummy &&
      (f.archetype === 'slag_guard' || (f.archetype === 'chrono_warden' && this.isStageEnemy(f)));
  }

  private isFighterControlImmune(f: Fighter): boolean {
    return this.isTakayoRobot(f) || this.isDenraiStealthed(f) || (f.combatResolveTimer ?? 0) > 0;
  }

  private resistsHitReaction(f: Fighter): boolean {
    if (f.isPlayer && this.isPlayerTimeFrozen()) return true;
    if (this.isFighterControlImmune(f) || this.isEnemyHardControlImmune(f)) return true;
    // The LAN defender rolls once when it applies the confirmed hit.
    if (f.hp <= 0 || (!f.isPlayer && this.mode === 'pvp_local')) return false;
    if (f.isPlayer && this.characterId === 'kohano' && this.kohano.ultTimer > 0 &&
      battleRandom() < KOHANO_CONFIG.qCcResistBonus) return true;
    return hasCombatResolve(f.stance) && battleRandom() < COMBAT_RESOLVE.flinchResistance;
  }

  private clearFighterControl(f: Fighter): void {
    f.staggerTimer = f.slowTimer = f.electrifiedTimer = 0;
    f.aodawaSlamSlow = f.bossControlSlowTimer = 0;
    this.clearFighterHardControl(f);
  }

  private clearFighterHardControl(f: Fighter): void {
    f.stunTimer = f.impaleTimer = 0;
    if (f.hp > 0 && (f.state === 'stunned' || f.state === 'hit' || f.state === 'knockback' ||
      f.state === 'thrown' || f.state === 'grabbed' || f.state === 'impaled' || f.state === 'getup')) {
      f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      f.stateTime = 0;
      f.currentAttack = null;
      f.vx = f.vy = 0;
    }
  }

  private clearRobotDebuffs(f: Fighter): void {
    f.slowTimer = f.electrifiedTimer = f.atkDebuffTimer = f.physVulnTimer = f.combatWeakenTimer = 0;
    f.burnTimer = f.burnTickAcc = f.burnDps = f.poisonTimer = f.poisonTickAcc = f.poisonTickCount = 0;
    f.shockTimer = f.shockTickAcc = f.shockDps = 0;
    this.clearFighterControl(f);
    f.aodawaWeaken = 0;
    f.achikoBleed = undefined;
  }

  private isChindAberration(): boolean {
    return (
      this.characterId === 'chind' &&
      Boolean(this.player) &&
      this.player.hp > 0 &&
      this.player.hp / this.player.maxHp < 0.2
    );
  }

  private getEffectiveDamageMult(): number {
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

  private reflectGearDamage(hpDamage: number, source?: Fighter): void {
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

  private getEffectiveCooldownMult(): number {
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

  private getEffectiveDurationMult(): number {
    return this.isChindAberration() ? 1.05 : 1.0;
  }

  private setupLobbyStage(): void {
    this.clearFighters();
    this.clearProjectiles();
    this.vfx.clear();
    this.terrain.clear();
    this.mapPhysics.clear();
    this.arenaEnv?.clear();
    this.arena.setBattleWidth?.(DEFAULT_CLASSIC_WIDTH);
    this.arena.setFloorElevation?.(null, this.arenaTheme, false);
    this.entryPortal?.clear();
    this.squadAi?.clear();
    this.arena.setFlatFloorVisible(true);
    this.voidLives = 0;
    this.voidMaxLives = 0;
    this.playerCoyoteTimer = 0;
    this.playerJumpBufferTimer = 0;
    this.styleFinisher.reset('D');
    this.expedition.stop();
    this.finisherSigilGfx.clear();
    this.activeModifier = null;
    this.cursedMods = computeCursedBoonMods([]);
    this.playerDropThroughTimer = 0;
    this.kazetsu.reset();
    this.gnyx.reset(
      this.phase === 'lobby' ? LOBBY_PLAYER_X : ARENA_CENTER_X,
      this.arena.groundY,
      0
    );
    this.juraen.reset();
    this.mujinkafu.reset();
    this.takayo.reset();
    this.oceanor.reset();
    this.huyiyang.reset();
    this.kensei.reset();
    this.moutte.reset();
    this.sonLam.reset();
    this.setAodawaTerrain([], true);
    this.sonLamGraphics.clear();
    this.chronos.reset(LOBBY_PLAYER_X, this.arena.groundY, this.stats.maxHp);
    this.nagozae.reset();
    this.zhiming.reset(LOBBY_PLAYER_X, this.arena.groundY);
    this.veldris.reset();
    this.kohano.reset();
    this.kohanoBleedTargets.clear();
    this.enader.reset();
    this.takiiro.reset();
    this.centone.reset();
    this.pendingCentoneDetonate = null;
    if (this.player) this.player.boeshokoCharge = 0;
    this.clearPvpDecoys();
    this.arena.setOverrideScene(null);
    this.chindMarks.reset();
    this.hazards.clear();
    this.duelAi.clearAll();
    this.pendingRelicChoices = null;
    this.paused = false;
    this.hitstopTimer = 0;
    this.combatFeel.reset();
    this.slowMoTimer = 0;
    this.camTilt = 0;
    this.targetCamTilt = 0;
    this.world.rotation = 0;
    this.targetZoom = 1;
    this.chindAimTimer = 0;
    this.chindGrabbedEnemy = null;
    this.aetherStormTimer = 0;
    this.aetherBeamTimer = 0;
    this.alkoneBloodRageTimer = 0;
    this.denraiStealthTimer = 0;
    this.opponentGear = null;
    this.opponentGearDamageScale = 1.0;
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    const char = CHARACTER_DEFINITIONS[this.characterId];
    this.player = this.createFighter({
      isPlayer: true,
      isBoss: false,
      isDummy: false,
      stance: this.getCharacterStance(),
      hasDualKatanas: char.weaponStyle === 'dual_katana',
      hasSingleDagger: char.weaponStyle === 'throwing_daggers',
      hasLongsword: char.weaponStyle === 'longsword',
      hasRevolver: char.weaponStyle === 'revolver',
      hasMagicStaff: char.weaponStyle === 'magic_staff',
      name: char.name,
      x: LOBBY_PLAYER_X,
      facing: 1,
      scale: 1.12,
      maxHp: this.stats.maxHp,
      armor: this.stats.armor,
      magicArmor: this.stats.magicArmor,
      maxGuardHp: 100,
      palette: char.palette,
      dodgeChance: 0,
      blockChance: 0,
    });
    this.spawnEnemy('PREVIEW DUMMY', LOBBY_DUMMY_X, DUMMY_PALETTE, 9999, 1.06, false, 0, 0, 120, true);
    this.lobbyIdleTimer = 2;
    if (this.enemies[0]) {
      this.enemies[0].renderer.container.visible = false;
    }
    this.camX = LOBBY_PLAYER_X;
    this.camY = this.arena.groundY - 94;
    this.targetZoom = 1.04;
  }

  private resetRun(): void {
    this.clearFighters();
    this.clearProjectiles();
    this.vfx.clear();
    this.kazetsu.reset();
    this.gnyx.reset(
      this.phase === 'lobby' ? LOBBY_PLAYER_X : ARENA_CENTER_X,
      this.arena.groundY,
      0
    );
    this.juraen.reset();
    this.mujinkafu.reset();
    this.takayo.reset();
    this.oceanor.reset();
    this.huyiyang.reset();
    this.kensei.reset();
    this.moutte.reset();
    this.sonLam.reset();
    this.setAodawaTerrain([], true);
    this.sonLamGraphics.clear();
    this.chronos.reset(ARENA_CENTER_X, this.arena.groundY, this.stats.maxHp);
    this.nagozae.reset();
    this.zhiming.reset(ARENA_CENTER_X, this.arena.groundY);
    this.veldris.reset();
    this.kohano.reset();
    this.kohanoBleedTargets.clear();
    this.enader.reset();
    this.takiiro.reset();
    this.centone.reset();
    this.pendingCentoneDetonate = null;
    if (this.player) this.player.boeshokoCharge = 0;
    this.clearPvpDecoys();
    this.arena.setOverrideScene(null);
    this.chindMarks.reset();
    this.hazards.clear();
    this.duelAi.clearAll();

    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels),
      this.getHeroCircuit(this.characterId)
    );
    const char = CHARACTER_DEFINITIONS[this.characterId];

    this.energy = this.characterId === 'chind' ? 80 : this.mode === 'duel' || this.mode === 'pvp_local' ? 50 : 100;
    this.attackCooldown = 0;
    this.skillECooldown = 0;
    this.skillQCooldown = 0;
    this.dodgeCooldown = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.wave = 1;
    this.defeated = 0;
    this.waveClearDelay = 0;
    this.activeRelics = [];
    this.relicMods = computeRelicModifiers([]);
    this.pendingRelicChoices = null;
    this.pendingMutationChoices = null;
    this.mutationMods = computeMutationMods([]);
    this.mutationHitCount = 0;
    this.relicStormConduitCd = 0;
    this.bossRushKillsThisRun = 0;
    this.hitstopTimer = 0;
    this.combatFeel.reset();
    this.slowMoTimer = 0;
    this.shakeIntensity = 0;
    this.targetZoom = 1;
    this.activeModifier = null;
    this.cursedMods = computeCursedBoonMods([]);
    this.styleFinisher.reset('D');
    this.finisherSigilGfx.clear();
    this.playerDropThroughTimer = 0;

    this.player = this.createFighter({
      isPlayer: true,
      isBoss: false,
      isDummy: false,
      stance: this.getCharacterStance(),
      hasDualKatanas: char.weaponStyle === 'dual_katana',
      hasSingleDagger: char.weaponStyle === 'throwing_daggers',
      hasLongsword: char.weaponStyle === 'longsword',
      hasRevolver: char.weaponStyle === 'revolver',
      hasMagicStaff: char.weaponStyle === 'magic_staff',
      name: char.name,
      x: this.mode === 'duel' ? ARENA_CENTER_X - 240 : ARENA_CENTER_X,
      facing: 1,
      scale: 1.06,
      maxHp: this.mode === 'duel' ? Math.round(this.stats.maxHp * 3.2) : this.stats.maxHp,
      armor: this.stats.armor,
      magicArmor: this.stats.magicArmor,
      maxGuardHp: 100,
      palette: char.palette,
      dodgeChance: 0,
      blockChance: 0,
    });
    this.refreshOpeningShield();

    if (this.mode === 'expedition') {
      this.expedition.startNewRun();
      this.configureBattleArenaGeometry(this.arenaTheme, true);
      const expInitSeed = computeStageTerrainSeed(this.arenaTheme, 1);
      this.terrain.setupForTheme(this.arenaTheme, null, true, ARENA_CENTER_X, expInitSeed);
      this.syncArenaFloorAndVoidState(true);
      this.snapFighterToVoidRockIfNeeded(this.player);
      this.camX = ARENA_CENTER_X;
      return;
    } else {
      this.expedition.stop();
    }

    if (this.mode === 'duel') {
      this.terrain.clear();
      this.syncArenaFloorAndVoidState(true);
      this.duelAi.startNewMatch(this.duelOpponentId);
      this.spawnDuelOpponent();
      this.camX = ARENA_CENTER_X;
      return;
    }

    this.campaignVictory = null;
    this.expansionVictory = null;
    if (this.mode === 'campaign') {
      this.expedition.stop();
      const stageDef = getCampaignStageDefinition(this.campaignMapId, this.campaignStage);
      this.arenaTheme = this.campaignMapId;
      this.arena.setTheme(this.campaignMapId);
      this.configureBattleArenaGeometry(this.campaignMapId, true);
      this.activeModifier = stageDef.modifierId;
      const stageSeed = this.campaignCustomSeed ?? stageDef.defaultSeed;
      this.terrain.setupForTheme(this.campaignMapId, this.activeModifier, true, ARENA_CENTER_X, stageSeed);
      this.syncArenaFloorAndVoidState(true);
      const campCenter = (this.arena.arenaLeft + this.arena.arenaRight) * 0.5;
      this.mapPhysics.setup(
        this.campaignMapId,
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        campCenter
      );
      this.snapFighterToVoidRockIfNeeded(this.player);
      const spawns = buildCampaignStageSpawns(this.campaignMapId, this.campaignStage);
      for (const sp of spawns) {
        this.spawnEnemy(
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
      const spawnedBoss = this.enemies.find((e) => e.isBoss && e.state !== 'death');
      if (spawnedBoss) {
        this.opponentGear = generateBossLoadout(spawnedBoss.archetype, spawnedBoss.name, this.campaignStage);
        this.opponentGearDamageScale = 1.0;
      } else {
        this.opponentGear = null;
        this.opponentGearDamageScale = 1.0;
      }
      this.wave = this.campaignStage;
      this.squadAi?.clear();
      this.squadAi?.assignEliteToSquad(
        this.enemies,
        'campaign',
        this.campaignStage,
        this.runDifficulty === 'HARDCORE'
      );
      this.triggerPvEPortalEntry(this.campaignMapId, false);
      this.syncBgmScene();
      return;
    }

    const waveSeed = computeStageTerrainSeed(this.arenaTheme, 50 + Math.max(1, this.wave));
    this.terrain.setupForTheme(
      this.arenaTheme,
      this.activeModifier,
      this.isTerrainEnabled(),
      ARENA_CENTER_X,
      waveSeed
    );
    this.syncArenaFloorAndVoidState(true);
    if (this.mode === 'survival' || this.mode === 'boss_rush') {
      this.configureBattleArenaGeometry(this.arenaTheme, true);
      this.mapPhysics.setup(
        this.arenaTheme,
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        (this.arena.arenaLeft + this.arena.arenaRight) * 0.5
      );
    } else {
      this.configureBattleArenaGeometry(this.arenaTheme, false);
      this.mapPhysics.clear();
    }
    this.snapFighterToVoidRockIfNeeded(this.player);
    this.spawnModeWave(1);
    if (this.mode === 'survival' || this.mode === 'boss_rush') {
      this.squadAi?.clear();
      this.squadAi?.assignEliteToSquad(this.enemies, this.mode, 1, this.runDifficulty === 'HARDCORE');
      this.triggerPvEPortalEntry(this.arenaTheme, false);
    } else {
      this.entryPortal?.clear();
      this.squadAi?.clear();
      this.camX = ARENA_CENTER_X + 100;
    }
  }

  private triggerPvEPortalEntry(mapKey: string, isExpansion: boolean): void {
    if (!this.player || !this.entryPortal) return;
    if (this.mode === 'training' || this.mode === 'duel' || this.mode === 'pvp_local') return;
    const arenaLeft = isExpansion ? 0 : this.arena.arenaLeft;
    const arenaRight = isExpansion ? (this.activeExpansionMap?.worldWidth ?? 6600) : this.arena.arenaRight;
    const centerX = isExpansion ? arenaRight * 0.5 : (arenaLeft + arenaRight) * 0.5;
    const voidSafePos =
      mapKey === 'astral_void_spire' && this.terrain.isVoidFloatingMode()
        ? this.terrain.voidRocks.getSpawnSurfaceNear(centerX - 480)
        : null;
    const spawn = computePortalEntrySpawn({
      mapKey,
      centerX,
      arenaLeft,
      arenaRight,
      isExpansion,
      voidSafePos,
    });
    this.player.x = spawn.portalX;
    if (voidSafePos) this.player.y = voidSafePos.y;
    this.player.facing = 1;
    this.player.vx = 0;
    this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 0.9);
    let shiftIdx = 0;
    for (const e of this.enemies) {
      if (e.killed || e.state === 'death' || e.isDummy) continue;
      if (e.x < spawn.minEnemyX) {
        const targetX = Math.min(arenaRight - 140, spawn.minEnemyX + shiftIdx * 95);
        if (mapKey === 'astral_void_spire' && this.terrain.isVoidFloatingMode()) {
          const rock = this.terrain.voidRocks.getSpawnSurfaceNear(targetX);
          if (rock) {
            e.x = rock.x;
            e.y = rock.y;
          }
        } else {
          e.x = targetX;
        }
        shiftIdx++;
      }
      e.facing = e.x >= this.player.x ? -1 : 1;
    }
    const accent = isExpansion
      ? Number.parseInt((this.activeExpansionMap?.accentHex ?? '#a855f7').replace('#', ''), 16)
      : this.arena.getThemeMeta().floorLineColor;
    this.entryPortal.activate(mapKey, spawn.portalX, this.arena.groundY, accent, spawn.landingX);
    this.camX = Math.min(arenaRight - 360, Math.max(arenaLeft + 360, spawn.landingX + 140));
  }

  private spawnDuelOpponent(): void {
    const oppDef = CHARACTER_DEFINITIONS[this.duelOpponentId];
    this.opponentGear = generateDuelAiLoadout(this.duelOpponentId);
    const oppBonus = computeOpponentGearBonus(this.opponentGear);
    this.opponentGearDamageScale = oppBonus.damageScale;
    const oppHp = Math.round(oppDef.stats.maxHp * 3.6 * oppBonus.hpScale * DUEL_BOT_BALANCE.hp);
    const opp = this.createFighter({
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
    this.enemies = [opp];
    this.pushEvent('wave', `ROUND ${this.duelAi.roundNumber} — VS ${oppDef.name}!`);
  }

  private startNextDuelRound(): void {
    this.moutte.reset();
    this.sonLam.reset();
    this.setAodawaTerrain([], true);
    const char = CHARACTER_DEFINITIONS[this.characterId];
    const oppDef = CHARACTER_DEFINITIONS[this.duelOpponentId];
    this.clearFighters();
    this.clearProjectiles();
    this.hazards.clear();
    this.juraen.reset();
    this.kazetsu.reset();
    this.gnyx.reset();
    this.mujinkafu.reset();
    this.hitstopTimer = 0;
    this.combatFeel.reset();
    this.slowMoTimer = 0;
    this.camTilt = 0;
    this.targetCamTilt = 0;
    this.world.rotation = 0;
    this.targetZoom = 1;
    this.chindAimTimer = 0;
    this.chindGrabbedEnemy = null;
    this.aetherStormTimer = 0;
    this.aetherBeamTimer = 0;
    this.alkoneBloodRageTimer = 0;
    this.denraiStealthTimer = 0;
    this.paused = false;
    this.energy = this.characterId === 'chind' ? 80 : 50;
    this.skillECooldown = 0;
    this.skillQCooldown = 0;
    this.dodgeCooldown = 0;
    this.attackCooldown = 0;
    this.combo = 0;

    this.player = this.createFighter({
      isPlayer: true,
      isBoss: false,
      isDummy: false,
      stance: this.getCharacterStance(),
      hasDualKatanas: char.weaponStyle === 'dual_katana',
      hasSingleDagger: char.weaponStyle === 'throwing_daggers',
      hasLongsword: char.weaponStyle === 'longsword',
      hasRevolver: char.weaponStyle === 'revolver',
      hasMagicStaff: char.weaponStyle === 'magic_staff',
      name: char.name,
      x: ARENA_CENTER_X - 240,
      facing: 1,
      scale: 1.06,
      maxHp: Math.round(this.stats.maxHp * 3.2),
      armor: this.stats.armor,
      magicArmor: this.stats.magicArmor,
      maxGuardHp: 100,
      palette: char.palette,
      dodgeChance: 0,
      blockChance: 0,
    });
    this.refreshOpeningShield();

    this.duelAi.resetRoundState(
      this.duelAi.roundNumber >= 3
        ? `FINAL ROUND — VS ${oppDef.name}!`
        : `ROUND ${this.duelAi.roundNumber} — VS ${oppDef.name}!`
    );
    this.spawnDuelOpponent();
    this.camX = ARENA_CENTER_X;
    this.emitHud(true);
  }

  private bindLocalPvpSyncCallbacks(): void {
    this.pvpSync.bindCallbacks({
      sendPacket: (packet) => this.duelSession?.route(this.pvpSync.mySlot, packet),
      onRemoteAction: (action: PvpActionPacket) => {
        const rival = this.enemies[0];
        if (!rival) return;
        rival.state = action.state;
        rival.stateTime = 0;
        rival.stateDuration = Math.max(0.12, action.duration);
        rival.facing = action.facing;
        this.lastRemotePvpState = action.state;
        this.lastRemotePvpStateTime = 0;
        this.spawnRemotePvpStateVfx(rival);
        if (this.player) {
          const prevMirror = this.vfx.mirrorEnabled;
          this.vfx.mirrorEnabled = false;
          try {
            this.pvpBridge.handleRemoteAction(
              action,
              rival,
              this.player,
              this.arena.groundY,
              this.arena.arenaLeft,
              this.arena.arenaRight,
              this.clock,
              this.getPvpBridgeVfxCallbacks(rival)
            );
          } finally {
            this.vfx.mirrorEnabled = prevMirror;
          }
        }
      },
      onIncomingHit: (hit) => this.handleIncomingPvpHit(hit),
      onRemoteVfx: (vfx: PvpVfxPacket) => {
        const rival = this.enemies[0];
        const pal = rival?.palette ?? CHARACTER_DEFINITIONS[this.duelOpponentId].palette;
        const prevMirror = this.vfx.mirrorEnabled;
        this.vfx.mirrorEnabled = false;
        try {
          if (vfx.kind === 'slash') {
            this.vfx.spawnSlash(
              vfx.x,
              vfx.y,
              vfx.dir ?? 1,
              vfx.radius ?? 86,
              vfx.startAngle ?? -1.5,
              vfx.endAngle ?? 1.2,
              pal,
              vfx.style ?? 'arc',
              vfx.vfxScale ?? 1
            );
          } else if (vfx.kind === 'explosion') {
            this.vfx.spawnGroundExplosion(
              vfx.x,
              vfx.y,
              vfx.dir ?? 1,
              pal,
              Boolean(vfx.heavy),
              vfx.vfxScale ?? 1
            );
          } else if (vfx.kind === 'dodge') {
            this.vfx.spawnDodgeArc(vfx.x, vfx.y, vfx.dir ?? 1, {
              outer: pal.slashOuter,
              mid: pal.outline,
              core: pal.slashCore,
            });
          } else if (vfx.kind === 'aura') {
            this.vfx.spawnAuraRing(vfx.x, vfx.y, vfx.color, vfx.radius ?? 76);
          } else if (vfx.kind === 'beam' && vfx.x2 !== undefined && vfx.y2 !== undefined) {
            this.vfx.spawnBlinkBeam(vfx.x, vfx.y, vfx.x2, vfx.y2, vfx.color, vfx.coreColor ?? 0xffffff);
          } else if (vfx.kind === 'callout' && vfx.text) {
            this.vfx.spawnFloatingText(vfx.x, vfx.y, vfx.text, vfx.color, 18);
          }
        } finally {
          this.vfx.mirrorEnabled = prevMirror;
        }
      },
      onRemoteEvade: (x, y, perfect) => {
        this.vfx.spawnAuraRing(x, y - 46, 0x38bdf8, perfect ? 112 : 68);
        this.vfx.spawnFloatingText(x, y - 110, perfect ? 'PERFECT DODGE!' : 'EVADE!', 0x7dd3fc, 19);
        sound.playDash(true);
      },
      onRemoteParry: (x, y, counterDmg) => {
        this.vfx.spawnAuraRing(x, y - 46, 0xfef08a, 125);
        this.vfx.spawnFloatingText(x, y - 115, 'PARRY PHẢN ĐÒN!', 0xfef08a, 21);
        sound.playHit(true);
        if (counterDmg > 0 && this.player && this.player.hp > 0 && !this.isDenraiStealthed(this.player)) {
          const hpDmg = this.absorbPlayerDamageWithShield(this.mitigateRobotBonus(counterDmg, this.player, true));
          this.player.hp = Math.max(0, this.player.hp - hpDmg);
          this.player.flashTimer = 0.14;
          this.spawnDamageNumber(this.player.x, this.player.y - 98, counterDmg, { kind: 'playerHit', heavy: true });
          if (this.player.hp <= 0) {
            this.startLocalPvpKnockout(this.player);
            this.pvpSync.notifyLocalPlayerKo();
          }
        }
      },
      onRemoteReflect: (dmg, x, y) => {
        if (dmg > 0 && this.player && this.player.hp > 0 && !this.isTakayoRobot(this.player) &&
          !this.isDenraiStealthed(this.player)) {
          const hpDmg = this.absorbPlayerDamageWithShield(dmg);
          this.player.hp = Math.max(1, this.player.hp - hpDmg);
          this.player.flashTimer = 0.1;
          this.vfx.spawnFloatingText(x, y - 102, `PHẢN ${dmg}!`, 0x60a5fa, 17);
          this.spawnDamageNumber(this.player.x, this.player.y - 96, dmg, { kind: 'playerHit', heavy: false });
        }
      },
      onRoundEndSynced: (_p1R, _p2R, _rn, banner, winnerSlot) => {
        sound.stopAllSkillAudio(0.1);
        this.juraen.cancelELeapAim();
        this.juraen.cancelQAim();
        this.mujinkafu.drawingQ = false;
        this.zhiming.drawingQ = false;
        this.chindAimTimer = 0;
        if (this.player.hp <= 0) this.startLocalPvpKnockout(this.player);
        this.targetCamTilt = 0;
        this.slowMoTimer = 0.45;
        this.shakeIntensity = Math.max(this.shakeIntensity, 20);
        sound.playUltimateBlast();
        this.pushEvent('ko', banner);
        this.grantLocalPvpWinReward(winnerSlot);
        this.emitHud(true);
      },
      onNextRoundSynced: (nextRound) => {
        this.startLocalPvpRound(nextRound);
      },
    });
  }

  private grantLocalPvpWinReward(winnerSlot: PvpSlot | null): void {
    const match = this.pvpMatchPayload;
    if (!match || this.secondary || winnerSlot !== match.mySlot || this.pvpMatchReward) return;

    const reward = rollPvpWinReward(match.bestOf);
    this.pvpMatchReward = reward;
    this.souls += reward.souls;
    this.emeralds += reward.emeralds;
    this.inventory.gear[reward.gearId] = (this.inventory.gear[reward.gearId] ?? 0) + 1;
    this.persistSave();
  }

  private startLocalPvpRound(roundNumber: number): void {
    const payload = this.pvpMatchPayload;
    if (!payload) return;
    const isP1 = payload.mySlot === 'p1';
    this.pvpPlayerMarker?.destroy();
    this.pvpPlayerMarker = new Text({ text: isP1 ? 'P1' : 'P2', style: {
      fontFamily: 'sans-serif', fontSize: 25, fontWeight: 'bold',
      fill: PVP_SLOT_COLORS[payload.mySlot], stroke: { color: 0x080914, width: 5, join: 'round' },
    } });
    this.pvpPlayerMarker.anchor.set(0.5, 1);
    this.world.addChild(this.pvpPlayerMarker);
    const me = isP1 ? payload.p1 : payload.p2;
    const opp = isP1 ? payload.p2 : payload.p1;
    const char = CHARACTER_DEFINITIONS[me.heroId];
    const oppDef = CHARACTER_DEFINITIONS[opp.heroId];

    this.terrain.clear();
    this.mapPhysics.clear();
    this.arenaEnv?.clear();
    this.arena.setBattleWidth?.(DEFAULT_CLASSIC_WIDTH);
    this.arena.setFloorElevation?.(null, this.arenaTheme, false);
    this.entryPortal?.clear();
    this.squadAi?.clear();
    this.arena.setFlatFloorVisible(true);
    this.activeModifier = null;
    this.vfx.clear();
    this.clock = 0;
    this.nextId = 1;
    this.screenFlash.clear();
    this.screenFlashAlpha = this.ultimateDimAlpha = this.shakeIntensity = 0;
    this.cinematicMotion.reset();
    this.styleFinisher.reset('D');
    this.duelAim = undefined;
    this.keys.clear();
    this.leftMouseDown = false;
    this.virtualMoveX = this.virtualMoveY = 0;
    this.virtualAimActive = false;
    this.virtualAimWorld = null;
    this.hasMousePos = false;
    this.clearFighters();
    this.clearProjectiles();
    this.hazards.clear();
    this.duelAi.clearAll();
    this.pvpVfx.clear();
    this.pvpBridge.clear();
    this.juraen.reset();
    this.kazetsu.reset();
    this.gnyx.reset();
    this.mujinkafu.reset();
    this.takayo.reset();
    this.oceanor.reset();
    this.huyiyang.reset();
    this.kensei.reset();
    this.moutte.reset();
    this.sonLam.reset();
    this.setAodawaTerrain([], true);
    this.sonLamGraphics.clear();
    this.nagozae.reset();
    this.tfuneon.reset();
    this.veldris.reset();
    this.veldrisAimHoldTimer = 0;
    this.kohano.reset();
    this.kohanoBleedTargets.clear();
    this.enader.reset();
    this.takiiro.reset();
    this.centone.reset();
    this.pendingCentoneDetonate = null;
    if (this.player) this.player.boeshokoCharge = 0;
    this.clearPvpDecoys();
    this.arena.setOverrideScene(null);
    this.chindMarks.reset();

    this.hitstopTimer = 0;
    this.combatFeel.reset();
    this.slowMoTimer = 0;
    this.camTilt = 0;
    this.targetCamTilt = 0;
    this.world.rotation = 0;
    this.targetZoom = 1;
    this.chindAimTimer = 0;
    this.chindGrabbedEnemy = null;
    this.aetherStormTimer = 0;
    this.aetherBeamTimer = 0;
    this.alkoneBloodRageTimer = 0;
    this.denraiStealthTimer = 0;
    this.denraiAmmo = this.denraiMaxAmmo;
    this.denraiReloadTimer = 0;
    this.energy = this.characterId === 'chind' ? 80 : 50;
    this.skillECooldown = 0;
    this.skillQCooldown = 0;
    this.dodgeCooldown = 0;
    this.attackCooldown = 0;
    this.combo = 0;
    this.activeRelics = [];
    this.relicMods = computeRelicModifiers([]);

    this.cursedMods = computeCursedBoonMods([]);
    const myCircuitState = me.loadout?.circuitNodes?.length
      ? { unlockedNodes: me.loadout.circuitNodes, resetCount: 0 }
      : null;
    this.stats = computeHeroStatsWithLoadout(me.heroId, me.loadout, me.loadout?.heroLevel, myCircuitState);
    const myStartX = isP1 ? ARENA_CENTER_X - 280 : ARENA_CENTER_X + 280;
    const oppStartX = isP1 ? ARENA_CENTER_X + 280 : ARENA_CENTER_X - 280;
    const myHp = this.stats.maxHp;
    const oppCircuitState = opp.loadout?.circuitNodes?.length
      ? { unlockedNodes: opp.loadout.circuitNodes, resetCount: 0 }
      : null;
    const oppStats = computeHeroStatsWithLoadout(opp.heroId, opp.loadout, opp.loadout?.heroLevel, oppCircuitState);
    const oppHp = oppStats.maxHp;

    this.chronos.reset(myStartX, this.arena.groundY, myHp);
    this.zhiming.reset(myStartX, this.arena.groundY);
    this.veldris.reset();
    this.kohano.reset();
    this.enader.reset();
    this.takiiro.reset();
    this.centone.reset();
    this.pendingCentoneDetonate = null;
    if (this.player) this.player.boeshokoCharge = 0;
    this.clearPvpDecoys();
    this.arena.setOverrideScene(null);

    this.player = this.createFighter({
      isPlayer: true,
      isBoss: false,
      isDummy: false,
      stance: this.getCharacterStance(),
      hasDualKatanas: char.weaponStyle === 'dual_katana',
      hasSingleDagger: char.weaponStyle === 'throwing_daggers',
      hasLongsword: char.weaponStyle === 'longsword',
      hasRevolver: char.weaponStyle === 'revolver',
      hasMagicStaff: char.weaponStyle === 'magic_staff',
      name: me.name,
      x: myStartX,
      facing: isP1 ? 1 : -1,
      scale: 1.06,
      maxHp: myHp,
      armor: this.stats.armor,
      magicArmor: this.stats.magicArmor,
      maxGuardHp: 100,
      palette: char.palette,
      dodgeChance: 0,
      blockChance: 0,
    });
    this.refreshOpeningShield();

    const remoteOpp = this.createFighter({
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
      name: `${opp.name} (${oppDef.name})`,
      x: oppStartX,
      facing: isP1 ? -1 : 1,
      scale: 1.06,
      maxHp: oppHp,
      armor: oppStats.armor,
      magicArmor: oppStats.magicArmor,
      maxGuardHp: 110,
      palette: oppDef.palette,
      dodgeChance: 0,
      blockChance: 0,
    });
    this.enemies = [remoteOpp];
    this.opponentGear = {
      sourceKind: 'duel',
      name: `${opp.name} (${oppDef.name})`,
      subtitle: `HP ${oppHp} • ATK ${oppStats.effectiveAtk} • DEF ${oppStats.armor}/${oppStats.magicArmor} • CRIT ${Math.round(oppStats.critRate * 100)}%`,
      gearIds: opp.loadout
        ? [
            opp.loadout.slots.weapon,
            opp.loadout.slots.armor,
            opp.loadout.slots.mobility,
            opp.loadout.slots.core,
          ].filter((id): id is string => Boolean(id))
        : [],
      runeIds: opp.loadout
        ? [opp.loadout.runes.crimson, opp.loadout.runes.azure, opp.loadout.runes.amber].filter(
            (id): id is string => Boolean(id)
          )
        : [],
    };
    // Collision target only. The other player's actual rig lives on its own layer.
    remoteOpp.renderer.container.visible = false;
    this.player.animClock = 0;
    this.prevZhiMingDragonActive = false;
    this.prevMujinkafuDrawingQ = false;

    const winsNeeded = this.pvpSync.getWinsNeeded();
    const isFinal =
      this.pvpSync.p1Rounds === winsNeeded - 1 &&
      this.pvpSync.p2Rounds === winsNeeded - 1 &&
      winsNeeded > 1;
    this.pvpSync.resetRound(
      roundNumber,
      isFinal ? `HIỆP QUYẾT ĐỊNH — ${me.name} VS ${opp.name}!` : `HIỆP ${roundNumber} — CHIẾN!`
    );
    this.lastRemotePvpState = 'idle';
    this.lastRemotePvpStateTime = 0;
    this.vfx.mirrorEnabled = false;
    this.camX = ARENA_CENTER_X;
    this.emitHud(true);
  }

  private buildLocalPvpVisualMeta(): PvpHeroVisualMeta {
    let statusTag: string | null = null;
    if (this.alkoneBloodRageTimer > 0) statusTag = 'HUYẾT NỘ';
    else if (this.aetherStormTimer > 0) statusTag = 'BÃO SÉT';
    else if (this.takayo.isRobotActive()) statusTag = 'ROBOT TITAN';
    else if (this.kensei.isDomainActive()) statusTag = 'KIẾM VỰC';
    else if (this.chronos.isTimeStopped()) statusTag = 'THỜI KHÔNG';
    else if (this.denraiStealthTimer > 0) statusTag = 'TÀNG HÌNH';
    else if (this.enader.sniperActive) statusTag = 'SNIPER';
    else if (this.enader.cityActive) statusTag = 'ẢO ẢNH THÀNH PHỐ';
    else if (this.kohano.lastSilencedTimer > 0) statusTag = 'CÂM LẶNG Q';
    else if (this.kohano.ultTimer > 0) statusTag = 'BẮT LẺ';
    else if (this.takiiro.meteorQ) statusTag = 'THIÊN THẠCH VÔ TRỌNG';
    else if (this.takiiro.rBuffTimer > 0) statusTag = 'LỰC TRƯỜNG [R]';
    else if (this.tfuneon.isFortifying()) statusTag = 'THỦ KHIÊN';
    else if (this.zhiming.isDrunk()) statusTag = 'TÚY KIẾM';

    return {
      chindAberration: this.isChindAberration(),
      chindSwordMode: this.characterId === 'chind' && this.sakuraPetals.length > 0,
      takayoRobot: this.characterId === 'takayo' && this.takayo.isRobotActive(),
      takayoRocketAngle: this.player.state === 'takayoRocketPunchE' ? this.player.takayoRocketAngle : undefined,
      aetherStorm: this.characterId === 'aether' && this.aetherStormTimer > 0,
      alkoneBloodRage: this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0,
      denraiStealth: this.characterId === 'denrai' && this.denraiStealthTimer > 0,
      juraenForm: this.characterId === 'juraen' ? this.juraen.form : undefined,
      juraenHasLance: this.characterId === 'juraen' ? this.juraen.hasLance : undefined,
      tfuneonStance: this.characterId === 'tfuneon' ? this.tfuneon.stance : undefined,
      tfuneonFortifying: this.characterId === 'tfuneon' && this.tfuneon.isFortifying(),
      kenseiParry: this.characterId === 'kensei' && this.kensei.isParryActive(),
      kenseiDomain: this.characterId === 'kensei' && this.kensei.isDomainActive(),
      zhimingDrunk: this.characterId === 'zhiming' && this.zhiming.isDrunk(),
      enaderCityActive: this.characterId === 'enader' && this.enader.cityActive,
      enaderStealth: false,
      enaderSniper: this.characterId === 'enader' && this.enader.sniperActive,
      enaderAimAngle: this.characterId === 'enader' ? Number(this.enaderAimAngle.toFixed(3)) : undefined,
      kohanoUlt: this.characterId === 'kohano' && this.kohano.ultTimer > 0,
      boeshokoCharged: Boolean(this.player.boeshokoCharge),
      centonePylon: this.characterId === 'centone' && this.centone.pylon
        ? { x: Math.round(this.centone.pylon.x), y: Math.round(this.centone.pylon.y), r: this.centone.pylon.radius }
        : undefined,
      kohanoSilence: this.characterId === 'kohano' && this.kohano.lastSilencedTimer > 0,
      kohanoSilenceRemaining: this.characterId === 'kohano' ? Number(this.kohano.lastSilencedTimer.toFixed(1)) : 0,
      takiiroSpatial: this.characterId === 'takiiro' && this.takiiro.rBuffTimer > 0,
      takiiroPulling: this.characterId === 'takiiro' && this.takiiro.pullE !== null,
      takiiroUlt: this.characterId === 'takiiro' && this.takiiro.meteorQ !== null,
      statusTag,
    };
  }

  private hasAnyEnaderCityActive(): boolean {
    return (
      this.enader.cityActive ||
      Boolean(this.duelPartner?.enader.cityActive) ||
      Boolean(this.pvpSync?.opponentMeta?.enaderCityActive)
    );
  }

  private hasActivePvpDecoys(): boolean {
    const p = this.duelPartner;
    const meta = this.pvpSync?.opponentMeta;
    return (
      this.enader.cityActive ||
      Boolean(p?.enader.cityActive) ||
      Boolean(meta?.enaderCityActive)
    );
  }

  private clearPvpDecoys(): void {
    for (const r of this.pvpEnaderNpcRenderers.values()) {
      this.pvpDecoyLayer.removeChild(r.container);
      r.container.destroy({ children: true });
    }
    this.pvpEnaderNpcRenderers.clear();
    this.pvpDecoyHpGfx.clear();
  }

  private syncPvpDecoys(fx: PvpLiveFxItem[]): void {
    const g = this.pvpDecoyHpGfx;
    g.clear();
    const npcIds = new Set<number>();
    const enaderDef = CHARACTER_DEFINITIONS.enader;
    const enaderSkel = buildHeroSkeletonOptions('enader');

    for (const item of fx) {
      if (item.k === 'enaderNpc') {
        npcIds.add(item.id);
        let fr = this.pvpEnaderNpcRenderers.get(item.id);
        if (!fr) {
          fr = new FighterRenderer();
          this.pvpEnaderNpcRenderers.set(item.id, fr);
          this.pvpDecoyLayer.addChild(fr.container);
        }
        const st = item.mv ? 'run' : 'idle';
        const stTime = (this.clock + item.id * 0.19) % 0.72;
        const pose = evaluateTargetPose(st, stTime, 0.72, this.clock + item.id * 0.13, 0, 'enader', false, false);
        const joints = computeSkeleton(item.x, item.y, item.f, pose, 1.0, enaderSkel);
        fr.container.alpha = 0.96;
        fr.render(joints, item.x, this.arena.groundY, item.y, item.f, enaderDef.palette, 1.0, {
          ...buildHeroRenderOptions('enader', {
            state: st,
            clock: this.clock + item.id * 0.13,
            facing: item.f,
            flashWhite: item.fl,
            energyAura: item.fl ? 0.5 : 0.08,
          }),
          enaderAimAngle: item.f === 1 ? 0 : Math.PI,
        });
        const ratio = Math.max(0, item.hp / Math.max(1, item.maxHp));
        g.roundRect(item.x - 24, item.y - 108, 48, 5, 2).fill({ color: 0x020617, alpha: 0.84 });
        g.roundRect(item.x - 23, item.y - 107, 46 * ratio, 3, 1.5).fill({
          color: ratio > 0.45 ? 0x22d3ee : 0xf43f5e,
          alpha: 0.96,
        });
      }
    }

    for (const [id, fr] of this.pvpEnaderNpcRenderers.entries()) {
      if (!npcIds.has(id)) {
        this.pvpDecoyLayer.removeChild(fr.container);
        fr.container.destroy({ children: true });
        this.pvpEnaderNpcRenderers.delete(id);
      }
    }
  }

  private handleIncomingPvpHit(hit: PvpHitPacket): void {
    const p = this.player;
    const rival = this.enemies[0];
    if (!p || p.state === 'death' || p.hp <= 0 || this.isDenraiStealthed(p) || this.pvpSync.isInputLocked()) return;
    // The host already tested the full shot segment. The aim point identifies the barrage.
    const highNoon = rival?.stance === 'denrai' && hit.denraiHighNoonPoint !== undefined;
    const piercing = rival?.stance === 'achiko' && hit.piercingArrow === true;
    const undodgeable = rival?.stance === 'moutte' && hit.moutteLockedHit === true;
    let interceptedDamage = 0;
    for (const shot of hit.shots ?? []) {
      if (this.stopSonLamShot(shot.path, shot.damage) ||
        this.sonLam.strikeSpirits(shot.path.from, shot.path.to, 24, shot.damage)) {
        interceptedDamage += shot.damage;
      }
    }
    if (interceptedDamage >= hit.dmg && interceptedDamage > 0) return;

    // 1. Dodge i-frame -> PERFECT DODGE!
    if (!undodgeable && p.invincibleTimer > 0) {
      if (p.state === 'dodge') {
        this.energy = Math.min(this.maxEnergy, this.energy + 25 * this.stats.energyGainMult);
        this.vfx.spawnAuraRing(p.x, p.y - 46, 0x38bdf8, 120);
        this.vfx.spawnFloatingText(p.x, p.y - 118, 'PERFECT DODGE! +25% NL', 0x7dd3fc, 20);
        this.pushEvent('dodge', 'PERFECT DODGE!');
        sound.playDash(true);
        this.pvpSync.sendEvade(p.x, p.y, true);
      } else {
        this.pvpSync.sendEvade(p.x, p.y, false);
      }
      return;
    }

    // 2. Kensei Parry E
    if (
      !piercing && this.characterId === 'kensei' &&
      rival &&
      this.kensei.tryParryIncomingHit(rival.x, this.buildKenseiCtx({ x: rival.x, y: rival.y - 48 }))
    ) {
      this.pvpSync.sendParry(p.x, p.y, Math.round(this.stats.baseAtk * 1.15));
      return;
    }

    // 2b. Boeshoko Perfect Deflect -> negate hit & grant Tá Lực (+30% next E/Q)
    if (!piercing && !undodgeable && this.characterId === 'boeshoko' && this.combatFeel.isPerfectWindow()) {
      this.grantBoeshokoCharge(p);
      this.energy = Math.min(this.maxEnergy, this.energy + 12 * this.stats.energyGainMult);
      this.vfx.spawnBlockClash(p.x + p.facing * 24, p.y - 54, p.facing);
      this.vfx.spawnAuraRing(p.x, p.y - 50, 0xfacc15, 118);
      this.vfx.spawnFloatingText(p.x, p.y - 118, 'PHẢN ĐÒN · TÁ LỰC!', 0xfef08a, 19);
      sound.playPerfectDeflect(1);
      this.pvpSync.sendParry(p.x, p.y, 0);
      return;
    }

    if (!undodgeable && this.tryChindSubstitute()) {
      this.pvpSync.sendEvade(p.x, p.y, true);
      return;
    }

    // 4. Aether Storm Q Dome Immunity
    if (!piercing && this.characterId === 'aether' && this.aetherStormTimer > 0) {
      this.vfx.spawnAuraRing(p.x, p.y - 48, 0x38bdf8, 90);
      this.vfx.spawnFloatingText(p.x, p.y - 108, 'KHIÊN BÃO SÉT!', 0x7dd3fc, 17);
      return;
    }

    // 5. Alkone Q Blood Rage: -30% physical damage taken (no longer full immunity)
    let alkoneQMitigated = false;
    if (this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0 && hit.isPhysical) {
      alkoneQMitigated = true;
      this.vfx.spawnFloatingText(p.x, p.y - 108, 'HUYẾT NỘ -30% ST', 0xfda4af, 16);
    }

    const robot = this.isTakayoRobot(p);
    const directDamage = Math.max(0, Math.round(hit.dmg - interceptedDamage));
    if (robot && directDamage === 0) return;
    const trueDamage = rival?.stance === 'aodawa' && Number.isFinite(hit.aodawaTrueDamage)
      ? Math.max(0, Math.min(directDamage, hit.aodawaTrueDamage ?? 0)) : 0;
    const normalDamage = directDamage - trueDamage;
    let dmg = robot ? this.mitigateRobotBonus(normalDamage, p, hit.isPhysical) : Math.max(2, normalDamage);
    if (alkoneQMitigated) {
      dmg = Math.max(1, Math.round(dmg * 0.7));
    }

    // Ronin Q 20% DMG Resist
    if (!piercing && this.characterId === 'ronin' && this.roninDmgResistTimer > 0) {
      dmg = Math.max(2, Math.round(dmg * 0.8));
    }

    // TFuneon SWAT Shield Fortify (-55% DMG & 15% Reflect!)
    if (!piercing && this.characterId === 'tfuneon') {
      const swatRes = this.tfuneon.processIncomingDamage(
        dmg,
        this.tfuneon.stance === 'melee',
        rival ? rival.x : p.x - hit.dir * 80,
        p.x,
        p.y,
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        (ev) => this.pushEvent('tfuneon', ev)
      );
      dmg = Math.max(2, Math.round(dmg * swatRes.dmgMult));
      if (swatRes.reflectedDmg > 0) {
        this.pvpSync.sendReflect(swatRes.reflectedDmg, p.x, p.y);
      }
    }

    // Absorb with Shield -> HP
    dmg += trueDamage;
    if (piercing && dmg > 0) this.clearChindPetalsOnHit();
    const hpDmg = piercing ? this.mitigateCombatResolveDamage(p, dmg) : this.absorbPlayerDamageWithShield(dmg);
    p.hp = Math.max(0, p.hp - hpDmg);
    this.reflectGearDamage(hpDmg, rival);
    p.flashTimer = 0.14;
    if (!robot && !highNoon && !this.isPlayerTimeFrozen()) this.applyPvpHitEffects(p, rival, hit, piercing);

    this.shakeIntensity = Math.max(this.shakeIntensity, hit.heavy ? 13 : 6);
    if (rival) {
      this.vfx.spawnImpact(p.x, p.y - 52, hit.dir, rival.palette, hit.heavy, this.stats.vfxScale);
    }
    this.spawnDamageNumber(p.x, p.y - 98, this.mitigateCombatResolveDamage(p, dmg), {
      kind: 'playerHit', heavy: hit.heavy, isCrit: hit.isCrit,
    });
    sound.playHit(hit.heavy);

    if (p.hp <= 0) {
      this.startLocalPvpKnockout(p, hit.dir);
      this.pvpSync.notifyLocalPlayerKo();
    }
  }

  private startLocalPvpKnockout(f: Fighter, dir?: 1 | -1): void {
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

  private applyPvpHitEffects(p: Fighter, rival: Fighter | undefined, hit: PvpHitPacket, piercing: boolean): void {
    const controlImmune = this.isFighterControlImmune(p);
    const resistsFlinch = this.resistsHitReaction(p) ||
      (this.characterId === 'juraen' && p.hp > 0 && hit.dmg > 0 && this.juraen.resistsChainHit(battleRandom));
    if (!resistsFlinch) {
      p.vx = hit.kbX;
      p.vy = Math.min(p.vy, hit.kbY);
    }
    if (!controlImmune && hit.slowSec > 0) p.slowTimer = Math.max(p.slowTimer, hit.slowSec);
    if (hit.burnSec > 0) {
      p.burnTimer = Math.max(p.burnTimer, hit.burnSec);
      p.burnDps = Math.max(p.burnDps, hit.burnDps);
    }
    if ((hit.shockSec ?? 0) > 0) {
      p.shockTimer = Math.max(p.shockTimer ?? 0, hit.shockSec!);
      p.shockDps = Math.max(p.shockDps ?? 0, hit.shockDps ?? BOESHOKO_SHOCK_BASIC_DPS);
      if ((hit.shockDps ?? 0) >= BOESHOKO_SHOCK_HEAVY_DPS) {
        p.electrifiedTimer = Math.max(p.electrifiedTimer, 1.5);
      }
    }
    if (hit.poisonSec > 0) p.poisonTimer = Math.max(p.poisonTimer, hit.poisonSec);
    if (hit.atkDebuffSec > 0) p.atkDebuffTimer = Math.max(p.atkDebuffTimer, hit.atkDebuffSec);
    if (hit.physVulnSec > 0) p.physVulnTimer = Math.max(p.physVulnTimer, hit.physVulnSec);
    if (hit.combatWeakenSec > 0) p.combatWeakenTimer = Math.max(p.combatWeakenTimer, hit.combatWeakenSec);
    if (rival?.stance === 'achiko' && hit.achikoBleed) {
      this.applyAchikoBleed(p, hit.achikoBleed.seconds, hit.achikoBleed.dps);
    }

    const aodawaImpact = rival?.stance === 'aodawa' ? hit.aodawaImpact : undefined;
    if (resistsFlinch || p.hp <= 0) return;
    const effStun = piercing ? ACHIKO_Q.stun : this.pvpSync.scalePvpStun(hit.stunSec);
    if (aodawaImpact) {
      this.applyAodawaImpact(p, aodawaImpact, hit.dir);
    } else if (effStun > 0) {
      p.currentAttack = null;
      p.state = 'stunned';
      p.stateTime = 0;
      p.stunTimer = Math.max(p.stunTimer, effStun);
      if (this.characterId === 'juraen') {
        this.juraen.cancelELeapAim();
        this.juraen.cancelQAim();
      }
    } else if (hit.heavy) {
      p.currentAttack = null;
      p.state = 'hit';
      p.stateTime = 0;
      p.stateDuration = 0.28;
      if (this.characterId === 'juraen') {
        this.juraen.cancelELeapAim();
        this.juraen.cancelQAim();
      }
    }
  }

  private updateRemotePvpVisuals(f: Fighter, dt: number, draw: boolean): void {
    f.animClock += dt;
    f.flashTimer = Math.max(0, f.flashTimer - dt);
    this.tickHeroControlDebuffs(f, dt);

    // Detect remote attack/skill/dodge transitions & trigger vivid PixiJS VFX + SFX!
    const stateChanged = f.state !== this.lastRemotePvpState;
    const stateRestarted = !stateChanged && f.stateTime + 0.04 < this.lastRemotePvpStateTime;
    if (stateChanged || stateRestarted) {
      this.spawnRemotePvpStateVfx(f);
    }
    this.lastRemotePvpState = f.state;
    this.lastRemotePvpStateTime = f.stateTime;

    const meta = this.pvpSync.opponentMeta;
    const remoteAim = this.pvpSync.remoteLiveFx.find((item) => item.k === 'sonLam' && item.effect.shape === 'aim');
    const remoteAimEffect = remoteAim?.k === 'sonLam' && remoteAim.effect.shape === 'aim' ? remoteAim.effect : undefined;
    const moutteFx = f.stance === 'moutte' ? this.pvpSync.remoteLiveFx.flatMap((item) =>
      item.k === 'sonLam' ? [item.effect] : []) : [];
    const release = moutteFx.find((fx) => fx.shape === 'moutteRelease');
    const mouttePose = this.mouttePoseOverride(f, moutteFx.some((fx) => fx.shape === 'moutteRing'),
      release?.shape === 'moutteRelease' ? release.fade : undefined);
    const chindSwordDrawn = f.stance === 'chind' && Boolean(meta.chindSwordMode);
    const isJuraenCannon = f.stance === 'juraen' && meta.juraenForm === 'cannon';
    let rawTargetPose = evaluateTargetPose(
      mouttePose?.state ?? f.state,
      mouttePose?.time ?? f.stateTime,
      mouttePose ? 1 : f.stateDuration,
      f.animClock,
      f.vy,
      f.stance,
      chindSwordDrawn,
      isJuraenCannon,
      undefined,
      f.dodgeDir,
      f.dodgeStyle
    );
    this.aimTakayoRocketPose(f, rawTargetPose, meta.takayoRocketAngle);
    if (
      f.stance === 'enader' &&
      f.state !== 'death' &&
      typeof meta.enaderAimAngle === 'number' &&
      Number.isFinite(meta.enaderAimAngle)
    ) {
      rawTargetPose = applyAimIKToPose(rawTargetPose, meta.enaderAimAngle, f.facing, {
        arm: meta.enaderSniper ? 'both' : 'right',
        blend: meta.enaderSniper ? 0.94 : 0.88,
        reachFraction: meta.enaderSniper ? 0.94 : 0.92,
        headTrackWeight: 0.34,
        torsoTrackWeight: 0.14,
      });
    }
    const targetPose = applyOrganicMotion(rawTargetPose, f.vx, f.vy, 0, f.facing);
    f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-22 * dt));
    const pose = f.state === 'kazetsuStormSlash' ? rotateKazetsuStormPose(f.pose, f.stateTime) : f.pose;
    f.joints = computeSkeleton(f.x, f.y, f.facing, pose, f.scale, {
      hasDualKatanas: f.hasDualKatanas,
      hasSingleDagger: f.hasSingleDagger || chindSwordDrawn,
      hasLongsword: f.hasLongsword,
      hasSingleKatana: f.stance === 'kazetsu',
      bladeLengthMult: 0.98,
      bladeCurvature: 6.2,
    });
    this.updateScarf(f, dt);

    const isAttacking =
      f.state !== 'idle' &&
      f.state !== 'walk' &&
      f.state !== 'run' &&
      f.state !== 'jump' &&
      f.state !== 'fall' &&
      f.state !== 'hit' &&
      f.state !== 'stunned' &&
      f.state !== 'knockback' &&
      f.state !== 'death';

    const tridentSwing = f.state.startsWith('oceanorAttack') || f.state === 'oceanorAir1';
    if (tridentSwing || ((isAttacking || f.state === 'dodge') && f.joints.bladeVisibleR)) {
      f.bladeTrailR.push(tridentSwing ? oceanorTridentTip(f.joints, f.scale) : { ...f.joints.bladeTipR });
      if (f.bladeTrailR.length > 10) f.bladeTrailR.shift();
    } else if (f.bladeTrailR.length > 0) {
      f.bladeTrailR.shift();
    }
    if ((isAttacking || f.state === 'dodge') && f.joints.bladeVisibleL) {
      f.bladeTrailL.push({ x: f.joints.bladeTipL.x, y: f.joints.bladeTipL.y });
      if (f.bladeTrailL.length > 10) f.bladeTrailL.shift();
    } else if (f.bladeTrailL.length > 0) {
      f.bladeTrailL.shift();
    }

    if (f.state === 'dodge') {
      f.afterimageTimer += dt;
      if (f.afterimageTimer >= 0.04) {
        f.afterimageTimer = 0;
        this.vfx.spawnAfterimage(f.joints, f.palette.outline, f.scale);
      }
    }

    if (!draw && this.hitstopTimer <= 0) return;
    f.renderer.render(
      f.joints,
      f.x,
      this.aodawaFloorY(f.x),
      f.y,
      f.facing,
      f.palette,
      f.scale,
      {
        flashWhite: f.flashTimer > 0,
        invincible: f.invincibleTimer > 0 && f.state === 'dodge',
        isBlocking: f.state === 'block',
        isStunned: f.state === 'stunned',
        guardRatio: 1,
        sonLamHero: isSonLam(f.stance) ? f.stance : undefined,
        sonLamAimAngle: remoteAimEffect ? Math.atan2(remoteAimEffect.end.y - remoteAimEffect.y, remoteAimEffect.end.x - remoteAimEffect.x) : undefined,
        weaponHero: f.stance,
        attackProgress: f.stateTime / Math.max(0.01, f.stateDuration),
        boeshokoCharged: meta.boeshokoCharged,
        centonePylonActive: f.stance === 'centone' && Boolean(meta.centonePylon),
        fighterState: mouttePose?.state ?? f.state,
        telegraph: 0,
        bladeTrailR: f.bladeTrailR,
        bladeTrailL: f.bladeTrailL,
        scarfNodes: f.scarfNodes.length >= 2 ? f.scarfNodes : undefined,
        hasCowboyHat: f.stance === 'denrai',
        hasRevolver: f.hasRevolver,
        gunSpinning: f.stance === 'denrai' && (f.state === 'idle' || f.state === 'denraiReload'),
        isStealthed: Boolean(meta.denraiStealth),
        isPoisoned: f.poisonTimer > 0,
        hasBlackCloak: f.stance === 'chind',
        hasScabbard: f.stance === 'chind',
        scabbardEmpty: chindSwordDrawn,
        hasRectMask: f.stance === 'chind',
        aberrationActive: Boolean(meta.chindAberration),
        hasLightArmor: f.stance === 'ronin',
        hasWindHeadband: f.stance === 'kazetsu',
        hasPuppetThreads: f.stance === 'gnyx',
        hasHollowScabbard: f.stance === 'mujinkafu',
        mujinkafuBladeFlash: f.stance === 'mujinkafu' && isAttacking && f.stateTime < 0.14,
        hasGunLance: f.stance === 'juraen',
        juraenForm: meta.juraenForm ?? 'lance',
        juraenHasLance: meta.juraenHasLance ?? true,
        hasLongsword: f.hasLongsword,
        hasMagicStaff: f.hasMagicStaff,
        hasMageHood: f.stance === 'aether',
        aetherShieldActive: Boolean(meta.aetherStorm),
        isSlowed: Boolean(f.slowTimer || f.aodawaSlamSlow || f.bossControlSlowTimer || f.aodawaWeaken),
        isBurning: f.burnTimer > 0,
        isElectrified: f.electrifiedTimer > 0 || (f.shockTimer ?? 0) > 0,
        hasMechaGauntlets: f.stance === 'takayo',
        takayoRobotActive: Boolean(meta.takayoRobot),
        hasTrident: f.stance === 'oceanor',
        hasFirecrackerKit: f.stance === 'huyiyang',
        hasNodachiParry: f.stance === 'kensei',
        kenseiDomainActive: Boolean(meta.kenseiDomain),
        hasChronoClock: f.stance === 'chronos',
        hasShadowKunai: f.stance === 'nagozae',
        hasDragonWineSword: f.stance === 'zhiming',
        zhimingSwordDrawn:
          f.stance === 'zhiming' &&
          (f.state === 'zhimingAttack1' ||
            f.state === 'zhimingAttack2' ||
            f.state === 'zhimingAttack3' ||
            f.state === 'zhimingAttack4' ||
            f.state === 'zhimingAir1' ||
            f.state === 'zhimingDragonQ'),
        zhimingDrunk: Boolean(meta.zhimingDrunk),
        zhimingDrinking: f.state === 'zhimingAirDrinkE',
        hasSwatShield: f.stance === 'tfuneon',
        tfuneonStance: meta.tfuneonStance ?? 'melee',
        tfuneonWeaponMode:
          f.stance === 'tfuneon'
            ? f.state === 'tfuneonSmgSprayQ'
              ? 'smg'
              : f.state === 'tfuneonShockE'
              ? 'electric_baton'
              : (meta.tfuneonStance ?? 'melee') === 'melee' ||
                f.state === 'tfuneonCloseCrushQ' ||
                f.state === 'tfuneonAirHeadbashE' ||
                f.state === 'tfuneonFortifyE'
              ? 'steel_baton'
              : 'rifle'
            : undefined,
        tfuneonFortifying: Boolean(meta.tfuneonFortifying) || f.state === 'tfuneonFortifyE',
        takayoRocketProgress: f.state === 'takayoRocketPunchE' ? f.stateTime / f.stateDuration : undefined,
        oceanorSharkActive: f.stance === 'oceanor' && f.state === 'oceanorSkillQ',
        chronosTimeStopActive: f.stance === 'chronos' && this.pvpSync.remoteDomainSlow < 0.9,
        hasDualRevolver: f.stance === 'denrai' && f.state === 'denraiHighNoon',
        staffPlanted: f.stance === 'aether' && f.state === 'aetherStormQ',
        windPrimed: f.stance === 'kazetsu' && (f.state === 'kazetsuSkillQ' || f.state === 'kazetsuStormSlash'),
        gnyxStageActive: f.stance === 'gnyx' && f.state === 'gnyxSkillQ',
        juraenAimAngle:
          f.stance === 'juraen' &&
          (isJuraenCannon || f.state === 'juraenCannonShot' || f.state === 'juraenAirCannon' || f.state === 'juraenThrowQ')
            ? f.facing === 1
              ? 0
              : Math.PI
            : undefined,
        hasBackwardsCap: f.stance === 'alkone',
        hasKohanoGear: f.stance === 'kohano',
        hasEnaderGear: f.stance === 'enader',
        enaderSniperMode: f.stance === 'enader' && Boolean(meta.enaderSniper),
        enaderAimAngle: f.stance === 'enader' ? meta.enaderAimAngle : undefined,
        hasTakiiroGear: f.stance === 'takiiro',
        takiiroSpatialActive: f.stance === 'takiiro' && Boolean(meta.takiiroSpatial),
        takiiroPulling: f.stance === 'takiiro' && Boolean(meta.takiiroPulling),
        takiiroUltActive: f.stance === 'takiiro' && Boolean(meta.takiiroUlt),
        bloodRageActive: Boolean(meta.alkoneBloodRage),
        empoweredBlades: isAttacking || Boolean(meta.alkoneBloodRage),
        vfxIntensity: 1,
        showRig: this.showRig,
        hpRatio: f.hp / Math.max(1, f.maxHp),
        showHpBar: f.state !== 'death',
        isBoss: false,
        energyAura: this.pvpSync.opponentEnergy >= 100 ? 0.35 : 0,
        clock: this.clock,
      }
    );

    // Enader has no stealth (only Denrai can go invisible)
    f.renderer.container.alpha = 1;
    // Force opponent screen into Enader's City Illusion whenever either player has it active!
    const cityOverride = this.hasAnyEnaderCityActive() ? 'enader_city' : null;
    this.arena.setOverrideScene(cityOverride);
    // Sync remote Enader 10 NPCs & Kohano 5-7 clones as full articulated hero rigs!
    this.syncPvpDecoys(this.pvpSync.remoteLiveFx);
  }

  private getPvpBridgeVfxCallbacks(rival: Fighter) {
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

  private collectLocalPvpLiveFx(): { fx: PvpLiveFxItem[]; domainSlow: number; domainColor: number } {
    const fx: PvpLiveFxItem[] = [];
    let domainSlow = 1;
    let domainColor = 0xf97316;
    const p = this.player;
    if (!p) return { fx, domainSlow, domainColor };

    const r = (n: number) => Math.round(n);
    if (this.characterId === 'moutte') {
      for (const effect of this.moutte.visuals(this.moutteCenter(p))) fx.push({ k: 'sonLam', effect });
    } else if (isSonLam(this.characterId)) {
      for (const effect of this.sonLam.visuals(this.characterId, this.sonLamTargets())) fx.push({ k: 'sonLam', effect });
      if (p.state === 'achikoAimQ') fx.push({ k: 'sonLam', effect: this.achikoAimEffect(p) });
    }

    // 1. Ronin: 15 Flying Swords & Twin Fire Waves
    for (const sw of this.flyingSwords) {
      fx.push({ k: 'sword', x: r(sw.x), y: r(sw.y), a: Number(sw.angle.toFixed(2)) });
    }
    for (const fw of this.fireWaves) {
      fx.push({ k: 'fwave', x: r(fw.x), y: r(fw.y), f: fw.facing, r: r(fw.radius), c: 0xf97316 });
    }

    // 2. Alkone: Thrown & 3 Triangle Daggers
    for (const td of this.thrownDaggers) {
      fx.push({ k: 'dagger', x: r(td.x), y: r(td.y) });
    }
    for (const tr of this.triangleDaggers) {
      fx.push({ k: 'dagger', x: r(tr.x), y: r(tr.y) });
    }

    // 3. Denrai: Revolver Bullets & Tossed Coin
    for (const b of this.bullets) {
      fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: b.isVenom ? 0x4ade80 : 0xfacc15, r: b.isCrit ? 7 : 5 });
    }
    for (const c of this.tossedCoins) {
      fx.push({ k: 'coin', x: r(c.x), y: r(c.y) });
    }

    // 4. ChinD: 10m Fire Chain-Spear & Sakura Petals
    if (this.chindFireChainTimer > 0) {
      fx.push({
        k: 'chain',
        x1: r(p.x + p.facing * 20),
        y1: r(p.y - 52),
        x2: r(this.chindFireEndX),
        y2: r(this.chindFireEndY),
        c: 0xf43f5e,
        w: 14,
        jag: true,
      });
    }
    if (this.sakuraPetals.length > 0) {
      const step = Math.max(1, Math.floor(this.sakuraPetals.length / 18));
      for (let i = 0; i < this.sakuraPetals.length; i += step) {
        const pt = this.sakuraPetals[i];
        fx.push({ k: 'petal', x: r(pt.x), y: r(pt.y) });
      }
    }

    // 5. Aether: Magic Pouches, 360° Lightning Beam & 7s Storm Bolts
    for (const mp of this.magicPouches) {
      fx.push({ k: 'bullet', x: r(mp.x), y: r(mp.y), c: 0x38bdf8, r: 9 });
    }
    if (this.aetherBeamTimer > 0) {
      const ox = p.x + p.facing * 20;
      const oy = p.y - 54;
      fx.push({
        k: 'chain',
        x1: r(ox),
        y1: r(oy),
        x2: r(ox + Math.cos(this.aetherBeamAngle) * 520),
        y2: r(oy + Math.sin(this.aetherBeamAngle) * 520),
        c: 0x38bdf8,
        w: 18,
        jag: true,
      });
    }
    for (const st of this.stormStrikes) {
      fx.push({ k: 'bolt', x: r(st.x), strike: st.phase === 'strike' });
    }

    // 6. Kazetsu: REAL Live Hurricane Tornado & Traveling Wind Cyclones!
    if (this.characterId === 'kazetsu') {
      const kz = this.kazetsu.getPvpFxState();
      if (kz.storm.active) {
        fx.push({ k: 'tornado', x: r(kz.storm.x), y: r(kz.storm.y), r: r(kz.storm.radius) });
      }
      for (const cyc of kz.cyclones) {
        fx.push({ k: 'cyclone', x: r(cyc.x), y: r(cyc.y), f: cyc.facing, r: r(cyc.radius) });
      }
    }

    // 7. G-Nyx: Live Puppet & Connecting Strings
    if (this.characterId === 'gnyx' && this.gnyx.puppetRespawnTimer <= 0) {
      fx.push({
        k: 'puppet',
        x: r(this.gnyx.puppetX),
        y: r(this.gnyx.puppetY),
        ox: r(p.x),
        oy: r(p.y),
        stg: this.gnyx.stageTimer > 0,
      });
    }

    // 8. Juraen: Pressure Cannon Bullets & Thrown/Stuck Spear
    if (this.characterId === 'juraen') {
      const jr = this.juraen.getPvpFxState();
      for (const b of jr.bullets) {
        fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: 0x14b8a6, r: 7 });
      }
      if (jr.spear) {
        fx.push({ k: 'spear', x: r(jr.spear.x), y: r(jr.spear.y), a: Number(jr.spear.angle.toFixed(2)) });
      }
    }

    // 9. Mujinkafu: Q domain slow and E afterimage
    if (this.characterId === 'mujinkafu') {
      if (this.mujinkafu.drawingQ) {
        domainSlow = 0.42;
        domainColor = 0xf8fafc;
      }
      if (this.mujinkafu.afterimage.active) {
        fx.push({ k: 'clone', x: r(this.mujinkafu.afterimage.x), y: r(this.mujinkafu.afterimage.y), f: p.facing });
      }
    }

    // 11. Oceanor: Great White Shark & Trident Lightning Beam
    if (this.characterId === 'centone' && this.centone.pylon) {
      const cp = this.centone.pylon;
      fx.push({ k: 'centonePylon', x: r(cp.x), y: r(cp.y), r: cp.radius, t: Number((cp.timer / cp.maxDuration).toFixed(2)) });
    }
    if (this.characterId === 'oceanor') {
      const oc = this.oceanor.getPvpFxState();
      if (oc.shark.active) {
        fx.push({ k: 'shark', x: r(oc.shark.x), y: r(oc.shark.y), f: oc.shark.facing });
      }
      if (oc.beam.active) {
        fx.push({
          k: 'chain',
          x1: r(oc.beam.ox),
          y1: r(oc.beam.oy),
          x2: r(oc.beam.ex),
          y2: r(oc.beam.ey),
          c: 0x06b6d4,
          w: 18,
          jag: true,
        });
      }
    }

    // 12. Huyiyang: Firecrackers & Fireworks
    if (this.characterId === 'huyiyang') {
      const hy = this.huyiyang.getPvpFxState();
      for (const c of hy.crackers) {
        fx.push({ k: 'bullet', x: r(c.x), y: r(c.y), c: 0xef4444, r: 7 });
      }
      for (const b of hy.bursts) {
        fx.push({ k: 'domain', x: r(b.x), y: r(b.y), r: r(b.radius), c: 0xfacc15 });
      }
    }

    // 13. Kensei: Moonlight Sword Domain & Vacuum Counter Waves
    if (this.characterId === 'kensei') {
      if (this.kensei.domainTimer > 0) {
        fx.push({ k: 'domain', x: r(p.x), y: r(p.y - 40), r: 220, c: 0xdc2626 });
      }
      for (const w of this.kensei.getPvpWaves()) {
        fx.push({ k: 'fwave', x: r(w.x), y: r(w.y), f: w.facing, r: 44, c: 0xdc2626 });
      }
    }

    // 14. Chronos: Time-Stop Domain Slow, Giant Clock & Time Sand Bolts
    if (this.characterId === 'chronos') {
      if (this.chronos.isTimeStopped()) {
        domainSlow = 0.28;
        domainColor = 0xfbbf24;
        fx.push({ k: 'domain', x: r(p.x), y: r(p.y - 54), r: 230, c: 0xfbbf24, clock: true });
      }
      for (const b of this.chronos.getPvpBolts()) {
        fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: 0xfbbf24, r: 7 });
      }
    }

    // 15. Nagozae: 3 Live Shadow Clones, Shadow Kunais & Q X-Slashes
    if (this.characterId === 'nagozae') {
      for (const cl of this.nagozae.clones) {
        fx.push({ k: 'clone', x: r(cl.x), y: r(cl.y), f: cl.facing });
      }
      const ng = this.nagozae.getPvpFxState();
      for (const k of ng.kunais) {
        fx.push({ k: 'bullet', x: r(k.x), y: r(k.y), c: 0x7c3aed, r: 6 });
      }
      for (const s of ng.slashes) {
        fx.push({ k: 'chain', x1: r(s.x1), y1: r(s.y1), x2: r(s.x2), y2: r(s.y2), c: 0x7c3aed, w: 7 });
      }
    }

    // 16. ZhiMing: little dragon, domain slow and flame breath
    if (this.characterId === 'zhiming') {
      const littlePts = this.zhiming.getPvpLittleDragonPts();
      if (littlePts.length >= 4) {
        fx.push({ k: 'drawPath', pts: littlePts, c: 0xf97316 });
      }
      if (this.zhiming.drawingQ) {
        domainSlow = 0.45;
        domainColor = 0xf97316;
      }
      if (this.zhiming.breathTimer > 0) {
        fx.push({
          k: 'flame',
          x: r(p.x + p.facing * 20),
          y: r(p.y - 68),
          a: Number(this.zhiming.getPvpBreathAngle().toFixed(2)),
          len: this.zhiming.breathEmpowered ? 390 : 270,
          emp: this.zhiming.breathEmpowered,
        });
      }
    }

    // 17. TFuneon: SWAT Rifle / SMG Bullets
    if (this.characterId === 'tfuneon') {
      for (const b of this.tfuneon.getPvpBullets()) {
        fx.push({ k: 'bullet', x: r(b.x), y: r(b.y), c: 0x3b82f6, r: 6 });
      }
    }

    // 18. Kohano: Purely visual lockout ring & 2 holographic Q choke afterimages (zero clones!)
    if (this.characterId === 'kohano') {
      if (this.kohano.lastSilencedTimer > 0 && this.kohano.silencedTargetPos) {
        fx.push({
          k: 'kohanoLockRing',
          x: r(this.kohano.silencedTargetPos.x),
          y: r(this.kohano.silencedTargetPos.y),
          r: 48,
        });
      }
      if (this.kohano.choke && !this.kohano.choke.resolved) {
        const ch = this.kohano.choke;
        const colors = [0x38bdf8, 0xa855f7];
        for (let i = 0; i < 2; i++) {
          const phase = this.clock * 11 + i * Math.PI;
          const ox = ch.targetX + Math.cos(phase) * 76;
          fx.push({
            k: 'kohanoAfterimage',
            x: r(ox),
            y: r(ch.targetY),
            f: ox < ch.targetX ? 1 : -1,
            c: colors[i],
          });
        }
      }
    }

    // 19. Enader: 10 full-scale City NPCs, pistol tracers, sniper red laser & white vapor trails
    if (this.characterId === 'enader') {
      for (const npc of this.enader.npcs) {
        fx.push({
          k: 'enaderNpc',
          id: npc.id,
          x: r(npc.x),
          y: r(npc.y),
          f: npc.facing,
          hp: r(npc.hp),
          maxHp: r(npc.maxHp),
          mv: Math.abs(npc.vx) > 15,
          fl: npc.flashTimer > 0,
        });
      }
      for (const b of this.enader.bullets) {
        fx.push({ k: 'enaderBullet', x: r(b.x), y: r(b.y), vx: r(b.vx), vy: r(b.vy), crit: b.isCrit });
      }
      if (this.enader.sniperActive) {
        const ox = p.x;
        const oy = p.y - 50;
        if (this.enader.sniperLockedLine && this.enader.sniperTelegraphTimer > 0) {
          const ln = this.enader.sniperLockedLine;
          fx.push({ k: 'enaderLaser', x1: r(ln.x1), y1: r(ln.y1), x2: r(ln.x2), y2: r(ln.y2), locked: true });
        } else {
          const dx = this.enader.sniperAimTarget.x - ox;
          const dy = this.enader.sniperAimTarget.y - oy;
          const len = Math.hypot(dx, dy) || 1;
          fx.push({
            k: 'enaderLaser',
            x1: r(ox),
            y1: r(oy),
            x2: r(ox + (dx / len) * 5200),
            y2: r(oy + (dy / len) * 5200),
            locked: false,
          });
        }
      }
      for (const tr of this.enader.sniperTrails) {
        fx.push({
          k: 'enaderTrail',
          x1: r(tr.x1),
          y1: r(tr.y1),
          x2: r(tr.x2),
          y2: r(tr.y2),
          a: Number(Math.max(0, tr.life / tr.maxLife).toFixed(2)),
        });
      }
    }
    if (this.characterId === 'takiiro' && p) {
      for (const b of this.takiiro.beams) {
        fx.push({ k: 'takiiroBeam', x: r(b.x), y: r(b.y), vx: r(b.vx), vy: r(b.vy) });
      }
      if (this.takiiro.pullE) {
        const pe = this.takiiro.pullE;
        fx.push({
          k: 'takiiroPull',
          x1: r(pe.casterX + pe.facing * 24),
          y1: r(pe.casterY - 56),
          x2: r(pe.targetX),
          y2: r(pe.targetY - 46),
          warn: pe.phase === 'warning',
        });
      }
      if (this.takiiro.sphereSeq) {
        const sq = this.takiiro.sphereSeq;
        fx.push({
          k: 'takiiroSphere',
          x: r(sq.targetX),
          y: r(sq.targetY - 46),
          r: sq.phase === 'slam' || sq.phase === 'boss_crush' ? 52 : 38,
          parry: sq.phase === 'starter',
        });
      }
      if (this.takiiro.meteorQ) {
        const mq = this.takiiro.meteorQ;
        fx.push({
          k: 'takiiroMeteor',
          zx: r(mq.zoneX),
          zy: r(mq.zoneY),
          zr: r(mq.zoneRadius),
          mx: r(mq.meteorX),
          my: r(mq.meteorY),
          imp: mq.impacted,
        });
      }
    }

    return { fx, domainSlow, domainColor };
  }

  /** Spawns crisp melee slashes, dodge arcs & hero SFX (while projectiles/dragons/tornadoes are mirrored 1-to-1 by liveFx!) */
  private spawnRemotePvpStateVfx(f: Fighter): void {
    const st = f.state;
    if (st === 'takayoRocketPunchE') {
      sound.playTakayoMissile();
      return;
    }
    if (
      st === 'idle' ||
      st === 'walk' ||
      st === 'run' ||
      st === 'jump' ||
      st === 'fall' ||
      st === 'hit' ||
      st === 'knockback' ||
      st === 'stunned' ||
      st === 'getup' ||
      st === 'death' ||
      st === 'block' ||
      st === 'impaled' ||
      st === 'grabbed' ||
      st === 'thrown' ||
      st === 'kazetsuSkillQ' ||
      st === 'kazetsuStormSlash' ||
      st === 'zhimingDrawQ' ||
      st === 'zhimingDragonQ' ||
      st === 'zhimingBreathE' ||
      st === 'aetherBeamE' ||
      st === 'aetherStormQ' ||
      st === 'mujinkafuUltDraw' ||
      st === 'chronosTimeStopQ'
    ) {
      return;
    }

    if (st === 'dodge' || st === 'dash') {
      sound.playDash(false);
      return;
    }

    const isE = st.includes('E') || st === 'alkoneBlinkStrike' || st === 'kenseiCounterSlash';
    const isQ = st.includes('Q') || st.includes('Ult') || st === 'denraiHighNoon';
    if (f.stance === 'centone' || f.stance === 'boeshoko') {
      sound.playSignature(f.stance, st.endsWith('Q') ? 'skill_q' : st.endsWith('E') ? 'skill_e' : 'basic');
      return;
    }
    if (isSonLam(f.stance) && isSonLamAction(st)) {
      if (st === 'achikoAimQ') sound.playUltimateCharge();
      else sound.playSonLam(f.stance, isQ ? 'skill_q' : isE ? 'skill_e' : 'basic');
      return;
    }
    if (isQ || isE) {
      sound.playHeroBurst(f.stance);
      return;
    }

    const heavy = st.endsWith('3') || st.endsWith('4') || st.endsWith('5') || st.includes('Plunge');
    sound.playHeroBasicAttack(f.stance, heavy, heavy ? 4 : 1);
  }

  private clearFighters(): void {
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

  private createFighter(cfg: {
    isPlayer: boolean;
    isBoss: boolean;
    isDummy: boolean;
    archetype?: EnemyArchetype;
    stance: CharacterId;
    hasDualKatanas: boolean;
    hasSingleDagger: boolean;
    hasLongsword: boolean;
    hasRevolver: boolean;
    hasMagicStaff: boolean;
    name: string;
    x: number;
    facing: 1 | -1;
    scale: number;
    maxHp: number;
    armor: number;
    magicArmor: number;
    maxGuardHp: number;
    palette: FighterPalette;
    dodgeChance: number;
    blockChance: number;
  }): Fighter {
    const renderer = new FighterRenderer();
    this.fighterLayer.addChild(renderer.container);
    const pose = createNeutralPose();
    const joints = computeSkeleton(cfg.x, this.arena.groundY, cfg.facing, pose, cfg.scale, {
      hasDualKatanas: cfg.hasDualKatanas,
      hasSingleDagger: cfg.hasSingleDagger,
      hasLongsword: cfg.hasLongsword,
      hasSingleKatana: cfg.stance === 'kazetsu',
      bladeLengthMult: cfg.isPlayer ? this.stats.bladeLengthMult : 0.92,
      bladeCurvature: cfg.isPlayer ? this.stats.bladeCurvature : 6,
    });

    // Flowing cloth chain: winter scarf (Alkone), poncho (Denrai), black cloak (ChinD), arcane mage cape (Aether), puppeteer ribbon (G-Nyx)!
    const scarfNodes: Vec2[] = [];
    if (
      cfg.stance === 'alkone' ||
      cfg.stance === 'denrai' ||
      cfg.stance === 'chind' ||
      cfg.stance === 'aether' ||
      cfg.stance === 'gnyx' ||
      cfg.stance === 'juraen' ||
      cfg.stance === 'oceanor' ||
      cfg.stance === 'huyiyang'
    ) {
      const nodeCount =
        cfg.stance === 'denrai' || cfg.stance === 'juraen'
          ? 5
          : cfg.stance === 'chind' || cfg.stance === 'aether' || cfg.stance === 'gnyx'
          ? 6
          : 7;
      for (let i = 0; i < nodeCount; i++) {
        scarfNodes.push({ x: joints.neck.x - cfg.facing * i * 7, y: joints.neck.y + i * 6 });
      }
    }

    return {
      id: this.nextId++,
      isPlayer: cfg.isPlayer,
      isBoss: cfg.isBoss,
      isDummy: cfg.isDummy,
      archetype: cfg.archetype ?? 'striker',
      specialCooldown: 1.8 + Math.random() * 1.4,
      phase2Announced: false,
      landSquash: 0,
      stance: cfg.stance,
      hasDualKatanas: cfg.hasDualKatanas,
      hasSingleDagger: cfg.hasSingleDagger,
      hasLongsword: cfg.hasLongsword,
      hasRevolver: cfg.hasRevolver,
      hasMagicStaff: cfg.hasMagicStaff,
      name: cfg.name,
      x: cfg.x,
      y: this.arena.groundY,
      vx: 0,
      vy: 0,
      facing: cfg.facing,
      dodgeDir: 1,
      scale: cfg.scale,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      armor: cfg.armor,
      magicArmor: cfg.magicArmor,
      guardHp: cfg.maxGuardHp,
      maxGuardHp: cfg.maxGuardHp,
      guardRegenDelay: 0,
      blockCooldown: 0,
      staggerTimer: 0,
      stunTimer: 0,
      impaleTimer: 0,
      slowTimer: 0,
      electrifiedTimer: 0,
      atkDebuffTimer: 0,
      physVulnTimer: 0,
      combatWeakenTimer: 0,
      burnTimer: 0,
      burnTickAcc: 0,
      burnDps: 0,
      shockTimer: 0,
      shockTickAcc: 0,
      shockDps: 0,
      poisonTimer: 0,
      poisonTickAcc: 0,
      poisonTickCount: 0,
      thrownHitIds: new Set(),
      state: 'idle',
      stateTime: 0,
      stateDuration: 0,
      animClock: Math.random() * 5,
      pose,
      joints,
      palette: cfg.palette,
      renderer,
      currentAttack: null,
      attackSpeedScale: 1,
      hitTargets: new Set(),
      slashSpawned: false,
      plungeImpacted: false,
      roninSwordsSummoned: false,
      roninSlamTriggered: false,
      alkoneDaggerThrown: false,
      denraiShotFired: false,
      denraiCoinTossed: false,
      denraiHighNoonShotsFired: 0,
      aetherPouchThrown: false,
      aetherStaffSlammed: false,
      bufferedAttack: false,
      airComboUsed: false,
      airSkillUsed: false,
      invincibleTimer: 0,
      flashTimer: 0,
      afterimageTimer: 0,
      bladeTrailR: [],
      bladeTrailL: [],
      scarfNodes,
      aiCooldown: 0.28 + Math.random() * 0.24,
      aiStrafeDir: Math.random() < 0.5 ? 1 : -1,
      aiStrafeTimer: 0.6 + Math.random() * 0.9,
      telegraphTimer: 0,
      telegraphMax: 0.4,
      telegraphKind: 'parryable',
      comboFollowupLeft: 0,
      pendingEnemyAttack: null,
      enemyDodgeCooldown: 0.9 + Math.random() * 0.8,
      enemyDodgeChance: cfg.dodgeChance,
      enemyBlockChance: cfg.blockChance,
      consecutiveHitsTaken: 0,
      deathFadeTimer: 0,
      perfectDodgedThisAttack: false,
      killed: false,
      aiAnimTimer: 0,
      dropThroughTimer: 0,
      aiJumpCooldown: 0,
    };
  }

  private spawnEnemy(
    name: string,
    x: number,
    palette: FighterPalette,
    maxHp: number,
    scale: number,
    isBoss: boolean,
    dodgeChance: number,
    blockChance: number,
    maxGuardHp: number,
    isDummy = false,
    archetype: EnemyArchetype = 'striker',
    armorOverride?: number,
    magicArmorOverride?: number
  ): void {
    const clampedX = this.activeExpansionMap
      ? clampWideMapEntityX(x, this.activeExpansionMap.worldWidth)
      : Math.max(this.arena.arenaLeft + 90, Math.min(this.arena.arenaRight - 90, x));
    const hasCustomWeaponVisual =
      archetype === 'berserker' ||
      archetype === 'cryomancer' ||
      archetype === 'chrono_warden' ||
      archetype === 'necro_summoner' ||
      archetype === 'sky_stalker' ||
      archetype === 'slag_guard' ||
      archetype === 'void_archer' ||
      archetype === 'boss_ignis' ||
      archetype === 'boss_vexa';
    const isRealPveEnemy = isPveEnemy({ isPlayer: false, isDummy, archetype });
    const hcMult = this.isClassicHardcoreActive() && isRealPveEnemy ? HARDCORE_RULES.enemyStatMultiplier : 1;
    const newEnemyStats = archetype === 'void_archer' || archetype === 'slag_guard' ? BESTIARY_CATALOG[archetype].baseStats : undefined;
    const baseArmor =
      armorOverride ?? newEnemyStats?.armor ??
      (isBoss
        ? 18
        : isDummy
        ? 10
        : archetype === 'shield'
        ? 24
        : archetype === 'chrono_warden'
        ? 18
        : archetype === 'berserker'
        ? 16
        : archetype === 'sky_stalker'
        ? 9
        : archetype === 'assassin'
        ? 5
        : 8);
    const baseMagicArmor =
      magicArmorOverride ?? newEnemyStats?.magicArmor ??
      (isBoss
        ? 22
        : isDummy
        ? 15
        : archetype === 'necro_summoner'
        ? 28
        : archetype === 'cryomancer'
        ? 26
        : archetype === 'chrono_warden'
        ? 24
        : archetype === 'ranger'
        ? 22
        : archetype === 'sky_stalker'
        ? 18
        : 10);
    const enemy = this.createFighter({
      isPlayer: false,
      isBoss,
      isDummy,
      archetype,
      stance: 'ronin',
      hasDualKatanas:
        !hasCustomWeaponVisual &&
        (archetype === 'boss_kurogane' ||
          archetype === 'boss_raiden' ||
          archetype === 'boss_eclipse' ||
          archetype === 'assassin'),
      hasSingleDagger: false,
      hasLongsword: !hasCustomWeaponVisual && (archetype === 'shield' || archetype === 'striker'),
      hasRevolver: false,
      hasMagicStaff: archetype === 'ranger' || archetype === 'boss_vexa',
      name,
      x: clampedX,
      facing: clampedX > (this.player?.x ?? ARENA_CENTER_X) ? -1 : 1,
      scale,
      maxHp: isRealPveEnemy
        ? (this.coopCombat?.isHostActive()
            ? scaleCoopEnemyStats(
                Math.round(maxHp * PVE_BALANCE.hp * hcMult * (isBoss ? PVE_BALANCE.bossOverallPowerMult : 1)),
                isBoss
              )
            : Math.round(maxHp * PVE_BALANCE.hp * hcMult * (isBoss ? PVE_BALANCE.bossOverallPowerMult : 1)))
        : maxHp,
      armor: Math.round(baseArmor * hcMult * (isBoss && isRealPveEnemy ? PVE_BALANCE.bossOverallPowerMult : 1)),
      magicArmor: Math.round(baseMagicArmor * hcMult * (isBoss && isRealPveEnemy ? PVE_BALANCE.bossOverallPowerMult : 1)),
      maxGuardHp,
      palette,
      dodgeChance: isRealPveEnemy ? Math.min(1, dodgeChance + PVE_BALANCE.dodgeBonus) : dodgeChance,
      blockChance,
    });
    if (isFlyingArchetype(archetype)) {
      enemy.y = Math.max(MIN_AIR_Y + 68, (this.player?.y ?? this.arena.groundY) - 148);
      enemy.flyPhase = 'chase';
      enemy.flyCooldown = 1.1 + Math.random() * 0.6;
      enemy.flyFlankSide = enemy.x >= (this.player?.x ?? ARENA_CENTER_X) ? 1 : -1;
    } else if (this.terrain.isVoidFloatingMode()) {
      const rockSpawn = this.terrain.voidRocks.getSpawnSurfaceNear(clampedX);
      if (rockSpawn) {
        enemy.x = rockSpawn.x;
        enemy.y = rockSpawn.y;
      }
    }
    this.enemies.push(enemy);
    if (
      hcMult > 1 &&
      this.mode === 'campaign' &&
      !isDummy &&
      (isBoss ||
        archetype === 'berserker' ||
        archetype === 'cryomancer' ||
        archetype === 'chrono_warden' ||
        archetype === 'necro_summoner' ||
        archetype === 'sky_stalker')
    ) {
      this.enemyTraits.attachTraits(enemy as unknown as EnemyTraitEntity, ['HARDCORE_SKILL_LOCK']);
    }
    this.vfx.spawnAuraRing(enemy.x, enemy.y - 4, palette.outline, isBoss ? 140 : 88);
    if (!isDummy && this.phase === 'playing') {
      this.recordBestiaryEncounter(archetype);
    }
  }

  private spawnModeWave(waveNum: number): void {
    spawnWaveEnemies({
      mode: this.mode,
      waveNum,
      playerX: this.player.x,
      hazards: this.hazards,
      spawnEnemy: this.spawnEnemy.bind(this),
      setArenaTheme: (theme) => this.arena.setTheme(theme),
      pushWaveEvent: (label) => this.pushEvent('wave', label),
      onEnemySpawned: (archetype, isBoss) => {
        const spawned = this.enemies[this.enemies.length - 1];
        if (!spawned || spawned.isDummy) return;
        this.enemyTraits.attachTraits(
          spawned as unknown as EnemyTraitEntity,
          getDefaultTraitsForArchetype(archetype, isBoss, this.activeExpansionMap ? this.activeExpansionMode : this.runDifficulty)
        );
      },
    });
    this.refreshOpeningShield();
    const spawnedBoss = this.enemies.find((e) => e.isBoss && e.state !== 'death');
    if (spawnedBoss) {
      this.opponentGear = generateBossLoadout(spawnedBoss.archetype, spawnedBoss.name, waveNum);
      this.opponentGearDamageScale = 1.0;
    } else if (this.mode !== 'duel') {
      this.opponentGear = null;
      this.opponentGearDamageScale = 1.0;
    }
    this.syncBgmScene();
  }

  private pushEvent(type: NonNullable<HudSnapshot['lastEvent']>['type'], label: string): void {
    this.lastEvent = { id: ++this.eventSeq, type, label };
    this.emitHud(true);
  }

  // --- Input Handling ---

  public toggleMinimap(): void {
    this.minimapVisible = !this.minimapVisible;
    this.emitHud(true);
  }

  private buildMinimap(): MinimapSnapshot {
    const voidMode = this.terrain.isVoidFloatingMode();
    const screen = this.app?.screen ?? this.sharedScreen;
    const scale = this.world.scale.x || 1;
    return {
      visible: this.minimapVisible, left: this.arena.arenaLeft, right: this.arena.arenaRight,
      top: 0, bottom: this.arena.groundY + 290,
      player: { x: this.player?.x ?? ARENA_CENTER_X, y: this.player?.y ?? this.arena.groundY, facing: this.player?.facing ?? 1 },
      ...(this.coopCombat?.active && this.coopAlly
        ? {
            ally: {
              x: this.coopAlly.x,
              y: this.coopAlly.y,
              facing: this.coopAlly.facing,
              downed: this.coopCombat.partnerDowned,
            },
          }
        : {}),
      enemies: minimapEnemies(this.enemies.filter((f) => !this.isDenraiHiddenFromViewer(f))),
      surfaces: voidMode
        ? this.terrain.voidRocks.rocks.map((r) => ({ x: r.x - r.width / 2, y: r.y + r.dipOffset, width: r.width }))
        : [{ x: this.arena.arenaLeft, y: this.arena.groundY, width: this.arena.arenaRight - this.arena.arenaLeft },
          ...this.terrain.platforms.map((p) => ({ x: p.x, y: p.y, width: p.width }))],
      camera: screen ? { x: this.camX - this.world.position.x / scale, y: this.camY - this.world.position.y / scale,
        width: screen.width / scale, height: screen.height / scale } : null,
    };
  }

  private captureDuel(c: DuelControl): boolean {
    return this.phase === 'playing' && !!this.duelSession?.capture(c);
  }

  private replayDuelControl(c: DuelControl): void {
    if (this.isPlayerTimeFrozen() && c.kind !== 'key' && c.kind !== 'move' && c.kind !== 'aim' &&
        !(c.kind === 'pointer' && c.op !== 'press')) return;
    switch (c.kind) {
      case 'key': {
        if (c.down) this.applyKeyDown(c.code);
        else this.applyKeyUp(c.code);
        break;
      }
      case 'pointer': {
        this.syncMouseScreenFromWorld({ x: c.x, y: c.y });
        if (c.op === 'move') this.extendDuelStroke();
        else if (c.op === 'press') this.pressPointer(c.button);
        else this.releasePointer(c.button);
        break;
      }
      case 'move': this.setVirtualMove(c.x, c.y); break;
      case 'aim': this.setVirtualAim(c.x, c.y, c.active); break;
      case 'attack': this.virtualAttack(c.x, c.y); break;
      case 'jump': this.virtualJump(); break;
      case 'deflect': this.virtualDeflect(); break;
      case 'dodge': this.virtualDodge(c.x, c.y); break;
      case 'eDown': this.virtualSkillEDown(c.x, c.y); break;
      case 'eUp': this.virtualSkillEUp(c.x, c.y); break;
      case 'q': this.virtualSkillQ(c.x, c.y); break;
      case 'r': this.virtualSkillR(); break;
      case 'f': this.virtualSkillF(); break;
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    const target = e.target;
    if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
        target.closest('dialog[open]') ||
        (this.phase === 'lobby' && (code === 'Enter' || code === 'Space') &&
          target.closest('button, summary')))) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (e.repeat) return;
    if (code === 'KeyM') { this.toggleMinimap(); return; }
    if (code === 'KeyN') { this.toggleMute(); return; }
    if (code === 'Escape' && this.mode === 'pvp_local' && this.phase === 'playing' && this.duelSession &&
      !this.duelSession.applying &&
      (this.duelSession.paused || (!this.isAodawaPlacing() && !this.huyiyang.chargeStanceActive))) {
      this.setPaused(!this.duelSession.paused);
      return;
    }
    if (this.captureDuel({ kind: 'key', code, down: true })) return;
    this.applyKeyDown(code);
  }

  private applyKeyDown(code: string): void {
    this.keys.add(code);
    if (this.isPlayerTimeFrozen()) return;

    if (code === 'KeyT') {
      this.toggleRig();
      return;
    }
    if (code === 'Escape') {
      if (this.phase === 'playing' && !this.paused && this.isAodawaPlacing()) {
        this.cancelAodawaAim();
        return;
      }
      if (this.phase === 'playing' && !this.paused && this.characterId === 'huyiyang' && this.huyiyang.chargeStanceActive) {
        this.cancelHuyiyangChargeQ(true);
        return;
      }
      if (this.phase === 'playing' && this.mode !== 'pvp_local') this.setPaused(!this.paused);
      return;
    }

    if (this.phase === 'lobby' && code === 'Enter') {
      this.startGame();
      return;
    }
    if (this.phase === 'gameover' && (code === 'Enter' || code === 'Space')) {
      if (this.mode !== 'pvp_local') {
        this.restartGame();
      }
      return;
    }
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;

    if (code === 'KeyJ') {
      if (this.hitstopTimer > 0) this.combatFeel.queueInput('attack');
      else this.tryPlayerAttack();
    } else if (code === 'KeyK' || code === 'KeyC') {
      if (this.hitstopTimer > 0) this.combatFeel.queueInput('deflect');
      else this.tryDeflect();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      if (this.hitstopTimer > 0 && !(this.characterId === 'ronin' && this.player.currentAttack && roninStroke(this.player.currentAttack.state))) this.combatFeel.queueInput('dodge');
      else this.tryDodge();
    } else if (code === 'KeyE') {
      if (this.characterId === 'gnyx') {
        this.gnyx.beginHoldE(this.skillECooldown, this.phase);
      } else if (this.characterId === 'tfuneon') {
        if (this.player) {
          if (this.isAirborne(this.player)) {
            this.trySkillE();
          } else {
            this.tfuneon.holdingE = true;
            this.tfuneon.holdETimer = 0;
          }
        }
      } else {
        this.trySkillE();
      }
    } else if (code === 'KeyQ') {
      this.trySkillQ();
    } else if (code === 'KeyR') {
      if (this.characterId === 'chind') this.tryChindGrabThrow();
      else if (this.characterId === 'alkone') this.tryAlkoneBlinkToDagger();
      else if (this.characterId === 'juraen') this.tryJuraenTransform();
      else if (this.characterId === 'mujinkafu') this.tryMujinkafuSheathe();
      else if (this.characterId === 'tfuneon' && this.player) {
        if (this.tfuneon.isFortifying()) {
          this.tfuneon.stopFortify();
          if (this.player.state === 'tfuneonFortifyE') {
            this.player.currentAttack = null;
            this.player.state = 'idle';
          }
        } else {
          const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 260, y: this.player.y - 48 };
          this.tfuneon.startFortify(this.buildTFuneonCtx(mw));
          this.beginAttack(this.player, PLAYER_ATTACKS.tfuneonFortifyE);
        }
      } else if (this.characterId === 'zhiming' && this.zhiming.drawingQ) {
        const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 320, y: this.player.y - 60 };
        this.zhiming.finalizeDrawQ(this.buildZhiMingCtx(mw), false);
      } else if (this.characterId === 'gnyx') {
        this.gnyx.toggleMode(
          (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
          (label) => this.pushEvent('gnyx', label)
        );
      } else if (
        this.characterId === 'kohano' ||
        this.characterId === 'takiiro' ||
        this.characterId === 'enader' ||
        this.characterId === 'centone'
      ) {
        this.virtualSkillR();
      }
    } else if (code === 'KeyF') {
      this.coopKeyFDown = true;
      this.virtualSkillF();
    } else if (code === 'KeyX') {
      this.tryFinisher();
    } else if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
      this.tryJump();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    if (e.code === 'KeyM' || e.code === 'KeyN') return;
    if (this.captureDuel({ kind: 'key', code: e.code, down: false })) return;
    this.applyKeyUp(e.code);
  }

  private applyKeyUp(code: string): void {
    this.keys.delete(code);
    if (code === 'KeyF') this.coopKeyFDown = false;
    if (this.isPlayerTimeFrozen()) {
      if (code === 'KeyE') {
        this.tfuneon.holdingE = false;
        this.gnyx.holdingE = false;
      }
      return;
    }
    if (code === 'KeyE' && this.characterId === 'tfuneon' && this.tfuneon.holdingE && this.player) {
      const wasHold = this.tfuneon.holdETimer >= 0.25;
      this.tfuneon.holdingE = false;
      this.tfuneon.holdETimer = 0;
      if (wasHold) {
        this.tfuneon.stopFortify();
        if (this.player.state === 'tfuneonFortifyE') {
          this.player.currentAttack = null;
          this.player.state = 'idle';
        }
      } else {
        this.trySkillE();
      }
    }
    if (code === 'KeyE' && this.characterId === 'gnyx' && this.gnyx.holdingE && this.player) {
      const gnyxMaxE = 6.0 * this.getEffectiveCooldownMult();
      const didCast = this.gnyx.releaseHoldE(
        this.player.x,
        this.player.y,
        this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: this.player.x + this.player.facing * 320, y: this.arena.groundY - 10 },
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        gnyxMaxE,
        {
          setSkillECooldown: (cd) => {
            this.skillECooldown = cd;
          },
          spawnAuraRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
          spawnFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
          pushEvent: (label) => this.pushEvent('gnyx', label),
          playDash: () => sound.playGNyxPuppetYank(),
        }
      );
      if (didCast) {
        this.beginAttack(this.player, PLAYER_ATTACKS.gnyxSkillE);
      }
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.app) return;
    if (this.capturePointer('move', e.clientX, e.clientY)) return;
    const rect = this.app.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.hasMousePos = true;
    this.extendDuelStroke();
  }

  private extendDuelStroke(): void {
    if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ && this.leftMouseDown) {
      this.mujinkafu.extendDrawStroke(this.getMouseWorldPos());
    }
    if (this.characterId === 'zhiming' && this.zhiming.drawingQ && this.leftMouseDown) {
      this.zhiming.onPointerMoveQ(this.getMouseWorldPos());
    }
  }

  private capturePointer(op: 'move' | 'press' | 'release', x: number, y: number, button = 0): boolean {
    if (!this.duelSession || !this.app) return false;
    const rect = this.app.canvas.getBoundingClientRect();
    const pt = this.screenToWorld(x - rect.left, y - rect.top, false);
    return this.captureDuel({ kind: 'pointer', op, button, ...pt });
  }

  private getMouseWorldPos(clampToArena = true): Vec2 {
    if (this.duelSession && this.duelAim) {
      const { x, y } = this.duelAim;
      return { x: clampToArena ? Math.max(55, Math.min(this.arena.arenaRight - 55, x)) : x, y };
    }
    return this.screenToWorld(this.mouseScreenX, this.mouseScreenY, clampToArena);
  }

  private screenToWorld(x: number, y: number, clampToArena: boolean): Vec2 {
    const zoom = this.world.scale.x || 1;
    const dx = (x - this.world.x) / zoom;
    const dy = (y - this.world.y) / zoom;
    const cos = Math.cos(-this.world.rotation);
    const sin = Math.sin(-this.world.rotation);
    const wx = this.world.pivot.x + dx * cos - dy * sin;
    const wy = this.world.pivot.y + dx * sin + dy * cos;
    return {
      x: clampToArena ? Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, wx)) : wx,
      y: Math.max(MIN_AIR_Y + 25, Math.min(this.arena.groundY - 4, wy)),
    };
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.capturePointer('press', e.clientX, e.clientY, e.button)) return;
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    if (this.app) {
      const rect = this.app.canvas.getBoundingClientRect();
      this.mouseScreenX = e.clientX - rect.left;
      this.mouseScreenY = e.clientY - rect.top;
      this.hasMousePos = true;
    }
    this.pressPointer(e.button);
  }

  private pressPointer(button: number): void {
    if (this.isPlayerTimeFrozen()) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    if (button === 0 && this.characterId === 'moutte' && (this.moutte.lockRemaining > 0
      ? this.fireMoutteQ() : this.moutte.aiming && this.lockMoutteTarget(this.getMouseWorldPos(false)))) return;
    if (this.isAodawaPlacing()) {
      if (button === 0) this.trySonLamAction('aodawa', 'basic', this.getMouseWorldPos(false));
      if (button === 2) this.cancelAodawaAim();
      return;
    }
    if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ) {
      if (button === 0) {
        this.leftMouseDown = true;
        this.mujinkafu.beginDrawStroke(this.getMouseWorldPos());
      } else if (button === 2) {
        this.tryMujinkafuSheathe();
      }
      return;
    }
    if (this.characterId === 'zhiming' && this.zhiming.drawingQ) {
      if (button === 0) {
        this.leftMouseDown = true;
        this.zhiming.onPointerDownQ(this.getMouseWorldPos());
      } else if (button === 2) {
        this.zhiming.finalizeDrawQ(this.buildZhiMingCtx(this.getMouseWorldPos()), false);
      }
      return;
    }
    if (this.characterId === 'huyiyang' && this.huyiyang.chargeStanceActive) {
      if (button === 0) {
        this.leftMouseDown = true;
        this.huyiyang.beginChargeHold();
      } else if (button === 2) {
        this.cancelHuyiyangChargeQ(true);
      }
      return;
    }
    if (button === 0) {
      this.leftMouseDown = true;
      if (this.hitstopTimer > 0) this.combatFeel.queueInput('attack');
      else this.tryPlayerAttack(this.getMouseWorldPos());
    } else if (button === 2) {
      if (this.characterId === 'chind' && this.sakuraPetals.length > 0) {
        this.performChindPetalBlinkToPetal(this.getMouseWorldPos());
      } else if (this.hitstopTimer > 0) {
        this.combatFeel.queueInput('deflect');
      } else {
        this.tryDeflect();
      }
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (this.capturePointer('release', e.clientX, e.clientY, e.button)) return;
    this.releasePointer(e.button);
  }

  private releasePointer(button: number): void {
    if (button === 0) {
      this.leftMouseDown = false;
      if (this.isPlayerTimeFrozen()) return;
      if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ) {
        this.mujinkafu.endDrawStroke();
      }
      if (this.characterId === 'zhiming' && this.zhiming.drawingQ) {
        this.zhiming.onPointerUpQ();
      }
      if (this.characterId === 'huyiyang' && this.huyiyang.chargeStanceActive && this.huyiyang.isHoldingCharge) {
        this.releaseHuyiyangChargedQ();
      }
    }
  }

  // --- Player Actions ---

  private isPlayerActionLocked(f: Fighter): boolean {
    return (
      (f.isPlayer && this.isPlayerTimeFrozen()) ||
      f.state === 'hit' ||
      f.state === 'knockback' ||
      f.state === 'getup' ||
      f.state === 'death' ||
      f.state === 'stunned' ||
      f.state === 'kazetsuStormSlash' ||
      f.state === 'impaled' ||
      f.state === 'skillE' ||
      f.state === 'airSkillE' ||
      f.state === 'skillQ' ||
      f.state === 'airSkillQ' ||
      f.state === 'alkoneThrowE' ||
      f.state === 'alkoneUltDash' ||
      f.state === 'denraiTossCoin' ||
      f.state === 'denraiHighNoon' ||
      f.state === 'chindFireE' ||
      f.state === 'chindGrabThrow' ||
      f.state === 'aetherBeamE' ||
      f.state === 'aetherStormQ'
    );
  }

  private syncArenaFloorAndVoidState(resetLives: boolean): void {
    if (this.revivalMapTheme !== this.terrain.themeId) {
      if (this.player) this.player.revivalBlocked = false;
      this.revivalMapTheme = this.terrain.themeId;
    }
    const voidMode = this.terrain.isVoidFloatingMode();
    this.arena.setFlatFloorVisible(!voidMode);
    if (voidMode) {
      this.voidMaxLives = VOID_MAX_LIVES;
      if (this.player && !canRevive(this.player)) {
        this.voidLives = 0;
      } else if (resetLives || this.voidLives <= 0) {
        this.voidLives = VOID_MAX_LIVES;
      }
    } else {
      this.voidLives = 0;
      this.voidMaxLives = 0;
    }
    this.playerCoyoteTimer = 0;
    this.playerJumpBufferTimer = 0;
  }

  private snapFighterToVoidRockIfNeeded(f: Fighter | undefined): void {
    if (!f || !this.terrain.isVoidFloatingMode()) return;
    const rockSpawn = this.terrain.voidRocks.getSpawnSurfaceNear(f.x);
    if (rockSpawn) {
      f.x = rockSpawn.x;
      f.y = rockSpawn.y;
      f.vx = 0;
      f.vy = 0;
    }
  }

  private handleVoidAbyssFall(f: Fighter): void {
    this.terrain.clearFighterStanding(String(f.id));
    if (f.isPlayer) {
      if (this.mode === 'training' && canRevive(f)) {
        const safe = this.terrain.voidRocks.findNearestSafeRock(f.x);
        if (safe) {
          f.x = safe.x;
          f.y = safe.y;
        }
        f.vx = 0;
        f.vy = 0;
        f.invincibleTimer = Math.max(f.invincibleTimer, VOID_RESPAWN_INVINCIBLE_SEC);
        this.vfx.spawnAuraRing(f.x, f.y - 36, 0xc084fc, 95);
        return;
      }

      this.voidLives = canRevive(f) ? Math.max(0, this.voidLives - 1) : 0;
      if (this.voidLives > 0 && reviveFighter(f, VOID_RESPAWN_HP_RATIO)) {
        const safe = this.terrain.voidRocks.findNearestSafeRock(f.x);
        if (safe) {
          f.x = safe.x;
          f.y = safe.y;
        } else {
          f.x = ARENA_CENTER_X;
          f.y = this.arena.groundY - 24;
        }
        f.vx = 0;
        f.vy = 0;
        f.currentAttack = null;
        f.bufferedAttack = false;
        f.stunTimer = 0;
        f.impaleTimer = 0;
        f.state = 'idle';
        f.stateTime = 0;
        f.airComboUsed = false;
        f.airSkillUsed = false;
        f.invincibleTimer = Math.max(f.invincibleTimer, VOID_RESPAWN_INVINCIBLE_SEC);
        this.playerDropThroughTimer = 0;
        this.playerCoyoteTimer = StickmanGameEngine.COYOTE_TIME_SEC;
        this.playerJumpBufferTimer = 0;

        this.screenFlashColor = 0xc084fc;
        this.screenFlashAlpha = 0.28;
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        this.vfx.spawnAuraRing(f.x, f.y - 34, 0xc084fc, 115);
        this.vfx.spawnAuraRing(f.x, f.y - 34, 0x38bdf8, 72);
        this.vfx.spawnFloatingText(
          f.x,
          f.y - 118,
          `HỒI SINH (40% HP) · CÒN ${this.voidLives} MẠNG`,
          0xe9d5ff,
          20
        );
        sound.playDash();
        this.pushEvent('wave', `RƠI VỰC! HỒI SINH 40% HP · CÒN ${this.voidLives}/${this.voidMaxLives} MẠNG`);
        this.emitHud(true);
      } else {
        f.hp = 0;
        f.vx = 0;
        f.vy = 0;
        f.state = 'death';
        f.stateTime = 0;
        f.stateDuration = 0.6;
        this.phase = 'gameover';
        this.slowMoTimer = 0.45;
        sound.stopAllSkillAudio(0.12);
        this.pushEvent('ko', canRevive(f) ? 'RƠI VỰC — HẾT MẠNG!' : 'SÉT HƯ KHÔNG — KHÔNG THỂ HỒI SINH!');
        this.syncBgmScene();
        this.emitHud(true);
      }
      return;
    }

    // Living flying enemies swoop back up instead of dying to void gravity
    if (isFlyingArchetype(f.archetype) && !f.killed && f.hp > 0 && f.state !== 'death') {
      f.y = this.terrain.voidRocks.fallDeathY - 65;
      f.vy = -460;
      f.vx *= 0.4;
      f.flyPhase = 'recover';
      f.flyTimer = 0.55;
      return;
    }

    // Non-player fighter fell into void abyss
    if ((f.isBoss && f.hp > 0 && !f.killed) || f.isDummy) {
      const safe = this.terrain.voidRocks.findNearestSafeRock(f.x);
      if (safe) {
        f.x = safe.x;
        f.y = safe.y;
      }
      f.vx = 0;
      f.vy = 0;
      f.state = 'idle';
      f.currentAttack = null;
      this.vfx.spawnAuraRing(f.x, f.y - 36, f.palette.outline, 105);
      return;
    }

    if (f.killed) {
      f.state = 'death';
      f.stateTime = 0;
      f.vx = f.vy = 0;
    } else if (f.state !== 'death') {
      this.vfx.spawnFloatingText(f.x, this.arena.groundY + 70, 'RƠI VỰC!', 0xc084fc, 19);
      this.handleEnemyKilled(this.player, f, f.facing);
    }
  }

  /**
   * Reduces horizontal & upward knockback when the player is hit near a rock/platform edge
   * (especially toward the cliff edge) so ledge fights feel fair and controllable.
   */
  private computePlayerEdgeAwareKnockback(
    target: Fighter,
    rawVx: number,
    rawVy: number
  ): { vx: number; vy: number } {
    if (isPveEnemy(target)) return { vx: rawVx * (1 - PVE_BALANCE.ccResistance), vy: rawVy * (1 - PVE_BALANCE.ccResistance) };
    if (target.isPlayer) {
      rawVx *= this.mapPhysics?.getPlayerKnockbackScale() ?? 1;
    }
    if (!target.isPlayer || !this.terrain.enabled) {
      return { vx: rawVx, vy: rawVy };
    }
    const kbDir: 1 | -1 = (Math.sign(rawVx) || target.facing) as 1 | -1;
    const ledge = this.terrain.getLedgeProximity(String(target.id), target.x, target.y, kbDir);
    if (ledge.onElevatedSurface && ledge.distToEdge <= 76) {
      // Smoothly reduce knockback near the rim (0.36x right at the edge -> 0.58x at 76px)
      const edgeFactor = Math.max(0, Math.min(1, ledge.distToEdge / 76));
      const horizScale = 0.36 + edgeFactor * 0.22;
      const vertScale = ledge.isVoidMode ? 0.52 : 0.72;
      return {
        vx: rawVx * horizScale,
        vy: rawVy < 0 ? rawVy * vertScale : rawVy,
      };
    }
    return { vx: rawVx, vy: rawVy };
  }

  private isFighterGrounded(f: Fighter): boolean {
    const dropTimer = f.isPlayer ? this.playerDropThroughTimer : f.dropThroughTimer;
    if (this.terrain.isVoidFloatingMode()) {
      return this.terrain.isStandingOnPlatform(f.x, f.y, dropTimer, String(f.id));
    }
    return f.y >= this.aodawaFloorY(f.x) - 2 || this.terrain.isStandingOnPlatform(f.x, f.y, dropTimer, String(f.id));
  }

  private isAirborne(f: Fighter): boolean {
    if (this.terrain.isVoidFloatingMode()) {
      return !this.isFighterGrounded(f);
    }
    return !this.isFighterGrounded(f) && f.y < this.aodawaFloorY(f.x) - 14;
  }

  private performPlayerJump(): void {
    if (this.enemyTraits.isPlayerRooted() || this.enemyTraits.isPlayerGrabbed()) return;
    const p = this.player;
    this.playerCoyoteTimer = 0;
    this.playerJumpBufferTimer = 0;
    this.terrain.clearFighterStanding(String(p.id));
    // Alkone gets +34% jump when daggers active; Ronin leaps +22% higher!
    const boost =
      this.characterId === 'alkone' && this.triangleDaggers.length > 0
        ? 1.34
        : this.characterId === 'ronin'
        ? 1.22
        : 1.0;
    p.vy = JUMP_VELOCITY * boost;
    p.state = 'jump';
    p.stateTime = 0;
    p.stateDuration = 0.4;
    p.airComboUsed = false;
    p.airSkillUsed = false;
    sound.playJump();
    this.vfx.spawnDust(p.x, p.y, 0, boost > 1 ? 11 : 7);
    if (boost > 1) {
      this.vfx.spawnAuraRing(p.x, p.y - 4, 0xf43f5e, 75);
    }
  }

  private tryJump(): void {
    if (this.isPlayerTimeFrozen()) return;
    if (this.enemyTraits.isPlayerRooted() || this.enemyTraits.isPlayerGrabbed()) return;
    const p = this.player;
    // During Aether Q 7s Storm Flight, W controls continuous mid-air altitude instead of ground jump!
    if (this.characterId === 'aether' && this.aetherStormTimer > 0) return;

    const onPlatform = this.terrain.isStandingOnPlatform(
      p.x,
      p.y,
      this.playerDropThroughTimer,
      String(p.id)
    );
    const holdingDown =
      this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualMoveY > 0;
    if (
      onPlatform &&
      holdingDown &&
      !this.isPlayerActionLocked(p) &&
      !p.currentAttack &&
      this.terrain.hasSurfaceBelow(p.x, p.y)
    ) {
      // Smooth one-way platform drop-through (S + Space or Down + Jump)!
      this.playerDropThroughTimer = 0.24;
      this.playerCoyoteTimer = 0;
      this.playerJumpBufferTimer = 0;
      this.terrain.clearFighterStanding(String(p.id));
      p.y += 5;
      p.vy = 130;
      p.state = 'fall';
      sound.playDash();
      return;
    }

    const canJumpNow =
      !this.isPlayerActionLocked(p) &&
      !p.currentAttack &&
      (this.isFighterGrounded(p) || this.playerCoyoteTimer > 0);

    if (canJumpNow) {
      this.performPlayerJump();
    } else {
      // Buffer jump input so pressing Jump slightly before landing fires cleanly on touchdown!
      this.playerJumpBufferTimer = StickmanGameEngine.JUMP_BUFFER_SEC;
    }
  }

  /** Universal High-Skill Active Deflect (K / C / RMB): 0.24s Golden Perfect Window + 0.24s Guard Hold. */
  private tryDeflect(): void {
    if (this.isPlayerTimeFrozen()) return;
    const p = this.player;
    if (p.state === 'kazetsuStormSlash' || (this.mode === 'pvp_local' && p.state === 'impaled')) return;
    if (this.characterId === 'juraen' && this.juraen.aimingE) {
      this.juraen.cancelELeapAim();
      return;
    }
    if (
      p.state === 'death' ||
      p.state === 'knockback' ||
      p.state === 'getup' ||
      p.state === 'stunned' ||
      p.state === 'skillQ' ||
      p.state === 'airSkillQ'
    ) {
      return;
    }
    if (p.currentAttack) {
      const canCancelIntoDeflect =
        p.currentAttack.slashStyle !== 'ultimate' &&
        p.currentAttack.slashStyle !== 'airUltimate' &&
        p.stateTime >= p.stateDuration * 0.42;
      if (!canCancelIntoDeflect) {
        this.combatFeel.queueInput('deflect');
        return;
      }
      this.stopEndedAttackAudio(p, p.currentAttack);
      p.currentAttack = null;
      p.bufferedAttack = false;
    }
    if (!this.combatFeel.triggerDeflect()) return;

    const nearest = this.findNearestEnemy(p.x);
    if (nearest && Math.abs(nearest.x - p.x) < 340) {
      p.facing = nearest.x >= p.x ? 1 : -1;
    }
    p.state = 'block';
    p.stateTime = 0;
    p.stateDuration = 0.36;
    p.vx *= 0.35;
    sound.playBlock();
    this.vfx.spawnAuraRing(p.x + p.facing * 26, p.y - 54, 0xfacc15, 58);
  }

  private flushBufferedCombatAction(): void {
    const act = this.combatFeel.peekBuffered();
    if (!act || !this.player || this.phase !== 'playing' || this.paused) return;
    if (this.player.state === 'death' || this.player.state === 'knockback' || this.player.state === 'stunned') return;
    if (act === 'skillQ' && this.characterId === 'kensei' &&
      kenseiQAction(this.player.state, Boolean(this.player.currentAttack), this.attackCooldown,
        this.kensei.isParryActive() || this.kensei.isWhiffVulnerable(), this.kensei.domainTimer > 0,
        this.phase === 'playing' ? this.skillQCooldown : 0,
        this.phase === 'playing' ? this.energy : 100) !==
      (this.kensei.domainTimer > 0 ? 'basic' : 'domain')) return;
    const consumed = this.combatFeel.consumeBuffered();
    if (!consumed) return;
    if (consumed === 'deflect') this.tryDeflect();
    else if (consumed === 'dodge') this.tryDodge();
    else if (consumed === 'attack') this.tryPlayerAttack(this.hasMousePos ? this.getMouseWorldPos() : undefined);
    else if (consumed === 'skillE') this.trySkillE();
    else if (consumed === 'skillQ') this.trySkillQ();
  }

  private holdingRoninFollowup(): boolean {
    const action = this.combatFeel.peekBuffered();
    const spec = this.player?.currentAttack;
    return this.characterId === 'ronin' && !!spec && !!roninStroke(spec.state) && this.roninConnected &&
      (action === 'skillE' || action === 'dodge');
  }

  private waitForRoninRecovery(action: 'dodge' | 'skillE'): boolean {
    const p = this.player;
    const spec = p.currentAttack;
    if (this.characterId !== 'ronin' || this.phase !== 'playing' || !spec || !roninStroke(spec.state)) return false;
    // A real contact can cut only the recovery tail. A whiff must play to completion.
    if (!this.roninConnected || this.hitstopTimer > 0 || p.stateTime * p.attackSpeedScale < spec.activeEnd) {
      p.bufferedAttack = false;
      this.combatFeel.queueInput(action);
      return true;
    }
    this.combatFeel.clearBuffer();
    this.stopEndedAttackAudio(p, spec);
    p.bufferedAttack = false;
    const recovery = spec.recoveryCooldown * this.getEffectiveCooldownMult();
    this.attackCooldown = Math.max(this.attackCooldown, recovery);
    this.attackMaxCooldown = recovery;
    return false;
  }

  private tryDodge(): void {
    if (this.isPlayerTimeFrozen()) return;
    const p = this.player;
    if (p.state === 'kazetsuStormSlash' || (this.mode === 'pvp_local' && p.state === 'impaled')) return;
    // If Ronin is currently hovering in Q (7s Manual Aim) -> pressing Q again ALSO launches 15 swords straight at cursor!
    if (this.characterId === 'ronin' && this.roninAimingQTimer > 0 && !this.roninQSwordsFired) {
      const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: this.arena.groundY - 40 };
      this.fireRoninAimedSwords(mw);
      return;
    }

    if (
      p.state === 'death' ||
      p.state === 'skillQ' ||
      p.state === 'airSkillQ' ||
      p.state === 'knockback' ||
      p.state === 'getup' ||
      p.state === 'stunned'
    ) {
      return;
    }
    if (this.dodgeCooldown > 0 || this.waitForRoninRecovery('dodge')) return;
    if (this.characterId === 'juraen' && this.juraen.aimingE) {
      this.juraen.cancelELeapAim();
    }
    if (this.characterId === 'huyiyang' && this.huyiyang.chargeStanceActive) {
      this.cancelHuyiyangChargeQ(true);
    }

    const moveDir = this.getMoveInput();
    const nearestE = this.findNearestEnemy(p.x);
    let travelDir: 1 | -1 = moveDir !== 0 ? moveDir : p.facing;
    let dodgeDir: 1 | -1 = 1;

    if (moveDir !== 0 && nearestE && Math.abs(nearestE.x - p.x) < 620) {
      const enemySide: 1 | -1 = nearestE.x >= p.x ? 1 : -1;
      if (moveDir !== enemySide) {
        // Holding away from enemy -> acrobatic backward somersault while staying locked onto enemy!
        p.facing = enemySide;
        dodgeDir = -1;
        travelDir = moveDir;
      } else {
        p.facing = moveDir;
        dodgeDir = 1;
        travelDir = moveDir;
      }
    } else if (moveDir !== 0) {
      if (moveDir !== p.facing && !nearestE) {
        p.facing = moveDir;
      }
      dodgeDir = moveDir === p.facing ? 1 : -1;
      travelDir = moveDir;
    }

    this.combatFeel.cancelDeflect();
    p.currentAttack = null;
    p.bufferedAttack = false;
    this.tacticDodgeUsed = false;
    p.state = 'dodge';
    p.dodgeDir = dodgeDir;
    p.dodgeStyle = p.dodgeStyle === 'roll' ? 'slide' : p.dodgeStyle === 'slide' ? 'hop' : 'roll';
    p.stateTime = 0;
    p.stateDuration = this.characterId === 'alkone' ? 0.25 : 0.32;
    p.invincibleTimer = 0.36 + this.relicMods.dodgeIframeBonus;
    p.vx = travelDir * DODGE_SPEED * this.stats.dodgeSpeedMult;
    this.dodgeCooldown = this.baseDodgeCooldown * this.stats.cooldownMult * this.relicMods.dodgeCdMult;

    // Denrai Cowboy Dodge Roll -> INSTANT RELOAD + Backward Retreat Focus (+30% Vision + Shield-Pierce 11s!)
    if (this.characterId === 'denrai') {
      if (this.denraiAmmo < this.denraiMaxAmmo || this.denraiReloadTimer > 0) {
        this.denraiAmmo = this.denraiMaxAmmo;
        this.denraiReloadTimer = 0;
        if (this.showFighterMovementVfx(p)) this.vfx.spawnFloatingText(p.x, p.y - 106, 'INSTANT RELOAD!', 0xfef08a, 18);
      }
      if (nearestE && (dodgeDir === -1 || (nearestE.x - p.x) * travelDir < 0)) {
        this.activateDenraiBackstepFocus();
      }
    }
    if (this.characterId === 'tfuneon' && (this.tfuneon.ammo < this.tfuneon.maxAmmo || this.tfuneon.isReloading())) {
      this.tfuneon.ammo = this.tfuneon.maxAmmo;
      this.tfuneon.reloadTimer = 0;
      this.vfx.spawnFloatingText(p.x, p.y - 106, 'NẠP ĐẠN NHANH (6/6)!', 0x60a5fa, 17);
    }
    if (this.characterId === 'kazetsu') {
      this.kazetsu.onDodge();
    }
    if (this.characterId === 'nagozae') {
      this.nagozae.spawnClone(p.x, p.y, p.facing);
    }

    sound.playDash(true);
    if (this.showFighterMovementVfx(p)) {
      this.vfx.spawnDodgeArc(p.x, p.y, travelDir, {
        outer: p.palette.slashOuter,
        mid: p.palette.outline,
        core: p.palette.slashCore,
      });
      this.vfx.spawnDust(p.x, this.arena.groundY, -travelDir, 8);
    }
  }

  private releaseAchikoQ(aim?: Vec2): void {
    const p = this.player;
    if (p.state !== 'achikoAimQ' || p.currentAttack?.state !== 'achikoAimQ') return;
    const point = aim ?? this.achikoAimPoint();
    if (Math.abs(point.x - p.x) > 3) p.facing = point.x > p.x ? 1 : -1;
    this.sonLam.prepare(point);
    this.energy = 0;
    this.skillQCooldown = CHARACTER_DEFINITIONS.achiko.stats.baseCdQ * this.getEffectiveCooldownMult();
    this.applySkillHpCost();
    this.beginAttack(p, PLAYER_ATTACKS.achikoSkillQ);
  }

  private achikoAimPoint(): Vec2 {
    const p = this.player;
    return this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 450, y: p.y - 48 };
  }

  private achikoAimEffect(p: Fighter) {
    const a = this.sonLam.getAimAngle(p);
    const y = p.y - 48;
    return { shape: 'aim' as const, x: p.x, y, end: { x: p.x + Math.cos(a) * 1800, y: y + Math.sin(a) * 1800 } };
  }

  private trySonLamAction(hero: SonLamId, action: SonLamAction, clickWorld?: Vec2): void {
    const p = this.player;
    if (hero === 'moutte' && action === 'q') {
      if (this.phase === 'lobby') {
        const dummy = this.enemies.find((enemy) => enemy.isDummy);
        const origin = this.moutteCenter(p);
        this.moutte.aiming = true;
        this.moutte.lock(origin, dummy ? { ...this.moutteCenter(dummy), id: dummy.id } :
          { x: origin.x + p.facing * 300, y: origin.y, id: -1 });
        this.moutte.aiming = false;
        this.moutte.fire();
        return;
      }
      if (this.moutte.lockRemaining > 0) {
        this.fireMoutteQ();
      } else if (this.moutte.aiming) {
        this.moutte.aiming = false;
        this.skillQCooldown = CHARACTER_DEFINITIONS.moutte.stats.baseCdQ * this.getEffectiveCooldownMult() / 2;
      } else if (!this.isPlayerActionLocked(p) && !this.moutte.hasVision &&
                 this.skillQCooldown <= 0 && this.energy >= this.maxEnergy) {
        this.moutte.aiming = true;
      }
      this.emitHud(true);
      return;
    }
    if (!p || this.isPlayerActionLocked(p)) return;
    if (hero === 'aodawa' && this.isAodawaPlacing()) {
      if (action === 'q') this.cancelAodawaAim();
      if (action === 'basic' && clickWorld && this.clock >= (p.aodawaNextPlacementAt ?? 0) &&
        this.aodawaPlacementY(clickWorld) !== undefined) {
        const index = AODAWA_Q.columns - (p.aodawaColumnsLeft ?? 0);
        if (index === 0) {
          if (this.energy < this.maxEnergy || this.skillQCooldown > 0) return;
          this.skillQCooldown = CHARACTER_DEFINITIONS.aodawa.stats.baseCdQ * this.getEffectiveCooldownMult();
          this.energy = 0;
          this.applySkillHpCost();
        }
        p.facing = this.getPointFacing(p, clickWorld) ?? p.facing;
        p.aodawaColumnsLeft = AODAWA_Q.columns - index - 1;
        p.aodawaNextPlacementAt = this.clock + AODAWA_Q.placementDelay;
        this.sonLam.plantAodawaColumn(clickWorld.x, index, true);
        const vx = p.vx;
        this.beginAttack(p, { ...PLAYER_ATTACKS.aodawaSkillQ, duration: 0.23 });
        p.vx = vx;
      }
      return;
    }
    if (hero === 'achiko' && p.state === 'achikoAimQ') {
      if (action === 'q' || action === 'basic') this.releaseAchikoQ(clickWorld);
      return;
    }
    if (p.currentAttack) {
      if (action === 'basic' && p.currentAttack.nextCombo) p.bufferedAttack = true;
      return;
    }
    if (this.phase === 'playing') {
      if (action === 'basic' && this.attackCooldown > 0) return;
      if (action === 'e' && this.skillECooldown > 0) return;
      if (action === 'q' && (this.skillQCooldown > 0 || this.energy < this.maxEnergy)) return;
    }
    if (hero === 'aodawa' && action === 'q' && this.phase === 'playing') {
      p.aodawaColumnsLeft = AODAWA_Q.columns;
      p.aodawaNextPlacementAt = this.clock;
      this.beginAttack(p, PLAYER_ATTACKS.aodawaAimQ);
      this.vfx.spawnFloatingText(p.x, p.y - 122, 'MỖI CLICK ĐẶT MỘT CỘT ĐÁ', p.palette.outline, 17);
      return;
    }
    if (hero === 'achiko' && action === 'q' && this.phase === 'playing') {
      this.sonLam.prepare(this.achikoAimPoint());
      this.beginAttack(p, PLAYER_ATTACKS.achikoAimQ);
      this.vfx.spawnFloatingText(p.x, p.y - 122, 'NGẮM · BẤM ĐÁNH / Q ĐỂ BẮN', p.palette.outline, 17);
      return;
    }
    const autoTarget = hero === 'aodawa' && action === 'e' ? this.findNearestEnemy(p.x) : undefined;
    const aim = clickWorld ?? (this.hasMousePos ? this.getMouseWorldPos() : autoTarget ? { x: autoTarget.x, y: autoTarget.y - 48 } : {
      x: hero === 'aodawa' && action === 'q' ? LOBBY_DUMMY_X : p.x + p.facing * (action === 'basic' ? 320 : 225),
      y: p.y - 48,
    });
    if (Math.abs(aim.x - p.x) > 5) p.facing = aim.x > p.x ? 1 : -1;
    if (hero === 'moutte') this.moutte.aim = aim;
    else this.sonLam.prepare(aim);
    if (this.phase === 'playing' && action !== 'basic') {
      const stats = CHARACTER_DEFINITIONS[hero].stats;
      if (action === 'e') this.skillECooldown = stats.baseCdE * this.getEffectiveCooldownMult();
      else {
        this.skillQCooldown = stats.baseCdQ * this.getEffectiveCooldownMult();
        this.energy = 0;
      }
      this.applySkillHpCost();
    }
    const spec = hero === 'moutte' && action === 'basic' && this.moutte.nextUsesLeftHand()
      ? PLAYER_ATTACKS.moutteStrikeL : sonLamAttack(hero, action, this.isAirborne(p));
    this.beginAttack(p, spec);
    if (hero === 'aodawa' && action === 'e') {
      this.prepareAodawaLeap(p, aim.x, !clickWorld && this.hasMousePos && this.phase === 'playing');
    }
  }

  private cancelAodawaAim(): void {
    const p = this.player;
    if (!this.isAodawaPlacing()) return;
    p.aodawaColumnsLeft = 0;
    if (p.state !== 'aodawaAimQ') return;
    p.currentAttack = null;
    p.state = this.isFighterGrounded(p) ? 'idle' : 'fall';
    p.stateTime = 0;
  }

  private isAodawaPlacing(): boolean {
    const p = this.player;
    return Boolean(p?.aodawaColumnsLeft && (p.state === 'aodawaAimQ' || p.state === 'aodawaSkillQ'));
  }

  private aodawaPlacementY(point: Vec2): number | undefined {
    if (point.x < this.arena.arenaLeft || point.x > this.arena.arenaRight) return;
    if (!this.terrain.isVoidFloatingMode()) return this.aodawaFloorY(point.x);
    return this.terrain.voidRocks.getUndeformedSurfaceNearFeet(point.x, point.y);
  }

  private fighterHead(f: Fighter) {
    return { ...f.joints.head, radius: RIG_DIMS.headRadius * f.scale };
  }

  private sonLamTargets() {
    return this.targetableEnemies().filter((target) => target.state !== 'death' && target.hp > 0 && !target.killed)
      .map((target) => ({ id: target.id, x: target.x, y: target.y, isBoss: target.isBoss,
        invincibleTimer: target.invincibleTimer, head: this.fighterHead(target),
      }));
  }

  private trackPvpShot(target: Fighter, hpBefore: number, path: SonLamShotPath): void {
    const damage = hpBefore - target.hp;
    if (damage > 0 && this.mode === 'pvp_local' && target === this.enemies[0]) {
      this.pvpShots.push({ path, damage });
    }
  }

  private stopSonLamShot(path: SonLamShotPath, damage: number): boolean {
    if (this.characterId !== 'futugo') return false;
    if (!this.sonLam.blockShot(path, damage)) return false;
    sound.playBlock();
    return true;
  }

  private sendSonLamHit(dmg: number, dir: 1 | -1, stunSec = 0, piercingArrow = false): void {
    this.pvpSync.sendHit({
      dmg, dir, stunSec, piercingArrow, heavy: stunSec > 0, isCrit: false, isPhysical: dmg > 0,
      kbX: dmg > 0 ? dir * 120 : 0, kbY: 0, slowSec: 0, burnDps: 0, burnSec: 0,
      poisonSec: 0, atkDebuffSec: 0, physVulnSec: 0, combatWeakenSec: 0,
    });
  }

  private applyAchikoBleed(target: Fighter, seconds: number, dps: number): void {
    if (this.isTakayoRobot(target)) return;
    if (seconds <= 0 || dps <= 0 || !Number.isFinite(seconds + dps)) return;
    target.achikoBleed = {
      remaining: Math.max(target.achikoBleed?.remaining ?? 0, Math.min(3, seconds)),
      dps: Math.max(target.achikoBleed?.dps ?? 0, Math.min(40, dps)),
      tick: target.achikoBleed?.tick ?? 0,
    };
  }

  private aodawaLeapRange(): number {
    if (this.mode === 'pvp_local') return 710 * AODAWA_E.vision * AODAWA_BASIC.vision;
    const normalView = (this.app?.screen.width ?? 960) * 0.5 / (this.world.scale.x || 1);
    return normalView * AODAWA_E.vision;
  }

  private prepareAodawaLeap(f: Fighter, aimX: number, trackAim = false): void {
    const range = this.aodawaLeapRange();
    const origin = { x: f.x, y: f.y };
    const x = this.aodawaLeapDestination(origin.x, f.facing, aimX, range);
    f.aodawaLeap = { from: origin, to: { x, y: f.y }, blocked: false, range, trackAim };
    this.terrain.clearFighterStanding(String(f.id));
    this.vfx.spawnDust(f.x, f.y, -f.facing, 7);
  }

  private aodawaLeapDestination(originX: number, facing: 1 | -1, aimX: number, range: number): number {
    const travel = Math.max(0, Math.min(range, (aimX - originX) * facing) - 54);
    const x = Math.max(this.arena.arenaLeft + 44, Math.min(this.arena.arenaRight - 44, originX + facing * travel));
    const rock = this.terrain.isVoidFloatingMode() ? this.terrain.voidRocks.getSpawnSurfaceNear(x) : null;
    return rock && (rock.x - originX) * facing >= 0 && Math.abs(rock.x - originX) <= travel + 36 ? rock.x : x;
  }

  private aodawaFloorY(x: number): number {
    const baseGround = this.arena.getGroundYAt ? this.arena.getGroundYAt(x) : this.arena.groundY;
    return baseGround - aodawaStoneHeight(x, this.aodawaStoneSteps);
  }

  private aodawaLandingY(x: number, fromY: number): number {
    if (this.terrain.isVoidFloatingMode()) {
      const rock = this.terrain.voidRocks.getSpawnSurfaceNear(x);
      return rock && Math.abs(rock.x - x) < 12 ? rock.y : fromY;
    }
    let y = this.aodawaFloorY(x);
    for (const platform of this.terrain.platforms) {
      if (x >= platform.x && x <= platform.x + platform.width && platform.y >= fromY - 25) {
        y = Math.min(y, platform.y);
      }
    }
    return y;
  }

  private limitAodawaMovement(fromX: number, toX: number, feetY: number): number {
    if (!this.aodawaStoneSteps.length) return toX;
    if (this.terrain.isVoidFloatingMode()) return this.terrain.voidRocks.limitStoneMovement(fromX, toX, feetY);
    return aodawaWallLimit(fromX, toX, feetY, this.arena.groundY, this.aodawaStoneSteps);
  }

  private stoneStopsBlink(fighter: Fighter, x: number, y: number, showCue = false): boolean {
    if (!this.aodawaStoneSteps.length) return false;
    const to = { x, y };
    const blocked = this.terrain.isVoidFloatingMode()
      ? this.terrain.voidRocks.stoneStopsBlink(fighter, to, 90 * fighter.scale)
      : aodawaBlocksBlink(fighter, to, this.aodawaStoneSteps, () => this.arena.groundY, undefined, undefined, undefined, 90 * fighter.scale);
    if (blocked && showCue) this.vfx.spawnFloatingText(fighter.x, fighter.y - 102, 'ĐÁ CHẶN DỊCH CHUYỂN', 0xe9ab79, 16);
    return blocked;
  }

  private aodawaRidgeBase(x: number, feetY: number): number | undefined {
    if (!this.terrain.isVoidFloatingMode()) return this.arena.groundY;
    return this.terrain.voidRocks.getUndeformedSurfaceNearFeet(x, feetY);
  }

  private applyAodawaImpact(
    target: Fighter, impact: NonNullable<SonLamHit['aodawa']>, dir: 1 | -1, ridgeTopY?: number,
  ): void {
    if (target.hp <= 0 || this.isFighterControlImmune(target)) return;
    const slam = impact === 'slam';
    if (slam) target.aodawaSlamSlow = Math.max(target.aodawaSlamSlow ?? 0, AODAWA_E.slowSeconds);
    else target.aodawaWeaken = AODAWA_Q.weakenSeconds;
    if (target.isBoss || this.isEnemyHardControlImmune(target)) {
      target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, slam ? AODAWA_E.slowSeconds : 2);
      return;
    }
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.telegraphTimer = 0;
    target.aiAnimTimer = 0;
    target.state = 'knockback';
    target.stateTime = 0;
    if (!slam && ridgeTopY !== undefined) target.y = Math.min(target.y, ridgeTopY);
    target.vx = slam ? dir * 880 : 0;
    target.vy = slam ? -380 : -560;
    target.aodawaLaunched = true;
    this.terrain.clearFighterStanding(String(target.id));
  }

  private aodawaAttackMultiplier(f?: Fighter): number {
    return (f?.aodawaWeaken ? AODAWA_Q.weakenMultiplier : 1);
  }

  private controlMoveMultiplier(f: Fighter): number {
    const slow = f.bossControlSlowTimer ? AODAWA_Q.bossSlowMultiplier : f.aodawaSlamSlow ? AODAWA_E.slowMultiplier : 1;
    const multiplier = slow * (f.aodawaWeaken ? AODAWA_Q.weakenMultiplier : 1);
    const slowed = f.slowTimer > 0;
    if (isPveEnemy(f)) return resistSlow(multiplier) * (slowed ? resistSlow(0.6) : 1);
    return multiplier * (slowed ? 0.6 : 1);
  }

  private tickHeroControlDebuffs(f: Fighter, dt: number): void {
    if (f.aodawaSlamSlow) f.aodawaSlamSlow = Math.max(0, f.aodawaSlamSlow - dt);
    if (f.bossControlSlowTimer) f.bossControlSlowTimer = Math.max(0, f.bossControlSlowTimer - dt);
    if (f.aodawaWeaken) f.aodawaWeaken = Math.max(0, f.aodawaWeaken - dt);
  }

  private buildDuelSonLamContext(rival: Fighter): SonLamContext {
    const target = this.player;
    const stats = CHARACTER_DEFINITIONS[rival.stance].stats;
    return {
      player: rival,
      targets: target.hp <= 0 || target.state === 'death' || this.isDenraiStealthed(target) ? [] : [{
        id: target.id, x: target.x, y: target.y, isBoss: target.isBoss,
        invincibleTimer: target.invincibleTimer, head: this.fighterHead(target),
      }],
      clampX: (x) => Math.min(this.arena.arenaRight - 12, Math.max(this.arena.arenaLeft + 12, x)),
      surfaceY: (x) => this.aodawaFloorY(x),
      ridgeBaseY: (x, y) => this.aodawaRidgeBase(x, y),
      energy: () => {},
      recoil: (velocity) => { rival.vx = velocity; },
      cue: (point, radius) => this.vfx.spawnAuraRing(point.x, point.y, rival.palette.outline, radius),
      hit: (_, hit) => {
        if (hit.shot && (this.stopSonLamShot(hit.shot, stats.baseAtk * hit.power) ||
          this.sonLam.strikeSpirits(hit.shot.from, hit.shot.to, 24, stats.baseAtk * hit.power))) return false;
        if ((!hit.undodgeable && target.invincibleTimer > 0) ||
          (!hit.piercing && this.checkPlayerDefenseNegation(rival, target, hit.undodgeable))) return false;
        const before = target.hp;
        const spec = sonLamAttack(rival.stance as SonLamId, hit.aodawa === 'ridge' ? 'q' : hit.skill ? 'e' : 'basic');
        this.resolveIncomingHit(rival, target, {
          ...spec, damage: Math.round(stats.damageMult * (stats.baseAtk * hit.power + (hit.flatAttack ?? 0))),
          heavy: Boolean(hit.heavy), knockbackX: 70, knockbackY: 0, piercesArmor: hit.piercing,
        });
        if (target.hp >= before) return false;
        if (hit.aodawa) this.applyAodawaImpact(target, hit.aodawa, target.x >= rival.x ? 1 : -1, hit.ridgeTopY);
        if (hit.slow && !this.isFighterControlImmune(target)) target.slowTimer = Math.max(target.slowTimer, hit.slow);
        if (hit.stun && target.hp > 0 && !this.isTakayoRobot(target)) {
          target.state = 'stunned';
          target.currentAttack = null;
          target.stateTime = 0;
          target.stunTimer = Math.max(target.stunTimer, hit.stun);
        }
        if (hit.bleed) this.applyAchikoBleed(target, hit.bleed.seconds, stats.baseAtk * hit.bleed.dpsScale);
        return true;
      },
    };
  }

  private buildSonLamContext(): SonLamContext {
    const p = this.player;
    return {
      player: p,
      targets: this.sonLamTargets(),
      clampX: (x) => Math.min(this.arena.arenaRight - 12, Math.max(this.arena.arenaLeft + 12, x)),
      surfaceY: (x) => this.terrain.isVoidFloatingMode()
        ? (this.terrain.voidRocks.getSpawnSurfaceNear(x)?.y ?? this.arena.groundY)
        : this.aodawaFloorY(x),
      ridgeBaseY: (x, y) => this.aodawaRidgeBase(x, y),
      energy: (amount) => { this.energy = Math.min(this.maxEnergy, this.energy + amount * this.stats.energyGainMult); },
      recoil: (velocity) => { p.vx = velocity; },
      cue: (point, radius, label) => {
        this.vfx.spawnAuraRing(point.x, point.y, p.palette.outline, radius);
        if (label) this.vfx.spawnFloatingText(point.x, point.y - 46, label, p.palette.outline, 17);
      },
      hit: (candidate, hit) => {
        const target = this.enemies.find((enemy) => enemy.id === candidate.id);
        if (!target || (!hit.undodgeable && target.invincibleTimer > 0) || target.state === 'death' || target.hp <= 0) return false;
        const physical = CHARACTER_DEFINITIONS[this.characterId].stats.damageType === 'physical';
        const armor = hit.piercing ? 0 : physical ? target.armor : target.magicArmor;
        const guard = !hit.piercing && target.state === 'block' && (p.x - target.x) * target.facing > 0 ? 0.56 : 1;
        const damage = (this.stats.baseAtk * hit.power + (hit.flatAttack ?? 0)) * this.getEffectiveDamageMult() *
          (hit.skill ? this.stats.skillDmgMult : 1) * guard * 100 / (100 + Math.max(0, armor));
        const before = target.hp;
        const dir = target.x >= p.x ? 1 : -1;
        const extraLifesteal = this.characterId === 'achiko' && this.sonLam.quickdraw ? ACHIKO_Q.lifesteal : 0;
        if (hit.piercing && this.mode === 'pvp_local') {
          this.sendSonLamHit(Math.round(damage), dir, ACHIKO_Q.stun, true);
          this.vfx.spawnImpact(target.x, target.y - 52, dir, p.palette, true, this.stats.vfxScale);
          healLivingFighter(p, Math.min(before, Math.floor(damage)) * extraLifesteal);
          return true;
        }
        this.applyNewHeroDirectDamage(target.id, damage, dir * 70, 0, hit.stun ?? 0, Boolean(hit.piercing || hit.aodawa || hit.heavy), {
          isPhysical: physical, preserveMotion: hit.preserveMotion || target.isBoss || Boolean(hit.aodawa), extraLifesteal, forceCrit: hit.crit,
        });
        if (hit.undodgeable && target.hp < before && this.mode === 'pvp_local') this.pvpMoutteLockedHit = true;
        if (hit.slow && target.hp < before && !this.isFighterControlImmune(target)) {
          if (target.isBoss) target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, hit.slow);
          else target.slowTimer = Math.max(target.slowTimer, hit.slow);
        }
        if (hit.aodawa) {
          this.applyAodawaImpact(target, hit.aodawa, dir, hit.ridgeTopY);
          if (this.mode === 'pvp_local' && target === this.enemies[0]) this.pvpAodawaImpact = hit.aodawa;
        }
        if (hit.bleed) {
          const dps = this.stats.baseAtk * hit.bleed.dpsScale;
          if (this.mode === 'pvp_local') this.pvpAchikoBleed = { seconds: hit.bleed.seconds, dps };
          else this.applyAchikoBleed(target, hit.bleed.seconds, dps);
        }
        if (hit.shot) this.trackPvpShot(target, before, hit.shot);
        return this.characterId !== 'moutte' || target.hp < before;
      },
    };
  }

  private moutteCenter(f: Fighter): Vec2 {
    return { x: f.x, y: f.y - 57 * f.scale };
  }

  private mouttePoseOverride(f: Fighter, aiming: boolean, release?: number): { state: FighterState; time: number } | undefined {
    if (f.stance !== 'moutte' || this.isPlayerActionLocked(f) || f.state === 'dodge' || f.state === 'block') return;
    if (release !== undefined) return { state: 'moutteSkillQ', time: release };
    if (aiming && !f.currentAttack) return { state: 'moutteAimQ', time: 0 };
    return undefined;
  }

  private lockMoutteTarget(point: Vec2): boolean {
    const p = this.player;
    if (p.hp <= 0 || this.energy < this.maxEnergy) return false;
    const origin = this.moutteCenter(p);
    const target = this.targetableEnemies().filter((f) => f.hp > 0 && !f.killed && f.state !== 'death' &&
      Math.hypot(f.x - origin.x, this.moutteCenter(f).y - origin.y) <= MOUTTE.range &&
      ((Math.abs(f.x - point.x) <= 33 * f.scale && point.y >= f.y - 116 * f.scale && point.y <= f.y + 8 * f.scale) ||
        boxHitsHead(this.fighterHead(f), point.x, point.y, 2, 2)))
      .sort((a, b) => Math.hypot(a.x - point.x, this.moutteCenter(a).y - point.y) -
        Math.hypot(b.x - point.x, this.moutteCenter(b).y - point.y))[0];
    if (!target || !this.moutte.lock(origin, { ...this.moutteCenter(target), id: target.id })) return false;
    p.facing = this.getPointFacing(p, target) ?? p.facing;
    sound.playBlink();
    this.emitHud(true);
    return true;
  }

  private fireMoutteQ(): boolean {
    const p = this.player;
    if (p.hp <= 0 || this.isPlayerActionLocked(p) || this.energy < this.maxEnergy) return false;
    const target = this.moutte.fire();
    if (!target) return false;
    p.facing = this.getPointFacing(p, target) ?? p.facing;
    this.energy = 0;
    this.skillQCooldown = CHARACTER_DEFINITIONS.moutte.stats.baseCdQ * this.getEffectiveCooldownMult();
    this.applySkillHpCost();
    sound.playBlink();
    this.emitHud(true);
    return true;
  }

  private activateMoutte(f: Fighter, state: FighterState): void {
    if (!f.isPlayer && this.mode !== 'duel') return;
    const kit = f.isPlayer ? this.moutte : this.duelMoutte;
    const origin = this.moutteCenter(f);
    const ctx = f.isPlayer ? this.buildSonLamContext() : this.buildDuelSonLamContext(f);
    const targets = this.moutteTargets(f);
    const aim = f.isPlayer ? (kit.aim ?? { x: f.x + f.facing * MOUTTE.basicRange, y: origin.y })
      : this.moutteCenter(this.player);
    if (state === 'moutteStrike' || state === 'moutteStrikeL') {
      const hand = state === 'moutteStrikeL' ? f.joints.handL : f.joints.handR;
      kit.strike(hand, aim, targets, (id) => {
        const target = ctx.targets.find((t) => t.id === id);
        if (!target || !ctx.hit(target, { power: MOUTTE.basicPower, skill: false, preserveMotion: true })) return false;
        ctx.energy(12);
        return true;
      });
    } else if (state === 'moutteSkillE') {
      const dir = this.getPointFacing(f, aim) ?? f.facing;
      const x = ctx.clampX(f.x + dir * MOUTTE.blink);
      if (this.stoneStopsBlink(f, x, f.y, f.isPlayer)) return;
      f.x = x;
      f.vx = 0;
      this.terrain.clearFighterStanding(String(f.id));
      const destination = this.moutteCenter(f);
      kit.blink(origin, destination, f.maxHp);
      this.vfx.spawnBlinkBeam(origin.x, origin.y, destination.x, destination.y, f.palette.slashMid, f.palette.slashCore);
      sound.playBlink();
    } else if (!f.isPlayer && targets[0]) {
      kit.aiming = true;
      if (!kit.lock(origin, targets[0])) kit.aiming = false;
    }
  }

  private updateMoutte(f: Fighter, kit: MoutteController, dt: number, draw: boolean): void {
    if (f.hp <= 0 || f.state === 'death') {
      kit.reset();
      return;
    }
    if (kit.active) {
      if (!f.isPlayer && kit.lockRemaining > 0 && kit.lockRemaining <= MOUTTE.lockTime - 0.45) kit.fire();
      const ctx = f.isPlayer ? this.buildSonLamContext() : this.buildDuelSonLamContext(f);
      const handL = f.joints.handL;
      const handR = f.joints.handR;
      const launch = { x: (handL.x + handR.x) / 2 + f.facing * 7 * f.scale, y: (handL.y + handR.y) / 2 };
      const timedOut = kit.update(dt, launch, this.moutteTargets(f), (id, kind, power) => {
        const target = ctx.targets.find((t) => t.id === id);
        return target ? ctx.hit(target, {
          power, skill: true, preserveMotion: true, crit: kind === 'e', heavy: kind === 'q',
          slow: kind === 'q' ? MOUTTE.birdSlow : kind === 'e' ? MOUTTE.dashSlow : undefined,
          undodgeable: kind === 'q',
        }) : false;
      }, { ...this.moutteCenter(f), id: f.id }, (power) => {
        if (f.invincibleTimer > 0 || f.hp <= 1 || this.phase === 'lobby') return;
        const baseAtk = f.isPlayer ? this.stats.baseAtk : CHARACTER_DEFINITIONS.moutte.stats.baseAtk;
        const armor = f.isPlayer ? this.getEffectivePlayerMagicArmor() : f.magicArmor;
        const damage = Math.max(1, Math.round(baseAtk * power * 100 / (100 + armor)));
        const hpDamage = f.isPlayer ? this.absorbPlayerDamageWithShield(damage) : kit.absorb(damage);
        f.hp = Math.max(1, f.hp - hpDamage);
        this.vfx.spawnAuraRing(f.x, f.y - 48, f.palette.slashMid, 36 * f.scale);
        if (hpDamage > 0) this.spawnDamageNumber(f.x, f.y - 95, hpDamage, { kind: 'magic' });
      });
      if (timedOut && f.isPlayer) {
        this.skillQCooldown = CHARACTER_DEFINITIONS.moutte.stats.baseCdQ * this.getEffectiveCooldownMult() * 0.5;
        this.vfx.spawnFloatingText(f.x, f.y - 116, 'SƯ ĐIỂU TAN BIẾN!', 0xffcd45, 17);
        this.emitHud(true);
      }
    }
    if (draw) {
      for (const fx of kit.visuals(this.moutteCenter(f))) drawSonLamEffect(this.sonLamGraphics, fx, this.clock);
    }
  }

  private moutteTargets(f: Fighter) {
    return (f.isPlayer ? this.targetableEnemies() : [this.player])
      .filter((target) => target.hp > 0 && !target.killed && target.state !== 'death' && !this.isDenraiStealthed(target))
      .map((target) => ({ ...this.moutteCenter(target), id: target.id, head: this.fighterHead(target) }));
  }

  private updateSonLam(dt: number, draw: boolean, freezeRival = false): void {
    const rival = this.mode === 'duel' && this.phase === 'playing' ? this.enemies[0] : undefined;
    const steps: AodawaStoneStep[] = [];
    const renderEffects = (effects: ReturnType<SonLamController['visuals']>) => {
      for (const effect of effects) {
        if (effect.shape === 'ridge') steps.push(...aodawaRidgeSteps(effect.ridge));
        else if (draw) drawSonLamEffect(this.sonLamGraphics, effect, this.clock);
      }
    };
    if (draw) this.sonLamGraphics.clear();
    if (this.characterId === 'moutte') this.updateMoutte(this.player, this.moutte, dt, draw);
    if (rival?.stance === 'moutte') {
      if (!freezeRival) this.updateMoutte(rival, this.duelMoutte, dt, draw);
      else if (draw) {
        for (const effect of this.duelMoutte.visuals(this.moutteCenter(rival))) {
          drawSonLamEffect(this.sonLamGraphics, effect, this.clock);
        }
      }
    }
    if (rival && rival.stance !== 'moutte' && isSonLam(rival.stance) &&
        (rival.stance === 'aodawa' || (rival.state !== 'death' && rival.hp > 0))) {
      const ctx = this.buildDuelSonLamContext(rival);
      if (!freezeRival) this.duelSonLam.update(rival.stance, dt, ctx);
      if (draw || rival.stance === 'aodawa') renderEffects(this.duelSonLam.visuals(rival.stance, ctx.targets));
    }
    if (this.characterId !== 'moutte' && isSonLam(this.characterId) &&
        (this.characterId === 'aodawa' || this.player.state !== 'death')) {
      if (this.characterId === 'aodawa' && !this.isAodawaPlacing()) this.sonLam.finishAodawaColumns();
      const ctx = this.buildSonLamContext();
      this.sonLam.update(this.characterId, dt, ctx);
      if (draw || this.characterId === 'aodawa') renderEffects(this.sonLam.visuals(this.characterId, ctx.targets));
      const attack = this.player.currentAttack;
      if (draw && attack?.state === 'achikoSkillE' && this.player.stateTime < attack.activeStart / this.player.attackSpeedScale) {
        const path = this.sonLam.previewHawkPath(ctx);
        if (path) drawSonLamEffect(this.sonLamGraphics, path, this.clock);
      }
    }
    if (this.mode === 'pvp_local' && this.enemies[0]?.stance === 'aodawa') {
      const received = new Set<AodawaRidge>();
      for (const item of this.pvpSync.remoteLiveFx) {
        if (item.k !== 'sonLam' || item.effect.shape !== 'ridge') continue;
        const { ridge } = item.effect;
        if (!ridge || !Number.isFinite(ridge.x + ridge.age) || ridge.age < 0 ||
          !Number.isInteger(ridge.index) || ridge.index < 0 || ridge.index >= AODAWA_Q.columns) continue;
        received.add(ridge);
        const age = (this.pvpAodawaRidgeAges.get(ridge) ?? ridge.age) + dt;
        this.pvpAodawaRidgeAges.set(ridge, age);
        const remaining = ridge.remaining === undefined ? undefined : ridge.remaining - (ridge.held ? 0 : age - ridge.age);
        steps.push(...aodawaRidgeSteps({ ...ridge, age, remaining }));
      }
      for (const ridge of this.pvpAodawaRidgeAges.keys()) {
        if (!received.has(ridge)) this.pvpAodawaRidgeAges.delete(ridge);
      }
    } else {
      this.pvpAodawaRidgeAges.clear();
    }
    for (const step of steps) {
      if (this.aodawaStoneSteps.some((previous) => previous.left === step.left && previous.right === step.right)) continue;
      const x = (step.left + step.right) / 2;
      const y = this.aodawaRidgeBase(x, this.arena.groundY - 230);
      if (y === undefined) continue;
      this.vfx.spawnDust(x, y, 0, 13);
      for (const side of [-1, 0, 1]) this.vfx.spawnEmber(x + side * 19, y - 16, 0xe9ab79);
      this.shakeIntensity = Math.max(this.shakeIntensity, 10);
    }
    this.setAodawaTerrain(steps, draw);
    if (draw && this.player.state === 'achikoAimQ') {
      drawSonLamEffect(this.sonLamGraphics, this.achikoAimEffect(this.player), this.clock);
    }
    if (draw && this.isAodawaPlacing()) {
      const aim = this.hasMousePos ? this.getMouseWorldPos(false) : this.computeAimWorldFromVector();
      const y = this.aodawaPlacementY(aim);
      const color = y === undefined ? 0xe87973 : 0xffddb0;
      const groundY = y ?? this.arena.groundY;
      this.sonLamGraphics.ellipse(aim.x, groundY, 38, 9).stroke({ color, width: 2, alpha: 0.86 });
      this.sonLamGraphics.moveTo(aim.x, groundY - 32).lineTo(aim.x, groundY + 2).stroke({ color, width: 2, alpha: 0.9 });
    }
  }

  private setAodawaTerrain(steps: AodawaStoneStep[], draw: boolean): void {
    this.aodawaStoneSteps = steps;
    const voidMode = this.terrain.isVoidFloatingMode();
    this.terrain.voidRocks.setStoneSteps(voidMode ? steps : []);
    if (draw) this.arena.setStoneSteps(voidMode ? [] : steps);
  }

  private tryPlayerAttack(clickWorld?: Vec2): void {
    if (this.isPlayerTimeFrozen()) return;
    if (isSonLam(this.characterId)) {
      this.trySonLamAction(this.characterId, 'basic', clickWorld);
      return;
    }
    const p = this.player;

    // If ChinD is currently mid Blossom Dash-Through -> Left-Click right as ChinD touches enemy leaves a Blood Suture Cut & teleports to initial LMB destination!
    if (this.characterId === 'chind' && this.chindBlossomDash) {
      if (this.stoneStopsBlink(p, this.chindBlossomDash.destX, this.chindBlossomDash.destY, true)) {
        this.chindBlossomDash = null;
        return;
      }
      const cutLanded = this.chindMarks.tryTriggerDashTouchCut(this.buildChinDMarksCtx());
      if (cutLanded) {
        const dash = this.chindBlossomDash;
        this.chindBlossomDash = null;
        const oldX = p.x;
        const oldY = p.y - 48;
        p.x = dash.destX;
        p.y = dash.destY;
        p.vx = 0;
        p.vy = 0;
        p.state = p.y < this.arena.groundY - 12 ? 'fall' : 'idle';
        p.invincibleTimer = Math.max(p.invincibleTimer, 0.14);
        this.vfx.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
        this.vfx.spawnAuraRing(p.x, p.y - 48, 0xf472b6, 62);
        sound.playBlink();
        return;
      }
      return;
    }

    // If ChinD is currently aiming Skill E Radar -> clicking IMMEDIATELY locks & fires the 10m Fire Spear!
    if (this.characterId === 'chind' && p.state === 'chindAimE') {
      this.fireChindSpearE();
      return;
    }

    // If Ronin is currently hovering in Q (7s Manual Aim) -> clicking IMMEDIATELY launches all 15 swords straight at cursor!
    if (this.characterId === 'ronin' && this.roninAimingQTimer > 0 && !this.roninQSwordsFired) {
      const aim = clickWorld ?? (this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: this.arena.groundY - 40 });
      this.fireRoninAimedSwords(aim);
      return;
    }

    if (this.isPlayerActionLocked(p)) return;
    if (this.characterId === 'centone' || this.characterId === 'boeshoko') {
      const facing = this.getPointFacing(p, clickWorld) ?? this.getRadarAimFacing(p);
      if (p.currentAttack) {
        if (!p.currentAttack.nextCombo) return;
        if (p.stateTime >= p.currentAttack.cancelAfter / p.attackSpeedScale) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo], facing);
        } else {
          p.bufferedAttack = true;
          p.bufferedAttackFacing = facing;
        }
        return;
      }
      if (this.attackCooldown > 0 || p.state === 'dodge') return;
      const air = this.isAirborne(p);
      if (air && p.airComboUsed) return;
      if (air) p.airComboUsed = true;
      this.beginAttack(p, PLAYER_ATTACKS[this.characterId + (air ? 'Air' : 'Attack1')], facing);
      return;
    }
    if (this.characterId === 'ronin' && p.currentAttack?.nextCombo) this.combatFeel.clearBuffer();

    // --- MUJINKAFU INVISIBLE BLADE ASSASSIN (7★) KIT ---
    if (this.characterId === 'mujinkafu') {
      if (this.mujinkafu.drawingQ || this.mujinkafu.isVoidDashing()) return;
      const facing = this.getPointFacing(p, clickWorld, 10) ?? (this.getMoveInput() || p.facing);

      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          if (
            this.mujinkafu.tryConsumeBasicMana(
              MUJINKAFU_BASIC_MANA_COST,
              p.x,
              p.y,
              (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
            )
          ) {
            this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo], facing);
          }
        } else {
          p.bufferedAttack = true;
          p.bufferedAttackFacing = facing;
        }
        return;
      }

      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.12) return;

      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        if (
          !this.mujinkafu.tryConsumeBasicMana(
            MUJINKAFU_BASIC_MANA_COST,
            p.x,
            p.y,
            (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
          )
        ) {
          return;
        }
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.mujinkafuAirSlash, facing);
        return;
      }

      const moveDir = this.getMoveInput();
      if (moveDir !== 0 && Math.abs(p.vx) > 220) {
        if (
          !this.mujinkafu.tryConsumeBasicMana(
            MUJINKAFU_DASH_MANA_COST,
            p.x,
            p.y,
            (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
          )
        ) {
          return;
        }
        this.beginAttack(p, PLAYER_ATTACKS.mujinkafuDashSlash, facing);
      } else {
        if (
          !this.mujinkafu.tryConsumeBasicMana(
            MUJINKAFU_BASIC_MANA_COST,
            p.x,
            p.y,
            (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
          )
        ) {
          return;
        }
        this.mujinkafu.onBasicChainStart();
        this.beginAttack(p, PLAYER_ATTACKS.mujinkafuAtk1, facing);
      }
      return;
    }

    // --- JURAEN HYBRID GUNLANCE KIT ---
    if (this.characterId === 'juraen') {
      // Pressing Click while Q Radar is sweeping -> FIRE SPEAR IMMEDIATELY!
      if (this.juraen.aimingQ) {
        this.fireJuraenAimedSpear((heavy) => sound.playGunshot(heavy));
        return;
      }

      // Pressing Click while E Pin-Aim is active -> LAUNCH PARABOLIC LEAP SLAM TO CLICKED X!
      if (this.juraen.aimingE) {
        this.confirmJuraenLeap(clickWorld?.x);
        return;
      }

      if (this.juraen.isBusy() || p.state === 'juraenLeapLand') return;

      if (this.juraen.form === 'cannon') {
        if (this.attackCooldown > 0) return;
        if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
        if (this.isAirborne(p)) {
          if (p.airComboUsed) return;
          p.airComboUsed = true;
          this.fireJuraenCannonBasic(true, clickWorld);
        } else {
          this.fireJuraenCannonBasic(false, clickWorld);
        }
        return;
      }

      // Melee Form: Lance 3-hit combo when holding Lance, OR fast Dagger 2-hit combo when Lance is thrown!
      const facing = this.getPointFacing(p, clickWorld);
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo], facing);
        } else {
          p.bufferedAttack = true;
          p.bufferedAttackFacing = facing;
        }
        return;
      }

      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (!this.juraen.hasLance) {
        if (this.isAirborne(p)) {
          if (p.airComboUsed) return;
          p.airComboUsed = true;
          this.beginAttack(p, PLAYER_ATTACKS.juraenAirDagger, facing);
          return;
        }
        this.beginAttack(p, PLAYER_ATTACKS.juraenDagger1, facing);
        return;
      }
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.juraenAirLance, facing);
        return;
      }
      this.beginAttack(p, PLAYER_ATTACKS.juraenLance1, facing);
      return;
    }

    // --- TAKAYO MECHA TITAN FIGHTER KIT ---
    if (this.characterId === 'takayo') {
      if (this.takayo.isGrabDashing() || p.state === 'takayoRocketPunchE') return;
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }
      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.takayoAir1);
        return;
      }
      const moveDir = this.getMoveInput();
      if (moveDir !== 0 && Math.abs(p.vx) > 210) {
        this.beginAttack(p, PLAYER_ATTACKS.takayoLunge);
      } else {
        this.beginAttack(p, PLAYER_ATTACKS.takayoAttack1);
      }
      return;
    }

    // --- OCEANOR ABYSSAL TRIDENT SUMMONER KIT ---
    if (this.characterId === 'oceanor') {
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }
      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.oceanorAir1);
        return;
      }
      this.beginAttack(p, PLAYER_ATTACKS.oceanorAttack1);
      return;
    }

    // --- HUYIYANG CHINESE FIRECRACKER MARKSMAN KIT ---
    if (this.characterId === 'huyiyang') {
      if (this.attackCooldown > 0) return;
      if (p.currentAttack && p.stateTime < p.stateDuration * 0.7) return;
      const aim = clickWorld ?? (this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 });
      if (Math.abs(aim.x - p.x) > 12) p.facing = aim.x >= p.x ? 1 : -1;
      const air = this.isAirborne(p);
      if (air) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        p.vx = -p.facing * 175;
        p.vy = Math.min(p.vy, -195);
      }
      this.huyiyang.throwBasicFirecracker(this.buildHuyiyangCtx(aim), air);
      this.beginAttack(p, air ? PLAYER_ATTACKS.huyiyangAirThrow : PLAYER_ATTACKS.huyiyangThrow);
      this.attackCooldown = 0.24 / this.stats.attackSpeedMult;
      this.attackMaxCooldown = this.attackCooldown;
      return;
    }

    // --- KENSEI NODACHI PARRY FIGHTER (6★) KIT ---
    if (this.characterId === 'kensei') {
      if (this.kensei.isParryActive() || this.kensei.isWhiffVulnerable() ||
        (this.attackCooldown > 0 && !this.kensei.isDomainActive())) return;
      if (p.currentAttack) {
        this.combatFeel.queueInput('attack');
        return;
      }
      if (clickWorld && Math.abs(clickWorld.x - p.x) > 12) p.facing = clickWorld.x >= p.x ? 1 : -1;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.kenseiAir1);
      } else {
        const spec = PLAYER_ATTACKS[this.kensei.nextGroundBasic(this.clock)];
        this.beginAttack(p, { ...spec, nextCombo: undefined });
      }
      this.kensei.onBasicAttackSwing(this.buildKenseiCtx(clickWorld ?? { x: p.x + p.facing * 260, y: p.y - 48 }));
      return;
    }

    // --- CHRONOS TIME-SPACE MAGE (5★) KIT ---
    if (this.characterId === 'chronos') {
      if (this.attackCooldown > 0) return;
      if (p.currentAttack && p.stateTime < p.stateDuration * 0.68) return;
      const aim = clickWorld ?? (this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 48 });
      if (Math.abs(aim.x - p.x) > 12) p.facing = aim.x >= p.x ? 1 : -1;
      const air = this.isAirborne(p);
      if (air) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        p.vx = -p.facing * 120;
        p.vy = Math.min(p.vy, -140);
      }
      this.chronos.fireSandBolt(this.buildChronosCtx(aim), air);
      this.beginAttack(p, air ? PLAYER_ATTACKS.chronosAirCast : PLAYER_ATTACKS.chronosCast);
      this.attackCooldown = 0.28 / this.stats.attackSpeedMult;
      this.attackMaxCooldown = this.attackCooldown;
      return;
    }

    // --- NAGOZAE SHADOW CLONE ASSASSIN (5★) KIT ---
    if (this.characterId === 'nagozae') {
      if (this.nagozae.isUltActive()) return;
      const aim = clickWorld ?? (this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 260, y: p.y - 48 });
      if (clickWorld && Math.abs(clickWorld.x - p.x) > 12) p.facing = clickWorld.x >= p.x ? 1 : -1;
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          const nextSpec = PLAYER_ATTACKS[p.currentAttack.nextCombo];
          this.beginAttack(p, nextSpec);
          const step = nextSpec.state === 'nagozaeAttack4' ? 4 : nextSpec.state === 'nagozaeAttack3' ? 3 : 2;
          this.nagozae.onPlayerBasicAttack(step, nextSpec.damage, this.buildNagozaeCtx(aim));
        } else {
          p.bufferedAttack = true;
        }
        return;
      }
      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.12) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.nagozaeAir1);
        this.nagozae.onPlayerBasicAttack(1, PLAYER_ATTACKS.nagozaeAir1.damage, this.buildNagozaeCtx(aim));
      } else {
        this.beginAttack(p, PLAYER_ATTACKS.nagozaeAttack1);
        this.nagozae.onPlayerBasicAttack(1, PLAYER_ATTACKS.nagozaeAttack1.damage, this.buildNagozaeCtx(aim));
      }
      return;
    }

    // --- ZHIMING DRAGON WINE SWORD-MAGE (7★) KIT ---
    if (this.characterId === 'zhiming') {
      if (this.zhiming.drawingQ || this.zhiming.breathTimer > 0) return;
      if (clickWorld && Math.abs(clickWorld.x - p.x) > 12) p.facing = clickWorld.x >= p.x ? 1 : -1;
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }
      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.zhimingAir1);
      } else {
        this.beginAttack(p, PLAYER_ATTACKS.zhimingAttack1);
      }
      return;
    }

    // --- TFUNEON SWAT TACTICAL HYBRID (5★) KIT ---
    if (this.characterId === 'tfuneon') {
      if (this.tfuneon.isBusy() || this.tfuneon.smgActive || this.tfuneon.isFortifying()) return;
      const aim = clickWorld ?? (this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 48 });
      const stance = this.tfuneon.evaluateDistanceStance(
        p.x,
        this.enemies.map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          armor: e.armor,
          isBoss: e.isBoss,
          isDummy: e.isDummy,
          state: e.state,
        }))
      );

      if (stance === 'melee') {
        if (p.currentAttack && p.currentAttack.nextCombo) {
          const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
          if (p.stateTime >= cancelAt) {
            this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
          } else {
            p.bufferedAttack = true;
          }
          return;
        }
        if (this.attackCooldown > 0) return;
        if (p.state === 'dodge' && p.stateTime < 0.14) return;
        if (this.isAirborne(p)) {
          if (p.airComboUsed) return;
          p.airComboUsed = true;
          this.beginAttack(p, PLAYER_ATTACKS.tfuneonAir1);
        } else {
          this.beginAttack(p, PLAYER_ATTACKS.tfuneonBaton1);
        }
      } else {
        // Ranged (> 1.5m): High-damage Assault Rifle with recovery cooldown & reload!
        if (this.attackCooldown > 0) return;
        if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
        if (Math.abs(aim.x - p.x) > 12) p.facing = aim.x >= p.x ? 1 : -1;
        const air = this.isAirborne(p);
        if (air && p.airComboUsed) return;
        const fired = this.tfuneon.fireRifleShot(this.buildTFuneonCtx(aim));
        if (fired) {
          if (air) p.airComboUsed = true;
          this.beginAttack(p, air ? PLAYER_ATTACKS.tfuneonAirRifle : PLAYER_ATTACKS.tfuneonRifleShot);
          this.attackCooldown = 0.42 / this.stats.attackSpeedMult;
          this.attackMaxCooldown = this.attackCooldown;
        }
      }
      return;
    }

    // --- VELDRIS ECLIPSE RAIL-CROSSBOW MARKSMAN (A · 5★) KIT ---
    if (this.characterId === 'veldris') {
      if (this.attackCooldown > 0) return;
      if (p.currentAttack && p.stateTime < p.stateDuration * 0.65) return;
      const aim =
        clickWorld ??
        (this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 420, y: p.y - 54 });
      const muzzleX = p.x + p.facing * 26;
      const muzzleY = p.y - 54;
      if (Math.abs(aim.x - p.x) > 10) p.facing = aim.x >= p.x ? 1 : -1;
      const angle = Math.atan2(aim.y - muzzleY, aim.x - muzzleX);
      this.veldrisAimAngle = angle;
      this.veldrisAimHoldTimer = 0.52;
      const air = this.isAirborne(p);
      if (air && p.airComboUsed) return;
      const { wasPierce } = this.veldris.fireBasicShot(
        { x: muzzleX, y: muzzleY },
        angle,
        this.buildVeldrisCtx(aim, angle)
      );
      if (air) p.airComboUsed = true;
      this.beginAttack(
        p,
        wasPierce
          ? PLAYER_ATTACKS.veldrisPierceShot
          : air
          ? PLAYER_ATTACKS.veldrisAirShoot
          : PLAYER_ATTACKS.veldrisShoot
      );
      this.attackCooldown = (wasPierce ? 0.4 : 0.31) / this.stats.attackSpeedMult;
      this.attackMaxCooldown = this.attackCooldown;
      return;
    }

    // --- KOHANO (S+ PURE STREET ASSASSIN): 5-HIT IRON BAT COMBO (0.7s recovery, hit 5 = ×2 DMG) ---
    if (this.characterId === 'kohano') {
      if (this.kohano.choke && !this.kohano.choke.resolved) return;
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
          if (p.currentAttack?.state === 'kohanoAttack5') {
            this.attackCooldown = KOHANO_CONFIG.comboRecoverySeconds / this.stats.attackSpeedMult;
            this.attackMaxCooldown = this.attackCooldown;
          }
        } else {
          p.bufferedAttack = true;
        }
        return;
      }
      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.kohanoAir1);
        return;
      }
      this.beginAttack(p, PLAYER_ATTACKS.kohanoAttack1);
      return;
    }

    // --- ENADER (SS MARKSMAN): 8-SHOT PISTOL (25m, 0.15s, 2.0s/1.7s reload) / SCOUTER SNIPER (2s) ---
    if (this.characterId === 'enader') {
      const aim =
        clickWorld ??
        (this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 480, y: p.y - 52 });
      const muzzleX = p.x + p.facing * 26;
      const muzzleY = p.y - 52;
      if (Math.abs(aim.x - p.x) > 10) p.facing = aim.x >= p.x ? 1 : -1;
      this.enaderAimAngle = Math.atan2(aim.y - muzzleY, aim.x - muzzleX);
      const enaderLv = this.stats.heroLevel;
      const cityAsMult = this.enader.getCityAttackSpeedMult(enaderLv);
      if (this.enader.sniperActive) {
        if (this.enader.beginSniperShot(muzzleX, muzzleY, aim.x, aim.y, this.arena.arenaRight - this.arena.arenaLeft, enaderLv)) {
          this.beginAttack(p, PLAYER_ATTACKS.enaderSniperFire);
          sound.playGunshot(true);
          this.attackCooldown = ENADER_CONFIG.sniperFireInterval / cityAsMult;
          this.attackMaxCooldown = this.attackCooldown;
          this.pushEvent('enader', 'KHÓA LASER ĐỎ — ĐẠN XUYÊN TOÀN BẢN ĐỒ!');
        }
        return;
      }
      if (this.enader.reloadTimer > 0) {
        this.vfx.spawnFloatingText(p.x, p.y - 108, 'ĐANG NẠP ĐẠN...', 0x22d3ee, 14);
        return;
      }
      const isCrit = battleRandom() < this.stats.critRate;
      const dmg = Math.max(
        1,
        Math.round(this.stats.baseAtk * 0.92 * this.getEffectiveDamageMult() * (isCrit ? this.stats.critDamage : 1))
      );
      if (this.enader.firePistol(muzzleX, muzzleY, aim.x, aim.y, dmg, isCrit, enaderLv)) {
        this.beginAttack(p, this.isAirborne(p) ? PLAYER_ATTACKS.enaderAirPistol : PLAYER_ATTACKS.enaderPistol);
        sound.playGunshot(isCrit);
        this.attackCooldown = ENADER_CONFIG.pistolFireInterval / cityAsMult;
        this.attackMaxCooldown = this.attackCooldown;
        if (this.enader.reloadTimer > 0) {
          this.pushEvent('enader', `HẾT ĐẠN — NẠP LẠI (${this.enader.reloadTimer.toFixed(1)}s)`);
        }
      }
      return;
    }

    // --- TAKII-RO (SS GRAVITY LORD HYBRID): Base 15m Green Beam OR [R] 3-Hit Spatial Fist Melee ---
    if (this.characterId === 'takiiro') {
      if (this.takiiro.meteorQ) return;
      if (this.takiiro.isSpatialRActive()) {
        // Spatial Strike Mode: fast 3-hit melee combo (+12% Atk Spd, enhanced Posture Break)
        if (p.currentAttack && p.currentAttack.nextCombo) {
          const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
          if (p.stateTime >= cancelAt) {
            this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
          } else {
            p.bufferedAttack = true;
          }
          return;
        }
        if (this.attackCooldown > 0) return;
        if (p.state === 'dodge' && p.stateTime < 0.14) return;
        if (this.isAirborne(p)) {
          if (p.airComboUsed) return;
          p.airComboUsed = true;
          this.beginAttack(p, PLAYER_ATTACKS.takiiroAirFist);
          return;
        }
        this.beginAttack(p, PLAYER_ATTACKS.takiiroFist1);
        return;
      }

      // Base form: rapid 15m (750px) luminous emerald energy beam toward cursor (screenToWorld)
      if (this.attackCooldown > 0) return;
      const aim =
        clickWorld ??
        (this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 480, y: p.y - 54 });
      if (Math.abs(aim.x - p.x) > 10) p.facing = aim.x >= p.x ? 1 : -1;
      const originX = p.x + p.facing * 24;
      const originY = p.y - 56;
      const isCrit = battleRandom() < this.stats.critRate;
      const dmg = Math.max(
        1,
        Math.round(
          this.stats.baseAtk *
            TAKIIRO_CONFIG.beamDamageScale *
            this.getEffectiveDamageMult() *
            (isCrit ? this.stats.critDamage : 1)
        )
      );
      this.takiiro.fireBeam(originX, originY, aim.x, aim.y, dmg, isCrit, this.stats.heroLevel);
      this.beginAttack(p, this.isAirborne(p) ? PLAYER_ATTACKS.takiiroAirBeam : PLAYER_ATTACKS.takiiroBeam);
      sound.playLightningBeam();
      this.attackCooldown = TAKIIRO_CONFIG.beamFireInterval / this.stats.attackSpeedMult;
      this.attackMaxCooldown = this.attackCooldown;
      return;
    }

    // --- G-NYX PUPPET SUMMONER KIT ---
    if (this.characterId === 'gnyx') {
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          const nextSpec = PLAYER_ATTACKS[p.currentAttack.nextCombo];
          this.beginAttack(p, nextSpec);
          this.triggerGNyxPuppetSync(nextSpec);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }

      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;

      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.gnyxAirAttack);
        this.triggerGNyxPuppetSync(PLAYER_ATTACKS.gnyxAirAttack);
        return;
      }

      this.beginAttack(p, PLAYER_ATTACKS.gnyxAttack1);
      this.triggerGNyxPuppetSync(PLAYER_ATTACKS.gnyxAttack1);
      return;
    }

    // --- KAZETSU WIND FIGHTER KIT ---
    if (this.characterId === 'kazetsu') {
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
          if (this.kazetsu.tryTriggerPrimedCyclone(p.x, p.y, p.facing, (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s))) {
            sound.playKazetsuWindSlash(true);
          }
        } else {
          p.bufferedAttack = true;
        }
        return;
      }

      if (this.attackCooldown > 0) return;
      if (p.state === 'dodge' && p.stateTime < 0.14) return;

      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.kazetsuAir1);
        this.kazetsu.tryTriggerPrimedCyclone(p.x, p.y, p.facing, (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s));
        return;
      }

      const moveDir = this.getMoveInput();
      if (moveDir !== 0) {
        p.facing = moveDir;
      }
      if (moveDir !== 0 && Math.abs(p.vx) > 200) {
        this.beginAttack(p, PLAYER_ATTACKS.kazetsuLunge);
      } else {
        this.beginAttack(p, PLAYER_ATTACKS.kazetsuAttack1);
      }
      if (this.kazetsu.tryTriggerPrimedCyclone(p.x, p.y, p.facing, (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s))) {
        sound.playKazetsuWindSlash(true);
      }
      return;
    }

    // --- AETHER MAGE KIT (Magic Pouch Basic Throw — Magic Damage!) ---
    if (this.characterId === 'aether') {
      if (this.attackCooldown > 0) return;
      if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.aetherAirThrow);
      } else {
        this.beginAttack(p, PLAYER_ATTACKS.aetherThrow);
      }
      return;
    }

    // --- CHIND CHAIN-SPEAR / SAKURA SWORD CURSOR-TARGETED BLINK KIT ---
    if (this.characterId === 'chind') {
      // During Cherry Blossom Q Phase: blink straight to CLICKED position (air OR ground!) & slash!
      if (this.sakuraPetals.length > 0) {
        if (this.attackCooldown > 0 || p.state === 'chindPetalSlash') return;
        this.performChindPetalBlinkSlash(clickWorld);
        return;
      }

      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }

      if (this.attackCooldown > 0) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.chindAirAttack);
        return;
      }

      this.beginAttack(p, PLAYER_ATTACKS.chindAttack1);
      return;
    }

    // --- DENRAI COWBOY GUNSLINGER KIT (Free-Aim 360° toward Mouse Click to Max Range!) ---
    if (this.characterId === 'denrai') {
      if (this.denraiReloadTimer > 0 || this.attackCooldown > 0) return;
      if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
      if (this.denraiAmmo <= 0) {
        this.startDenraiReload();
        return;
      }
      // Compute free-aim vector toward clicked mouse cursor (still preserves Coin E priority inside fireDenraiShot!)
      const aimTarget =
        clickWorld ??
        (this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 520, y: p.y - 56 });
      if (this.tossedCoins.length === 0) {
        const originX = p.x;
        const originY = p.y - 56 * p.scale;
        if (Math.abs(aimTarget.x - originX) > 6) {
          p.facing = aimTarget.x >= originX ? 1 : -1;
        }
        this.denraiAimAngle = Math.atan2(aimTarget.y - originY, aimTarget.x - originX);
        this.denraiAimHoldTimer = 0.44;
      } else {
        const coin = this.tossedCoins[0];
        if (Math.abs(coin.x - p.x) > 6) p.facing = coin.x >= p.x ? 1 : -1;
        this.denraiAimAngle = Math.atan2(coin.y - (p.y - 56 * p.scale), coin.x - p.x);
        this.denraiAimHoldTimer = 0.44;
      }

      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.denraiAirShoot);
      } else {
        this.beginAttack(p, PLAYER_ATTACKS.denraiShoot);
      }
      return;
    }

    // --- ALKONE KIT (Slower deliberate dagger stabs + 3s CD every 5 basic attacks!) ---
    if (this.characterId === 'alkone') {
      // Empowered Stab right after touching a Triangle Dagger or pressing [R] Blink bypasses 3s CD!
      if (this.alkonePrimedStabTimer > 0) {
        this.alkonePrimedStabTimer = 0;
        this.beginAttack(p, PLAYER_ATTACKS.alkoneEmpoweredStab);
        return;
      }

      if (this.alkoneOverheatPending) return;

      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
        } else {
          p.bufferedAttack = true;
        }
        return;
      }

      if (this.attackCooldown > 0) return;
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.alkoneAirStab);
        return;
      }

      this.beginAttack(p, PLAYER_ATTACKS.alkoneAttack1);
      return;
    }

    // --- RONIN KIT ---
    if (p.currentAttack && p.currentAttack.nextCombo) {
      const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
      if (p.stateTime >= cancelAt) {
        this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
      } else {
        p.bufferedAttack = true;
      }
      return;
    }

    if (this.characterId === 'ronin' && p.currentAttack) return;
    if (this.attackCooldown > 0) return;
    if (p.state === 'dodge' && p.stateTime < 0.14) return;

    if (this.isAirborne(p)) {
      if (p.airComboUsed) return;
      p.airComboUsed = true;
      this.beginAttack(p, PLAYER_ATTACKS.airAttack1);
      return;
    }

    const moveDir = this.getMoveInput();
    const rearEnemy = this.findRearEnemy(p, 165);
    if (
      (moveDir !== 0 && moveDir !== p.facing) ||
      (moveDir === 0 && rearEnemy && !this.findFrontEnemy(p, 150))
    ) {
      this.beginAttack(p, PLAYER_ATTACKS.backSpin);
      return;
    }

    if (moveDir === p.facing && Math.abs(p.vx) > 280) {
      this.beginAttack(p, PLAYER_ATTACKS.lungeSlash);
      return;
    }

    this.beginAttack(p, PLAYER_ATTACKS.attack1);
  }

  private trySkillE(): void {
    if ((this.characterId === 'centone' || this.characterId === 'boeshoko') &&
        (this.player.currentAttack || this.player.state === 'dodge' || this.isPlayerActionLocked(this.player))) return;
    if (this.isPlayerTimeFrozen()) return;
    if (this.duelPartner?.kohano.choke && !this.duelPartner.kohano.choke.resolved) {
      this.duelPartner.kohano.mashResist();
      if (this.player) {
        this.vfx.spawnFloatingText(this.player.x, this.player.y - 114, 'KHÁNG CỰ [E]!', 0x38bdf8, 15);
      }
      return;
    }
    if (this.enemyTraits.isSkillLocked('E')) return;
    if (this.mode === 'pvp_local' && this.player.state === 'impaled') return;
    if (isSonLam(this.characterId)) {
      this.trySonLamAction(this.characterId, 'e');
      return;
    }
    const p = this.player;
    if (p.state === 'kazetsuStormSlash') return;
    // If Ronin is currently hovering in Q (7s Manual Aim) -> pressing Q again ALSO launches 15 swords straight at cursor!
    if (this.characterId === 'ronin' && this.roninAimingQTimer > 0 && !this.roninQSwordsFired) {
      const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: this.arena.groundY - 40 };
      this.fireRoninAimedSwords(mw);
      return;
    }

    if (
      p.state === 'death' ||
      p.state === 'knockback' ||
      p.state === 'getup' ||
      p.state === 'stunned' ||
      p.state === 'skillQ' ||
      p.state === 'airSkillQ'
    ) {
      return;
    }
    // If ChinD is ALREADY aiming Skill E Radar -> pressing E again locks & fires the 20m Fire Spear!
    if (this.characterId === 'chind' && p.state === 'chindAimE') {
      this.fireChindSpearE();
      return;
    }

    // If Mujinkafu has an active E Afterimage Blade -> pressing E again IMMEDIATELY cuts back (no extra CD)!
    if (this.characterId === 'mujinkafu' && this.mujinkafu.afterimage.active) {
      if (this.mujinkafu.triggerVoidReturnE(this.buildMujinkafuCtx())) {
        this.beginAttack(p, PLAYER_ATTACKS.mujinkafuVoidReturn);
      }
      return;
    }

    // If Juraen is already pinning his E Parabolic Leap -> pressing E again confirms at cursor X!
    if (this.characterId === 'juraen' && this.juraen.aimingE) {
      this.confirmJuraenLeap();
      return;
    }

    if (this.skillECooldown > 0 && this.phase === 'playing') return;
    if (this.waitForRoninRecovery('skillE')) return;

    if (this.characterId === 'takayo' && this.takayo.isRobotActive()) {
      if (p.currentAttack) return;
      this.skillECooldown = TAKAYO_ROBOT_E_CD * this.getEffectiveCooldownMult();
      const target = this.hasMousePos && this.phase === 'playing'
        ? this.getMouseWorldPos() : { x: p.x + p.facing * 240, y: p.y - 64 * p.scale };
      this.startTakayoRocketPunch(p, target);
      this.pushEvent('takayo', 'ĐẤM TÊN LỬA!');
      return;
    }

    // Juraen Lance E Pin-Aim enters aiming BEFORE starting CD (and requires Lance in hand!)
    if (this.characterId === 'juraen' && this.juraen.form === 'lance') {
      if (this.juraen.isBusy() || p.currentAttack || this.isPlayerActionLocked(p)) return;
      if (!this.juraen.hasLance) {
        this.vfx.spawnFloatingText(p.x, p.y - 114, 'MẤT GIÁO! CHẠY NHẶT HOẶC [R] SANG PHÁO!', 0xfb923c, 16);
        return;
      }
      const mouseX = this.hasMousePos ? this.getMouseWorldPos().x : p.x + p.facing * 360;
      this.juraen.startELeapAim(mouseX, this.arena.arenaLeft, this.arena.arenaRight);
      return;
    }

    // Enader E enters City Illusion (CD starts AFTER all 10 NPCs die!)
    if (this.characterId === 'enader') {
      if (this.enader.cityActive) {
        this.vfx.spawnFloatingText(p.x, p.y - 114, `ẢO ẢNH ĐANG HOẠT ĐỘNG (${this.enader.npcs.length}/10 NPC)`, 0x22d3ee, 14);
        return;
      }
      this.enader.activateCityIllusion(p.x, this.arena.groundY, this.arena.arenaRight - this.arena.arenaLeft);
      this.arena.setOverrideScene('enader_city');
      this.cinematicMotion.setEnaderCityVision(true, ENADER_CONFIG.cityVisionZoomDivisor);
      this.beginAttack(p, PLAYER_ATTACKS.enaderCityE);
      this.vfx.spawnAuraRing(p.x, p.y - 44, 0x06b6d4, 220);
      this.pushEvent('enader', `ẢO ẢNH THÀNH PHỐ: 10 NPC (${ENADER_CONFIG.npcMaxHp} HP) · +40% TẦM NHÌN!`);
      return;
    }

    // Takii-ro [E] Invisible Pull: check valid target within 14m BEFORE consuming cooldown!
    if (this.characterId === 'takiiro') {
      if (this.takiiro.meteorQ || this.takiiro.pullE) return;
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 320, y: p.y - 48 };
      const targets: TakiiroTargetView[] = this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      }));
      const started = this.takiiro.beginPullE(
        p.x,
        p.y,
        p.facing,
        mw,
        targets,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        this.stats.heroLevel
      );
      if (!started) {
        this.vfx.spawnFloatingText(p.x, p.y - 116, 'KHÔNG CÓ ĐỊCH TRONG 14M!', 0x4ade80, 14);
        return;
      }
      p.facing = started.facing;
      const baseE = CHARACTER_DEFINITIONS.takiiro.stats.baseCdE;
      this.skillECooldown = baseE * this.getEffectiveCooldownMult();
      this.applySkillHpCost();
      this.beginAttack(p, PLAYER_ATTACKS.takiiroPullE);
      sound.playSkillE();
      this.vfx.spawnAuraRing(started.targetX, started.targetY - 46, 0x4ade80, 74);
      this.pushEvent(
        'takiiro',
        started.targetIsBoss
          ? 'E: NÉN TRỌNG LỰC CRIT!'
          : 'E: ẤN KÉO VÔ HÌNH!'
      );
      return;
    }

    const baseE = CHARACTER_DEFINITIONS[this.characterId].stats.baseCdE;
    const cd = baseE * this.getEffectiveCooldownMult();
    this.skillECooldown = cd;
    this.applySkillHpCost();
    if (this.characterId === 'centone' || this.characterId === 'boeshoko') {
      this.beginAttack(p, PLAYER_ATTACKS[this.characterId + 'SkillE'], this.getRadarAimFacing(p));
      return;
    }

    if (this.characterId === 'kohano') {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 320, y: p.y - 48 };
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      p.invincibleTimer = Math.max(p.invincibleTimer, KOHANO_CONFIG.eBackflipDuration + 0.06);
      p.vx = -p.facing * KOHANO_CONFIG.eBackflipSpeed;
      p.vy = -210;
      this.kohano.beginE(p.x, p.y, p.facing, mw);
      this.beginAttack(p, PLAYER_ATTACKS.kohanoSkillE);
      sound.playDash();
      this.pushEvent('kohano', 'E: LỘN NÉ → LAO CHÉM KHÓA Q (2.8s) · [R] THOÁT!');
      return;
    }

    if (this.characterId === 'takayo') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : null;
      if (mw && Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      p.invincibleTimer = 0.24;
      this.takayo.startGrabDashE(p.x, p.facing);
      this.beginAttack(p, PLAYER_ATTACKS.takayoSkillE);
      sound.playTakayoGrabSlam();
      return;
    }

    if (this.characterId === 'oceanor') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      this.beginAttack(p, PLAYER_ATTACKS.oceanorSkillE, p.facing);
      this.oceanor.fireOceanLightningE(this.buildOceanorCtx(mw));
      return;
    }

    if (this.characterId === 'huyiyang') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      this.huyiyang.launchFirecrackerStringE(this.buildHuyiyangCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.huyiyangSkillE);
      return;
    }

    if (this.characterId === 'kensei') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 260, y: p.y - 48 };
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      this.kensei.startParryE(this.buildKenseiCtx(mw));
      const dur = (this.kensei.isDomainActive() ? 0.4 : 0.24) + 0.18;
      this.beginAttack(p, { ...PLAYER_ATTACKS.kenseiParryE, duration: dur });
      return;
    }

    if (this.characterId === 'chronos') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
      p.invincibleTimer = 0.3;
      this.chronos.triggerRewindE(this.buildChronosCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.chronosRewindE);
      return;
    }

    if (this.characterId === 'nagozae') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
      p.invincibleTimer = 0.24;
      this.nagozae.castSkillE(this.buildNagozaeCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.nagozaeSkillE);
      return;
    }

    if (this.characterId === 'zhiming') {
      if (this.zhiming.drawingQ) return;
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 340, y: p.y - 52 };
      if (this.isAirborne(p)) {
        // Air E: Mid-Air Wine Drink -> Drunken Sword (5.5s) + short 1.2s CD to combo into Ground E Wine-Flared Fire!
        this.skillECooldown = 1.2 * this.getEffectiveCooldownMult();
        p.vy = Math.min(p.vy, -110);
        this.zhiming.startAirDrinkE(this.buildZhiMingCtx(mw));
        this.beginAttack(p, PLAYER_ATTACKS.zhimingAirDrinkE);
        return;
      }
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      const res = this.zhiming.startBreathE(this.buildZhiMingCtx(mw));
      this.beginAttack(p, { ...PLAYER_ATTACKS.zhimingBreathE, duration: res.duration + 0.04 });
      return;
    }

    if (this.characterId === 'tfuneon') {
      if (this.tfuneon.isBusy() || this.tfuneon.smgActive) return;
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      if (this.isAirborne(p)) {
        p.invincibleTimer = 0.3;
        this.tfuneon.startAirHeadbashE(p.x, p.y, p.facing);
        this.beginAttack(p, PLAYER_ATTACKS.tfuneonAirHeadbashE);
      } else {
        this.tfuneon.triggerShockShoveE(this.buildTFuneonCtx(mw));
        this.beginAttack(p, PLAYER_ATTACKS.tfuneonShockE);
      }
      return;
    }

    if (this.characterId === 'veldris') {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 380, y: p.y - 52 };
      if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
      const muzzle = { x: p.x + p.facing * 24, y: p.y - 52 };
      const angle = Math.atan2(mw.y - muzzle.y, mw.x - muzzle.x);
      this.veldrisAimAngle = angle;
      this.veldrisAimHoldTimer = 0.65;
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.34);
      // Vaulting backflip away from aim direction to keep >5m sniper distance!
      p.vx = -p.facing * 520;
      p.vy = -310;
      this.veldris.fireTetherE(muzzle, angle, this.buildVeldrisCtx(mw, angle));
      this.beginAttack(p, PLAYER_ATTACKS.veldrisSkillE);
      return;
    }

    if (this.characterId === 'mujinkafu') {
      if (this.mujinkafu.drawingQ) return;
      const targetMouseX =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos().x
          : p.x + p.facing * 260;
      p.facing = targetMouseX >= p.x ? 1 : -1;
      p.invincibleTimer = 0.2;
      this.mujinkafu.startVoidStepE(
        p.x,
        this.arena.groundY,
        targetMouseX,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        () => sound.playMujinkafuVoidStep(),
        (label) => this.pushEvent('mujinkafu', label)
      );
      this.beginAttack(p, PLAYER_ATTACKS.mujinkafuVoidStep, p.facing);
      return;
    }

    if (this.characterId === 'juraen') {
      if (this.juraen.isBusy()) return;
      const moveDir = this.getMoveInput();
      if (moveDir !== 0) p.facing = moveDir;
      // E in Cannon Form -> Hook Chain pull into enemy (50% Armor Pen), switch to melee & +1 Ammo!
      p.invincibleTimer = 0.28;
      this.beginAttack(p, PLAYER_ATTACKS.juraenSkillEHook);
      this.juraen.triggerEHook(p.x, p.y, p.facing, this.getJuraenEnemyTargets(), () => sound.playJuraenHookBlast());
      return;
    }

    if (this.characterId === 'gnyx') {
      // UI click / lobby preview fallback for G-Nyx E -> quick Pull (or Throw if puppet is close)
      const gnyxMaxE = 6.0 * this.getEffectiveCooldownMult();
      this.gnyx.beginHoldE(0, 'lobby');
      this.gnyx.holdETimer = Math.abs(this.gnyx.puppetX - p.x) < 120 ? 0.35 : 0.05;
      const didCast = this.gnyx.releaseHoldE(
        p.x,
        p.y,
        { x: p.x + p.facing * 320, y: this.arena.groundY - 10 },
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        gnyxMaxE,
        {
          setSkillECooldown: (val) => {
            this.skillECooldown = val;
          },
          spawnAuraRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
          spawnFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
          pushEvent: (label) => this.pushEvent('gnyx', label),
          playDash: () => sound.playGNyxPuppetYank(),
        }
      );
      if (didCast) {
        this.beginAttack(p, PLAYER_ATTACKS.gnyxSkillE);
      }
      return;
    }

    if (this.characterId === 'kazetsu') {
      // KAZETSU E: Ngự Phong Bộ — 4.4m dash (45° diagonal on air, 1x/jump), 0.18s i-frame, +25 Gió!
      const moveDir = this.getMoveInput();
      if (moveDir !== 0) p.facing = moveDir;
      if (this.isAirborne(p)) {
        if (p.airSkillUsed) return;
        p.airSkillUsed = true;
        p.invincibleTimer = 0.18;
        p.vy = -460; // 45° upward-forward wind dash!
        this.kazetsu.onSkillEStart();
        this.beginAttack(p, PLAYER_ATTACKS.kazetsuAirSkillE);
        this.vfx.spawnAerialVortex(p.x, p.y - 44, p.palette, this.stats.vfxScale * 1.1);
      } else {
        p.invincibleTimer = 0.18;
        this.kazetsu.onSkillEStart();
        this.beginAttack(p, PLAYER_ATTACKS.kazetsuSkillE);
        this.vfx.spawnAuraRing(p.x, p.y - 42, 0xbef264, 112 * this.stats.vfxScale);
      }
      sound.playKazetsuWindDash();
      return;
    }

    if (this.characterId === 'aether') {
      // AETHER E: 180° Slow Sweeping Lightning Beam (40% Slow 2s, +15% Magic Pen, 110% Burst!)
      const moveDir = this.getMoveInput();
      if (moveDir !== 0) p.facing = moveDir;
      this.aetherBeamAngle = p.facing === 1 ? 0 : Math.PI;
      this.aetherBeamTimer = PLAYER_ATTACKS.aetherBeamE.duration;
      this.aetherBeamTickAcc = 0;
      this.aetherBeamHitIds.clear();
      this.aetherBeamBurstDone = false;
      this.beginAttack(p, PLAYER_ATTACKS.aetherBeamE);
      sound.playLightningBeam();
      this.vfx.spawnAuraRing(p.x, p.y - 52, 0x38bdf8, 110);
      this.pushEvent('aether', 'LÔI QUANG 180° — XUYÊN 15% GIÁP PHÉP!');
      return;
    }

    if (this.characterId === 'chind') {
      // CHIND E: Step back, bow head looking up, 3.0s (+5% in Aberration) Slow-Mo Conical Radar (NO auto-aim!)
      this.chindAimTimer = 3.0 * this.getEffectiveDurationMult();
      this.chindRadarPhase = 0;
      this.chindLobbyAutoFireE = false;
      this.beginAttack(p, PLAYER_ATTACKS.chindAimE, this.getRadarAimFacing(p));
      p.vx = -p.facing * 260;
      sound.playChainWhip(false);
      this.pushEvent('chind', 'RADAR QUÉT 3s — CLICK / E BẮN XÍCH LỬA 10M!');
      return;
    }

    if (this.characterId === 'denrai') {
      this.denraiStealthTimer = DENRAI_E.stealthSeconds;
      this.clearFighterControl(p);
      this.beginAttack(p, PLAYER_ATTACKS.denraiTossCoin);
      sound.playCoinToss();
      if (!this.isDenraiHiddenFromViewer(p)) this.vfx.spawnAuraRing(p.x, p.y - 46, 0x34d399, 88);
      this.pushEvent('venom', 'TÀNG HÌNH: MIỄN SÁT THƯƠNG, TĂNG 50% TỐC CHẠY!');
      return;
    }

    if (this.characterId === 'alkone') {
      // ALKONE E: Swing arm back & throw 1 piercing dagger!
      this.beginAttack(p, PLAYER_ATTACKS.alkoneThrowE);
      sound.playDaggerThrow();
      return;
    }

    // RONIN E: Ground Blazing Pierce / Aerial Meteor Dive (SHARED KIT — AI Duel gọi cùng hàm này)
    castRoninSkillE(p, this.buildSharedSkillEnv(p, false));
  }

  /** Môi trường thi triển chiêu dùng chung cho người chơi (isAi=false) và AI Duel (isAi=true). */
  private buildSharedSkillEnv(f: Fighter, isAi: boolean): SkillEnv {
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

  private trySkillQ(): void {
    if ((this.characterId === 'centone' || this.characterId === 'boeshoko') &&
        (this.player.currentAttack || this.player.state === 'dodge' || this.isPlayerActionLocked(this.player))) return;
    if (this.isPlayerTimeFrozen()) return;
    if (this.enemyTraits.isSkillLocked('Q')) return;
    if (this.mode === 'pvp_local' && this.player.state === 'impaled') return;
    if (
      (this.mode === 'pvp_local' &&
        (this.pvpSync?.opponentMeta?.kohanoSilence ||
          (this.pvpSync?.opponentMeta?.kohanoSilenceRemaining ?? 0) > 0)) ||
      (this.duelPartner?.kohano.lastSilencedTimer ?? 0) > 0
    ) {
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, 'BỊ KHÓA TUYỆT CHIÊU [Q]!', 0x60a5fa, 18);
      return;
    }
    if (isSonLam(this.characterId)) {
      this.trySonLamAction(this.characterId, 'q');
      return;
    }
    const p = this.player;
    if (this.characterId === 'kazetsu' && this.kazetsu.isStormActive()) return;
    if (this.characterId === 'kensei') {
      const action = kenseiQAction(p.state, Boolean(p.currentAttack), this.attackCooldown,
        this.kensei.isParryActive() || this.kensei.isWhiffVulnerable(), this.kensei.domainTimer > 0,
        this.phase === 'playing' ? this.skillQCooldown : 0,
        this.phase === 'playing' ? this.energy : 100);
      if (action === 'blocked') return;
      if (action === 'buffer') { this.combatFeel.queueInput('skillQ'); return; }
      const aim = this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 300, y: p.y - 48 };
      if (action === 'basic') this.tryPlayerAttack(aim);
      else {
        if (this.phase === 'playing') {
          this.energy = Math.max(0, this.energy - KENSEI_Q.energyCost);
          this.skillQCooldown = CHARACTER_DEFINITIONS.kensei.stats.baseCdQ * this.getEffectiveCooldownMult();
          this.applySkillHpCost();
        }
        this.kensei.startDomainQ(this.buildKenseiCtx(aim));
        this.beginAttack(p, PLAYER_ATTACKS.kenseiSkillQ);
        this.attackCooldown = 0;
      }
      return;
    }
    // If Ronin is currently hovering in Q (7s Manual Aim) -> pressing Q again ALSO launches 15 swords straight at cursor!
    if (this.characterId === 'ronin' && this.roninAimingQTimer > 0 && !this.roninQSwordsFired) {
      const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: this.arena.groundY - 40 };
      this.fireRoninAimedSwords(mw);
      return;
    }

    if (
      p.state === 'death' ||
      p.state === 'knockback' ||
      p.state === 'getup' ||
      p.state === 'stunned' ||
      p.state === 'skillQ' ||
      p.state === 'airSkillQ'
    ) {
      return;
    }
    if (this.characterId === 'chind') {
      // If already waiting in 60s Substitute Trap, pressing Q again lets player manually shatter into Sakura Petals (handy vs passive dummies!)
      if (this.chindSubstituteTimer > 0 && this.chindSubstituteTimer < 59.5) {
        this.triggerChindSakuraShatter();
        return;
      }
      if (this.sakuraPetals.length > 0 || this.chindSubstituteTimer > 0) return;
      if (this.phase === 'playing' && (this.energy < this.maxEnergy || this.skillQCooldown > 0)) return;
      if (this.phase === 'playing') {
        this.energy = 0;
        this.skillQCooldown = CHARACTER_DEFINITIONS.chind.stats.baseCdQ * this.getEffectiveCooldownMult();
        this.applySkillHpCost();
      }
      this.chindSubstituteTimer = 60.0 * this.getEffectiveDurationMult();
      sound.playSakuraBurst();
      this.vfx.spawnAuraRing(p.x, p.y - 46, 0xf472b6, 140);
      this.pushEvent('chind', 'THẾ THÂN ANH ĐÀO (60s) — ĐỢI ĐÒN ĐẦU!');
      return;
    }

    if (this.characterId === 'juraen') {
      if (this.juraen.aimingQ) {
        this.juraen.cancelQAim();
        if (p.state === 'juraenAimQ') {
          p.currentAttack = null;
          p.state = this.isFighterGrounded(p) ? 'idle' : 'fall';
        }
        return;
      }
      if (!this.juraen.hasLance) {
        this.vfx.spawnFloatingText(p.x, p.y - 114, 'ĐANG CHỜ GIÁO TRỞ VỀ!', 0xfb923c, 17);
        return;
      }
      if (this.phase === 'playing' && (this.energy < this.maxEnergy || this.skillQCooldown > 0 ||
        this.isPlayerActionLocked(p))) return;
      const facing = this.getRadarAimFacing(p);
      if (this.juraen.startQAim(facing)) {
        this.beginAttack(p, PLAYER_ATTACKS.juraenAimQ, facing);
        sound.playJuraenTransform();
        this.vfx.spawnAuraRing(p.x, p.y - 52, 0x14b8a6, 120);
        this.pushEvent('juraen', 'PHI GIÁO RADAR · BẤM ĐÁNH ĐỂ PHI · Q ĐỂ HỦY');
      }
      return;
    }

    // Huyiyang Q: Press Q to enter free-aim charge stance WITHOUT spending energy or CD (RMB/Esc/Q cancels safely!)
    if (this.characterId === 'huyiyang' && this.phase === 'playing') {
      if (this.huyiyang.chargeStanceActive) {
        if (this.huyiyang.isHoldingCharge) {
          this.releaseHuyiyangChargedQ();
        } else {
          this.cancelHuyiyangChargeQ(true);
        }
        return;
      }
      if (this.energy < this.maxEnergy || this.skillQCooldown > 0) return;
      const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 120 };
      if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
      this.huyiyang.enterChargeStance(p.x, p.y, mw);
      this.cinematicMotion.setChargeFocus(0);
      this.vfx.spawnAuraRing(p.x, p.y - 52, 0xfacc15, 68);
      this.vfx.spawnFloatingText(p.x, p.y - 120, 'CĂN LỰC Q — GIỮ LMB • RMB HỦY', 0xfef08a, 16);
      this.pushEvent('huyiyang', 'Q: VÀO THẾ CĂN LỰC LONG PHÁO (DI CHUYỂN CHẬM • RMB/ESC HỦY)');
      this.emitHud(true);
      return;
    }

    // Enader Q requires active City Illusion from E (100 Energy, 15s CD)
    if (this.characterId === 'enader' && !this.enader.canActivateSniper()) {
      this.vfx.spawnFloatingText(p.x, p.y - 116, 'CẦN BẬT ẢO ẢNH THÀNH PHỐ [E] TRƯỚC!', 0x22d3ee, 15);
      return;
    }

    if (this.phase === 'playing' && (this.energy < this.maxEnergy || this.skillQCooldown > 0)) return;

    if (this.phase === 'playing') {
      this.energy = 0;
      const baseQ = CHARACTER_DEFINITIONS[this.characterId].stats.baseCdQ;
      this.skillQCooldown = baseQ * this.getEffectiveCooldownMult();
      this.applySkillHpCost();
    }
    if (this.characterId === 'centone' || this.characterId === 'boeshoko') {
      this.beginAttack(p, PLAYER_ATTACKS[this.characterId + 'SkillQ'], this.getRadarAimFacing(p));
      return;
    }

    if (this.characterId === 'kohano') {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 380, y: p.y - 48 };
      const qTargets: KohanoTargetView[] = this.targetableEnemies().map((e) => ({
        id: e.id,
        name: e.archetype ?? 'Enemy',
        x: e.x,
        y: e.y,
        hp: e.hp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        isRemoteHuman: this.mode === 'pvp_local',
      }));
      const engage = this.kohano.beginUlt(p.x, this.arena.groundY, p.facing, mw, qTargets);
      p.facing = engage.dashFacing;
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.35);
      this.ultimateDimAlpha = 0.34;
      this.beginAttack(p, PLAYER_ATTACKS.kohanoUltQ);
      sound.playUltimateCharge();
      this.vfx.spawnAuraRing(p.x, p.y - 44, 0x38bdf8, 175);
      this.vfx.spawnAuraRing(p.x, p.y - 44, 0xa855f7, 130);
      this.pushEvent('kohano', 'Q: SIẾT CỔ 1v1 — LAO ÁP SÁT (+25% TỐC CHẠY · NÉ TĂNG)!');
      return;
    }

    if (this.characterId === 'enader') {
      this.enader.activateSniper();
      this.ultimateDimAlpha = 0.36;
      this.beginAttack(p, PLAYER_ATTACKS.enaderSniperQ);
      sound.playUltimateCharge();
      this.vfx.spawnAuraRing(p.x, p.y - 44, 0x06b6d4, 190);
      this.pushEvent('enader', 'Q: SCOUTER SNIPER — TẦM BẮN TOÀN BẢN ĐỒ · LASER ĐỎ!');
      return;
    }

    if (this.characterId === 'takiiro') {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 260, y: this.arena.groundY };
      if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
      const mq = this.takiiro.beginMeteorQ(
        p.x,
        p.y,
        this.arena.groundY,
        mw,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        p.hp,
        this.stats.heroLevel
      );
      // NO invulnerability — strictly temporary shield (15% / 22% current HP) expiring on landing!
      this.playerShield += mq.shieldGranted;
      this.playerMaxShield = Math.max(this.playerMaxShield, this.playerShield);
      this.cinematicMotion.setTakiiroUltVision(true, TAKIIRO_CONFIG.qVisionZoomDivisor);
      this.ultimateDimAlpha = 0.34;
      this.beginAttack(p, PLAYER_ATTACKS.takiiroMeteorQ);
      sound.playUltimateCharge();
      this.vfx.spawnAuraRing(mq.zoneX, mq.zoneY - 12, 0x22c55e, mq.zoneRadius);
      this.vfx.spawnAuraRing(p.x, p.y - 48, 0xa855f7, 118);
      this.pushEvent('takiiro', 'Q: THIÊN THẠCH VÔ TRỌNG!');
      return;
    }

    if (this.characterId === 'takayo') {
      p.invincibleTimer = 0.65;
      this.skillECooldown = 0; // Rocket Punch is ready as soon as the robot transforms.
      this.takayo.activateRobotQ(
        p.x,
        p.y,
        this.enemies.map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          isBoss: e.isBoss,
          isDummy: e.isDummy,
          state: e.state,
          atkDebuffTimer: e.atkDebuffTimer,
        })),
        this.buildTakayoCtx()
      );
      p.takayoRemoteRobot = true;
      this.clearRobotDebuffs(p);
      this.beginAttack(p, PLAYER_ATTACKS.takayoTransformQ);
      return;
    }

    if (this.characterId === 'oceanor') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      p.invincibleTimer = 0.55;
      this.oceanor.summonGreatWhiteSharkQ(this.buildOceanorCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.oceanorSkillQ);
      return;
    }

    if (this.characterId === 'huyiyang') {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: LOBBY_DUMMY_X, y: this.arena.groundY - 260 }; // Sky fireworks in Lobby preview!
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      p.invincibleTimer = 0.45;
      this.huyiyangThrowAimAngle = Math.atan2(mw.y - (p.y - 54), mw.x - p.x);
      this.huyiyang.launchDragonFireworkQ(this.buildHuyiyangCtx(mw), 0.9, this.huyiyangThrowAimAngle);
      this.beginAttack(p, PLAYER_ATTACKS.huyiyangSkillQ);
      return;
    }

    if (this.characterId === 'chronos') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 320, y: p.y - 48 };
      p.invincibleTimer = 0.55;
      this.chronos.startTimeStopQ(this.buildChronosCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.chronosTimeStopQ);
      return;
    }

    if (this.characterId === 'nagozae') {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 };
      p.invincibleTimer = 1.05;
      this.nagozae.castSkillQ(this.buildNagozaeCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.nagozaeSkillQ);
      return;
    }

    if (this.characterId === 'zhiming') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: LOBBY_DUMMY_X, y: this.arena.groundY - 60 };
      p.invincibleTimer = 2.3;
      this.zhiming.startDrawQ(this.buildZhiMingCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.zhimingDrawQ);
      return;
    }

    if (this.characterId === 'mujinkafu') {
      // MUJINKAFU Q: VÔ HÌNH TRẢM — 3.7s PvE (5% slow-mo) / 2.4s PvP Duel (42% Domain Slow so rival can react!)
      p.invincibleTimer = this.mode === 'duel' || this.mode === 'pvp_local' ? 2.6 : 4.2;
      this.mujinkafu.startUltQ((label) => this.pushEvent('mujinkafu', label));
      if (this.mode === 'duel' || this.mode === 'pvp_local') {
        this.mujinkafu.drawTimer = 2.4;
      }
      this.beginAttack(p, PLAYER_ATTACKS.mujinkafuUltDraw);
      sound.playMujinkafuUltQ();
      // In Lobby preview, auto-draw a crisp X-intersection right across the Preview Dummy so user can preview Q!
      if (this.phase === 'lobby' && this.enemies[0]) {
        const dx = this.enemies[0].x;
        const dy = this.enemies[0].y - 50;
        this.mujinkafu.beginDrawStroke({ x: dx - 95, y: dy - 65 });
        this.mujinkafu.extendDrawStroke({ x: dx, y: dy });
        this.mujinkafu.extendDrawStroke({ x: dx + 95, y: dy + 65 });
        this.mujinkafu.endDrawStroke();
        this.mujinkafu.beginDrawStroke({ x: dx + 95, y: dy - 65 });
        this.mujinkafu.extendDrawStroke({ x: dx, y: dy });
        this.mujinkafu.extendDrawStroke({ x: dx - 95, y: dy + 65 });
        this.mujinkafu.endDrawStroke();
        this.mujinkafu.drawTimer = 1.0;
      }
      return;
    }

    if (this.characterId === 'gnyx') {
      // G-NYX Q: Sân Khấu Rối Ma — Bind up to 8 enemies (4s), 45% damage link, Lead Actor Puppet (100% DMG, unbreakable)!
      p.invincibleTimer = 0.65;
      this.gnyx.startStageQ(
        p.x,
        this.enemies.map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          isBoss: e.isBoss,
          isElite: !e.isBoss && e.maxHp >= 150 && !e.isDummy,
          isDummy: e.isDummy,
          state: e.state,
          isAttackingActive: false,
          attackDamage: 0,
        })),
        (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
        (label) => this.pushEvent('gnyx', label)
      );
      this.beginAttack(p, PLAYER_ATTACKS.gnyxSkillQ);
      sound.playGNyxStageQ();
      this.shakeIntensity = Math.max(this.shakeIntensity, 16);
      return;
    }

    if (this.characterId === 'kazetsu') {
      // Cuồng Phong Cửu Thiên forms at the cursor.
      const targetX =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos().x
          : p.x + p.facing * 240;
      p.facing = targetX >= p.x ? 1 : -1;
      p.invincibleTimer = 0.55;
      const { stormX, radius, bonusPct } = this.kazetsu.startStormQ(
        targetX,
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        this.stats.vfxScale
      );
      this.beginAttack(p, PLAYER_ATTACKS.kazetsuSkillQ);
      sound.playKazetsuTyphoon();
      this.vfx.spawnAuraRing(stormX, this.arena.groundY - 12, 0xbef264, radius);
      this.pushEvent(
        'kazetsu',
        bonusPct > 0
          ? `CUỒNG PHONG CỬU THIÊN (+${bonusPct}% BÁN KÍNH)!`
          : 'CUỒNG PHONG CỬU THIÊN!'
      );
      return;
    }

    if (this.characterId === 'aether') {
      // AETHER Q: Staff Ground Slam -> Wide Map Camera + 7s Impenetrable Protective Dome + Dark Storm Clouds!
      p.invincibleTimer = 1.1;
      this.beginAttack(p, PLAYER_ATTACKS.aetherStormQ);
      this.pushEvent('aether', 'BÃO SÉT TRƯỢNG THIÊN (7s)!');
      return;
    }

    if (this.characterId === 'denrai') {
      const target = this.findNearestEnemy(p.x);
      const point = this.phase !== 'lobby' && this.hasMousePos ? this.getMouseWorldPos() :
        { x: target?.x ?? p.x + p.facing * 680, y: target ? target.y - 48 * target.scale : p.y - 48 };
      p.invincibleTimer = 1.88;
      this.denraiAmmo = this.denraiMaxAmmo;
      this.denraiReloadTimer = 0;
      this.highNoonSunsetAlpha = 0.56;
      this.startDenraiHighNoon(p, point);
      this.targetCamTilt = -p.facing * 0.14;
      this.pushEvent('ultimate', 'DUAL HIGH NOON — 2 TAY 2 SÚNG!');
      return;
    }

    if (this.characterId === 'alkone') {
      // ALKONE Q: Short-range high-speed skillshot lunge!
      // NO auto-teleport — must actually HIT an enemy to activate 5s-10s Blood Rage!
      // If it misses, Q is consumed & goes on cooldown!
      const moveDir = this.getMoveInput();
      if (moveDir !== 0) p.facing = moveDir;
      this.alkoneUltConnected = false;

      this.beginAttack(p, PLAYER_ATTACKS.alkoneUltDash);
      sound.playAlkoneBloodRage();
      this.vfx.spawnAuraRing(p.x, p.y - 44, 0xf43f5e, 95 * this.stats.vfxScale);
      return;
    }

    if (this.characterId === 'tfuneon') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 360, y: p.y - 48 };
      if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      const close = this.tfuneon.isEnemyWithinCloseQ(
        p.x,
        this.enemies.map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          armor: e.armor,
          isBoss: e.isBoss,
          isDummy: e.isDummy,
          state: e.state,
        }))
      );
      if (close) {
        p.invincibleTimer = 0.65;
        this.tfuneon.startCloseCrushQ(this.buildTFuneonCtx(mw));
        this.beginAttack(p, PLAYER_ATTACKS.tfuneonCloseCrushQ);
      } else {
        p.invincibleTimer = 0.4;
        this.tfuneon.startSmgSprayQ(this.buildTFuneonCtx(mw));
        this.beginAttack(p, PLAYER_ATTACKS.tfuneonSmgSprayQ);
      }
      return;
    }

    if (this.characterId === 'veldris') {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: p.x + p.facing * 420, y: p.y - 54 };
      if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
      const muzzle = { x: p.x + p.facing * 26, y: p.y - 54 };
      const angle = Math.atan2(mw.y - muzzle.y, mw.x - muzzle.x);
      this.veldrisAimAngle = angle;
      this.veldrisAimHoldTimer = 0.85;
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.58);
      this.ultimateDimAlpha = 0.34;
      this.veldris.fireOrbitalQ(muzzle, angle, this.buildVeldrisCtx(mw, angle));
      this.beginAttack(p, PLAYER_ATTACKS.veldrisSkillQ);
      return;
    }

    // RONIN Q: Vạn Kiếm Quy Tông — +40% Wider Map, 7s Manual Aerial Aim (NO auto-target!), 90% CD Refund if unfired!
    p.invincibleTimer = 1.65;
    this.roninAimingQTimer = 7.0;
    this.roninQSwordsFired = false;
    this.roninQAimTarget = null;
    this.roninQPostFireTimer = 0;
    this.ultimateDimAlpha = 0.42;
    this.beginAttack(p, {
      ...(this.isAirborne(p) ? PLAYER_ATTACKS.airSkillQ : PLAYER_ATTACKS.skillQ),
      duration: 99, // Driven by manual fire OR 7.0s timeout!
    });
    sound.playUltimateCharge();
    sound.playSwordSummon();
    this.vfx.spawnAuraRing(p.x, p.y - 4, p.palette.outline, 195 * this.stats.vfxScale);
    this.pushEvent('ultimate', 'VẠN KIẾM QUY TÔNG (+40% MAP) — CHỈ CHUỘT & CLICK/Q PHÓNG 15 KIẾM (7s)!');
  }

  private cancelHuyiyangChargeQ(showFeedback: boolean): void {
    if (!this.huyiyang.chargeStanceActive) return;
    this.huyiyang.cancelChargeStance();
    this.cinematicMotion.cancelChargeFocus();
    if (showFeedback && this.player) {
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, 'HỦY CHIÊU Q (GIỮ NGUYÊN NL)', 0x94a3b8, 15);
      this.pushEvent('huyiyang', 'ĐÃ HỦY THẾ CĂN LỰC Q — KHÔNG MẤT NĂNG LƯỢNG HAY HỒI CHIÊU');
    }
    this.emitHud(true);
  }

  private releaseHuyiyangChargedQ(): void {
    const p = this.player;
    if (!p || !this.huyiyang.chargeStanceActive) return;
    if (this.phase === 'playing' && (this.energy < this.maxEnergy || this.skillQCooldown > 0)) {
      this.cancelHuyiyangChargeQ(false);
      return;
    }

    const { power, mode, aimAngle } = this.huyiyang.commitChargedThrow();
    this.huyiyangThrowAimAngle = aimAngle;
    if (Math.abs(Math.cos(aimAngle)) > 0.04) {
      p.facing = Math.cos(aimAngle) >= 0 ? 1 : -1;
    }

    if (this.phase === 'playing') {
      this.energy = 0;
      const baseQ = CHARACTER_DEFINITIONS.huyiyang.stats.baseCdQ;
      this.skillQCooldown = baseQ * this.getEffectiveCooldownMult();
      this.applySkillHpCost();
    }

    p.invincibleTimer = 0.52;
    this.cinematicMotion.triggerHuyiyangThrowFocus(power, mode);
    this.beginAttack(p, PLAYER_ATTACKS.huyiyangSkillQ);
    this.emitHud(true);
  }

  private beginAttack(f: Fighter, spec: AttackSpec, facing?: 1 | -1): void {
    const preserveFreeAimFacing =
      isSonLamAction(spec.state) ||
      spec.state === 'denraiShoot' ||
      spec.state === 'denraiAirShoot' ||
      spec.state === 'huyiyangThrow' ||
      spec.state === 'huyiyangAirThrow' ||
      spec.state === 'huyiyangSkillQ';
    if (facing !== undefined) {
      f.facing = facing;
    } else if (f.isPlayer && spec.state !== 'backSpin' && !preserveFreeAimFacing) {
      const moveDir = this.getMoveInput();
      if (moveDir !== 0) f.facing = moveDir;
      else {
        const nearest = this.findNearestEnemy(f.x);
        if (nearest && Math.abs(nearest.x - f.x) < 340) {
          f.facing = nearest.x >= f.x ? 1 : -1;
        }
      }
    }
    const juraenLanceBasic = f.stance === 'juraen' && (spec.state.startsWith('juraenLance') || spec.state === 'juraenAirLance');
    const juraenSpeed = f.isPlayer
      ? juraenLanceBasic ? this.juraen.getLanceSpeedMult()
        : this.isJuraenAlternateBasic(spec.state) ? this.juraen.getLeapAttackSpeedMult() : 1
      : juraenLanceBasic ? this.duelAi.getJuraenAttackSpeed() : 1;
    const takayoAtkSlow = f.isPlayer && this.characterId === 'takayo' ? this.takayo.getAttackSpeedMult() : 1.0;
    const zhimingDrunkAtk = f.isPlayer && this.characterId === 'zhiming' ? this.zhiming.getAttackSpeedMult() : 1.0;
    const enaderCityAtk = f.isPlayer && this.characterId === 'enader' ? this.enader.getCityAttackSpeedMult(this.stats.heroLevel) : 1.0;
    const takiiroSpatialAtk = f.isPlayer && this.characterId === 'takiiro' ? this.takiiro.getSpatialAttackSpeedMult() : 1.0;
    const archerySpeed = spec.state === 'achikoShot'
      ? (f.isPlayer ? this.sonLam : this.duelSonLam).shootingSpeed : 1;
    if (f.stance === 'boeshoko') spec = spendBoeshokoCharge(f, spec);
    const fixedTiming = spec.state === 'centoneSkillQ' || spec.state === 'aodawaAimQ' || spec.state === 'achikoAimQ' || spec.state === 'juraenLeapDive' ||
      spec.state === 'juraenLeapLand' || spec.state === 'takayoRocketPunchE';
    const tacticalAtkAnimMult =
      !f.isPlayer && this.activeExpansionMap?.aiPacing === 'TACTICAL_SLOW'
        ? this.tacticalAi.getAttackAnimSpeedMult(f.id)
        : 1;
    const traitAtkAnimMult = !f.isPlayer ? this.enemyTraits.getAttackAnimSpeedMult(f.id) : 1;
    if (!f.isPlayer) {
      this.enemyTraits.onEnemyAttackStart(f as unknown as EnemyTraitEntity);
    }
    const kenseiBasicSpeed = spec.state.startsWith('kenseiAttack') || spec.state === 'kenseiAir1' ? KENSEI_BASIC_SPEED : 1;
    const speedScale = (fixedTiming ? 1
      : (f.isPlayer
        ? this.stats.attackSpeedMult * takayoAtkSlow * zhimingDrunkAtk * enaderCityAtk * takiiroSpatialAtk *
          this.mapPhysics.getPlayerAttackSpeedMult() *
          (this.terrain.natural.active('fatigue') ? NATURAL_HAZARDS.attackSpeedMultiplier : 1)
        : (isPveEnemy(f) ? PVE_BALANCE.attackSpeed : 1) * this.mapPhysics.getEnemyAttackSpeedMult(f.id, f.isBoss)) *
      juraenSpeed * archerySpeed * kenseiBasicSpeed) * tacticalAtkAnimMult * traitAtkAnimMult;
    if (f.isPlayer && this.characterId === 'ronin') {
      this.roninConnected = false;
      this.roninEntry = this.combatFeel.counterCritTimer > 0 ? 'riposte'
        : f.state === 'dodge' ? 'turn' : f.currentAttack ? 'chain'
        : f.state === 'run' || f.state === 'walk' ? 'stride' : 'ready';
    }
    f.attackSpeedScale = speedScale;
    f.state = spec.state;
    f.stateTime = 0;
    // Electrified enemies suffer +0.3s attack slowdown (Tê!)
    const elecDelay = !f.isPlayer && f.electrifiedTimer > 0 ? 0.3 : 0;
    f.stateDuration = spec.duration / speedScale + elecDelay;
    f.currentAttack = spec;
    f.hitTargets.clear();
    f.slashSpawned = false;

    // Alkone 5-Hit Basic Attack Overheat (1.5s CD every 5 basic attacks — INFINITE attacks while Q Blood Rage is active!)
    if (
      f.isPlayer &&
      this.characterId === 'alkone' &&
      this.phase === 'playing' &&
      this.alkoneBloodRageTimer <= 0 &&
      (spec.state === 'alkoneAttack1' ||
        spec.state === 'alkoneAttack2' ||
        spec.state === 'alkoneAttack3' ||
        spec.state === 'alkoneAttack4' ||
        spec.state === 'alkoneAirStab')
    ) {
      this.alkoneBasicStrikes++;
      if (this.alkoneBasicStrikes >= 5) {
        this.alkoneBasicStrikes = 0;
        this.alkoneOverheatPending = true;
      }
    }
    f.plungeImpacted = false;
    f.roninSwordsSummoned = false;
    f.roninSlamTriggered = false;
    f.alkoneDaggerThrown = false;
    f.denraiShotFired = false;
    f.denraiCoinTossed = false;
    f.denraiHighNoonShotsFired = 0;
    f.aetherPouchThrown = false;
    f.aetherStaffSlammed = false;
    f.bufferedAttack = false;
    f.bufferedAttackFacing = undefined;
    f.perfectDodgedThisAttack = false;
    f.bladeTrailR = [];
    f.bladeTrailL = [];

    if (spec.state === 'airAttack1' || spec.state === 'alkoneAirStab' || spec.state === 'chindAirAttack') {
      f.vy = f.vy > 0 ? Math.min(f.vy, 45) : Math.max(f.vy, -90);
      f.vx = f.facing * spec.lungeSpeed;
      if (spec.state === 'alkoneAirStab') sound.playAlkoneStab(false);
      else if (spec.state === 'chindAirAttack') sound.playChainWhip(false);
      else sound.playSlash(3, { maxDurationSec: f.stateDuration + 0.14 });
    } else if (spec.state === 'airAttack2') {
      f.vy = Math.max(f.vy, 60);
      f.vx = f.facing * spec.lungeSpeed;
      sound.playSlash(5, { maxDurationSec: f.stateDuration + 0.18 });
    } else if (spec.state === 'airSkillE') {
      f.vy = Math.max(f.vy, 0);
      f.vx = f.facing * 90;
    } else if (spec.state === 'skillQ' || spec.state === 'airSkillQ') {
      f.vx = 0;
      f.vy = -660; // Ronin leaps higher before summoning full circular sword halo!
    } else if (
      spec.state !== 'skillE' &&
      spec.state !== 'alkoneThrowE' &&
      spec.state !== 'alkoneUltDash' &&
      spec.state !== 'chindAimE' &&
      spec.state !== 'chindFireE' &&
      !spec.state.startsWith('denrai') &&
      !spec.state.startsWith('aether')
    ) {
      f.vx = f.facing * spec.lungeSpeed;
      if (spec.state === 'attack5' && f.y >= this.arena.groundY - 4) {
        f.vy = -220;
      }
      if (spec.state === 'alkoneEmpoweredStab') {
        this.alkoneEyeFlashTimer = 0.36; // Signature Alkone crimson eye-cross flash!
      }
      this.playAttackStartAudio(f, spec);
    }
  }

  private playAttackStartAudio(f: Fighter, spec: AttackSpec): void {
    const st = spec.state;
    const cap = Math.max(0.28, f.stateDuration + 0.14);
    if (f.stance === 'centone' || f.stance === 'boeshoko') {
      sound.playSignature(f.stance, st.endsWith('Q') ? 'skill_q' : st.endsWith('E') ? 'skill_e' : 'basic');
      return;
    }
    if (isSonLam(f.stance) && isSonLamAction(st)) {
      if (st === 'achikoAimQ') sound.playUltimateCharge();
      else sound.playSonLam(f.stance, st.endsWith('Q') ? 'skill_q' : st.endsWith('E') ? 'skill_e' : 'basic');
      return;
    }

    if (st.startsWith('alkone')) {
      sound.playAlkoneStab(spec.heavy);
      return;
    }
    if (st.startsWith('chind')) {
      if (st === 'chindPetalSlash') sound.playChindPetalSlash();
      else if (st === 'chindGrabThrow') sound.playGrabThrow();
      else sound.playChainWhip(spec.heavy);
      return;
    }
    if (st.startsWith('kazetsu')) {
      if (st === 'kazetsuSkillE' || st === 'kazetsuAirSkillE' || st === 'kazetsuSkillQ' || st === 'kazetsuStormSlash') {
        return;
      }
      sound.playKazetsuWindSlash(spec.heavy);
      return;
    }
    if (st.startsWith('gnyx')) {
      if (st === 'gnyxSkillE' || st === 'gnyxSkillQ') return;
      sound.playGNyxThreadWhip(spec.heavy);
      return;
    }
    if (st.startsWith('juraen')) {
      if (
        st === 'juraenLance1' ||
        st === 'juraenLance2' ||
        st === 'juraenLance3' ||
        st === 'juraenAirLance' ||
        st === 'juraenAirPlunge'
      ) {
        sound.playJuraenLance(spec.heavy);
      } else if (st === 'juraenDagger1' || st === 'juraenDagger2' || st === 'juraenAirDagger') {
        sound.playJuraenDagger();
      }
      return;
    }
    if (st.startsWith('mujinkafu')) {
      if (
        st === 'mujinkafuVoidStep' ||
        st === 'mujinkafuVoidReturn' ||
        st === 'mujinkafuSheathe' ||
        st === 'mujinkafuUltDraw' ||
        st === 'mujinkafuUltSheathe'
      ) {
        return;
      }
      sound.playMujinkafuVoidSlash(spec.heavy);
      return;
    }
    if (st.startsWith('takayo')) {
      if (st === 'takayoRocketPunchE') {
        sound.playUltimateCharge();
        return;
      }
      if (st === 'takayoSkillE' || st === 'takayoTransformQ') return;
      sound.playTakayoPunch(spec.heavy);
      return;
    }
    if (st.startsWith('oceanor')) {
      if (st === 'oceanorSkillE' || st === 'oceanorSkillQ') return;
      sound.playOceanorTridentSlash(spec.heavy);
      return;
    }
    if (st.startsWith('huyiyang')) {
      return; // Handled directly by HuyiyangController
    }
    if (st.startsWith('kensei')) {
      if (st === 'kenseiParryE' || st === 'kenseiCounterSlash' || st === 'kenseiSkillQ') return;
      sound.playKenseiNodachi(spec.heavy);
      return;
    }
    if (st.startsWith('chronos')) {
      return; // Handled directly by ChronosController
    }
    if (st.startsWith('nagozae')) {
      if (st === 'nagozaeSkillE' || st === 'nagozaeSkillQ') return;
      sound.playNagozaeShadowSlash(spec.heavy);
      return;
    }
    if (st.startsWith('zhiming')) {
      if (st === 'zhimingBreathE' || st === 'zhimingAirDrinkE' || st === 'zhimingDrawQ' || st === 'zhimingDragonQ') {
        return;
      }
      sound.playZhiMingSwordSlash(spec.heavy);
      return;
    }

    // Ronin & generic fallback
    const stepNum = Number(st.replace(/\D/g, '')) || 3;
    sound.playSlash(stepNum, { maxDurationSec: cap });
  }

  private stopEndedAttackAudio(f: Fighter, spec: AttackSpec): void {
    if (!f.isPlayer) return;
    const st = spec.state;
    // Always fade out trailing basic-attack custom audio when the swing ends
    sound.stopChannel('action', 0.11);

    if (
      st === 'skillE' ||
      st === 'airSkillE' ||
      st === 'chindFireE' ||
      st === 'juraenLeapDive' ||
      st === 'juraenSkillEHook' ||
      st === 'kazetsuSkillE' ||
      st === 'kazetsuAirSkillE' ||
      st === 'gnyxSkillE' ||
      st === 'mujinkafuVoidStep' ||
      st === 'mujinkafuVoidReturn' ||
      st === 'takayoSkillE' ||
      st === 'oceanorSkillE' ||
      st === 'huyiyangSkillE' ||
      st === 'nagozaeSkillE'
    ) {
      sound.stopChannel('skill_e', 0.14);
      sound.stopChannel('channel_loop', 0.12);
    } else if (
      st === 'skillQ' ||
      st === 'airSkillQ' ||
      st === 'denraiHighNoon' ||
      st === 'takayoTransformQ' ||
      st === 'huyiyangSkillQ' ||
      st === 'nagozaeSkillQ' ||
      st === 'zhimingDragonQ' ||
      st === 'mujinkafuUltSheathe'
    ) {
      sound.stopChannel('skill_q', 0.22);
    } else if (st === 'zhimingBreathE') {
      sound.stopChannel('channel_loop', 0.14);
    }
  }

  private getMoveInput(): -1 | 0 | 1 {
    if (this.phase !== 'playing') return 0;
    if (this.enemyTraits.isPlayerRooted() || this.enemyTraits.isPlayerGrabbed()) return 0;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return 0;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualMoveX < 0;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualMoveX > 0;
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  private getPointFacing(fighter: Fighter, aim?: Vec2, deadzone = 12): 1 | -1 | undefined {
    if (!aim || Math.abs(aim.x - fighter.x) <= deadzone) return undefined;
    return aim.x > fighter.x ? 1 : -1;
  }

  private getRadarAimFacing(fighter: Fighter): 1 | -1 {
    const aim = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : undefined;
    return this.getPointFacing(fighter, aim) ?? (this.getMoveInput() || fighter.facing);
  }

  private findNearestEnemy(x: number): Fighter | null {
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

  private isDenraiStealthed(f: Fighter): boolean {
    if (f.stance !== 'denrai' || f.hp <= 0 || f.state === 'death') return false;
    if (f.isPlayer) return this.denraiStealthTimer > 0;
    if (this.mode === 'pvp_local') return Boolean(f.denraiStealthed);
    return this.mode === 'duel' && this.duelAi.denraiStealthTimer > 0;
  }

  private targetableEnemies(): Fighter[] {
    if (this.mode !== 'pvp_local' && this.mode !== 'duel') return this.enemies;
    return this.enemies.filter((enemy) => !this.isDenraiStealthed(enemy));
  }

  private isDenraiHiddenFromViewer(f: Fighter): boolean {
    return (!f.isPlayer || (this.mode === 'pvp_local' && this.secondary)) && this.isDenraiStealthed(f);
  }

  private showFighterMovementVfx(f: Fighter): boolean {
    // Keep positional particles and their seeded random draws consistent on both PvP views.
    return (this.mode !== 'pvp_local' && this.mode !== 'duel') || !this.isDenraiStealthed(f);
  }

  private findRearEnemy(f: Fighter, maxDist: number): Fighter | null {
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      const dx = (e.x - f.x) * f.facing;
      if (dx < -10 && Math.abs(dx) <= maxDist) return e;
    }
    return null;
  }

  private findFrontEnemy(f: Fighter, maxDist: number): Fighter | null {
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      const dx = (e.x - f.x) * f.facing;
      if (dx >= -10 && dx <= maxDist) return e;
    }
    return null;
  }

  private updateDuelOpponent(dt: number, rawDt: number): void {
    if (this.duelAi.roundTransitionTimer > 0) {
      this.duelAi.roundTransitionTimer = Math.max(0, this.duelAi.roundTransitionTimer - rawDt);
      if (this.duelAi.roundTransitionTimer <= 0) {
        if (this.duelAi.matchWinner) {
          this.phase = 'gameover';
          this.persistSave();
          this.emitHud(true);
        } else {
          this.startNextDuelRound();
        }
      }
    }

    const rival = this.enemies[0];
    if (rival) {
      const playerCastingUlt =
        this.player.state === 'skillQ' ||
        this.player.state === 'airSkillQ' ||
        this.player.state === 'denraiHighNoon' ||
        this.player.state === 'aetherStormQ' ||
        this.player.state === 'kazetsuSkillQ' ||
        this.player.state === 'gnyxSkillQ' ||
        this.player.state === 'juraenAimQ' ||
        this.player.state === 'mujinkafuUltDraw' ||
        this.player.state === 'takayoTransformQ' ||
        this.player.state === 'oceanorSkillQ' ||
        this.player.state === 'huyiyangSkillQ' ||
        this.player.state === 'kenseiSkillQ' ||
        this.player.state === 'chronosTimeStopQ' ||
        this.player.state === 'nagozaeSkillQ' ||
        this.player.state === 'zhimingDrawQ' ||
        this.player.state === 'zhimingDragonQ' ||
        this.player.state === 'tfuneonCloseCrushQ' ||
        this.player.state === 'tfuneonSmgSprayQ' ||
        this.mujinkafu.drawingQ ||
        this.zhiming.drawingQ;
      const playerHeavy = Boolean(this.player.currentAttack?.heavy);
      this.duelAi.update({
        dt,
        clock: this.clock,
        groundY: this.arena.groundY,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        player: {
          x: this.player.x,
          y: this.player.y,
          vx: this.player.vx,
          vy: this.player.vy,
          facing: this.player.facing,
          hp: this.player.hp,
          maxHp: this.player.maxHp,
          scale: this.player.scale,
          state: this.player.state,
          stateTime: this.player.stateTime,
          stateDuration: this.player.stateDuration,
          invincibleTimer: this.player.invincibleTimer,
          stunTimer: this.player.stunTimer,
          onGround: this.isFighterGrounded(this.player),
        },
        playerHeroId: this.characterId,
        playerHidden: this.denraiStealthTimer > 0,
        playerCastingUlt,
        playerAttackingHeavy: playerHeavy,
        ai: {
          x: rival.x,
          y: rival.y,
          vx: rival.vx,
          vy: rival.vy,
          facing: rival.facing,
          hp: rival.hp,
          maxHp: rival.maxHp,
          scale: rival.scale,
          state: rival.state,
          stateTime: rival.stateTime,
          stateDuration: rival.stateDuration,
          invincibleTimer: rival.invincibleTimer,
          stunTimer: rival.stunTimer,
          onGround: this.isFighterGrounded(rival),
        },
        setAiPosition: (x, y, vx, vy, facing) => {
          const speed = this.controlMoveMultiplier(rival);
          const nextX = rival.x + (x - rival.x) * speed;
          const clearX = aodawaWallLimit(rival.x, nextX, y, this.arena.groundY, this.aodawaStoneSteps);
          rival.x = Math.max(this.arena.arenaLeft + 65, Math.min(this.arena.arenaRight - 65, clearX));
          rival.y = Math.min(this.aodawaFloorY(rival.x), y);
          rival.vx = clearX === nextX ? vx * speed : 0;
          rival.vy = vy;
          rival.facing = facing;
          if (
            rival.aiAnimTimer <= 0 &&
            !rival.currentAttack &&
            rival.state === 'idle' &&
            Math.abs(vx) > 40 &&
            this.isFighterGrounded(rival)
          ) {
            rival.state = 'run';
          }
        },
        setAiState: (st, dur, invinc) => {
          rival.currentAttack = null;
          rival.state = st;
          rival.stateTime = 0;
          rival.stateDuration = dur;
          rival.aiAnimTimer = dur;
          if (invinc) rival.invincibleTimer = Math.max(rival.invincibleTimer, invinc);
        },
        triggerAiMelee: (heavy, kenseiBasic) => {
          rival.aiAnimTimer = 0;
          rival.facing = this.player.x >= rival.x ? 1 : -1;
          if (isSonLam(rival.stance)) {
            this.duelSonLam.prepare({ x: this.player.x, y: this.player.y - 48 });
            const attack = heavy && rival.stance === 'aodawa' ? PLAYER_ATTACKS.aodawaCleave :
              rival.stance === 'moutte' && this.duelMoutte.nextUsesLeftHand() ? PLAYER_ATTACKS.moutteStrikeL :
              sonLamAttack(rival.stance, 'basic');
            this.beginAttack(rival, { ...attack, nextCombo: undefined });
            return;
          }
          const heroSpecMap: Record<Exclude<CharacterId, SonLamId>, { light: AttackSpec; heavy: AttackSpec }> = {
            ronin: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack4 },
            alkone: { light: PLAYER_ATTACKS.alkoneAttack1, heavy: PLAYER_ATTACKS.alkoneAttack4 },
            denrai: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
            chind: { light: PLAYER_ATTACKS.chindAttack1, heavy: PLAYER_ATTACKS.chindAttack3 },
            aether: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
            kazetsu: { light: PLAYER_ATTACKS.kazetsuAttack1, heavy: PLAYER_ATTACKS.kazetsuAttack4 },
            gnyx: { light: PLAYER_ATTACKS.gnyxAttack1, heavy: PLAYER_ATTACKS.gnyxAttack3 },
            juraen: this.duelAi.juraenHasLance
              ? { light: PLAYER_ATTACKS.juraenLance1, heavy: PLAYER_ATTACKS.juraenLance3 }
              : { light: PLAYER_ATTACKS.juraenDagger1, heavy: PLAYER_ATTACKS.juraenDagger2 },
            mujinkafu: { light: PLAYER_ATTACKS.mujinkafuAtk1, heavy: PLAYER_ATTACKS.mujinkafuAtk3 },
            takayo: { light: PLAYER_ATTACKS.takayoAttack1, heavy: PLAYER_ATTACKS.takayoAttack4 },
            oceanor: { light: PLAYER_ATTACKS.oceanorAttack1, heavy: PLAYER_ATTACKS.oceanorAttack3 },
            huyiyang: { light: PLAYER_ATTACKS.huyiyangThrow, heavy: PLAYER_ATTACKS.huyiyangSkillE },
            kensei: { light: PLAYER_ATTACKS.kenseiAttack1, heavy: PLAYER_ATTACKS.kenseiAttack3 },
            chronos: { light: PLAYER_ATTACKS.chronosCast, heavy: PLAYER_ATTACKS.chronosRewindE },
            nagozae: { light: PLAYER_ATTACKS.nagozaeAttack1, heavy: PLAYER_ATTACKS.nagozaeAttack4 },
            zhiming: { light: PLAYER_ATTACKS.zhimingAttack1, heavy: PLAYER_ATTACKS.zhimingAttack4 },
            tfuneon: { light: PLAYER_ATTACKS.tfuneonBaton1, heavy: PLAYER_ATTACKS.tfuneonBaton3 },
            veldris: { light: PLAYER_ATTACKS.veldrisShoot, heavy: PLAYER_ATTACKS.veldrisPierceShot },
            kohano: { light: PLAYER_ATTACKS.kohanoAttack1, heavy: PLAYER_ATTACKS.kohanoAttack5 },
            enader: { light: PLAYER_ATTACKS.enaderPistol, heavy: PLAYER_ATTACKS.enaderSniperFire },
            centone: { light: PLAYER_ATTACKS.centoneAttack1, heavy: PLAYER_ATTACKS.centoneAttack3 },
            boeshoko: { light: PLAYER_ATTACKS.boeshokoAttack1, heavy: PLAYER_ATTACKS.boeshokoAttack3 },
            takiiro: { light: PLAYER_ATTACKS.takiiroFist1, heavy: PLAYER_ATTACKS.takiiroFist3 },
          };
          const picked = heroSpecMap[rival.stance];
          const visualSpec = kenseiBasic ? PLAYER_ATTACKS[kenseiBasic] : heavy ? picked.heavy : picked.light;
          const duelAttack: AttackSpec = {
            ...visualSpec,
            nextCombo: undefined,
            damage: heavy ? 24 : 15,
            knockbackX: heavy ? 320 : 140,
            knockbackY: heavy ? -150 : -45,
            hitstop: heavy ? 0.048 : 0.024,
            energyGain: 0,
          };
          this.beginAttack(rival, duelAttack);
        },
        canCastQ: () => true,
        castSharedSkill: (slot, dir) => {
          if (rival.stance === 'centone' || rival.stance === 'boeshoko') {
            rival.aiAnimTimer = 0;
            this.beginAttack(rival, PLAYER_ATTACKS[rival.stance + 'Skill' + slot], dir);
            return { label: slot, duration: rival.stateDuration };
          }
          if (slot === 'Q' && rival.stance === 'denrai') {
            rival.aiAnimTimer = 0;
            this.startDenraiHighNoon(rival, { x: this.player.x, y: this.player.y - 48 * this.player.scale });
            return { label: 'Q · DUAL HIGH NOON', duration: rival.stateDuration };
          }
          if (slot === 'E' && rival.stance === 'takayo' && this.duelAi.newHeroes.isTakayoRobot()) {
            rival.aiAnimTimer = 0;
            this.startTakayoRocketPunch(rival, { x: this.player.x, y: this.player.y - 49 * this.player.scale });
            return { label: 'E · ĐẤM TÊN LỬA', duration: rival.stateDuration };
          }
          if (isSonLam(rival.stance)) {
            const action = slot === 'Q' ? 'q' : 'e';
            rival.aiAnimTimer = 0;
            rival.facing = dir;
            this.duelSonLam.prepare({ x: this.player.x, y: this.player.y - 48 });
            this.beginAttack(rival, sonLamAttack(rival.stance, action));
            if (rival.stance === 'aodawa' && action === 'e') this.prepareAodawaLeap(rival, this.player.x);
            return { label: action.toUpperCase(), duration: rival.stateDuration };
          }
          if (slot === 'Q') return null;
          const binding = SHARED_SKILL_KITS[this.duelOpponentId]?.[slot];
          if (!binding) return null;
          rival.aiAnimTimer = 0;
          rival.facing = dir;
          binding.cast(rival, this.buildSharedSkillEnv(rival, true));
          return { label: binding.label, duration: rival.stateDuration };
        },
        triggerAiDodge: (dir) => {
          rival.currentAttack = null;
          rival.state = 'dodge';
          rival.stateTime = 0;
          rival.stateDuration = 0.28;
          rival.invincibleTimer = 0.34;
          rival.facing = dir;
          rival.vx = dir * 680;
          this.vfx.spawnDodgeArc(rival.x, rival.y, dir, {
            outer: rival.palette.slashOuter,
            mid: rival.palette.outline,
            core: rival.palette.slashCore,
          });
          this.vfx.spawnFloatingText(rival.x, rival.y - 104, 'EVADE!', 0x7dd3fc, 17);
          sound.playDash(true);
        },
        damagePlayer: (rawDmg, kbX, kbY, heavy, stunSec, tag) => {
          if (this.player.hp <= 0 || this.player.state === 'death' || this.isDenraiStealthed(this.player) ||
            this.duelAi.roundTransitionTimer > 0) return;
          if (
            this.characterId === 'kensei' &&
            this.kensei.tryParryIncomingHit(
              rival.x,
              this.buildKenseiCtx({ x: rival.x, y: rival.y - 48 })
            )
          ) {
            return;
          }
          if (this.tryChindSubstitute()) return;
          if (this.characterId === 'futugo') {
            const blocked = this.sonLam.blockMelee(rival, this.player, rawDmg);
            if (blocked.blocked) {
              sound.playBlock();
              this.vfx.spawnAuraRing(blocked.x, blocked.y - 54, 0xc0f46f, 68);
              this.vfx.spawnFloatingText(blocked.x, blocked.y - 118, 'BỤI GAI CHẮN!', 0xc0f46f, 17);
              if (blocked.reflectDamage > 0) {
                this.applyNewHeroDirectDamage(rival.id, blocked.reflectDamage, (rival.x >= this.player.x ? 1 : -1) * 120, -30, 0, false, {
                  tag: 'GAI PHẢN!',
                });
              }
              return;
            }
          }
          if (this.alkoneBloodRageTimer > 0) {
            rawDmg = Math.max(1, Math.round(rawDmg * 0.7));
            this.vfx.spawnFloatingText(this.player.x, this.player.y - 108, 'HUYẾT NỘ -30% ST', 0xfda4af, 16);
          }
          const debuffScale = (rival.atkDebuffTimer > 0 ? 0.8 : 1.0) * (rival.combatWeakenTimer > 0 ? 0.7 : 1.0) *
            this.aodawaAttackMultiplier(rival);
          const totalArmor = this.getEffectivePlayerArmor();
          const red = 100 / (100 + Math.max(0, totalArmor));
          let dmg = Math.max(4, Math.round(rawDmg * DUEL_BOT_BALANCE.damage * this.opponentGearDamageScale * debuffScale * red));
          if (this.characterId === 'tfuneon') {
            const swatRes = this.tfuneon.processIncomingDamage(
              dmg,
              this.tfuneon.stance === 'melee',
              rival.x,
              this.player.x,
              this.player.y,
              (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
              (ev) => this.pushEvent('tfuneon', ev)
            );
            dmg = Math.max(2, Math.round(dmg * swatRes.dmgMult));
            if (swatRes.reflectedDmg > 0) {
              this.applyNewHeroDirectDamage(rival.id, swatRes.reflectedDmg, (rival.x >= this.player.x ? 1 : -1) * 160, -50, 0, false, {
                tag: 'PHẢN 15%!',
              });
            }
          }
          const hpDmg = this.absorbPlayerDamageWithShield(dmg);
          this.player.hp = Math.max(0, this.player.hp - hpDmg);
          this.reflectGearDamage(hpDmg, rival);
          this.player.flashTimer = 0.14;
          const duelKb = this.computePlayerEdgeAwareKnockback(this.player, kbX, kbY);
          const resistsCombatResolve = this.resistsHitReaction(this.player);
          if (!resistsCombatResolve) {
            this.player.vx = duelKb.vx;
            this.player.vy = Math.min(this.player.vy, duelKb.vy);
          }
          const resistsFlinch = this.characterId === 'juraen' && this.player.hp > 0 &&
            this.juraen.resistsChainHit(battleRandom);
          if (!resistsCombatResolve && stunSec && stunSec > 0 && this.player.hp > 0 && !resistsFlinch) {
            this.player.currentAttack = null;
            this.player.state = 'stunned';
            this.player.stateTime = 0;
            this.player.stunTimer = Math.max(this.player.stunTimer, stunSec);
            if (this.characterId === 'juraen') {
              this.juraen.cancelELeapAim();
              this.juraen.cancelQAim();
            }
          } else if (!resistsCombatResolve && heavy && this.player.hp > 0 && !resistsFlinch) {
            this.player.currentAttack = null;
            this.player.state = 'hit';
            this.player.stateTime = 0;
            this.player.stateDuration = 0.32;
            if (this.characterId === 'juraen') {
              this.juraen.cancelELeapAim();
              this.juraen.cancelQAim();
            }
          }
          this.shakeIntensity = Math.max(this.shakeIntensity, heavy ? 14 : 7);
          this.vfx.spawnImpact(this.player.x, this.player.y - 52, (Math.sign(kbX || 1) as 1 | -1), rival.palette, heavy, this.stats.vfxScale);
          this.spawnDamageNumber(this.player.x, this.player.y - 98, dmg, { kind: 'playerHit', heavy });
          sound.playHit(heavy);
          if (this.player.hp <= 0) {
            this.handleDuelRoundEnd('ai');
          }
        },
        triggerPlayerPerfectDodge: () => {
          this.slowMoTimer = 0.28;
          this.energy = Math.min(this.maxEnergy, this.energy + 25 * this.stats.energyGainMult);
          this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0x38bdf8, 125);
          this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, 'PERFECT DODGE! +25% NL', 0x7dd3fc, 20);
          this.pushEvent('dodge', 'PERFECT DODGE!');
          sound.playDash(true);
        },
        spawnAuraRing: (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
        spawnFloatingText: (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        addShake: (a) => {
          this.shakeIntensity = Math.max(this.shakeIntensity, a);
        },
        pushEvent: (label) => this.pushEvent('combo', label),
        playSlash: (step) => sound.playHeroBasicAttack(this.duelOpponentId, step >= 4, step),
        playShoot: (heavy) =>
          this.duelOpponentId === 'juraen'
            ? sound.playJuraenPressureShot(heavy)
            : sound.playGunshot(heavy),
        playDash: () => sound.playDash(true),
        playBurst: () => sound.playHeroBurst(this.duelOpponentId),
      });
    }
  }

  private isPlayerTimeFrozen(): boolean {
    if (this.phase !== 'playing') return false;
    if (this.mode === 'pvp_local') return this.lanTimeFrozen && !this.pvpSync.roundTransitionTimer;
    return this.mode === 'duel' && !this.duelAi.roundTransitionTimer &&
      this.enemies[0]?.stance === 'chronos' && this.duelAi.wave2Heroes.isChronosTimeStop();
  }

  // --- Main Step ---

  private step(rawDt: number, draw: boolean): void {
    if (this.paused && this.mode !== 'pvp_local') {
      this.renderScreenFlash(0);
      return;
    }

    // Expedition non-combat screen (Branching Map / Event / Victory): keep arena atmospheric without running combat
    if (
      this.phase === 'playing' &&
      this.mode === 'expedition' &&
      this.expedition.active &&
      this.expedition.screen !== 'combat'
    ) {
      this.arena.update(rawDt, this.camX, this.clock);
      this.terrain.render();
      this.updateCamera(rawDt);
      this.renderScreenFlash(rawDt);
      return;
    }

    if (this.isPlayerTimeFrozen()) {
      if (this.mode === 'duel') {
        this.clock += rawDt;
        const rival = this.enemies[0];
        if (rival) this.updateFighter(rival, rawDt, draw);
        this.updateDuelOpponent(rawDt, rawDt);
        this.vfx.update(rawDt, draw);
      }
      if (draw) {
        this.renderFighterFrame(this.player);
        if (!this.secondary) this.updateCamera(rawDt);
        this.renderScreenFlash(rawDt);
      }
      return;
    }
    const chronosTimeStopped = this.characterId === 'chronos' && this.chronos.isTimeStopped();

    if (this.playerDropThroughTimer > 0) {
      this.playerDropThroughTimer = Math.max(0, this.playerDropThroughTimer - rawDt);
    }

    // Update Style Rank & Sakuga Cinematic Finisher Choreography!
    if (this.phase === 'playing' && this.mode !== 'pvp_local') {
      this.styleFinisher.update(rawDt);
      if (this.styleFinisher.finisher.active) {
        this.stepCinematicFinisher(rawDt);
        this.vfx.update(rawDt * 0.45);
        this.arena.update(rawDt * 0.25, this.camX, this.clock);
        this.updateCamera(rawDt);
        this.renderScreenFlash(rawDt);
        this.emitHud(false);
        return;
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 22);
      this.lastFeelOffsets = this.combatFeel.update(rawDt, 0, this.holdingRoninFollowup());
      this.updateCamera(rawDt);
      this.renderScreenFlash(rawDt);
      return;
    }

    // Slow-motion world scale (Mujinkafu Q: 5% PvE / 42% PvP Duel so rivals can react; ChinD E & Juraen Q Radar: ~20%!)
    const mujinSlowMo = this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ;
    const zhimingSlowMo = this.characterId === 'zhiming' && this.zhiming.drawingQ;
    const chindSlowMo = this.player?.state === 'chindAimE';
    const juraenSlowMo = this.characterId === 'juraen' && this.juraen.aimingQ;
    const remoteDomainScale = this.mode === 'pvp_local' && this.phase === 'playing' && !this.isTakayoRobot(this.player) &&
      this.enemies[0]?.stance !== 'chronos' ? this.pvpSync.remoteDomainSlow : 1;
    const localTimeScale = mujinSlowMo
      ? this.mode === 'pvp_local'
        ? 0.68
        : this.mode === 'duel'
        ? 0.42
        : 0.05
      : zhimingSlowMo
      ? this.mode === 'pvp_local'
        ? 0.72
        : this.mode === 'duel'
        ? 0.45
        : 0.14
      : juraenSlowMo
      ? this.mode === 'pvp_local'
        ? 0.68
        : 0.2
      : chindSlowMo
      ? this.mode === 'pvp_local'
        ? 0.68
        : 0.22
      : this.slowMoTimer > 0
      ? 0.28
      : 1;
    const timeScale = chronosTimeStopped ? 1 : Math.min(localTimeScale, remoteDomainScale);
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
    }

    const dt = rawDt * timeScale;
    this.clock += dt;
    this.lastFeelOffsets = this.combatFeel.update(rawDt, dt, this.holdingRoninFollowup());
    const queued = this.combatFeel.peekBuffered();
    const current = this.player?.currentAttack;
    const roninReady = current && this.characterId === 'ronin' && roninStroke(current.state) &&
      ((queued === 'attack' && current.nextCombo) ||
       ((queued === 'dodge' || queued === 'skillE') && this.roninConnected &&
        this.player.stateTime * this.player.attackSpeedScale >= current.activeEnd));
    if (queued && this.player && (!current || roninReady)) {
      this.flushBufferedCombatAction();
    }

    // ChinD Skill E Real-Time 3s Conical Radar Sweep (sweeps smoothly regardless of world slow-mo!)
    if (this.player?.state === 'chindAimE') {
      this.chindAimTimer = Math.max(0, this.chindAimTimer - rawDt);
      this.chindRadarPhase += rawDt * 2.55; // Smooth continuous up/down cone sweep (no auto-aim!)
      if (this.chindLobbyAutoFireE && this.chindAimTimer < 2.15 && Math.abs(this.getChindRadarAngle()) < 0.08) {
        this.chindLobbyAutoFireE = false;
        this.fireChindSpearE();
      } else if (this.chindAimTimer <= 0) {
        this.fireChindSpearE();
      }
    }

    // Timers & Character Buffs
    this.attackCooldown = Math.max(0, this.attackCooldown - dt *
      (this.terrain.natural.active('fatigue') ? NATURAL_HAZARDS.attackSpeedMultiplier : 1));
    this.skillECooldown = Math.max(0, this.skillECooldown - dt);
    this.skillQCooldown = Math.max(0, this.skillQCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.roninDmgResistTimer = Math.max(0, this.roninDmgResistTimer - dt);
    this.alkonePrimedStabTimer = Math.max(0, this.alkonePrimedStabTimer - dt);
    this.alkoneEyeFlashTimer = Math.max(0, this.alkoneEyeFlashTimer - rawDt);
    this.denraiStealthTimer = Math.max(0, this.denraiStealthTimer - dt);
    this.denraiHatGlintTimer = Math.max(0, this.denraiHatGlintTimer - rawDt);
    this.chindFireChainTimer = Math.max(0, this.chindFireChainTimer - rawDt);
    this.chindSubstituteTimer = Math.max(0, this.chindSubstituteTimer - dt);
    this.chindGrabCooldown = Math.max(0, this.chindGrabCooldown - dt);
    this.alkoneBlinkCooldown = Math.max(0, this.alkoneBlinkCooldown - dt);
    this.aetherBeamTimer = Math.max(0, this.aetherBeamTimer - dt);

    // Aether 7-Second Storm + Impenetrable Protective Dome + Wide Map Camera!
    if (this.aetherStormTimer > 0) {
      this.aetherStormTimer = Math.max(0, this.aetherStormTimer - dt);
      this.aetherStormCloudAlpha = Math.min(1, this.aetherStormCloudAlpha + dt * 2.4);
      this.targetZoom = this.phase === 'lobby' ? 0.86 : 0.68; // Widens map vision dramatically!

      // Impenetrable Dome physically repels enemies who approach within 112px!
      for (const e of this.targetableEnemies()) {
        if (e.state === 'death') continue;
        const dx = e.x - this.player.x;
        const dist = Math.abs(dx);
        if (dist < 112 && Math.abs(e.y - this.player.y) < 120) {
          const pushDir: 1 | -1 = dx >= 0 ? 1 : -1;
          e.x = Math.max(this.arena.arenaLeft + 50, Math.min(this.arena.arenaRight - 50, this.player.x + pushDir * 116));
          e.vx = pushDir * 320;
          if (battleRandom() < dt * 8) {
            this.vfx.spawnAuraRing(e.x, e.y - 48, 0x38bdf8, 52);
          }
        }
      }

      // Continuously call down targeted storm lightning strikes wherever enemies are! (Upgraded faster cadence!)
      this.aetherStormStrikeAcc += dt;
      if (this.aetherStormStrikeAcc >= 0.54) {
        this.aetherStormStrikeAcc = 0;
        const living = this.enemies.filter((e) => e.state !== 'death');
        if (living.length > 0) {
          for (const e of living) {
            this.stormStrikes.push({
              id: this.nextId++,
              x: Math.max(this.arena.arenaLeft + 60, Math.min(this.arena.arenaRight - 60, e.x + e.vx * 0.14)),
              phase: 'telegraph',
              timer: 0,
              telegraphDuration: 0.44,
              strikeDuration: 0.28,
              hitIds: new Set(),
            });
          }
        } else {
          this.stormStrikes.push({
            id: this.nextId++,
            x: Math.max(this.arena.arenaLeft + 80, Math.min(this.arena.arenaRight - 80, this.player.x + (battleRandom() - 0.5) * 650)),
            phase: 'telegraph',
            timer: 0,
            telegraphDuration: 0.42,
            strikeDuration: 0.28,
            hitIds: new Set(),
          });
        }
      }

      if (this.aetherStormTimer <= 0) {
        this.targetZoom = this.phase === 'lobby' ? 1.04 : 1;
        sound.stopChannel('skill_q', 0.18);
      }
    } else if (this.aetherStormCloudAlpha > 0) {
      this.aetherStormCloudAlpha = Math.max(0, this.aetherStormCloudAlpha - dt * 1.4);
    }

    if (this.denraiReloadTimer > 0) {
      this.denraiReloadTimer = Math.max(0, this.denraiReloadTimer - dt);
      if (this.denraiReloadTimer <= 0) {
        this.denraiAmmo = this.denraiMaxAmmo;
        this.denraiHatGlintTimer = 0.5; // Signature Cowboy Hat-Tip Glint on reload!
        if (this.player.state === 'denraiReload') {
          this.player.state = 'idle';
        }
        sound.playCoinToss();
      }
    }

    // Lobby anti-drift re-anchor & Solo Showcase colored Spotlight
    if (this.phase === 'lobby') {
      if (this.showcaseMode) {
        this.renderShowcaseSpotlight();
        if (this.enemies[0]) {
          this.enemies[0].renderer.container.visible = false;
        }
      } else {
        this.showcaseSpotlightGfx.clear();
      }
      const busy =
        Boolean(this.player.currentAttack) ||
        this.flyingSwords.length > 0 ||
        this.thrownDaggers.length > 0 ||
        this.triangleDaggers.length > 0 ||
        this.tossedCoins.length > 0 ||
        this.bullets.length > 0 ||
        this.sakuraPetals.length > 0 ||
        this.chindFireChainTimer > 0 ||
        this.magicPouches.length > 0 ||
        this.stormStrikes.length > 0 ||
        this.aetherStormTimer > 0;
      if (busy) {
        this.lobbyIdleTimer = 0;
      } else {
        this.lobbyIdleTimer += dt;
        if (this.lobbyIdleTimer > (this.showcaseMode ? 0.55 : 1.35)) {
          this.player.x += (LOBBY_PLAYER_X - this.player.x) * Math.min(1, dt * 5.2);
          this.player.facing = 1;
          if (this.enemies[0]) {
            this.enemies[0].x += (LOBBY_DUMMY_X - this.enemies[0].x) * Math.min(1, dt * 4.5);
            this.enemies[0].facing = -1;
          }
        }
      }
    } else {
      this.showcaseSpotlightGfx.clear();
    }

    if (this.alkoneBloodRageTimer > 0) {
      this.alkoneBloodRageTimer = Math.max(0, this.alkoneBloodRageTimer - dt);
      this.alkoneBloodRageElapsed += dt;
      if (this.alkoneBloodRageElapsed >= 5.0 || this.alkoneBloodRageTimer <= 0) {
        this.alkoneBloodRageTimer = 0;
        this.alkoneBloodRageElapsed = 0;
        this.alkoneRageStacks = 0;
        sound.stopChannel('skill_q', 0.16);
      }
    }

    if (this.phase === 'playing') {
      const passiveRegen = this.mode === 'training' ? 22 : 5.2;
      this.energy = Math.min(
        this.maxEnergy,
        this.energy + dt * passiveRegen * this.stats.energyGainMult * this.relicMods.energyGainMult
      );

      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
          this.comboTimer = 0;
        }
      }
    }

    // Local Realtime PvP: Step 1 — Apply remote interpolation & authoritative HP FIRST!
    const pvpRemote = this.mode === 'pvp_local' && this.phase === 'playing' ? this.enemies[0] ?? null : null;
    this.pvpShots = [];
    this.pvpAchikoBleed = undefined;
    this.pvpMoutteLockedHit = false;
    this.pvpAodawaTrueDamage = 0;
    this.pvpAodawaImpact = undefined;
    const pvpRemoteBefore = pvpRemote
      ? {
          hp: pvpRemote.hp,
          stunTimer: pvpRemote.stunTimer,
          slowTimer: pvpRemote.slowTimer,
          burnTimer: pvpRemote.burnTimer,
          burnDps: pvpRemote.burnDps,
          shockTimer: pvpRemote.shockTimer ?? 0,
          shockDps: pvpRemote.shockDps ?? 0,
          poisonTimer: pvpRemote.poisonTimer,
          atkDebuffTimer: pvpRemote.atkDebuffTimer,
          physVulnTimer: pvpRemote.physVulnTimer,
          combatWeakenTimer: pvpRemote.combatWeakenTimer,
          vx: pvpRemote.vx,
          vy: pvpRemote.vy,
        }
      : null;

    // Phase 2 expansion systems (Maps 6–8 ONLY; zero overhead and zero behavior change on Maps 1–5)
    if (!chronosTimeStopped && this.activeExpansionMap && this.phase === 'playing') {
      if (this.triggerZones.isActive()) {
        this.triggerZones.update(this.player.x, (zone) => this.spawnExpansionTriggerZone(zone));
      }
      if (this.tacticalAi.isActive()) {
        this.tacticalAi.refreshTokens(this.enemies, this.player.x, dt);
      }
      if (this.hazardManager.isActive()) {
        this.hazardManager.update(dt, {
          player: this.player,
          enemies: this.enemies as unknown as HazardTargetEntity[],
          groundY: this.arena.groundY,
          onDamagePlayer: (dmg, kbX, label) => {
            if (!this.player || this.player.state === 'death' || this.player.invincibleTimer > 0) return;
            if (this.tryChindSubstitute()) return;
            const actual = this.absorbPlayerDamageWithShield(Math.max(1, Math.round(dmg * this.hazardDamageMultiplier())));
            this.subtractFighterHp(this.player, actual);
            this.player.flashTimer = 0.12;
            if (Math.abs(kbX) > 1 && !this.resistsHitReaction(this.player)) this.player.vx = kbX;
            this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, `${label} -${actual}`, 0xf87171, 17);
          },
          onDamageEnemy: (target, dmg, kbX, label) => {
            const enemy = this.enemies.find((e) => e.id === target.id);
            if (!enemy || enemy.killed || enemy.state === 'death') return;
            this.subtractFighterHp(enemy, Math.max(1, Math.round(dmg)));
            enemy.flashTimer = 0.1;
            if (Math.abs(kbX) > 1) enemy.vx = kbX;
            this.vfx.spawnFloatingText(enemy.x, enemy.y - 104, `${label} -${dmg}`, 0xfb923c, 16);
            if (enemy.hp <= 0 && !enemy.isDummy) {
              this.handleEnemyKilled(this.player, enemy, kbX >= 0 ? 1 : -1);
            }
          },
          onCameraShake: (intensity) => {
            this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
          },
          onFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
          onHazardAlertChange: (alert) => {
            this.lastHazardAlert = alert;
            this.emitHud(true);
          },
        });
        const inToxicNow = this.hazardManager.isEntityInsideToxicCloud(this.player.x, this.player.y);
        if (inToxicNow !== this.lastToxicCloudPlayerFlag) {
          this.lastToxicCloudPlayerFlag = inToxicNow;
          this.emitHud(true);
        }
      }
    }

    // Phase 3 composable enemy traits (Survival Waves, Boss Rush, Maps 6–8; zero overhead on Maps 1–5)
    if (!chronosTimeStopped && this.phase === 'playing' && this.mode !== 'pvp_local' && this.mode !== 'duel' && this.player) {
      this.enemyTraits.update(dt, this.buildEnemyTraitContext());
    }

    // Time Stop pauses enemy physics, AI, attacks and status timers.
    this.updateFighter(this.player, dt, draw);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (this.mode === 'pvp_local' && this.phase === 'playing') {
        continue;
      }
      if (this.coopCombat?.isGuestActive() && this.phase === 'playing') {
        if (draw) {
          e.animClock += dt;
          this.animateSyncedFighter(e, dt);
        }
        continue;
      }
      if (e.hp <= 0 && !e.isDummy) this.handleEnemyKilled(this.player, e, e.facing);
      if (chronosTimeStopped) {
        if (draw) this.renderFighterFrame(e);
        continue;
      }
      if (this.phase === 'playing' && !e.killed && e.state !== 'death') this.updateEnemyAI(e, dt);
      this.updateFighter(e, dt, draw);

      // Keep Lobby/Training dummies immortal & fresh
      if (e.isDummy && e.hp < e.maxHp * 0.45) {
        e.hp = e.maxHp;
      }

      if (e.state === 'death') {
        e.deathFadeTimer += dt;
        e.renderer.container.alpha = Math.max(0, 1 - Math.max(0, e.deathFadeTimer - 0.85) / 0.65);
        if (e.deathFadeTimer > 1.55) {
          this.enemyTraits.removeEnemy(e.id, e.renderer.container);
          this.fighterLayer.removeChild(e.renderer.container);
          this.enemies.splice(i, 1);
        }
      }
    }

    this.updateSonLam(dt, draw, chronosTimeStopped);
    // Update all dynamic projectiles, petals & waves
    this.updateFlyingSwords(dt);
    this.updateThrownDaggers(dt);
    this.updateTriangleDaggers(dt);
    this.updateBullets(dt);
    this.updateTossedCoins(dt);
    this.updateSakuraPetals(dt);
    this.updateFireWaves(dt);
    this.updateMagicPouches(dt);
    this.updateStormStrikes(dt);

    // Check wave completion (not in lobby or training)
    if (this.relicStormConduitCd > 0) {
      this.relicStormConduitCd = Math.max(0, this.relicStormConduitCd - dt);
    }

    if (!chronosTimeStopped && this.phase === 'playing' && this.player) {
      this.hazards.update(dt, {
        playerX: this.player.x,
        playerY: this.player.y,
        playerInvincible: this.player.invincibleTimer > 0,
        playerIntangible: this.isDenraiStealthed(this.player),
        playerHead: this.fighterHead(this.player),
        playerStormDomeActive: this.characterId === 'aether' && this.aetherStormTimer > 0,
        playerDodging: this.player.state === 'dodge',
        interceptProjectile: (from, to, damage) =>
          this.stopSonLamShot({ from, to }, damage) || this.sonLam.strikeSpirits(from, to, 29, damage),
        groundY: this.arena.groundY,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        clock: this.clock,
        damagePlayer: (rawDmg, kbDir, label, sourceId) => {
          if (this.player.state === 'death' || (label === 'DUNG NHAM!' && this.isTakayoRobot(this.player))) return;
          if (this.tryChindSubstitute()) return;
          const source = this.enemies.find((enemy) => enemy.id === sourceId);
          if (
            this.characterId === 'kensei' &&
            this.kensei.tryParryIncomingHit(
              this.player.x - kbDir * 80,
              this.buildKenseiCtx({ x: this.player.x - kbDir * 160, y: this.player.y - 48 })
            )
          ) {
            return;
          }
          const anyBossDebuffed = this.enemies.some((en) => en.state !== 'death' && en.atkDebuffTimer > 0);
          const anyWeakened = this.enemies.some((en) => en.state !== 'death' && en.combatWeakenTimer > 0);
          const hcAtkMult = this.isClassicHardcoreActive() ? HARDCORE_RULES.enemyStatMultiplier : 1;
          const bloodMoonDmgMult = source ? this.mapPhysics.getEnemyDamageMult(source.id, source.isBoss) : (this.mapPhysics.isBloodMoonActive() ? MAP_PHYSICS_CONFIG.bloodMoonEnemyDmgMult : 1);
          const sourceBossMult = source?.isBoss ? PVE_BALANCE.bossOverallPowerMult : 1;
          const adjRaw = Math.round(rawDmg * PVE_BALANCE.damage * sourceBossMult * hcAtkMult * bloodMoonDmgMult * this.mapPhysics.getPlayerIncomingDamageMult() * (anyBossDebuffed ? 0.8 : 1.0) * (anyWeakened ? 0.7 : 1.0) *
            (source ? this.aodawaAttackMultiplier(source) : 1));
          const totalArmor = this.getEffectivePlayerArmor();
          let dmg = Math.max(1, Math.round(adjRaw * (100 / (100 + totalArmor))));
          if (this.roninDmgResistTimer > 0) dmg = Math.max(1, Math.round(dmg * 0.8));
          if (this.characterId === 'kazetsu' && this.kazetsu.isStormDamageReduced()) dmg = Math.max(1, Math.round(dmg * 0.7));
          if (this.characterId === 'tfuneon') {
            const swatRes = this.tfuneon.processIncomingDamage(
              dmg,
              this.tfuneon.stance === 'melee',
              this.player.x - kbDir * 90,
              this.player.x,
              this.player.y,
              (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
              (ev) => this.pushEvent('tfuneon', ev)
            );
            dmg = Math.max(1, Math.round(dmg * swatRes.dmgMult));
            if (swatRes.reflectedDmg > 0) {
              const nearestAttacker = this.findNearestEnemy(this.player.x);
              if (nearestAttacker) {
                this.applyNewHeroDirectDamage(nearestAttacker.id, swatRes.reflectedDmg, (nearestAttacker.x >= this.player.x ? 1 : -1) * 140, -40, 0, false, {
                  tag: 'PHẢN 15%!',
                });
              }
            }
          }
          const hpDmg = this.absorbPlayerDamageWithShield(dmg);
          this.player.hp = Math.max(0, this.player.hp - hpDmg);
          this.reflectGearDamage(hpDmg, source);
          this.player.flashTimer = 0.14;
          const hzKb = this.computePlayerEdgeAwareKnockback(this.player, kbDir * 240, 0);
          if (!this.resistsHitReaction(this.player)) this.player.vx = hzKb.vx;
          this.vfx.spawnImpact(this.player.x, this.player.y - 48, kbDir, BOSS_PALETTE, true, 1.0);
          this.spawnDamageNumber(this.player.x, this.player.y - 96, dmg, { kind: 'playerHit', heavy: true });
          this.shakeIntensity = Math.max(this.shakeIntensity, 12);
          sound.playHit(true);
          if (this.player.hp <= 0) {
            this.player.state = 'knockback';
            this.phase = 'gameover';
            this.slowMoTimer = 0.5;
            sound.stopAllSkillAudio(0.12);
            this.syncBgmScene();
            this.persistSave();
            this.emitHud(true);
          }
        },
        pullPlayer: (dx) => {
          if (!this.player || this.player.state === 'death' || this.isFighterControlImmune(this.player)) return;
          this.player.x = Math.max(
            this.arena.arenaLeft + 48,
            Math.min(this.arena.arenaRight - 48, this.player.x + dx)
          );
        },
        slowPlayer: (duration) => {
          if (!this.player || this.player.state === 'death' || this.player.invincibleTimer > 0 ||
              this.isFighterControlImmune(this.player)) return;
          this.player.slowTimer = Math.max(this.player.slowTimer, duration);
        },
        healEnemiesNear: (hx, radius, healPct) => {
          for (const ally of this.enemies) {
            if (ally.hp <= 0 || ally.state === 'death' || ally.killed || ally.isDummy) continue;
            if (Math.abs(ally.x - hx) <= radius) {
              const healAmt = Math.max(12, Math.round(ally.maxHp * healPct));
              healLivingFighter(ally, healAmt);
              this.vfx.spawnFloatingText(ally.x, ally.y - 104, `+${healAmt} HP`, 0x4ade80, 16);
            }
          }
        },
        triggerPerfectDodge: (sx, sy) => {
          this.slowMoTimer = 0.28;
          this.energy = Math.min(this.maxEnergy, this.energy + 25 * this.stats.energyGainMult * this.relicMods.energyGainMult);
          this.vfx.spawnAuraRing(sx, sy, 0x38bdf8, 110);
          this.vfx.spawnFloatingText(this.player.x, this.player.y - 115, 'PERFECT DODGE! +25% NL', 0x7dd3fc, 20);
          this.pushEvent('dodge', 'PERFECT DODGE!');
          if (this.mode === 'expedition' && this.mutationMods?.phantomDodge) {
            this.skillECooldown = Math.max(0, this.skillECooldown * 0.6);
            const burstDmg = Math.max(18, Math.round(this.stats.baseAtk * 1.6));
            this.vfx.spawnAuraRing(sx, sy, 0x7dd3fc, 190);
            for (const en of this.enemies) {
              if (en.killed || en.state === 'death' || en.isDummy) continue;
              if (Math.abs(en.x - sx) <= 190) {
                this.subtractFighterHp(en, burstDmg);
                this.vfx.spawnFloatingText(en.x, en.y - 102, `TÀN ẢNH -${burstDmg}`, 0x38bdf8, 16);
                if (en.hp <= 0) this.handleEnemyKilled(this.player, en, en.x >= sx ? 1 : -1);
              }
            }
          }
        },
        addShake: (a) => {
          this.shakeIntensity = Math.max(this.shakeIntensity, a);
        },
        spawnAuraRing: (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
        playBurst: () => sound.playUltimateBlast(),
      });
    }

    // Update Interactive Multi-Tier Terrain, Pillars & Dynamic Stage Hazards + Finisher Sigil!
    if (this.phase === 'playing' && this.mode !== 'pvp_local') {
      if (this.terrain.enabled && this.player) {
        const terrainFighters = [
          {
            id: String(this.player.id),
            x: this.player.x,
            y: this.player.y,
            vx: this.player.vx,
            vy: this.player.vy,
            isPlayer: true,
            isBoss: false,
            alive: this.player.hp > 0,
            knockbackActive: this.player.state === 'knockback',
          },
          ...this.enemies.map((e) => ({
            id: String(e.id),
            x: e.x,
            y: e.y,
            vx: e.vx,
            vy: e.vy,
            isPlayer: false,
            isBoss: e.isBoss,
            alive: e.state !== 'death' && !e.killed,
            knockbackActive: e.state === 'knockback' || e.state === 'thrown',
          })),
        ];
        const tCb = this.buildTerrainCallbacks();
        if (!chronosTimeStopped) {
          this.updateNaturalHazards(dt);
          this.terrain.update(dt, this.player.x, terrainFighters, tCb, rawDt);
        }
        for (const tf of terrainFighters) {
          if (!chronosTimeStopped && !tf.isPlayer && tf.alive && tf.knockbackActive) {
            this.terrain.checkWallCrash(tf, tCb);
          }
        }
      }

      // Update Stage Entry Gate / Dimensional Portal & Squad Elite Auras
      if (this.player) {
        let nearestDist = Infinity;
        for (const e of this.enemies) {
          if (e.killed || e.state === 'death' || e.isDummy) continue;
          const d = Math.abs(e.x - this.player.x);
          if (d < nearestDist) nearestDist = d;
        }
        if (this.player.currentAttack) this.entryPortal?.breakGraceEarly();
        this.entryPortal?.update(dt, this.player.x, nearestDist, draw);
      }
      if (draw) this.squadAi?.render(this.enemies, this.clock);

      // Phase 2 Universal Map Physics (Maps 1–8), Domino Knockback & Arena Wall Bounce
      if (!chronosTimeStopped && this.player && this.mode !== 'training' && this.mode !== 'duel') {
        const playerGrounded = this.isFighterGrounded(this.player);
        this.mapPhysics.update(
          dt,
          {
            x: this.player.x,
            y: this.player.y,
            vx: this.player.vx,
            vy: this.player.vy,
            maxHp: this.player.maxHp,
            grounded: playerGrounded,
            invincible: this.player.invincibleTimer > 0,
            blocking: this.player.state === 'block',
            blockTime: this.player.stateTime,
            facing: this.player.facing,
          },
          this.enemies,
          {
            onDamagePlayer: (dmg, launchVy, label, color) => {
              if (!this.player || this.player.state === 'death' || this.player.invincibleTimer > 0) return;
              const adj = this.absorbPlayerDamageWithShield(Math.max(1, Math.round(dmg * this.mapPhysics.getPlayerIncomingDamageMult())));
              this.subtractFighterHp(this.player, adj);
              this.player.flashTimer = 0.14;
              if (launchVy !== null && !this.resistsHitReaction(this.player)) {
                this.player.vy = launchVy;
              }
              this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, `${label} -${adj}`, color, 17);
              if (this.player.hp <= 0) {
                this.handleCoopOrSoloPlayerDeath();
              }
            },
            onDrainPlayerEnergy: (amount) => {
              this.energy = Math.max(0, this.energy - amount);
            },
            onGainPlayerEnergy: (amount, label) => {
              this.energy = Math.min(this.maxEnergy, this.energy + amount * this.stats.energyGainMult);
              this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, label, 0xfacc15, 20);
            },
            onDamageEnemy: (enemyId, dmg, launchVy, guardDmg, label, color, electrifySec) => {
              const enemy = this.enemies.find((en) => en.id === enemyId && !en.killed && en.state !== 'death');
              if (!enemy) return;
              this.subtractFighterHp(enemy, Math.max(1, Math.round(dmg)));
              enemy.flashTimer = 0.12;
              if (guardDmg > 0) enemy.guardHp = Math.max(0, enemy.guardHp - guardDmg);
              if (launchVy !== null) enemy.vy = launchVy;
              if (electrifySec) enemy.electrifiedTimer = Math.max(enemy.electrifiedTimer, electrifySec);
              this.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `${label} -${dmg}`, color, 16);
              if (enemy.hp <= 0 && !enemy.isDummy) {
                this.handleEnemyKilled(this.player, enemy, enemy.facing);
              }
            },
            onFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
            onCameraShake: (intensity) => {
              this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
            },
          },
          draw
        );

        // Player basic/skill attacks on Map 1 can cut down Hanging Oil Lanterns
        if (this.player.currentAttack && this.mapPhysics.mapKey === 'crimson_moon') {
          this.mapPhysics.tryHitHangingLantern(
            this.player.x + this.player.facing * 95,
            this.player.y - 140,
            135,
            (tx, ty, txt, col, sz) => this.vfx.spawnFloatingText(tx, ty, txt, col, sz)
          );
        }

        // Universal Domino / Bowling Knockback
        const dominoEvents = resolveDominoCollisions(
          this.enemies,
          this.mapPhysics.getClock(),
          this.mapPhysics.dominoCooldowns,
          Math.max(18, Math.round(this.stats.baseAtk * 0.8 * (this.mode === 'expedition' ? (this.mutationMods?.dominoDmgMult ?? 1) : 1)))
        );
        for (const ev of dominoEvents) {
          const victim = this.enemies.find((en) => en.id === ev.victimId && !en.killed && en.state !== 'death');
          if (!victim) continue;
          this.subtractFighterHp(victim, ev.damage);
          victim.guardHp = Math.max(0, victim.guardHp - ev.guardDamage);
          victim.vx = ev.vx;
          if (!ev.isBoss) {
            victim.vy = ev.vy;
            victim.state = 'knockback';
            victim.stateTime = 0;
          } else {
            victim.slowTimer = Math.max(victim.slowTimer, 1.4);
          }
          victim.flashTimer = 0.12;
          this.vfx.spawnFloatingText(victim.x, victim.y - 108, `DOMINO! -${ev.damage}`, 0xfef08a, 17);
          if (victim.hp <= 0 && !victim.isDummy) {
            this.handleEnemyKilled(this.player, victim, ev.vx >= 0 ? 1 : -1);
          }
        }

        // Universal Arena Wall Bounce for non-boss enemies
        const wallLeft = this.activeExpansionMap ? 0 : this.arena.arenaLeft;
        const wallRight = this.activeExpansionMap ? this.activeExpansionMap.worldWidth : this.arena.arenaRight;
        for (const enemy of this.enemies) {
          const bounce = resolveWallBounce(enemy, wallLeft, wallRight);
          if (!bounce) continue;
          enemy.x = bounce.x;
          enemy.vx = bounce.bounceVx;
          enemy.vy = bounce.bounceVy;
          this.subtractFighterHp(enemy, bounce.bonusDamage);
          enemy.flashTimer = 0.14;
          this.shakeIntensity = Math.max(this.shakeIntensity, 8);
          this.vfx.spawnFloatingText(enemy.x, enemy.y - 116, `DỘI TƯỜNG! -${bounce.bonusDamage}`, 0xf97316, 17);
          if (enemy.hp <= 0 && !enemy.isDummy) {
            this.handleEnemyKilled(this.player, enemy, bounce.bounceVx >= 0 ? 1 : -1);
          }
        }

        // Phase 5 Arena Environment: Mud/Frost-Bog, Roaming Tornadoes, Earthquakes & Visibility Weather
        if (this.arenaEnv?.isActive() && this.player) {
          const envScreenW = this.app?.screen.width ?? 1280;
          const envScreenH = this.app?.screen.height ?? 720;
          this.arenaEnv.update(
            dt,
            {
              x: this.player.x,
              y: this.player.y,
              vx: this.player.vx,
              vy: this.player.vy,
              maxHp: this.player.maxHp,
              grounded: playerGrounded,
              invincible: this.player.invincibleTimer > 0,
            },
            this.enemies,
            {
              onDamagePlayer: (dmg, launchVy, staggerSec, label, color) => {
                if (!this.player || this.player.state === 'death' || this.player.invincibleTimer > 0) return;
                const adj = this.absorbPlayerDamageWithShield(Math.max(1, Math.round(dmg)));
                this.subtractFighterHp(this.player, adj);
                this.player.flashTimer = 0.14;
                if (launchVy !== null && !this.resistsHitReaction(this.player)) {
                  this.player.vy = launchVy;
                }
                if (staggerSec > 0 && !this.resistsHitReaction(this.player)) {
                  this.player.staggerTimer = Math.max(this.player.staggerTimer, staggerSec);
                }
                this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, `${label} -${adj}`, color, 17);
                if (this.player.hp <= 0) {
                  this.handleCoopOrSoloPlayerDeath();
                }
              },
              onDamageEnemy: (enemyId, dmg, launchVy, guardDmg, slowSec, label, color) => {
                const enemy = this.enemies.find((en) => en.id === enemyId && !en.killed && en.state !== 'death');
                if (!enemy) return;
                this.subtractFighterHp(enemy, Math.max(1, Math.round(dmg)));
                enemy.flashTimer = 0.12;
                if (guardDmg > 0) enemy.guardHp = Math.max(0, enemy.guardHp - guardDmg);
                if (!enemy.isBoss && launchVy !== null) enemy.vy = launchVy;
                if (slowSec > 0) enemy.slowTimer = Math.max(enemy.slowTimer, slowSec);
                this.vfx.spawnFloatingText(enemy.x, enemy.y - 102, `${label} -${dmg}`, color, 16);
                if (enemy.hp <= 0 && !enemy.isDummy) {
                  this.handleEnemyKilled(this.player, enemy, enemy.facing);
                }
              },
              onCameraShake: (intensity) => {
                this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
              },
              onFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
            },
            envScreenW,
            envScreenH,
            draw
          );
        }
      }

      // Phase 5 Real-Time Co-op LAN Sync (Host-Authoritative / Guest interpolation)
      this.stepCoopSync(dt, draw);

      // Evaluate & draw Tử Ấn (Cinematic Finisher Execution Sigil)
      if (this.player && this.player.hp > 0 && this.mode !== 'training') {
        this.renderFinisherSigil(this.findFinisherCandidate());
      } else {
        this.finisherSigilGfx.clear();
      }

      // Render Flying Enemy (`sky_stalker`) aerial dive lock-on telegraphs
      renderFlyingEnemyTelegraphs(this.flyingTelegraphGfx, this.enemies, this.clock);
    } else {
      this.flyingTelegraphGfx.clear();
    }

    if (this.phase === 'playing' && !this.coopCombat?.isGuestActive() && this.mode !== 'training' && this.mode !== 'duel' && this.mode !== 'pvp_local') {
      const alive = this.enemies.filter((e) => e.state !== 'death' && !e.killed).length;
      if (alive === 0) {
        this.waveClearDelay += dt;
        if (this.waveClearDelay >= 1.15) {
          this.waveClearDelay = 0;

          if (this.activeExpansionMap) {
            if (!this.triggerZones.areAllZonesTriggered()) {
              return;
            }
            this.resolveExpansionStageVictory(
              this.activeExpansionMap.id,
              this.activeExpansionStage,
              this.activeExpansionMode
            );
            return;
          }

          if (this.mode === 'campaign') {
            const stageDef = getCampaignStageDefinition(this.campaignMapId, this.campaignStage);
            const rec = recordCampaignStageClear(
              this.campaignProgress,
              this.campaignMapId,
              this.campaignStage,
              this.styleFinisher.peakGrade,
              this.runDifficulty,
            );
            this.campaignProgress = rec.nextProgress;
            const styleMult = this.styleFinisher.getSoulsBonusMult();
            const baseReward = rec.isFirstClear ? stageDef.firstClearSouls : stageDef.repeatSouls;
            const soulsEarned = Math.round(
              baseReward * styleMult * PVE_BALANCE.stageSoulsMultiplier * this.getNonPvpSoulsMult()
            );
            this.souls += soulsEarned;
            const campDrop = computeSpecializationMaterialDrop({
              source: 'campaign',
              mapId: this.campaignMapId,
              stage: this.campaignStage,
              isBoss: this.campaignStage >= 15,
              isHardcore: this.runDifficulty === 'HARDCORE',
            });
            this.circuitCores += campDrop.cores;
            this.crimsonRubies += campDrop.rubies;
            const campMatNote =
              campDrop.cores > 0 || campDrop.rubies > 0
                ? ` · +${campDrop.cores} Thạch Anh +${campDrop.rubies} Hồng Ngọc`
                : '';
            if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
              this.highestStyleRank = this.styleFinisher.peakGrade;
            }
            this.campaignVictory = {
              difficulty: this.runDifficulty,
              mapId: this.campaignMapId,
              stage: this.campaignStage,
              soulsEarned,
              peakStyle: this.styleFinisher.peakGrade,
              unlockedNextStage: rec.unlockedNextStage,
              unlockedNextMapId: rec.unlockedNextMapId,
              isFirstClear: rec.isFirstClear,
            };
            this.paused = true;
            const campCoopEmeralds = this.tryAwardCoopEmeraldDrop(
              this.campaignStage >= 15,
              true,
              this.player?.x ?? ARENA_CENTER_X,
              this.player?.y ?? this.arena.groundY
            );
            this.emitCoopCombatEndIfHost('victory', soulsEarned, `Vượt ải ${this.campaignStage}`, campCoopEmeralds);
            sound.stopAllSkillAudio(0.1);
            this.persistSave();
            this.pushEvent(
              'wave',
              rec.unlockedNextMapId
                ? `VƯỢT BOSS STAGE ${this.campaignStage} — MỞ KHÓA BẢN ĐỒ MỚI! +${soulsEarned} SOULS${campMatNote}`
                : `VƯỢT STAGE ${this.campaignStage}! +${soulsEarned} SOULS${campMatNote}`
            );
            this.emitHud(true);
            return;
          }

          if (this.mode === 'expedition' && this.expedition.active) {
            const curNode = this.expedition.getCurrentNode();
            const isBossNode = curNode?.type === 'boss';
            const isEliteNode = curNode?.type === 'elite';
            const comboMeta = curNode?.hazardComboId ? EXPEDITION_HAZARD_COMBOS[curNode.hazardComboId] : null;
            const styleMult =
              this.styleFinisher.getSoulsBonusMult() *
              this.cursedMods.soulsMult *
              (comboMeta ? comboMeta.soulsBonusMult : 1);
            const roomSouls = Math.round(
              ((isBossNode ? 120 : isEliteNode ? 72 : 45) + this.expedition.act * 18) *
                styleMult *
                this.getNonPvpSoulsMult()
            );
            this.souls += roomSouls;
            const raidDrop = computeSpecializationMaterialDrop({
              source: 'expedition',
              act: this.expedition.act,
              isBoss: isBossNode,
              isHardcore: this.runDifficulty === 'HARDCORE',
            });
            const bonusCores = comboMeta?.bonusCores ?? 0;
            const bonusRubies =
              (comboMeta?.bonusRubies ?? 0) +
              (isBossNode && this.expedition.act >= 2 && this.expedition.cursedBoons.length > 0 ? 1 : 0);
            this.circuitCores += raidDrop.cores + bonusCores;
            this.crimsonRubies += raidDrop.rubies + bonusRubies;
            const healAmt = Math.round((isBossNode ? 65 : 28) * this.cursedMods.healMult);
            healLivingFighter(this.player, healAmt);
            this.updateExpeditionRecord();
            if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
              this.highestStyleRank = this.styleFinisher.peakGrade;
            }
            const adv = this.expedition.markCurrentNodeCleared();
            this.persistSave();
            const matNote =
              raidDrop.cores + bonusCores > 0 || raidDrop.rubies + bonusRubies > 0
                ? ` · +${raidDrop.cores + bonusCores} Thạch Anh +${raidDrop.rubies + bonusRubies} Hồng Ngọc`
                : '';
            if (adv.runVictory) {
              const expRunEmeralds = this.tryAwardCoopEmeraldDrop(
                true,
                true,
                this.player?.x ?? ARENA_CENTER_X,
                this.player?.y ?? this.arena.groundY
              );
              this.emitCoopCombatEndIfHost('victory', roomSouls, 'Chinh phục Đột Kích!', expRunEmeralds);
              this.pushEvent('expedition', `CHINH PHỤC HÀNH TRÌNH ĐỘT KÍCH! +${roomSouls} SOULS${matNote}`);
            } else if (adv.actCleared) {
              this.pushEvent('expedition', `HOÀN THÀNH CHƯƠNG! MỞ KHÓA CHƯƠNG ${this.expedition.act}!${matNote}`);
            } else {
              this.pushEvent('expedition', `VƯỢT TẦNG! +${roomSouls} SOULS${matNote} · CHỌN PHÒNG TIẾP THEO`);
            }
            if (!adv.runVictory) {
              if (isEliteNode || isBossNode || Boolean(comboMeta) || curNode?.type === 'cursed') {
                const muts = rollMutationChoices(this.expedition.activeMutations, 3);
                if (muts.length > 0) this.pendingMutationChoices = muts;
              }
              const choices = rollRelicChoices(this.activeRelics, 3);
              if (choices.length > 0 && (isEliteNode || isBossNode || battleRandom() < 0.6)) {
                this.pendingRelicChoices = choices;
              }
            }
            this.emitHud(true);
            return;
          }

          const clearedWave = this.wave;
          this.wave++;
          if (this.mode === 'survival' && this.wave > this.bestWave) {
            this.bestWave = this.wave;
          }
          if (this.mode === 'boss_rush') {
            this.bossRushKillsThisRun++;
            if (this.bossRushKillsThisRun > this.bestBossKills) {
              this.bestBossKills = this.bossRushKillsThisRun;
            }
          }
          if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
            this.highestStyleRank = this.styleFinisher.peakGrade;
          }
          const styleMult = this.styleFinisher.getSoulsBonusMult();
          const waveBonus = Math.round(
            ((this.mode === 'boss_rush' ? 68 : 34) + this.wave * 11) * styleMult * this.getNonPvpSoulsMult()
          );
          this.souls += waveBonus;
          if (this.mode === 'boss_rush') {
            const brDrop = computeSpecializationMaterialDrop({
              source: 'boss_rush',
              isBoss: true,
              isHardcore: this.runDifficulty === 'HARDCORE',
            });
            this.circuitCores += brDrop.cores;
            this.crimsonRubies += brDrop.rubies;
          } else if (this.mode === 'survival') {
            const svDrop = computeSpecializationMaterialDrop({
              source: 'survival',
              wave: clearedWave,
              isHardcore: this.runDifficulty === 'HARDCORE',
            });
            this.circuitCores += svDrop.cores;
            this.crimsonRubies += svDrop.rubies;
          }
          healLivingFighter(this.player, 35);
          this.vfx.spawnFloatingText(
            this.player.x,
            this.player.y - 120,
            `+${waveBonus} SOULS`,
            0xfde047,
            22
          );
          this.persistSave();
          if (this.terrain.enabled) {
            const nextWaveSeed = computeStageTerrainSeed(this.arena.getThemeId(), 50 + this.wave);
            this.terrain.setupForTheme(
              this.arena.getThemeId(),
              this.activeModifier,
              true,
              ARENA_CENTER_X,
              nextWaveSeed
            );
            this.syncArenaFloorAndVoidState(false);
            this.snapFighterToVoidRockIfNeeded(this.player);
          }
          this.spawnModeWave(this.wave);

          // Offer Roguelike 1-of-3 Relic Draft after Wave 1, 3, 5, 7... or after EVERY Boss in Boss Rush!
          const shouldOfferRelic =
            this.mode === 'boss_rush' || clearedWave === 1 || clearedWave % 2 === 1;
          if (shouldOfferRelic) {
            const choices = rollRelicChoices(this.activeRelics, 3);
            if (choices.length > 0) {
              this.pendingRelicChoices = choices;
              this.paused = true;
              this.emitHud(true);
            }
          }
        }
      }
    }

    // Hitstop can make this the last visible combat pose in a catch-up batch.
    const drawWorld = draw || this.hitstopTimer > 0;
    // High Noon lock-on reticles during Phase 1 of Denrai Q
    const lockOns: RenderableLockOn[] = [];
    const highNoonPoint = this.player.denraiHighNoonPoint;
    if (this.player.state === 'denraiHighNoon' && highNoonPoint) {
      const norm = this.player.stateTime / Math.max(0.01, this.player.stateDuration);
      if (norm < 0.68) {
        const prog = Math.min(1, norm / 0.62);
        const right = this.getDenraiHighNoonPath(this.player, highNoonPoint, true);
        const left = this.getDenraiHighNoonPath(this.player, highNoonPoint, false);
        for (const e of this.enemies) {
          if (e.state === 'death' || this.isDenraiHiddenFromViewer(e)) continue;
          if (this.highNoonHits(e, right) || this.highNoonHits(e, left)) {
            lockOns.push({ x: e.x, y: e.y - 50 * e.scale, progress: prog });
          }
        }
      }
    }

    // Build ChinD active Animated Interlocking Chain-Spears & 10m Conical Radar Sweep
    const chains: RenderableChain[] = [];
    const ab = this.isChindAberration();
    if (this.chindFireChainTimer > 0) {
      const ratio = this.chindFireChainTimer / 0.42;
      chains.push({
        x1: this.player.joints.handR.x,
        y1: this.player.joints.handR.y,
        x2: this.chindFireEndX,
        y2: this.chindFireEndY,
        fiery: true,
        aberration: ab,
        waveAmp: 15 * ratio,
        wavePhase: this.clock * 34,
        sag: 5 * (1 - ratio),
        showSpearhead: true,
      });
    } else if (this.characterId === 'chind' && this.player.state === 'chindAimE') {
      // Sinuous chain looped behind ChinD's back from left hand to right hand while aiming 10m radar!
      chains.push({
        x1: this.player.joints.handL.x,
        y1: this.player.joints.handL.y,
        x2: this.player.joints.handR.x - this.player.facing * 42,
        y2: this.player.joints.handR.y + 14,
        fiery: true,
        aberration: ab,
        waveAmp: 9,
        wavePhase: this.clock * 14,
        sag: 24,
        showSpearhead: true,
      });
    } else if (
      this.characterId === 'chind' &&
      this.player.currentAttack &&
      (this.player.state === 'chindAttack1' ||
        this.player.state === 'chindAttack2' ||
        this.player.state === 'chindAttack3' ||
        this.player.state === 'chindAirAttack')
    ) {
      const norm = this.player.stateTime / Math.max(0.01, this.player.stateDuration);
      const ext = Math.sin(Math.min(1, norm / 0.88) * Math.PI);
      if (ext > 0.06) {
        const reach = 225 * ext * this.stats.vfxScale;
        const ang =
          this.player.state === 'chindAttack2'
            ? -0.44 + norm * 0.25
            : this.player.state === 'chindAttack3'
            ? -0.85 + norm * 1.45
            : this.player.state === 'chindAirAttack'
            ? 0.45
            : 0.04 + Math.sin(norm * Math.PI * 2) * 0.14;
        chains.push({
          x1: this.player.joints.handR.x,
          y1: this.player.joints.handR.y,
          x2: this.player.joints.handR.x + Math.cos(ang) * reach * this.player.facing,
          y2: this.player.joints.handR.y + Math.sin(ang) * reach,
          fiery: false,
          aberration: ab,
          waveAmp: 24 * (1 - ext * 0.45),
          wavePhase: this.clock * 26,
          sag: 18 * (1 - ext * 0.65),
          showSpearhead: true,
        });
      }
    }

    let radar: RenderableRadar | null = null;
    if (this.player.state === 'chindAimE') {
      radar = {
        x: this.player.x + this.player.facing * 18,
        y: this.player.y - 52,
        facing: this.player.facing,
        minAngle: -0.82,
        maxAngle: 0.46,
        currentAngle: this.getChindRadarAngle(),
        radius: CHIND_E_RANGE_PX, // Exact 10-meter (500px) cone preview!
        remainingRatio: this.chindAimTimer / (3.0 * this.getEffectiveDurationMult()),
      };
    }

    // Aether active 180° Sweeping Lightning Beam visual
    let lightningBeam: RenderableLightningBeam | null = null;
    if (this.characterId === 'aether' && this.player.state === 'aetherBeamE') {
      const originX = this.player.joints.handR.x + Math.cos(this.aetherBeamAngle) * 58;
      const originY = this.player.joints.handR.y + Math.sin(this.aetherBeamAngle) * 58;
      lightningBeam = {
        x1: originX,
        y1: originY,
        angle: this.aetherBeamAngle,
        length: 460,
        facing: this.player.facing,
        clock: this.clock,
      };
    }

    // Highlight the safe retreat petal ChinD can fall back to, and show Sakura Target Reticle at mouse cursor!
    const bestPetalId = this.findSafeSakuraPetal()?.id ?? -1;
    const sakuraCursor =
      this.phase === 'playing' &&
      this.characterId === 'chind' &&
      this.sakuraPetals.length > 0 &&
      this.hasMousePos
        ? this.getMouseWorldPos()
        : null;

    // Render VFX & Dynamic World Projectiles
    if (drawWorld) this.vfx.renderWorldEntities(
      this.flyingSwords.map(
        (sw): RenderableSword => ({
          x: sw.x,
          y: sw.y,
          angle: sw.angle,
          scale: this.stats.vfxScale,
          outerColor: this.player.palette.slashOuter,
          midColor: this.player.palette.slashMid,
          coreColor: this.player.palette.slashCore,
          trail: sw.trail,
        })
      ),
      this.thrownDaggers.map(
        (td): RenderableThrownDagger => ({
          x: td.x,
          y: td.y,
          angle: td.facing === 1 ? 0 : Math.PI,
          trail: td.trail,
        })
      ),
      this.triangleDaggers.map(
        (d): RenderableTriangleDagger => ({
          x: d.x,
          y: d.y,
          remainingRatio: d.life / d.maxLife,
          pulse: this.clock,
          index: d.index,
        })
      ),
      this.bullets.map(
        (b): RenderableBullet => ({
          x: b.x,
          y: b.y,
          vx: b.vx,
          vy: b.vy,
          isCrit: b.isCrit,
          isVenom: b.isVenom,
          trail: b.trail,
        })
      ),
      this.tossedCoins.map((c): RenderableCoin => {
        const info = this.getCoinAngleInfo(c);
        return {
          x: c.x,
          y: c.y,
          spinAngle: c.spinAngle,
          zone: info.zone,
          reflectDirX: info.reflectDirX,
          reflectDirY: info.reflectDirY,
          remainingRatio: c.life / c.maxLife,
        };
      }),
      lockOns,
      chains,
      radar,
      this.sakuraPetals.map(
        (pt): RenderableSakuraPetal => ({
          x: pt.x,
          y: pt.y,
          rot: pt.rot,
          size: pt.size,
          highlighted: pt.id === bestPetalId,
        })
      ),
      this.fireWaves.map(
        (fw): RenderableFireWave => ({
          x: fw.x,
          y: fw.y,
          facing: fw.facing,
          radius: fw.radius,
          alpha: Math.max(0, fw.life / fw.maxLife),
        })
      ),
      sakuraCursor,
      this.magicPouches.map(
        (mp): RenderableMagicPouch => ({
          x: mp.x,
          y: mp.y,
          rot: mp.rot,
          trail: mp.trail,
        })
      ),
      lightningBeam,
      this.stormStrikes.map(
        (st): RenderableStormStrike => ({
          x: st.x,
          groundY: this.arena.groundY,
          phase: st.phase,
          progress: Math.min(
            1,
            st.timer / Math.max(0.01, st.phase === 'telegraph' ? st.telegraphDuration : st.strikeDuration)
          ),
        })
      ),
      this.aetherStormCloudAlpha,
      this.camX
    );

    this.kazetsu.container.visible = this.characterId === 'kazetsu';
    this.gnyx.container.visible = this.characterId === 'gnyx';
    this.juraen.container.visible = this.characterId === 'juraen';
    this.mujinkafu.container.visible = this.characterId === 'mujinkafu';
    this.takayo.container.visible = this.characterId === 'takayo';
    this.oceanor.container.visible = this.characterId === 'oceanor';
    this.huyiyang.container.visible = this.characterId === 'huyiyang';
    this.kensei.container.visible = this.characterId === 'kensei';
    this.chronos.container.visible = this.characterId === 'chronos';
    this.nagozae.container.visible = this.characterId === 'nagozae';
    this.zhiming.container.visible = this.characterId === 'zhiming';
    this.tfuneon.container.visible = this.characterId === 'tfuneon';
    this.veldris.container.visible = this.characterId === 'veldris';
    this.kohano.container.visible = this.characterId === 'kohano';
    this.enader.container.visible = this.characterId === 'enader';
    this.takiiro.container.visible = this.characterId === 'takiiro';
    this.centone.container.visible = this.characterId === 'centone';
    this.chindMarks.container.visible = this.characterId === 'chind';
    this.duelAi.container.visible = this.mode === 'duel' && this.phase === 'playing';

    if (this.mode === 'duel' && this.phase === 'playing' && this.player && !chronosTimeStopped) {
      this.updateDuelOpponent(dt, rawDt);
    }

    if (this.characterId === 'mujinkafu' && this.player) {
      this.mujinkafu.update(dt, rawDt, this.buildMujinkafuCtx());
    }

    if (this.characterId === 'juraen' && this.player) {
      if (this.juraen.aimingE && this.isPlayerActionLocked(this.player)) this.juraen.cancelELeapAim();
      if (this.juraen.aimingQ && this.player.state !== 'juraenAimQ') this.juraen.cancelQAim();
      const juraenMaxE = 5.5 * this.getEffectiveCooldownMult();
      this.juraen.update(dt, {
        hideEPreview: this.mode === 'pvp_local' && this.secondary,
        playerX: this.player.x,
        playerY: this.player.y,
        playerFacing: this.player.facing,
        muzzlePos: {
          x: this.player.joints.handR.x + this.player.facing * 42,
          y: this.player.joints.handR.y - 2,
        },
        mouseWorld: this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: this.player.x + this.player.facing * 360, y: this.player.y - 48 },
        enemies: this.getJuraenEnemyTargets(),
        groundY: this.arena.groundY,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        damageMult: this.getEffectiveDamageMult(),
        vfxScale: this.stats.vfxScale,
        skillEMaxCd: juraenMaxE,
        clock: this.clock,
        rawDt,
        dealDirectDamage: (id, d, pen, kx, ky, hv, tag) =>
          this.applyJuraenDirectDamage(id, d, pen, kx, ky, hv, tag),
        stunEnemy: (enemyId, durationSec) => {
          const target = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
          if (!target || target.hp <= 0 || this.isTakayoRobot(target)) return;
          if (target.isBoss) {
            target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 2.5);
            this.vfx.spawnFloatingText(target.x, target.y - 122, 'BOSS MIỄN CHOÁNG (-25% TỐC)', 0x7dd3fc, 15);
            return;
          }
          let effDur = durationSec;
          if (target.archetype === 'duelist') {
            const dim = this.duelAi.computeDiminishedAiStun(durationSec);
            if (dim.brokeOut) {
              this.vfx.spawnAuraRing(target.x, target.y - 48, 0xfef08a, 100);
              this.vfx.spawnFloatingText(target.x, target.y - 118, 'PHÁ KHỐNG CHẾ!', 0xfef08a, 18);
              return;
            }
            effDur = dim.duration;
          }
          target.currentAttack = null;
          target.pendingEnemyAttack = null;
          target.telegraphTimer = 0;
          target.state = 'stunned';
          target.stateTime = 0;
          target.stunTimer = Math.max(target.stunTimer, effDur);
        },
        executeHeadshot: (enemyId, hitX, hitY) => {
          const target = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
          if (!target || target.hp <= 0 || target.killed) return;
          if (this.isTakayoRobot(target)) {
            this.applyNewHeroDirectDamage(enemyId, this.stats.baseAtk * 1.8, 0, 0, 0, true, { isPhysical: true });
            return;
          }
          this.slowMoTimer = 0.28;
          this.screenFlashColor = 0xfef08a;
          this.screenFlashAlpha = 0.34;
          this.vfx.spawnImpactFlareAsset(hitX, hitY, 0xef4444, 0.52 * this.stats.vfxScale);
          this.vfx.spawnFloatingText(hitX, hitY - 40, '☠ HEADSHOT! TẤT SÁT!', 0xef4444, 28);
          this.pushEvent('juraen', `☠ HEADSHOT — TẤT SÁT ${target.name}!`);
          if (target.isDummy) {
            target.hp = 1;
            target.flashTimer = 0.25;
            target.state = 'knockback';
            target.stateTime = 0;
            target.stateDuration = 0.7;
            target.vx = this.player.facing * 420;
            target.vy = -210;
          } else {
            target.hp = 0;
            target.flashTimer = 0.25;
            this.handleEnemyKilled(this.player, target, this.player.facing);
          }
        },
        movePlayerTo: (x, y, facing, spawnGhost) => {
          if (spawnGhost) {
            this.vfx.spawnAfterimage(this.player.joints, this.player.palette.outline, this.player.scale);
          }
          this.player.x = Math.max(this.arena.arenaLeft + 52, Math.min(this.arena.arenaRight - 52, x));
          this.player.y = y;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.facing = facing;
        },
        finishLeapLanding: () => {
          if (this.player.state === 'juraenLeapDive') {
            this.beginAttack(this.player, {
              ...PLAYER_ATTACKS.juraenLeapDive, state: 'juraenLeapLand', duration: 0.24, recoveryCooldown: 0,
            });
          }
        },
        leapSurfaceY: (x, y) => this.aodawaLandingY(x, y),
        limitLeapX: (fromX, toX, y) => this.limitAodawaMovement(fromX, toX, y),
        spawnLeapImpact: (x, y, facing) => {
          this.vfx.spawnGroundExplosion(x, y, facing, this.player.palette, true, this.stats.vfxScale);
          this.vfx.spawnImpactFlareAsset(x, y - 8, this.player.palette.slashCore, 0.48 * this.stats.vfxScale);
          this.vfx.spawnDust(x, y, facing, 14);
        },
        finishAimQFire: (facing) => this.finishJuraenSpearThrow(facing),
        setSkillECooldown: (cd) => {
          this.skillECooldown = cd;
        },
        addEnergy: (amt) => {
          this.energy = Math.min(
            this.maxEnergy,
            this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult
          );
        },
        addShake: (a) => {
          this.shakeIntensity = Math.max(this.shakeIntensity, a);
        },
        spawnAuraRing: (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
        spawnFloatingText: (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        pushEvent: (label) => this.pushEvent('juraen', label),
        playShoot: (heavy) => sound.playJuraenPressureShot(heavy),
        playSlash: (step) =>
          this.juraen.hasLance ? sound.playJuraenLance(step >= 3) : sound.playJuraenDagger(),
        playDash: () => sound.playJuraenHookBlast(),
        playBurst: () => sound.playJuraenSpearQ(),
      });
    }

    if (this.characterId === 'gnyx' && this.player) {
      const gnyxMaxE = 6.0 * this.getEffectiveCooldownMult();
      this.gnyx.update(dt, {
        playerX: this.player.x,
        playerY: this.player.y,
        playerFacing: this.player.facing,
        handL: this.player.joints.handL,
        handR: this.player.joints.handR,
        mouseWorld: this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: this.player.x + this.player.facing * 320, y: this.arena.groundY - 10 },
        enemies: this.targetableEnemies().map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          isBoss: e.isBoss,
          isElite: !e.isBoss && e.maxHp >= 150 && !e.isDummy,
          isDummy: e.isDummy,
          state: e.state,
          isAttackingActive: Boolean(
            e.currentAttack &&
              e.stateTime >= e.currentAttack.activeStart &&
              e.stateTime <= e.currentAttack.activeEnd
          ),
          attackDamage: e.currentAttack?.damage ?? 12,
        })),
        groundY: this.arena.groundY,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        damageMult: this.getEffectiveDamageMult(),
        vfxScale: this.stats.vfxScale,
        vitalityLevel: Math.max(0, Math.round((this.stats.maxHp - CHARACTER_DEFINITIONS.gnyx.stats.maxHp) / 35)),
        skillEMaxCd: gnyxMaxE,
        clock: this.clock,
        dealDirectDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, isStageSpread) => {
          this.applyGNyxDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, Boolean(isStageSpread));
        },
        bindEnemyForStage: (enemyId, delta, isBoss, isElite) => {
          const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
          if (!target || target.hp <= 0 || this.isTakayoRobot(target)) return;
          if (isBoss) {
            target.slowTimer = Math.max(target.slowTimer, 0.35);
          } else if (isElite) {
            target.slowTimer = Math.max(target.slowTimer, 0.45);
            target.vx *= Math.pow(0.5, delta * 10);
          } else if (!target.isDummy) {
            target.vx = 0;
            target.slowTimer = Math.max(target.slowTimer, 0.45);
            if (target.state !== 'stunned') {
              target.state = 'stunned';
              target.currentAttack = null;
            }
            target.stunTimer = Math.max(target.stunTimer, 0.25);
          }
        },
        addSkillECooldown: (extraSec) => {
          this.skillECooldown = Math.max(0, this.skillECooldown) + extraSec;
        },
        setSkillECooldown: (cdSec) => {
          this.skillECooldown = cdSec;
        },
        addShake: (amount) => {
          this.shakeIntensity = Math.max(this.shakeIntensity, amount);
        },
        spawnAuraRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
        spawnFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
        pushEvent: (label) => this.pushEvent('gnyx', label),
        playSlash: (comboStep) => sound.playGNyxThreadWhip(comboStep >= 3),
        playDash: () => sound.playGNyxPuppetYank(),
        playBurst: () => sound.playGNyxStageQ(),
      });
    }

    if (this.characterId === 'kazetsu' && this.player) {
      const kazetsuSkillEMax = 5.0 * this.getEffectiveCooldownMult();
      this.kazetsu.update(dt, {
        pvp: this.mode === 'pvp_local',
        player: {
          x: this.player.x,
          y: this.player.y,
          vx: this.player.vx,
          vy: this.player.vy,
          facing: this.player.facing,
          state: this.player.state,
          isAirborne: this.isAirborne(this.player),
          isMovingHorizontally: Math.abs(this.player.vx) > 45,
        },
        enemies: this.targetableEnemies().map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          vx: e.vx,
          vy: e.vy,
          hp: e.hp,
          maxHp: e.maxHp,
          isBoss: e.isBoss,
          isElite: !e.isBoss && e.maxHp >= 150 && !e.isDummy,
          isDummy: e.isDummy,
          state: e.state,
          isAttackingActive: Boolean(
            e.currentAttack &&
              e.stateTime >= e.currentAttack.activeStart &&
              e.stateTime <= e.currentAttack.activeEnd
          ),
          slowTimer: e.slowTimer,
          stunTimer: e.stunTimer,
          flashTimer: e.flashTimer,
        })),
        groundY: this.arena.groundY,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        damageMult: this.getEffectiveDamageMult(),
        vfxScale: this.stats.vfxScale,
        skillEMaxCd: kazetsuSkillEMax,
        clock: this.clock,
        dealDirectDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, source) => {
          const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
          if (!target) return;
          const dmg = Math.max(1, rawDmg);
          this.combo++;
          this.comboTimer = 2.6;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          if (source === 'storm' && this.mode === 'pvp_local') {
            // Send the timed hit directly so continuous vortex control cannot enter the HP-delta path.
            this.pvpSync.sendHit({
              dmg, heavy, isCrit: false, isPhysical: true,
              dir: target.x >= this.player.x ? 1 : -1,
              kbX, kbY, stunSec, slowSec: 0, burnDps: 0, burnSec: 0, poisonSec: 0,
              atkDebuffSec: 0, physVulnSec: 0, combatWeakenSec: 0,
            });
            return;
          }
          target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
          target.flashTimer = 0.1;
          const hardControlImmune = this.isEnemyHardControlImmune(target);
          if (!target.isDummy && !hardControlImmune) {
            if (kbX !== 0) target.vx = kbX;
            if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
          }
          if (stunSec > 0 && target.isBoss) {
            target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, stunSec);
          } else if (stunSec > 0 && !target.isDummy && !hardControlImmune) {
            target.stunTimer = Math.max(target.stunTimer, stunSec);
            target.state = 'stunned';
            target.currentAttack = null;
          }
          this.vfx.spawnImpact(target.x, target.y - 48, this.player.facing, this.player.palette, heavy, this.stats.vfxScale);
          this.vfx.spawnFloatingText(target.x, target.y - 84, `${dmg}`, heavy ? 0xfef08a : 0xd9f99d, heavy ? 22 : 16);
          if (target.hp <= 0 && !target.isDummy) {
            this.handleEnemyKilled(this.player, target, (Math.sign(kbX) || this.player.facing) as 1 | -1);
          }
        },
        trapEnemyInVortex: (enemyId, x, y, facing, stunSec) => {
          const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
          if (!target || this.isFighterControlImmune(target) || this.isEnemyHardControlImmune(target)) return;
          if (target.isBoss) {
            target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, stunSec);
            return;
          }
          target.x = x;
          target.y = y;
          target.vx = 0;
          target.vy = 0;
          target.facing = facing;
          target.currentAttack = null;
          target.pendingEnemyAttack = null;
          target.telegraphTimer = 0;
          target.state = 'stunned';
          target.stunTimer = Math.max(target.stunTimer, stunSec);
        },
        moveStormSpinner: (x, y, spinTime) => {
          if (this.player.hp <= 0) return;
          this.player.x = x;
          this.player.y = y;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.currentAttack = null;
          this.player.state = 'kazetsuStormSlash';
          this.player.stateTime = spinTime;
          this.player.stateDuration = KAZETSU_Q_HIT_COOLDOWN * 2;
        },
        spawnStormSlash: (x, y, isFinal) => {
          this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 0.22);
          this.vfx.spawnAfterimage(this.player.joints, this.player.palette.outline, this.player.scale);
          const facing = this.player.facing;
          this.vfx.spawnSlash(
            x + facing * 34,
            y - 48,
            facing,
            122 * this.stats.vfxScale,
            -1.6,
            1.2,
            this.player.palette,
            isFinal ? 'ultimate' : 'arc',
            this.stats.vfxScale
          );
        },
        endStormSlashPose: (x, groundY) => {
          if (this.player.state !== 'kazetsuStormSlash') return;
          this.player.x = Math.max(this.arena.arenaLeft + 60, Math.min(this.arena.arenaRight - 60, x));
          this.player.y = groundY;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.state = 'idle';
          this.player.stateTime = 0;
        },
        reduceSkillECooldown: (amountSec) => {
          this.skillECooldown = Math.max(0, this.skillECooldown - amountSec);
        },
        addShake: (amount) => {
          this.shakeIntensity = Math.max(this.shakeIntensity, amount);
        },
        spawnAuraRing: (x, y, color, radius) => {
          this.vfx.spawnAuraRing(x, y, color, radius);
        },
        spawnFloatingText: (x, y, text, color, size) => {
          this.vfx.spawnFloatingText(x, y, text, color, size);
        },
        pushEvent: (label) => {
          this.pushEvent('kazetsu', label);
        },
        playSlash: (heavy) => {
          sound.playKazetsuWindSlash(heavy);
        },
        playDash: () => {
          sound.playKazetsuWindDash();
        },
        playBurst: () => {
          sound.playKazetsuTyphoon();
        },
      });
    }

    if (this.characterId === 'takayo' && this.player) {
      this.takayo.update(dt, this.buildTakayoCtx());
    }
    if (this.characterId === 'oceanor' && this.player) {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 420, y: this.player.y - 48 };
      this.oceanor.update(dt, this.buildOceanorCtx(mw));
    }
    if (this.denraiAimHoldTimer > 0) {
      this.denraiAimHoldTimer = Math.max(0, this.denraiAimHoldTimer - dt);
    }
    if (this.characterId === 'huyiyang' && this.player) {
      const p = this.player;
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 48 };
      if (this.huyiyang.chargeStanceActive) {
        if (
          this.phase !== 'playing' ||
          p.state === 'hit' ||
          p.state === 'knockback' ||
          p.state === 'stunned' ||
          p.state === 'impaled' ||
          p.state === 'death'
        ) {
          this.cancelHuyiyangChargeQ(false);
        } else {
          if (Math.abs(mw.x - p.x) > 8) p.facing = mw.x >= p.x ? 1 : -1;
          this.cinematicMotion.setChargeFocus(this.huyiyang.chargePower);
        }
      }
      this.huyiyang.update(dt, this.buildHuyiyangCtx(mw));
    }
    if (this.characterId === 'kensei' && this.player) {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 320, y: this.player.y - 48 };
      this.kensei.update(dt, this.buildKenseiCtx(mw));
    }
    if (this.characterId === 'chronos' && this.player) {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 360, y: this.player.y - 48 };
      this.chronos.update(dt, this.buildChronosCtx(mw));
    }
    if (this.characterId === 'nagozae' && this.player) {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 320, y: this.player.y - 48 };
      this.nagozae.update(dt, this.buildNagozaeCtx(mw));
    }
    if (this.characterId === 'zhiming' && this.player) {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 340, y: this.player.y - 52 };
      this.zhiming.update(dt, rawDt, this.buildZhiMingCtx(mw));
    }
    if (this.characterId === 'tfuneon' && this.player) {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: this.player.x + this.player.facing * 360, y: this.player.y - 48 };
      if (this.tfuneon.holdingE) {
        this.tfuneon.holdETimer += dt;
        if (this.tfuneon.holdETimer >= 0.25 && !this.tfuneon.isFortifying()) {
          this.tfuneon.startFortify(this.buildTFuneonCtx(mw));
          this.beginAttack(this.player, PLAYER_ATTACKS.tfuneonFortifyE);
        }
      }
      this.tfuneon.update(dt, this.buildTFuneonCtx(mw));
    }
    if (this.veldrisAimHoldTimer > 0) {
      this.veldrisAimHoldTimer = Math.max(0, this.veldrisAimHoldTimer - dt);
    }
    if (this.characterId === 'veldris' && this.player) {
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: this.player.x + this.player.facing * 420, y: this.player.y - 54 };
      const aimA =
        this.veldrisAimHoldTimer > 0
          ? this.veldrisAimAngle
          : Math.atan2(mw.y - (this.player.y - 54), mw.x - (this.player.x + this.player.facing * 26));
      this.veldris.update(dt, this.buildVeldrisCtx(mw, aimA), draw);
    }
    if (this.characterId === 'kohano' && this.player) {
      const kohanoLv = this.stats.heroLevel;
      // Phase 1->2 of E: backflip -> lunge toward cursor -> silence Q (2.8s) + multi-slash bleed + [R] escape window
      if (this.kohano.eActiveTimer > 0 && this.kohano.eLungeTarget) {
        const elapsed = 0.78 - this.kohano.eActiveTimer;
        if (elapsed >= KOHANO_CONFIG.eBackflipDuration && !this.kohano.eHitApplied) {
          if (!this.kohano.eBackflipDone) {
            this.kohano.eBackflipDone = true;
            this.kohano.addAfterimage(this.player.x, this.player.y, this.player.facing, 0x38bdf8, true);
          }
          const dx = this.kohano.eLungeTarget.x - this.player.x;
          const dist = Math.abs(dx);
          if (dist > 28) {
            const step = Math.min(dist, KOHANO_CONFIG.eLungeSpeed * dt);
            this.player.x += Math.sign(dx) * step;
            this.player.facing = dx >= 0 ? 1 : -1;
            this.player.vx = 0;
            if (battleRandom() < dt * 24) {
              this.kohano.addAfterimage(this.player.x, this.player.y, this.player.facing, 0xa855f7, true);
            }
          }
          // Check lunge hit against enemies
          for (const en of this.targetableEnemies()) {
            if (en.state === 'death') continue;
            if (Math.abs(en.x - this.player.x) <= 95 && Math.abs(en.y - this.player.y) <= 92) {
              this.kohano.markEHit(KOHANO_CONFIG.eSilenceDuration, en.id, { x: en.x, y: en.y });
              const eMult = this.kohano.getHit5OrEDamageMult(kohanoLv) * this.kohano.getSkillEQDamageMult(kohanoLv);
              const slashDmg = Math.max(4, Math.round(this.stats.baseAtk * 0.65 * this.getEffectiveDamageMult() * eMult));
              this.applyDirectDamage(this.player, en, slashDmg, true, false);
              if (en.hp > 0) {
                const dir: 1 | -1 = en.x >= this.player.x ? 1 : -1;
                this.applyEnemyPostureDamage(
                  en,
                  Math.round(
                    computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                      this.stats.guardBreakMult *
                      this.kohano.getHit5OrEPostureMult(kohanoLv)
                  ),
                  dir
                );
              }
              const isIso = !this.enemies.some(
                (other) => other.id !== en.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - en.x) <= 240
              );
              const isoLs = this.kohano.getIsolatedLifesteal(kohanoLv, isIso);
              if (isoLs > 0) healLivingFighter(this.player, Math.max(1, Math.round(slashDmg * isoLs)));
              if (!en.isDummy) {
                this.kohanoBleedTargets.set(en.id, {
                  timer: KOHANO_CONFIG.eBleedDuration,
                  tickAcc: 0,
                  dps: Math.max(
                    4,
                    Math.round(
                      this.stats.baseAtk *
                        KOHANO_CONFIG.eBleedDpsFactor *
                        this.getEffectiveDamageMult() *
                        this.kohano.getSkillEQDamageMult(kohanoLv)
                    )
                  ),
                });
              }
              this.vfx.spawnFloatingText(en.x, en.y - 114, 'KHÓA Q (2.8s) · XUẤT HUYẾT!', 0x38bdf8, 16);
              this.pushEvent('kohano', 'TRÚNG E — KHÓA Q 2.8s · BẤM [R] ĐỂ BẬT NGƯỢC THOÁT THÂN!');
              break;
            }
          }
        }
      }
      // Bleed ticks from Kohano E
      for (const [eid, bleed] of this.kohanoBleedTargets) {
        bleed.timer -= dt;
        bleed.tickAcc += dt;
        if (bleed.tickAcc >= 0.5) {
          bleed.tickAcc -= 0.5;
          const en = this.enemies.find((e) => e.id === eid && e.state !== 'death' && e.hp > 0);
          if (en) {
            this.applyDirectDamage(this.player, en, Math.max(2, Math.round(bleed.dps * 0.5)), false, true);
          }
        }
        if (bleed.timer <= 0) this.kohanoBleedTargets.delete(eid);
      }
      const kohanoTargets: KohanoTargetView[] = this.targetableEnemies().map((e) => ({
        id: e.id,
        name: e.archetype ?? 'Enemy',
        x: e.x,
        y: e.y,
        hp: e.hp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        isRemoteHuman: this.mode === 'pvp_local',
      }));
      this.kohano.update(
        dt,
        this.player.x,
        this.player.y,
        this.arena.groundY,
        this.stats.baseAtk * this.getEffectiveDamageMult(),
        this.leftMouseDown,
        kohanoTargets,
        {
          onDashMove: (vx, facing) => {
            if (!this.player) return;
            this.player.vx = vx;
            this.player.facing = facing;
          },
          onBossBlitz: (targetId, dmg, slowSeconds) => {
            const en = this.enemies.find((e) => e.id === targetId && e.state !== 'death');
            if (!en || !this.player) return;
            this.applyDirectDamage(this.player, en, dmg, true, false);
            en.bossControlSlowTimer = Math.max(en.bossControlSlowTimer ?? 0, slowSeconds);
            const isIso = !this.enemies.some(
              (other) => other.id !== en.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - en.x) <= 240
            );
            const isoLs = this.kohano.getIsolatedLifesteal(kohanoLv, isIso);
            if (isoLs > 0) healLivingFighter(this.player, Math.max(1, Math.round(dmg * isoLs)));
          },
          onChokeResolve: (targetId, dmg, stunSeconds, brokeResist, isBoss) => {
            const en = this.enemies.find((e) => e.id === targetId && e.state !== 'death');
            if (!en || !this.player) return;
            this.applyDirectDamage(this.player, en, dmg, true, false);
            const isIso = !this.enemies.some(
              (other) => other.id !== en.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - en.x) <= 240
            );
            const isoLs = this.kohano.getIsolatedLifesteal(kohanoLv, isIso);
            if (isoLs > 0) healLivingFighter(this.player, Math.max(1, Math.round(dmg * isoLs)));
            if (stunSeconds > 0 && !isBoss && !this.isFighterControlImmune(en) && !this.isEnemyHardControlImmune(en)) {
              en.currentAttack = null;
              en.pendingEnemyAttack = null;
              en.telegraphTimer = 0;
              en.state = 'stunned';
              en.stateTime = 0;
              en.stunTimer = Math.max(en.stunTimer, stunSeconds);
            } else if (isBoss) {
              en.bossControlSlowTimer = Math.max(en.bossControlSlowTimer ?? 0, KOHANO_CONFIG.bossSlowSeconds);
            }
            // Lv.5 refund on breaking Q resist bar (if target survived; kills refund in handleEnemyKilled)
            if (kohanoLv >= 5 && brokeResist && en.hp > 0) {
              const refund = Math.round(this.maxEnergy * KOHANO_CONFIG.lv5EnergyRefundPct);
              this.energy = Math.min(this.maxEnergy, this.energy + refund);
              this.vfx.spawnFloatingText(this.player.x, this.player.y - 124, `+${refund} NL`, 0x38bdf8, 17);
            }
          },
          onSpawnText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
          onSpawnRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
          onShake: (amt) => {
            this.shakeIntensity = Math.max(this.shakeIntensity, amt);
          },
        },
        draw,
        kohanoLv
      );
    }
    if (this.characterId === 'enader' && this.player) {
      const enaderLv = this.stats.heroLevel;
      const mw =
        this.phase === 'playing' && this.hasMousePos
          ? this.getMouseWorldPos()
          : { x: this.player.x + this.player.facing * 520, y: this.player.y - 52 };
      const nearest = this.findNearestEnemy(this.player.x);
      // Step pistol bullets (25m range = 1250px)
      for (let i = this.enader.bullets.length - 1; i >= 0; i--) {
        const b = this.enader.bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 7) b.trail.shift();
        const traveled = Math.hypot(b.x - b.originX, b.y - b.originY);
        let hitEnemy = false;
        if (this.duelPartner) {
          const npcHit = this.duelPartner.enader.damageNpcsInBox(b.x, b.y, 32, 58, b.damage);
          if (npcHit.hit > 0) {
            this.vfx.spawnAuraRing(b.x, b.y, 0x22d3ee, 24);
            hitEnemy = true;
            if (npcHit.cityEnded) {
              this.duelPartner.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * this.duelPartner.getEffectiveCooldownMult();
              this.pushEvent('enader', 'ẢO ẢNH THÀNH PHỐ TAN VỠ — E HỒI 10s');
            }
          }
        }
        if (!hitEnemy) {
          for (const en of this.targetableEnemies()) {
            if (en.state === 'death') continue;
            if (Math.abs(en.x - b.x) <= 32 && Math.abs(en.y - 46 - b.y) <= 58) {
              this.applyDirectDamage(this.player, en, b.damage, b.isCrit, false);
              if (en.hp > 0) {
                const dir: 1 | -1 = en.x >= this.player.x ? 1 : -1;
                this.applyEnemyPostureDamage(
                  en,
                  Math.round(
                    computePostureCrackDamage('light', en.maxGuardHp, en.isBoss) *
                      this.stats.guardBreakMult *
                      this.enader.getCityPostureBreakMult(enaderLv)
                  ),
                  dir
                );
              }
              this.vfx.spawnAuraRing(b.x, b.y, b.isFinalRound ? 0xf59e0b : 0x22d3ee, b.isFinalRound ? 30 : 24);
              hitEnemy = true;
              break;
            }
          }
        }
        if (hitEnemy || b.life <= 0 || traveled >= ENADER_CONFIG.pistolRangePx) {
          this.enader.bullets.splice(i, 1);
        }
      }
      // Allow active enemy and rival attacks to damage nearby 70 HP civilian NPCs
      if (this.enader.cityActive) {
        const attackers: Fighter[] = [...this.enemies];
        if (this.duelPartner?.player) attackers.push(this.duelPartner.player);
        for (const en of attackers) {
          if (
            en.state === 'death' ||
            !en.currentAttack ||
            en.stateTime < en.currentAttack.activeStart ||
            en.stateTime > en.currentAttack.activeEnd
          ) continue;
          const npcRes = this.enader.damageNpcsInBox(
            en.x + en.facing * 52,
            en.y - 44,
            74,
            68,
            Math.max(12, Math.round(en.currentAttack.damage * dt * 2.6))
          );
          if (npcRes.cityEnded) {
            if (!this.hasAnyEnaderCityActive()) this.arena.setOverrideScene(null);
            this.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * this.getEffectiveCooldownMult();
            this.pushEvent('enader', 'ẢO ẢNH THÀNH PHỐ TAN VỠ — E HỒI 10s');
          }
        }
      }
      this.enader.update(
        dt,
        this.player.x,
        this.player.y,
        this.arena.groundY,
        this.arena.arenaRight - this.arena.arenaLeft,
        mw,
        nearest ? nearest.x : null,
        (line) => {
          if (!this.player) return;
          // Instant un-dodgeable global rail sniper ray (-10%/shot decay + Lv.4 1st shot Crit DMG + Lv.5 +20% Q DMG)
          const sniperScale = this.enader.getSniperDamageScale(enaderLv);
          const firstCritBonus = this.enader.getFirstSniperCritDmgBonus(enaderLv);
          const isSniperCrit = firstCritBonus > 0 || battleRandom() < this.stats.critRate;
          const critMult = isSniperCrit ? this.stats.critDamage + firstCritBonus : 1;
          const sniperDmg = Math.max(
            1,
            Math.round(
              this.stats.baseAtk *
                ENADER_CONFIG.sniperDamageMult *
                sniperScale *
                this.getEffectiveDamageMult() *
                (isSniperCrit ? Math.min(2.25, critMult * 0.72) : 1)
            )
          );
          let hitCount = 0;
          if (this.duelPartner) {
            for (let i = this.duelPartner.enader.npcs.length - 1; i >= 0; i--) {
              const npc = this.duelPartner.enader.npcs[i];
              const d = segmentDistance(
                { x: npc.x, y: npc.y - 44 },
                { x: line.x1, y: line.y1 },
                { x: line.x2, y: line.y2 }
              );
              if (d <= 54) {
                const res = this.duelPartner.enader.damageNpcById(npc.id, sniperDmg);
                this.vfx.spawnAuraRing(npc.x, npc.y - 44, 0x22d3ee, 64);
                hitCount++;
                if (res.cityEnded) {
                  this.duelPartner.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * this.duelPartner.getEffectiveCooldownMult();
                  this.pushEvent('enader', 'ẢO ẢNH THÀNH PHỐ TAN VỠ — E HỒI 10s');
                }
              }
            }
          }
          for (const en of this.targetableEnemies()) {
            if (en.state === 'death') continue;
            const d = segmentDistance(
              { x: en.x, y: en.y - 46 },
              { x: line.x1, y: line.y1 },
              { x: line.x2, y: line.y2 }
            );
            if (d <= 54) {
              this.applyDirectDamage(this.player, en, sniperDmg, true, false);
              if (en.hp > 0) {
                const dir: 1 | -1 = en.x >= this.player.x ? 1 : -1;
                this.applyEnemyPostureDamage(
                  en,
                  Math.round(
                    computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                      this.stats.guardBreakMult *
                      this.enader.getCityPostureBreakMult(enaderLv)
                  ),
                  dir
                );
              }
              this.vfx.spawnAuraRing(en.x, en.y - 46, 0xe0f2fe, 96);
              hitCount++;
            }
          }
          this.shakeIntensity = Math.max(this.shakeIntensity, hitCount > 0 ? 16 : 9);
          sound.playGunshot(true);
          if (hitCount > 0) {
            this.vfx.spawnFloatingText(this.player.x, this.player.y - 118, `SNIPER ×${hitCount}!`, 0xecfeff, 18);
          }
        },
        draw
      );
      // Lv.5: Each destroyed City NPC grants +3 Energy & +12% Move Speed (1.5s)
      const npcRewards = this.enader.consumeNpcDeathRewards(enaderLv);
      if (npcRewards.energyGain > 0) {
        this.energy = Math.min(this.maxEnergy, this.energy + npcRewards.energyGain);
        this.vfx.spawnFloatingText(
          this.player.x,
          this.player.y - 116,
          `+${npcRewards.energyGain} NL · +12% TỐC`,
          0x22d3ee,
          15
        );
      }
      if (this.enader.cityCooldownPending) {
        this.enader.cityCooldownPending = false;
        if (!this.hasAnyEnaderCityActive()) this.arena.setOverrideScene(null);
        this.skillECooldown = ENADER_CONFIG.cityCooldownAfterEnd * this.getEffectiveCooldownMult();
      }
    }
    const enaderVisionOn =
      this.phase === 'playing' &&
      this.characterId === 'enader' &&
      Boolean(this.player && this.player.hp > 0) &&
      this.enader.isCityVisionActive();
    this.cinematicMotion.setEnaderCityVision(enaderVisionOn, ENADER_CONFIG.cityVisionZoomDivisor);

    // --- TAKII-RO (SS GRAVITY LORD HYBRID) UPDATE LOOP ---
    if (this.characterId === 'takiiro' && this.player) {
      const p = this.player;
      if (p.hp <= 0 || p.state === 'death') {
        const strip = this.takiiro.cancelMeteorQOnInterrupt();
        if (strip > 0) this.playerShield = Math.max(0, this.playerShield - strip);
      } else {
        const takiiroTargets: TakiiroTargetView[] = this.targetableEnemies().map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          isBoss: e.isBoss,
          isDummy: e.isDummy,
          isDeflecting: e.state === 'block' || e.state === 'kenseiParryE',
          isDashingOrBlinking:
            e.state === 'dodge' ||
            e.state === 'dash' ||
            e.state === 'kohanoBlinkF' ||
            e.state === 'kohanoEscapeR' ||
            e.state === 'nagozaeSkillE',
          state: e.state,
        }));
        const takiiroLv = this.stats.heroLevel;
        this.takiiro.update(
          dt,
          p.x,
          p.y,
          takiiroTargets,
          this.getEffectiveCooldownMult(),
          {
            onBeamHit: (
              targetId,
              dmg,
              isCrit,
              passiveTriggered,
              rootSec,
              bossSlowSec,
              shredPct,
              _shredDuration,
              bonusEnergy,
              hitX,
              hitY
            ) => {
              const en = this.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
              if (!en) return;
              const shred = this.takiiro.getTargetArmorShredPct(en.id);
              this.applyMagicDamage(p, en, dmg, passiveTriggered, false, shred);
              if (bonusEnergy > 0) {
                this.energy = Math.min(this.maxEnergy, this.energy + bonusEnergy);
              }
              if (isCrit) {
                this.vfx.spawnImpactFlareAsset(hitX, hitY, 0x4ade80, 0.32 * this.stats.vfxScale);
              }
              if (passiveTriggered) {
                if (en.isBoss) {
                  en.slowTimer = Math.max(en.slowTimer, bossSlowSec);
                  this.vfx.spawnFloatingText(
                    en.x,
                    en.y - 118,
                    `XIỀNG TRỌNG LỰC · CHẬM 25% · -${Math.round(shredPct * 100)}% GIÁP!`,
                    0x4ade80,
                    16
                  );
                } else {
                  en.stunTimer = Math.max(en.stunTimer, rootSec);
                  en.state = 'stunned';
                  en.stateTime = 0;
                  en.vx = 0;
                  this.vfx.spawnFloatingText(
                    en.x,
                    en.y - 118,
                    `TRÓI ${rootSec.toFixed(1)}s · -${Math.round(shredPct * 100)}% GIÁP!`,
                    0x4ade80,
                    17
                  );
                }
                sound.playGuardBreak();
                this.vfx.spawnAuraRing(en.x, en.y - 44, 0x22c55e, 112);
              }
            },
            onPullMoveTarget: (targetId, nx, ny) => {
              const en =
                this.targetableEnemies().find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death') ??
                this.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
              if (!en || en.isBoss || this.isFighterControlImmune(en) || this.isEnemyHardControlImmune(en)) return;
              const clampedX = Math.max(this.arena.arenaLeft + 52, Math.min(this.arena.arenaRight - 52, nx));
              const clampedY = Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 25, ny));
              if (this.mode === 'pvp_local') {
                if (en.invincibleTimer > 0) return;
                this.oceanorCarry = { x: clampedX, y: clampedY };
                en.x = clampedX;
                en.y = clampedY;
                en.vx = 0;
                en.vy = 0;
                return;
              }
              en.x = clampedX;
              en.y = clampedY;
              en.vx = 0;
              en.vy = 0;
              en.currentAttack = null;
              en.pendingEnemyAttack = null;
              en.telegraphTimer = 0;
              en.state = 'impaled';
              en.stateTime = 0;
              en.impaleTimer = 0.28;
              this.terrain.clearFighterStanding(String(en.id));
            },
            onPullSlam: (
              targetId,
              isBoss,
              slamX,
              slamY,
              _guaranteedCrit,
              critDmgBonus,
              postureMult,
              bossSlowSec,
              cdRefundSec
            ) => {
              this.oceanorCarry = undefined;
              const en = this.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
              if (!en) return;
              const critMult = this.stats.critDamage + critDmgBonus;
              const raw = Math.round(
                this.stats.baseAtk * TAKIIRO_CONFIG.eSlamDamageScale * this.getEffectiveDamageMult() * critMult
              );
              const shred = this.takiiro.getTargetArmorShredPct(en.id);
              this.applyMagicDamage(p, en, raw, true, false, shred);
              const dir: 1 | -1 = en.x >= p.x ? 1 : -1;
              this.applyEnemyPostureDamage(
                en,
                Math.round(
                  computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                    this.stats.guardBreakMult *
                    postureMult
                ),
                dir
              );
              if (isBoss && bossSlowSec > 0) {
                en.slowTimer = Math.max(en.slowTimer, bossSlowSec);
              } else {
                en.vy = -125;
              }
              if (cdRefundSec > 0) {
                this.skillECooldown = Math.max(0, this.skillECooldown - cdRefundSec);
                this.vfx.spawnFloatingText(p.x, p.y - 120, `-${cdRefundSec.toFixed(1)}s CD [E]!`, 0x4ade80, 15);
              }
              this.shakeIntensity = Math.max(this.shakeIntensity, 13);
              sound.playHit(true);
              this.vfx.spawnImpactFlareAsset(slamX, slamY - 46, 0x4ade80, 0.45 * this.stats.vfxScale);
              this.vfx.spawnFloatingText(
                en.x,
                en.y - 116,
                isBoss ? 'NÉN TRỌNG LỰC CRIT 100%!' : 'ĐẬP TRỌNG LỰC CRIT 100%!',
                0xfef08a,
                19
              );
            },
            onSphereParried: (_targetId, x, y) => {
              this.vfx.spawnFloatingText(x, y - 40, 'ĐÃ PARRY QUẢ CẦU ĐÁ!', 0xfacc15, 17);
              sound.playPerfectDeflect(1);
            },
            onSphereMoveTarget: (targetId, nx, ny, floatActive) => {
              const en =
                this.targetableEnemies().find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death') ??
                this.enemies.find((e) => e.id === targetId && e.hp > 0 && e.state !== 'death');
              if (!en || en.isBoss || this.isFighterControlImmune(en) || this.isEnemyHardControlImmune(en)) return;
              const clampedX = Math.max(this.arena.arenaLeft + 52, Math.min(this.arena.arenaRight - 52, nx));
              const clampedY = Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 25, ny));
              if (this.mode === 'pvp_local') {
                if (en.invincibleTimer > 0) return;
                if (floatActive) this.oceanorCarry = { x: clampedX, y: clampedY };
              }
              en.x = clampedX;
              en.y = clampedY;
              if (floatActive) {
                en.vx = 0;
                en.vy = 0;
                if (this.mode !== 'pvp_local') {
                  en.state = 'impaled';
                  en.impaleTimer = Math.max(en.impaleTimer, 0.25);
                  this.terrain.clearFighterStanding(String(en.id));
                }
              }
            },
            onSphereDetonate: (centerX, centerY, radius, primaryId, _isBossPrimary, dmgMult, stunSec, bossSlowSec) => {
              this.oceanorCarry = undefined;
              const baseRaw = Math.round(
                this.stats.baseAtk *
                  TAKIIRO_CONFIG.rSphereDamageScale *
                  this.getEffectiveDamageMult() *
                  dmgMult
              );
              for (const en of this.targetableEnemies()) {
                if (en.id !== primaryId && Math.hypot(en.x - centerX, en.y - centerY) > radius) continue;
                const shred = this.takiiro.getTargetArmorShredPct(en.id);
                const isCrit = battleRandom() < this.stats.critRate;
                const raw = isCrit ? Math.round(baseRaw * this.stats.critDamage) : baseRaw;
                this.applyMagicDamage(p, en, raw, true, false, shred);
                const dir: 1 | -1 = en.x >= centerX ? 1 : -1;
                this.applyEnemyPostureDamage(
                  en,
                  Math.round(
                    computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                      this.stats.guardBreakMult *
                      1.35
                  ),
                  dir
                );
                if (en.isBoss) {
                  en.slowTimer = Math.max(en.slowTimer, bossSlowSec > 0 ? bossSlowSec : TAKIIRO_CONFIG.rSphereBossSlowDuration);
                } else if (stunSec > 0) {
                  en.stunTimer = Math.max(en.stunTimer, stunSec);
                  en.state = 'stunned';
                  en.stateTime = 0;
                }
              }
              this.shakeIntensity = Math.max(this.shakeIntensity, 16);
              sound.playGuardBreak();
              this.vfx.spawnAuraRing(centerX, centerY - 22, 0x22c55e, radius);
              this.vfx.spawnFloatingText(centerX, centerY - 114, 'QUẢ CẦU ĐÁ HẮC DIỆN THẠCH!', 0x4ade80, 19);
            },
            onZeroGZoneTick: (zoneX, zoneY, radius, tickDt) => {
              for (const en of this.targetableEnemies()) {
                if (en.isBoss) continue;
                // PvP counterplay: dashes/blinks escape the Zero-G Zone cleanly!
                if (
                  en.state === 'dodge' ||
                  en.state === 'kohanoBlinkF' ||
                  en.state === 'kohanoEscapeR' ||
                  en.state === 'nagozaeSkillE'
                ) {
                  continue;
                }
                const dist = Math.abs(en.x - zoneX);
                if (dist <= radius) {
                  const targetLiftY = zoneY - 82;
                  if (en.y > targetLiftY) {
                    en.y = Math.max(targetLiftY, en.y - 165 * tickDt);
                  }
                  en.vy = Math.min(en.vy, 0);
                  en.vx *= Math.pow(0.84, tickDt * 60);
                  en.slowTimer = Math.max(en.slowTimer, 0.35);
                }
              }
            },
            onMeteorImpact: (zoneX, zoneY, radius, dmgMult, applyFullShred, shredPct, shredDuration) => {
              const baseRaw = Math.round(
                this.stats.baseAtk *
                  TAKIIRO_CONFIG.qMeteorDamageScale *
                  this.getEffectiveDamageMult() *
                  dmgMult
              );
              for (const en of this.targetableEnemies()) {
                if (Math.abs(en.x - zoneX) > radius + 34) continue;
                if (applyFullShred) {
                  this.takiiro.applyPassiveShredDirect(en.id, en.x, en.y, shredPct, shredDuration);
                }
                const shred = this.takiiro.getTargetArmorShredPct(en.id);
                const isCrit = battleRandom() < this.stats.critRate;
                const raw = isCrit ? Math.round(baseRaw * this.stats.critDamage) : baseRaw;
                // Red Unblockable Meteor crashes right through guard!
                en.guardHp = Math.max(0, en.guardHp - Math.round(en.maxGuardHp * 0.48));
                this.applyMagicDamage(p, en, raw, true, false, shred);
                const dir: 1 | -1 = en.x >= zoneX ? 1 : -1;
                this.applyEnemyPostureDamage(
                  en,
                  Math.round(
                    computePostureCrackDamage('heavy', en.maxGuardHp, en.isBoss) *
                      this.stats.guardBreakMult *
                      1.65
                  ),
                  dir
                );
                if (en.isBoss) {
                  en.slowTimer = Math.max(en.slowTimer, 2.0);
                } else {
                  en.vy = -210;
                }
              }
              this.shakeIntensity = Math.max(this.shakeIntensity, 22);
              sound.playGuardBreak();
              this.vfx.spawnAuraRing(zoneX, zoneY - 22, 0x22c55e, radius * 1.25);
              this.vfx.spawnAuraRing(zoneX, zoneY - 22, 0xa855f7, radius * 0.9);
              this.vfx.spawnFloatingText(zoneX, zoneY - 128, 'THIÊN THẠCH VÔ TRỌNG!!', 0x4ade80, 22);
            },
            onQEnded: (stripShieldAmount) => {
              if (stripShieldAmount > 0) {
                this.playerShield = Math.max(0, this.playerShield - stripShieldAmount);
              }
              this.cinematicMotion.setTakiiroUltVision(false, TAKIIRO_CONFIG.qVisionZoomDivisor);
            },
            onRBuffExpired: (cooldownSec) => {
              this.pushEvent('takiiro', `HẾT LỰC TRƯỜNG [R] — HỒI ${cooldownSec.toFixed(0)}s!`);
            },
          },
          true,
          this.clock
        );

        // Keep Takii-ro smoothly levitating during [Q] Weightless Meteor (vulnerable; NOT invincible!)
        if (this.takiiro.meteorQ) {
          p.y = this.takiiro.meteorQ.levitateY;
          p.vy = 0;
          p.vx *= Math.pow(0.86, dt * 60);
        }
        // Lv.4 passive: +5% Lifesteal while [R] is active applies automatically in applyMagicDamage / applyMeleeHit!
        void takiiroLv;
      }
    }
    const takiiroVisionOn =
      this.phase === 'playing' &&
      this.characterId === 'takiiro' &&
      Boolean(this.player && this.player.hp > 0) &&
      this.takiiro.isUltVisionActive();
    this.cinematicMotion.setTakiiroUltVision(takiiroVisionOn, TAKIIRO_CONFIG.qVisionZoomDivisor);
    if (this.characterId === 'centone' && this.player) {
      if (this.pendingCentoneDetonate) {
        const det = this.pendingCentoneDetonate;
        this.pendingCentoneDetonate = null;
        this.triggerCentonePylonBlast(det.x, det.y, CENTONE_CONFIG.pylonDetonateRadius, 1.0, true);
      }
      this.centone.update(dt, this.getEffectiveCooldownMult(), this.player.x, this.player.y, draw, this.clock);
    }
    if (this.roninSpeedBoostTimer > 0) this.roninSpeedBoostTimer = Math.max(0, this.roninSpeedBoostTimer - dt);
    if (this.alkoneBloodEdgeTimer > 0) this.alkoneBloodEdgeTimer = Math.max(0, this.alkoneBloodEdgeTimer - dt);
    if (this.denraiFocusTimer > 0) this.denraiFocusTimer = Math.max(0, this.denraiFocusTimer - dt);
    if (this.characterId === 'chind' && this.player) {
      // Update ChinD 7★ Blossom Dash-Through travel (gives tactile LMB touch-cut window while zipping past enemies!)
      if (this.chindBlossomDash) {
        const dash = this.chindBlossomDash;
        dash.timer += dt;
        const frac = Math.min(1, dash.timer / dash.duration);
        const x = dash.startX + (dash.destX - dash.startX) * frac;
        const y = dash.startY + (dash.destY - dash.startY) * frac;
        if (this.stoneStopsBlink(this.player, x, y, true)) this.chindBlossomDash = null;
        else {
          this.player.x = x;
          this.player.y = y;
        }
        this.player.vx = 0;
        this.player.vy = 0;
        if (battleRandom() < dt * 28) {
          this.vfx.spawnAfterimage(this.player.joints, 0xf472b6, this.player.scale);
        }
        if (frac >= 1 && this.chindBlossomDash) {
          this.chindBlossomDash = null;
          this.chindPetalSlashPendingRetreat = true;
          this.chindPetalSlashHitAny = false;
          this.vfx.spawnAuraRing(this.player.x, this.player.y - 48, 0xf472b6, 66);
          this.beginAttack(this.player, PLAYER_ATTACKS.chindPetalSlash);
        }
      }
      this.chindMarks.update(
        dt,
        this.enemies.map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp: e.maxHp,
          isBoss: e.isBoss,
          isDummy: e.isDummy,
          state: e.state,
          combatWeakenTimer: e.combatWeakenTimer,
        })),
        this.clock
      );
    }

    // Local Realtime PvP: Delta-Hit Extraction + 30Hz State Stream + Round Authority!
    if (this.mode === 'pvp_local' && this.phase === 'playing' && this.player) {
      if (this.player.hp <= 0) this.startLocalPvpKnockout(this.player);
      if (pvpRemote && pvpRemoteBefore) {
        const dealtDmg = Math.max(0, Math.round(pvpRemoteBefore.hp - pvpRemote.hp));
        const newStun = pvpRemote.stunTimer > pvpRemoteBefore.stunTimer + 0.05 ? pvpRemote.stunTimer : 0;
        const newSlow = pvpRemote.slowTimer > pvpRemoteBefore.slowTimer + 0.05 ? pvpRemote.slowTimer : 0;
        const newBurn = pvpRemote.burnTimer > pvpRemoteBefore.burnTimer + 0.05 ? pvpRemote.burnTimer : 0;
        const newShock =
          (pvpRemote.shockTimer ?? 0) > pvpRemoteBefore.shockTimer + 0.05 ||
          ((pvpRemote.shockTimer ?? 0) > 0 && (pvpRemote.shockDps ?? 0) > pvpRemoteBefore.shockDps)
            ? (pvpRemote.shockTimer ?? 0)
            : 0;
        const newPoison = pvpRemote.poisonTimer > pvpRemoteBefore.poisonTimer + 0.05 ? pvpRemote.poisonTimer : 0;
        const newAtkDebuff = pvpRemote.atkDebuffTimer > pvpRemoteBefore.atkDebuffTimer + 0.05 ? pvpRemote.atkDebuffTimer : 0;
        const newPhysVuln = pvpRemote.physVulnTimer > pvpRemoteBefore.physVulnTimer + 0.05 ? pvpRemote.physVulnTimer : 0;
        const newWeaken = pvpRemote.combatWeakenTimer > pvpRemoteBefore.combatWeakenTimer + 0.05 ? pvpRemote.combatWeakenTimer : 0;

        if (dealtDmg > 0 || newStun > 0) {
          const hitDir: 1 | -1 = pvpRemote.x >= this.player.x ? 1 : -1;
          const kbX =
            Math.abs(pvpRemote.vx - pvpRemoteBefore.vx) > 25
              ? pvpRemote.vx
              : hitDir * (dealtDmg >= 35 ? 240 : 120);
          const kbY = pvpRemote.vy < pvpRemoteBefore.vy - 30 ? pvpRemote.vy : dealtDmg >= 42 ? -180 : 0;
          const dmgType = CHARACTER_DEFINITIONS[this.characterId].stats.damageType;
          this.pvpSync.sendHit({
            dmg: dealtDmg,
            heavy: dealtDmg >= 34 || newStun > 0,
            isCrit: dealtDmg >= Math.round(this.stats.baseAtk * 1.45),
            isPhysical: dmgType !== 'magic',
            dir: hitDir,
            kbX,
            kbY,
            stunSec: newStun,
            slowSec: newSlow,
            burnDps: newBurn > 0 ? pvpRemote.burnDps : 0,
            burnSec: newBurn,
            shockSec: newShock,
            shockDps: newShock > 0 ? (pvpRemote.shockDps ?? BOESHOKO_SHOCK_BASIC_DPS) : 0,
            poisonSec: newPoison,
            atkDebuffSec: newAtkDebuff,
            physVulnSec: newPhysVuln,
            combatWeakenSec: newWeaken,
            shots: this.pvpShots.length ? this.pvpShots : undefined,
            achikoBleed: this.pvpAchikoBleed,
            moutteLockedHit: this.pvpMoutteLockedHit || undefined,
            aodawaTrueDamage: this.pvpAodawaTrueDamage || undefined,
            aodawaImpact: this.pvpAodawaImpact,
            denraiHighNoonPoint: this.player.state === 'denraiHighNoon' ? this.player.denraiHighNoonPoint : undefined,
          });
          // Keep remote HP >= 1 locally until defender confirms authoritative K.O.
          pvpRemote.hp = Math.max(1, pvpRemote.hp);
        }
      }

      if (this.pvpSync.shouldSendLocalState(rawDt, this.player.state, true)) {
        const liveFx = this.collectLocalPvpLiveFx();
        this.pvpSync.sendLocalState(
          this.player,
          this.playerShield + this.moutte.shield,
          this.energy,
          this.buildLocalPvpVisualMeta(),
          this.pvpBridge.isModularHero(this.characterId)
            ? liveFx.fx.filter((it) => it.k === 'drawPath')
            : liveFx.fx,
          liveFx.domainSlow,
          liveFx.domainColor
        );
      }
    }

    this.vfx.update(dt, draw || this.hitstopTimer > 0);
    if (draw && this.pvpPlayerMarker) {
      const head = this.player.joints.head;
      this.pvpPlayerMarker.visible = !this.hasActivePvpDecoys() && !this.isDenraiHiddenFromViewer(this.player);
      this.pvpPlayerMarker.position.set(head.x + (this.pvpMatchPayload?.mySlot === 'p1' ? -25 : 25), head.y - 28 * this.player.scale);
    }
    if (this.secondary) {
      this.renderScreenFlash(rawDt);
      return;
    }
    if (this.mode === 'pvp_local') {
      const targetScene = this.hasAnyEnaderCityActive() ? 'enader_city' : null;
      if (this.arena.getOverrideScene() !== targetScene) {
        this.arena.setOverrideScene(targetScene);
      }
    }
    this.updateCamera(rawDt);
    // Allow for tilt and shake. The off-centre lobby preview uses the full backdrop.
    const screen = this.app?.screen;
    const halfWidth = screen && this.phase === 'playing'
      ? (screen.width / 2 + screen.height * Math.abs(Math.sin(this.world.rotation)) + 80) / this.world.scale.x
      : Infinity;
    this.arena.update(dt, this.camX, this.clock, draw, halfWidth);
    this.renderScreenFlash(rawDt);

    this.hudThrottle += rawDt;
    const hudInterval = this.mode === 'pvp_local' ? 0.08 : 0.05;
    if (draw && this.hudThrottle >= hudInterval) {
      this.hudThrottle = 0;
      this.emitHud(false);
    }
  }

  // --- Ronin 10-Sword Blade Storm & Alkone Dagger Systems ---

  private fireRoninAimedSwords(targetPt: Vec2): void {
    const p = this.player;
    this.roninQSwordsFired = true;
    this.roninAimingQTimer = 0;
    this.roninQAimTarget = { x: targetPt.x, y: targetPt.y };
    this.roninQPostFireTimer = 0.56;
    if (Math.abs(targetPt.x - p.x) > 10) p.facing = targetPt.x >= p.x ? 1 : -1;
    // Schedule all 15 hovering swords to shoot straight toward the player's pointed cursor!
    for (let i = 0; i < this.flyingSwords.length; i++) {
      const sw = this.flyingSwords[i];
      if (sw.phase === 'summon') {
        sw.timer = 0;
        sw.launchDelay = 0.04 + i * 0.026;
      }
    }
    sound.playSlash(5);
    this.vfx.spawnAuraRing(targetPt.x, targetPt.y, 0xfef08a, 95);
    this.pushEvent('ultimate', 'HẤT TAY PHÓNG 15 KIẾM THEO HƯỚNG CHỈ!');
  }

  private summonRoninTenSwords(f: Fighter): void {
    const count = 15; // 15 Blazing Swords arranged in a FULL 360° Circular Ring!
    const radius = 136;
    for (let i = 0; i < count; i++) {
      const orbitAngle = (i / count) * Math.PI * 2 - Math.PI * 0.5;
      const sx = f.x + Math.cos(orbitAngle) * radius;
      const sy = f.y - 62 + Math.sin(orbitAngle) * radius;
      this.flyingSwords.push({
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        angle: orbitAngle + Math.PI * 0.5,
        phase: 'summon',
        launchDelay: 99, // Waits for player's manual pointer click/Q (NO auto-target!)
        timer: 0,
        orbitAngle,
        orbitRadius: radius,
        hitIds: new Set(),
        trail: [],
        life: 9.5,
      });
      this.vfx.spawnAuraRing(sx, sy, f.palette.slashCore, 34);
    }
    this.vfx.spawnAuraRing(f.x, f.y - 62, 0xf97316, radius + 24);
  }

  private updateFlyingSwords(dt: number): void {
    const p = this.player;
    const manualCursor =
      this.roninQAimTarget ??
      (this.phase === 'playing' && this.hasMousePos
        ? this.getMouseWorldPos()
        : { x: p.x + p.facing * 420, y: this.arena.groundY - 40 });

    for (let i = this.flyingSwords.length - 1; i >= 0; i--) {
      const sw = this.flyingSwords[i];
      sw.timer += dt;
      sw.life -= dt;
      if (sw.life <= 0) {
        this.flyingSwords.splice(i, 1);
        continue;
      }

      if (sw.phase === 'summon') {
        // Rotate smoothly in a full 360° circle behind Ronin, pointing STRICTLY at player's cursor (NO auto-aim!)
        sw.orbitAngle += dt * 1.45;
        sw.x = p.x + Math.cos(sw.orbitAngle) * sw.orbitRadius;
        sw.y = p.y - 62 + Math.sin(sw.orbitAngle) * sw.orbitRadius;

        const spreadOffset = (i - 7) * 4;
        const aimAngle = Math.atan2(manualCursor.y + spreadOffset - sw.y, manualCursor.x - sw.x);
        let diff = aimAngle - sw.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sw.angle += diff * Math.min(1, dt * 18);

        if (this.roninQSwordsFired && sw.timer >= sw.launchDelay) {
          sw.phase = 'launch';
          sw.angle = aimAngle;
          const speed = 1780;
          sw.vx = Math.cos(aimAngle) * speed;
          sw.vy = Math.sin(aimAngle) * speed;
          sound.playSlash(4);
        }
      } else {
        const previous = { x: sw.x, y: sw.y };
        sw.x += sw.vx * dt;
        sw.y += sw.vy * dt;
        sw.trail.push({ x: sw.x, y: sw.y });
        if (sw.trail.length > 8) sw.trail.shift();

        // Hit enemies -> deal damage + MINI-STUN (0.45s) so swords pin enemies in place!
        for (const e of this.targetableEnemies()) {
          if (e.state === 'death' || e.invincibleTimer > 0 || sw.hitIds.has(e.id)) continue;
          if ((Math.abs(e.x - sw.x) < 46 && Math.abs(e.y - 48 * e.scale - sw.y) < 58) ||
              segmentHitsHead(this.fighterHead(e), previous, sw, 7)) {
            sw.hitIds.add(e.id);
            if (e.isBoss) {
              e.bossControlSlowTimer = Math.max(e.bossControlSlowTimer ?? 0, 0.48);
            } else if (e.state !== 'knockback' && !this.isFighterControlImmune(e) && !this.isEnemyHardControlImmune(e)) {
              e.currentAttack = null;
              e.pendingEnemyAttack = null;
              e.telegraphTimer = 0;
              e.state = 'stunned';
              e.stateTime = 0;
              e.stunTimer = Math.max(e.stunTimer, 0.48);
            }
            this.applyDirectDamage(p, e, Math.round(18 * this.stats.damageMult), false, true);
          }
        }

        if (sw.y >= this.arena.groundY) {
          this.vfx.spawnImpact(sw.x, this.arena.groundY - 4, p.facing, p.palette, false, 0.75);
          this.flyingSwords.splice(i, 1);
        }
      }
    }
  }

  private spawnAlkoneThrownDagger(f: Fighter): void {
    this.thrownDaggers.push({
      x: f.x + f.facing * 26,
      y: f.y - 50,
      vx: f.facing * 1260,
      vy: 0,
      facing: f.facing,
      traveled: 0,
      maxDist: 560,
      trail: [],
    });
  }

  private updateThrownDaggers(dt: number): void {
    const p = this.player;
    for (let i = this.thrownDaggers.length - 1; i >= 0; i--) {
      const td = this.thrownDaggers[i];
      const previous = { x: td.x, y: td.y };
      const stepX = td.vx * dt;
      td.x += stepX;
      td.traveled += Math.abs(stepX);
      td.trail.push({ x: td.x, y: td.y });
      if (td.trail.length > 8) td.trail.shift();

      let hitEnemy: Fighter | null = null;
      for (const e of this.targetableEnemies()) {
        if (e.state === 'death' || e.invincibleTimer > 0) continue;
        if ((Math.abs(e.x - td.x) < 42 && Math.abs(e.y - 48 * e.scale - td.y) < 62) ||
            segmentHitsHead(this.fighterHead(e), previous, td, 6)) {
          hitEnemy = e;
          break;
        }
      }

      if (hitEnemy) {
        this.thrownDaggers.splice(i, 1);
        this.onAlkoneEDaggerHit(hitEnemy);
        continue;
      }

      if (td.traveled >= td.maxDist || td.x < this.arena.arenaLeft || td.x > this.arena.arenaRight) {
        // Missed! Cooldown runs normally.
        this.vfx.spawnDust(td.x, td.y, td.facing, 4);
        this.thrownDaggers.splice(i, 1);
      }
    }
  }

  /** Alkone E Hit -> 1.0s STUN + Blink stab + Burst 3 floating daggers in a HIGH INVERTED SYMMETRICAL TRIANGLE (▽, 5s)! */
  private onAlkoneEDaggerHit(enemy: Fighter): void {
    const p = this.player;
    const oldX = p.x;
    const oldY = p.y - 48;
    const facing = enemy.x >= p.x ? 1 : -1;
    const destX = Math.max(this.arena.arenaLeft + 60, Math.min(this.arena.arenaRight - 60, enemy.x - facing * 44));
    if (this.stoneStopsBlink(p, destX, enemy.y, true)) return;

    // Stun normal target 0.65s; Boss / hard-CC-immune enemies receive 25% slow (1.5s)!
    if (enemy.state !== 'death') {
      if (enemy.isBoss || this.isEnemyHardControlImmune(enemy)) {
        enemy.slowTimer = Math.max(enemy.slowTimer, 1.5);
        this.vfx.spawnFloatingText(enemy.x, enemy.y - 122 * enemy.scale, 'CHẬM 1.5s!', 0xfda4af, 18);
      } else {
        enemy.currentAttack = null;
        enemy.pendingEnemyAttack = null;
        enemy.telegraphTimer = 0;
        enemy.state = 'stunned';
        enemy.stateTime = 0;
        enemy.stunTimer = Math.max(enemy.stunTimer, 0.65);
        this.vfx.spawnFloatingText(enemy.x, enemy.y - 122 * enemy.scale, 'STUN 0.65s!', 0xfef08a, 19);
      }
    }

    p.facing = facing;
    p.x = destX;
    p.y = enemy.y;
    p.vx = 0;
    p.vy = 0;

    this.vfx.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf43f5e, 0xfff1f2);
    sound.playBlink();
    this.beginAttack(p, PLAYER_ATTACKS.alkoneBlinkStrike);

    // Spawn 3 floating daggers in an INVERTED SYMMETRICAL TRIANGLE (▽) higher in the air (5.0s)!
    this.triangleDaggers = [];
    this.alkoneDaggersCollected = 0;
    const cx = Math.max(this.arena.arenaLeft + 290, Math.min(this.arena.arenaRight - 290, enemy.x));
    const gy = this.arena.groundY;
    const positions: Vec2[] = [
      { x: cx - 225, y: gy - 305 }, // High Top-Left
      { x: cx + 225, y: gy - 305 }, // High Top-Right
      { x: cx, y: gy - 175 }, // Higher Centered Bottom Apex (▽)
    ];

    positions.forEach((pos, idx) => {
      this.triangleDaggers.push({
        id: this.nextId++,
        x: pos.x,
        y: pos.y,
        life: 5.0,
        maxLife: 5.0,
        index: idx,
      });
      this.vfx.spawnBlinkBeam(enemy.x, enemy.y - 48, pos.x, pos.y, 0xf43f5e, 0xfef08a);
      this.vfx.spawnAuraRing(pos.x, pos.y, 0xf43f5e, 54);
    });

    this.pushEvent('air', '3 DAGGERS (▽) — JUMP TO PICK UP!');
  }

  private updateTriangleDaggers(dt: number): void {
    const p = this.player;
    for (let i = this.triangleDaggers.length - 1; i >= 0; i--) {
      const d = this.triangleDaggers[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.vfx.spawnDust(d.x, d.y, 0, 5);
        this.triangleDaggers.splice(i, 1);
        continue;
      }

      // Check if Alkone's body touches this floating dagger!
      const px = p.x;
      const py = p.y - 48;
      const dist = Math.hypot(px - d.x, py - d.y);
      if (dist <= 52 && this.characterId === 'alkone' && p.state !== 'death') {
        this.triangleDaggers.splice(i, 1);
        this.onAlkonePickUpDagger(d);
        break; // Handle one pickup per frame cleanly
      }
    }
  }

  /** Touching a triangle dagger -> Auto-blink to nearest enemy, prime Empowered J Stab! 3/3 = Burst + -15% E CD! */
  private onAlkonePickUpDagger(d: TriangleDagger): void {
    const p = this.player;
    this.alkoneDaggersCollected++;
    sound.playBlink();
    this.vfx.spawnAuraRing(d.x, d.y, 0xfef08a, 70);

    const nearest = this.findNearestEnemy(p.x);
    if (nearest) {
      const destSide: 1 | -1 = p.x <= nearest.x ? -1 : 1;
      const destX = Math.max(
        this.arena.arenaLeft + 60,
        Math.min(this.arena.arenaRight - 60, nearest.x + destSide * 46)
      );
      this.vfx.spawnBlinkBeam(d.x, d.y, destX, nearest.y - 48, 0xf43f5e, 0xfef08a);
      p.x = destX;
      p.y = nearest.y;
      p.vx = 0;
      p.vy = 0;
      p.facing = nearest.x >= p.x ? 1 : -1;
      p.airComboUsed = false;
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.24);
      this.vfx.spawnAfterimage(p.joints, 0xf43f5e, p.scale);
    }

    // Prime Empowered Stab (press J for heavy hurt stab!) & reset 5-hit basic counter!
    this.alkonePrimedStabTimer = 1.65;
    this.alkoneBasicStrikes = 0;
    this.alkoneOverheatPending = false;
    this.attackCooldown = 0;

    if (this.alkoneDaggersCollected >= 3) {
      // ALL 3 PICKED UP -> Horizontal Crimson X-Slash Burst (NO sky beam!) + Reduce E Cooldown by 15%!
      const maxE = 6.0 * this.stats.cooldownMult;
      this.skillECooldown = Math.max(0, this.skillECooldown - maxE * 0.15);
      sound.playUltimateBlast();
      this.vfx.spawnXSlash(p.x, p.y - 52, p.facing, 172, p.palette, this.stats.vfxScale, false);
      this.vfx.spawnAuraRing(p.x, p.y - 46, 0xf43f5e, 185 * this.stats.vfxScale);
      this.vfx.spawnAuraRing(p.x, p.y - 46, 0xfef08a, 130 * this.stats.vfxScale);
      this.shakeIntensity = Math.max(this.shakeIntensity, 18);

      if (nearest && Math.abs(nearest.x - p.x) < 220) {
        this.applyDirectDamage(p, nearest, Math.round(62 * this.getEffectiveDamageMult()), true, false);
        // 3-Dagger Burst inflicts Blood Mark Burn (12/s for 3s) + grants +12% Phys DMG (4s)!
        nearest.burnTimer = Math.max(nearest.burnTimer, 3.0);
        nearest.burnDps = Math.max(nearest.burnDps, Math.round(12 * this.getEffectiveDamageMult()));
      }
      this.alkoneBloodEdgeTimer = 4.0;
      this.vfx.spawnFloatingText(p.x, p.y - 128, 'TRIPLE BURST! +12% ST (4s) & -15% E', 0xfef08a, 22);
      this.pushEvent('alkoneBurst', 'TRIPLE DAGGER BURST — HUYẾT NHÃN +12% ST (4s) & HUYẾT ẤN!');
    } else {
      this.vfx.spawnFloatingText(
        p.x,
        p.y - 112,
        `DAO ${this.alkoneDaggersCollected}/3 — BẤM J!`,
        0xfda4af,
        19
      );
    }
  }

  /** Alkone [R]: Instantly BLINK directly onto the nearest active floating Dagger (picking it up & blinking to enemy)! */
  private tryAlkoneBlinkToDagger(): void {
    if (this.characterId !== 'alkone') return;
    const p = this.player;
    if (this.isPlayerActionLocked(p) || this.alkoneBlinkCooldown > 0) return;

    if (this.triangleDaggers.length === 0) {
      this.vfx.spawnFloatingText(p.x, p.y - 104, 'CHƯA CÓ PHI ĐAO [E]!', 0x94a3b8, 17);
      return;
    }

    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < this.triangleDaggers.length; i++) {
      const d = Math.hypot(this.triangleDaggers[i].x - p.x, this.triangleDaggers[i].y - (p.y - 48));
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }

    const chosen = this.triangleDaggers[bestIdx];
    const destY = Math.min(this.arena.groundY, chosen.y + 40);
    if (this.stoneStopsBlink(p, chosen.x, destY, true)) return;
    this.triangleDaggers.splice(bestIdx, 1);

    const oldX = p.x;
    const oldY = p.y - 48;
    this.alkoneBlinkCooldown = 1.2 * this.getEffectiveCooldownMult();
    this.alkoneBasicStrikes = 0;
    this.alkoneOverheatPending = false;
    this.vfx.spawnBlinkBeam(oldX, oldY, chosen.x, chosen.y, 0xf43f5e, 0xfef08a);
    p.x = chosen.x;
    p.y = destY;
    this.onAlkonePickUpDagger(chosen);
    this.pushEvent('alkoneBurst', 'R — TỐC BIẾN NHẶT PHI ĐAO!');
  }

  // --- DENRAI COWBOY REVOLVER, SPINNING COIN & VENOM SYSTEMS ---

  private startDenraiReload(): void {
    if (this.denraiReloadTimer > 0) return;
    this.denraiReloadTimer = 0.78 * this.stats.cooldownMult;
    this.player.state = 'denraiReload';
    this.player.stateTime = 0;
    this.player.stateDuration = this.denraiReloadTimer;
    this.vfx.spawnFloatingText(this.player.x, this.player.y - 102, 'RELOADING...', 0xfde68a, 17);
  }

  /** Evaluates Denrai's spinning coin angle (0..180 deg) -> zone + real reflection vector */
  private getCoinAngleInfo(c: TossedCoin): {
    deg: number;
    zone: CoinZone;
    reflectDirX: number;
    reflectDirY: number;
  } {
    const deg = (((c.spinAngle * 180) / Math.PI) % 180 + 180) % 180;
    const p = this.player;

    // 72°..108° = GREEN PERFECT ZONE (aims cleanly at enemy!)
    if (deg >= 72 && deg <= 108) {
      const target = this.findNearestEnemy(c.x);
      if (target) {
        const dx = target.x - c.x;
        const dy = target.y - 48 - c.y;
        const len = Math.hypot(dx, dy) || 1;
        return { deg, zone: 'perfect', reflectDirX: dx / len, reflectDirY: dy / len };
      }
      return { deg, zone: 'perfect', reflectDirX: p.facing, reflectDirY: 0.15 };
    }

    // 0°..28° or 152°..180° = RED SELF-RICOCHET DANGER ZONE (reflects straight back at Denrai!)
    if (deg < 28 || deg > 152) {
      const dx = p.x - c.x;
      const dy = p.y - 50 - c.y;
      const len = Math.hypot(dx, dy) || 1;
      return { deg, zone: 'danger', reflectDirX: dx / len, reflectDirY: dy / len };
    }

    // 28°..72° or 108°..152° = AMBER DEFLECT ZONE (real angled bounce — may hit another enemy or miss!)
    const offset = deg < 72 ? (deg - 72) / 44 : (deg - 108) / 44; // -1..+1
    const baseAngle = p.facing === 1 ? 0 : Math.PI;
    const bounceAngle = baseAngle + offset * 1.15 * p.facing;
    return {
      deg,
      zone: 'deflect',
      reflectDirX: Math.cos(bounceAngle),
      reflectDirY: Math.sin(bounceAngle),
    };
  }

  private fireDenraiShot(f: Fighter, isAerial: boolean): void {
    if (this.denraiAmmo <= 0) {
      this.startDenraiReload();
      return;
    }

    const isLastBulletCrit = this.denraiAmmo === 1;
    const showMuzzle = this.mode !== 'pvp_local' || !this.isDenraiStealthed(f);
    this.denraiAmmo--;
    const muzzleX = f.joints.handR.x + f.facing * 24 * f.scale;
    const muzzleY = f.joints.handR.y;

    // Auto-aim at active Spinning Coin if one is airborne! Outcome depends strictly on the Coin Angle Gauge!
    if (this.tossedCoins.length > 0) {
      const coin = this.tossedCoins[0];
      const info = this.getCoinAngleInfo(coin);
      this.tossedCoins.splice(0, 1);

      const beamColor =
        info.zone === 'perfect' ? 0x22c55e : info.zone === 'danger' ? 0xf43f5e : 0xf59e0b;
      if (showMuzzle) this.vfx.spawnBlinkBeam(muzzleX, muzzleY, coin.x, coin.y, beamColor, 0xfef08a);
      sound.playGunshot(true);

      if (info.zone === 'perfect') {
        // GREEN SWEET SPOT -> HOMING VENOM RICOCHET (+25% ATK + 5s Escalating Poison 5->10%/s & Heal Reduction!)
        sound.playCoinRicochet();
        this.vfx.spawnAuraRing(coin.x, coin.y, 0x4ade80, 96);
        this.vfx.spawnImpact(coin.x, coin.y, f.facing, f.palette, true, 0.9);

        const target = this.findNearestEnemy(coin.x);
        if (target) {
          this.vfx.spawnBlinkBeam(coin.x, coin.y, target.x, target.y - 48, 0x22c55e, 0xfef08a);
          const baseAtk = 22 * this.stats.damageMult;
          const venomDmg = Math.round(baseAtk * 1.25 * (isLastBulletCrit ? 1.35 : 1));
          target.poisonTimer = 5.0;
          target.poisonTickAcc = 0;
          target.poisonTickCount = 0;
          // Denrai Bounty Buff: Green Sweet Spot restores +2 ammo & reduces Q High Noon cooldown by 20%!
          this.denraiAmmo = Math.min(this.denraiMaxAmmo, this.denraiAmmo + 2);
          const maxQ = this.baseSkillQCooldown * this.getEffectiveCooldownMult();
          this.skillQCooldown = Math.max(0, this.skillQCooldown - maxQ * 0.2);

          this.applyDirectDamage(f, target, venomDmg, true, false);
          this.vfx.spawnFloatingText(
            target.x,
            target.y - 126 * target.scale,
            'VENOM +25%! (+2 ĐẠN)',
            0x4ade80,
            22
          );
          this.pushEvent('venom', 'PERFECT ANGLE — VENOM +25% & +2 ĐẠN!');
        }
      } else if (info.zone === 'danger' && !this.isDenraiStealthed(f)) {
        // RED DANGER ZONE -> SELF RICOCHET RIGHT BACK INTO DENRAI!!
        sound.playBlock();
        sound.playHit(true);
        this.vfx.spawnBlinkBeam(coin.x, coin.y, f.x, f.y - 50, 0xf43f5e, 0xfef08a);
        this.vfx.spawnImpact(f.x, f.y - 52, (f.facing * -1) as 1 | -1, f.palette, true, 0.85);

        const selfDmg = 18;
        f.hp = Math.max(1, f.hp - selfDmg); // Hilarious painful punish without unfair instant 0-HP glitch
        f.flashTimer = 0.16;
        f.vx = -f.facing * 240;
        f.state = 'hit';
        f.stateTime = 0;
        f.stateDuration = 0.34;
        f.currentAttack = null;
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        this.vfx.spawnFloatingText(f.x, f.y - 114, `SELF RICOCHET! -${selfDmg}`, 0xf43f5e, 22);
        this.pushEvent('venom', 'SELF RICOCHET!!');
      } else if (info.zone !== 'danger') {
        // AMBER DEFLECT ZONE -> Fires a real physical bullet along the deflected angle (may hit another enemy or miss!)
        sound.playBlock();
        this.vfx.spawnBlockClash(coin.x, coin.y, f.facing);
        const speed = 1520;
        this.bullets.push({
          x: coin.x,
          y: coin.y,
          vx: info.reflectDirX * speed,
          vy: info.reflectDirY * speed,
          damage: Math.round(20 * this.stats.damageMult),
          isCrit: false,
          isVenom: true,
          life: 0.72,
          trail: [{ x: coin.x, y: coin.y }],
        });
        this.vfx.spawnFloatingText(coin.x, coin.y - 24, `DEFLECTED (${Math.round(info.deg)}°)`, 0xfbbf24, 18);
      }

      if (this.denraiAmmo <= 0) this.startDenraiReload();
      return;
    }

    // Standard / Aerial Revolver Shot — 360° Free-Aim toward clicked mouse position to max range!
    const aimAngle = f.isPlayer ? this.denraiAimAngle : isAerial ? (f.facing > 0 ? 0.58 : Math.PI - 0.58) : (f.facing > 0 ? 0 : Math.PI);
    const dirX = Math.cos(aimAngle);
    const dirY = Math.sin(aimAngle);
    const trueMuzzleX = f.joints.handR.x + dirX * 24 * f.scale;
    const trueMuzzleY = f.joints.handR.y + dirY * 24 * f.scale;

    sound.playGunshot(isLastBulletCrit);
    if (showMuzzle) this.vfx.spawnImpact(trueMuzzleX, trueMuzzleY, f.facing, f.palette, isLastBulletCrit, 0.55);
    this.shakeIntensity = Math.max(this.shakeIntensity, isLastBulletCrit ? 9 : 4.5);

    const speed = DENRAI_REVOLVER.speed;
    const vx = dirX * speed;
    const vy = dirY * speed;
    const dmg = Math.round(DENRAI_REVOLVER.shotDamage * this.stats.damageMult *
      (isLastBulletCrit ? DENRAI_REVOLVER.lastShotMultiplier : 1));

    this.bullets.push({
      x: trueMuzzleX,
      y: trueMuzzleY,
      vx,
      vy,
      damage: dmg,
      isCrit: isLastBulletCrit,
      isVenom: false,
      life: DENRAI_REVOLVER.lifetime,
      trail: [{ x: trueMuzzleX, y: trueMuzzleY }],
    });

    if (this.denraiAmmo <= 0) this.startDenraiReload();
  }

  private updateBullets(dt: number): void {
    const p = this.player;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const shotOrigin = b.origin ?? (b.origin = { x: b.x, y: b.y });
      const previous = { x: b.x, y: b.y };
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();

      let hit = false;
      for (const e of this.targetableEnemies()) {
        if (e.hp <= 0 || e.killed || e.state === 'death' || e.invincibleTimer > 0) continue;
        const headHit = segmentHitsHead(this.fighterHead(e), previous, b, 6);
        const bodyHit = Math.abs(e.x - b.x) < 38 && Math.abs(e.y - 48 - b.y) < 58;
        if (headHit || bodyHit) {
          hit = true;
          const bulletSpec: AttackSpec = {
            ...PLAYER_ATTACKS.denraiShoot,
            damage: Math.round(b.damage / Math.max(0.01, this.stats.damageMult)),
            heavy: b.isCrit,
            knockbackX: b.isCrit ? 360 : 120,
            knockbackY: b.isCrit ? -180 : -30,
          };
          if (b.isVenom && !this.isTakayoRobot(e)) {
            e.poisonTimer = Math.max(e.poisonTimer, 3.0);
            e.poisonTickAcc = 0;
            e.poisonTickCount = 0;
          }
          const hpBeforeShot = e.hp;
          // Denrai Retreat Focus (11s): Basic shots CANNOT be blocked by shields!
          if (this.characterId === 'denrai' && this.denraiFocusTimer > 0) {
            const wasBlocking = e.state === 'block';
            this.applyHit(p, e, bulletSpec, false);
            if (wasBlocking) {
              this.vfx.spawnFloatingText(e.x, e.y - 124, 'XUYÊN KHIÊN!', 0xfef08a, 19);
            }
          } else {
            this.resolveIncomingHit(p, e, bulletSpec);
          }
          this.trackPvpShot(e, hpBeforeShot, { from: shotOrigin, to: { x: b.x, y: b.y } });
          break;
        }
      }

      if (
        hit ||
        b.life <= 0 ||
        b.y >= this.arena.groundY ||
        b.y < MIN_AIR_Y - 120 ||
        b.x < this.arena.arenaLeft ||
        b.x > this.arena.arenaRight
      ) {
        if (!hit && b.y >= this.arena.groundY) {
          this.vfx.spawnDust(b.x, this.arena.groundY, 0, 4);
        }
        this.bullets.splice(i, 1);
      }
    }
  }

  private getDenraiHighNoonPath(f: Fighter, aim: Vec2, rightHand: boolean): SonLamShotPath {
    const hand = rightHand ? f.joints.handR : f.joints.handL;
    return denraiHighNoonPath({ x: hand.x + f.facing * 24, y: hand.y }, aim, f.facing);
  }

  private highNoonHits(target: Fighter, { from, to }: SonLamShotPath): boolean {
    const torso = { x: target.x, y: target.y - 48 * target.scale };
    return segmentDistance(torso, from, to) <= DENRAI_Q.bodyRadius * target.scale ||
      segmentHitsHead(this.fighterHead(target), from, to, DENRAI_Q.headRadius);
  }

  private startDenraiHighNoon(f: Fighter, point: Vec2): void {
    if (f.isPlayer) this.denraiStealthTimer = 0;
    else if (this.mode === 'duel') this.duelAi.denraiStealthTimer = 0;
    const facing = this.getPointFacing(f, point) ?? f.facing;
    this.beginAttack(f, PLAYER_ATTACKS.denraiHighNoon, facing);
    f.denraiHighNoonPoint = point;
    f.vx = -facing * 740;
    f.vy = -280;
    sound.playHighNoonBell();
    if (this.showFighterMovementVfx(f)) this.vfx.spawnDust(f.x, f.y, facing, 14);
    const { from, to } = this.getDenraiHighNoonPath(f, point, true);
    const marker = Math.hypot(point.x - from.x, point.y - from.y) <= DENRAI_Q.range ? point : to;
    this.vfx.spawnAuraRing(marker.x, marker.y, 0xfbbf24, DENRAI_Q.bodyRadius);
  }

  private spawnDenraiCoin(f: Fighter): void {
    this.tossedCoins = [
      {
        id: this.nextId++,
        x: f.x + f.facing * 64,
        y: f.y - 84,
        vx: f.facing * 125,
        vy: -DENRAI_E.coinLaunchSpeed,
        spinAngle: 0.3,
        spinSpeed: 5.2, // Smooth readable spin so player can time the glowing face angle!
        life: DENRAI_E.coinLifetime,
        maxLife: DENRAI_E.coinLifetime,
      },
    ];
  }

  private updateTossedCoins(dt: number): void {
    for (let i = this.tossedCoins.length - 1; i >= 0; i--) {
      const c = this.tossedCoins[i];
      c.life -= dt;
      c.vy += DENRAI_E.coinGravity * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.spinAngle += c.spinSpeed * dt;

      // In Lobby preview, auto-fire Denrai's shot right when coin enters the 72°..108° green sweet spot!
      const info = this.getCoinAngleInfo(c);
      if (
        c.lobbyAutoShoot &&
        this.phase === 'lobby' &&
        c.life < c.maxLife - 0.35 &&
        info.zone === 'perfect'
      ) {
        c.lobbyAutoShoot = false;
        this.beginAttack(this.player, PLAYER_ATTACKS.denraiShoot);
      }

      if (c.life <= 0 || c.y >= this.arena.groundY - 6) {
        this.vfx.spawnDust(c.x, Math.min(c.y, this.arena.groundY), 0, 4);
        this.tossedCoins.splice(i, 1);
      }
    }
  }

  // --- CHIND RADAR 20M SPEAR, SAKURA PETALS, GRAB-THROW & RONIN FIRE WAVE ---

  private getChindRadarAngle(): number {
    // Sweeps continuously between -0.82 rad (~-47 deg up) and +0.46 rad (~+26 deg down) with NO assist!
    const mid = -0.18;
    const amp = 0.64;
    return mid + Math.sin(this.chindRadarPhase) * amp;
  }

  private fireChindSpearE(): void {
    const p = this.player;
    this.chindAimTimer = 0;
    this.chindLockedAngle = this.getChindRadarAngle();
    this.beginAttack(p, PLAYER_ATTACKS.chindFireE, p.facing);
    sound.playFireSpear();

    const originX = p.x + p.facing * 18;
    const originY = p.y - 52;
    const worldAngle = p.facing === 1 ? this.chindLockedAngle : Math.PI - this.chindLockedAngle;
    const rangePx = CHIND_E_RANGE_PX; // 10 METERS (500px) piercing chain-spear!
    const dirX = Math.cos(worldAngle);
    const dirY = Math.sin(worldAngle);
    const endX = Math.max(this.arena.arenaLeft + 20, Math.min(this.arena.arenaRight - 20, originX + dirX * rangePx));
    const endY = Math.min(this.arena.groundY - 6, originY + dirY * rangePx);

    this.chindFireEndX = endX;
    this.chindFireEndY = endY;
    this.chindFireChainTimer = 0.42;

    this.vfx.spawnBlinkBeam(originX, originY, endX, endY, 0xf97316, 0xfef08a);
    this.shakeIntensity = Math.max(this.shakeIntensity, 20);
    this.screenFlashColor = 0xffedd5;
    this.screenFlashAlpha = 0.24;

    // Check EVERY living enemy along the 20m piercing ray (pierces through all enemies!)
    const baseBurst = Math.round(58 * 2.2 * this.getEffectiveDamageMult()); // +120% BURST!
    let hitCount = 0;
    for (const e of this.targetableEnemies()) {
      if (e.state === 'death' || e.invincibleTimer > 0) continue;
      const from = { x: originX, y: originY };
      const to = { x: endX, y: endY };
      if (segmentDistance({ x: e.x, y: e.y - 48 * e.scale }, from, to) <= 58 ||
          segmentHitsHead(this.fighterHead(e), from, to, 12)) {
        hitCount++;
        if (e.isBoss) {
          e.bossControlSlowTimer = Math.max(e.bossControlSlowTimer ?? 0, 0.85);
        } else if (!this.isFighterControlImmune(e)) {
          e.currentAttack = null;
          e.pendingEnemyAttack = null;
          e.telegraphTimer = 0;
          e.guardHp = 0;
          e.blockCooldown = 3.0;
          e.state = 'impaled';
          e.stateTime = 0;
          e.impaleTimer = 0.85 * this.getEffectiveDurationMult();
          e.vx = dirX * 360;
          e.vy = -170;
        }
        this.applyDirectDamage(p, e, baseBurst, true, true);
        this.vfx.spawnGroundExplosion(e.x, this.arena.groundY, p.facing, p.palette, false, this.stats.vfxScale);
        this.vfx.spawnFloatingText(e.x, e.y - 128 * e.scale, 'IMPALED! +120%', 0xfef08a, 24);
      }
    }

    if (hitCount >= 2) {
      this.pushEvent('chind', `MULTI-IMPALE x${hitCount} (+120% BURST)!`);
    } else if (hitCount === 0) {
      this.vfx.spawnFloatingText(p.x, p.y - 108, 'SPEAR MISSED!', 0x94a3b8, 19);
    }
  }

  private tryChindSubstitute(): boolean {
    if (this.characterId !== 'chind' || this.chindSubstituteTimer <= 0) return false;
    this.triggerChindSakuraShatter();
    return true;
  }

  private clearChindPetalsOnHit(): void {
    if (this.characterId !== 'chind' || this.sakuraPetals.length === 0) return;
    this.sakuraPetals = [];
    this.chindPetalSlashPendingRetreat = false;
    this.chindPetalSlashHitAny = false;
    this.chindPetalRecallActive = false;
    this.chindBlossomDash = null;
    const p = this.player;
    this.vfx.spawnAuraRing(p.x, p.y - 48, 0xf43f5e, 145);
    this.pushEvent('chind', 'TRÚNG ĐÒN — MẤT HOA ANH ĐÀO');
  }

  /** ChinD Q Trigger: Shatter into Cherry Blossom Petals across the map, blink to safest spot, draw straight sword! */
  private triggerChindSakuraShatter(): void {
    const p = this.player;
    this.chindSubstituteTimer = 0;
    sound.playSakuraBurst();
    sound.playBlink();

    const oldX = p.x;
    const oldY = p.y - 48;
    this.vfx.spawnAuraRing(oldX, oldY, 0xf472b6, 175);

    // Find safest spot away from nearest enemy!
    const nearest = this.findNearestEnemy(p.x);
    let safeX = p.x - p.facing * 240;
    if (nearest) {
      const awayDir: 1 | -1 = p.x >= nearest.x ? 1 : -1;
      safeX = nearest.x + awayDir * 280;
    }
    const destX = Math.max(this.arena.arenaLeft + 90, Math.min(this.arena.arenaRight - 90, safeX));
    if (!this.stoneStopsBlink(p, destX, this.arena.groundY, true)) {
      p.x = destX;
      p.y = this.arena.groundY;
    }
    p.vx = 0;
    p.vy = 0;
    if (nearest) p.facing = nearest.x >= p.x ? 1 : -1;
    p.invincibleTimer = 0.65;
    p.currentAttack = null;
    p.state = 'idle';

    this.vfx.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
    this.screenFlashColor = 0xfce7f3;
    this.screenFlashAlpha = 0.28;

    this.sakuraPetals = [];
    const fallRateMult = 1 / this.getEffectiveDurationMult(); // +5% longer in Aberration!
    const totalPetals = 34;
    const mapSpan = this.arena.arenaRight - this.arena.arenaLeft - 140;
    const spacing = mapSpan / totalPetals;
    for (let i = 0; i < totalPetals; i++) {
      const baseX = this.arena.arenaLeft + 70 + i * spacing;
      const px = Math.max(
        this.arena.arenaLeft + 60,
        Math.min(this.arena.arenaRight - 60, baseX + (battleRandom() - 0.5) * spacing * 0.85)
      );
      const py = this.arena.groundY - 120 - battleRandom() * 340;
      this.sakuraPetals.push({
        id: this.nextId++,
        x: px,
        y: py,
        vx: (battleRandom() - 0.5) * 20,
        vy: (15 + battleRandom() * 17) * fallRateMult,
        rot: battleRandom() * Math.PI * 2,
        vRot: (battleRandom() - 0.5) * 3.8,
        size: 5 + battleRandom() * 3.2,
        swayPhase: battleRandom() * Math.PI * 2,
      });
    }

    this.pushEvent('chind', 'HOA ANH ĐÀO 100M — CLICK BIẾN CHÉM!');
  }

  /** Finds a SAFE airborne/distant petal strictly inside the ACTIVE COMBAT RADIUS (~110..275px of enemy) so ChinD never blinks far away! */
  private findSafeSakuraPetal(): SakuraPetal | null {
    if (this.sakuraPetals.length === 0) return null;
    const p = this.player;
    const living = this.enemies.filter((e) => e.state !== 'death');
    const anchorEnemy = this.findNearestEnemy(p.x);
    const fightX = anchorEnemy ? anchorEnemy.x : p.x;

    let best: SakuraPetal | null = null;
    let bestScore = -Infinity;
    for (const pt of this.sakuraPetals) {
      const distFromFight = Math.abs(pt.x - fightX);
      // Keep ChinD tightly inside the active combat skirmish (max ~290px from enemy!)
      if (distFromFight > 290) continue;
      let minEnemyDist = 300;
      for (const e of living) {
        const d = Math.hypot(pt.x - e.x, pt.y - (e.y - 48));
        if (d < minEnemyDist) minEnemyDist = d;
      }
      // Ideal retreat zone: 130..240px from enemy (safe from melee yet 1 click away from diving right back in!)
      const idealDistPenalty = Math.abs(minEnemyDist - 185) * 0.8;
      const heightBonus = Math.max(0, this.arena.groundY - pt.y) * 0.25;
      const score = 300 - idealDistPenalty + heightBonus;
      if (score > bestScore) {
        bestScore = score;
        best = pt;
      }
    }

    // Fallback: closest petal to the fight center if none are currently inside 290px
    if (!best) {
      let closest = this.sakuraPetals[0];
      let closestD = Infinity;
      for (const pt of this.sakuraPetals) {
        const d = Math.abs(pt.x - fightX);
        if (d < closestD) {
          closestD = d;
          closest = pt;
        }
      }
      return closest;
    }
    return best;
  }

  /** ChinD 7★ Blossom Blink-Slash [LMB]: Blinks to CLICKED spot & strikes (Super CRIT on hit; graze-through leaves 10% ATK Vết Sát up to 12!). Press [RMB] to manually blink to another petal! */
  private performChindPetalBlinkSlash(clickWorld?: Vec2): void {
    const p = this.player;
    if (this.sakuraPetals.length === 0) return;

    const oldX = p.x;
    const oldY = p.y - 48;

    let targetX: number;
    let targetY: number;
    if (clickWorld) {
      targetX = clickWorld.x;
      targetY = Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 35, clickWorld.y + 38));
    } else if (this.phase === 'playing' && this.hasMousePos) {
      const m = this.getMouseWorldPos();
      targetX = m.x;
      targetY = Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 35, m.y + 38));
    } else {
      const nearest = this.findNearestEnemy(p.x);
      targetX = nearest ? nearest.x - p.facing * 42 : p.x + p.facing * 180;
      targetY = nearest ? nearest.y : this.arena.groundY;
    }

    // Restrict blink target within active combat range (~320px of enemy / fight) so ChinD stays in the battle!
    const combatAnchor = this.findNearestEnemy(p.x);
    const anchorX = combatAnchor ? combatAnchor.x : p.x;
    const maxCombatBlink = 320;
    if (Math.abs(targetX - anchorX) > maxCombatBlink) {
      targetX = anchorX + Math.sign(targetX - anchorX) * maxCombatBlink;
    }

    const clampedX = Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, targetX));
    const destY = targetY;
    if (this.stoneStopsBlink(p, clampedX, destY, true)) return;

    // Check if LMB was clicked directly ON an enemy (Direct Super CRIT) vs past/behind an enemy (Dash-Through Touch-Cut!)
    const directEnemyAtDest = this.enemies.some(
      (e) => e.state !== 'death' && Math.hypot(e.x - clampedX, e.y - 48 - (destY - 48)) <= 86
    );
    const markEnemies = this.enemies.map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
      combatWeakenTimer: e.combatWeakenTimer,
    }));

    this.chindMarks.recordPendingBlinkPath(oldX, oldY, clampedX, destY - 48);

    if (!directEnemyAtDest && this.chindMarks.pathCrossesAnyEnemy(oldX, oldY, clampedX, destY - 48, markEnemies)) {
      // Missed directly, but path crosses enemy -> perform snappy 0.22s Blossom Dash-Through!
      // Player can tap LMB right on enemy contact to carve a Blood Suture Cut (1/7) & blink straight to (clampedX, destY)!
      p.facing = clampedX >= oldX ? 1 : -1;
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.26);
      this.chindBlossomDash = {
        startX: p.x,
        startY: p.y,
        destX: clampedX,
        destY,
        timer: 0,
        duration: 0.22,
      };
      this.vfx.spawnBlinkBeam(oldX, oldY, clampedX, destY - 48, 0xf472b6, 0xfdf2f8);
      sound.playDash(true);
      return;
    }

    p.x = clampedX;
    p.y = destY;
    p.vx = 0;
    p.vy = 0;
    const nearest = this.findNearestEnemy(p.x);
    if (nearest) p.facing = nearest.x >= p.x ? 1 : -1;
    else p.facing = clampedX >= oldX ? 1 : -1;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.14);

    this.chindPetalSlashPendingRetreat = true;
    this.chindPetalSlashHitAny = false;

    this.vfx.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
    this.vfx.spawnAuraRing(p.x, p.y - 48, 0xf472b6, 68);
    sound.playBlink();
    this.beginAttack(p, PLAYER_ATTACKS.chindPetalSlash);
  }

  /**
   * ChinD 7★ [RMB — Right Click during Blossom Phase]:
   * Manually blink away to another Sakura Petal! Without pressing RMB, ChinD stays exposed after LMB slash!
   * Zero petals consumed!
   */
  private performChindPetalBlinkToPetal(clickWorld?: Vec2): void {
    const p = this.player;
    if (this.sakuraPetals.length === 0 || this.dodgeCooldown > 0) return;
    if (p.state === 'death' || p.state === 'stunned' || p.state === 'knockback' || p.state === 'getup') return;

    // Pick another sakura petal at least 90px away (favoring cursor position, else safe petal away from enemies!)
    const candidates = this.sakuraPetals.filter((pt) => Math.hypot(pt.x - p.x, pt.y - (p.y - 48)) >= 90);
    let chosen: SakuraPetal | null = null;
    if (candidates.length > 0 && clickWorld) {
      let bestScore = Infinity;
      for (const pt of candidates) {
        const dCursor = Math.hypot(pt.x - clickWorld.x, pt.y - clickWorld.y);
        if (dCursor < bestScore) {
          bestScore = dCursor;
          chosen = pt;
        }
      }
    }
    if (!chosen) chosen = this.findSafeSakuraPetal();
    if (!chosen) return;

    const destX = Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, chosen.x));
    const destY = Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 35, chosen.y + 42));
    if (this.stoneStopsBlink(p, destX, destY, true)) return;
    const oldX = p.x;
    const oldY = p.y - 48;
    p.currentAttack = null;
    p.bufferedAttack = false;
    p.x = destX;
    p.y = destY;
    p.vx = 0;
    p.vy = -30;
    p.state = p.y < this.arena.groundY - 12 ? 'fall' : 'idle';
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.24);
    this.dodgeCooldown = 0.18;
    const nearest = this.findNearestEnemy(p.x);
    if (nearest) p.facing = nearest.x >= p.x ? 1 : -1;

    this.vfx.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
    this.vfx.spawnAuraRing(chosen.x, chosen.y, 0xfdf2f8, 56);
    sound.playBlink();
  }

  private buildChinDMarksCtx() {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
        combatWeakenTimer: e.combatWeakenTimer,
      })),
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      dealMarkDamage: (
        enemyId: number,
        rawDmg: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        guardBreak: boolean,
        tag?: string
      ) => {
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, guardBreak, tag });
      },
      applyCombatWeaken: (enemyId: number, durationSec: number, shockSec: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (!en || this.isTakayoRobot(en)) return;
        en.combatWeakenTimer = Math.max(en.combatWeakenTimer, durationSec);
        en.electrifiedTimer = Math.max(en.electrifiedTimer, shockSec);
        if (en.isBoss) en.slowTimer = Math.max(en.slowTimer, 2.2);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      triggerScreenFlash: (color: number, alpha: number) => {
        this.screenFlashColor = color;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('chind', label),
      playSlash: (heavy: boolean) => sound.playChindPetalSlash(),
      playBurst: () => sound.playSakuraBurst(),
    };
  }

  private completeChindPetalSlashRetreat(): void {
    if (!this.chindPetalSlashPendingRetreat) return;
    this.chindPetalSlashPendingRetreat = false;
    // 7★ Manual Blossom Rule: ZERO petal drain, ZERO auto-retreat (press RMB to blink to another petal!)
    this.chindMarks.resolvePetalSlashOutcome(this.chindPetalSlashHitAny, this.buildChinDMarksCtx());
  }

  /** ChinD [R]: Grab nearby enemy overhead and HURL them into other enemies for a Domino Pile-Up! */
  private tryChindGrabThrow(): void {
    if (this.characterId !== 'chind') return;
    const p = this.player;
    if (this.isPlayerActionLocked(p) || this.chindGrabCooldown > 0) return;

    // Find closest enemy within 155px
    let target: Fighter | null = null;
    let bestD = 155;
    for (const e of this.targetableEnemies()) {
      if (e.hp <= 0 || e.killed || e.state === 'death' || e.state === 'grabbed' ||
        this.isFighterControlImmune(e) || this.isEnemyHardControlImmune(e)) continue;
      const d = Math.abs(e.x - p.x);
      if (d < bestD && Math.abs(e.y - p.y) < 110) {
        bestD = d;
        target = e;
      }
    }

    if (!target) {
      this.vfx.spawnFloatingText(p.x, p.y - 104, 'QUÁ XA ĐỂ BÊ [R]!', 0x94a3b8, 17);
      return;
    }

    const moveDir = this.getMoveInput();
    if (moveDir !== 0) p.facing = moveDir;
    else p.facing = target.x >= p.x ? 1 : -1;

    this.chindGrabCooldown = 2.4 * this.getEffectiveCooldownMult();
    this.chindGrabbedEnemy = target;
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.telegraphTimer = 0;
    target.state = 'grabbed';
    target.stateTime = 0;
    target.thrownHitIds.clear();

    this.beginAttack(p, PLAYER_ATTACKS.chindGrabThrow);
    this.vfx.spawnFloatingText(p.x, p.y - 122, 'GRAB & THROW!', 0xf472b6, 20);
  }

  /** ChinD [F] Toggle: Call distant Sakura Petals into combat range to keep blinking, or press F again to cancel for safety! */
  private toggleChindPetalRecall(): void {
    if (this.characterId !== 'chind') return;
    const p = this.player;
    if (this.sakuraPetals.length === 0) {
      this.chindPetalRecallActive = false;
      this.vfx.spawnFloatingText(p.x, p.y - 104, 'CHƯA CÓ HOA [Q]!', 0x94a3b8, 17);
      return;
    }
    this.chindPetalRecallActive = !this.chindPetalRecallActive;
    if (this.chindPetalRecallActive) {
      sound.playSakuraBurst();
      this.vfx.spawnAuraRing(p.x, p.y - 48, 0xf472b6, 130);
      this.vfx.spawnFloatingText(p.x, p.y - 118, 'F — GỌI HOA BAY VỀ!', 0xfbcfe8, 21);
      this.pushEvent('chind', 'GỌI HOA ANH ĐÀO BAY VỀ VÙNG CHIẾN!');
    } else {
      this.vfx.spawnFloatingText(p.x, p.y - 118, 'F — HỦY GỌI HOA (AN TOÀN)', 0x94a3b8, 19);
    }
    this.emitHud(true);
  }

  private countNearbySakuraPetals(): number {
    if (this.sakuraPetals.length === 0 || !this.player) return 0;
    const nearest = this.findNearestEnemy(this.player.x);
    const anchorX = nearest ? nearest.x : this.player.x;
    let count = 0;
    for (const pt of this.sakuraPetals) {
      if (Math.abs(pt.x - anchorX) <= 290) count++;
    }
    return count;
  }

  private updateSakuraPetals(dt: number): void {
    if (this.sakuraPetals.length === 0) {
      this.chindPetalRecallActive = false;
      return;
    }

    const nearest = this.player ? this.findNearestEnemy(this.player.x) : null;
    const anchorX = nearest ? nearest.x : this.player?.x ?? ARENA_CENTER_X;
    const nearbyCount = this.countNearbySakuraPetals();
    // When Recall [F] is toggled ON and combat-zone petals are running low (< 8), pull distant petals swiftly into combat!
    const pullIntoCombat = this.chindPetalRecallActive && nearbyCount < 8;

    for (let i = this.sakuraPetals.length - 1; i >= 0; i--) {
      const pt = this.sakuraPetals[i];
      const dxToCombat = anchorX - pt.x;
      const distX = Math.abs(dxToCombat);

      if (pullIntoCombat && distX > 180) {
        // Swirling pink breeze pulls distant map petals smoothly right into combat range!
        const pullSpeed = Math.min(540, 290 + distX * 0.22);
        const dir = Math.sign(dxToCombat);
        pt.x += dir * pullSpeed * dt;
        // Gently buoy upward while traveling so recalled petals don't vanish on floor before arriving!
        const targetY = this.arena.groundY - 195 + Math.sin(this.clock * 4 + pt.swayPhase) * 60;
        pt.y += (targetY - pt.y) * Math.min(1, dt * 2.4);
        pt.rot += pt.vRot * 2.4 * dt;
      } else {
        pt.x += (pt.vx + Math.sin(this.clock * 2.6 + pt.swayPhase) * 26) * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vRot * dt;
      }
      // Touch ground => vanish!
      if (pt.y >= this.arena.groundY - 3) {
        this.sakuraPetals.splice(i, 1);
      }
    }

    if (this.sakuraPetals.length === 0) {
      this.chindPetalRecallActive = false;
    }
  }

  private activateDenraiBackstepFocus(): void {
    const wasActive = this.denraiFocusTimer > 0;
    this.denraiFocusTimer = 11.0;
    if (!wasActive && this.player) {
      if (this.showFighterMovementVfx(this.player)) {
        this.vfx.spawnAuraRing(this.player.x, this.player.y - 52, 0xf59e0b, 105);
        this.vfx.spawnFloatingText(this.player.x, this.player.y - 126, '+30% TẦM NHÌN & XUYÊN KHIÊN (11s)!', 0xfef08a, 18);
      }
      this.pushEvent('combo', 'LÙI LẠI — +30% TẦM NHÌN & ĐẠN XUYÊN KHIÊN (11s)!');
    }
  }

  private spawnRoninFireWave(f: Fighter): void {
    // Power 8/9 Upgrade: Twin Blazing Fire Waves + Heal 12 HP + +15% Move Speed for 3s!
    for (const offset of [0, 32]) {
      this.fireWaves.push({
        x: f.x + f.facing * (45 + offset),
        y: f.y - 52,
        vx: f.facing * (780 + offset * 4),
        facing: f.facing,
        radius: 74 * this.stats.vfxScale,
        damage: Math.round(32 * this.getEffectiveDamageMult()),
        life: 0.78,
        maxLife: 0.78,
        hitIds: new Set(),
      });
    }
    sound.playSkillE();
    healLivingFighter(f, 12);
    this.roninSpeedBoostTimer = 3.0;
    this.vfx.spawnFloatingText(f.x, f.y - 118, 'SONG KIẾM Ý +12 HP & +15% TỐC CHẠY!', 0xfbbf24, 19);
  }

  private updateFireWaves(dt: number): void {
    const p = this.player;
    for (let i = this.fireWaves.length - 1; i >= 0; i--) {
      const fw = this.fireWaves[i];
      const previous = { x: fw.x, y: fw.y };
      fw.life -= dt;
      fw.x += fw.vx * dt;
      for (const e of this.targetableEnemies()) {
        if (e.state === 'death' || e.invincibleTimer > 0 || fw.hitIds.has(e.id)) continue;
        if ((Math.abs(e.x - fw.x) < fw.radius * 0.85 && Math.abs(e.y - 48 * e.scale - fw.y) < fw.radius * 1.1) ||
            segmentHitsHead(this.fighterHead(e), previous, fw, fw.radius * 0.65)) {
          fw.hitIds.add(e.id);
          this.applyDirectDamage(p, e, fw.damage, true, false);
        }
      }
      if (fw.life <= 0 || fw.x < this.arena.arenaLeft || fw.x > this.arena.arenaRight) {
        this.fireWaves.splice(i, 1);
      }
    }
  }

  // --- AETHER MAGE: MAGIC POUCHES, 180° LIGHTNING BEAM, 7s STORM & MAGIC DAMAGE PIPELINE ---

  private spawnAetherMagicPouch(f: Fighter, isAerial: boolean): void {
    sound.playPouchThrow();
    const ox = f.joints.handL.x + f.facing * 14;
    const oy = f.joints.handL.y;
    const dmg = Math.round((isAerial ? 26 : 24) * this.getEffectiveDamageMult());
    this.magicPouches.push({
      x: ox,
      y: oy,
      vx: f.facing * (isAerial ? 660 : 780),
      vy: isAerial ? 260 : -155,
      rot: 0,
      damage: dmg,
      life: 1.2,
      trail: [{ x: ox, y: oy }],
    });
  }

  private updateMagicPouches(dt: number): void {
    const p = this.player;
    for (let i = this.magicPouches.length - 1; i >= 0; i--) {
      const mp = this.magicPouches[i];
      const previous = { x: mp.x, y: mp.y };
      mp.life -= dt;
      mp.vy += 480 * dt;
      mp.x += mp.vx * dt;
      mp.y += mp.vy * dt;
      mp.rot += 11 * dt;
      mp.trail.push({ x: mp.x, y: mp.y });
      if (mp.trail.length > 8) mp.trail.shift();

      let exploded = false;
      for (const e of this.targetableEnemies()) {
        if (e.state === 'death' || e.invincibleTimer > 0) continue;
        if ((Math.abs(e.x - mp.x) < 44 && Math.abs(e.y - 48 * e.scale - mp.y) < 58) ||
            segmentHitsHead(this.fighterHead(e), previous, mp, 8)) {
          exploded = true;
          break;
        }
      }

      if (exploded || mp.y >= this.arena.groundY - 4 || mp.life <= 0) {
        const ex = mp.x;
        const ey = Math.min(this.arena.groundY - 8, mp.y);
        this.vfx.spawnAuraRing(ex, ey, 0x38bdf8, 86 * this.stats.vfxScale);
        this.vfx.spawnImpact(ex, ey, p.facing, p.palette, false, this.stats.vfxScale * 0.9);
        // Splash Magic Damage to all enemies within 78px of pouch detonation!
        for (const e of this.targetableEnemies()) {
          if (e.state === 'death' || e.invincibleTimer > 0) continue;
          const center = { x: ex, y: ey };
          const splash = 82 * this.stats.vfxScale;
          if (Math.hypot(e.x - ex, e.y - 48 * e.scale - ey) <= splash ||
              segmentHitsHead(this.fighterHead(e), center, center, splash)) {
            this.applyMagicDamage(p, e, mp.damage, false, false, 0);
          }
        }
        this.magicPouches.splice(i, 1);
      }
    }
  }

  private updateStormStrikes(dt: number): void {
    const p = this.player;
    for (let i = this.stormStrikes.length - 1; i >= 0; i--) {
      const st = this.stormStrikes[i];
      st.timer += dt;

      if (st.phase === 'telegraph') {
        if (st.timer >= st.telegraphDuration) {
          st.phase = 'strike';
          st.timer = 0;
          sound.playThunderStrike();
          this.shakeIntensity = Math.max(this.shakeIntensity, 13);
          this.vfx.spawnAuraRing(st.x, this.arena.groundY - 4, 0x38bdf8, 128);
          this.vfx.spawnGroundExplosion(st.x, this.arena.groundY, p.facing, p.palette, false, 0.95);

          // Hit any enemy caught inside the thunderbolt strike zone!
          const strikeDmg = Math.round(32 * this.getEffectiveDamageMult());
          for (const e of this.targetableEnemies()) {
            if (e.state === 'death' || st.hitIds.has(e.id)) continue;
            if (Math.abs(e.x - st.x) <= 74 && e.invincibleTimer <= 0) {
              st.hitIds.add(e.id);
              // Stun 1.2s + Electrified/Numb (0.3s attack slowdown per strike!; Boss: slow 25% per Boss rule)
              if (!e.isBoss) {
                e.currentAttack = null;
                e.pendingEnemyAttack = null;
                e.telegraphTimer = 0;
                e.state = 'stunned';
                e.stateTime = 0;
                e.stunTimer = Math.max(e.stunTimer, 1.2);
              } else {
                e.slowTimer = Math.max(e.slowTimer, 1.8);
              }
              e.electrifiedTimer = Math.min(4.5, e.electrifiedTimer + 1.8);
              e.aiCooldown += 0.3; // Immediate +0.3s attack slowdown per lightning bolt!
              this.applyMagicDamage(p, e, strikeDmg, true, true, 0, e.isBoss ? 'SÉT CHẬM (TÊ)' : 'SÉT STUN 1.2s! (TÊ)');
            }
          }
        }
      } else if (st.timer >= st.strikeDuration) {
        this.stormStrikes.splice(i, 1);
      }
    }
  }

  /** Magic Damage Pipeline: mitigated by target's Magic Armor (Giáp Phép), reduced by magicPenPct (e.g. +15% on Aether E!) */
  private applyMagicDamage(
    attacker: Fighter,
    target: Fighter,
    rawDmg: number,
    heavy: boolean,
    keepStun: boolean,
    magicPenPct = 0,
    extraTag?: string
  ): void {
    if (this.isDenraiStealthed(target)) return;
    const takiiroShred =
      attacker.isPlayer && this.characterId === 'takiiro'
        ? this.takiiro.getTargetArmorShredPct(target.id)
        : 0;
    const totalMagicPen = Math.min(
      0.85,
      magicPenPct + takiiroShred + (attacker.isPlayer ? this.stats.magicPenPct : 0)
    );
    const robotArmor = this.mode !== 'pvp_local' && this.isTakayoRobot(target) ? TAKAYO_ROBOT_BONUS_MAGIC_ARMOR : 0;
    const effMagicArmor = Math.max(0, (target.magicArmor + robotArmor) * (1 - totalMagicPen));
    const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effMagicArmor))));
    target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
    target.flashTimer = 0.1;
    if (attacker.isPlayer && !target.isPlayer) {
      const takiiroLs =
        this.characterId === 'takiiro' ? this.takiiro.getSpatialLifestealBonus(this.stats.heroLevel) : 0;
      const totalLifesteal = this.stats.lifestealPct + this.relicMods.lifestealPct + takiiroLs;
      if (totalLifesteal > 0) {
        healLivingFighter(attacker, Math.max(1, Math.round(dmg * totalLifesteal * (this.mapPhysics?.getPlayerHealMult() ?? 1))));
      }
      if (this.stats.onHitSlowSec > 0) {
        target.slowTimer = Math.max(target.slowTimer, this.stats.onHitSlowSec);
      }
      if (this.stats.onHitBurnDps > 0) {
        target.burnTimer = Math.max(target.burnTimer, 2.5);
        target.burnDps = Math.max(target.burnDps, this.stats.onHitBurnDps);
      }
    }

    const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
    this.vfx.spawnImpact(target.x, target.y - 52 * target.scale, dir, attacker.palette, heavy, this.stats.vfxScale * 0.9);
    sound.playHit(heavy);
    this.spawnDamageNumber(target.x, target.y - 96 * target.scale, dmg, { kind: 'magic', heavy });

    if (attacker.isPlayer) {
      this.combo++;
      this.comboTimer = 2.8;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.energy = Math.min(this.maxEnergy, this.energy + (heavy ? 5 : 9) * this.stats.energyGainMult);
    }

    if (target.hp <= 0 && !target.isDummy) {
      this.handleEnemyKilled(attacker, target, dir);
    } else if (!keepStun && target.state !== 'stunned' && !this.isTakayoRobot(target)) {
      target.vx = dir * 115;
    }
  }

  private updateScarf(f: Fighter, dt: number): void {
    if (f.scarfNodes.length < 2) return;
    f.scarfNodes[0].x = f.joints.neck.x;
    f.scarfNodes[0].y = f.joints.neck.y + 2;

    const segLen = 9.5 * f.scale;
    const windX = -f.facing * (28 + Math.min(90, Math.abs(f.vx) * 0.25)) + Math.sin(this.clock * 5.2) * 14;
    for (let i = 1; i < f.scarfNodes.length; i++) {
      const prev = f.scarfNodes[i - 1];
      const cur = f.scarfNodes[i];
      cur.x += windX * dt * 2.2;
      cur.y += (32 + Math.cos(this.clock * 6.5 + i * 0.8) * 18) * dt * 1.4;

      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      if (dist > segLen) {
        cur.x = prev.x + (dx / dist) * segLen;
        cur.y = prev.y + (dy / dist) * segLen;
      }
    }
  }

  private updateFighter(f: Fighter, dt: number, draw: boolean): void {
    if (f.boeshokoCharge) f.boeshokoCharge = f.hp <= 0 ? 0 : Math.max(0, f.boeshokoCharge - dt);
    if (f.isPlayer && this.mode === 'pvp_local' && f.hp <= 0) this.startLocalPvpKnockout(f);
    const controlDt = isPveEnemy(f) ? dt / (1 - PVE_BALANCE.ccResistance) : dt;
    const showMovementVfx = this.showFighterMovementVfx(f);
    // Sanitize against NaN/Infinity poisoning
    if (!Number.isFinite(f.x)) f.x = ARENA_CENTER_X;
    if (!Number.isFinite(f.y)) f.y = this.arena.groundY;
    if (!Number.isFinite(f.vx)) f.vx = 0;
    if (!Number.isFinite(f.vy)) f.vy = 0;

    if (f.killed && f.state !== 'knockback' && f.state !== 'death') {
      f.state = 'death';
      f.stateTime = 0;
      f.currentAttack = null;
    }
    if (this.isTakayoRobot(f)) this.clearRobotDebuffs(f);
    if (this.isEnemyHardControlImmune(f) && f.staggerTimer <= 0 && !this.styleFinisher.finisher.active) {
      this.clearFighterHardControl(f);
    }
    if ((f.combatResolveTimer ?? 0) > 0) {
      this.clearFighterControl(f);
      f.combatResolveTimer = Math.max(0, f.combatResolveTimer! - dt);
    }
    if ((f.combatResolveCooldown ?? 0) > 0) f.combatResolveCooldown = Math.max(0, f.combatResolveCooldown! - dt);
    f.animClock += dt;
    f.stateTime += ['hit', 'knockback', 'impaled', 'grabbed', 'thrown'].includes(f.state) ? controlDt : dt;
    if (isPveEnemy(f) && ['hit', 'knockback', 'thrown'].includes(f.state)) {
      f.vx *= Math.pow(1 - PVE_BALANCE.ccResistance, dt * 10);
    }
    f.invincibleTimer = Math.max(0, f.invincibleTimer - dt);
    f.flashTimer = Math.max(0, f.flashTimer - dt);
    f.telegraphTimer = Math.max(0, f.telegraphTimer - dt);
    f.enemyDodgeCooldown = Math.max(0, f.enemyDodgeCooldown - dt);
    f.blockCooldown = Math.max(0, f.blockCooldown - dt);
    f.slowTimer = Math.max(0, f.slowTimer - controlDt);
    f.electrifiedTimer = Math.max(0, f.electrifiedTimer - dt);
    f.atkDebuffTimer = Math.max(0, f.atkDebuffTimer - dt);
    f.physVulnTimer = Math.max(0, f.physVulnTimer - dt);
    f.combatWeakenTimer = Math.max(0, f.combatWeakenTimer - dt);
    this.tickHeroControlDebuffs(f, controlDt);

    // Huyiyang Q Firework Burn DoT (sparks falling & scorching!)
    if (f.burnTimer > 0 && f.hp > 0 && f.state !== 'death') {
      f.burnTimer = Math.max(0, f.burnTimer - dt);
      f.burnTickAcc += dt;
      if (f.burnTickAcc >= 0.5) {
        f.burnTickAcc -= 0.5;
        if (!this.isDenraiStealthed(f)) {
          if (f.isPlayer) this.clearChindPetalsOnHit();
          const burnHit = this.mitigateCombatResolveDamage(f, Math.max(3, Math.round(f.burnDps * 0.5)));
          f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - burnHit);
          f.flashTimer = Math.max(f.flashTimer, 0.06);
          this.spawnDamageNumber(f.x, f.y - 84 * f.scale, burnHit, { kind: 'burn' });
          if (f.hp <= 0 && !f.isDummy && !f.isPlayer) {
            this.handleEnemyKilled(this.player, f, f.facing);
          }
        }
      }
    }

    // Boeshoko Electric Shock HP Drain DoT (cracks HP every 0.5s; Boss x0.7)
    if ((f.shockTimer ?? 0) > 0 && f.hp > 0 && f.state !== 'death') {
      f.shockTimer = Math.max(0, (f.shockTimer ?? 0) - dt);
      f.shockTickAcc = (f.shockTickAcc ?? 0) + dt;
      while (f.shockTickAcc >= BOESHOKO_SHOCK_TICK - 1e-8) {
        f.shockTickAcc -= BOESHOKO_SHOCK_TICK;
        if (!this.isDenraiStealthed(f)) {
          if (f.isPlayer) this.clearChindPetalsOnHit();
          const bossScale = f.isBoss ? 0.7 : 1;
          const rawShock = Math.max(
            2,
            Math.round((f.shockDps ?? BOESHOKO_SHOCK_BASIC_DPS) * BOESHOKO_SHOCK_TICK * bossScale)
          );
          const shockHit = this.mitigateCombatResolveDamage(f, rawShock);
          f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - shockHit);
          f.flashTimer = Math.max(f.flashTimer, 0.05);
          this.spawnDamageNumber(f.x, f.y - 86 * f.scale, shockHit, { kind: 'shock' });
          if (f.hp <= 0) {
            if (f.isPlayer && this.mode === 'pvp_local') this.pvpSync.notifyLocalPlayerKo();
            else if (!f.isDummy && !f.isPlayer) this.handleEnemyKilled(this.player, f, f.facing);
            break;
          }
        }
      }
      if ((f.shockTimer ?? 0) <= 0) {
        f.shockDps = 0;
        f.shockTickAcc = 0;
      }
    }

    const bleed = f.achikoBleed;
    if (bleed && f.hp > 0 && f.state !== 'death') {
      const bleedDt = Math.min(dt, bleed.remaining);
      bleed.remaining -= bleedDt;
      bleed.tick += bleedDt;
      if (bleed.tick >= 1 - 1e-8) {
        bleed.tick = Math.max(0, bleed.tick - 1);
        if (!this.isDenraiStealthed(f)) {
          if (f.isPlayer) this.clearChindPetalsOnHit();
          const damage = this.mitigateCombatResolveDamage(f, Math.max(1, Math.round(bleed.dps)));
          f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - damage);
          this.spawnDamageNumber(f.x, f.y - 82 * f.scale, damage, { kind: 'physical' });
          if (f.hp <= 0) {
            if (f.isPlayer && this.mode === 'pvp_local') this.pvpSync.notifyLocalPlayerKo();
            else if (!f.isPlayer) this.handleEnemyKilled(this.player, f, f.facing);
          }
        }
      }
      if (bleed.remaining <= 0) f.achikoBleed = undefined;
    }

    // Dynamic Giant Mecha Scale for Takayo Q (both Player & Duel AI!)
    if (f.isPlayer && this.characterId === 'takayo') {
      const baseScale = this.phase === 'lobby' ? 1.12 : 1.06;
      f.scale = baseScale * this.takayo.robotScaleLerp;
      f.takayoRemoteRobot = this.takayo.isRobotActive();
    } else if (!f.isPlayer && f.stance === 'takayo') {
      const targetS = this.duelAi.isBuffActive('takayo') ? 1.48 : 1.06;
      f.scale += (targetS - f.scale) * Math.min(1, dt * 8);
    }

    if (f.staggerTimer > 0) {
      f.staggerTimer = Math.max(0, f.staggerTimer - dt);
      if (f.staggerTimer <= 0 && f.guardHp <= 0) {
        f.guardHp = Math.round(f.maxGuardHp * 0.65);
      }
    } else if (f.guardRegenDelay > 0) {
      f.guardRegenDelay = Math.max(0, f.guardRegenDelay - dt);
    } else if (f.state !== 'block' && f.guardHp < f.maxGuardHp) {
      f.guardHp = Math.min(f.maxGuardHp, f.guardHp + dt * (f.isBoss ? 18 : 22));
    }

    // Escalating Venom Poison DoT (5s: Sec 1=5%, Sec 2=6%, Sec 3=7%, Sec 4=8%, Sec 5=10% + heal reduction!)
    if (f.poisonTimer > 0 && f.hp > 0 && f.state !== 'death') {
      f.poisonTimer = Math.max(0, f.poisonTimer - dt);
      f.poisonTickAcc += dt;
      if (f.poisonTickAcc >= 1.0) {
        f.poisonTickAcc -= 1.0;
        f.poisonTickCount++;
        if (!this.isDenraiStealthed(f)) {
          const pctTable = [0.1, 0.12, 0.14, 0.17, 0.2]; // Escalating Venom: 10% -> 20% over 5s!
          const pct = pctTable[Math.min(pctTable.length - 1, f.poisonTickCount - 1)];
          if (f.isPlayer) this.clearChindPetalsOnHit();
          const rawPoison = this.mitigateCombatResolveDamage(f, Math.min(140, Math.max(8, Math.round(f.maxHp * pct))));
          f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - rawPoison);
          this.spawnDamageNumber(f.x, f.y - 88 * f.scale, rawPoison, { kind: 'poison' });
          if (f.hp <= 0 && !f.isDummy && !f.isPlayer) {
            this.handleEnemyKilled(this.player, f, f.facing);
          }
        }
      }
    }
    if (f.isPlayer && this.mode === 'pvp_local' && f.hp <= 0) this.startLocalPvpKnockout(f);

    if (f.dropThroughTimer > 0) {
      f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
    }
    if (f.aiJumpCooldown > 0) {
      f.aiJumpCooldown = Math.max(0, f.aiJumpCooldown - dt);
    }

    const activeDropTimer = f.isPlayer ? this.playerDropThroughTimer : f.dropThroughTimer;
    const fighterIdStr = String(f.id);
    const voidMode = this.terrain.isVoidFloatingMode();

    // Carry fighter smoothly with Moving Platforms or Drifting Void Rocks before physics evaluation
    if (f.vy >= 0 && f.state !== 'death' && f.state !== 'grabbed') {
      const carry = this.terrain.getPlatformCarryDelta(f.x, f.y, activeDropTimer, fighterIdStr);
      if (carry) {
        f.x += carry.dx;
        f.y = carry.snapY;
      }
    }

    let onPlatform = this.terrain.isStandingOnPlatform(f.x, f.y, activeDropTimer, fighterIdStr);
    const floorY = this.aodawaFloorY(f.x);
    let onGround = (!voidMode && f.y >= floorY - 0.5 && f.vy >= 0) || onPlatform;
    if (!voidMode && f.y > floorY && f.vy >= 0) f.y = floorY;

    // Player Coyote Time & Jump Buffer (all maps!)
    if (f.isPlayer && this.phase === 'playing') {
      if (onGround && f.vy >= 0) {
        this.playerCoyoteTimer = StickmanGameEngine.COYOTE_TIME_SEC;
      } else {
        this.playerCoyoteTimer = Math.max(0, this.playerCoyoteTimer - dt);
      }
      if (this.playerJumpBufferTimer > 0) {
        this.playerJumpBufferTimer = Math.max(0, this.playerJumpBufferTimer - dt);
        if (
          (onGround || this.playerCoyoteTimer > 0) &&
          !this.isPlayerActionLocked(f) &&
          !f.currentAttack &&
          !(this.characterId === 'aether' && this.aetherStormTimer > 0)
        ) {
          this.performPlayerJump();
          onPlatform = false;
          onGround = false;
        }
      }
    }

    if (f.state === 'grabbed') {
      // Held cleanly overhead by ChinD until release frame!
      f.x = this.player.x + this.player.facing * 14;
      f.y = this.player.y - 84;
      f.vx = 0;
      f.vy = 0;
    } else if (f.state === 'thrown') {
      // Domino Pile-Up collision with OTHER enemies!
      for (const other of this.enemies) {
        if (other.id === f.id || other.state === 'death' || f.thrownHitIds.has(other.id)) continue;
        if (other.invincibleTimer > 0) continue;
        const from = { x: f.x, y: f.y - 47 * f.scale };
        const to = { x: from.x + f.vx * dt, y: from.y + f.vy * dt };
        if ((Math.abs(other.x - f.x) < 68 && Math.abs(other.y - f.y) < 88) ||
            segmentHitsHead(this.fighterHead(other), from, to, 38 * f.scale)) {
          f.thrownHitIds.add(other.id);
          if (other.isBoss) {
            other.bossControlSlowTimer = Math.max(other.bossControlSlowTimer ?? 0, 1.9);
          } else if (!this.isFighterControlImmune(other) && !this.isEnemyHardControlImmune(other)) {
            other.currentAttack = null;
            other.pendingEnemyAttack = null;
            other.state = 'stunned';
            other.stateTime = 0;
            other.stunTimer = 1.9 * this.getEffectiveDurationMult();
            other.vx = f.vx * 0.35;
          }
          // Stack thrown enemy near collided enemy so ChinD E pierces BOTH in a line!
          f.vx *= 0.35;
          this.applyDirectDamage(this.player, other, Math.round(28 * this.getEffectiveDamageMult()), true, true);
          this.vfx.spawnFloatingText(other.x, other.y - 120, 'NGÃ DỒN! (STUN)', 0xfef08a, 21);
          this.pushEvent('chind', 'NGÃ DỒN — BẬT E XÍCH LỬA XUYÊN CẢ ĐÁM!');
        }
      }
      if (onGround && f.vy >= 0 && f.stateTime > 0.16) {
        this.vfx.spawnDust(f.x, this.arena.groundY, 0, 12);
        f.state = 'stunned';
        f.stateTime = 0;
        f.stunTimer = 1.6 * this.getEffectiveDurationMult();
      }
    } else if (f.state === 'impaled') {
      f.impaleTimer -= controlDt;
      f.vx *= Math.pow(0.84, dt * 60);
      if (f.impaleTimer <= 0) {
        f.state = f.hp <= 0 ? 'death' : onGround ? 'stunned' : 'knockback';
        f.stunTimer = 0.65;
        f.stateTime = 0;
      }
    } else if (f.state === 'stunned') {
      f.stunTimer -= controlDt;
      f.vx *= Math.pow(0.82, dt * 60);
      if (f.stunTimer <= 0) {
        f.state = onGround ? 'idle' : 'fall';
      }
    } else if (
      f.isPlayer &&
      this.phase === 'playing' &&
      !this.isPlayerActionLocked(f) &&
      !f.currentAttack &&
      f.state !== 'kazetsuStormSlash' &&
      f.state !== 'dodge'
    ) {
      const move = this.getMoveInput();
      if (this.entryPortal?.isWalkLocked()) {
        if (move !== 0 && this.entryPortal.canCancelWalk()) {
          this.entryPortal.cancelWalk();
        } else {
          f.facing = 1;
          const walkStep = Math.max(0, this.entryPortal.landingX - f.x);
          if (walkStep > 8) {
            f.vx = 185;
            if (onGround) f.state = 'run';
          } else {
            f.vx = 0;
            if (onGround) f.state = 'idle';
          }
        }
      }
      if (!this.entryPortal?.isWalkLocked() && move !== 0) {
        f.facing = move;
        // Alkone Q Blood Rage reduces movement speed by 15%; Kazetsu >=50 Wind boosts +8%; Ronin Song Kiếm Ý +15% (3s); TFuneon Fortify/SMG!
        const rageSlow = this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0 ? 0.85 : 1.0;
        const windBoost = this.characterId === 'kazetsu' ? this.kazetsu.getMoveSpeedMult() : 1.0;
        const takayoMove = this.characterId === 'takayo' ? this.takayo.getMoveSpeedMult() : 1.0;
        const zhimingMove = this.characterId === 'zhiming' ? this.zhiming.getMoveSpeedMult() : 1.0;
        const roninSpeedBoost = this.characterId === 'ronin' && this.roninSpeedBoostTimer > 0 ? 1.15 : 1.0;
        const tfuneonMove = this.characterId === 'tfuneon' ? this.tfuneon.getMoveSpeedMult() : 1.0;
        const huyiyangMove = this.characterId === 'huyiyang' ? this.huyiyang.getMoveSpeedMult() : 1.0;
        const denraiMove = this.isDenraiStealthed(f) ? DENRAI_E.moveMultiplier : 1;
        const juraenMove = this.characterId === 'juraen' ? this.juraen.getMoveSpeedMult() : 1;
        const kenseiMove = this.characterId === 'kensei' && this.kensei.isDomainActive() ? KENSEI_DOMAIN_RUN_SPEED : 1;
        const kohanoMove = this.characterId === 'kohano' && this.kohano.ultTimer > 0 ? 1 + KOHANO_CONFIG.qMoveSpeedBonus : 1;
        const enaderMove = this.characterId === 'enader' ? this.enader.getMoveSpeedMult(this.stats.heroLevel) : 1;
        const speed =
          (onGround ? this.stats.moveSpeed : this.stats.moveSpeed * 0.92) *
          rageSlow *
          windBoost *
          takayoMove *
          zhimingMove *
          roninSpeedBoost *
          tfuneonMove *
          huyiyangMove * denraiMove * juraenMove * kenseiMove * kohanoMove * enaderMove * this.controlMoveMultiplier(f) *
          this.mapPhysics.getPlayerMoveMult() *
          (this.arenaEnv?.getPlayerMoveSpeedMult(f.x, onGround) ?? 1) *
          (this.terrain.natural.active('headwind') ? NATURAL_HAZARDS.moveMultiplier : 1);
        const groundAccel = onGround ? this.mapPhysics.getGroundAccelRate() : 10;
        const extForce =
          this.mapPhysics.getExternalHorizontalForce(f.x, onGround) +
          (this.arenaEnv?.getTornadoPullForce(f.x, f.y, false) ?? 0);
        f.vx += (move * speed + extForce - f.vx) * Math.min(1, dt * groundAccel);
        // Denrai Backstep Focus: Stepping back away from nearest enemy (>= 0.22s) activates 11s +30% Vision & Shield-Piercing Shots!
        if (this.characterId === 'denrai') {
          const nearest = this.findNearestEnemy(f.x);
          if (nearest && (nearest.x - f.x) * move < 0) {
            this.denraiRetreatAcc += dt;
            if (this.denraiRetreatAcc >= 0.22) {
              this.denraiRetreatAcc = 0;
              this.activateDenraiBackstepFocus();
            }
          } else {
            this.denraiRetreatAcc = Math.max(0, this.denraiRetreatAcc - dt * 2);
          }
        }
        if (onGround) {
          f.state = 'run';
          if (showMovementVfx && battleRandom() < dt * 8) {
            this.vfx.spawnDust(f.x - f.facing * 12, f.y, -f.facing, 1);
          }
        }
      } else if (!this.entryPortal?.isWalkLocked()) {
        const idleDamp = onGround ? this.mapPhysics.getGroundFrictionDamping() : 0.92;
        f.vx *= Math.pow(idleDamp, dt * 60);
        const extForce = this.mapPhysics.getExternalHorizontalForce(f.x, onGround);
        if (Math.abs(extForce) > 0.1) f.vx += extForce * dt * 2.5;
        if (Math.abs(f.vx) < 8 && Math.abs(extForce) < 0.1) f.vx = 0;
        if (onGround) f.state = 'idle';
      }
      // AETHER Q STORM FLIGHT: Hold W (Up) / S (Down) to fly freely in mid-air until the 7s storm ends!
      if (this.characterId === 'aether' && this.aetherStormTimer > 0) {
        const up = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualMoveY < 0;
        const down = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualMoveY > 0;
        const vertInput = (down ? 1 : 0) - (up ? 1 : 0);
        if (vertInput !== 0) {
          f.vy += (vertInput * 340 - f.vy) * Math.min(1, dt * 12);
        } else {
          // Gentle hovering float in mid-air!
          const floatTargetY = Math.min(this.arena.groundY - 40, f.y);
          f.vy += ((floatTargetY - f.y) * 2 - f.vy) * Math.min(1, dt * 10);
        }
      }
    } else if (f.state === 'dodge') {
      f.vx *= Math.pow(0.92, dt * 60);
      f.afterimageTimer += dt;
      if (f.afterimageTimer >= 0.036) {
        f.afterimageTimer = 0;
        if (showMovementVfx) this.vfx.spawnAfterimage(f.joints, f.isPlayer ? f.palette.outline : f.palette.slashMid, f.scale);
      }
      if (f.stateTime >= f.stateDuration) {
        if (f.isPlayer && this.characterId === 'ronin' && !this.getMoveInput()) {
          const near = this.findNearestEnemy(f.x);
          if (near && Math.abs(near.x - f.x) < 260) f.facing = near.x >= f.x ? 1 : -1;
        }
        f.state = onGround ? 'idle' : 'fall';
        f.landSquash = Math.max(f.landSquash, 0.28);
      }
    } else if (f.state === 'block') {
      f.vx *= Math.pow(0.82, dt * 60);
      if (f.stateTime >= f.stateDuration) {
        f.state = onGround ? 'idle' : 'fall';
      }
    } else if (f.currentAttack) {
      this.updateAttackState(f, dt);
      // Anti-softlock safety watchdog: prevent ANY skill from ever freezing a fighter on platforms
      if (f.currentAttack) {
        const st = f.currentAttack.state;
        const isManualHoldState =
          st === 'chindAimE' ||
          st === 'aetherBeamE' ||
          st === 'tfuneonSmgSprayQ' ||
          st === 'tfuneonFortifyE' ||
          (f.isPlayer && this.characterId === 'ronin' && (this.roninAimingQTimer > 0 || this.roninQPostFireTimer > 0)) ||
          (f.isPlayer && this.characterId === 'juraen' && this.juraen.isBusy()) ||
          (f.isPlayer && this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ) ||
          (f.isPlayer && this.characterId === 'zhiming' && this.zhiming.drawingQ);
        if (!isManualHoldState && f.stateTime > Math.max(f.stateDuration + 1.25, 4.5)) {
          this.stopEndedAttackAudio(f, f.currentAttack);
          f.currentAttack = null;
          f.bufferedAttack = false;
          f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
        }
      }
    } else if (f.aiAnimTimer > 0) {
      f.aiAnimTimer = Math.max(0, f.aiAnimTimer - dt);
      f.vx *= Math.pow(0.9, dt * 60);
      if (f.aiAnimTimer <= 0) {
        f.state = onGround ? 'idle' : 'fall';
      }
    } else if (f.state === 'hit') {
      f.vx *= Math.pow(0.84, dt * 60);
      if (f.stateTime >= f.stateDuration) {
        f.consecutiveHitsTaken = 0;
        f.state = onGround ? 'idle' : 'fall';
      }
    } else if (f.state === 'knockback') {
      f.vx *= Math.pow(this.mapPhysics.getKnockbackDamping(), dt * 60);
      if ((onGround && f.vy >= 0 && f.stateTime > 0.18) || ((f.hp <= 0 || f.killed) && f.stateTime > 0.65)) {
        this.vfx.spawnDust(f.x, f.y, 0, 10);
        f.consecutiveHitsTaken = 0;
        if (f.hp <= 0 || f.killed) {
          f.state = 'death';
          f.stateTime = 0;
          f.stateDuration = 0.55;
        } else {
          f.state = 'getup';
          f.stateTime = 0;
          f.stateDuration = f.aodawaLaunched ? 0.55 : 0.45;
          f.invincibleTimer = 0.38;
        }
        f.aodawaLaunched = false;
      }
    } else if (f.state === 'getup') {
      f.vx *= Math.pow(0.8, dt * 60);
      if (f.stateTime >= f.stateDuration) {
        f.state = 'idle';
      }
    } else if (f.state === 'death') {
      f.vx *= Math.pow(0.84, dt * 60);
    }

    const pvpEnemyMeteor =
      f.isPlayer &&
      this.mode === 'pvp_local' &&
      !f.killed &&
      f.hp > 0 &&
      f.state !== 'death' &&
      f.state !== 'dodge' &&
      f.state !== 'dash' &&
      f.state !== 'kohanoBlinkF' &&
      f.state !== 'kohanoEscapeR' &&
      f.state !== 'nagozaeSkillE' &&
      f.invincibleTimer <= 0 &&
      !this.isFighterControlImmune(f) &&
      !this.isPlayerTimeFrozen() &&
      this.duelPartner?.characterId === 'takiiro'
        ? this.duelPartner.takiiro.meteorQ
        : null;
    const inPvpTakiiroZeroG = Boolean(
      pvpEnemyMeteor && !pvpEnemyMeteor.impacted && Math.abs(f.x - pvpEnemyMeteor.zoneX) <= pvpEnemyMeteor.zoneRadius
    );
    if (inPvpTakiiroZeroG && pvpEnemyMeteor) {
      const targetLiftY = pvpEnemyMeteor.zoneY - 82;
      if (f.y > targetLiftY) {
        f.y = Math.max(targetLiftY, f.y - 165 * dt);
      }
      f.vy = Math.min(f.vy, 0);
      f.vx *= Math.pow(0.84, dt * 60);
      f.slowTimer = Math.max(f.slowTimer, 0.35);
    }

    // Gravity (suspended for active flying enemies unless stunned/knocked back/dead!)
    let gravMult = 1;
    const isActiveFlyingEnemy =
      !f.isPlayer &&
      isFlyingArchetype(f.archetype) &&
      !f.killed &&
      f.hp > 0 &&
      f.state !== 'stunned' &&
      f.state !== 'knockback' &&
      f.state !== 'death';
    if (
      !f.killed &&
      f.hp > 0 &&
      ((f.state === 'aodawaSkillE' && f.aodawaLeap) ||
        f.state === 'grabbed' ||
        (f.state === 'impaled' && f.impaleTimer > 0) ||
        f.state === 'kazetsuStormSlash' ||
        isActiveFlyingEnemy ||
        inPvpTakiiroZeroG ||
        (f.isPlayer && this.characterId === 'aether' && this.aetherStormTimer > 0) ||
        (!f.isPlayer && f.archetype === 'duelist' && this.duelAi.isAiGravitySuspended()) ||
        (!f.isPlayer && this.characterId === 'kazetsu' && this.kazetsu.isEnemyTrappedInStorm(f.id)))
    ) {
      gravMult = 0;
    } else if (f.currentAttack?.airHang && f.stateTime < f.stateDuration * 0.58) {
      gravMult = 0.24;
    } else if (f.state === 'airSkillE' && f.stateTime < f.stateDuration * 0.36) {
      gravMult = 0.12;
    } else if (f.state === 'denraiHighNoon') {
      // Farther low-hang back-leap so Denrai sails back firing 12 dual-gun shots then backflips cleanly!
      gravMult = 0.34;
    } else if (f.state === 'skillQ' || f.state === 'airSkillQ') {
      if (f.isPlayer && this.characterId === 'ronin') {
        if (this.roninAimingQTimer > 0 || this.roninQPostFireTimer > 0) gravMult = 0;
        else gravMult = 1.65;
      } else {
        const normQ = f.stateTime / Math.max(0.01, f.stateDuration);
        if (normQ < 0.68) gravMult = 0;
        else gravMult = 1.6;
      }
    }

    // Walking enemy lunge/dodge ledge brake on Void Floating Rocks so melee lunges don't carry them off cliffs
    if (
      voidMode &&
      !f.isPlayer &&
      !isFlyingArchetype(f.archetype) &&
      onPlatform &&
      f.vy >= 0 &&
      f.state !== 'knockback' &&
      f.state !== 'thrown' &&
      f.state !== 'death' &&
      Math.abs(f.vx) > 25
    ) {
      const moveDir: 1 | -1 = f.vx >= 0 ? 1 : -1;
      const ledge = this.terrain.getLedgeProximity(fighterIdStr, f.x, f.y, moveDir);
      if (ledge.onElevatedSurface && ledge.distToEdge <= 20) {
        f.vx = 0;
      }
    }

    const prevY = f.y;
    f.vy += GRAVITY * gravMult * this.terrain.gravityMult * this.mapPhysics.getGravityMult() * dt;
    const nextX = f.x + f.vx * dt;
    f.x = this.limitAodawaMovement(f.x, nextX, Math.min(f.y, f.y + f.vy * dt));
    if (f.x !== nextX) f.vx = 0;
    f.y += f.vy * dt;
    const landingY = this.aodawaFloorY(f.x);

    if (f.y < MIN_AIR_Y) {
      f.y = MIN_AIR_Y;
      f.vy = Math.max(0, f.vy);
    }

    if (f.landSquash > 0) {
      f.landSquash = Math.max(0, f.landSquash - dt * 5.8);
    }

    // Follow sloped void rocks smoothly when running uphill/downhill (zero jitter!)
    const slopeFollowY =
      voidMode && onPlatform && f.vy >= 0 && activeDropTimer <= 0 && f.state !== 'death'
        ? this.terrain.followSlopeAfterMove(fighterIdStr, f.x, f.vy, activeDropTimer)
        : null;

    if (slopeFollowY !== null) {
      f.y = slopeFollowY;
      f.vy = 0;
      f.airComboUsed = false;
      f.airSkillUsed = false;
      if (f.state === 'jump' || f.state === 'fall') {
        f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
      }
    } else {
      // One-way elevated platform / sloped floating rock landing (with full plunge, Ronin Q & Takayo Quake support!)
      const platLandY = this.terrain.resolvePlatformLanding(
        prevY,
        f.y,
        f.x,
        f.vy,
        activeDropTimer,
        fighterIdStr,
        onGround
      );
      if (platLandY !== null && f.state !== 'death') {
        f.y = platLandY;
        if (!onGround) {
          f.landSquash = Math.min(0.95, Math.max(0.24, Math.abs(f.vy) / 600));
          if (f.currentAttack && !f.plungeImpacted && f.currentAttack.plungeSpeed) {
            this.triggerAerialLandingImpact(f, f.currentAttack);
          } else if ((f.state === 'skillQ' || f.state === 'airSkillQ') && !f.roninSlamTriggered) {
            this.triggerRoninQLandingStun(f);
          } else if (f.isPlayer && this.characterId === 'takayo' && this.takayo.isRobotActive() && f.vy > 180) {
            this.triggerTakayoRobotLandingQuake(f, platLandY);
          } else if (f.vy > 180 && showMovementVfx) {
            this.vfx.spawnDust(f.x, platLandY, 0, 5);
          }
        }
        f.vy = 0;
        f.airComboUsed = false;
        f.airSkillUsed = false;
        const hitBamboo = this.terrain.platforms.some(
          (p) => p.elasticBounce && Math.abs(p.y - platLandY) <= 4 && f.x >= p.x - 10 && f.x <= p.x + p.width + 10
        );
        if (hitBamboo && activeDropTimer <= 0 && !onGround) {
          f.vy = MAP_PHYSICS_CONFIG.elasticBambooBounceVy;
          f.state = 'jump';
          if (showMovementVfx) this.vfx.spawnAuraRing(f.x, platLandY, 0x86efac, 64);
        } else if (f.state === 'jump' || f.state === 'fall') {
          f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
        }
      } else if (!voidMode && f.y >= landingY && (f.vy >= 0 || landingY === this.arena.groundY)) {
        f.y = landingY;
        if (!onGround) {
          f.landSquash = Math.min(1, Math.max(0.28, Math.abs(f.vy) / 560));
          if (f.currentAttack && !f.plungeImpacted && f.currentAttack.plungeSpeed) {
            this.triggerAerialLandingImpact(f, f.currentAttack);
          } else if ((f.state === 'skillQ' || f.state === 'airSkillQ') && !f.roninSlamTriggered) {
            this.triggerRoninQLandingStun(f);
          } else if (f.isPlayer && this.characterId === 'takayo' && this.takayo.isRobotActive() && f.vy > 180) {
            this.triggerTakayoRobotLandingQuake(f, landingY);
          } else if (f.vy > 220 && showMovementVfx) {
            this.vfx.spawnDust(f.x, landingY, 0, 6);
          }
        }
        f.vy = 0;
        f.airComboUsed = false;
        f.airSkillUsed = false;
        if (f.state === 'jump' || f.state === 'fall') {
          f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
        }
      } else if (
        !voidMode &&
        onGround &&
        !onPlatform &&
        !inPvpTakiiroZeroG &&
        f.vy >= 0 &&
        f.state !== 'jump' &&
        f.state !== 'death' &&
        Math.abs(landingY - f.y) <= 22
      ) {
        // Smoothly hug downhill/uphill uneven terrain contours with zero air-hop
        f.y = landingY;
        f.vy = 0;
      } else if (
        !f.currentAttack &&
        f.aiAnimTimer <= 0 &&
        f.state !== 'dodge' &&
        f.state !== 'block' &&
        f.state !== 'stunned' &&
        f.state !== 'impaled' &&
        f.state !== 'grabbed' &&
        f.state !== 'thrown' &&
        f.state !== 'hit' &&
        f.state !== 'knockback' &&
        f.state !== 'kazetsuStormSlash' &&
        f.state !== 'death'
      ) {
        f.state = f.vy < 0 ? 'jump' : 'fall';
      }
    }

    // Void Abyss Fall Check (Tháp Hư Không — no flat floor!)
    if (voidMode && this.phase === 'playing' && f.y >= this.terrain.voidRocks.fallDeathY) {
      this.handleVoidAbyssFall(f);
    }

    f.x = this.activeExpansionMap
      ? clampWideMapEntityX(f.x, this.activeExpansionMap.worldWidth)
      : Math.max(this.arena.arenaLeft + 44, Math.min(this.arena.arenaRight - 44, f.x));

    const chindSwordDrawn = f.isPlayer
      ? f.stance === 'chind' && this.sakuraPetals.length > 0
      : f.stance === 'chind' && this.duelAi.chindSwordMode;
    const isJuraenCannon =
      f.stance === 'juraen' && (f.isPlayer ? this.juraen.form === 'cannon' : this.duelAi.juraenForm === 'cannon');
    const huyiyangChargingPose =
      f.isPlayer &&
      this.characterId === 'huyiyang' &&
      this.huyiyang.chargeStanceActive &&
      f.hp > 0 &&
      !f.currentAttack &&
      f.state !== 'dodge' &&
      f.state !== 'hit' &&
      f.state !== 'knockback' &&
      f.state !== 'stunned';

    const moutteKit = f.isPlayer ? this.moutte : this.duelMoutte;
    const mouttePose = f.hp > 0 ? this.mouttePoseOverride(f, moutteKit.aiming, moutteKit.releaseProgress) : null;
    const renderState = mouttePose?.state ?? (huyiyangChargingPose ? 'huyiyangChargeQ' : f.state);
    const ronin = f.isPlayer && f.stance === 'ronin';
    const progress = f.stateDuration > 0 ? Math.min(1, f.stateTime / f.stateDuration) : 0;
    const poseTime = ronin && f.currentAttack && roninStroke(renderState)
      ? roninArcTime(f.currentAttack, progress) * f.stateDuration : f.stateTime;
    let rawTargetPose = evaluateTargetPose(
      renderState,
      mouttePose?.time ?? poseTime,
      mouttePose ? 1 : f.stateDuration,
      f.animClock,
      f.vy,
      f.stance,
      chindSwordDrawn,
      isJuraenCannon,
      !f.isPlayer && !f.isDummy ? f.archetype : undefined,
      f.dodgeDir,
      f.dodgeStyle
    );
    if (ronin) {
      rawTargetPose = roninMotion(rawTargetPose, renderState, progress, f.currentAttack,
        this.roninEntry, f.landSquash, this.combatFeel.counterCritTimer > 0);
    }
    this.aimTakayoRocketPose(f, rawTargetPose, f.takayoRocketAngle);
    // Blend subtle walking leg stride while Huyiyang moves slowly in Q charge stance
    if (huyiyangChargingPose && Math.abs(f.vx) > 22 && onGround) {
      const walkStride = Math.sin(f.animClock * 9.5);
      rawTargetPose = {
        ...rawTargetPose,
        upperLegL: rawTargetPose.upperLegL + walkStride * 0.32,
        lowerLegL: rawTargetPose.lowerLegL - Math.max(0, -walkStride) * 0.25,
        upperLegR: rawTargetPose.upperLegR - walkStride * 0.32,
        lowerLegR: rawTargetPose.lowerLegR - Math.max(0, walkStride) * 0.25,
      };
    }

    // 2-Bone Inverse Kinematics Aim Tracking:
    // 1) Denrai free-aim revolver arm tracks clicked cursor angle smoothly!
    const denraiUsingIkAim =
      f.isPlayer &&
      f.stance === 'denrai' &&
      f.state !== 'denraiReload' &&
      f.state !== 'denraiHighNoon' &&
      f.state !== 'death' &&
      (f.state === 'denraiShoot' || f.state === 'denraiAirShoot' || this.denraiAimHoldTimer > 0);
    if (denraiUsingIkAim) {
      rawTargetPose = applyAimIKToPose(rawTargetPose, this.denraiAimAngle, f.facing, {
        arm: 'right',
        blend: f.state === 'denraiShoot' || f.state === 'denraiAirShoot' ? 1.0 : Math.min(1, this.denraiAimHoldTimer / 0.2),
        reachFraction: 0.96,
        headTrackWeight: 0.36,
        torsoTrackWeight: 0.14,
      });
    }

    // 1b) Veldris Eclipse Rail-Crossbow aim tracking via 2-Bone IK!
    const veldrisUsingIkAim =
      f.isPlayer &&
      f.stance === 'veldris' &&
      f.state !== 'death' &&
      f.state !== 'veldrisSkillE' &&
      (f.state === 'veldrisShoot' ||
        f.state === 'veldrisAirShoot' ||
        f.state === 'veldrisPierceShot' ||
        f.state === 'veldrisSkillQ' ||
        this.veldrisAimHoldTimer > 0);
    if (veldrisUsingIkAim) {
      rawTargetPose = applyAimIKToPose(rawTargetPose, this.veldrisAimAngle, f.facing, {
        arm: 'both',
        blend:
          f.state === 'veldrisShoot' ||
          f.state === 'veldrisAirShoot' ||
          f.state === 'veldrisPierceShot' ||
          f.state === 'veldrisSkillQ'
            ? 0.95
            : Math.min(0.85, this.veldrisAimHoldTimer / 0.25),
        reachFraction: 0.94,
        headTrackWeight: 0.34,
        torsoTrackWeight: 0.14,
      });
    }

    // 1c) Enader tactical pistol & Scouter rail-sniper aim tracking via 2-Bone IK!
    if (f.isPlayer && f.stance === 'enader' && f.state !== 'death') {
      const sniper = this.enader.sniperActive;
      rawTargetPose = applyAimIKToPose(rawTargetPose, this.enaderAimAngle, f.facing, {
        arm: sniper ? 'both' : 'right',
        blend: sniper ? 0.94 : 0.88,
        reachFraction: sniper ? 0.94 : 0.92,
        headTrackWeight: 0.34,
        torsoTrackWeight: 0.14,
      });
    }

    // 2) Huyiyang Q charge stance & explosive throw release track free-aim angle with 2-Bone IK!
    if (huyiyangChargingPose && !this.hideHuyiyangAimPreview()) {
      const chargePull = this.huyiyang.isHoldingCharge ? 0.65 + this.huyiyang.chargePower * 0.3 : 0.72;
      rawTargetPose = applyAimIKToPose(rawTargetPose, this.huyiyang.chargeAimAngle, f.facing, {
        arm: 'both',
        blend: 0.86,
        reachFraction: 0.94 - this.huyiyang.chargePower * 0.16,
        bendDir: 1,
        headTrackWeight: 0.42,
        torsoTrackWeight: 0.18 * chargePull,
      });
    } else if (f.isPlayer && f.stance === 'huyiyang' && f.state === 'huyiyangSkillQ') {
      const norm = f.stateDuration > 0 ? f.stateTime / f.stateDuration : 0;
      if (norm >= 0.26 && norm <= 0.76) {
        const whipBlend = norm < 0.56 ? (norm - 0.26) / 0.3 : Math.max(0, 1 - (norm - 0.56) / 0.2);
        rawTargetPose = applyAimIKToPose(rawTargetPose, this.huyiyangThrowAimAngle, f.facing, {
          arm: 'right',
          blend: whipBlend * 0.92,
          reachFraction: 0.98,
          headTrackWeight: 0.38,
          torsoTrackWeight: 0.16,
        });
      }
    }

    if (f.state !== 'dodge' && Math.abs(f.pose.torso) > Math.PI) {
      const wrapRad = (a: number): number => {
        let v = (a + Math.PI) % (Math.PI * 2);
        if (v < 0) v += Math.PI * 2;
        return v - Math.PI;
      };
      f.pose = {
        ...f.pose,
        torso: wrapRad(f.pose.torso),
        upperArmL: wrapRad(f.pose.upperArmL),
        upperArmR: wrapRad(f.pose.upperArmR),
        upperLegL: wrapRad(f.pose.upperLegL),
        upperLegR: wrapRad(f.pose.upperLegR),
      };
    }

    const targetPose =
      f.state === 'dodge' || f.state === 'death'
        ? rawTargetPose
        : applyOrganicMotion(rawTargetPose, f.vx, f.vy, f.landSquash, f.facing);
    const blendRate =
      f.state === 'dodge'
        ? 44
        : f.currentAttack || f.state === 'block' || f.state === 'hit'
        ? 25
        : 15;
    f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-blendRate * dt));
    const pose = f.state === 'kazetsuStormSlash' ? rotateKazetsuStormPose(f.pose, f.stateTime) : f.pose;
    f.joints = computeSkeleton(f.x, f.y, f.facing, pose, f.scale, {
      hasDualKatanas: f.hasDualKatanas,
      hasSingleDagger: f.hasSingleDagger || chindSwordDrawn,
      hasLongsword: f.hasLongsword,
      hasSingleKatana: f.stance === 'kazetsu',
      bladeLengthMult: f.isPlayer ? this.stats.bladeLengthMult : 0.94,
      bladeCurvature: f.isPlayer ? this.stats.bladeCurvature : 6.2,
    });

    this.updateScarf(f, dt);

    const emitTrail = Boolean(f.currentAttack) || f.state === 'dodge' || f.state === 'kazetsuStormSlash';
    const tridentSwing = f.state.startsWith('oceanorAttack') || f.state === 'oceanorAir1';
    if (tridentSwing || (emitTrail && f.joints.bladeVisibleR)) {
      f.bladeTrailR.push(tridentSwing ? oceanorTridentTip(f.joints, f.scale) : { ...f.joints.bladeTipR });
      if (f.bladeTrailR.length > 10) f.bladeTrailR.shift();
    } else if (f.bladeTrailR.length > 0) {
      f.bladeTrailR.shift();
    }

    if (emitTrail && f.joints.bladeVisibleL) {
      f.bladeTrailL.push({ x: f.joints.bladeTipL.x, y: f.joints.bladeTipL.y });
      if (f.bladeTrailL.length > 10) f.bladeTrailL.shift();
    } else if (f.bladeTrailL.length > 0) {
      f.bladeTrailL.shift();
    }

    if (showMovementVfx && (f.isPlayer || f.isBoss) && f.state !== 'death' && battleRandom() < dt * 11) {
      this.vfx.spawnEmber(
        f.x + (battleRandom() - 0.5) * 34,
        f.y - 12 - battleRandom() * 72,
        f.palette.outline
      );
    }

    if (f.stance === 'denrai' && (f.isPlayer || this.mode === 'duel')) {
      f.renderer.container.visible = !this.isDenraiHiddenFromViewer(f);
    }
    if (f.isPlayer && f.renderer.container.alpha !== 1) {
      f.renderer.container.alpha = 1;
    }
    if (draw || this.hitstopTimer > 0) {
      this.renderFighterFrame(f, renderState, chindSwordDrawn, isJuraenCannon, denraiUsingIkAim, veldrisUsingIkAim);
    }
  }

  private renderFighterFrame(
    f: Fighter, renderState = f.state,
    chindSwordDrawn = f.isPlayer && f.stance === 'chind' && this.sakuraPetals.length > 0,
    isJuraenCannon = f.isPlayer && f.stance === 'juraen' && this.juraen.form === 'cannon',
    denraiUsingIkAim = false,
    veldrisUsingIkAim = false,
  ): void {
    const progress = f.stateDuration > 0 ? Math.min(1, f.stateTime / f.stateDuration) : 0;
    const energyAura =
      f.state === 'skillQ' || f.state === 'airSkillQ'
        ? 1
        : f.isPlayer && this.energy >= this.maxEnergy
        ? 0.42
        : f.isBoss
        ? 0.35
        : 0;

    const jugglePhase =
      f.stance === 'alkone' && f.state === 'idle' ? (f.animClock * 0.78) % 1 : undefined;

    f.renderer.render(
      f.joints,
      f.x,
      this.aodawaFloorY(f.x),
      f.y,
      f.facing,
      f.palette,
      f.scale,
      {
        flashWhite: f.flashTimer > 0,
        invincible: f.invincibleTimer > 0 && f.state === 'dodge',
        isBlocking: f.state === 'block' || (f.isPlayer && this.combatFeel.isDeflectActive()),
        isStunned: f.state === 'stunned',
        isStaggered: f.staggerTimer > 0,
        playerDeflectPerfect: f.isPlayer && this.combatFeel.isPerfectWindow(),
        playerCounterCrit: f.isPlayer && this.combatFeel.counterCritTimer > 0,
        guardRatio: f.guardHp / Math.max(1, f.maxGuardHp),
        telegraph: f.telegraphTimer > 0 ? Math.min(1, f.telegraphTimer / Math.max(0.16, f.telegraphMax)) : 0,
        telegraphKind: f.telegraphKind,
        bladeTrailR: f.bladeTrailR,
        bladeTrailL: f.bladeTrailL,
        scarfNodes: f.scarfNodes.length >= 2 ? f.scarfNodes : undefined,
        hasCowboyHat: f.stance === 'denrai',
        hasRevolver: f.hasRevolver,
        gunSpinning: f.stance === 'denrai' && (f.state === 'idle' || f.state === 'denraiReload') && !(f.isPlayer && this.denraiAimHoldTimer > 0),
        revolverAngleOffset: f.state === 'denraiAirShoot' ? 0.55 : f.state === 'denraiHighNoon' && f.stateTime < f.stateDuration * 0.64 ? 0.65 : 0,
        revolverWorldAimAngle: denraiUsingIkAim ? this.denraiAimAngle : undefined,
        spineEntityId: f.isPlayer ? this.characterId : f.archetype,
        sonLamHero: isSonLam(f.stance) ? f.stance : undefined,
        sonLamAimAngle: f.stance === 'achiko' && isSonLamAction(f.state)
          ? (f.isPlayer ? this.sonLam : this.duelSonLam).getAimAngle(f) : undefined,
        weaponHero: f.stance,
        attackProgress: progress,
        boeshokoCharged: Boolean(f.boeshokoCharge),
        centoneHarmonicStacks: f.stance === 'centone' && f.isPlayer ? this.centone.harmonicStacks : 0,
        centonePylonActive: f.stance === 'centone' && f.isPlayer && this.centone.pylon !== null,
        fighterState: renderState,
        isStealthed: this.isDenraiStealthed(f),
        isPoisoned: f.poisonTimer > 0,
        hasBlackCloak: f.stance === 'chind',
        hasScabbard: f.stance === 'chind',
        scabbardEmpty: chindSwordDrawn,
        hasRectMask: f.stance === 'chind',
        hasLightArmor: f.stance === 'ronin',
        hasWindHeadband: f.stance === 'kazetsu',
        windPrimed:
          f.stance === 'kazetsu' &&
          (f.isPlayer ? this.kazetsu.isWindPrimed() : this.duelAi.isBuffActive('kazetsu')),
        hasPuppetThreads: f.stance === 'gnyx',
        gnyxStageActive:
          f.stance === 'gnyx' &&
          (f.isPlayer ? this.gnyx.isStageActive() : this.duelAi.isBuffActive('gnyx')),
        hasHollowScabbard: f.stance === 'mujinkafu',
        mujinkafuBladeFlash:
          f.stance === 'mujinkafu' &&
          Boolean(
            (f.currentAttack &&
              f.stateTime >= f.currentAttack.activeStart / f.attackSpeedScale &&
              f.stateTime <= (f.currentAttack.activeStart + 0.09) / f.attackSpeedScale) ||
              (!f.isPlayer && f.aiAnimTimer > 0 && f.stateTime < 0.14)
          ),
        mujinkafuDrawingQ: f.isPlayer && this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ,
        hasGunLance: f.stance === 'juraen',
        juraenForm:
          f.stance === 'juraen'
            ? f.isPlayer
              ? this.juraen.form
              : this.duelAi.juraenForm
            : undefined,
        juraenHasLance:
          f.stance === 'juraen'
            ? f.isPlayer
              ? this.juraen.hasLance
              : this.duelAi.juraenHasLance
            : undefined,
        juraenAmmo: f.stance === 'juraen' ? (f.isPlayer ? this.juraen.ammo : 4) : undefined,
        juraenHeat: f.stance === 'juraen' ? (f.isPlayer ? this.juraen.heat : 30) : undefined,
        juraenOverheated: f.stance === 'juraen' && f.isPlayer && this.juraen.overheatTimer > 0,
        juraenAimAngle:
          f.stance === 'juraen' &&
          (isJuraenCannon ||
            f.state === 'juraenCannonShot' ||
            f.state === 'juraenAirCannon' ||
            f.state === 'juraenThrowQ' ||
            f.state === 'juraenSkillEBlast' ||
            f.state === 'juraenSkillQ' ||
            f.state === 'juraenSkillQDash')
            ? f.state === 'juraenAirCannon'
              ? f.facing === 1
                ? 0.42
                : Math.PI - 0.42
              : f.facing === 1
              ? 0
              : Math.PI
            : undefined,
        hasLongsword: f.hasLongsword,
        hasMagicStaff: f.hasMagicStaff,
        staffAngle: f.isPlayer && f.state === 'aetherBeamE' ? this.aetherBeamAngle : undefined,
        staffPlanted:
          f.stance === 'aether' &&
          (f.state === 'aetherStormQ' && f.stateTime >= f.stateDuration * 0.36),
        hasMageHood: f.stance === 'aether',
        aetherShieldActive:
          f.stance === 'aether' &&
          (f.isPlayer ? this.aetherStormTimer > 0 : this.duelAi.isBuffActive('aether')),
        isSlowed: Boolean(f.slowTimer || f.aodawaSlamSlow || f.bossControlSlowTimer || f.aodawaWeaken),
        isElectrified: f.electrifiedTimer > 0 || (f.shockTimer ?? 0) > 0,
        isAtkDebuffed: Boolean(f.atkDebuffTimer || f.aodawaWeaken),
        isBurning: f.burnTimer > 0,
        enemyArchetype: !f.isPlayer && !f.isDummy ? f.archetype : undefined,
        enemyFrenzyActive:
          !f.isPlayer &&
          !f.isDummy &&
          f.hp / Math.max(1, f.maxHp) <= 0.5 &&
          (f.isBoss || f.archetype === 'berserker'),
        hasMechaGauntlets: f.stance === 'takayo',
        takayoRobotActive:
          f.stance === 'takayo' && (f.isPlayer ? this.takayo.isRobotActive() : this.duelAi.isBuffActive('takayo')),
        takayoRocketProgress: f.state === 'takayoRocketPunchE' ? f.stateTime / f.stateDuration : undefined,
        hasTrident: f.stance === 'oceanor',
        oceanorSharkActive:
          f.stance === 'oceanor' && (f.isPlayer ? this.oceanor.isSharkActive() : this.duelAi.isBuffActive('oceanor')),
        hasFirecrackerKit: f.stance === 'huyiyang',
        huyiyangTripleReady: f.isPlayer && this.characterId === 'huyiyang' && this.huyiyang.throwCount >= 2,
        huyiyangChargingQ:
          f.isPlayer &&
          this.characterId === 'huyiyang' &&
          (this.huyiyang.chargeStanceActive || this.huyiyang.isPendingThrowRelease()),
        huyiyangChargePower:
          f.isPlayer && this.characterId === 'huyiyang' ? this.huyiyang.chargePower : 0,
        huyiyangChargeAimAngle:
          f.isPlayer && this.characterId === 'huyiyang'
            ? this.huyiyang.chargeStanceActive && this.hideHuyiyangAimPreview()
              ? undefined
              : this.huyiyang.chargeStanceActive ? this.huyiyang.chargeAimAngle : this.huyiyangThrowAimAngle
            : undefined,
        hasNodachiParry: f.stance === 'kensei',
        kenseiDomainActive:
          f.stance === 'kensei' && (f.isPlayer ? this.kensei.isDomainActive() : this.duelAi.isBuffActive('kensei')),
        hasChronoClock: f.stance === 'chronos',
        chronosTimeStopActive:
          f.stance === 'chronos' && (f.isPlayer ? this.chronos.isTimeStopped() : this.duelAi.isBuffActive('chronos')),
        hasShadowKunai: f.stance === 'nagozae',
        hasDragonWineSword: f.stance === 'zhiming',
        zhimingSwordDrawn:
          f.stance === 'zhiming' &&
          (f.state === 'zhimingAttack1' ||
            f.state === 'zhimingAttack2' ||
            f.state === 'zhimingAttack3' ||
            f.state === 'zhimingAttack4' ||
            f.state === 'zhimingAir1' ||
            f.state === 'zhimingDragonQ'),
        zhimingDrunk: f.isPlayer && this.characterId === 'zhiming' && this.zhiming.isDrunk(),
        zhimingHangover: f.isPlayer && this.characterId === 'zhiming' && this.zhiming.isHangover(),
        zhimingDrinking: f.state === 'zhimingAirDrinkE',
        hasSwatShield: f.stance === 'tfuneon',
        tfuneonStance: f.stance === 'tfuneon' ? (f.isPlayer ? this.tfuneon.stance : 'melee') : undefined,
        tfuneonWeaponMode:
          f.stance === 'tfuneon'
            ? f.isPlayer
              ? this.tfuneon.smgActive || f.state === 'tfuneonSmgSprayQ'
                ? 'smg'
                : f.state === 'tfuneonShockE' || this.tfuneon.activeBaton === 'electric'
                ? 'electric_baton'
                : this.tfuneon.stance === 'melee' ||
                  f.state === 'tfuneonCloseCrushQ' ||
                  f.state === 'tfuneonAirHeadbashE' ||
                  f.state === 'tfuneonFortifyE'
                ? 'steel_baton'
                : 'rifle'
              : f.state === 'tfuneonSmgSprayQ'
              ? 'smg'
              : f.state === 'tfuneonShockE'
              ? 'electric_baton'
              : 'steel_baton'
            : undefined,
        tfuneonFortifying:
          f.stance === 'tfuneon' && (f.isPlayer ? this.tfuneon.isFortifying() : f.state === 'tfuneonFortifyE'),
        tfuneonEmpowered: f.stance === 'tfuneon' && f.isPlayer && this.tfuneon.empoweredTimer > 0,
        tfuneonSmgHeat: f.stance === 'tfuneon' && f.isPlayer ? this.tfuneon.smgHeat : 0,
        tfuneonAimAngle: f.stance === 'tfuneon' && f.isPlayer ? this.tfuneon.aimAngle : undefined,
        hasRailbow: f.stance === 'veldris',
        veldrisAimAngle:
          f.stance === 'veldris' && f.isPlayer && veldrisUsingIkAim ? this.veldrisAimAngle : undefined,
        veldrisEmpowered: f.stance === 'veldris' && f.isPlayer && this.veldris.isNextShotPierce(),
        veldrisShotCount: f.stance === 'veldris' && f.isPlayer ? this.veldris.shotCount : 0,
        hasKohanoGear: f.stance === 'kohano',
        hasEnaderGear: f.stance === 'enader',
        enaderSniperMode: f.stance === 'enader' && f.isPlayer && this.enader.sniperActive,
        enaderAimAngle: f.stance === 'enader' && f.isPlayer ? this.enaderAimAngle : undefined,
        hasTakiiroGear: f.stance === 'takiiro',
        takiiroSpatialActive: f.stance === 'takiiro' && f.isPlayer && this.takiiro.isSpatialRActive(),
        takiiroPulling: f.stance === 'takiiro' && f.isPlayer && this.takiiro.pullE !== null,
        takiiroUltActive: f.stance === 'takiiro' && f.isPlayer && this.takiiro.meteorQ !== null,
        aetherFlightAltitudeFrac:
          f.isPlayer && this.characterId === 'aether' && this.aetherStormTimer > 0
            ? Math.max(0, Math.min(1, (this.arena.groundY - f.y) / 360))
            : -1,
        hasDualRevolver:
          f.stance === 'denrai' &&
          f.state === 'denraiHighNoon' &&
          f.stateTime < f.stateDuration * 0.8, // Holsters 2nd revolver mid-backflip!
        aberrationActive: f.isPlayer && this.isChindAberration(),
        substituteActive: f.isPlayer && this.chindSubstituteTimer > 0,
        hatGlint:
          f.stance === 'denrai' &&
          (f.isPlayer ? this.denraiHatGlintTimer > 0 : this.duelAi.isBuffActive('denrai')),
        eyeCrossFlash: f.isPlayer ? Math.min(1, this.alkoneEyeFlashTimer / 0.36) : 0,
        hasBackwardsCap: f.stance === 'alkone',
        juggleDaggerPhase: jugglePhase,
        dmgResistActive:
          f.stance === 'ronin' &&
          (f.isPlayer ? this.roninDmgResistTimer > 0 : this.duelAi.isBuffActive('ronin')),
        bloodRageActive:
          f.stance === 'alkone' &&
          (f.isPlayer ? this.alkoneBloodRageTimer > 0 : this.duelAi.isBuffActive('alkone')),
        empoweredBlades:
          Boolean(f.currentAttack) ||
          energyAura > 0.3 ||
          (f.isPlayer && (this.alkonePrimedStabTimer > 0 || this.alkoneBloodRageTimer > 0)),
        vfxIntensity: f.isPlayer ? this.stats.vfxScale : 1,
        showRig: this.showRig,
        hpRatio: f.hp / f.maxHp,
        showHpBar: !f.isPlayer && f.state !== 'death' && !this.enemyTraits.shouldHideHpBar(f.id),
        isBoss: f.isBoss,
        energyAura,
        clock: this.clock,
      }
    );
  }

  /** Takayo Giant Robot Landing Earthquake (works on both Ground and Elevated Platforms!) */
  private triggerTakayoRobotLandingQuake(f: Fighter, landY: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, 18);
    this.vfx.spawnDust(f.x, landY, 0, 14);
    this.vfx.spawnAuraRing(f.x, landY - 6, 0xf97316, 245);
    sound.playTakayoGrabSlam();
    const quakeDmg = Math.round(24 * this.getEffectiveDamageMult());
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      if (Math.abs(e.x - f.x) <= 245 && Math.abs(e.y - landY) <= 135) {
        const pushDir: 1 | -1 = e.x >= f.x ? 1 : -1;
        if (!e.isBoss && !e.isDummy) {
          e.vy = -310;
          e.vx = pushDir * 150;
          e.currentAttack = null;
          e.pendingEnemyAttack = null;
          e.state = 'stunned';
          e.stateTime = 0;
          e.stunTimer = Math.max(e.stunTimer, 0.3);
        } else if (e.isBoss) {
          e.slowTimer = Math.max(e.slowTimer, 0.8);
        }
        this.applyNewHeroDirectDamage(e.id, quakeDmg, pushDir * 120, -180, e.isBoss ? 0 : 0.3, true, {
          isPhysical: true,
          tag: 'ĐỊA CHẤN ROBOT!',
        });
      }
    }
    this.pushEvent('takayo', 'ĐỊA CHẤN ROBOT — RUNG CHUYỂN & HẤT TUNG (0.3s CHOÁNG)!');
  }

  /** Ronin Q Ground/Platform Landing: 5m (~310px) 2.0s Stun + 3.0s 20% Damage Reduction! */
  private triggerRoninQLandingStun(f: Fighter): void {
    f.roninSlamTriggered = true;
    const vfxScale = this.stats.vfxScale;
    const impactY = f.y;
    this.roninDmgResistTimer = 3.0; // 20% Damage Resist for 3 seconds!

    sound.playUltimateBlast();
    this.vfx.spawnAirPillar(f.x, impactY, f.palette, vfxScale, true);
    this.vfx.spawnGroundExplosion(f.x, impactY, f.facing, f.palette, true, vfxScale);
    this.vfx.spawnAuraRing(f.x, impactY, 0xfef08a, 315); // Visual 5m stun ring!
    this.shakeIntensity = Math.max(this.shakeIntensity, 24);
    this.screenFlashColor = 0xffedd5;
    this.screenFlashAlpha = 0.32;
    this.targetZoom = 1;

    // Stun ALL enemies within 5m (~310px) for 2.0 seconds! (Boss gets slow + guard break)
    const stunRadius = 315;
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      if (Math.abs(e.x - f.x) <= stunRadius && Math.abs(e.y - impactY) <= 185) {
        if (!e.isBoss) {
          e.currentAttack = null;
          e.pendingEnemyAttack = null;
          e.telegraphTimer = 0;
          e.state = 'stunned';
          e.stateTime = 0;
          e.stunTimer = 2.0;
        } else {
          e.slowTimer = Math.max(e.slowTimer, 2.0);
        }
        e.guardHp = 0;
        e.blockCooldown = 2.5;
        this.applyDirectDamage(f, e, Math.round(40 * this.stats.damageMult), true, true);
        this.vfx.spawnFloatingText(e.x, e.y - 124 * e.scale, e.isBoss ? 'PHÁ GIÁP!' : 'STUNNED 2s!', 0xfef08a, 21);
      }
    }
    if (this.terrain.enabled) {
      this.terrain.damagePillarsInRadius(f.x, impactY - 30, 190, 90, this.buildTerrainCallbacks());
    }
    this.vfx.spawnFloatingText(f.x, f.y - 122, '20% DMG RESIST (3s)', 0xfbbf24, 18);
  }

  private triggerAerialLandingImpact(f: Fighter, spec: AttackSpec): void {
    f.plungeImpacted = true;
    const vfxScale = f.isPlayer ? this.stats.vfxScale : 1;
    const isSkill = spec.state === 'airSkillE';
    const impactY = f.y;

    this.vfx.spawnAirPillar(f.x, impactY, f.palette, vfxScale, false);
    this.vfx.spawnGroundExplosion(f.x, impactY, f.facing, f.palette, isSkill, vfxScale);
    sound.playHit(true);
    this.shakeIntensity = Math.max(this.shakeIntensity, isSkill ? 20 : 14);

    if (f.isPlayer && this.terrain.enabled) {
      this.terrain.damagePillarsInRadius(f.x, impactY - 30, isSkill ? 160 : 120, 65, this.buildTerrainCallbacks());
    }

    const targets = f.isPlayer ? this.targetableEnemies() : this.getEnemyAttackTargets();
    const slamRange = (isSkill ? 230 : 175) * vfxScale;
    for (const t of targets) {
      if (t.state === 'death' || f.hitTargets.has(t.id)) continue;
      if (Math.abs(t.x - f.x) <= slamRange && Math.abs(t.y - impactY) <= 135) {
        if (t.isPlayer && this.checkPlayerDefenseNegation(f, t)) continue;
        if (!t.isPlayer && (t.invincibleTimer > 0 || this.tryEnemyReactiveDodge(t, f, spec))) {
          f.hitTargets.add(t.id);
          continue;
        }
        f.hitTargets.add(t.id);
        this.resolveIncomingHit(f, t, spec);
        if (f.isPlayer && spec.state === 'mujinkafuAirPlunge' && !t.isPlayer) {
          this.mujinkafu.addMark(t.id, t.x, t.y, 1);
        }
      }
    }
  }

  private movePlayerDuringCast(f: Fighter, dt: number, turn: boolean): void {
    const move = this.getMoveInput();
    const grounded = this.isFighterGrounded(f);
    const speed = this.stats.moveSpeed * this.controlMoveMultiplier(f) * (grounded ? 1 : 0.92);
    f.vx += (move * speed - f.vx) * Math.min(1, dt * (grounded ? 18 : 10));
    if (move && turn) f.facing = move;
  }

  private updateAttackState(f: Fighter, dt: number): void {
    const spec = f.currentAttack!;
    if (f.isPlayer && spec.state === 'chronosTimeStopQ') {
      this.movePlayerDuringCast(f, dt, true);
      if (f.stateTime >= f.stateDuration) {
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }
    if (f.isPlayer && spec.state === 'aodawaAimQ') {
      this.movePlayerDuringCast(f, dt, true);
      if (f.stateTime >= f.stateDuration) this.cancelAodawaAim();
      return;
    }
    if (f.isPlayer && this.phase === 'playing' && spec.state === 'aodawaSkillQ') {
      this.movePlayerDuringCast(f, dt, false);
      if (f.stateTime >= f.stateDuration) {
        if (f.aodawaColumnsLeft) {
          const vx = f.vx;
          this.beginAttack(f, { ...PLAYER_ATTACKS.aodawaAimQ, duration: AODAWA_Q.aimSeconds - f.stateTime });
          f.vx = vx;
        } else {
          f.currentAttack = null;
          f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
        }
      }
      return;
    }
    if (f.isPlayer && spec.state === 'achikoAimQ') {
      f.vx *= Math.pow(0.75, dt * 60);
      const aim = this.achikoAimPoint();
      if (Math.abs(aim.x - f.x) > 3) f.facing = aim.x > f.x ? 1 : -1;
      this.sonLam.prepare(aim);
      if (f.stateTime >= f.stateDuration) this.releaseAchikoQ(aim);
      return;
    }
    const s = f.attackSpeedScale;
    const activeStart = spec.activeStart / s;
    const activeEnd = spec.activeEnd / s;
    const cancelAfter = spec.cancelAfter / s;
    if (spec.state === 'aodawaSkillE' && f.aodawaLeap) {
      const leap = f.aodawaLeap;
      if (leap.trackAim && !leap.blocked && f.stateTime < activeStart * 0.38) {
        leap.to.x = this.aodawaLeapDestination(leap.from.x, f.facing, this.getMouseWorldPos().x, leap.range);
      }
      leap.to.y = this.aodawaLandingY(leap.to.x, leap.from.y);
      const next = aodawaLeapPoint(leap.from, leap.to, f.stateTime / activeStart);
      const nextX = leap.blocked ? f.x : next.x;
      const clearX = this.limitAodawaMovement(f.x, nextX, Math.min(f.y, next.y));
      if (clearX !== nextX) {
        leap.blocked = true;
        leap.to.x = clearX;
      }
      f.x = clearX;
      f.y = Math.max(MIN_AIR_Y, next.y);
      f.vx = 0;
      f.vy = 0;
      if (f.stateTime >= activeStart) {
        f.y = this.aodawaLandingY(f.x, leap.from.y);
        f.aodawaLeap = undefined;
      }
    } else if (spec.state === 'aodawaSkillQ' && !f.slashSpawned) {
      const surfaceY = this.aodawaLandingY(f.x, f.y);
      if (f.stateTime >= activeStart) {
        f.y = surfaceY;
        f.vy = 0;
      } else if (surfaceY > f.y) {
        f.vy = (surfaceY - f.y) / Math.max(dt, activeStart - f.stateTime);
      }
    }
    const vfxScale = f.isPlayer ? this.stats.vfxScale : 1;

    // --- RONIN REWORKED Q KINEMATICS (Power 8/9: +40% Wide Map, 7s Hover Manual Cursor Aim, 90% CD Refund if Unfired!) ---
    if (spec.state === 'skillQ' || spec.state === 'airSkillQ') {
      const hoverY = this.arena.groundY - 268;
      if (f.isPlayer && this.characterId === 'ronin') {
        if (!f.roninSwordsSummoned && f.stateTime >= 0.08) {
          f.roninSwordsSummoned = true;
          this.summonRoninTenSwords(f);
        }
        if (!this.roninQSwordsFired && this.roninAimingQTimer > 0) {
          f.y += (hoverY - f.y) * Math.min(1, dt * 8.5);
          f.vy = 0;
          f.vx *= 0.85;
          if (this.hasMousePos && this.phase === 'playing') {
            const mw = this.getMouseWorldPos();
            if (Math.abs(mw.x - f.x) > 10) f.facing = mw.x >= f.x ? 1 : -1;
          }
          // Hold dramatic mid-air pointing pose cleanly
          f.stateTime = Math.min(f.stateTime, 0.56);
          this.roninAimingQTimer = Math.max(0, this.roninAimingQTimer - dt);
          if (this.phase === 'lobby' && this.roninAimingQTimer <= 6.15) {
            this.fireRoninAimedSwords({ x: LOBBY_DUMMY_X, y: this.arena.groundY - 48 });
          } else if (this.roninAimingQTimer <= 0 && !this.roninQSwordsFired) {
            // 7s expired without firing -> Swords dissipate, plunge to ground explosion & REFUND 90% Q CD!
            this.flyingSwords = [];
            f.vy = 1480;
            f.vx = 0;
            if (this.phase === 'playing') {
              this.skillQCooldown = Math.max(0.5, this.skillQCooldown * 0.1);
            }
            this.vfx.spawnFloatingText(f.x, f.y - 128, 'KHÔNG BẮN KIẾM — HOÀN 90% CD Q!', 0x4ade80, 21);
            this.pushEvent('ultimate', 'KHÔNG BẮN 15 KIẾM — ĐÁP ĐẤT BÙNG NỔ & HOÀN 90% CD Q!');
          }
          return;
        }
        if (this.roninQSwordsFired && this.roninQPostFireTimer > 0) {
          f.y += (hoverY - f.y) * Math.min(1, dt * 8.5);
          f.vy = 0;
          f.vx *= 0.85;
          this.roninQPostFireTimer = Math.max(0, this.roninQPostFireTimer - dt);
          return;
        }
        // Plunge rapidly down to trigger ground landing explosion!
        if (!f.roninSlamTriggered) {
          f.vy = 1480;
          f.vx = 0;
          f.afterimageTimer += dt;
          if (f.afterimageTimer >= 0.03) {
            f.afterimageTimer = 0;
            this.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
          }
          if (this.isFighterGrounded(f)) {
            this.triggerRoninQLandingStun(f);
            this.targetZoom = 1;
            this.stopEndedAttackAudio(f, spec);
            f.currentAttack = null;
            f.state = 'idle';
          }
          return;
        }
        this.targetZoom = 1;
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
        return;
      }

      // Non-player (e.g. Duel AI) fallback Ronin Q kinematics
      const norm = f.stateTime / Math.max(0.01, f.stateDuration);
      if (norm < 0.68) {
        f.y += (hoverY - f.y) * Math.min(1, dt * 8.5);
        f.vy = 0;
        f.vx *= 0.85;
        if (!f.roninSwordsSummoned && norm >= 0.08) {
          f.roninSwordsSummoned = true;
          this.summonRoninTenSwords(f);
        }
      } else if (!f.roninSlamTriggered) {
        f.vy = 1480;
        f.vx = 0;
        f.afterimageTimer += dt;
        if (f.afterimageTimer >= 0.03) {
          f.afterimageTimer = 0;
          this.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
        }
      }
      if (f.stateTime >= f.stateDuration) {
        if (!f.roninSlamTriggered) this.triggerRoninQLandingStun(f);
        this.targetZoom = 1;
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    // --- CHIND E AIM (handled by real-time chindAimTimer) & FIRE E & GRAB THROW ---
    if (spec.state === 'chindAimE') {
      f.vx *= Math.pow(0.84, dt * 60);
      return;
    }

    if (spec.state === 'chindFireE') {
      f.vx *= Math.pow(0.85, dt * 60);
      if (f.stateTime >= f.stateDuration) {
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    if (spec.state === 'chindGrabThrow') {
      f.vx *= Math.pow(0.84, dt * 60);
      const norm = f.stateTime / Math.max(0.01, f.stateDuration);
      if (norm >= 0.56 && this.chindGrabbedEnemy) {
        // RELEASE & HURL ENEMY VIOLENTLY FORWARD!
        const thrown = this.chindGrabbedEnemy;
        this.chindGrabbedEnemy = null;
        thrown.state = 'thrown';
        thrown.stateTime = 0;
        thrown.vx = f.facing * 980;
        thrown.vy = -170;
        sound.playGrabThrow();
        this.vfx.spawnSlash(f.x + f.facing * 24, f.y - 68, f.facing, 108, -1.2, 0.8, f.palette, 'arc', 1);
        this.applyDirectDamage(f, thrown, Math.round(30 * this.getEffectiveDamageMult()), true, true);
        this.shakeIntensity = Math.max(this.shakeIntensity, 14);
      }
      if (f.stateTime >= f.stateDuration) {
        if (this.chindGrabbedEnemy) {
          this.chindGrabbedEnemy.state = 'fall';
          this.chindGrabbedEnemy = null;
        }
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    // --- AETHER BASIC POUCH THROW, 180° SWEEPING LIGHTNING BEAM (E), & 7s STORM SLAM (Q) ---
    if (spec.state === 'aetherThrow' || spec.state === 'aetherAirThrow') {
      f.vx *= Math.pow(0.86, dt * 60);
      if (!f.aetherPouchThrown && f.stateTime >= activeStart) {
        f.aetherPouchThrown = true;
        this.spawnAetherMagicPouch(f, spec.state === 'aetherAirThrow');
      }
      if (f.stateTime >= f.stateDuration) {
        const cd = spec.recoveryCooldown * this.getEffectiveCooldownMult();
        this.attackCooldown = Math.max(this.attackCooldown, cd);
        this.attackMaxCooldown = cd;
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    if (spec.state === 'aetherBeamE') {
      f.vx *= Math.pow(0.82, dt * 60);
      const beamOriginX = f.joints.handR.x + Math.cos(this.aetherBeamAngle) * 58;
      const beamOriginY = f.joints.handR.y + Math.sin(this.aetherBeamAngle) * 58;
      const beamLen = 460;

      // Manual FULL 360° lightning circle sweep!
      // Hold LEFT MOUSE BUTTON (LMB) and rotate freely 360° around Aether (~1.35 rad/s, 5.8s completes a full circle!)
      const maxTurnSpeed = 1.35;
      if (this.phase === 'playing') {
        if (this.leftMouseDown && this.hasMousePos) {
          const m = this.getMouseWorldPos();
          const desired = Math.atan2(m.y - (f.y - 52), m.x - f.x);
          let diff = desired - this.aetherBeamAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const step = Math.max(-maxTurnSpeed * dt, Math.min(maxTurnSpeed * dt, diff));
          this.aetherBeamAngle += step;
        }
      } else {
        // Lobby preview only: smooth demonstration of the full 360° circle!
        const sweepT = Math.min(1, f.stateTime / Math.max(0.01, f.stateDuration));
        this.aetherBeamAngle = (f.facing === 1 ? 0 : Math.PI) - sweepT * Math.PI * 2;
      }

      // Sustained high Magic Damage tick every 0.22s (+15% Magic Pen + 40% Slow for 2.0s!)
      this.aetherBeamTickAcc += dt;
      if (this.aetherBeamTickAcc >= 0.22 && f.stateTime >= activeStart) {
        this.aetherBeamTickAcc = 0;
        const dx = Math.cos(this.aetherBeamAngle);
        const dy = Math.sin(this.aetherBeamAngle);
        let hitAny = false;
        const tickDmg = Math.round(21 * this.getEffectiveDamageMult());
        for (const e of this.targetableEnemies()) {
          if (e.state === 'death') continue;
          const ex = e.x;
          const ey = e.y - 48 * e.scale;
          const t = Math.max(0, Math.min(beamLen, (ex - beamOriginX) * dx + (ey - beamOriginY) * dy));
          const cx = beamOriginX + dx * t;
          const cy = beamOriginY + dy * t;
          if (Math.hypot(ex - cx, ey - cy) <= 56) {
            hitAny = true;
            this.aetherBeamHitIds.add(e.id);
            e.slowTimer = Math.max(e.slowTimer, 2.0); // 40% Slow for 2.0 seconds!
            this.applyMagicDamage(f, e, tickDmg, false, true, 0.15);
          }
        }
        if (hitAny) {
          this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
        }
      }

      // Final 110% Burst Shockwave at beam end (+15% Magic Pen!)
      if (!this.aetherBeamBurstDone && f.stateTime >= f.stateDuration - 0.14) {
        this.aetherBeamBurstDone = true;
        const dx = Math.cos(this.aetherBeamAngle);
        const dy = Math.sin(this.aetherBeamAngle);
        const endX = beamOriginX + dx * beamLen;
        const endY = beamOriginY + dy * beamLen;
        this.vfx.spawnAuraRing(endX, endY, 0x38bdf8, 150);
        sound.playThunderStrike();
        this.shakeIntensity = Math.max(this.shakeIntensity, 15);
        const burstDmg = Math.round(52 * 1.1 * this.getEffectiveDamageMult()); // 110% Burst!
        for (const e of this.targetableEnemies()) {
          if (e.state === 'death') continue;
          const ex = e.x;
          const ey = e.y - 48 * e.scale;
          const t = Math.max(0, Math.min(beamLen, (ex - beamOriginX) * dx + (ey - beamOriginY) * dy));
          const cx = beamOriginX + dx * t;
          const cy = beamOriginY + dy * t;
          // Only burst enemies ACTUALLY inside the lightning beam path (never lock/pull enemies outside!)
          if (Math.hypot(ex - cx, ey - cy) <= 78) {
            e.slowTimer = Math.max(e.slowTimer, 2.0);
            this.applyMagicDamage(f, e, burstDmg, true, false, 0.15, 'BÙNG NỔ 110%!');
          }
        }
      }

      if (f.stateTime >= f.stateDuration) {
        this.aetherBeamTimer = 0;
        sound.stopChannel('channel_loop', 0.12);
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    if (spec.state === 'aetherStormQ') {
      f.vx *= Math.pow(0.8, dt * 60);
      const norm = f.stateTime / Math.max(0.01, f.stateDuration);
      if (!f.aetherStaffSlammed && norm >= 0.36) {
        f.aetherStaffSlammed = true;
        this.aetherStormTimer = 7.0; // Full 7 seconds of Mid-Air Flight (W/S) + Impenetrable Dome + Storm Clouds!
        this.aetherStormStrikeAcc = 0.44;
        // Lift Aether smoothly into mid-air flight immediately after slamming staff!
        f.y = Math.max(MIN_AIR_Y + 60, this.arena.groundY - 145);
        f.vy = -120;
        sound.playStaffSlam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 28);
        this.screenFlashColor = 0xe0f2fe;
        this.screenFlashAlpha = 0.38;
        this.vfx.spawnAirPillar(f.x, this.arena.groundY, f.palette, this.stats.vfxScale * 1.25, true);
        this.vfx.spawnGroundExplosion(f.x, this.arena.groundY, f.facing, f.palette, true, this.stats.vfxScale);
        this.vfx.spawnAuraRing(f.x, this.arena.groundY - 6, 0x38bdf8, 280);
        // Knock back & damage nearby enemies on ground slam!
        for (const e of this.targetableEnemies()) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - f.x) <= 230) {
            const dir: 1 | -1 = e.x >= f.x ? 1 : -1;
            e.vx = dir * 480;
            e.vy = -210;
            this.applyMagicDamage(f, e, Math.round(36 * this.getEffectiveDamageMult()), true, false, 0);
          }
        }
      }
      if (f.stateTime >= f.stateDuration) {
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    // --- ALKONE E THROW ---
    if (spec.state === 'alkoneThrowE') {
      f.vx *= 0.84;
      if (!f.alkoneDaggerThrown && f.stateTime >= activeStart) {
        f.alkoneDaggerThrown = true;
        this.spawnAlkoneThrownDagger(f);
      }
      if (f.stateTime >= f.stateDuration) {
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    // --- DENRAI SHOOT / AIR SHOOT ---
    if (spec.state === 'denraiShoot' || spec.state === 'denraiAirShoot') {
      f.vx *= Math.pow(0.86, dt * 60);
      if (!f.denraiShotFired && f.stateTime >= activeStart) {
        f.denraiShotFired = true;
        this.fireDenraiShot(f, spec.state === 'denraiAirShoot');
      }
      if (f.stateTime >= f.stateDuration) {
        const cd = spec.recoveryCooldown * this.stats.cooldownMult;
        this.attackCooldown = Math.max(this.attackCooldown, cd);
        this.attackMaxCooldown = cd;
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    // --- DENRAI E: TOSS COIN + STEALTH ---
    if (spec.state === 'denraiTossCoin') {
      f.vx *= Math.pow(0.86, dt * 60);
      if (!f.denraiCoinTossed && f.stateTime >= activeStart) {
        f.denraiCoinTossed = true;
        this.spawnDenraiCoin(f);
      }
      if (f.stateTime >= f.stateDuration) {
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    if (spec.state === 'takayoRocketPunchE') {
      this.updateTakayoRocketPunch(f, spec, dt, activeStart, activeEnd);
      return;
    }
    if (spec.state === 'juraenLeapDive' && !f.slashSpawned && f.stateTime >= f.stateDuration * 0.62) {
      f.slashSpawned = true;
      this.vfx.spawnSlash(f.x + f.facing * 15, f.y - 61, f.facing, 128, -1.76, 1.27, f.palette, 'dive', this.stats.vfxScale);
      sound.playJuraenLance(true);
    }

    // --- TFUNEON SWAT STATES: SMG Spray Q, Deep Shield Fortify E, Air Headbash E, Close Crush Q, Rifle Shot ---
    if (spec.state === 'tfuneonSmgSprayQ') {
      const move = this.phase === 'playing' ? this.getMoveInput() : 0;
      const smgSpd = this.stats.moveSpeed * 0.84;
      if (move !== 0) {
        f.vx += (move * smgSpd - f.vx) * Math.min(1, dt * 14);
      } else {
        f.vx *= Math.pow(0.8, dt * 60);
      }
      if (this.hasMousePos && this.phase === 'playing') {
        const mw = this.getMouseWorldPos();
        if (Math.abs(mw.x - f.x) > 10) f.facing = mw.x >= f.x ? 1 : -1;
      }
      if (!this.tfuneon.smgActive) {
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    if (spec.state === 'tfuneonFortifyE') {
      const move = this.phase === 'playing' ? this.getMoveInput() : 0;
      const crawlSpd = this.stats.moveSpeed * 0.32;
      if (move !== 0) {
        f.vx += (move * crawlSpd - f.vx) * Math.min(1, dt * 12);
      } else {
        f.vx *= Math.pow(0.75, dt * 60);
      }
      if (!this.tfuneon.isFortifying()) {
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    if (
      spec.state === 'tfuneonAirHeadbashE' ||
      spec.state === 'tfuneonCloseCrushQ' ||
      spec.state === 'tfuneonShockE' ||
      spec.state === 'tfuneonRifleShot' ||
      spec.state === 'tfuneonAirRifle' ||
      spec.state === 'veldrisShoot' ||
      spec.state === 'veldrisAirShoot' ||
      spec.state === 'veldrisPierceShot' ||
      spec.state === 'veldrisSkillE' ||
      spec.state === 'veldrisSkillQ' ||
      spec.state === 'enaderPistol' ||
      spec.state === 'enaderAirPistol' ||
      spec.state === 'enaderCityE' ||
      spec.state === 'enaderSniperQ' ||
      spec.state === 'enaderSniperFire' ||
      spec.state === 'kohanoEscapeR' ||
      spec.state === 'kohanoBlinkF' ||
      spec.state === 'kohanoUltQ' ||
      spec.state === 'takiiroBeam' ||
      spec.state === 'takiiroAirBeam' ||
      spec.state === 'takiiroPullE' ||
      spec.state === 'takiiroSpatialR' ||
      spec.state === 'takiiroSphereSlam' ||
      spec.state === 'takiiroMeteorQ'
    ) {
      if (spec.state !== 'veldrisSkillE' && spec.state !== 'kohanoEscapeR') {
        f.vx *= Math.pow(0.84, dt * 60);
      }
      const done =
        spec.state === 'tfuneonAirHeadbashE' || spec.state === 'tfuneonCloseCrushQ'
          ? f.stateTime >= f.stateDuration && !this.tfuneon.isBusy()
          : f.stateTime >= f.stateDuration;
      if (done) {
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    // --- DENRAI Q: DUAL HIGH NOON (Farther Back-Leap + 12 Alternating Dual-Gun Shots + Backflip Holstering 1 Gun!) ---
    if (spec.state === 'denraiHighNoon') {
      f.vx *= Math.pow(0.972, dt * 60);
      const norm = f.stateTime / Math.max(0.01, f.stateDuration);
      if (norm >= 0.16 && f.denraiHighNoonShotsFired < DENRAI_Q.shots) {
        const shotWindow = (norm - 0.16) / 0.56;
        const expectedShots = Math.min(DENRAI_Q.shots, Math.floor(shotWindow * DENRAI_Q.shots) + 1);
        while (f.denraiHighNoonShotsFired < expectedShots) {
          const idx = f.denraiHighNoonShotsFired;
          f.denraiHighNoonShotsFired++;
          if (idx === 0) {
            this.screenFlashColor = 0xfef3c7;
            this.screenFlashAlpha = 0.34;
            this.targetCamTilt = f.facing * 0.13;
          }
          sound.playGunshot(idx % 2 === 0);
          this.shakeIntensity = Math.max(this.shakeIntensity, 13);

          const point = f.denraiHighNoonPoint;
          if (!point) continue;
          const path = this.getDenraiHighNoonPath(f, point, idx % 2 === 0);
          this.vfx.spawnBlinkBeam(path.from.x, path.from.y, path.to.x, path.to.y,
            idx % 2 === 0 ? 0xf59e0b : 0xfbbf24, 0xfef9c3);
          const targets = f.isPlayer ? this.targetableEnemies() : this.getEnemyAttackTargets();
          for (const target of targets) {
            if (target.hp <= 0 || target.killed || target.state === 'death') continue;
            if (!this.highNoonHits(target, path)) continue;
            if (target.isPlayer ? this.checkPlayerDefenseNegation(f, target) : target.invincibleTimer > 0) continue;
            if (!target.isPlayer && idx === 0 && this.tryEnemyReactiveDodge(target, f, spec)) continue;
            if (f.isPlayer) this.applyDirectDamage(f, target, Math.round(spec.damage * this.stats.damageMult), true, true);
            else this.applyHit(f, target, { ...spec, damage: DENRAI_Q.botShotDamage, heavy: false, knockbackX: 0, knockbackY: 0 }, false);
          }
        }
      }
      if (norm >= 0.72 && norm < 0.76 && !f.denraiCoinTossed) {
        // Trigger crisp backflip hop & holster flourish!
        f.denraiCoinTossed = true;
        f.vy = Math.min(f.vy, -240);
        f.vx = -f.facing * 320;
        this.targetCamTilt = 0;
        sound.playDash(true);
        if (this.showFighterMovementVfx(f)) {
          this.vfx.spawnAfterimage(f.joints, 0xf59e0b, f.scale);
          this.vfx.spawnFloatingText(f.x, f.y - 108, 'LỘN NGƯỢC CẤT SÚNG!', 0xfef08a, 17);
        }
      }
      if (norm >= 0.88) {
        this.targetCamTilt = 0;
      }
      if (f.stateTime >= f.stateDuration) {
        f.denraiHighNoonPoint = undefined;
        if (f.isPlayer) this.targetCamTilt = 0;
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
    }

    // Standard / Skill kinematics
    if (spec.state === 'skillE') {
      if (f.stateTime >= 0.1 / s && f.stateTime <= 0.36 / s) {
        f.vx = f.facing * spec.lungeSpeed;
        f.vy = 0;
        f.afterimageTimer += dt;
        if (f.afterimageTimer >= 0.032) {
          f.afterimageTimer = 0;
          this.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
        }
      } else {
        f.vx *= Math.pow(0.75, dt * 60);
      }
    } else if (spec.state === 'airSkillE') {
      if (f.stateTime >= 0.13 / s && !f.plungeImpacted) {
        f.vx = f.facing * spec.lungeSpeed;
        f.vy = spec.plungeSpeed ?? 960;
        f.afterimageTimer += dt;
        if (f.afterimageTimer >= 0.03) {
          f.afterimageTimer = 0;
          this.vfx.spawnAfterimage(f.joints, f.palette.slashMid, f.scale);
        }
      } else {
        f.vx *= Math.pow(0.76, dt * 60);
      }
    } else if (spec.state === 'airAttack2') {
      if (f.stateTime >= 0.12 / s && !f.plungeImpacted) {
        f.vy = spec.plungeSpeed ?? 1080;
        f.vx = f.facing * 200;
        f.afterimageTimer += dt;
        if (f.afterimageTimer >= 0.036) {
          f.afterimageTimer = 0;
          this.vfx.spawnAfterimage(f.joints, f.palette.outline, f.scale);
        }
      } else {
        f.vx *= Math.pow(0.76, dt * 60);
      }
    } else if (
      spec.state === 'attack4' ||
      spec.state === 'lungeSlash' ||
      spec.state.startsWith('alkone')
    ) {
      f.vx *= Math.pow(0.88, dt * 60);
      f.afterimageTimer += dt;
      if (f.afterimageTimer >= 0.038) {
        f.afterimageTimer = 0;
        this.vfx.spawnAfterimage(f.joints, f.palette.outline, f.scale);
      }
    } else {
      f.vx *= Math.pow(0.86, dt * 60);
    }

    // Spawn VFX
    const spawnAttackFx = !f.slashSpawned && f.stateTime >= activeStart;
    if (spawnAttackFx) {
      f.slashSpawned = true;
      if (!f.isPlayer && spec.state === 'enemyVoidArrow') {
        const from = { x: f.joints.handL.x + f.facing * 14, y: f.joints.handL.y };
        this.hazards.spawnVoidArrow(f.id, from, {
          x: from.x + f.facing * Math.max(100, (this.player.x + this.player.vx * 0.14 - from.x) * f.facing),
          y: this.player.y - 48,
        }, spec.damage);
      }
      if (f.stance === 'moutte' && isSonLamAction(spec.state)) {
        this.activateMoutte(f, spec.state);
      } else if (isSonLamAction(spec.state)) {
        if (f.isPlayer) this.sonLam.activate(spec.state, this.buildSonLamContext());
        else if (this.mode === 'duel') this.duelSonLam.activate(spec.state, this.buildDuelSonLamContext(f));
        if (spec.state === 'aodawaSkillE' || spec.state === 'aodawaSkillQ') {
          const slam = spec.state === 'aodawaSkillE';
          const x = f.x + f.facing * (slam ? 52 : 38);
          this.shakeIntensity = Math.max(this.shakeIntensity, slam ? 11 : 15);
          this.vfx.spawnDust(x, f.y, f.facing, slam ? 14 : 11);
          this.vfx.spawnImpactFlareAsset(x, f.y - 8, f.palette.slashCore, 0.34 * this.stats.vfxScale);
          sound.playStaffSlam();
          if (slam) {
            this.vfx.spawnGroundExplosion(x, f.y, f.facing, f.palette, false, this.stats.vfxScale);
          }
        }
        if (spec.state === 'achikoSkillQ') {
          this.screenFlashColor = 0xffdf92;
          this.screenFlashAlpha = 0.19;
          this.shakeIntensity = Math.max(this.shakeIntensity, 9);
          for (let i = 0; i < 12; i++) this.vfx.spawnEmber(f.x, f.y - 49, f.palette.slashCore);
        }
      }
    }

    const reachMult = f.isPlayer ? (0.88 + this.stats.vfxScale * 0.12) * this.stats.reachMult : 1;
    const robotPunch = spec.state.startsWith('takayoAttack') &&
      (f.isPlayer ? this.takayo.isRobotActive() : this.duelAi.newHeroes.isTakayoRobot());
    if (spawnAttackFx && f.stance === 'centone') {
      const muzzleX = f.x + f.facing * 52 * f.scale;
      const muzzleY = f.y - 48 * f.scale;
      const shotReach = Math.max(80, spec.slashRadius * reachMult - 36 * f.scale);
      if (spec.slashRadius > 0) {
        this.vfx.spawnSonicShot(
          muzzleX,
          muzzleY,
          f.facing,
          shotReach,
          f.palette,
          vfxScale,
          spec.heavy,
          spec.state === 'centoneSkillQ'
        );
        if (f.isPlayer) {
          const echo = this.centone.triggerBeamEchoIfCrossed(
            muzzleX,
            muzzleX + f.facing * shotReach,
            spec.state === 'centoneSkillQ',
            this.stats.heroLevel
          );
          if (echo.echoed) {
            this.triggerCentonePylonBlast(
              echo.x,
              echo.y,
              echo.superOverdrive ? CENTONE_CONFIG.pylonDetonateRadius * 1.15 : CENTONE_CONFIG.pylonEchoRadius,
              echo.superOverdrive
                ? CENTONE_CONFIG.lv5SuperOverdriveMult
                : CENTONE_CONFIG.pylonEchoDmgScale * this.centone.getEchoDmgMult(this.stats.heroLevel),
              false,
              echo.superOverdrive
            );
          }
        }
      }
    } else if (spawnAttackFx && f.stance === 'takiiro') {
      const fistStyle =
        spec.state === 'takiiroFist3'
          ? 'fist3'
          : spec.state === 'takiiroFist2'
          ? 'fist2'
          : spec.state === 'takiiroAirFist'
          ? 'air'
          : spec.state === 'takiiroFist1'
          ? 'fist1'
          : null;
      if (fistStyle) {
        this.takiiro.spawnSpatialFistVfx(
          f.x + f.facing * 36 * f.scale,
          f.y - 50 * f.scale,
          f.facing,
          fistStyle,
          vfxScale
        );
        if (fistStyle === 'fist3') {
          this.vfx.spawnAuraRing(f.x + f.facing * 52 * f.scale, f.y - 14, 0x4ade80, 124 * vfxScale);
        }
      }
    } else if (spawnAttackFx && robotPunch) {
      const fists = spec.state === 'takayoAttack4' ? [f.joints.handL, f.joints.handR]
        : [spec.state === 'takayoAttack2' ? f.joints.handL : f.joints.handR];
      for (const fist of fists) {
        this.vfx.spawnAuraRing(fist.x + f.facing * 12, fist.y, 0x7dd3fc, 36 * f.scale);
        this.vfx.spawnEmber(fist.x, fist.y, f.palette.slashCore);
      }
    } else if (spawnAttackFx && spec.state !== 'enemyVoidArrow' && (!isSonLamAction(spec.state) || spec.slashRadius > 0)) {
      const sx = f.x + f.facing * (spec.offsetX * 0.45);
      const sy = f.y - 52 * f.scale;

      switch (spec.slashStyle) {
        case 'spinDual': {
          this.vfx.spawnSlash(f.x, sy, f.facing, spec.slashRadius, -1.35, 1.35, f.palette, 'arc', vfxScale);
          this.vfx.spawnSlash(f.x, sy, (f.facing * -1) as 1 | -1, spec.slashRadius * 0.96, -1.35, 1.35, f.palette, 'arc', vfxScale);
          this.vfx.spawnAuraRing(f.x, f.y - 10, f.palette.slashMid, 120 * vfxScale);
          break;
        }
        case 'lungeDual': {
          this.vfx.spawnSlash(sx, sy - 6, f.facing, spec.slashRadius, -0.5, 0.5, f.palette, 'pierce', vfxScale * 0.85);
          this.vfx.spawnSlash(sx, sy + 6, f.facing, spec.slashRadius * 0.9, -0.85, 0.85, f.palette, 'arc', vfxScale);
          break;
        }
        case 'xFinisher': {
          this.vfx.spawnXSlash(sx, sy, f.facing, spec.slashRadius, f.palette, vfxScale, false);
          this.vfx.spawnGroundExplosion(f.x, this.arena.groundY, f.facing, f.palette, false, vfxScale);
          break;
        }
        case 'airSpin': {
          this.vfx.spawnAerialVortex(f.x, sy, f.palette, vfxScale);
          this.vfx.spawnSlash(f.x, sy, f.facing, spec.slashRadius, -1.75, 1.65, f.palette, 'arc', vfxScale);
          this.vfx.spawnSlash(f.x, sy, (f.facing * -1) as 1 | -1, spec.slashRadius * 0.9, -1.5, 1.5, f.palette, 'arc', vfxScale);
          break;
        }
        case 'airPlunge': {
          this.vfx.spawnAerialVortex(f.x, sy, f.palette, vfxScale);
          this.vfx.spawnSlash(f.x, sy, f.facing, spec.slashRadius, -1.6, 1.45, f.palette, 'arc', vfxScale);
          break;
        }
        case 'pierce': {
          this.vfx.spawnSlash(sx, sy, f.facing, spec.slashRadius, -0.5, 0.5, f.palette, 'pierce', vfxScale);
          break;
        }
        case 'airDive': {
          this.vfx.spawnSlash(sx, sy, f.facing, spec.slashRadius, -0.4, 0.8, f.palette, 'dive', vfxScale);
          break;
        }
        default: {
          this.vfx.spawnSlash(sx, sy, f.facing, spec.slashRadius, spec.slashStartAngle, spec.slashEndAngle, f.palette, 'arc', vfxScale);
          break;
        }
      }
    }

    // Active Hitbox Check
    const pvpStormWindup = this.mode === 'pvp_local' && spec.state === 'kazetsuSkillQ';
    if (!pvpStormWindup && spec.state !== 'enemyVoidArrow' && f.stateTime >= activeStart && f.stateTime <= activeEnd && (!isSonLamAction(spec.state) || spec.rangeX > 0)) {
      const targets = f.isPlayer ? this.targetableEnemies() : this.getEnemyAttackTargets();
      const hitCenterX = f.x + f.facing * spec.offsetX;
      const hitCenterY = f.y - 48 * f.scale;

      if (!f.isPlayer) {
        const hitPoint = { x: hitCenterX, y: hitCenterY };
        this.sonLam.strikeSpirits(hitPoint, hitPoint, Math.max(spec.rangeX, spec.rangeY) * 0.56, spec.damage, f.hitTargets);
      }

      for (const t of targets) {
        if (t.hp <= 0 || t.killed || t.state === 'death' || f.hitTargets.has(t.id)) continue;

        const dx = Math.abs(t.x - hitCenterX);
        const dy = Math.abs(t.y - 46 * t.scale - hitCenterY);
        const rx = spec.rangeX * 0.65 * reachMult;
        const ry = spec.rangeY * 0.65 * reachMult;

        const head = this.fighterHead(t);
        const bladeHitsHead = spec.slashRadius > 0 && (
          (f.joints.bladeVisibleR && segmentHitsHead(head, f.joints.bladeHiltR, f.joints.bladeTipR, 4)) ||
          (f.joints.bladeVisibleL && segmentHitsHead(head, f.joints.bladeHiltL, f.joints.bladeTipL, 4))
        );
        if ((dx <= rx && dy <= ry) || boxHitsHead(head, hitCenterX, hitCenterY, rx, ry) || bladeHitsHead) {
          // Player Dodge, ChinD 60s Sakura Substitute, or Alkone Blood Rage Physical Immunity!
          if (t.isPlayer && this.checkPlayerDefenseNegation(f, t)) {
            continue;
          }

          if (!t.isPlayer) {
            if (t.invincibleTimer > 0) continue;
            if (this.tryEnemyReactiveDodge(t, f, spec)) {
              f.hitTargets.add(t.id);
              continue;
            }
          }

          f.hitTargets.add(t.id);
          this.resolveIncomingHit(f, t, spec);
        }
      }

      // Allow player attacks to directly detonate Explosive Map Props & crack Pillars!
      if (f.isPlayer && this.terrain.enabled && !f.hitTargets.has(-9999)) {
        const hitPropOrPillar = this.terrain.damagePillarsInRadius(
          hitCenterX,
          hitCenterY,
          Math.max(spec.rangeX, spec.rangeY) * 0.68 * reachMult,
          Math.max(24, spec.damage * 0.9),
          this.buildTerrainCallbacks()
        );
        if (hitPropOrPillar > 0) {
          f.hitTargets.add(-9999);
        }
      }
      if (f.isPlayer && this.hazardManager.isActive() && !f.hitTargets.has(-9998)) {
        const hitHazard = this.hazardManager.damageHazardsInRadius(
          hitCenterX,
          hitCenterY,
          Math.max(spec.rangeX, spec.rangeY) * 0.72 * reachMult,
          Math.max(28, spec.damage * 1.1),
          (tx, ty, text, color, size) => this.vfx.spawnFloatingText(tx, ty, text, color, size)
        );
        if (hitHazard > 0) f.hitTargets.add(-9998);
      }
    }

    // Combo buffer execution
    if (f.isPlayer && f.bufferedAttack && spec.nextCombo && f.stateTime >= cancelAfter) {
      if (this.characterId === 'mujinkafu') {
        if (
          !this.mujinkafu.tryConsumeBasicMana(
            MUJINKAFU_BASIC_MANA_COST,
            f.x,
            f.y,
            (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
          )
        ) {
          f.bufferedAttack = false;
          return;
        }
      }
      const nextSpec = PLAYER_ATTACKS[spec.nextCombo];
      this.beginAttack(f, nextSpec, f.bufferedAttackFacing);
      if (this.characterId === 'nagozae') {
        const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: f.x + f.facing * 260, y: f.y - 48 };
        const step = nextSpec.state === 'nagozaeAttack4' ? 4 : nextSpec.state === 'nagozaeAttack3' ? 3 : 2;
        this.nagozae.onPlayerBasicAttack(step, nextSpec.damage, this.buildNagozaeCtx(mw));
      } else if (this.characterId === 'gnyx') {
        this.triggerGNyxPuppetSync(nextSpec);
      } else if (
        this.characterId === 'kazetsu' &&
        this.kazetsu.tryTriggerPrimedCyclone(f.x, f.y, f.facing, (x, y, t, c, s) =>
          this.vfx.spawnFloatingText(x, y, t, c, s)
        )
      ) {
        sound.playKazetsuWindSlash(true);
      }
      return;
    }

    if (f.stateTime >= f.stateDuration) {
      if (f.isPlayer && spec.state === 'chindPetalSlash') {
        this.completeChindPetalSlashRetreat();
      }
      if (f.isPlayer && spec.state === 'alkoneUltDash' && !this.alkoneUltConnected) {
        // Missed Alkone Q short dash -> refund 30% Energy so rhythm feels smoother!
        this.energy = Math.min(this.maxEnergy, this.energy + this.maxEnergy * 0.3);
        this.vfx.spawnFloatingText(f.x, f.y - 108, 'Q HỤT! HOÀN +30% NL', 0xfda4af, 19);
      }
      if (f.isPlayer && spec.state === 'attack5' && this.characterId === 'ronin') {
        // Signature Ronin Chiburi blade-flick ember flourish!
        for (let k = 0; k < 7; k++) {
          this.vfx.spawnEmber(f.joints.bladeTipR.x, f.joints.bladeTipR.y, 0xff9b26);
        }
      }
      if (f.isPlayer && this.characterId === 'alkone' && this.alkoneOverheatPending) {
        // Alkone 5-Hit Basic Attack Overheat -> 1.5s cooldown (bypassed during Q Blood Rage = infinite attacks!)
        this.alkoneOverheatPending = false;
        if (this.alkoneBloodRageTimer <= 0) {
          this.attackCooldown = 1.5;
          this.attackMaxCooldown = 1.5;
          this.vfx.spawnFloatingText(f.x, f.y - 116, 'HỒI ĐÁNH THƯỜNG 1.5s!', 0xfda4af, 19);
        }
      } else if (f.isPlayer && spec.state === 'kenseiAttack3' && !this.kensei.isDomainActive()) {
        this.attackCooldown = this.attackMaxCooldown = KENSEI_BASIC_COOLDOWN;
      } else if (f.isPlayer && spec.recoveryCooldown > 0) {
        if (this.characterId === 'mujinkafu' && spec.state === 'mujinkafuAtk3') {
          this.mujinkafu.onBasicHit3Finished(
            f.x,
            f.y,
            (delta) => {
              this.energy = Math.max(0, Math.min(this.maxEnergy, this.energy + delta));
            },
            (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
          );
        }
        const recoveryScale = spec.state === 'achikoShot' ? f.attackSpeedScale
          : spec.state.startsWith('juraenLance') || spec.state === 'juraenAirLance' || this.isJuraenAlternateBasic(spec.state)
            ? this.juraen.getLeapAttackSpeedMult() : 1;
        const cd = spec.recoveryCooldown * this.getEffectiveCooldownMult() / recoveryScale;
        this.attackCooldown = Math.max(this.attackCooldown, cd);
        this.attackMaxCooldown = cd;
      }
      if (!f.isPlayer && f.archetype === 'duelist' && spec.state === 'kenseiAttack3' &&
        !this.duelAi.isBuffActive('kensei')) {
        this.duelAi.attackCd = KENSEI_BASIC_COOLDOWN;
      }
      this.stopEndedAttackAudio(f, spec);
      f.currentAttack = null;
      f.bufferedAttack = false;
      f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      if (f.isPlayer) {
        this.flushBufferedCombatAction();
      } else if (
        f.comboFollowupLeft > 0 &&
        f.staggerTimer <= 0 &&
        this.player &&
        this.player.state !== 'death' &&
        Math.abs(this.player.x - f.x) < 175
      ) {
        f.comboFollowupLeft--;
        f.facing = this.player.x >= f.x ? 1 : -1;
        this.queueEnemyTelegraph(f, ENEMY_ATTACKS.attack2, 'parryable', f.isBoss ? 0.34 : 0.38, 0);
      }
    }
  }

  /** Applies Posture (Giáp Thế) damage and triggers PHÁ THẾ (Stagger +35% Damage Taken) when empty! */
  private applyEnemyPostureDamage(target: Fighter, postureDmg: number, dir: 1 | -1): void {
    if (target.isPlayer || target.state === 'death' || target.killed || postureDmg <= 0 || this.isTakayoRobot(target)) return;
    const bonus = target.isBoss ? (this.hasTactic('p_2b') ? 0.08 : 0)
      : this.hasTactic('p_2a') && this.squadAi?.isElite(target.id) ? 0.12 : 0;
    target.guardHp = Math.max(0, target.guardHp - (bonus ? Math.round(postureDmg * (1 + bonus)) : postureDmg));
    target.guardRegenDelay = target.isBoss ? 2.6 : 3.0;
    if (target.guardHp <= 0 && target.staggerTimer <= 0) {
      target.staggerTimer = target.isBoss ? STAGGER_DURATION_BOSS : STAGGER_DURATION_NORMAL;
      target.currentAttack = null;
      target.pendingEnemyAttack = null;
      target.telegraphTimer = 0;
      target.comboFollowupLeft = 0;
      target.state = 'hit';
      target.stateTime = 0;
      target.stateDuration = 0.38;
      target.vx = dir * (target.isBoss ? 190 : 320);
      target.flashTimer = 0.22;
      sound.playGuardBreak();
      this.vfx.spawnGuardBreak(target.x, target.y - 56 * target.scale);
      this.vfx.spawnAuraRing(target.x, target.y - 52 * target.scale, 0xfacc15, target.isBoss ? 185 : 135);
      this.vfx.spawnFloatingText(target.x, target.y - 122 * target.scale, 'PHÁ THẾ! +35% ST', 0xfacc15, 22);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.095);
      this.combatFeel.addDirectionalImpact(dir, -0.25, 16, 12);
      if (this.phase === 'playing' && this.mode !== 'pvp_local') {
        const stRes = this.styleFinisher.registerMove('posture_break', 130, 'PHÁ THẾ!', true);
        if (stRes.promoted) sound.playStyleUp(this.styleFinisher.getGradeIndex());
        this.styleFinisher.triggerImpactFrame(0.085, true, -0.3, 0xfacc15);
      }
      this.pushEvent('guardBreak', 'PHÁ THẾ — +35% SÁT THƯƠNG!');
    }
  }

  /** Queues an enemy melee or specialist strike with clear Gold ✦ (Parryable) or Red ⚠ (Unblockable) cue. */
  private queueEnemyTelegraph(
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
  private checkPlayerDefenseNegation(attacker: Fighter, target: Fighter, undodgeable = false): boolean {
    if (this.isDenraiStealthed(target)) return true;
    if (!undodgeable && target.invincibleTimer > 0) {
      if (target.state === 'dodge' && !attacker.perfectDodgedThisAttack) {
        attacker.perfectDodgedThisAttack = true;
        if (!this.tacticDodgeUsed && target.isPlayer) {
          this.tacticDodgeUsed = true;
          if (this.hasTactic('c_1')) this.energy = Math.min(this.maxEnergy, this.energy + 3);
          if (this.hasTactic('c_2a')) this.skillECooldown = Math.max(0, this.skillECooldown - 0.3);
        }
        this.slowMoTimer = 0.28;
        this.energy = Math.min(this.maxEnergy, this.energy + 25 * this.stats.energyGainMult);
        this.vfx.spawnAuraRing(target.x, target.y - 46, 0x38bdf8, 145);
        this.vfx.spawnFloatingText(target.x, target.y - 115, 'PERFECT DODGE!', 0x7dd3fc, 22);
        sound.playDash(true);
        if (!attacker.isPlayer) {
          const pDir: 1 | -1 = attacker.x >= target.x ? 1 : -1;
          this.applyEnemyPostureDamage(
            attacker,
            computePostureCrackDamage('perfect_dodge', attacker.maxGuardHp, attacker.isBoss),
            pDir
          );
        }
        if (this.phase === 'playing' && this.mode !== 'pvp_local') {
          const stRes = this.styleFinisher.registerMove('perfect_dodge', 120, 'NÉ HOÀN HẢO!', true);
          if (stRes.promoted) {
            sound.playStyleUp(this.styleFinisher.getGradeIndex());
          }
          this.styleFinisher.triggerImpactFrame(0.06, false, 0.22, 0x38bdf8);
          if (this.activeModifier === 'assassin_mist' && this.skillECooldown > 0) {
            this.skillECooldown = Math.max(0, this.skillECooldown * 0.5);
            this.vfx.spawnFloatingText(target.x, target.y - 142, 'SƯƠNG SÁT THỦ: -50% CD E!', 0xa855f7, 16);
          }
        }
        if (this.characterId === 'ronin' && Math.abs(attacker.x - target.x) < 220) {
          this.vfx.spawnXSlash(attacker.x, attacker.y - 52, target.facing, 118, target.palette, this.stats.vfxScale, false);
          this.applyDirectDamage(target, attacker, Math.round(32 * this.stats.damageMult), true, false);
          this.pushEvent('dodge', 'IAIDO PERFECT COUNTER!');
        } else {
          this.pushEvent('dodge', 'PERFECT DODGE!');
        }
      }
      return true;
    }
    if (!undodgeable && this.tryChindSubstitute()) {
      attacker.hitTargets.add(target.id);
      return true;
    }
    if (this.combatFeel.isDeflectActive()) {
      const defRes = this.combatFeel.resolveIncomingDefense(
        attacker.telegraphKind,
        attacker.maxGuardHp,
        attacker.isBoss
      );
      const clashDir: 1 | -1 = attacker.x >= target.x ? 1 : -1;
      const clashX = (attacker.x + target.x) * 0.5;
      const clashY = target.y - 54;
      if (defRes.outcome === 'perfect_deflect') {
        if (target.stance === 'boeshoko') this.grantBoeshokoCharge(target);
        attacker.hitTargets.add(target.id);
        attacker.currentAttack = null;
        attacker.pendingEnemyAttack = null;
        attacker.telegraphTimer = 0;
        attacker.vx = clashDir * (attacker.isBoss ? 220 : 340);
        target.state = this.isFighterGrounded(target) ? 'idle' : 'fall';
        const bloodMoonBonus = this.mapPhysics.isBloodMoonActive();
        this.energy = Math.min(
          this.maxEnergy,
          this.energy + (defRes.energyGain + this.stats.deflectEnergyBonus + (bloodMoonBonus ? MAP_PHYSICS_CONFIG.bloodMoonDeflectEnergyBonus : 0)) * this.stats.energyGainMult
        );
        if (bloodMoonBonus) {
          const healAmt = Math.max(4, Math.round(target.maxHp * MAP_PHYSICS_CONFIG.bloodMoonDeflectHealPct * this.mapPhysics.getPlayerHealMult()));
          healLivingFighter(target, healAmt);
        }
        sound.playPerfectDeflect(this.combatFeel.deflectStreak);
        this.vfx.spawnBlockClash(clashX, clashY, clashDir);
        this.vfx.spawnAuraRing(target.x, target.y - 50, 0xfacc15, 138);
        this.vfx.spawnFloatingText(
          target.x,
          target.y - 122,
          bloodMoonBonus
            ? 'PHÁ CUỒNG NỘ! +6% HP'
            : this.combatFeel.deflectStreak >= 2
            ? `PHẢN ĐÒN ×${this.combatFeel.deflectStreak}!`
            : 'PHẢN ĐÒN HOÀN HẢO!',
          0xfef08a,
          22
        );
        this.hitstopTimer = Math.max(this.hitstopTimer, defRes.hitstop);
        this.combatFeel.addDirectionalImpact(clashDir, -0.15, defRes.shake, 11);
        this.applyEnemyPostureDamage(
          attacker,
          Math.round(
            defRes.postureDamageToAttacker *
              (1 + this.stats.deflectPostureBonusPct + (this.hasTactic('c_2b') ? 0.12 : 0)) *
              (bloodMoonBonus ? MAP_PHYSICS_CONFIG.bloodMoonDeflectPostureMult : 1)
          ),
          clashDir
        );
        if (this.mode === 'expedition' && this.mutationMods?.parryShockwave) {
          const shockDmg = Math.max(16, Math.round(this.stats.baseAtk * 1.4));
          this.vfx.spawnAuraRing(target.x, target.y - 46, 0xfacc15, 240);
          for (const en of this.enemies) {
            if (en.killed || en.state === 'death' || en.isDummy) continue;
            if (Math.abs(en.x - target.x) <= 240) {
              this.subtractFighterHp(en, shockDmg);
              if (!en.isBoss) {
                en.vx = (en.x >= target.x ? 1 : -1) * 420;
                en.state = 'knockback';
                en.stateTime = 0;
              }
              this.vfx.spawnFloatingText(en.x, en.y - 108, `SÓNG PHẢN -${shockDmg}`, 0xfef08a, 17);
              if (en.hp <= 0) this.handleEnemyKilled(target, en, en.x >= target.x ? 1 : -1);
            }
          }
        }
        if (this.phase === 'playing' && this.mode !== 'pvp_local') {
          const stRes = this.styleFinisher.registerMove('perfect_deflect', 140, 'PHẢN ĐÒN HOÀN HẢO!', true);
          if (stRes.promoted) sound.playStyleUp(this.styleFinisher.getGradeIndex());
          this.styleFinisher.triggerImpactFrame(0.068, false, 0.25, 0xfacc15);
        }
        this.pushEvent('deflect', 'PHẢN ĐÒN HOÀN HẢO — ĐÒN KẾ 100% CRIT!');
        return true;
      }
      if (defRes.outcome === 'partial_guard') {
        attacker.hitTargets.add(target.id);
        const rawChip = Math.max(4, Math.round((attacker.currentAttack?.damage ?? 18) * defRes.damageMult));
        const effArmor = this.getEffectivePlayerArmor();
        const mitigatedChip = Math.max(2, Math.round(rawChip * (100 / (100 + effArmor))));
        const finalChip = this.absorbPlayerDamageWithShield(mitigatedChip);
        target.hp = Math.max(1, target.hp - finalChip);
        if (!this.resistsHitReaction(target)) target.vx = -clashDir * 145;
        this.energy = Math.min(this.maxEnergy, this.energy + defRes.energyGain);
        sound.playBlock();
        this.vfx.spawnBlockClash(clashX, clashY, -clashDir as 1 | -1);
        this.vfx.spawnFloatingText(target.x, target.y - 104, `ĐỠ -${finalChip}`, 0x93c5fd, 16);
        this.hitstopTimer = Math.max(this.hitstopTimer, defRes.hitstop);
        this.combatFeel.addDirectionalImpact(-clashDir, 0, defRes.shake, 5);
        this.applyEnemyPostureDamage(attacker, defRes.postureDamageToAttacker, clashDir);
        return true;
      }
      if (defRes.outcome === 'guard_crushed') {
        target.state = this.isFighterGrounded(target) ? 'idle' : 'fall';
        sound.playGuardBreak();
        this.vfx.spawnFloatingText(target.x, target.y - 124, '⚠ PHÁ PHÒNG — PHẢI NÉ!', 0xf87171, 21);
        this.combatFeel.addDirectionalImpact(-clashDir, 0.1, defRes.shake, 10);
        // Return false so the red unblockable strike lands!
      }
    }
    if (this.characterId === 'kensei' && this.kensei.isParryActive()) {
      attacker.hitTargets.add(target.id);
      this.kensei.tryParryIncomingHit(
        attacker.x,
        this.buildKenseiCtx({ x: attacker.x, y: attacker.y - 48 })
      );
      return true;
    }
    if (this.characterId === 'aether' && this.aetherStormTimer > 0) {
      attacker.hitTargets.add(target.id);
      sound.playBlock();
      const repelDir: 1 | -1 = attacker.x >= target.x ? 1 : -1;
      attacker.vx = repelDir * 360;
      this.vfx.spawnAuraRing(target.x, target.y - 48, 0x38bdf8, 120);
      this.vfx.spawnFloatingText(target.x, target.y - 118, 'BẤT KHẢ XÂM PHẠM!', 0x7dd3fc, 20);
      return true;
    }
    if (this.characterId === 'futugo' && target.isPlayer && !attacker.isPlayer) {
      const incomingRaw = Math.max(1, attacker.currentAttack?.damage ?? 18);
      const blocked = this.sonLam.blockMelee(attacker, target, incomingRaw);
      if (blocked.blocked) {
        attacker.hitTargets.add(target.id);
        sound.playBlock();
        this.vfx.spawnAuraRing(blocked.x, blocked.y - 54, 0xc0f46f, 68);
        this.vfx.spawnFloatingText(blocked.x, blocked.y - 118, 'BỤI GAI CHẮN!', 0xc0f46f, 17);
        if (blocked.reflectDamage > 0) {
          this.applyNewHeroDirectDamage(attacker.id, blocked.reflectDamage, (attacker.x >= target.x ? 1 : -1) * 120, -30, 0, false, {
            tag: 'GAI PHẢN!',
          });
        }
        return true;
      }
    }
    return false;
  }

  private resolveIncomingHit(attacker: Fighter, target: Fighter, spec: AttackSpec): void {
    if (this.isDenraiStealthed(target)) return;
    if (attacker.isPlayer && spec.state === 'chindPetalSlash') {
      this.chindPetalSlashHitAny = true;
    }
    // Activate Alkone Blood Rage ONLY when short Q dash actually connects!
    if (attacker.isPlayer && spec.state === 'alkoneUltDash' && !this.alkoneUltConnected) {
      this.alkoneUltConnected = true;
      this.alkoneBloodRageTimer = 5.0;
      this.alkoneBloodRageElapsed = 0;
      this.alkoneRageStacks = 0;
      // Infinite basic attacks while Q is active!
      this.alkoneBasicStrikes = 0;
      this.alkoneOverheatPending = false;
      this.attackCooldown = 0;
      sound.playAlkoneBloodRage();
      this.vfx.spawnAuraRing(attacker.x, attacker.y - 4, 0xe11d48, 190 * this.stats.vfxScale);
      this.vfx.spawnAuraRing(attacker.x, attacker.y - 4, 0xfef08a, 130 * this.stats.vfxScale);
      this.screenFlashColor = 0xfda4af;
      this.screenFlashAlpha = 0.32;
      this.pushEvent('ultimate', 'HUYẾT NỘ 5s — ĐÁNH VÔ HẠN!');
    }

    if (!target.isPlayer && target.state !== 'stunned' && !this.isTakayoRobot(target)) {
      const attackerInFront = (attacker.x - target.x) * target.facing >= -14;
      const alreadyBlocking = target.state === 'block';
      const allowGuard =
        !target.isDummy || (this.mode === 'training' && this.trainingDummyMode !== 'stand');
      const canSnapBlock =
        allowGuard &&
        !alreadyBlocking &&
        attackerInFront &&
        target.blockCooldown <= 0 &&
        target.guardHp > 0 &&
        (target.state === 'idle' || target.state === 'walk' || target.state === 'run') &&
        battleRandom() < (target.isDummy && this.trainingDummyMode === 'guard' ? 0.85 : target.enemyBlockChance);

      if (attackerInFront && (alreadyBlocking || canSnapBlock)) {
        this.applyBlockedHit(attacker, target, spec);
        return;
      }
    }
    this.applyHit(attacker, target, spec, false);
  }

  private applyBlockedHit(attacker: Fighter, target: Fighter, spec: AttackSpec): void {
    const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
    target.facing = (dir * -1) as 1 | -1;
    target.guardRegenDelay = 2.4;

    const guardDamage = Math.round((spec.heavy ? 58 : 34) * (attacker.isPlayer ? this.relicMods.guardBreakMult : 1));
    target.guardHp = Math.max(0, target.guardHp - guardDamage);

    const clashX = target.x + target.facing * 24;
    const clashY = target.y - 52 * target.scale;

    if (target.guardHp <= 0) {
      target.blockCooldown = 3.6;
      target.guardHp = 0;
      target.state = 'hit';
      target.stateTime = 0;
      target.stateDuration = 0.78;
      target.vx = dir * Math.max(260, spec.knockbackX * 0.75);
      target.vy = Math.min(-140, spec.knockbackY * 0.65);

      sound.playGuardBreak();
      this.vfx.spawnGuardBreak(clashX, clashY);
      this.vfx.spawnFloatingText(target.x, target.y - 122 * target.scale, 'GUARD BREAK!', 0xfef08a, 24);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.092);
      this.shakeIntensity = Math.max(this.shakeIntensity, 16);
      this.pushEvent('guardBreak', 'GUARD BREAK!');

      this.applyHit(attacker, target, spec, true);
      return;
    }

    target.state = 'block';
    target.stateTime = 0;
    target.stateDuration = 0.42;
    target.vx = dir * 145;
    target.aiCooldown = Math.min(target.aiCooldown, target.isBoss ? 0.22 : 0.36);

    const chipDmg = Math.max(2, Math.round(spec.damage * this.stats.damageMult * 0.2));
    target.hp = Math.max(1, target.hp - chipDmg);

    sound.playBlock();
    this.vfx.spawnBlockClash(clashX, clashY, target.facing);
    this.vfx.spawnFloatingText(target.x, target.y - 104 * target.scale, `BLOCK (-${chipDmg})`, 0x7dd3fc, 18);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
    this.shakeIntensity = Math.max(this.shakeIntensity, 4);

    if (attacker.isPlayer) {
      this.energy = Math.min(this.maxEnergy, this.energy + 4 * this.stats.energyGainMult);
    }
  }

  private tryEnemyReactiveDodge(enemy: Fighter, attacker: Fighter, spec: AttackSpec): boolean {
    if (enemy.isDummy && (this.phase === 'lobby' || this.trainingDummyMode !== 'combat')) {
      return false;
    }
    if (
      enemy.state === 'death' ||
      enemy.state === 'knockback' ||
      enemy.state === 'getup' ||
      enemy.state === 'dodge' ||
      enemy.state === 'block' ||
      enemy.state === 'stunned'
    ) {
      return false;
    }
    if (spec.state === 'skillQ' || spec.state === 'airSkillQ' || spec.state === 'alkoneUltDash') return false;
    if (enemy.enemyDodgeCooldown > 0) return false;

    const comboBreakBoost = enemy.consecutiveHitsTaken >= 2 ? 0.38 : 0;
    const isStunned = enemy.state === 'hit';
    if (isStunned && enemy.consecutiveHitsTaken < 2) return false;

    const chance = Math.min(0.76, enemy.enemyDodgeChance + comboBreakBoost);
    if (battleRandom() > chance) return false;

    this.triggerEnemyDodge(enemy, attacker);
    return true;
  }

  private triggerEnemyDodge(enemy: Fighter, player: Fighter): void {
    enemy.currentAttack = null;
    enemy.pendingEnemyAttack = null;
    enemy.telegraphTimer = 0;
    enemy.consecutiveHitsTaken = 0;
    enemy.state = 'dodge';
    enemy.stateTime = 0;
    enemy.stateDuration = 0.3;
    enemy.invincibleTimer = 0.35;
    enemy.enemyDodgeCooldown = enemy.isBoss ? 1.55 : enemy.archetype === 'assassin' ? 1.4 : 2.1;

    const flankBehind = (enemy.archetype === 'assassin' || enemy.isBoss) && battleRandom() < 0.52;
    const awayDir: 1 | -1 = enemy.x >= player.x ? 1 : -1;
    let dashDir: 1 | -1 = flankBehind ? ((awayDir * -1) as 1 | -1) : awayDir;
    let dashSpeed = flankBehind ? 780 : 650;

    // On Void Floating Rocks, never dodge-roll straight off a cliff edge!
    if (this.terrain.isVoidFloatingMode() && !isFlyingArchetype(enemy.archetype)) {
      const ledgeOut = this.terrain.getLedgeProximity(String(enemy.id), enemy.x, enemy.y, dashDir);
      if (ledgeOut.onElevatedSurface && ledgeOut.distToEdge < 110) {
        const oppDir = (dashDir * -1) as 1 | -1;
        const ledgeIn = this.terrain.getLedgeProximity(String(enemy.id), enemy.x, enemy.y, oppDir);
        if (ledgeIn.onElevatedSurface && ledgeIn.distToEdge >= 95) {
          dashDir = oppDir;
        } else {
          dashSpeed = Math.max(0, (ledgeOut.distToEdge - 22) * 3.2);
        }
      }
    }

    if (flankBehind) {
      // Forward somersault past the player!
      enemy.facing = dashDir;
      enemy.dodgeDir = 1;
    } else {
      // Acrobatic backflip away while keeping eyes on the player!
      enemy.facing = (awayDir * -1) as 1 | -1;
      enemy.dodgeDir = -1;
    }
    enemy.vx = dashDir * dashSpeed;
    enemy.aiCooldown = 0.22;

    sound.playDash(true);
    this.vfx.spawnDodgeArc(enemy.x, enemy.y, dashDir, {
      outer: enemy.palette.slashOuter,
      mid: enemy.palette.slashMid,
      core: enemy.palette.slashCore,
    });
    this.vfx.spawnFloatingText(enemy.x, enemy.y - 102 * enemy.scale, 'NÉ ĐÒN!', enemy.palette.slashMid, 17);
  }

  /** Unified clean color-coded floating damage numbers (no verbose skill/pen text clutter!). */
  private spawnDamageNumber(
    x: number,
    y: number,
    amount: number,
    opts: {
      kind: 'physical' | 'magic' | 'pierce' | 'burn' | 'poison' | 'shock' | 'playerHit';
      isCrit?: boolean;
      heavy?: boolean;
    }
  ): void {
    const jx = x + (battleRandom() - 0.5) * 18;
    const jy = y + (battleRandom() - 0.5) * 8;
    if (opts.kind === 'playerHit') {
      this.vfx.spawnFloatingText(jx, jy, `-${amount}`, 0xf43f5e, opts.heavy ? 22 : 18);
      return;
    }
    if (opts.kind === 'burn') {
      this.vfx.spawnFloatingText(jx, jy, `-${amount}`, 0xfb923c, 15);
      return;
    }
    if (opts.kind === 'poison') {
      this.vfx.spawnFloatingText(jx, jy, `-${amount}`, 0x4ade80, 16);
      return;
    }
    if (opts.kind === 'shock') {
      this.vfx.spawnFloatingText(jx, jy, `⚡-${amount}`, 0xfef08a, 15);
      return;
    }
    if (opts.isCrit) {
      this.vfx.spawnFloatingText(jx, jy - 8, `CRIT ${amount}!`, 0xfde047, 27);
      return;
    }
    if (opts.kind === 'magic') {
      this.vfx.spawnFloatingText(jx, jy, `${amount}`, opts.heavy ? 0xc084fc : 0x38bdf8, opts.heavy ? 23 : 19);
      return;
    }
    if (opts.kind === 'pierce') {
      this.vfx.spawnFloatingText(jx, jy, `${amount}`, opts.heavy ? 0xf8fafc : 0xe2e8f0, opts.heavy ? 24 : 20);
      return;
    }
    // Physical damage: crisp warm white / amber for heavy hits
    this.vfx.spawnFloatingText(jx, jy, `${amount}`, opts.heavy ? 0xfdba74 : 0xffedd5, opts.heavy ? 23 : 19);
  }

  /** Helper for non-melee hits (Ronin's 15 swords, Alkone's 3-dagger burst) */
  private applyDirectDamage(
    attacker: Fighter,
    target: Fighter,
    rawDmg: number,
    heavy: boolean,
    keepStun: boolean
  ): void {
    const dealt = this.mode === 'pvp_local' ? rawDmg : this.mitigateRobotBonus(rawDmg, target, true);
    const finalDmg = this.applyAlkoneBloodRageHitBonus(attacker, dealt);
    if (!target.isPlayer && this.enemyTraits.isEnemyInvulnerable(target.id)) {
      this.enemyTraits.onEnemyHit(
        target as unknown as EnemyTraitEntity,
        0,
        heavy,
        true,
        this.buildEnemyTraitContext()
      );
      return;
    }
    const traitAdjusted = !target.isPlayer
      ? this.enemyTraits.modifyIncomingEnemyDamage(target.id, finalDmg.dmg)
      : finalDmg.dmg;
    this.subtractFighterHp(target, traitAdjusted);
    if (!target.isPlayer && traitAdjusted > 0) {
      this.enemyTraits.onEnemyHit(
        target as unknown as EnemyTraitEntity,
        traitAdjusted,
        heavy,
        true,
        this.buildEnemyTraitContext()
      );
    }
    target.flashTimer = 0.1;

    const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
    this.vfx.spawnImpact(target.x, target.y - 52 * target.scale, dir, attacker.palette, heavy, this.stats.vfxScale);
    sound.playHit(heavy);
    this.spawnDamageNumber(target.x, target.y - 94 * target.scale, finalDmg.dmg, {
      kind: 'physical',
      isCrit: finalDmg.isRageCrit,
      heavy,
    });

    if (attacker.isPlayer) {
      this.combo++;
      this.comboTimer = 2.8;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    }

    if (target.hp <= 0 && !target.isDummy) {
      this.handleEnemyKilled(attacker, target, dir);
    } else if (!keepStun && target.state !== 'stunned' && !this.isTakayoRobot(target)) {
      target.vx = dir * 130;
    }
  }

  /** Alkone Blood Rage hit hook: STRICT 5s cap (-15% speed), +1 Rage Stack, 5-10% Lifesteal, 10+ stacks = +100% Crit! */
  private applyAlkoneBloodRageHitBonus(
    attacker: Fighter,
    baseDmg: number
  ): { dmg: number; isRageCrit: boolean } {
    if (!attacker.isPlayer || this.characterId !== 'alkone' || this.alkoneBloodRageTimer <= 0) {
      return { dmg: baseDmg, isRageCrit: false };
    }

    this.alkoneRageStacks++;

    const isRageCrit = this.alkoneRageStacks >= 6;
    const dmg = isRageCrit ? Math.round(baseDmg * 1.38) : baseDmg; // Rebalanced: +38% DMG at 6+ stacks

    // Lifesteal 5% -> 9% scaling smoothly with Rage stacks
    const lifestealRate = 0.05 + Math.min(1, this.alkoneRageStacks / 6) * 0.04;
    const heal = Math.max(1, Math.round(dmg * lifestealRate));
    healLivingFighter(attacker, heal);
    this.vfx.spawnFloatingText(attacker.x, attacker.y - 102, `+${heal}`, 0x4ade80, 16);

    if (this.alkoneRageStacks === 6) {
      this.pushEvent('combo', '6 RAGE — +38% ST & HÚT MÁU 9%!');
    }

    return { dmg, isRageCrit };
  }

  private grantBoeshokoCharge(f: Fighter): void {
    if (f.boeshokoCharge !== BOESHOKO_CHARGE_SECONDS) {
      this.vfx.spawnAuraRing(f.x, f.y - 48, f.palette.bladeEdge, 53 * f.scale);
      sound.playSignature('boeshoko', 'passive');
    }
    f.boeshokoCharge = BOESHOKO_CHARGE_SECONDS;
  }

  private triggerCentonePylonBlast(
    x: number,
    y: number,
    radius: number,
    dmgScale: number,
    isDetonate: boolean,
    isSuperOverdrive = false
  ): void {
    const p = this.player;
    if (!p) return;
    const lv = this.stats.heroLevel;
    const mult = this.centone.getDetonateOrQMult(lv);
    const rawBase = Math.round(
      this.stats.baseAtk *
        (isDetonate ? CENTONE_CONFIG.pylonDetonateDmgScale : 1) *
        dmgScale *
        this.getEffectiveDamageMult() *
        mult
    );
    let hits = 0;
    for (const en of this.targetableEnemies()) {
      if (en.state === 'death') continue;
      if (Math.hypot(en.x - x, en.y - y) > radius + 30) continue;
      hits++;
      const bossScale = en.isBoss ? CENTONE_CONFIG.bossMarkScale : 1.0;
      const dmg = Math.max(1, Math.round(rawBase * bossScale));
      this.applyDirectDamage(p, en, dmg, isDetonate || isSuperOverdrive, false);
      if (en.hp > 0) {
        const dir: 1 | -1 = en.x >= x ? 1 : -1;
        this.applyEnemyPostureDamage(
          en,
          Math.round(
            computePostureCrackDamage(isDetonate || isSuperOverdrive ? 'heavy' : 'light', en.maxGuardHp, en.isBoss) *
              this.stats.guardBreakMult
          ),
          dir
        );
        if (en.isBoss) {
          en.slowTimer = Math.max(
            en.slowTimer,
            isDetonate ? CENTONE_CONFIG.pylonDetonateBossSlowSec : CENTONE_CONFIG.pylonEchoSlowSec
          );
        } else if (isDetonate || isSuperOverdrive) {
          en.stunTimer = Math.max(en.stunTimer, CENTONE_CONFIG.pylonDetonateStunSec);
          en.state = 'stunned';
          en.stateTime = 0;
          en.vx = dir * 180;
        } else {
          en.slowTimer = Math.max(en.slowTimer, CENTONE_CONFIG.pylonEchoSlowSec);
        }
      }
    }
    this.shakeIntensity = Math.max(this.shakeIntensity, isDetonate || isSuperOverdrive ? 15 : 8);
    sound.playSignature('centone', isDetonate || isSuperOverdrive ? 'skill_q' : 'passive');
    this.vfx.spawnAuraRing(x, y - 44, isSuperOverdrive ? 0xfdf4ff : 0xc084fc, radius);
    this.vfx.spawnAuraRing(x, y - 44, 0x78fff4, radius * 0.72);
    if (isSuperOverdrive) {
      this.vfx.spawnFloatingText(x, y - 126, 'SIÊU DỘI ÂM!', 0xfdf4ff, 21);
      this.pushEvent('centone', `SIÊU DỘI ÂM! (TRÚNG ${hits} ĐỊCH)`);
    } else if (isDetonate) {
      this.vfx.spawnFloatingText(x, y - 120, 'NỔ TRỤ CỘNG HƯỞNG!', 0x78fff4, 19);
      this.pushEvent('centone', `R: KÍCH NỔ TRỤ ÂM (${hits} ĐỊCH)!`);
    } else if (hits > 0) {
      this.vfx.spawnFloatingText(x, y - 112, 'DỘI ÂM!', 0x78fff4, 16);
    }
  }

  private applyHit(
    attacker: Fighter,
    target: Fighter,
    spec: AttackSpec,
    fromGuardBreak: boolean
  ): void {
    if (this.isDenraiStealthed(target)) return;
    if (attacker.isPlayer && spec.state === 'aodawaCleave') {
      this.sonLam.onMeleeHit(spec.state, this.buildSonLamContext());
    } else if (!attacker.isPlayer && this.mode === 'duel' && spec.state === 'aodawaCleave') {
      this.duelSonLam.onMeleeHit(spec.state, this.buildDuelSonLamContext(attacker));
    }
    const hcAtkMult = this.isClassicHardcoreActive() && isPveEnemy(attacker) ? HARDCORE_RULES.enemyStatMultiplier : 1;
    const mutRiskActive =
      this.mode === 'expedition' &&
      Boolean(this.mutationMods?.riskCatalyst) &&
      Boolean(this.mapPhysics?.getHudAlert());
    const dmgMult = attacker.isPlayer
      ? this.getEffectiveDamageMult() * (mutRiskActive ? 1.24 : 1)
      : this.aodawaAttackMultiplier(attacker) * hcAtkMult *
      this.mapPhysics.getEnemyDamageMult(attacker.id, attacker.isBoss) *
      (this.squadAi?.getEliteAtkMult(attacker.id) ?? 1) *
      (target.isPlayer ? this.mapPhysics.getPlayerIncomingDamageMult() : 1) *
      (isPveEnemy(attacker)
        ? PVE_BALANCE.damage * (attacker.isBoss ? PVE_BALANCE.bossOverallPowerMult : 1)
        : attacker.archetype === 'duelist' && this.mode === 'duel'
        ? DUEL_BOT_BALANCE.damage
        : 1);
    // Real CRIT System wired from Gear/Rune + Base Hero stats + Relic bonuses!
    const baseCharStats = CHARACTER_DEFINITIONS[this.characterId].stats;
    const isChindDirectBlossom = attacker.isPlayer && spec.state === 'chindPetalSlash';
    const effCritRate = attacker.isPlayer
      ? Math.min(0.95, this.stats.critRate + this.relicMods.critRateBonus + (mutRiskActive ? 0.12 : 0))
      : 0;
    const kohanoShadowCrit =
      attacker.isPlayer && !target.isPlayer && this.characterId === 'kohano'
        ? this.kohano.consumeShadowCrit(this.stats.heroLevel)
        : { guaranteedCrit: false, critDmgBonus: 0 };
    const effCritMult = attacker.isPlayer
      ? this.stats.critDamage +
        (isChindDirectBlossom ? 0.75 : 0) +
        kohanoShadowCrit.critDmgBonus +
        this.relicMods.critDmgBonus
      : 1.15;
    const isCounterCrit = attacker.isPlayer && !target.isPlayer && this.combatFeel.consumeCounterCrit();
    const rolledCrit =
      isChindDirectBlossom ||
      isCounterCrit ||
      kohanoShadowCrit.guaranteedCrit ||
      (attacker.isPlayer && battleRandom() < effCritRate);
    const crit = rolledCrit || spec.heavy || fromGuardBreak;
    const critScale = rolledCrit ? effCritMult : crit ? 1.15 : 1;
    const isSkillHit =
      attacker.isPlayer &&
      (spec.heavy ||
        spec.state.includes('Skill') ||
        spec.state.endsWith('E') ||
        spec.state.endsWith('Q'));
    const levelSkillScale = isSkillHit ? this.stats.skillDmgMult : 1;
    const resonance =
      attacker.stance === 'centone' &&
      spec.state.startsWith('centone') &&
      (attacker.isPlayer ? this.centone.isInResonance(attacker.x, target.x) : inResonance(target.x - attacker.x));
    const resonanceMult = resonance
      ? 1 + (attacker.isPlayer ? this.centone.getResonanceBonusPct(this.stats.heroLevel) : CENTONE_CONFIG.resonanceBonusPct)
      : 1;
    if (resonance) {
      this.vfx.spawnAuraRing(target.x, target.y - 48, attacker.palette.bladeEdge, 44 * target.scale);
      if (attacker.hitTargets.size === 1) sound.playSignature('centone', 'passive');
      if (attacker.isPlayer && attacker.hitTargets.size === 1) {
        const hs = this.centone.addHarmonicStack(this.stats.heroLevel, target.x, target.y - 48);
        if (hs.shattered) {
          const shatterDmg = Math.max(
            1,
            Math.round(
              this.stats.baseAtk *
                hs.shatterDmgScale *
                dmgMult *
                (target.isBoss ? CENTONE_CONFIG.bossMarkScale : 1)
            )
          );
          this.applyDirectDamage(attacker, target, shatterDmg, true, false);
          this.skillECooldown = Math.max(0, this.skillECooldown - hs.cdRefund);
          this.vfx.spawnFloatingText(target.x, target.y - 122, 'VỠ ÂM! (-1s CD E)', 0x78fff4, 17);
          this.pushEvent('centone', 'HÒA ÂM ĐỦ 3 — VỠ ÂM & GIẢM 1.0s HỒI [E]!');
        }
      }
    }
    if (attacker.stance === 'centone' && spec.state === 'centoneSkillE') {
      target.slowTimer = Math.max(
        target.slowTimer,
        attacker.isPlayer ? this.centone.getESlowDuration(this.stats.heroLevel) : CENTONE_CONFIG.eSlowDuration
      );
    }
    if (spec.state === 'boeshokoAttack3') this.grantBoeshokoCharge(attacker);
    if (attacker.stance === 'boeshoko' && spec.state.startsWith('boeshoko') && !this.isTakayoRobot(target)) {
      const isHeavyShock =
        spec.state === 'boeshokoAttack3' ||
        spec.state === 'boeshokoSkillE' ||
        spec.state === 'boeshokoSkillQ';
      const shockDps = isHeavyShock ? BOESHOKO_SHOCK_HEAVY_DPS : BOESHOKO_SHOCK_BASIC_DPS;
      target.shockTimer = Math.max(target.shockTimer ?? 0, BOESHOKO_SHOCK_SECONDS);
      target.shockDps = Math.max(target.shockDps ?? 0, shockDps);
      if (isHeavyShock) target.electrifiedTimer = Math.max(target.electrifiedTimer, 1.5);
      this.vfx.spawnEmber(target.x, target.y - 48 * target.scale, 0xfef08a);
      this.vfx.spawnEmber(target.x, target.y - 54 * target.scale, 0x38bdf8);
    }
    let dmg = Math.round(spec.damage * dmgMult * levelSkillScale * critScale *
      resonanceMult * (fromGuardBreak ? 0.85 : 1));
    if (attacker.isPlayer && this.characterId === 'kohano' && spec.state === 'kohanoAttack5') {
      const hitDir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
      dmg = Math.round(dmg * this.kohano.getHit5OrEDamageMult(this.stats.heroLevel));
      this.vfx.spawnKohanoHit5Shockwave(target.x, target.y - 44, hitDir, this.stats.vfxScale);
    }
    if (kohanoShadowCrit.guaranteedCrit) {
      this.vfx.spawnFloatingText(target.x, target.y - 134 * target.scale, 'BƯỚC HẺM ĐÊM CRIT!', 0x38bdf8, 18);
    }
    if (!target.isPlayer && target.staggerTimer > 0) {
      dmg = Math.round(dmg * STAGGER_DAMAGE_MULT);
    }
    // Expedition Run-Only Skill Mutations (zero leak outside Expedition)
    if (this.mode === 'expedition' && attacker.isPlayer && !target.isPlayer && !target.isDummy) {
      if (this.mutationMods?.aerialReaper && this.isAirborne(attacker)) {
        dmg = Math.round(dmg * 1.35);
        this.skillECooldown = Math.max(0, this.skillECooldown * 0.92);
      }
      if (this.mutationMods?.frostShatter && (target.slowTimer > 0 || target.electrifiedTimer > 0)) {
        dmg = Math.round(dmg * 1.28);
        const splash = Math.max(10, Math.round(this.stats.baseAtk * 0.7));
        for (const en of this.enemies) {
          if (en.id === target.id || en.killed || en.state === 'death' || en.isDummy) continue;
          if (Math.abs(en.x - target.x) <= 150) {
            this.subtractFighterHp(en, splash);
            this.vfx.spawnFloatingText(en.x, en.y - 98, `VỠ BĂNG -${splash}`, 0x67e8f9, 14);
          }
        }
      }
      if (this.mutationMods?.voltBlade) {
        this.mutationHitCount++;
        if (this.mutationHitCount % 3 === 0) {
          const arcDmg = Math.max(12, Math.round(this.stats.baseAtk * 0.95));
          for (const en of this.enemies) {
            if (en.killed || en.state === 'death' || en.isDummy) continue;
            if (Math.abs(en.x - target.x) <= 180) {
              this.subtractFighterHp(en, arcDmg);
              en.electrifiedTimer = Math.max(en.electrifiedTimer, 1.4);
              this.vfx.spawnFloatingText(en.x, en.y - 104, `SÉT LAN -${arcDmg}`, 0x7dd3fc, 15);
            }
          }
        }
      }
      if (this.mutationMods?.dominoLauncher && spec.heavy && !target.isBoss) {
        target.vx += (target.x >= attacker.x ? 1 : -1) * 180;
      }
    }
    if (isCounterCrit) {
      this.vfx.spawnFloatingText(target.x, target.y - 132 * target.scale, 'PHẢN CÔNG CRIT!', 0xfef08a, 20);
    }
    // Takayo Hit 3 KNOCKOUT Uppercut deals 115% BaseAtk!
    if (attacker.isPlayer && this.characterId === 'takayo' && spec.state === 'takayoAttack3') {
      dmg = Math.round(this.stats.baseAtk * 1.15 * dmgMult * critScale * (fromGuardBreak ? 0.85 : 1));
    }
    if (isChindDirectBlossom) {
      dmg = Math.round(dmg * 1.18); // ChinD 7★ Skilled Direct Hit: massive Crit Damage surge!
    }
    if (!attacker.isPlayer && attacker.atkDebuffTimer > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.8)); // Takayo E: -20% ATK for 10s!
    }
    if (!attacker.isPlayer && attacker.combatWeakenTimer > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.7)); // ChinD 7★ 12-Mark Blood Rupture: -30% Combat Power for 24s!
    }
    if (attacker.isPlayer && !target.isPlayer && target.physVulnTimer > 0 && baseCharStats.damageType !== 'magic') {
      dmg = Math.round(dmg * 1.05); // Takayo E: +5% Physical Damage!
    }
    if (attacker.isPlayer && !target.isPlayer) {
      const takiiroShred =
        this.characterId === 'takiiro' ? this.takiiro.getTargetArmorShredPct(target.id) : 0;
      const totalPen =
        (baseCharStats.damageType === 'magic'
          ? this.stats.magicPenPct + this.relicMods.armorPenBonus * 0.5
          : this.stats.armorPenPct + this.relicMods.armorPenBonus) + takiiroShred;
      const relevantArmor = baseCharStats.damageType === 'magic' ? target.magicArmor : target.armor;
      if (totalPen > 0 && relevantArmor > 0) {
        const normalMit = 100 / (100 + relevantArmor);
        const penMit = 100 / (100 + relevantArmor * Math.max(0, 1 - Math.min(0.85, totalPen)));
        dmg = Math.round(dmg * (penMit / normalMit));
      }
    }
    if (rolledCrit && attacker.isPlayer && !target.isPlayer) {
      this.vfx.spawnImpactFlareAsset(target.x, target.y - 52, isChindDirectBlossom ? 0xf472b6 : 0xfacc15, (isChindDirectBlossom ? 0.44 : 0.34) * this.stats.vfxScale);
    }

    // Gear & Relic on-hit effects (Lifesteal, Slow, Burn, Plague Poison, Storm Conduit Chain Lightning!)
    if (attacker.isPlayer && !target.isPlayer) {
      const isIsolated =
        this.characterId === 'kohano' &&
        !this.enemies.some(
          (other) => other.id !== target.id && other.state !== 'death' && other.hp > 0 && Math.abs(other.x - target.x) <= 240
        );
      const kohanoIsoLs =
        this.characterId === 'kohano' ? this.kohano.getIsolatedLifesteal(this.stats.heroLevel, isIsolated) : 0;
      const takiiroLs =
        this.characterId === 'takiiro' ? this.takiiro.getSpatialLifestealBonus(this.stats.heroLevel) : 0;
      const totalLifesteal = this.stats.lifestealPct + this.relicMods.lifestealPct + kohanoIsoLs + takiiroLs;
      if (totalLifesteal > 0) {
        const heal = Math.max(1, Math.round(dmg * totalLifesteal * (this.mapPhysics?.getPlayerHealMult() ?? 1)));
        healLivingFighter(attacker, heal);
      }
      if (this.relicMods.hasFrostCore || this.stats.onHitSlowSec > 0) {
        target.slowTimer = Math.max(target.slowTimer, Math.max(this.relicMods.hasFrostCore ? 1.6 : 0, this.stats.onHitSlowSec));
      }
      if (this.stats.onHitBurnDps > 0) {
        target.burnTimer = Math.max(target.burnTimer, 2.5);
        target.burnDps = Math.max(target.burnDps, this.stats.onHitBurnDps);
      }
      if (this.relicMods.hasPlagueVial && (spec.heavy || fromGuardBreak)) {
        target.poisonTimer = Math.max(target.poisonTimer, 3.0);
      }
      if (this.relicMods.hasStormConduit && this.relicStormConduitCd <= 0) {
        const other = this.enemies.find((en) => en.id !== target.id && en.state !== 'death' && Math.abs(en.x - target.x) <= 320);
        if (other) {
          this.relicStormConduitCd = 1.1;
          const arcDmg = Math.round(16 * dmgMult);
          other.hp = Math.max(other.isDummy ? 1 : 0, other.hp - arcDmg);
          other.flashTimer = 0.1;
          this.vfx.spawnBlinkBeam(target.x, target.y - 48, other.x, other.y - 48, 0x38bdf8, 0xe0f2fe);
          this.vfx.spawnFloatingText(other.x, other.y - 84, `LÔI ${arcDmg}`, 0x7dd3fc, 15);
          if (other.hp <= 0 && !other.isDummy) {
            this.handleEnemyKilled(attacker, other, attacker.facing);
          }
        }
      }
    }

    // Ronin 5-Stack Sword Intent passive -> Unleash Blazing Fire Wave + heal 8 HP!
    if (attacker.isPlayer && this.characterId === 'ronin') {
      this.roninSwordIntent++;
      if (this.roninSwordIntent >= 5) {
        this.roninSwordIntent = 0;
        this.spawnRoninFireWave(attacker);
      }
    }
    if (attacker.isPlayer && this.characterId === 'mujinkafu' && !target.isPlayer) {
      this.mujinkafu.addMark(target.id, target.x, target.y, 1);
    }
    if (attacker.isPlayer && this.characterId === 'juraen' && !target.isPlayer) {
      this.juraen.onLanceHit(
        target.id,
        attacker.x,
        attacker.y,
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        (label) => this.pushEvent('juraen', label)
      );
      if (spec.state === 'juraenLance3') {
        // Hit 3 pierces 40% enemy armor -> bonus pierce punch!
        dmg = Math.round(dmg * 1.18);
      }
    }
    if (attacker.isPlayer && this.characterId === 'kazetsu') {
      this.kazetsu.onBasicHit();
    }
    if (attacker.isPlayer && this.characterId === 'takayo' && !target.isPlayer) {
      if (this.takayo.isRobotActive()) {
        this.takayo.spawnRobotPunchShockwave(target.x, target.y - 52);
      }
      if (spec.state === 'takayoAttack3' && !target.isBoss && !this.isFighterControlImmune(target) &&
        !this.isEnemyHardControlImmune(target)) {
        // KNOCKOUT UPPERCUT launches target high into the air for Air Boxing juggles!
        target.vy = -565;
        this.vfx.spawnAuraRing(target.x, target.y - 44, 0xfef08a, 110);
        this.vfx.spawnFloatingText(target.x, target.y - 126, 'KNOCKOUT! HẤT TUNG!', 0xfef08a, 20);
        this.pushEvent('takayo', 'KNOCKOUT UPPERCUT — NHẢY LÊN ĐÁNH TRÊN KHÔNG!');
      }
    }
    if (attacker.isPlayer && this.characterId === 'oceanor' && !target.isPlayer) {
      const step = spec.state === 'oceanorAttack3' ? 3 : spec.state === 'oceanorAttack2' ? 2 : 1;
      this.oceanor.onTridentHit(target.id, target.x, this.arena.groundY, step, this.buildOceanorCtx({ x: target.x, y: target.y }));
    }
    if (attacker.isPlayer && this.characterId === 'kensei' && !target.isPlayer) {
      const qiMult = this.kensei.consumeQiForAttack(
        (amt) => {
          this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
        },
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        target.x,
        target.y
      );
      if (qiMult > 1) dmg = Math.round(dmg * qiMult);
    }
    if (attacker.isPlayer && this.characterId === 'zhiming' && !target.isPlayer) {
      const fireMult = this.zhiming.getFireDaoDamageMultiplier(target.id, target.isBoss);
      const drunkSwordMult = this.zhiming.getSwordDamageMult();
      if (fireMult * drunkSwordMult > 1) dmg = Math.round(dmg * fireMult * drunkSwordMult);
      const step =
        spec.state === 'zhimingAttack4' ? 4 : spec.state === 'zhimingAttack3' ? 3 : spec.state === 'zhimingAttack2' ? 2 : 1;
      this.zhiming.onSwordHit(
        {
          id: target.id,
          x: target.x,
          y: target.y,
          hp: target.hp,
          maxHp: target.maxHp,
          isBoss: target.isBoss,
          isDummy: target.isDummy,
          state: target.state,
        },
        step,
        this.buildZhiMingCtx({ x: target.x, y: target.y - 48 })
      );
    }
    if (attacker.isPlayer && this.characterId === 'gnyx' && !target.isPlayer) {
      const pinched = this.gnyx.tryTriggerPinch(target.id, target.x, target.y, attacker.x, attacker.y);
      if (pinched) {
        dmg = Math.round(dmg * 1.55);
        if (!target.isBoss && !target.isDummy && !this.isTakayoRobot(target)) {
          target.stunTimer = Math.max(target.stunTimer, 0.8);
          target.state = 'stunned';
          target.currentAttack = null;
        }
        this.vfx.spawnFloatingText(target.x, target.y - 112, 'KẸP CHỈ! +55%', 0xe0f2fe, 19);
        this.pushEvent('gnyx', 'KẸP CHỈ — +55% SÁT THƯƠNG & CHOÁNG 0.8s!');
      }
      if (spec.state === 'gnyxAttack3' && !target.isBoss && !target.isDummy &&
        !this.isTakayoRobot(target) && this.gnyx.isPuppetAlive()) {
        const midX = (attacker.x + this.gnyx.puppetX) * 0.5;
        target.x += Math.sign(midX - target.x) * Math.min(85, Math.abs(midX - target.x));
      }
      this.gnyx.propagateStageDamage(
        target.id,
        dmg,
        (enemyId, rawDmg, kbX, kbY, stunSec, heavy, isSpread) =>
          this.applyGNyxDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, Boolean(isSpread)),
        (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size)
      );
    }

    // Player armor includes gear, relics and Takayo's robot form.
    const effArmor = this.getEffectivePlayerArmor();
    if (target.isPlayer && effArmor > 0 && !spec.piercesArmor) {
      dmg = Math.max(1, Math.round(dmg * (100 / (100 + effArmor))));
    }

    // Ronin 20% Damage Reduction (3s after Q slam!) & Kazetsu Q Slash 30% Damage Reduction!
    if (target.isPlayer && this.roninDmgResistTimer > 0 && !spec.piercesArmor) {
      dmg = Math.max(1, Math.round(dmg * 0.8));
    }
    if (target.isPlayer && this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0 && !spec.piercesArmor) {
      dmg = Math.max(1, Math.round(dmg * 0.7));
      this.vfx.spawnFloatingText(target.x, target.y - 108, 'HUYẾT NỘ -30% ST', 0xfda4af, 16);
    }
    if (target.isPlayer && this.characterId === 'kazetsu' && this.kazetsu.isStormDamageReduced()) {
      dmg = Math.max(1, Math.round(dmg * 0.7));
    }
    if (target.isPlayer && this.characterId === 'tfuneon' && !spec.piercesArmor) {
      const swatRes = this.tfuneon.processIncomingDamage(
        dmg,
        this.tfuneon.stance === 'melee',
        attacker.x,
        target.x,
        target.y,
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        (ev) => this.pushEvent('tfuneon', ev)
      );
      dmg = Math.max(1, Math.round(dmg * swatRes.dmgMult));
      if (swatRes.reflectedDmg > 0 && !attacker.isPlayer) {
        this.applyNewHeroDirectDamage(attacker.id, swatRes.reflectedDmg, (attacker.x >= target.x ? 1 : -1) * 140, -40, 0, false, {
          tag: 'PHẢN 15%!',
        });
      }
    }

    const rageResult = this.applyAlkoneBloodRageHitBonus(attacker, dmg);
    dmg = rageResult.dmg;

    if (target.isPlayer && this.phase === 'playing') {
      let incomingMult = this.cursedMods.incomingDamageMult;
      if (this.activeModifier === 'blood_moon') incomingMult *= 1.25;
      if (this.activeModifier === 'sudden_impact') incomingMult *= 1.2;
      if (incomingMult !== 1) {
        dmg = Math.max(1, Math.round(dmg * incomingMult));
      }
    }

    if (!target.isPlayer && this.mode !== 'pvp_local') {
      dmg = this.mitigateRobotBonus(dmg, target, baseCharStats.damageType !== 'magic');
      if (this.enemyTraits.isEnemyInvulnerable(target.id)) {
        this.enemyTraits.onEnemyHit(
          target as unknown as EnemyTraitEntity,
          0,
          spec.heavy || fromGuardBreak,
          false,
          this.buildEnemyTraitContext()
        );
        return;
      }
      dmg = this.enemyTraits.modifyIncomingEnemyDamage(target.id, dmg);
      if (this.hazardManager.isActive() && this.hazardManager.isEntityInsideToxicCloud(target.x, target.y)) {
        // -20% DEF inside TOXIC_TANK cloud increases damage taken smoothly
        dmg = Math.round(dmg * (1 + BALANCE_RULES.toxicTankDefPenalty));
      }
    }
    if (attacker.stance === 'aodawa' &&
        (spec.state === 'aodawaCut' || spec.state === 'aodawaCross' ||
         spec.state === 'aodawaCleave' || spec.state === 'aodawaAirCut') &&
        battleRandom() < AODAWA_BASIC.trueDamageChance) {
      const baseAttack = attacker.isPlayer ? this.stats.baseAtk : CHARACTER_DEFINITIONS.aodawa.stats.baseAtk;
      const bonus = Math.max(1, Math.round(baseAttack * AODAWA_BASIC.trueDamagePower));
      dmg += bonus;
      if (attacker.isPlayer && this.mode === 'pvp_local') this.pvpAodawaTrueDamage += bonus;
      this.vfx.spawnFloatingText(target.x, target.y - 122, `+${bonus} ST CHUẨN`, 0xffefc2, 16);
    }
    if (target.isPlayer && spec.piercesArmor && dmg > 0) this.clearChindPetalsOnHit();
    const finalDmg = !target.isPlayer ? dmg : spec.piercesArmor
      ? this.mitigateCombatResolveDamage(target, dmg)
      : this.absorbPlayerDamageWithShield(dmg);
    if (this.coopCombat?.isHostActive() && this.coopAlly && target === this.coopAlly && !attacker.isPlayer) {
      const allyDmg = scaleCoopEnemyDamage(Math.max(1, Math.round(dmg)));
      this.coopAlly.hp = Math.max(0, this.coopAlly.hp - allyDmg);
      this.coopAlly.flashTimer = 0.12;
      this.coopCombat.guestPendingFlash = true;
      this.coopCombat.guestPendingKnockVx = (target.x >= attacker.x ? 1 : -1) * spec.knockbackX;
      this.coopCombat.guestPendingKnockVy = spec.knockbackY;
      this.vfx.spawnFloatingText(this.coopAlly.x, this.coopAlly.y - 108, `-${allyDmg}`, 0xf87171, 17);
      if (this.coopAlly.hp <= 0) {
        const downRes = this.coopCombat.tryEnterDownedState('partner');
        if (downRes === 'downed') {
          this.coopAlly.hp = 1;
          this.vfx.spawnFloatingText(
            this.coopAlly.x,
            this.coopAlly.y - 130,
            'ĐỒNG ĐỘI GỤC NGÃ! LẠI GẦN [F] HỒI SINH!',
            0xf59e0b,
            20
          );
          this.emitHud(true);
        } else {
          this.emitCoopCombatEndIfHost('defeat', 0, 'Cả 2 chiến binh đều gục ngã!');
          this.player.state = 'death';
          this.phase = 'gameover';
          sound.stopAllSkillAudio(0.12);
          this.syncBgmScene();
          this.emitHud(true);
        }
      }
      return;
    }
    const coopScaledDmg =
      this.coopCombat?.isHostActive() && !attacker.isPlayer && target.isPlayer
        ? scaleCoopEnemyDamage(finalDmg)
        : finalDmg;
    if (attacker.isPlayer && this.characterId === 'ronin' && attacker.currentAttack === spec &&
        roninStroke(spec.state) && coopScaledDmg > 0 && !this.roninConnected) {
      this.roninConnected = true;
      const tip = attacker.joints.bladeTipR;
      this.vfx.spawnEmber(tip.x, tip.y, 0xffdb83);
      if (this.roninEntry === 'riposte' || spec.state === 'attack5') {
        this.vfx.spawnAuraRing(tip.x, tip.y, 0xffcf72, spec.state === 'attack5' ? 48 : 32);
      }
    }
    this.subtractFighterHp(target, coopScaledDmg);
    if (this.coopCombat?.isHostActive() && attacker.isPlayer && !target.isPlayer && !target.isDummy) {
      this.coopCombat.markEnemyHitBySlot(target.id, 'host', spec.heavy);
    }
    if (this.coopCombat?.isGuestActive() && attacker.isPlayer && !target.isPlayer && !target.isDummy) {
      this.coopCombat.queueGuestHit({
        enemyId: target.id,
        dmg: coopScaledDmg,
        guardDmg: spec.heavy ? 24 : 10,
        knockbackX: (target.x >= attacker.x ? 1 : -1) * spec.knockbackX,
        knockbackY: spec.knockbackY,
        label: rolledCrit ? 'CRIT!' : undefined,
        color: rolledCrit ? 0xfacc15 : 0x34d399,
        crit: rolledCrit,
      });
    }
    if (!target.isPlayer && finalDmg > 0) {
      this.enemyTraits.onEnemyHit(
        target as unknown as EnemyTraitEntity,
        finalDmg,
        spec.heavy || fromGuardBreak,
        false,
        this.buildEnemyTraitContext()
      );
    }
    if (target.isPlayer && !attacker.isPlayer && finalDmg > 0) {
      this.enemyTraits.onEnemyDealtDamageToPlayer(
        attacker as unknown as EnemyTraitEntity,
        finalDmg,
        Boolean(spec.heavy || fromGuardBreak || spec.state.includes('Skill') || spec.state.includes('Special') || spec.state.startsWith('boss')),
        this.activeExpansionMap ? this.activeExpansionMode : this.runDifficulty,
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
        () => this.emitHud(true)
      );
    }
    if (target.isPlayer) this.reflectGearDamage(finalDmg, attacker);
    target.flashTimer = 0.12;

    if (!target.isPlayer) {
      target.consecutiveHitsTaken++;
    }

    // Enemy Poise (anti-stunlock): regular enemies resist flinching on light basic hits so players
    // must read enemy telegraphs, deflect, or break posture instead of stunlocking with basic spam.
    const isLightBasicHit = !spec.heavy && !fromGuardBreak && !isCounterCrit;
    const rocketBoss = spec.state === 'takayoRocketPunchE' && target.isBoss;
    const enemyResistsFlinch = rocketBoss || (
      !target.isPlayer &&
      !target.isDummy &&
      target.hp > 0 &&
      target.state !== 'stunned' &&
      target.staggerTimer <= 0 &&
      isLightBasicHit &&
      target.consecutiveHitsTaken % 4 !== 0 &&
      battleRandom() < (target.isBoss || target.archetype === 'shield' || target.archetype === 'berserker' ? 0.94 : 0.85)) ||
      (this.isStageEnemy(target) && target.state !== 'stunned' && target.staggerTimer <= 0 &&
        !fromGuardBreak && !isCounterCrit && battleRandom() >= PVE_BALANCE.stageFlinchScale);

    const robot = this.isTakayoRobot(target);
    const resistsJuraenChainHit = target.isPlayer && this.characterId === 'juraen' && target.hp > 0 &&
      this.juraen.resistsChainHit(battleRandom);
    const canFlinch = spec.state !== 'denraiHighNoon' && !resistsJuraenChainHit && !this.resistsHitReaction(target);
    if (!enemyResistsFlinch && canFlinch) {
      target.currentAttack = null;
      target.pendingEnemyAttack = null;
      target.telegraphTimer = 0;
    }

    const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
    const wasBehind = attacker.isPlayer && (attacker.x - target.x) * target.facing < -14;
    if (target.state !== 'stunned' && !enemyResistsFlinch && canFlinch) {
      target.facing = (dir * -1) as 1 | -1;
    }

    const vfxScale = attacker.isPlayer ? this.stats.vfxScale : 1;
    const impactX = (attacker.x + target.x) * 0.5 + dir * 14;
    const impactY = target.y - 54 * target.scale;
    this.vfx.spawnImpact(impactX, impactY, dir, attacker.palette, spec.heavy || fromGuardBreak || rageResult.isRageCrit, vfxScale);
    if (!fromGuardBreak) sound.playHit(spec.heavy || rageResult.isRageCrit);

    const isCritHit = rolledCrit || rageResult.isRageCrit;
    const dmgKind = !attacker.isPlayer
      ? 'playerHit'
      : baseCharStats.damageType === 'magic'
      ? 'magic'
      : 'physical';
    this.spawnDamageNumber(target.x, target.y - 96 * target.scale, this.mitigateCombatResolveDamage(target, dmg), {
      kind: dmgKind,
      isCrit: attacker.isPlayer && isCritHit,
      heavy: spec.heavy || fromGuardBreak || wasBehind,
    });

    if (!this.isFighterControlImmune(target)) this.hitstopTimer = Math.max(this.hitstopTimer, spec.hitstop);
    this.shakeIntensity = Math.max(this.shakeIntensity, spec.shake * 0.45);
    this.combatFeel.addDirectionalImpact(
      dir,
      spec.knockbackY < -100 ? -0.35 : 0.06,
      spec.shake,
      spec.heavy || fromGuardBreak || isCounterCrit ? 9 : 4
    );
    if (attacker.isPlayer && !target.isPlayer && target.hp > 0) {
      const postureSource = isCounterCrit
        ? 'counter_crit'
        : wasBehind
        ? 'backstab'
        : spec.heavy || fromGuardBreak
        ? 'heavy'
        : 'light';
      const heroPostureMult =
        this.characterId === 'kohano' && spec.state === 'kohanoAttack5'
          ? this.kohano.getHit5OrEPostureMult(this.stats.heroLevel)
          : this.characterId === 'enader'
          ? this.enader.getCityPostureBreakMult(this.stats.heroLevel)
          : this.characterId === 'takiiro'
          ? this.takiiro.getSpatialPostureMult()
          : 1;
      this.applyEnemyPostureDamage(
        target,
        Math.round(
          computePostureCrackDamage(postureSource, target.maxGuardHp, target.isBoss) *
            this.stats.guardBreakMult *
            heroPostureMult
        ),
        dir
      );
    }

    if (attacker.isPlayer) {
      this.combo++;
      this.comboTimer = 2.8;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      const styleEnergyMult = this.styleFinisher.getEnergyGainMult() * this.cursedMods.energyMult;
      this.energy = Math.min(
        this.maxEnergy,
        this.energy +
          (spec.energyGain + this.stats.energyOnHitBonus) *
            this.stats.energyGainMult *
            this.relicMods.energyGainMult *
            styleEnergyMult
      );
      if (this.combo === 5 || this.combo % 10 === 0) {
        this.pushEvent('combo', `${this.combo} HIT COMBO!`);
      }
      // Register move in Hardcore Style Rank + damage nearby pillars on heavy strikes!
      if (this.phase === 'playing' && this.mode !== 'pvp_local') {
        const isAir = this.isAirborne(attacker);
        const pts = (fromGuardBreak ? 95 : spec.heavy ? 48 : 26) + (isAir ? 22 : 0) + (wasBehind ? 20 : 0);
        const label = fromGuardBreak
          ? 'PHÁ GIÁP!'
          : isAir
          ? 'KHÔNG CHIẾN'
          : spec.heavy
          ? 'TRỌNG KÍCH'
          : 'LIÊN HOÀN';
        const styleRes = this.styleFinisher.registerMove(spec.state, pts, label, fromGuardBreak);
        if (styleRes.promoted) {
          sound.playStyleUp(this.styleFinisher.getGradeIndex());
          if (styleRes.newGrade === 'S' || styleRes.newGrade === 'SS' || styleRes.newGrade === 'SSS') {
            this.pushEvent('style', `STYLE RANK ${styleRes.newGrade}!`);
          }
        }
        if (fromGuardBreak) {
          this.styleFinisher.triggerImpactFrame(0.085, true, -0.35, attacker.palette.outline);
        }
        // Blood Moon modifier: lifesteal +8% at Style >= S
        if (this.activeModifier === 'blood_moon' && this.styleFinisher.getGradeIndex() >= 4) {
          const bmHeal = Math.max(2, Math.round(dmg * 0.08 * this.cursedMods.healMult));
          healLivingFighter(attacker, bmHeal);
        }
        // Heavy strikes / skills can directly shatter nearby arena pillars!
        if (this.terrain.enabled && (spec.heavy || fromGuardBreak)) {
          this.terrain.damagePillarsInRadius(target.x, target.y - 44, 78, 52, this.buildTerrainCallbacks());
        }
      }
    } else {
      this.combo = 0;
      this.comboTimer = 0;
      if (target.isPlayer && this.phase === 'playing' && this.mode !== 'pvp_local' && finalDmg > 0) {
        const drop = this.styleFinisher.onPlayerHit();
        if (drop.dropped) {
          this.vfx.spawnFloatingText(target.x, target.y - 138, `STYLE → ${drop.newGrade}`, 0xf43f5e, 18);
        }
      }
    }

    if (target.isPlayer && canFlinch) {
      sound.stopAllSkillAudio(0.09);
      if (this.characterId === 'juraen') {
        this.juraen.cancelELeapAim();
        this.juraen.cancelQAim();
      }
      if (this.characterId === 'chind' && this.chindAimTimer > 0) {
        this.chindAimTimer = 0;
      }
    } else if (!target.isPlayer && canFlinch && !enemyResistsFlinch) {
      target.aiAnimTimer = 0;
    }

    if (!target.isPlayer && !robot && target.archetype === 'duelist') {
      this.duelAi.onAiDamaged(dmg);
    }

    if (target.hp <= 0 && !target.isDummy) {
      if (!target.isPlayer) {
        this.handleEnemyKilled(attacker, target, dir);
      } else if (this.mode === 'duel') {
        target.vx = dir * Math.max(380, spec.knockbackX);
        target.vy = Math.min(-240, spec.knockbackY);
        target.state = 'knockback';
        target.stateTime = 0;
        target.stateDuration = 0.7;
        this.handleDuelRoundEnd('ai');
      } else {
        target.vx = dir * Math.max(380, spec.knockbackX);
        target.vy = Math.min(-240, spec.knockbackY);
        target.state = 'knockback';
        target.stateTime = 0;
        target.stateDuration = 0.7;
        this.handleCoopOrSoloPlayerDeath();
      }
    } else if (attacker.stance === 'kensei' &&
      (attacker.isPlayer ? this.kensei.isDomainActive() : this.duelAi.isBuffActive('kensei')) &&
      (spec.state.startsWith('kenseiAttack') || spec.state === 'kenseiAir1') &&
      !this.isFighterControlImmune(target) && !this.isEnemyHardControlImmune(target) &&
      battleRandom() < KENSEI_DOMAIN_STUN_CHANCE) {
      if (target.isBoss) {
        target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, KENSEI_DOMAIN_STUN_SECONDS);
      } else {
        target.currentAttack = null;
        target.pendingEnemyAttack = null;
        target.telegraphTimer = 0;
        target.state = 'stunned';
        target.stateTime = 0;
        target.stunTimer = Math.max(target.stunTimer, KENSEI_DOMAIN_STUN_SECONDS);
      }
    } else if (!canFlinch) {
      return;
    } else if (target.state === 'stunned') {
      // Keep stunned enemy stunned while taking hits!
      const stunKb = this.computePlayerEdgeAwareKnockback(target, dir * 95, 0);
      target.vx = stunKb.vx;
    } else if (fromGuardBreak) {
      target.state = 'hit';
      target.stateTime = 0;
      target.stateDuration = 0.72;
    } else if (enemyResistsFlinch) {
      // Enemy holds poise: subtle knockback nudge without interrupting attack/telegraph!
      if (!rocketBoss) target.vx += dir * spec.knockbackX * 0.28;
    } else if (spec.heavy) {
      const kb = this.computePlayerEdgeAwareKnockback(target, dir * spec.knockbackX, spec.knockbackY);
      target.vx = kb.vx;
      target.vy = kb.vy;
      target.state = 'knockback';
      target.stateTime = 0;
      target.stateDuration = 0.65;
    } else {
      const kb = this.computePlayerEdgeAwareKnockback(target, dir * spec.knockbackX, spec.knockbackY);
      target.vx = kb.vx;
      target.vy = Math.min(target.vy, kb.vy);
      target.state = 'hit';
      target.stateTime = 0;
      target.stateDuration = 0.24;
    }
  }

  private handleEnemyKilled(attacker: Fighter, target: Fighter, dir: 1 | -1): void {
    if (this.mode === 'pvp_local' || target.isDummy || target.isPlayer || target.killed) return;
    target.hp = 0;
    target.killed = true;
    this.enemyTraits.onEnemyDeath(target as unknown as EnemyTraitEntity, this.buildEnemyTraitContext());
    const alreadyDead = target.state === 'death';
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.aiAnimTimer = 0;
    if (!alreadyDead) {
      target.vx = dir * 440;
      target.vy = -260;
      target.state = 'knockback';
      target.stateTime = 0;
      target.stateDuration = 0.7;
    }

    this.defeated++;
    if (this.hasTactic('p_1')) this.energy = Math.min(this.maxEnergy, this.energy + 2);
    if (!target.isDummy) {
      this.recordBestiaryKill(target.archetype);
    }
    if (this.stats.killHealPct > 0 && this.player && this.player.hp > 0) {
      const kHeal = Math.max(1, Math.round(this.player.maxHp * this.stats.killHealPct * (this.mapPhysics?.getPlayerHealMult() ?? 1)));
      healLivingFighter(this.player, kHeal);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 108, `+${kHeal} HP`, 0x4ade80, 17);
    }
    // ALKONE BUFF: Killing an enemy during Q Blood Rage instantly RESETS Skill E (Triangle Daggers)!
    if (this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0) {
      this.skillECooldown = 0;
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0xf43f5e, 110);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, 'BLOOD RESET — E READY!', 0xfef08a, 19);
    }
    // KOHANO Lv.5: Finishing a target refunds 30% Energy!
    if (this.characterId === 'kohano' && this.stats.heroLevel >= 5 && this.player) {
      const refund = Math.round(this.maxEnergy * KOHANO_CONFIG.lv5EnergyRefundPct);
      this.energy = Math.min(this.maxEnergy, this.energy + refund);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, `+${refund} NL`, 0x38bdf8, 17);
    }
    const isEliteKill = Boolean(this.squadAi?.isElite(target.id));
    if (isEliteKill) this.squadAi?.removeEnemy(target.id);
    if (this.mode === 'expedition' && this.mutationMods?.emberExecution && this.player && !target.isDummy) {
      const blastDmg = Math.max(14, Math.round(this.stats.baseAtk * 1.2));
      this.energy = Math.min(this.maxEnergy, this.energy + 15);
      this.vfx.spawnAuraRing(target.x, target.y - 40, 0xfb7185, 260);
      for (const ally of this.enemies) {
        if (ally.id === target.id || ally.killed || ally.state === 'death' || ally.isDummy) continue;
        if (Math.abs(ally.x - target.x) <= 260) {
          this.subtractFighterHp(ally, blastDmg);
          this.vfx.spawnFloatingText(ally.x, ally.y - 102, `HỎA ẤN -${blastDmg}`, 0xfb7185, 16);
        }
      }
    }
    const baseReward = target.isBoss ? 80 : 24;
    const stageReward = this.isStageEnemy(target) ? PVE_BALANCE.stageSoulsMultiplier : 1;
    const eliteMult = isEliteKill ? 1.25 : 1;
    const reward = Math.round(
      baseReward *
        stageReward *
        eliteMult *
        this.styleFinisher.getSoulsBonusMult() *
        this.cursedMods.soulsMult *
        this.getNonPvpSoulsMult()
    );
    this.souls += reward;
    if (!target.isDummy) {
      this.tryAwardCoopEmeraldDrop(target.isBoss, false, target.x, target.y);
    }
    this.vfx.spawnFloatingText(
      target.x,
      target.y - 128,
      isEliteKill ? `HẠ TINH ANH! +${reward}` : `+${reward} SOULS`,
      isEliteKill ? 0x38bdf8 : 0xfde047,
      17
    );
    this.slowMoTimer = Math.max(this.slowMoTimer, target.isBoss ? 0.55 : 0.16);
    this.vfx.spawnGroundExplosion(target.x, this.arena.groundY, dir, attacker.palette, target.isBoss, this.stats.vfxScale);
    if (target.isBoss) {
      this.styleFinisher.triggerImpactFrame(0.11, true, -0.25, attacker.palette.outline);
      if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
        this.highestStyleRank = this.styleFinisher.peakGrade;
      }
      this.pushEvent('ko', `${target.name} DEFEATED!`);
      this.syncBgmScene();
    }
    if (this.mode === 'duel' && target.archetype === 'duelist') {
      this.handleDuelRoundEnd('player');
    }
  }

  private handleDuelRoundEnd(winner: 'player' | 'ai'): void {
    if (this.duelAi.roundTransitionTimer > 0 || this.duelAi.matchWinner) return;
    sound.stopAllSkillAudio(0.1);
    // Immediately clear any slow-mo aim/draw locks so round transition never stalls!
    this.juraen.cancelELeapAim();
    this.juraen.cancelQAim();
    this.mujinkafu.drawingQ = false;
    this.chindAimTimer = 0;
    this.targetCamTilt = 0;
    if (winner === 'player') {
      this.duelAi.playerRounds++;
      this.souls += Math.round(40 * PVE_BALANCE.nonPvpSoulsMult);
    } else {
      this.duelAi.aiRounds++;
    }
    this.slowMoTimer = 0.55;
    this.shakeIntensity = Math.max(this.shakeIntensity, 22);
    sound.playUltimateBlast();

    const oppName = CHARACTER_DEFINITIONS[this.duelOpponentId].name;
    if (this.duelAi.playerRounds >= 2) {
      this.duelAi.matchWinner = 'player';
      this.duelAi.roundBanner = `CHIẾN THẮNG! (${this.duelAi.playerRounds} - ${this.duelAi.aiRounds})`;
      this.duelAi.roundBannerTimer = 2.5;
      this.duelAi.roundTransitionTimer = 1.9;
      this.souls += 95;
      this.pushEvent('ko', `THẮNG 1v1 DUEL VS ${oppName}! +95 SOULS`);
    } else if (this.duelAi.aiRounds >= 2) {
      this.duelAi.matchWinner = 'ai';
      this.duelAi.roundBanner = `THẤT BẠI! (${this.duelAi.playerRounds} - ${this.duelAi.aiRounds})`;
      this.duelAi.roundBannerTimer = 2.5;
      this.duelAi.roundTransitionTimer = 1.9;
      this.pushEvent('ko', `${oppName} [AI] THẮNG TRẬN DUEL!`);
    } else {
      this.duelAi.roundNumber++;
      this.duelAi.roundBanner =
        winner === 'player'
          ? `K.O.! BẠN THẮNG HIỆP (${this.duelAi.playerRounds} - ${this.duelAi.aiRounds})`
          : `K.O.! ${oppName} THẮNG HIỆP (${this.duelAi.playerRounds} - ${this.duelAi.aiRounds})`;
      this.duelAi.roundBannerTimer = 2.0;
      this.duelAi.roundTransitionTimer = 1.85;
    }
    this.emitHud(true);
  }

  // --- Enemy AI ---

  private updateEnemyAI(e: Fighter, dt: number): void {
    if (e.archetype === 'duelist') return;
    if (
      this.enemyTraits.isEnemyInvulnerable(e.id) ||
      this.enemyTraits.isEnemySelfHealing(e.id) ||
      this.enemyTraits.isEnemyInRecovery(e.id)
    ) {
      return;
    }
    if (e.isDummy) {
      if (this.mode !== 'training' || this.trainingDummyMode === 'stand') {
        e.vx *= 0.85;
        if (e.state !== 'hit' && e.state !== 'knockback' && e.state !== 'stunned' && e.state !== 'getup') {
          e.state = 'idle';
          e.facing = this.player.x >= e.x ? 1 : -1;
        }
        return;
      }
      if (this.trainingDummyMode === 'guard') {
        e.vx *= 0.85;
        e.facing = this.player.x >= e.x ? 1 : -1;
        if (
          this.player.currentAttack &&
          Math.abs(this.player.x - e.x) < 190 &&
          e.blockCooldown <= 0 &&
          e.guardHp > 10 &&
          e.state === 'idle'
        ) {
          e.state = 'block';
          e.stateTime = 0;
          e.stateDuration = 0.6;
        }
        return;
      }
      // trainingDummyMode === 'combat' falls through to full AI!
    }

    // Dynamic Co-op / Solo AI target selection (zero stutter, balanced across both players in Co-op!)
    const aiTarget = this.getEnemyAiTarget(e, dt);

    // Route flying enemies (`sky_stalker`) to dedicated 2D flight & dive-telegraph AI!
    if (isFlyingArchetype(e.archetype)) {
      updateFlyingEnemyAI({
        enemy: e,
        player: aiTarget,
        dt,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        groundY: this.arena.groundY,
        denraiStealthActive: aiTarget === this.player && this.denraiStealthTimer > 0,
        aetherStormActive: aiTarget === this.player && this.characterId === 'aether' && this.aetherStormTimer > 0,
        beginAttack: (fighter, spec) => this.beginAttack(fighter, spec),
        spawnFloatingText: (x, y, text, color, size) =>
          this.vfx.spawnFloatingText(x, y, text, color, size),
        spawnAuraRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
        playTelegraphSound: () => sound.playTelegraphWarning(true),
        playDashSound: () => sound.playDash(true),
      });
      return;
    }

    if (
      e.state === 'death' ||
      e.state === 'hit' ||
      e.state === 'knockback' ||
      e.state === 'getup' ||
      e.state === 'dodge' ||
      e.state === 'block' ||
      e.state === 'stunned' ||
      e.state === 'impaled' ||
      e.state === 'grabbed' ||
      e.state === 'thrown' ||
      e.staggerTimer > 0 ||
      e.currentAttack
    ) {
      if (e.staggerTimer > 0) {
        e.vx *= Math.pow(0.84, dt * 60);
      }
      return;
    }

    // Brief entry portal grace: let enemies notice the gate before charging immediately
    if (this.entryPortal?.isEnemyAwarenessHeld()) {
      e.vx *= Math.pow(0.82, dt * 60);
      e.facing = this.player.x >= e.x ? 1 : -1;
      e.state = 'idle';
      return;
    }

    // Enemies lose aggro while Denrai is stealthed!
    if (this.denraiStealthTimer > 0) {
      e.vx *= 0.86;
      e.state = 'idle';
      return;
    }

    const slowMult = (e.combatWeakenTimer > 0 ? resistSlow(0.7) : 1.0) *
      this.controlMoveMultiplier(e);
    const berserkerFrenzy = e.archetype === 'berserker' && e.hp / Math.max(1, e.maxHp) <= 0.5 ? 1.28 : 1.0;
    const archSpeed = e.archetype === 'void_archer' || e.archetype === 'slag_guard'
      ? BESTIARY_CATALOG[e.archetype].baseStats.speed
      : e.isBoss
      ? e.archetype === 'boss_ignis'
        ? 242
        : e.archetype === 'boss_raiden' || e.archetype === 'boss_eclipse'
        ? 305
        : 278
      : e.archetype === 'assassin'
      ? 330
      : e.archetype === 'shield'
      ? 215
      : e.archetype === 'berserker'
      ? 248 * berserkerFrenzy
      : 255;
    const tacticalDecision =
      this.activeExpansionMap?.aiPacing === 'TACTICAL_SLOW' && this.tacticalAi.isActive()
        ? this.tacticalAi.getDecision(e)
        : null;
    const playerHasMapDisadv = Boolean(this.mapPhysics?.getHudAlert());
    const squadDir = computeSquadTacticalDirective(e, this.enemies, aiTarget, playerHasMapDisadv);
    const punishOpening = aiTarget.staggerTimer > 0 || aiTarget.state === 'getup' || aiTarget.state === 'stunned';
    const baseSpeed =
      archSpeed *
      slowMult *
      this.mapPhysics.getEnemyMoveMult(e.id, e.isBoss) *
      (this.arenaEnv?.getEnemyMoveSpeedMult(e.x, this.isFighterGrounded(e), e.isBoss) ?? 1) *
      (this.squadAi?.getEliteSpeedMult(e.id) ?? 1) *
      squadDir.flankBonusMult *
      (punishOpening ? 1.15 : 1) *
      (isPveEnemy(e) ? PVE_BALANCE.moveSpeed : 1) *
      (tacticalDecision ? tacticalDecision.moveSpeedMult : 1);
    const enemyTornadoPull = this.arenaEnv?.getTornadoPullForce(e.x, e.y, e.isBoss) ?? 0;
    if (Math.abs(enemyTornadoPull) > 1) e.vx += enemyTornadoPull * dt * 2.5;
    if (squadDir.guardBoost && e.blockCooldown <= 0 && e.guardHp > 25 && e.state === 'idle' && !e.currentAttack) {
      e.state = 'block';
      e.stateTime = 0;
      e.stateDuration = 0.65;
      e.vx *= 0.3;
      return;
    }
    const eliteSpecial = this.squadAi?.tryTriggerEliteSpecial(e, aiTarget.x, dt);
    if (eliteSpecial && !e.pendingEnemyAttack && !e.currentAttack) {
      e.facing = aiTarget.x >= e.x ? 1 : -1;
      this.vfx.spawnFloatingText(e.x, e.y - 120, eliteSpecial.label, eliteSpecial.color, 17);
      this.queueEnemyTelegraph(e, ENEMY_ATTACKS.enemyShieldBash, eliteSpecial.kind, eliteSpecial.windupSec, 0);
      return;
    }
    const voidMode = this.terrain.isVoidFloatingMode();
    const canWalkSafelyInDir = (fighter: Fighter, dir: 1 | -1): boolean => {
      if (!voidMode) return true;
      const ledge = this.terrain.getLedgeProximity(String(fighter.id), fighter.x, fighter.y, dir);
      return !ledge.onElevatedSurface || ledge.distToEdge > 36;
    };

    // Smarter AI: evade active Earthquakes (jump!) and roaming Tornadoes (sidestep!)
    if (!e.isBoss && this.arenaEnv?.isQuakeWarning() && this.isFighterGrounded(e) && e.aiJumpCooldown <= 0 && !e.currentAttack) {
      e.vy = JUMP_VELOCITY * 0.96;
      e.state = 'jump';
      e.stateTime = 0;
      e.aiJumpCooldown = 1.6;
      return;
    }
    const nearTornadoX = !e.isBoss ? (this.arenaEnv?.getNearestTornadoX(e.x, 125) ?? null) : null;
    if (nearTornadoX !== null && !e.currentAttack) {
      const evadeDir = safeEvadeDirection(e.x, nearTornadoX, this.arena.arenaLeft, this.arena.arenaRight, (dir) => canWalkSafelyInDir(e, dir));
      if (evadeDir) {
        e.facing = evadeDir;
        e.vx += (evadeDir * baseSpeed * 1.25 - e.vx) * Math.min(1, dt * 13);
        e.state = 'run';
        return;
      }
    }

    // Escape visible terrain danger before committing to a spell or attack.
    const danger = this.terrain.hazards.find((hazard) => !hazard.triggered && hazard.kind !== 'updraft' &&
      Math.abs(hazard.x - e.x) < hazard.width + 70);
    if (danger) {
      const direction = safeEvadeDirection(e.x, danger.x, this.arena.arenaLeft, this.arena.arenaRight,
        (dir) => canWalkSafelyInDir(e, dir));
      if (direction) {
        e.pendingEnemyAttack = null;
        e.telegraphTimer = 0;
        e.facing = direction;
        e.vx += (direction * baseSpeed * 1.2 - e.vx) * Math.min(1, dt * 14);
        e.state = 'run';
        return;
      }
    }

    // Boss Phase 2 Enrage (<50% HP) & Archetype Signature Specials (All 8 Enemies + All 5 Bosses)!
    if (e.isBoss && !e.phase2Announced && e.hp / e.maxHp <= 0.5) {
      e.phase2Announced = true;
      this.vfx.spawnAuraRing(e.x, e.y - 48, e.palette.outline, 185);
      this.vfx.spawnFloatingText(e.x, e.y - 126, 'PHASE 2 — CUỒNG NỘ!', 0xfef08a, 24);
      this.shakeIntensity = Math.max(this.shakeIntensity, 18);
      sound.playUltimateCharge();
      this.pushEvent('wave', `${e.name} — PHASE 2!`);
    }

    if (
      tryRunEnemySpecialBehavior({
        enemy: e,
        player: aiTarget,
        dt,
        wave: this.wave,
        groundY: this.arena.groundY,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        baseSpeed,
        hazards: this.hazards,
        beginAttack: (fighter, spec) => this.beginAttack(fighter, spec),
        queueTelegraphedAttack: (fighter, spec, kind, telegraphDuration, comboFollowup) =>
          this.queueEnemyTelegraph(fighter, spec, kind, telegraphDuration, comboFollowup ?? 0),
        spawnBlinkBeam: (x1, y1, x2, y2, outer, core) =>
          this.vfx.spawnBlinkBeam(x1, y1, x2, y2, outer, core),
        spawnFloatingText: (x, y, text, color, size) =>
          this.vfx.spawnFloatingText(x, y, text, color, size),
        spawnAuraRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
        canWalkInDir: (fighter, dir) => canWalkSafelyInDir(fighter, dir),
        resolveSafeBlinkPos: (bx, by) => {
          const dest = this.terrain.clampSafeVoidPosition(bx, by);
          return this.stoneStopsBlink(e, dest.x, dest.y) ? { x: e.x, y: e.y } : dest;
        },
      })
    ) {
      return;
    }

    // --- SMART BOT EVASION AI: Detect incoming lightning strikes & impenetrable shield, find escape route & flee! ---
    const urgentStrike = this.stormStrikes.find(
      (st) => st.phase === 'telegraph' && Math.abs(st.x - e.x) < 118
    );
    if (urgentStrike) {
      e.pendingEnemyAttack = null;
      e.telegraphTimer = 0;
      let fleeDir: 1 | -1 = e.x >= urgentStrike.x ? 1 : -1;
      if (e.x < this.arena.arenaLeft + 190) fleeDir = 1;
      else if (e.x > this.arena.arenaRight - 190) fleeDir = -1;
      else if (this.aetherStormTimer > 0 && Math.abs(e.x + fleeDir * 140 - this.player.x) < 130) {
        fleeDir = (fleeDir * -1) as 1 | -1;
      }
      if (!canWalkSafelyInDir(e, fleeDir)) {
        const opp = (fleeDir * -1) as 1 | -1;
        if (canWalkSafelyInDir(e, opp)) {
          fleeDir = opp;
        } else {
          e.vx *= 0.7;
          e.state = 'idle';
          return;
        }
      }

      const progress = urgentStrike.timer / Math.max(0.01, urgentStrike.telegraphDuration);
      if (progress > 0.42 && Math.abs(urgentStrike.x - e.x) < 76 && e.enemyDodgeCooldown <= 0) {
        const ledgeOk =
          !voidMode ||
          this.terrain.getLedgeProximity(String(e.id), e.x, e.y, fleeDir).distToEdge >= 105;
        if (ledgeOk) {
          e.state = 'dodge';
          e.stateTime = 0;
          e.stateDuration = 0.26;
          e.invincibleTimer = 0.3;
          e.enemyDodgeCooldown = e.isBoss ? 1.8 : 2.2;
          e.facing = fleeDir;
          e.vx = fleeDir * 680 * slowMult;
          sound.playDash(true);
          this.vfx.spawnDodgeArc(e.x, e.y, fleeDir, {
            outer: e.palette.slashOuter,
            mid: e.palette.slashMid,
            core: e.palette.slashCore,
          });
          this.vfx.spawnFloatingText(e.x, e.y - 102 * e.scale, 'NÉ SÉT!', 0x7dd3fc, 17);
          return;
        }
      }

      // Sprint rapidly out of the danger rune circle!
      e.facing = fleeDir;
      e.vx += (fleeDir * baseSpeed * 1.28 - e.vx) * Math.min(1, dt * 14);
      e.state = 'run';
      return;
    }

    // While Aether's 7s Impenetrable Protective Dome is active, smart bots KNOW not to suicide into it and flee/kite!
    if (this.characterId === 'aether' && this.aetherStormTimer > 0) {
      const distToAether = Math.abs(this.player.x - e.x);
      if (distToAether < 340) {
        let fleeDir: 1 | -1 = e.x >= this.player.x ? 1 : -1;
        if (e.x < this.arena.arenaLeft + 180) fleeDir = 1;
        else if (e.x > this.arena.arenaRight - 180) fleeDir = -1;
        if (!canWalkSafelyInDir(e, fleeDir)) {
          e.vx *= 0.72;
          e.state = 'idle';
          return;
        }
        e.facing = fleeDir;
        e.vx += (fleeDir * baseSpeed * 1.18 - e.vx) * Math.min(1, dt * 11);
        e.state = 'run';
        return;
      }
      e.vx *= 0.88;
      e.state = 'idle';
      return;
    }

    const dx = aiTarget.x - e.x;
    const dist = Math.abs(dx);
    e.facing = dx >= 0 ? 1 : -1;

    if (
      aiTarget.currentAttack &&
      dist < 175 &&
      e.blockCooldown <= 0 &&
      e.guardHp > 20 &&
      aiTarget.facing === (aiTarget.x < e.x ? 1 : -1) &&
      battleRandom() < dt * 3.8 * PVE_BALANCE.reactionRate * e.enemyBlockChance
    ) {
      e.pendingEnemyAttack = null;
      e.telegraphTimer = 0;
      e.state = 'block';
      e.stateTime = 0;
      e.stateDuration = 0.56;
      e.vx *= 0.35;
      return;
    }

    if (
      aiTarget.currentAttack &&
      aiTarget.currentAttack.heavy &&
      dist < 175 &&
      e.enemyDodgeCooldown <= 0 &&
      battleRandom() < dt * 2.2 * PVE_BALANCE.reactionRate * e.enemyDodgeChance
    ) {
      this.triggerEnemyDodge(e, aiTarget);
      return;
    }

    if (e.pendingEnemyAttack) {
      e.vx *= 0.85;
      if (e.telegraphTimer <= 0) {
        const atk = e.pendingEnemyAttack;
        e.pendingEnemyAttack = null;
        this.beginAttack(e, atk);
      }
      return;
    }

    e.aiCooldown -= dt * (this.isStageEnemy(e) ? PVE_BALANCE.stageRecoveryRate : 1) + (punishOpening ? dt * 0.35 : 0);
    e.aiStrafeTimer -= dt;
    if (e.aiStrafeTimer <= 0) {
      e.aiStrafeDir = battleRandom() < 0.5 ? 1 : -1;
      e.aiStrafeTimer = 0.6 + battleRandom() * 1.1;
    }

    const desiredRange = e.isBoss ? 115 : 88;
    const speed = baseSpeed;
    const dy = aiTarget.y - e.y; // negative => target ABOVE enemy; positive => target BELOW enemy
    const onGround = this.isFighterGrounded(e);
    const onPlatform = this.terrain.isStandingOnPlatform(e.x, e.y, e.dropThroughTimer, String(e.id));

    // --- PLATFORM-AWARE VERTICAL NAVIGATION (Enemies Jump Up, Ride Jump Pads & Drop Down Safely!) ---
    if (this.terrain.enabled) {
      if (dy < -42) {
        // Player is on a higher platform -> seek nearby Jump Pad or leap up (only if target rock is reachable in voidMode!)
        if (onGround && e.aiJumpCooldown <= 0) {
          const pad = dy < -135 ? this.terrain.findNearestJumpPad(e.x, 230) : null;
          if (pad && Math.abs(pad.x - e.x) > 26 && Math.abs(pad.x - e.x) < dist + 90) {
            const padDir: 1 | -1 = pad.x >= e.x ? 1 : -1;
            if (canWalkSafelyInDir(e, padDir)) {
              e.facing = padDir;
              e.vx += (padDir * speed * 1.15 - e.vx) * Math.min(1, dt * 11);
              e.state = 'run';
              return;
            }
          }
          if (dist < 390) {
            if (voidMode) {
              const jumpTarget = this.terrain.findReachableVoidJumpTarget(
                String(e.id),
                e.x,
                e.y,
                e.facing
              );
              if (jumpTarget && jumpTarget.dy < -12) {
                this.launchWalkingEnemyVoidJump(e, jumpTarget.targetX, jumpTarget.targetY, speed);
                return;
              }
            } else {
              const jumpBoost = e.isBoss ? 1.14 : e.archetype === 'assassin' ? 1.12 : 1.07;
              e.vy = JUMP_VELOCITY * jumpBoost;
              e.vx = e.facing * Math.max(Math.abs(e.vx), speed * 0.85);
              e.state = 'jump';
              e.stateTime = 0;
              e.aiJumpCooldown = e.isBoss ? 0.82 : 1.02;
              this.vfx.spawnDust(e.x, e.y, 0, 5);
            }
          }
        }
      } else if (
        dy > 48 &&
        onPlatform &&
        e.aiJumpCooldown <= 0 &&
        dist < 360 &&
        this.terrain.hasSurfaceBelow(e.x, e.y)
      ) {
        // Player is below AND there is a solid rock/floor underneath -> drop through cleanly!
        this.terrain.clearFighterStanding(String(e.id));
        e.dropThroughTimer = 0.28;
        e.y += 6;
        e.vy = 145;
        e.state = 'fall';
        e.aiJumpCooldown = 0.72;
      }
    }

    const hasToken = tacticalDecision
      ? tacticalDecision.hasToken
      : hasEnemyAttackToken(e, this.enemies, aiTarget.x);
    const effectiveRange = tacticalDecision
      ? tacticalDecision.mode === 'STALK'
        ? tacticalDecision.desiredSpacing
        : desiredRange
      : hasToken
      ? desiredRange
      : desiredRange + 95;

    let desiredVx = 0;
    let desiredMoveState: 'run' | 'walk' | 'idle' = 'idle';
    let wantCrossGapToPlayer = false;

    if (tacticalDecision && tacticalDecision.mode === 'STALK') {
      if (dist > tacticalDecision.desiredSpacing + 28) {
        desiredVx = e.facing * baseSpeed;
        desiredMoveState = 'walk';
        wantCrossGapToPlayer = true;
      } else if (dist < tacticalDecision.desiredSpacing - 32) {
        desiredVx = -e.facing * baseSpeed * 0.75;
        desiredMoveState = 'walk';
      } else {
        desiredVx = tacticalDecision.strafeDir * baseSpeed * 0.62;
        desiredMoveState = 'walk';
      }
    } else if (dist > effectiveRange + 26) {
      desiredVx = e.facing * speed * (hasToken ? 1 : 0.78);
      desiredMoveState = hasToken ? (tacticalDecision ? 'walk' : 'run') : 'walk';
      wantCrossGapToPlayer = true;
    } else if (dist < effectiveRange - 35) {
      desiredVx = -e.facing * speed * 0.65;
      desiredMoveState = 'walk';
    } else {
      desiredVx = e.aiStrafeDir * (hasToken ? 85 : 108);
      desiredMoveState = Math.abs(desiredVx) > 25 ? 'walk' : 'idle';
    }

    // --- WALKING ENEMY LEDGE AWARENESS (Never steps off into void; only jumps if target rock is reachable!) ---
    if (voidMode && onPlatform && Math.abs(desiredVx) > 8) {
      const moveDir: 1 | -1 = desiredVx >= 0 ? 1 : -1;
      const ledge = this.terrain.getLedgeProximity(String(e.id), e.x, e.y, moveDir);
      if (ledge.onElevatedSurface && ledge.distToEdge <= 38) {
        if (wantCrossGapToPlayer && moveDir === e.facing) {
          const jumpTarget =
            e.aiJumpCooldown <= 0
              ? this.terrain.findReachableVoidJumpTarget(String(e.id), e.x, e.y, moveDir)
              : null;
          if (jumpTarget) {
            this.launchWalkingEnemyVoidJump(e, jumpTarget.targetX, jumpTarget.targetY, speed);
            return;
          }
          // No reachable rock across the gap (or jump on cooldown) -> halt cleanly at the edge!
          e.vx *= Math.pow(0.65, dt * 60);
          if (Math.abs(e.vx) < 14) e.vx = 0;
          e.state = 'idle';
        } else {
          // Strafing or backing away near cliff edge -> flip strafe inward and halt instead of stepping off!
          e.aiStrafeDir = -moveDir;
          e.vx *= Math.pow(0.65, dt * 60);
          if (Math.abs(e.vx) < 14) e.vx = 0;
          e.state = 'idle';
        }
      } else {
        e.vx += (desiredVx - e.vx) * Math.min(1, dt * (onGround ? 10 : 7));
        if (onGround) e.state = desiredMoveState;
      }
    } else {
      e.vx += (desiredVx - e.vx) * Math.min(1, dt * (onGround ? 10 : 7));
      if (onGround) e.state = Math.abs(e.vx) > 25 ? desiredMoveState : 'idle';
    }

    if (
      hasToken &&
      dist <= desiredRange + 42 &&
      Math.abs(dy) <= 84 &&
      e.aiCooldown <= 0 &&
      this.player.state !== 'death'
    ) {
      const picked = selectEnemyMeleeAttack(e);
      this.queueEnemyTelegraph(e, picked.spec, picked.telegraphKind, picked.telegraph, picked.comboFollowup);
      if (tacticalDecision && !e.isBoss) {
        this.tacticalAi.releaseTokenAfterAttack(e.id);
      }
      const isBossP2 = e.isBoss && e.hp <= e.maxHp * 0.5;
      e.aiCooldown = (isBossP2 ? 0.26 : e.isBoss ? 0.36 : 0.46) + battleRandom() * 0.26;
      if (onGround) e.state = 'idle';
    }
  }

  /**
   * Computes a clean ballistic arc so a walking enemy jumps cleanly from its current floating rock
   * onto a verified reachable target rock across a void gap.
   */
  private launchWalkingEnemyVoidJump(
    e: Fighter,
    targetX: number,
    targetY: number,
    baseSpeed: number
  ): void {
    const g = GRAVITY * this.terrain.gravityMult;
    const dy = targetY - e.y; // negative = jumping UP
    const jumpPeakHeight = Math.max(76, Math.max(0, -dy) + 52);
    const vy = -Math.min(Math.abs(JUMP_VELOCITY) * 1.15, Math.sqrt(2 * g * jumpPeakHeight));
    const tUp = -vy / g;
    const dropDist = Math.max(12, jumpPeakHeight + dy);
    const tDown = Math.sqrt((2 * dropDist) / g);
    const flightTime = Math.max(0.36, Math.min(1.05, tUp + tDown));
    const dx = targetX - e.x;
    const rawVx = dx / flightTime;
    const maxVx = Math.max(360, baseSpeed * 1.42);
    const clampedVx = Math.max(-maxVx, Math.min(maxVx, rawVx));

    this.terrain.clearFighterStanding(String(e.id));
    e.vx = clampedVx;
    e.vy = vy;
    e.facing = (dx >= 0 ? 1 : -1) as 1 | -1;
    e.state = 'jump';
    e.stateTime = 0;
    e.aiJumpCooldown = e.isBoss ? 0.85 : 1.08;
    this.vfx.spawnDust(e.x, e.y, 0, 6);
  }

  private renderShowcaseSpotlight(): void {
    const g = this.showcaseSpotlightGfx;
    g.clear();
    if (!this.player) return;
    const char = CHARACTER_DEFINITIONS[this.characterId];
    const col = char.palette.outline;
    const core = char.palette.slashCore;
    const px = this.player.x;
    const gy = this.arena.groundY;
    const pulse = 0.82 + 0.18 * Math.sin(this.clock * 2.8);

    // Volumetric overhead spotlight cone tailored to active hero color
    g.moveTo(px - 44, gy - 470)
      .lineTo(px + 44, gy - 470)
      .lineTo(px + 185, gy + 18)
      .lineTo(px - 185, gy + 18)
      .closePath()
      .fill({ color: col, alpha: 0.14 * pulse });

    g.moveTo(px - 22, gy - 470)
      .lineTo(px + 22, gy - 470)
      .lineTo(px + 112, gy + 12)
      .lineTo(px - 112, gy + 12)
      .closePath()
      .fill({ color: core, alpha: 0.11 * pulse });

    // Glowing elliptical pedestal pool & concentric rings under hero feet
    g.ellipse(px, gy + 4, 128, 22).fill({ color: col, alpha: 0.28 * pulse });
    g.ellipse(px, gy + 4, 78, 12).fill({ color: core, alpha: 0.22 * pulse });
    g.ellipse(px, gy + 4, 118, 19).stroke({ width: 2.2, color: col, alpha: 0.72 * pulse });
    g.ellipse(px, gy + 4, 146, 25).stroke({ width: 1.2, color: core, alpha: 0.35 * pulse });
  }

  // --- Camera & Screen Flash ---

  private updateCamera(rawDt: number): void {
    if (!this.app) return;
    const w = this.app.screen.width;
    const h = this.app.screen.height;

    const lobby = this.phase === 'lobby';
    const solo = lobby && (this.showcaseMode || this.lobbyIdleTimer > 1.35);
    if (this.lobbyArt) {
      const art = this.lobbyArt;
      art.visible = lobby;
      this.arena.root.renderable = !lobby;
      if (lobby) {
        art.scale.set(Math.max(w / art.texture.width, h / art.texture.height));
        art.position.set(w / 2, h / 2);
      }
    }
    if (lobby && this.enemies[0]) this.enemies[0].renderer.container.visible = !solo;

    let focusX = this.player.x + this.player.facing * 50;
    let focusY = this.arena.groundY - 125;

    if (this.phase === 'lobby') {
      if (solo) {
        focusX = this.player.x;
        focusY = this.arena.groundY - 94;
      } else {
        // Frame the live Lobby Preview stage slightly lower-center so top/bottom panels don't block the character!
        focusX = LOBBY_CAM_X;
        focusY = this.arena.groundY - 110;
      }
    } else if (this.styleFinisher.finisher.active) {
      focusX = this.styleFinisher.finisher.targetX;
      focusY = this.styleFinisher.finisher.targetY - 68;
    } else {
      const nearest = this.findNearestEnemy(this.player.x);
      if (nearest && Math.abs(nearest.x - this.player.x) < 580) {
        focusX = this.player.x * 0.68 + nearest.x * 0.32;
      }
      const airLift = Math.max(0, this.arena.groundY - this.player.y) * 0.34;
      focusY = this.arena.groundY - 125 - airLift;
      // Cinematic framing during the Long Pháo windup and release.
      const cineFocus = this.cinematicMotion.cameraState.focusWeight;
      if (cineFocus > 0.005) {
        focusX = focusX + (this.player.x - focusX) * cineFocus;
        focusY = focusY + (this.player.y - 78 - focusY) * cineFocus;
      }
    }

    const huyiyangWideView = this.characterId === 'huyiyang' && this.player.hp > 0 &&
      (this.huyiyang.chargeStanceActive || this.huyiyang.isUltActive());
    this.camX += (focusX - this.camX) * (1 - Math.exp(-7 * rawDt));
    this.camY += (focusY - this.camY) * (1 - Math.exp(-6.5 * rawDt));
    const baseScale = Math.max(0.66, Math.min(1.02, w / 1420));
    let effectiveTargetZoom = this.targetZoom;
    if (solo) {
      effectiveTargetZoom = Math.min(h / (this.showcaseMode ? 540 : 345), w / 500) / baseScale;
    } else if (this.phase === 'playing') {
      if (this.styleFinisher.finisher.active) {
        effectiveTargetZoom = 1.32;
      } else {
        if (this.player.state === 'aodawaSkillE' && this.player.aodawaLeap) {
          effectiveTargetZoom /= AODAWA_E.vision;
        }
        if (this.characterId === 'juraen' && (this.juraen.aimingE || this.juraen.isLeaping())) {
          effectiveTargetZoom /= JURAEN_E_VISION_MULT;
        }
        if (this.characterId === 'achiko' && (this.player.state === 'achikoAimQ' ||
          this.player.state === 'achikoSkillQ' || this.sonLam.quickdraw)) {
          effectiveTargetZoom = Math.min(effectiveTargetZoom, 1 / ACHIKO_Q.widerView);
        }
        if (this.characterId === 'ronin' && (this.roninAimingQTimer > 0 || this.roninQPostFireTimer > 0)) {
          effectiveTargetZoom = Math.min(effectiveTargetZoom, 0.71); // +40% Wider Map Vision for Ronin Q!
        }
        if (huyiyangWideView) effectiveTargetZoom /= HUYIYANG_Q_VISION;
        if (this.characterId === 'denrai') {
          const vision = Math.max(
            this.denraiFocusTimer > 0 ? 1.3 : 1,
            this.denraiStealthTimer > 0 ? DENRAI_E.vision : 1,
            this.player.state === 'denraiHighNoon' ? DENRAI_Q.vision : 1,
          );
          effectiveTargetZoom = Math.min(effectiveTargetZoom, 1 / vision);
        }
        if (this.characterId === 'takayo' && this.takayo.hasVisionBoost() && this.aetherStormTimer <= 0) {
          effectiveTargetZoom = Math.min(effectiveTargetZoom, 0.82); // +20% Wider Vision!
        }
      }
    }
    if (this.phase !== 'lobby') effectiveTargetZoom = defaultGameplayZoom(effectiveTargetZoom);
    if (this.characterId === 'aodawa' && this.phase === 'playing') effectiveTargetZoom /= AODAWA_BASIC.vision;
    if (this.characterId === 'takiiro' && this.phase === 'playing' && !this.takiiro.isUltVisionActive()) {
      effectiveTargetZoom /= TAKIIRO_CONFIG.defaultVisionMult;
    }
    this.camZoom += (effectiveTargetZoom - this.camZoom) * (1 - Math.exp(-6.5 * rawDt));
    this.camTilt += (this.targetCamTilt - this.camTilt) * (1 - Math.exp(-7.5 * rawDt));

    const enaderVisionDivisor =
      this.phase === 'playing' && this.characterId === 'enader'
        ? Math.max(1, this.cinematicMotion.cameraState.enaderVisionDivisor)
        : 1;
    const takiiroVisionDivisor =
      this.phase === 'playing' && this.characterId === 'takiiro'
        ? Math.max(1, this.cinematicMotion.cameraState.takiiroVisionDivisor)
        : 1;
    const expandedVisionDivisor = Math.max(enaderVisionDivisor, takiiroVisionDivisor);

    const mujinkafuDrawnUlt = this.mujinkafu.drawingQ || this.player.state === 'mujinkafuUltSheathe';
    const zhimingDrawnUlt = this.zhiming.drawingQ || this.zhiming.greatDragon.active;
    const drawnMult = Math.max(
      mujinkafuDrawnUlt ? DRAWN_ULTIMATE_RANGE_MULT : 1,
      zhimingDrawnUlt ? ZHIMING_Q_VISION_MULT : 1
    );
    const zoom = baseScale * this.camZoom /
      drawnMult /
      (this.phase === 'playing' && this.moutte.hasVision ? MOUTTE.vision : 1) /
      expandedVisionDivisor;

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.2) {
      shakeX = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.82, rawDt * 60);
    } else {
      this.shakeIntensity = 0;
    }

    // Pivot at camera focus; in Solo Hero Showcase center hero inside the expanded Left 52% Radial Stage!
    const anchorX =
      this.phase === 'lobby' && this.showcaseMode ? (w >= 960 ? w * 0.26 : w * 0.5) : w * 0.5;
    const anchorY = lobby
      ? h * (this.showcaseMode ? 0.615 : 0.734) - (this.arena.groundY - this.camY) * zoom
      : h * 0.58;

    if (
      this.phase === 'playing' &&
      this.wideMapCamera.isActive() &&
      this.activeExpansionMap &&
      this.activeExpansionMap.worldWidth > w
    ) {
      const baseWideZoom = this.characterId === 'huyiyang'
        ? Math.min(1, this.camZoom / defaultGameplayZoom(this.targetZoom))
        : this.characterId === 'takiiro' && !this.takiiro.isUltVisionActive()
        ? 1 / TAKIIRO_CONFIG.defaultVisionMult
        : 1;
      const wideZoom = baseWideZoom / expandedVisionDivisor;
      this.world.scale.set(wideZoom);
      this.world.rotation = 0;
      this.world.pivot.y = 0;
      this.world.position.y = shakeY + this.lastFeelOffsets.shakeY + this.lastFeelOffsets.punchY +
        (1 - wideZoom) * this.arena.groundY;
      this.wideMapCamera.update(this.world, this.player.x, w, rawDt, wideZoom);
      return;
    }

    // Clamp expanded Enader/Takii-ro +40% Vision viewport strictly inside the 5000px (100m) arena bounds
    if (this.phase === 'playing' && expandedVisionDivisor > 1.005) {
      const arenaW = this.arena.arenaRight - this.arena.arenaLeft;
      const halfViewW = (w * 0.5) / Math.max(0.1, zoom);
      if (halfViewW * 2 >= arenaW) {
        this.camX = (this.arena.arenaLeft + this.arena.arenaRight) * 0.5;
      } else {
        this.camX = Math.max(
          this.arena.arenaLeft + halfViewW,
          Math.min(this.arena.arenaRight - halfViewW, this.camX)
        );
      }
    }

    this.world.pivot.set(this.camX, this.camY);
    this.world.position.set(
      anchorX + shakeX + this.lastFeelOffsets.shakeX + this.lastFeelOffsets.punchX,
      anchorY + shakeY + this.lastFeelOffsets.shakeY + this.lastFeelOffsets.punchY
    );
    this.world.scale.set(zoom);
    this.world.rotation = this.camTilt;
  }

  private renderScreenFlash(rawDt: number): void {
    const screen = this.app?.screen ?? this.sharedScreen;
    if (!screen) return;
    const g = this.screenFlash;
    g.clear();
    const { width: w, height: h } = screen;

    if (this.ultimateDimAlpha > 0.01) {
      g.rect(0, 0, w, h).fill({ color: 0x05020a, alpha: this.ultimateDimAlpha });
      this.ultimateDimAlpha = Math.max(0, this.ultimateDimAlpha - rawDt * 1.15);
    }

    if (this.cinematicMotion.cameraState.flashAlpha > 0.005) {
      g.rect(0, 0, w, h).fill({
        color: this.cinematicMotion.cameraState.flashColor,
        alpha: this.cinematicMotion.cameraState.flashAlpha,
      });
    }

    // Enader [E] City Illusion +40% Scoped Recon Corner Brackets (subtle HUD framing, never obscures arena)
    const enaderDiv = this.cinematicMotion.cameraState.enaderVisionDivisor;
    if (this.phase === 'playing' && this.characterId === 'enader' && enaderDiv > 1.01) {
      const visionAlpha = Math.max(0, Math.min(1, (enaderDiv - 1) / (ENADER_CONFIG.cityVisionZoomDivisor - 1)));
      drawEnaderCityHudOverlay(g, w, h, visionAlpha, this.clock);
    }

    // Takii-ro [Q] Weightless Meteor +40% Gravity Field Corner Framing
    const takiiroDiv = this.cinematicMotion.cameraState.takiiroVisionDivisor;
    if (this.phase === 'playing' && this.characterId === 'takiiro' && takiiroDiv > 1.01) {
      const visionAlpha = Math.max(0, Math.min(1, (takiiroDiv - 1) / (TAKIIRO_CONFIG.qVisionZoomDivisor - 1)));
      drawTakiiroUltHudOverlay(g, w, h, visionAlpha, this.clock);
    }

    // Mujinkafu Q VÔ HÌNH TRẢM — High-Contrast Monochrome Drawing Frame Overlay!
    if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ) {
      g.rect(0, 0, w, h).fill({ color: 0x05060a, alpha: 0.52 });
      g.rect(14, 14, w - 28, h - 28).stroke({ width: 3, color: 0xf8fafc, alpha: 0.85 });
      // Real-time shrinking progress bar along top edge of monochrome frame (3.7s!)
      const frac = Math.max(0, Math.min(1, this.mujinkafu.drawTimer / MUJINKAFU_Q_DRAW_DURATION));
      g.rect(18, 18, (w - 36) * frac, 5).fill({ color: 0xffffff, alpha: 0.94 });
    }

    // Chronos Q ĐÓNG BĂNG THỜI GIAN — Serene Gold & Cyan Stasis Frame!
    if (this.characterId === 'chronos' && this.chronos.isTimeStopped()) {
      g.rect(0, 0, w, h).fill({ color: 0x081a2c, alpha: 0.32 });
      g.rect(14, 14, w - 28, h - 28).stroke({ width: 3, color: 0xfbbf24, alpha: 0.72 });
      const frac = Math.max(0, Math.min(1, this.chronos.timeStopTimer / CHRONOS_TIME_STOP_SECONDS));
      g.rect(18, 18, (w - 36) * frac, 5).fill({ color: 0x38bdf8, alpha: 0.92 });
    }

    // ZhiMing Q LONG ĐẠO CỬU THIÊN — Phase 1 Vermilion-Gold Dragon Path Frame & Phase 2 Darkening!
    if (this.characterId === 'zhiming' && this.zhiming.drawingQ) {
      g.rect(0, 0, w, h).fill({ color: 0x1a0804, alpha: 0.42 });
      g.rect(14, 14, w - 28, h - 28).stroke({ width: 3, color: 0xfacc15, alpha: 0.88 });
      const frac = Math.max(0, Math.min(1, this.zhiming.drawTimer / ZHIMING_Q_DRAW_DURATION));
      g.rect(18, 18, (w - 36) * frac, 5).fill({ color: 0xf97316, alpha: 0.95 });
    } else if (this.characterId === 'zhiming' && this.zhiming.greatDragon.active) {
      g.rect(0, 0, w, h).fill({ color: 0x0c0402, alpha: 0.3 });
    }

    // Denrai HIGH NOON Western Sunset Atmosphere + Cinematic Diagonal Screen Cut-In!
    if (this.highNoonSunsetAlpha > 0.01) {
      g.rect(0, 0, w, h).fill({ color: 0x451205, alpha: this.highNoonSunsetAlpha * 0.58 });
      // Top & bottom cinematic widescreen bars
      const barH = h * 0.1 * Math.min(1, this.highNoonSunsetAlpha * 2.2);
      g.rect(0, 0, w, barH).fill({ color: 0x050308, alpha: 0.92 });
      g.rect(0, h - barH, w, barH).fill({ color: 0x050308, alpha: 0.92 });
      this.highNoonSunsetAlpha = Math.max(0, this.highNoonSunsetAlpha - rawDt * 0.52);
    }

    // Diagonal screen slash removed — Denrai Q uses true Dutch-angle camera rotation + backflip barrage!
    this.highNoonDiagonalSlash = 0;

    if (this.screenFlashAlpha > 0.01) {
      g.rect(0, 0, w, h).fill({ color: this.screenFlashColor, alpha: this.screenFlashAlpha });
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - rawDt * 2.4);
    }

    // Sakuga Ink Impact Frames & Cinematic Finisher Letterbox / Screen Cleave
    this.styleFinisher.renderScreenOverlay(g, w, h);

    if (this.secondary) return;
    // Programmatic aim vector and reticle indicator
    if (this.phase === 'playing' && this.virtualAimActive && this.virtualAimWorld && this.player) {
      const zoom = this.world.scale.x || 1;
      const toScreen = (wx: number, wy: number) => {
        const dx = wx - this.world.pivot.x;
        const dy = wy - this.world.pivot.y;
        const cos = Math.cos(this.world.rotation);
        const sin = Math.sin(this.world.rotation);
        return {
          x: this.world.x + (dx * cos - dy * sin) * zoom,
          y: this.world.y + (dx * sin + dy * cos) * zoom,
        };
      };
      const from = toScreen(this.player.x, this.player.y - 52);
      const to = toScreen(this.virtualAimWorld.x, this.virtualAimWorld.y);
      const accent = CHARACTER_DEFINITIONS[this.characterId].palette.outline;
      g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 3, color: accent, alpha: 0.72 });
      g.circle(to.x, to.y, 18).stroke({ width: 2.5, color: accent, alpha: 0.92 });
      g.circle(to.x, to.y, 5).fill({ color: 0xffffff, alpha: 0.95 });
    }
  }

  private getComboStepNumber(): number {
    if (!this.player?.currentAttack) return 0;
    const st = this.player.currentAttack.state;
    const match = st.match(/(\d)$/);
    return match ? Number(match[1]) : 0;
  }

  private triggerGNyxPuppetSync(spec: AttackSpec): void {
    if (!this.player) return;
    this.gnyx.triggerPuppetBasicAttack(spec.damage, spec.state === 'gnyxAttack3', {
      playerX: this.player.x,
      playerY: this.player.y,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isElite: !e.isBoss && e.maxHp >= 150 && !e.isDummy,
        isDummy: e.isDummy,
        state: e.state,
        isAttackingActive: false,
        attackDamage: 0,
      })),
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      dealDirectDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, isSpread) => {
        this.applyGNyxDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, Boolean(isSpread));
      },
      spawnAuraRing: (x, y, color, radius) => this.vfx.spawnAuraRing(x, y, color, radius),
      spawnFloatingText: (x, y, text, color, size) => this.vfx.spawnFloatingText(x, y, text, color, size),
      pushEvent: (label) => this.pushEvent('gnyx', label),
    });
  }

  private applyGNyxDirectDamage(
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    isStageSpread: boolean
  ): void {
    const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
    if (!target || target.hp <= 0) return;
    const robot = this.isTakayoRobot(target);
    if (isStageSpread && robot) return;
    const dmg = Math.max(1, this.mode === 'pvp_local' ? rawDmg : this.mitigateRobotBonus(rawDmg, target, false));
    this.subtractFighterHp(target, dmg);
    target.flashTimer = 0.1;
    if (!robot && !target.isBoss && !target.isDummy) {
      if (kbX !== 0) target.vx = kbX;
      if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
    }
    if (stunSec > 0 && !this.isFighterControlImmune(target) && !this.isEnemyHardControlImmune(target) &&
      !target.isBoss && !target.isDummy) {
      target.stunTimer = Math.max(target.stunTimer, stunSec);
      target.state = 'stunned';
      target.currentAttack = null;
    }
    this.vfx.spawnImpact(
      target.x,
      target.y - 48,
      this.player.facing,
      this.player.palette,
      heavy,
      this.stats.vfxScale * (isStageSpread ? 0.72 : 0.95)
    );
    if (!isStageSpread) {
      this.vfx.spawnFloatingText(target.x, target.y - 84, `${dmg}`, heavy ? 0xe0f2fe : 0xf0abfc, heavy ? 20 : 15);
      this.combo++;
      this.comboTimer = 2.6;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.gnyx.propagateStageDamage(
        target.id,
        dmg,
        (id, d, kx, ky, st, hv, sp) => this.applyGNyxDirectDamage(id, d, kx, ky, st, hv, Boolean(sp)),
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
      );
    }
    if (target.hp <= 0 && !target.isDummy) {
      this.handleEnemyKilled(this.player, target, (Math.sign(kbX) || this.player.facing) as 1 | -1);
    }
  }

  private juraenAimReach(enteringE = false): number {
    return this.characterId === 'juraen' && this.juraen.form === 'lance' && (enteringE || this.juraen.aimingE)
      ? 340 * JURAEN_E_VISION_MULT : 340;
  }

  private tryJuraenSprint(): void {
    const p = this.player;
    if (!p || this.isPlayerActionLocked(p) || this.juraen.isBusy() || !this.juraen.startSprint()) return;
    this.vfx.spawnAuraRing(p.x, p.y - 30, 0x2dd4bf, 60);
    sound.playDash(false);
  }

  private confirmJuraenLeap(targetX?: number): void {
    const p = this.player;
    if (this.isPlayerActionLocked(p)) return;
    const pinX = targetX ?? (this.hasMousePos ? this.getMouseWorldPos().x : p.x + p.facing * 360);
    const res = this.juraen.confirmELeap(
      p.x, p.y, pinX, this.arena.arenaLeft, this.arena.arenaRight,
      () => sound.playJuraenHookBlast(),
      (label) => this.pushEvent('juraen', label),
    );
    p.invincibleTimer = res.duration;
    if (this.phase === 'playing') {
      this.skillECooldown = CHARACTER_DEFINITIONS.juraen.stats.baseCdE * this.getEffectiveCooldownMult();
    }
    this.beginAttack(p, { ...PLAYER_ATTACKS.juraenLeapDive, duration: res.duration + 0.08 }, res.facing);
  }

  private tryJuraenTransform(): void {
    if (!this.player) return;
    if (
      this.juraen.toggleForm(
        this.player.x,
        this.player.y,
        (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
        (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
      )
    ) {
      this.beginAttack(this.player, PLAYER_ATTACKS.juraenTransform);
      sound.playJuraenTransform();
    }
  }

  private fireJuraenAimedSpear(playShoot: (heavy: boolean) => void): void {
    const p = this.player;
    const facing = this.juraen.fireQSpear(
      p.x,
      p.y,
      playShoot,
      (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
      (label) => this.pushEvent('juraen', label)
    );
    this.finishJuraenSpearThrow(facing);
  }

  private finishJuraenSpearThrow(facing: 1 | -1): void {
    if (this.phase === 'playing') {
      this.energy = 0;
      this.skillQCooldown = CHARACTER_DEFINITIONS.juraen.stats.baseCdQ * this.getEffectiveCooldownMult();
      this.applySkillHpCost();
    }
    this.beginAttack(this.player, PLAYER_ATTACKS.juraenThrowQ, facing);
  }

  private fireJuraenCannonBasic(isAir: boolean, aimTarget?: Vec2): void {
    const p = this.player;
    const spec = isAir ? PLAYER_ATTACKS.juraenAirCannon : PLAYER_ATTACKS.juraenCannonShot;
    this.beginAttack(p, spec, this.getPointFacing(p, aimTarget, 16));
    const muzzle: Vec2 = {
      x: p.x + p.facing * 48,
      y: p.y - 50,
    };
    const res = this.juraen.fireCannonShot(
      muzzle,
      p.facing,
      isAir,
      aimTarget ?? null,
      (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
      (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s)
    );
    sound.playJuraenPressureShot(res.isCrit || !res.isWeakVent);
    if (this.phase === 'playing') {
      this.energy = Math.min(this.maxEnergy, this.energy + (res.isWeakVent ? 4 : 10) * this.stats.energyGainMult);
    }
  }

  private getJuraenEnemyTargets() {
    return this.enemies.map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      scale: e.scale,
      hp: e.hp,
      maxHp: e.maxHp,
      armor: e.armor,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
      invincibleTimer: e.invincibleTimer,
    }));
  }

  private isJuraenAlternateBasic(state: FighterState): boolean {
    return state.startsWith('juraenDagger') || state === 'juraenAirDagger' ||
      state === 'juraenCannonShot' || state === 'juraenAirCannon';
  }

  private applyJuraenDirectDamage(
    enemyId: number,
    rawDmg: number,
    armorPenPct: number,
    kbX: number,
    kbY: number,
    heavy: boolean,
    tag?: string
  ): void {
    const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
    if (!target) return;
    const effArmor = Math.max(0, target.armor * (1 - armorPenPct));
    const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effArmor))));
    target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
    target.flashTimer = 0.1;
    if (!target.isBoss && !target.isDummy) {
      if (kbX !== 0) target.vx = kbX;
      if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
    }
    this.vfx.spawnImpact(
      target.x,
      target.y - 48,
      this.player.facing,
      this.player.palette,
      heavy,
      this.stats.vfxScale
    );
    this.spawnDamageNumber(target.x, target.y - 84, dmg, {
      kind: armorPenPct >= 0.2 ? 'pierce' : 'physical',
      heavy,
    });
    this.combo++;
    this.comboTimer = 2.6;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (target.hp <= 0 && !target.isDummy) {
      this.handleEnemyKilled(this.player, target, (Math.sign(kbX) || this.player.facing) as 1 | -1);
    }
  }

  private tryMujinkafuSheathe(): void {
    if (!this.player) return;
    if (this.mujinkafu.triggerSheatheR(this.buildMujinkafuCtx())) {
      if (!this.mujinkafu.drawingQ && this.player.state !== 'mujinkafuUltSheathe') {
        this.beginAttack(this.player, PLAYER_ATTACKS.mujinkafuSheathe);
      }
    }
  }

  private buildMujinkafuCtx(): MujinkafuUpdateContext {
    return {
      hideQPath: this.mode === 'pvp_local' && this.secondary,
      playerX: this.player.x,
      playerY: this.player.y,
      playerFacing: this.player.facing,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        armor: e.armor,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      dealDirectDamage: (enemyId, rawDmg, armorPenPct, kbX, kbY, stunSec, heavy, tag) => {
        const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
        if (!target || target.hp <= 0) return;
        const robot = this.isTakayoRobot(target);
        const bonusArmor = robot && this.mode !== 'pvp_local' ? TAKAYO_ROBOT_BONUS_ARMOR : 0;
        const effArmor = Math.max(0, (target.armor + bonusArmor) * (1 - armorPenPct));
        const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effArmor))));
        this.subtractFighterHp(target, dmg);
        target.flashTimer = 0.12;
        if (!this.isFighterControlImmune(target) && !this.isEnemyHardControlImmune(target) &&
          !target.isBoss && !target.isDummy) {
          if (kbX !== 0) target.vx = kbX;
          if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
          if (stunSec > 0) {
            target.stunTimer = Math.max(target.stunTimer, stunSec);
            target.state = 'stunned';
            target.currentAttack = null;
          }
        }
        this.vfx.spawnImpact(target.x, target.y - 48, this.player.facing, this.player.palette, heavy, this.stats.vfxScale);
        this.spawnDamageNumber(target.x, target.y - 88, dmg, {
          kind: armorPenPct >= 0.2 ? 'pierce' : 'physical',
          heavy,
        });
        this.combo++;
        this.comboTimer = 2.6;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        if (target.hp <= 0 && !target.isDummy) {
          this.handleEnemyKilled(this.player, target, (Math.sign(kbX) || this.player.facing) as 1 | -1);
        }
      },
      stunOrSlowEnemy: (enemyId, stunSec, bossSlowSec, tag) => {
        const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
        if (!target || target.hp <= 0 || this.isFighterControlImmune(target)) return;
        if (target.isBoss || this.isEnemyHardControlImmune(target)) {
          target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, bossSlowSec);
        } else if (!target.isDummy) {
          target.stunTimer = Math.max(target.stunTimer, stunSec);
          target.state = 'stunned';
          target.currentAttack = null;
        }
        this.vfx.spawnFloatingText(target.x, target.y - 96, tag, 0xcbd5e1, 17);
      },
      canBlinkTo: (x, y) => !this.stoneStopsBlink(this.player, x, y, true),
      limitDashX: (x, y) => this.limitAodawaMovement(this.player.x, x, Math.min(this.player.y, y)),
      movePlayerTo: (x, y, facing, spawnGhost) => {
        if (spawnGhost) {
          this.vfx.spawnAfterimage(this.player.joints, 0xf8fafc, this.player.scale);
        }
        this.player.x = Math.max(this.arena.arenaLeft + 52, Math.min(this.arena.arenaRight - 52, x));
        this.player.y = y;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.facing = facing;
      },
      modifyEnergy: (delta) => {
        this.energy = Math.max(0, Math.min(this.maxEnergy, this.energy + delta));
      },
      addSkillECooldown: (extraSec) => {
        this.skillECooldown = Math.max(0, this.skillECooldown) + extraSec;
      },
      onQFinished: () => {
        this.beginAttack(this.player, PLAYER_ATTACKS.mujinkafuUltSheathe);
      },
      addShake: (a) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      triggerScreenFlash: (color, alpha) => {
        this.screenFlashColor = color;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
      },
      spawnAuraRing: (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label) => this.pushEvent('mujinkafu', label),
      playSlash: (step) => sound.playMujinkafuVoidSlash(step >= 4),
      playDash: () => sound.playMujinkafuVoidStep(),
      playBurst: () => sound.playMujinkafuSheathe(),
    };
  }

  private applyNewHeroDirectDamage(
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    opts?: {
      isPhysical?: boolean;
      isArmorPen?: boolean;
      forceCrit?: boolean;
      guardBreak?: boolean;
      tag?: string;
      bypassTimeStore?: boolean;
      preserveMotion?: boolean;
      extraLifesteal?: number;
    }
  ): void {
    const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
    if (!target || !this.player || target.hp <= 0 || target.killed || this.isDenraiStealthed(target)) return;
    const robot = this.isTakayoRobot(target);
    const physical = opts?.isPhysical ?? (CHARACTER_DEFINITIONS[this.characterId].stats.damageType !== 'magic');
    let dmg = Math.max(1, Math.round(this.mode === 'pvp_local' ? rawDmg : this.mitigateRobotBonus(rawDmg, target, physical)));
    if (robot && opts?.bypassTimeStore) return;
    // Chronos Q Time Stop: store all damage as Time Marks to detonate ALL AT ONCE (+25%) when time resumes!
    if (
      this.characterId === 'chronos' &&
      !opts?.bypassTimeStore &&
      this.chronos.tryStoreTimeDamage(target.id, dmg, target.x, target.y, (x, y, t, c, s) =>
        this.vfx.spawnFloatingText(x, y, t, c, s)
      )
    ) {
      target.flashTimer = 0.08;
      this.vfx.spawnImpact(target.x, target.y - 52, this.player.facing, this.player.palette, false, this.stats.vfxScale * 0.78);
      sound.playHit(false);
      this.combo++;
      this.comboTimer = 3.2;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      return;
    }
    if (!robot && opts?.isPhysical && target.physVulnTimer > 0) {
      dmg = Math.round(dmg * 1.05);
    }
    if (!robot && opts?.guardBreak) {
      target.guardHp = 0;
    }
    const penRate = opts?.isPhysical ? this.stats.armorPenPct : Math.max(this.stats.armorPenPct, this.stats.magicPenPct);
    if (penRate > 0 && target.armor > 0) {
      dmg = Math.round(dmg * (1 + penRate * 0.35));
    }
    const hpBefore = target.hp;
    this.subtractFighterHp(target, dmg);
    const totalLifesteal = this.stats.lifestealPct + this.relicMods.lifestealPct;
    const normalLeech = totalLifesteal > 0 ? Math.max(1, Math.round(dmg * totalLifesteal)) : 0;
    const extraLeech = (hpBefore - Math.max(0, target.hp)) * (opts?.extraLifesteal ?? 0);
    const totalHeal = Math.round((normalLeech + extraLeech) * (this.mapPhysics?.getPlayerHealMult() ?? 1));
    if (totalHeal > 0) healLivingFighter(this.player, totalHeal);
    if (this.stats.onHitSlowSec > 0) {
      target.slowTimer = Math.max(target.slowTimer, this.stats.onHitSlowSec);
    }
    if (this.stats.onHitBurnDps > 0) {
      target.burnTimer = Math.max(target.burnTimer, 2.5);
      target.burnDps = Math.max(target.burnDps, this.stats.onHitBurnDps);
    }
    target.flashTimer = 0.12;
    const controlImmune = this.isFighterControlImmune(target) || this.isEnemyHardControlImmune(target);
    if (!controlImmune && !opts?.preserveMotion) {
      target.vx = kbX;
      target.vy = Math.min(target.vy, kbY);
    }
    if (!controlImmune && stunSec > 0 && !target.isBoss && !target.isDummy) {
      target.currentAttack = null;
      target.pendingEnemyAttack = null;
      target.telegraphTimer = 0;
      target.state = 'stunned';
      target.stateTime = 0;
      target.stunTimer = Math.max(target.stunTimer, stunSec);
    } else if (stunSec > 0 && target.isBoss) {
      // Boss PvE Rule: immune to hard stun -> 25% slow!
      target.slowTimer = Math.max(target.slowTimer, 1.8);
    }
    if (opts?.forceCrit) {
      this.vfx.spawnImpactFlareAsset(target.x, target.y - 52, 0xfacc15, 0.42 * this.stats.vfxScale);
    }
    this.vfx.spawnImpact(
      target.x,
      target.y - 52,
      (Math.sign(kbX) || this.player.facing) as 1 | -1,
      this.player.palette,
      heavy || Boolean(opts?.forceCrit),
      this.stats.vfxScale
    );
    const heroDmgType = CHARACTER_DEFINITIONS[this.characterId].stats.damageType;
    const dmgKind = opts?.isArmorPen
      ? 'pierce'
      : opts?.isPhysical
      ? 'physical'
      : heroDmgType === 'magic'
      ? 'magic'
      : 'physical';
    this.spawnDamageNumber(target.x, target.y - 98 * target.scale, dmg, {
      kind: dmgKind,
      isCrit: Boolean(opts?.forceCrit),
      heavy,
    });
    sound.playHit(heavy || Boolean(opts?.forceCrit));
    this.combo++;
    this.comboTimer = 2.8;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (!robot && !target.isPlayer && target.archetype === 'duelist') {
      this.duelAi.onAiDamaged(dmg);
    }
    if (target.hp <= 0 && !target.isDummy) {
      this.handleEnemyKilled(this.player, target, (Math.sign(kbX) || this.player.facing) as 1 | -1);
    }
  }

  private startTakayoRocketPunch(f: Fighter, aim: Vec2): void {
    const dx = aim.x - f.x;
    const dy = aim.y - (f.y - 64 * f.scale);
    const facing = Math.abs(dx) > 6 ? dx > 0 ? 1 : -1 : f.facing;
    const tilt = Math.max(-1.12, Math.min(1.12, Math.atan2(dy, Math.max(12, Math.abs(dx)))));
    f.takayoRocketAngle = facing === 1 ? tilt : Math.PI - tilt;
    this.beginAttack(f, PLAYER_ATTACKS.takayoRocketPunchE, facing);
  }

  private aimTakayoRocketPose(f: Fighter, pose: Fighter['pose'], angle?: number): void {
    if (f.state !== 'takayoRocketPunchE' || angle === undefined || !Number.isFinite(angle)) return;
    const aim = Math.atan2(Math.cos(angle) * f.facing, Math.sin(angle));
    pose.upperArmR += (aim - Math.PI / 2) * 0.65;
    pose.lowerArmR += (aim - Math.PI / 2) * 0.35;
  }

  private updateTakayoRocketPunch(f: Fighter, spec: AttackSpec, dt: number, activeStart: number, activeEnd: number): void {
    if (f.stateTime >= f.stateDuration) {
      f.currentAttack = null;
      f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      f.takayoRocketAngle = undefined;
      return;
    }
    const angle = f.takayoRocketAngle ?? (f.facing === 1 ? 0 : Math.PI);
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    if (f.stateTime < activeStart || f.stateTime - dt >= activeEnd) {
      f.vx *= Math.pow(0.76, dt * 60);
      return;
    }
    if (!f.slashSpawned) {
      f.slashSpawned = true;
      sound.playTakayoMissile();
      this.shakeIntensity = Math.max(this.shakeIntensity, 7);
      this.vfx.spawnEmber(f.joints.elbowR.x, f.joints.elbowR.y, f.palette.slashMid);
      if (uy < 0) f.vy = Math.min(f.vy, uy * 480);
      else if (this.isAirborne(f)) f.vy = Math.max(f.vy, uy * 480);
    }
    f.vx = ux * TAKAYO_ROCKET_PUNCH.thrust;
    const origin = { x: f.x, y: f.y - 64 * f.scale };
    const reach = TAKAYO_ROCKET_PUNCH.reach * f.scale + Math.abs(f.vx * dt);
    const end = { x: origin.x + ux * reach, y: origin.y + uy * reach };
    const baseAtk = f.isPlayer ? this.stats.baseAtk : CHARACTER_DEFINITIONS.takayo.stats.baseAtk;
    const damage = Math.round(baseAtk * TAKAYO_ROCKET_PUNCH.attackScale * (f.isPlayer ? 1 : 1.55));
    const targets = f.isPlayer ? this.targetableEnemies() : this.getEnemyAttackTargets();
    for (const target of targets) {
      if (target.hp <= 0 || target.state === 'death' || f.hitTargets.has(target.id)) continue;
      const point = { x: target.x, y: target.y - 48 * target.scale };
      if ((point.x - origin.x) * ux + (point.y - origin.y) * uy < -12) continue;
      if (segmentDistance(point, origin, end) > TAKAYO_ROCKET_PUNCH.radius &&
        !segmentHitsHead(this.fighterHead(target), origin, end, TAKAYO_ROCKET_PUNCH.radius)) continue;
      if (this.limitAodawaMovement(f.x, target.x, Math.min(f.y, target.y)) !== target.x) continue;
      if (target.isPlayer ? this.checkPlayerDefenseNegation(f, target) : target.invincibleTimer > 0) continue;
      f.hitTargets.add(target.id);
      this.resolveIncomingHit(f, target, { ...spec, damage });
      if (target.hp <= 0 || target.state === 'block' || this.isFighterControlImmune(target) ||
        this.isEnemyHardControlImmune(target)) continue;
      if (target.isBoss) {
        target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 2);
      } else {
        const stun = target.isPlayer && this.mode === 'duel'
          ? this.duelAi.computeDiminishedPlayerStun(TAKAYO_ROCKET_PUNCH.stun)
          : !target.isPlayer && this.mode === 'duel'
            ? this.duelAi.computeDiminishedAiStun(TAKAYO_ROCKET_PUNCH.stun).duration : TAKAYO_ROCKET_PUNCH.stun;
        if (stun > 0) {
          target.state = 'stunned';
          target.stateTime = 0;
          target.currentAttack = null;
          target.pendingEnemyAttack = null;
          target.stunTimer = Math.max(target.stunTimer, stun);
        }
      }
      this.vfx.spawnImpactFlareAsset(point.x, point.y, 0xffdf9b, 0.42 * this.stats.vfxScale);
      this.vfx.spawnAuraRing(point.x, point.y, 0xff9b56, 85);
      this.shakeIntensity = Math.max(this.shakeIntensity, 13);
    }
  }

  private buildTakayoCtx() {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
        atkDebuffTimer: e.atkDebuffTimer,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      limitDashX: (x: number, y: number) => this.limitAodawaMovement(p.x, x, Math.min(p.y, y)),
      movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => {
        if (spawnGhost) this.vfx.spawnAfterimage(p.joints, p.palette.outline, p.scale);
        p.x = x;
        p.y = y;
        p.facing = facing;
      },
      applyTakayoDebuff: (enemyId: number, durationSec: number) => {
        const en = this.enemies.find((e) => e.id === enemyId);
        if (!en || this.isTakayoRobot(en)) return;
        en.atkDebuffTimer = Math.max(en.atkDebuffTimer, durationSec);
        en.physVulnTimer = Math.max(en.physVulnTimer, durationSec);
        if (en.isBoss) en.slowTimer = Math.max(en.slowTimer, 2.0);
      },
      slamThrowEnemyBehind: (enemyId: number, destX: number, stunSec: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && !e.isBoss && !e.isDummy);
        if (!en || this.isFighterControlImmune(en) || this.isEnemyHardControlImmune(en)) return;
        en.x = destX;
        en.y = this.arena.groundY - 12;
        en.vx = -p.facing * 180;
        en.vy = -120;
        en.currentAttack = null;
        en.state = 'stunned';
        en.stateTime = 0;
        en.stunTimer = Math.max(en.stunTimer, stunSec);
        this.vfx.spawnDust(destX, this.arena.groundY, 0, 14);
      },
      dealPhysicalDamage: (enemyId: number, rawDmg: number, kbX: number, kbY: number, stunSec: number, heavy: boolean, tag?: string) => {
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, tag });
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('takayo', label),
      playBurst: () => sound.playTakayoRobotRoar(),
      playDash: () => sound.playTakayoGrabSlam(),
    };
  }

  private buildOceanorCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      tridentTip: { x: p.x + p.facing * 18 * p.scale, y: p.y - 48 * p.scale },
      mouseWorld,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        invincibleTimer: e.invincibleTimer,
        resistsCarry: this.isFighterControlImmune(e) || this.isEnemyHardControlImmune(e),
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      critRate: this.stats.critRate + this.relicMods.critRateBonus,
      critDamage: this.stats.critDamage + this.relicMods.critDmgBonus,
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      dealOceanDamage: (
        enemyId: number,
        rawDmg: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        forceCrit: boolean,
        tag?: string
      ) => {
        if (this.mode === 'pvp_local') {
          this.pvpSync.sendHit({
            dmg: rawDmg, heavy, isCrit: forceCrit, isPhysical: true,
            dir: (Math.sign(kbX) || p.facing) as 1 | -1,
            kbX, kbY, stunSec, slowSec: 0, burnDps: 0, burnSec: 0,
            poisonSec: 0, atkDebuffSec: 0, physVulnSec: 0, combatWeakenSec: 0,
          });
          return;
        }
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { forceCrit, tag });
      },
      moveEnemyTo: (
        enemyId: number, x: number, y: number, state?: 'impaled' | 'thrown' | 'stunned', caughtDuringDodge?: boolean,
      ) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death' && !e.isBoss);
        if (!en || en.hp <= 0 || this.isFighterControlImmune(en) || this.isEnemyHardControlImmune(en)) return;
        const caughtDodger = caughtDuringDodge === true && en.state === 'dodge';
        if (en.invincibleTimer > 0 && !caughtDodger) return;
        const point = {
          x: Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, x)),
          y: Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 25, y)),
        };
        if (this.mode === 'pvp_local') {
          this.oceanorCarry = caughtDodger ? { ...point, caughtDuringDodge: true } : point;
          return;
        }
        if (caughtDodger) en.invincibleTimer = 0;
        en.x = point.x;
        en.y = point.y;
        en.vx = 0;
        en.vy = 0;
        en.currentAttack = null;
        if (state) {
          en.state = state;
          en.stateTime = 0;
          if (state === 'impaled') en.impaleTimer = 0.25;
          if (state === 'stunned') en.stunTimer = Math.max(en.stunTimer, 0.5);
        }
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('oceanor', label),
      playLightning: () => sound.playThunderStrike(),
      playSharkRoar: () => sound.playOceanorSharkRoar(),
      playSplash: () => sound.playOceanorSplash(),
    };
  }

  private hideHuyiyangAimPreview(): boolean {
    return this.mode === 'pvp_local' && this.secondary;
  }

  private buildHuyiyangCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      hideAimPreview: this.hideHuyiyangAimPreview(),
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
      mouseWorld,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      qReady: this.phase === 'playing' && this.energy >= this.maxEnergy && this.skillQCooldown <= 0,
      dealFirecrackerDamage: (
        enemyId: number,
        rawDmg: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        guardBreak: boolean,
        tag?: string
      ) => {
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { guardBreak, tag });
      },
      applyBurnDot: (enemyId: number, durationSec: number, dps: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (!en) return;
        en.burnTimer = Math.max(en.burnTimer, durationSec);
        en.burnDps = Math.max(en.burnDps, dps);
      },
      reduceSkillECooldown: (sec: number) => {
        this.skillECooldown = Math.max(0, this.skillECooldown - sec);
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('huyiyang', label),
      playCrackerPop: (big: boolean) => sound.playFirecrackerPop(big),
      playFireworkLaunch: () => sound.playFireworkLaunch(),
      playFireworkBurst: () => sound.playFireworkBurst(),
    };
  }

  private buildKenseiCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      mouseWorld,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      dealKenseiDamage: (
        enemyId: number,
        rawDmg: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        guardBreak: boolean,
        tag?: string
      ) => {
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, guardBreak, tag });
      },
      slowBoss: (enemyId: number, durationSec: number, _slowFactor: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (en) en.slowTimer = Math.max(en.slowTimer, durationSec);
      },
      resetSkillECooldown: () => {
        this.skillECooldown = 0;
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      triggerSlowMo: (dur: number) => {
        this.slowMoTimer = Math.max(this.slowMoTimer, dur);
      },
      triggerCounterSlashState: (facing: 1 | -1) => {
        p.facing = facing;
        p.invincibleTimer = Math.max(p.invincibleTimer, 0.32);
        this.beginAttack(p, PLAYER_ATTACKS.kenseiCounterSlash);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      triggerScreenFlash: (color: number, alpha: number) => {
        this.screenFlashColor = color;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('kensei', label),
      playParryClang: () => sound.playKenseiParry(),
      playVacuumSlash: (heavy: boolean) => sound.playKenseiVacuumSlash(heavy),
      playDomainOpen: () => sound.playKenseiDomain(),
    };
  }

  private buildChronosCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerHp: p.hp,
      playerMaxHp: p.maxHp,
      playerFacing: p.facing,
      handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
      mouseWorld,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      canBlinkTo: (x: number, y: number) => !this.stoneStopsBlink(p, x, y, true),
      movePlayerTo: (x: number, y: number, facing: 1 | -1) => {
        this.vfx.spawnAfterimage(p.joints, 0x38bdf8, p.scale);
        p.x = Math.max(this.arena.arenaLeft + 65, Math.min(this.arena.arenaRight - 65, x));
        p.y = Math.min(this.arena.groundY, y);
        p.vx = 0;
        p.vy = 0;
        p.facing = facing;
      },
      healPlayer: (amount: number) => {
        if (amount <= 0) return;
        healLivingFighter(p, amount);
      },
      dealChronoDamage: (
        enemyId: number,
        rawDmg: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        slowSec: number,
        _slowFactor: number,
        tag?: string,
        bypassTimeStore?: boolean
      ) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (en && slowSec > 0) {
          en.slowTimer = Math.max(en.slowTimer, slowSec);
        }
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { tag, bypassTimeStore });
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      triggerScreenFlash: (color: number, alpha: number) => {
        this.screenFlashColor = color;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('chronos', label),
      playSandCast: () => sound.playChronosCast(),
      playRewind: () => sound.playChronosRewind(),
      playTimeStop: () => sound.playChronosTimeStop(),
      playTimeShatter: () => sound.playChronosShatter(),
    };
  }

  private buildNagozaeCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      mouseWorld,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      canBlinkTo: (x: number, y: number) => !this.stoneStopsBlink(p, x, y, true),
      limitDashX: (x: number, y: number) => this.limitAodawaMovement(p.x, x, Math.min(p.y, y)),
      movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => {
        if (spawnGhost) this.vfx.spawnAfterimage(p.joints, 0x7c3aed, p.scale);
        p.x = Math.max(this.arena.arenaLeft + 60, Math.min(this.arena.arenaRight - 60, x));
        p.y = Math.min(this.arena.groundY, y);
        p.vx = 0;
        p.vy = 0;
        p.facing = facing;
      },
      dealShadowDamage: (
        enemyId: number,
        rawDmg: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        tag?: string
      ) => {
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, tag });
      },
      slowBoss: (enemyId: number, durationSec: number, _slowFactor: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (en) en.slowTimer = Math.max(en.slowTimer, durationSec);
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('nagozae', label),
      playKunai: () => sound.playNagozaeKunai(),
      playShadowSwap: () => sound.playNagozaeSwap(),
      playShadowSlash: (heavy: boolean) => sound.playNagozaeShadowSlash(heavy),
    };
  }

  private buildZhiMingCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      hideQPath: this.mode === 'pvp_local' && this.secondary,
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
      mouseWorld,
      enemies: this.targetableEnemies().map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      dealZhiMingDamage: (
        enemyId: number,
        rawDmg: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        guardBreak: boolean,
        tag?: string
      ) => {
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { guardBreak, tag });
      },
      applyBurnDot: (enemyId: number, durationSec: number, dps: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (!en) return;
        en.burnTimer = Math.max(en.burnTimer, durationSec);
        en.burnDps = Math.max(en.burnDps, dps);
      },
      slowBoss: (enemyId: number, durationSec: number, _slowFactor: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (en) en.slowTimer = Math.max(en.slowTimer, durationSec);
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      onQDragonLaunched: () => {
        this.beginAttack(p, PLAYER_ATTACKS.zhimingDragonQ);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      triggerScreenFlash: (color: number, alpha: number) => {
        this.screenFlashColor = color;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('zhiming', label),
      playDragonBreath: () => sound.playZhiMingBreath(),
      playWineIgnite: () => sound.playZhiMingIgnite(),
      playDragonRoar: () => sound.playZhiMingDragonRoar(),
    };
  }

  private buildTFuneonCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      muzzlePos: { x: p.joints.handR.x + p.facing * 24, y: p.joints.handR.y - 4 },
      mouseWorld,
      enemies: this.targetableEnemies().map((e) => ({
        head: this.fighterHead(e),
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        armor: e.armor,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      baseAtk: this.stats.baseAtk,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      limitDashX: (x: number, y: number) => this.limitAodawaMovement(p.x, x, Math.min(p.y, y)),
      movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => {
        if (spawnGhost) this.vfx.spawnAfterimage(p.joints, 0x3b82f6, p.scale);
        p.x = Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, x));
        p.y = Math.min(this.arena.groundY, y);
        p.vx = 0;
        p.vy = 0;
        p.facing = facing;
      },
      healPlayerPct: (pct: number) => {
        const heal = Math.max(10, Math.round(p.maxHp * pct));
        healLivingFighter(p, heal);
      },
      dealSwatDamage: (
        enemyId: number,
        rawDmg: number,
        armorPenPct: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        opts?: { forceCrit?: boolean; guardBreak?: boolean; electrify?: boolean; knockdown?: boolean; tag?: string; shot?: SonLamShotPath }
      ) => {
        const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
        if (!target) return;
        const effArmor = Math.max(0, target.armor * (1 - Math.min(0.85, armorPenPct + this.stats.armorPenPct)));
        const armorMit = target.armor > 0 ? (100 / (100 + effArmor)) / (100 / (100 + target.armor)) : 1;
        const scaledDmg = Math.max(1, Math.round(rawDmg * armorMit));
        if (opts?.electrify) {
          target.electrifiedTimer = Math.max(target.electrifiedTimer, 1.8);
          if (target.isBoss) target.slowTimer = Math.max(target.slowTimer, 2.0);
        }
        const before = target.hp;
        this.applyNewHeroDirectDamage(enemyId, scaledDmg, kbX, kbY, stunSec, heavy, {
          isPhysical: true,
          isArmorPen: armorPenPct >= 0.2,
          forceCrit: opts?.forceCrit,
          guardBreak: opts?.guardBreak,
          tag: opts?.tag,
        });
        if (opts?.shot) this.trackPvpShot(target, before, opts.shot);
        if (opts?.knockdown && !target.isBoss && !target.isDummy && target.hp > 0) {
          target.vy = Math.max(target.vy, 160);
        }
      },
      addEnergy: (amt: number) => {
        this.energy = Math.min(this.maxEnergy, this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult);
      },
      addShake: (a: number) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      spawnAuraRing: (x: number, y: number, c: number, r: number) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label: string) => this.pushEvent('tfuneon', label),
      playRifle: (heavy: boolean) => sound.playSwatRifle(heavy),
      playSmgShot: () => sound.playSwatSmg(),
      playTaser: () => sound.playSwatTaser(),
      playShieldSlam: () => sound.playSwatShieldSlam(),
      playReload: () => sound.playSwatReload(),
    };
  }

  private buildVeldrisCtx(_mouseWorld: Vec2, aimAngle: number): VeldrisUpdateContext {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      aimAngle,
      heroLevel: this.stats.heroLevel,
      passiveProcMult: this.stats.passiveProcMult,
      skillDmgMult: this.stats.skillDmgMult,
      enemies: this.targetableEnemies().map((e) => ({
        head: this.fighterHead(e),
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isDummy: e.isDummy,
        state: e.state,
        invincibleTimer: e.invincibleTimer,
      })),
      groundY: this.arena.groundY,
      arenaLeft: this.arena.arenaLeft,
      arenaRight: this.arena.arenaRight,
      damageMult: this.getEffectiveDamageMult(),
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      dealVeldrisDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, guardBreak, tag) => {
        const target = this.enemies.find((enemy) => enemy.id === enemyId);
        if (target && this.isTakayoRobot(target) && tag === 'XUYÊN TÂM!') return;
        this.applyNewHeroDirectDamage(enemyId, Math.max(1, Math.round(rawDmg)), kbX, kbY, stunSec, heavy, {
          isPhysical: true,
          isArmorPen: guardBreak,
          guardBreak,
          tag,
        });
      },
      slowEnemy: (enemyId, durationSec) => {
        const target = this.targetableEnemies().find((en) => en.id === enemyId && en.state !== 'death');
        if (target) {
          target.slowTimer = Math.max(target.slowTimer, durationSec);
        }
      },
      reduceSkillECooldown: (seconds) => {
        this.skillECooldown = Math.max(0, this.skillECooldown - seconds);
      },
      addEnergy: (amt) => {
        this.energy = Math.min(
          this.maxEnergy,
          this.energy + amt * this.stats.energyGainMult * this.relicMods.energyGainMult
        );
      },
      addShake: (a) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, a);
      },
      triggerScreenFlash: (color, alpha) => {
        this.screenFlashColor = color;
        this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
      },
      spawnAuraRing: (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x, y, t, c, s) => this.vfx.spawnFloatingText(x, y, t, c, s),
      pushEvent: (label) => this.pushEvent('veldris', label),
      playRailShot: (pierce) => sound.playSwatRifle(pierce),
      playDetonate: () => sound.playUltimateBlast(),
    };
  }

  private emitHud(force: boolean): void {
    if (this.secondary) return;
    if (!this.player && !force) return;
    const boss = this.enemies.find((e) => e.isBoss && e.state !== 'death') ?? null;
    const alive = this.enemies.filter((e) => e.state !== 'death').length;
    const maxDaggerTimer = this.triangleDaggers.reduce((m, d) => Math.max(m, d.life), 0);
    const curCharDef = CHARACTER_DEFINITIONS[this.characterId];
    const baseCdE =
      this.characterId === 'takayo' && this.takayo.isRobotActive()
        ? TAKAYO_ROBOT_E_CD
        : curCharDef.stats.baseCdE;
    const baseCdQ = curCharDef.stats.baseCdQ;

    const energyVal = Math.floor(this.energy);
    const attackCdVal = Number(this.attackCooldown.toFixed(2));
    const comboStepVal = this.getComboStepNumber();
    const isAirborneVal = this.player ? this.isAirborne(this.player) : false;
    const skillQCdVal = Number(this.skillQCooldown.toFixed(1));
    const coinInfo = this.tossedCoins.length > 0 ? this.getCoinAngleInfo(this.tossedCoins[0]) : null;

    const heroHudState: HeroSkillHintSource = {
      boeshokoCharge: this.player?.boeshokoCharge ?? 0,
      centoneResonance: this.characterId === 'centone' && !!this.player && this.targetableEnemies().some(t =>
        this.centone.isInResonance(this.player.x, t.x) &&
        Math.abs(t.y - this.player.y) < 90),
      centoneHarmonicStacks: this.centone.harmonicStacks,
      centonePylonRemaining: this.centone.pylon ? Number(this.centone.pylon.timer.toFixed(1)) : 0,
      centonePylonCooldown: Number(this.centone.pylonCooldown.toFixed(1)),
      moutteLockRemaining: this.moutte.lockRemaining,
      combatResolveTimer: this.player?.combatResolveTimer ?? 0,
      combatResolveCooldown: this.player?.combatResolveCooldown ?? 0,
      characterId: this.characterId,
      achikoAimingQ: this.player?.state === 'achikoAimQ',
      aodawaAimingQ: this.isAodawaPlacing(),
      accentHex: curCharDef.accentHex,
      comboStep: comboStepVal,
      isAirborne: isAirborneVal,
      attackCooldown: attackCdVal,
      ultReady: this.characterId === 'kensei' || (energyVal >= this.maxEnergy && skillQCdVal <= 0),
      roninDmgResistTimer: Number(this.roninDmgResistTimer.toFixed(1)),
      roninSwordIntent: this.roninSwordIntent,
      roninAimingQTimer: Number(this.roninAimingQTimer.toFixed(1)),
      roninSpeedBoostTimer: Number(this.roninSpeedBoostTimer.toFixed(1)),
      alkoneBloodRageTimer: Number(this.alkoneBloodRageTimer.toFixed(1)),
      alkoneRageStacks: this.alkoneRageStacks,
      alkoneActiveDaggers: this.triangleDaggers.length,
      alkoneDaggersCollected: this.alkoneDaggersCollected,
      alkoneDaggerTimer: Number(maxDaggerTimer.toFixed(1)),
      alkoneEmpoweredStabReady: this.alkonePrimedStabTimer > 0,
      alkoneBasicStrikes: this.alkoneBasicStrikes,
      alkoneBlinkCooldown: Number(this.alkoneBlinkCooldown.toFixed(1)),
      alkoneBloodEdgeTimer: Number(this.alkoneBloodEdgeTimer.toFixed(1)),
      denraiAmmo: this.denraiAmmo,
      denraiMaxAmmo: this.denraiMaxAmmo,
      denraiReloading: this.denraiReloadTimer > 0,
      denraiStealthTimer: Number(this.denraiStealthTimer.toFixed(1)),
      denraiFocusTimer: Number(this.denraiFocusTimer.toFixed(1)),
      denraiCoinActive: coinInfo !== null,
      denraiCoinAngleDeg: coinInfo ? Math.round(coinInfo.deg) : 90,
      denraiCoinZone: coinInfo ? coinInfo.zone : 'deflect',
      chindAberrationActive: this.isChindAberration(),
      chindAimingE: this.player?.state === 'chindAimE',
      chindAimTimer: Number(this.chindAimTimer.toFixed(1)),
      chindSubstituteTimer: Number(this.chindSubstituteTimer.toFixed(1)),
      chindBlossomPetals: this.sakuraPetals.length,
      chindNearbyPetals: this.countNearbySakuraPetals(),
      chindPetalRecallActive: this.chindPetalRecallActive,
      chindSwordMode: this.characterId === 'chind' && this.sakuraPetals.length > 0,
      chindGrabCooldown: Number(this.chindGrabCooldown.toFixed(1)),
      chindBleedMarksMax: this.chindMarks.getMaxMarks(),
      chindWeakenedEnemies: this.enemies.filter((e) => e.state !== 'death' && e.combatWeakenTimer > 0).length,
      aetherBeamTimer: Number(this.aetherBeamTimer.toFixed(1)),
      aetherStormTimer: Number(this.aetherStormTimer.toFixed(1)),
      aetherAltitudeMeters: this.player
        ? Number((Math.max(0, this.arena.groundY - this.player.y) / PIXELS_PER_METER).toFixed(1))
        : 0,
      kazetsuWind: Math.round(this.kazetsu.wind),
      kazetsuWindPrimedTimer: Number(this.kazetsu.primedTimer.toFixed(1)),
      kazetsuStormActive: this.kazetsu.isStormActive(),
      kazetsuPostQSpeedTimer: Number(this.kazetsu.postQSpeedTimer.toFixed(1)),
      gnyxPuppetHp: Math.ceil(this.gnyx.puppetHp),
      gnyxPuppetMaxHp: this.gnyx.puppetMaxHp,
      gnyxPuppetRespawnTimer: Number(this.gnyx.puppetRespawnTimer.toFixed(1)),
      gnyxPuppetMode: this.gnyx.mode,
      gnyxChainPullTimer: Number(this.gnyx.chainPullTimer.toFixed(1)),
      gnyxStageTimer: Number(this.gnyx.stageTimer.toFixed(1)),
      gnyxLinkedCount: this.gnyx.linkedEnemyIds.size,
      juraenForm: this.juraen.form,
      juraenHasLance: this.juraen.hasLance,
      juraenAimingE: this.juraen.aimingE,
      juraenAimingQ: this.juraen.aimingQ,
      juraenAimQTimer: Number(this.juraen.aimQTimer.toFixed(1)),
      juraenAmmo: this.juraen.ammo,
      juraenMaxAmmo: this.juraen.maxAmmo,
      juraenHeat: Math.round(this.juraen.heat),
      juraenOverheatTimer: Number(this.juraen.overheatTimer.toFixed(1)),
      juraenLeapAttackSpeedTimer: Math.ceil(this.juraen.leapAttackSpeedTimer * 10) / 10,
      juraenTransformCooldown: Number(this.juraen.transformCooldown.toFixed(1)),
      juraenSprintTimer: Math.ceil(this.juraen.sprintTimer * 10) / 10,
      juraenSprintCooldown: Math.ceil(this.juraen.sprintCooldown * 10) / 10,
      mujinkafuMana: Math.round(this.mujinkafu.mana),
      mujinkafuMaxMana: this.mujinkafu.maxMana,
      mujinkafuTotalMarks: this.mujinkafu.getTotalMarks(),
      mujinkafuPerfectSheatheReady: this.mujinkafu.isPerfectSheatheReady(),
      mujinkafuAfterimageTimer: Number(this.mujinkafu.getAfterimageTimer().toFixed(1)),
      mujinkafuDrawingQ: this.mujinkafu.drawingQ,
      mujinkafuDrawTimer: Number(this.mujinkafu.drawTimer.toFixed(1)),
      mujinkafuDrawStrokes: this.mujinkafu.strokes.length,
      takayoRobotTimer: Number(this.takayo.robotTimer.toFixed(1)),
      takayoVisionTimer: Number(this.takayo.visionTimer.toFixed(1)),
      takayoDebuffedEnemies: this.enemies.filter((e) => e.state !== 'death' && e.atkDebuffTimer > 0).length,
      oceanorSharkActive: this.oceanor.isSharkActive(),
      oceanorSharkPhase: this.oceanor.getSharkPhase(),
      oceanorSoakedCount: this.oceanor.getSoakedCount(),
      huyiyangThrowCount: this.huyiyang.throwCount,
      huyiyangPowderTargets: this.huyiyang.getPowderTargetsCount(),
      huyiyangUltActive: this.huyiyang.isUltActive(),
      huyiyangUltMode: this.huyiyang.getUltMode(),
      huyiyangChargingQ: this.huyiyang.chargeStanceActive,
      huyiyangChargePower: Math.round(this.huyiyang.chargePower * 100),
      huyiyangChargeMode: this.huyiyang.getChargeMode(),
      kenseiQiStacks: this.kensei.qiStacks,
      kenseiParryActive: this.kensei.isParryActive(),
      kenseiDomainTimer: Number(this.kensei.domainTimer.toFixed(1)),
      chronosGhostReady: this.chronos.getPastSnapshot() !== null,
      chronosRewindHealPreview: this.player ? this.chronos.getRewindHealPreview(this.player.hp) : 0,
      chronosTimeStopTimer: Number(this.chronos.timeStopTimer.toFixed(1)),
      chronosStoredDamageTotal: this.chronos.getTotalStoredDamage(),
      nagozaeCloneCount: this.nagozae.getCloneCount(),
      nagozaeSwapReady: this.nagozae.isSwapReady(),
      nagozaeUltActive: this.nagozae.isUltActive(),
      zhimingWineTargets: this.zhiming.getWineTargetCount(),
      zhimingMaxFireStacks: this.zhiming.getMaxFireStacks(),
      zhimingBreathActive: this.zhiming.breathTimer > 0,
      zhimingBreathEmpowered: this.zhiming.breathEmpowered,
      zhimingDrunkTimer: Number(this.zhiming.drunkTimer.toFixed(1)),
      zhimingHangoverTimer: Number(this.zhiming.hangoverTimer.toFixed(1)),
      zhimingDrawingQ: this.zhiming.drawingQ,
      zhimingDrawTimer: Number(this.zhiming.drawTimer.toFixed(1)),
      zhimingDrawBonusPct: Math.round(this.zhiming.drawStyleBonus * 100),
      zhimingDragonActive: this.zhiming.greatDragon.active,
      tfuneonStance: this.tfuneon.stance,
      tfuneonAmmo: this.tfuneon.ammo,
      tfuneonMaxAmmo: this.tfuneon.maxAmmo,
      tfuneonReloading: this.tfuneon.reloadTimer > 0,
      tfuneonFortifying: this.tfuneon.isFortifying(),
      tfuneonRage: Math.round(this.tfuneon.rage),
      tfuneonEmpoweredTimer: Number(this.tfuneon.empoweredTimer.toFixed(1)),
      tfuneonArmorBuffTimer: Number(this.tfuneon.armorBuffTimer.toFixed(1)),
      tfuneonSmgHeat: Math.round(this.tfuneon.smgHeat),
      tfuneonSmgActive: this.tfuneon.smgActive,
      veldrisShotCount: this.veldris.shotCount,
      veldrisEmpowered: this.veldris.isNextShotPierce(),
      veldrisMaxMarks: this.veldris.getMaxMarkStacks(),
      veldrisMarkedCount: this.veldris.getMarkedCount(),
      veldrisSatelliteActive: this.veldris.isOrbitalActive(),
      kohanoEscapeReady: this.kohano.escapeWindowTimer > 0,
      kohanoEscapeWindowTimer: Number(this.kohano.escapeWindowTimer.toFixed(1)),
      kohanoBlinkCooldown: Number(this.kohano.blinkCooldown.toFixed(1)),
      kohanoUltTimer: Number(this.kohano.ultTimer.toFixed(1)),
      kohanoChoking: Boolean(this.kohano.choke && !this.kohano.choke.resolved),
      kohanoChokeChargePct: this.kohano.choke ? Math.round(this.kohano.choke.chargeRatio * 100) : 0,
      kohanoChokeResistPct: this.kohano.choke ? Math.round(this.kohano.choke.resistMeter) : 0,
      kohanoSilenceRemaining: Number(this.kohano.lastSilencedTimer.toFixed(1)),
      kohanoShadowCritTimer: Number(this.kohano.shadowCritTimer.toFixed(1)),
      silencedByKohanoRemaining: Number(
        Math.max(
          this.duelPartner?.kohano.lastSilencedTimer ?? 0,
          this.pvpSync?.opponentMeta?.kohanoSilenceRemaining ?? 0
        ).toFixed(1)
      ),
      enaderAmmo: this.enader.ammo,
      enaderMaxAmmo: ENADER_CONFIG.pistolMagSize,
      enaderReloading: this.enader.reloadTimer > 0,
      enaderReloadTimer: Number(this.enader.reloadTimer.toFixed(1)),
      enaderCityActive: this.enader.cityActive,
      enaderNpcAlive: this.enader.npcs.length,
      enaderNpcTotal: ENADER_CONFIG.npcCount,
      enaderStealthTimer: Number(this.enader.stealthTimer.toFixed(1)),
      enaderSniperActive: this.enader.sniperActive,
      enaderSniperUnlocked: this.enader.sniperUnlocked,
      enaderSniperFireCd: Number(this.enader.sniperFireCooldown.toFixed(1)),
      enaderNpcSpeedTimer: Number(this.enader.npcKillSpeedTimer.toFixed(1)),
      ...(() => {
        const top = this.takiiro.getTopPassiveHudState();
        return {
          takiiroPassiveStacks: top.stacks,
          takiiroShredRemaining: Number(top.shredRemaining.toFixed(1)),
          takiiroShredPct: top.shredPct,
          takiiroPullWarning: this.takiiro.pullE?.phase === 'warning',
          takiiroRBuffRemaining: Number(this.takiiro.rBuffTimer.toFixed(1)),
          takiiroRCooldown: Number(this.takiiro.rCooldown.toFixed(1)),
          takiiroSphereIcd: Number(this.takiiro.sphereIcd.toFixed(1)),
          takiiroSphereUses: this.takiiro.sphereTriggersUsed,
          takiiroSphereMaxUses: TAKIIRO_CONFIG.rSphereMaxTriggers,
          takiiroQActive: this.takiiro.meteorQ !== null,
          takiiroQRemaining: this.takiiro.meteorQ
            ? Number(Math.max(0, this.takiiro.meteorQ.duration - this.takiiro.meteorQ.timer).toFixed(1))
            : 0,
          takiiroQShield: this.takiiro.meteorQ?.shieldActive ? Math.ceil(this.playerShield) : 0,
        };
      })(),
    };

    this.onHudUpdate({
      minimap: this.buildMinimap(),
      phase: this.phase,
      paused: this.mode === 'pvp_local' ? this.duelSession?.paused ?? false : this.paused,
      mode: this.mode,
      trainingDummyMode: this.trainingDummyMode,
      characterId: this.characterId,
      souls: this.souls,
      emeralds: this.emeralds,
      circuitCores: this.circuitCores,
      crimsonRubies: this.crimsonRubies,
      circuitForges: this.circuitForges,
      mapPhysicsAlert:
        this.phase === 'playing'
          ? (this.arenaEnv?.isQuakeWarning()
              ? this.arenaEnv.getActiveAlert()
              : this.mapPhysics.getHudAlert() ?? this.arenaEnv?.getActiveAlert() ?? null)
          : null,
      playerHp: Math.ceil(this.player?.hp ?? this.stats.maxHp),
      playerMaxHp: this.player?.maxHp ?? this.stats.maxHp,
      playerShield: Math.ceil(this.playerShield + this.moutte.shield),
      playerMaxShield: Math.ceil(this.playerMaxShield + (this.moutte.shieldTime ? this.player.maxHp * MOUTTE.shieldRatio : 0)),
      playerArmor: this.getEffectivePlayerArmor(),
      playerMagicArmor: this.getEffectivePlayerMagicArmor(),
      activeLoadout: this.pvpMatchPayload
        ? cloneLoadout(this.pvpMatchPayload[this.pvpMatchPayload.mySlot].loadout ?? EMPTY_LOADOUT)
        : this.getHeroLoadout(this.characterId),
      playerHeroLevel: this.stats.heroLevel,
      heroLoadouts: { ...this.heroLoadouts },
      circuitLibrary: [...this.circuitLibrary],
      heroCircuits: { ...this.heroCircuits },
      heroLevels: { ...this.heroLevels },
      heroCopies: { ...this.heroCopies },
      heroShards: { ...this.heroShards },
      heroGachaPity: { ...this.heroGachaPity },
      emeraldGachaPity: { ...this.emeraldGachaPity },
      inventory: {
        gear: { ...this.inventory.gear },
        runes: { ...this.inventory.runes },
      },
      gachaPity: { ...this.gachaPity },
      shopRotation: {
        gearIds: [...this.shopRotation.gearIds],
        runeIds: [...this.shopRotation.runeIds],
        refreshCount: this.shopRotation.refreshCount,
      },
      opponentGear: this.opponentGear,
      playerPosMeters: Math.round(((this.player?.x ?? ARENA_CENTER_X) - this.arena.arenaLeft) / PIXELS_PER_METER),
      energy: energyVal,
      maxEnergy: this.maxEnergy,
      attackCooldown: attackCdVal,
      attackMaxCooldown: Number(this.attackMaxCooldown.toFixed(2)),
      comboStep: comboStepVal,
      isAirborne: isAirborneVal,
      skillECooldown: Number(this.skillECooldown.toFixed(1)),
      skillEMaxCooldown: Number((baseCdE * this.stats.cooldownMult).toFixed(1)),
      skillQCooldown: skillQCdVal,
      skillQMaxCooldown: Number((baseCdQ * this.stats.cooldownMult).toFixed(1)),
      dodgeCooldown: Number(this.dodgeCooldown.toFixed(1)),
      dodgeMaxCooldown: Number((this.baseDodgeCooldown * this.stats.cooldownMult).toFixed(1)),
      deflectCooldown: Number(this.combatFeel.deflectCooldown.toFixed(2)),
      deflectActive: this.combatFeel.isDeflectActive(),
      counterCritTimer: Number(this.combatFeel.counterCritTimer.toFixed(1)),
      statusPills: [
        ...(this.characterId === 'moutte' && (this.moutte.aiming || this.moutte.lockRemaining > 0) ? [{
          id: 'moutte.aim', characterId: 'moutte' as const, kind: 'text' as const, label: 'Sư Điểu Lôi Quang',
          value: this.moutte.lockRemaining > 0 ? `Q / click để bắn · ${this.moutte.lockRemaining.toFixed(1)}s` : `Chọn địch · ${this.moutte.aimRemaining.toFixed(1)}s · Q hủy`, tone: 'buff' as const, icon: 'sparkle' as const, priority: 40,
        }] : isSonLam(this.characterId) && this.characterId !== 'moutte' ? [this.sonLam.hud(this.characterId)] : []),
        ...buildHeroStatusPills(heroHudState),
        ...this.environmentStatusPills(),
      ],
      skillHint: buildHeroSkillHint(heroHudState),
      duelOpponentId: this.mode === 'pvp_local' ? this.pvpSync.opponentHeroId : this.duelOpponentId,
      duelPlayerRounds: this.mode === 'pvp_local' ? this.pvpSync.getMyRounds() : this.duelAi.playerRounds,
      duelAiRounds: this.mode === 'pvp_local' ? this.pvpSync.getOpponentRounds() : this.duelAi.aiRounds,
      duelRoundNumber: this.mode === 'pvp_local' ? this.pvpSync.roundNumber : this.duelAi.roundNumber,
      duelRoundBanner:
        this.mode === 'pvp_local'
          ? this.pvpSync.roundBanner
          : this.mode === 'duel'
          ? this.duelAi.roundBanner
          : null,
      duelOpponentName:
        (this.mode === 'duel' || this.mode === 'pvp_local') && this.enemies[0] ? this.enemies[0].name : null,
      duelOpponentHp:
        (this.mode === 'duel' || this.mode === 'pvp_local') && this.enemies[0] ? Math.ceil(this.enemies[0].hp) : 0,
      duelOpponentMaxHp:
        (this.mode === 'duel' || this.mode === 'pvp_local') && this.enemies[0] ? this.enemies[0].maxHp : 0,
      duelOpponentEnergy:
        this.mode === 'pvp_local'
          ? Math.round(this.pvpSync.opponentEnergy)
          : this.mode === 'duel'
          ? Math.round(this.duelAi.energy)
          : 0,
      duelOpponentStatus:
        this.mode === 'pvp_local'
          ? this.pvpSync.opponentStatusTag
          : this.mode === 'duel'
          ? this.duelAi.statusLabel
          : null,
      duelWinner:
        this.mode === 'pvp_local'
          ? this.pvpSync.matchWinnerSlot
            ? this.pvpSync.matchWinnerSlot === this.pvpSync.mySlot
              ? 'player'
              : 'ai'
            : null
          : this.mode === 'duel'
          ? this.duelAi.matchWinner
          : null,
      pvpLocalRoomId: this.mode === 'pvp_local' && this.pvpSync.active ? this.pvpSync.roomId : null,
      pvpLocalSlot: this.mode === 'pvp_local' && this.pvpSync.active ? this.pvpSync.mySlot : null,
      pvpLocalPlayerName: this.mode === 'pvp_local' && this.pvpSync.active ? this.pvpSync.myName : null,
      pvpLocalOpponentName: this.mode === 'pvp_local' && this.pvpSync.active ? this.pvpSync.opponentName : null,
      pvpLocalBestOf: this.pvpSync.bestOf,
      pvpLocalMatchReward: this.pvpMatchReward,
      pvpLocalCountdown:
        this.mode === 'pvp_local' && this.pvpSync.roundCountdownTimer > 0
          ? Math.ceil(this.pvpSync.roundCountdownTimer)
          : 0,
      pvpLocalPingMs: this.pvpPingMs,
      pvpLocalDisconnected: this.mode === 'pvp_local' && this.pvpSync.disconnected,
      pvpLocalOpponentShield: this.mode === 'pvp_local' ? Math.round(this.pvpSync.opponentShield) : 0,
      coop: this.coopCombat?.buildHudSnapshot(this.coopAlly?.hp ?? 0, this.coopAlly?.maxHp ?? 1) ?? null,
      combo: this.combo,
      comboTimer: this.comboTimer,
      maxCombo: this.maxCombo,
      wave: this.wave,
      defeated: this.defeated,
      enemiesAlive: alive,
      bossName: boss ? boss.name : null,
      bossHp: boss ? Math.ceil(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossPhase2: Boolean(boss && boss.hp / boss.maxHp <= 0.5),
      bossGuardRatio: boss ? Math.max(0, Math.min(1, boss.guardHp / Math.max(1, boss.maxGuardHp))) : 0,
      bossStaggered: Boolean(boss && boss.staggerTimer > 0),
      arenaTheme: this.arenaTheme,
      activeRelics: [...this.activeRelics],
      pendingRelicChoices: this.pendingRelicChoices,
      pendingMutationChoices: this.pendingMutationChoices,
      bestWave: this.bestWave,
      bestBossKills: this.bestBossKills,
      bestExpeditionAct: this.bestExpeditionAct,
      bestExpeditionStage: this.bestExpeditionStage,
      highestStyleRank: this.highestStyleRank,
      style: this.styleFinisher.getHudSnapshot(),
      finisherReady: Boolean(this.styleFinisher.readyTarget),
      finisherTargetName: this.styleFinisher.readyTarget ? this.styleFinisher.readyTarget.name : null,
      finisherActive: this.styleFinisher.finisher.active,
      activeModifier: this.activeModifier,
      activeModifierLabel: this.activeModifier ? ARENA_MODIFIERS[this.activeModifier].name : null,
      activeModifierDesc: this.activeModifier ? ARENA_MODIFIERS[this.activeModifier].shortDesc : null,
      terrainPillarsIntact: this.terrain.getIntactPillarCounts().intact,
      terrainPillarsTotal: this.terrain.getIntactPillarCounts().total,
      terrainSeed: this.terrain.currentSeed,
      voidLives: this.voidLives,
      voidMaxLives: this.voidMaxLives,
      expedition: this.expedition.getHudSnapshot(),
      campaignMapId: this.campaignMapId,
      campaignStage: this.campaignStage,
      campaignProgress: this.campaignProgress,
      campaignVictory: this.campaignVictory,
      expansionVictory: this.expansionVictory,
      expansionProgress: this.expansionProgress,
      selectedDifficultyMode: this.expansionProgress.selectedDifficultyMode,
      activeMapDebuffs: buildActiveMapDebuffHudItems(
        this.activeExpansionMap,
        this.phase === 'lobby' ? this.expansionProgress.selectedDifficultyMode :
          this.activeExpansionMap ? this.activeExpansionMode : this.runDifficulty,
        this.lastToxicCloudPlayerFlag,
        this.mode
      ),
      hazardAlert: this.lastHazardAlert,
      skillLockActive: this.enemyTraits.getSkillLockHudState().active,
      skillLockLabel: this.enemyTraits.getSkillLockHudState().label,
      skillLockRemaining: this.enemyTraits.getSkillLockHudState().remainingSec,
      lockedSkills: this.enemyTraits.getSkillLockHudState().lockedSkills,
      bestiaryProgress: this.bestiaryProgress,
      fps: this.frameMonitor.stats.fps,
      frameStats: this.frameMonitor.stats,
      showRig: this.showRig,
      muted: sound.muted,
      bgmMuted: sound.bgmMuted,
      bgmLabel: sound.getCurrentBgmLabel(),
      bgmTrackCount: sound.getSceneTrackCount(
        this.phase === 'lobby'
          ? 'lobby'
          : this.enemies.some((e) => e.isBoss && e.state !== 'death')
          ? 'boss'
          : this.mode === 'duel' || this.mode === 'pvp_local'
          ? 'duel'
          : 'battle'
      ),
      lastEvent: this.lastEvent,
    });
  }
}
