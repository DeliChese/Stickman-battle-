import { Application, Container, Graphics } from 'pixi.js';
import { FrameClock, FrameMonitor, STEP_SECONDS } from './features/frameTiming';
import 'pixi.js/prepare';
import { ArenaScene, PIXELS_PER_METER } from './arena';
import { AttackSpec, ENEMY_ATTACKS, PLAYER_ATTACKS } from './attacks';
import { BgmScene, sound } from './audio';
import {
  CHARACTER_DEFINITIONS,
  CHARACTER_LIST,
} from './classes';
import {
  GEAR_BY_ID,
  RUNE_BY_ID,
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
  getEquippedIdsAcrossLoadouts,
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
import { applyOrganicMotion, computeSkeleton, createNeutralPose, evaluateTargetPose, lerpPose } from './rig';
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
  loadSaveData,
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
import { LocalPvpVfxRenderer } from './features/localPvpVfx';
import { PvpHeroBridge } from './features/pvpHeroBridge';
import { localPvpClient } from './features/localPvpClient';
import {
  PvpActionPacket,
  PvpCombatPacket,
  PvpHeroVisualMeta,
  PvpHitPacket,
  PvpLiveFxItem,
  PvpMatchStartPayload,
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
import { KazetsuController } from './heroes/kazetsu';
import { GNyxController } from './heroes/gnyx';
import { JuraenController } from './heroes/juraen';
import { PVP_TUNING, SHARED_SKILL_KITS, SkillEnv, castRoninSkillE } from './heroes/sharedSkills';
import {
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
import { TakayoController, TAKAYO_ROBOT_E_CD } from './heroes/takayo';
import { OceanorController } from './heroes/oceanor';
import { HuyiyangController } from './heroes/huyiyang';
import { KenseiController } from './heroes/kensei';
import { ChronosController } from './heroes/chronos';
import { NagozaeController } from './heroes/nagozae';
import { ZhiMingController, ZHIMING_Q_DRAW_DURATION } from './heroes/zhiming';
import { TFuneonController } from './heroes/tfuneon';
import { VeldrisController, VeldrisUpdateContext } from './heroes/veldris';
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
  private veldrisAimAngle = 0;
  private veldrisAimHoldTimer = 0;
  private readonly chindMarks = new ChinDMarksController();
  private readonly hazards = new EnemyHazardsManager();
  private readonly duelAi = new DuelAiController();
  private duelOpponentId: CharacterId = 'denrai';
  private readonly pvpSync = new LocalPvpSyncController();
  private readonly pvpVfx = new LocalPvpVfxRenderer();
  private readonly pvpBridge = new PvpHeroBridge();
  private prevZhiMingDragonActive = false;
  private prevMujinkafuDrawingQ = false;
  private pvpPingMs = 0;
  private pvpMatchPayload: PvpMatchStartPayload | null = null;
  private prePvpSelection: { character: CharacterId; arena: ArenaThemeId } | null = null;
  private lastRemotePvpState: FighterState = 'idle';
  private lastRemotePvpStateTime = 0;
  private readonly isMobileDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 960);
  // Mobile AOV Virtual Controls & Touch Aim
  private virtualMoveX: -1 | 0 | 1 = 0;
  private virtualMoveY: -1 | 0 | 1 = 0;
  private virtualAimActive = false;
  private virtualAimWorld: Vec2 | null = null;

  // Roguelike Relics, Arena Theme & Persistent Save State
  private arenaTheme: ArenaThemeId = 'crimson_moon';
  private activeRelics: RelicId[] = [];
  private relicMods: ComputedRelicMods = computeRelicModifiers([]);
  private pendingRelicChoices: RelicDefinition[] | null = null;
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
  private static readonly COYOTE_TIME_SEC = 0.12;
  private static readonly JUMP_BUFFER_SEC = 0.13;

  // 5-Map x 15-Stage Campaign, Bestiary Discovery & Solo Hero Showcase
  private campaignProgress: CampaignProgressData = createDefaultCampaignProgress();
  private campaignMapId: ArenaThemeId = 'crimson_moon';
  private campaignStage = 1;
  private campaignCustomSeed: number | null = null;
  private campaignVictory: CampaignVictorySummary | null = null;
  private bestiaryProgress: BestiaryProgressData = {};
  private showcaseMode = false;

  // Character-specific active buff states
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
  private boundTouchStart: (e: TouchEvent) => void;
  private boundTouchMove: (e: TouchEvent) => void;
  private boundTouchEnd: (e: TouchEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundResize: () => void;

  constructor(hostEl: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.hostEl = hostEl;
    this.onHudUpdate = onHudUpdate;

    // Load persistent progress from localStorage
    const saved = loadSaveData();
    this.souls = saved.souls;
    this.emeralds = saved.emeralds;
    this.inventory = {
      gear: { ...saved.inventory.gear },
      runes: { ...saved.inventory.runes },
    };
    this.heroLoadouts = { ...saved.heroLoadouts };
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
    this.bestiaryProgress = saved.bestiaryProgress ?? {};
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels)
    );
    this.arena.setTheme(this.arenaTheme);

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundTouchStart = this.handleTouchStart.bind(this);
    this.boundTouchMove = this.handleTouchMove.bind(this);
    this.boundTouchEnd = this.handleTouchEnd.bind(this);
    this.boundContextMenu = (e: MouseEvent) => e.preventDefault();
    this.boundResize = this.handleResize.bind(this);
    this.bindLocalPvpSyncCallbacks();
    this.vfx.onMirrorVfx = (evt) => {
      if (this.mode === 'pvp_local' && this.phase === 'playing') {
        this.pvpSync.sendVfx(evt);
      }
    };
  }

  public async init(): Promise<void> {
    const { app } = await initPixiAppWithFallback({
      resizeTo: this.hostEl,
      background: 0x070812,
      antialias: !this.isMobileDevice,
      resolution: this.isMobileDevice
        ? Math.min(window.devicePixelRatio || 1, 1.25)
        : Math.min(window.devicePixelRatio || 1, 2),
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
    this.world.addChild(this.veldris.container);
    this.world.addChild(this.chindMarks.container);
    this.world.addChild(this.hazards.container);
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
    app.stage.addChild(this.screenFlash);

    this.arena.resize(app.screen.width, app.screen.height);
    this.setupLobbyStage();
    this.syncBgmScene();

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mouseup', this.boundMouseUp);
    app.canvas.addEventListener('mousedown', this.boundMouseDown);
    app.canvas.addEventListener('mousemove', this.boundMouseMove);
    app.canvas.addEventListener('touchstart', this.boundTouchStart, { passive: false });
    app.canvas.addEventListener('touchmove', this.boundTouchMove, { passive: false });
    app.canvas.addEventListener('touchend', this.boundTouchEnd);
    app.canvas.addEventListener('touchcancel', this.boundTouchEnd);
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
      const resolution = app.renderer.resolution;
      const sampled = this.frameMonitor.record(sinceDrawMs, resolution);
      sinceDrawMs = 0;
      const adaptive = this.mode === 'pvp_local' && this.phase === 'playing';
      const target = sampled || !adaptive
        ? this.frameMonitor.nextResolution(resolution, preferredResolution, adaptive)
        : resolution;
      if (target !== resolution) {
        app.renderer.resize(this.hostEl.clientWidth, this.hostEl.clientHeight, target);
      }
      try {
        for (let i = 0; i < steps; i++) {
          this.step(STEP_SECONDS, i === steps - 1);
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
      if (!this.destroyed) app.render();
    });

    this.emitHud(true);
  }

  public destroy(): void {
    this.destroyed = true;
    this.cinematicMotion.reset();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('resize', this.boundResize);
    if (this.app) {
      this.app.canvas.removeEventListener('mousedown', this.boundMouseDown);
      this.app.canvas.removeEventListener('mousemove', this.boundMouseMove);
      this.app.canvas.removeEventListener('touchstart', this.boundTouchStart);
      this.app.canvas.removeEventListener('touchmove', this.boundTouchMove);
      this.app.canvas.removeEventListener('touchend', this.boundTouchEnd);
      this.app.canvas.removeEventListener('touchcancel', this.boundTouchEnd);
      this.app.canvas.removeEventListener('contextmenu', this.boundContextMenu);
      destroyPixiAppSafely(this.app);
      this.app = null;
    }
  }

  // --- Public Lobby & UI Controls ---

  public getHeroLoadout(id: CharacterId = this.characterId): HeroLoadout {
    const existing = this.heroLoadouts[id];
    if (existing) return sanitizeLoadoutForInventory(existing, this.inventory);
    return sanitizeLoadoutForInventory(cloneLoadout(null), this.inventory);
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
      getHeroLevel(this.characterId, this.heroLevels)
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

  public startCampaignStage(mapId: ArenaThemeId, stage: number, customSeed?: number): boolean {
    if (!isCampaignStageUnlocked(this.campaignProgress, mapId, stage)) {
      return false;
    }
    this.showcaseMode = false;
    this.showcaseSpotlightGfx.clear();
    this.mode = 'campaign';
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
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
      }
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 48, 0xfacc15, 140);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 120, 'NHẬN CỔ VẬT!', 0xfef08a, 22);
    }
    this.pendingRelicChoices = null;
    this.paused = false;
    sound.playUiClick();
    this.emitHud(true);
  }

  public resetSavedProgress(): void {
    const fresh = clearSaveData();
    this.souls = fresh.souls;
    this.emeralds = fresh.emeralds;
    this.inventory = {
      gear: { ...fresh.inventory.gear },
      runes: { ...fresh.inventory.runes },
    };
    this.heroLoadouts = { ...fresh.heroLoadouts };
    this.heroLevels = { ...fresh.heroLevels };
    this.heroCopies = { ...fresh.heroCopies };
    this.heroShards = { ...fresh.heroShards };
    this.heroGachaPity = { ...fresh.heroGachaPity };
    this.emeraldGachaPity = { ...fresh.emeraldGachaPity };
    this.gachaPity = { ...fresh.gachaPity };
    this.characterId = STARTER_HERO_ID;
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
    this.campaignVictory = null;
    this.bestiaryProgress = fresh.bestiaryProgress ?? {};
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels)
    );
    if (this.phase === 'lobby') this.setupLobbyStage();
    this.emitHud(true);
  }

  private persistSave(): void {
    saveProgress({
      version: 2,
      souls: this.souls,
      emeralds: this.emeralds,
      inventory: {
        gear: { ...this.inventory.gear },
        runes: { ...this.inventory.runes },
      },
      heroLoadouts: { ...this.heroLoadouts },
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
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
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
    if (this.phase !== 'playing' || this.paused || this.mode === 'pvp_local') return false;
    if (!this.player || this.player.hp <= 0 || this.styleFinisher.finisher.active) return false;
    const cand = this.styleFinisher.readyTarget;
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
    this.camX = ARENA_CENTER_X;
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

          const dmg = en.isBoss
            ? Math.round(Math.max(115, Math.min(240, en.maxHp * 0.14)))
            : Math.round(Math.max(95, Math.min(210, en.maxHp * 0.28)));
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
          const pDistX = Math.abs(this.player.x - targetX);
          const pDistY = Math.abs(this.player.y - targetY);
          if (pDistX <= radius + 16 && pDistY <= 165) {
            const rawDmg = Math.round(Math.max(48, Math.min(115, this.player.maxHp * 0.24)));
            const finalDmg = this.absorbPlayerDamageWithShield(rawDmg);
            const kbDir: 1 | -1 = this.player.x >= targetX ? 1 : -1;
            const kb = this.computePlayerEdgeAwareKnockback(this.player, kbDir * 460, -235);
            this.player.hp = Math.max(0, this.player.hp - finalDmg);
            this.player.flashTimer = 0.22;
            this.player.vx = kb.vx;
            this.player.vy = kb.vy;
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
            } else {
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

    if (target) {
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

      if (target && target.state !== 'death' && !target.killed) {
        target.hp = target.isDummy ? 1 : 0;
        if (!target.isDummy) {
          this.handleEnemyKilled(this.player, target, this.player.facing);
        }
      }

      // Finisher Hardcore Rewards: Heal 30% HP, +35 Energy, +40 Souls, +120 Style
      const healAmt = Math.round(this.player.maxHp * 0.3 * this.cursedMods.healMult);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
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
        const basicSpec =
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
        this.beginAttack(this.player, basicSpec);
        this.player.bufferedAttack = Boolean(basicSpec.nextCombo);
        return;
      }
      if (this.characterId === 'denrai') {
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
        this.player.facing = res.facing;
        this.beginAttack(this.player, { ...PLAYER_ATTACKS.juraenLeapDive, duration: res.duration + 0.08 });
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
            this.juraen.fireQSpear(
              this.player.x,
              this.player.y,
              this.player.facing,
              (heavy) => sound.playJuraenSpearQ(),
              (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
              (label) => this.pushEvent('juraen', label)
            );
            this.beginAttack(this.player, PLAYER_ATTACKS.juraenThrowQ);
          }
        }, 420);
      } else {
        this.trySkillQ();
      }
    }
  }

  private syncBgmScene(): void {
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
    sound.stopAllSkillAudio(0.06);
    this.prePvpSelection ??= { character: this.characterId, arena: this.arenaTheme };
    this.pvpMatchPayload = payload;
    this.mode = 'pvp_local';
    this.arenaTheme = payload.arenaTheme;
    this.arena.setTheme(this.arenaTheme);
    const me = payload.mySlot === 'p1' ? payload.p1 : payload.p2;
    const opp = payload.mySlot === 'p1' ? payload.p2 : payload.p1;
    this.characterId = me.heroId;
    this.duelOpponentId = opp.heroId;
    this.pvpSync.startMatch(payload);
    this.phase = 'playing';
    this.paused = false;
    this.startLocalPvpRound(1);
    this.syncBgmScene();
    this.pushEvent('wave', `PVP LOCAL — ${me.name} VS ${opp.name}!`);
    this.emitHud(true);
  }

  public stopLocalPvpMatch(): void {
    this.vfx.mirrorEnabled = false;
    this.pvpSync.stop();
    this.pvpVfx.clear();
    this.pvpBridge.clear();
    this.pvpMatchPayload = null;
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

  public handleLocalPvpPacket(packet: PvpCombatPacket): void {
    this.pvpSync.handlePacket(packet);
  }

  public setLocalPvpPing(pingMs: number): void {
    this.pvpPingMs = pingMs;
  }

  public markLocalPvpDisconnected(message: string): void {
    if (!this.pvpSync.active) return;
    this.pvpSync.disconnected = true;
    this.pvpSync.roundBanner = message;
    this.pvpSync.roundBannerTimer = 4.0;
    this.pushEvent('ko', message);
    this.emitHud(true);
  }

  // --- Mobile AOV (Liên Quân Mobile) Virtual Controls API ---

  public setVirtualMove(x: -1 | 0 | 1, y: -1 | 0 | 1): void {
    this.virtualMoveX = x;
    this.virtualMoveY = y;
  }

  private computeAimWorldFromVector(dx?: number, dy?: number): Vec2 {
    if (!this.player) return { x: ARENA_CENTER_X, y: this.arena.groundY - 50 };
    const mag = dx !== undefined && dy !== undefined ? Math.hypot(dx, dy) : 0;
    if (mag > 0.14 && dx !== undefined && dy !== undefined) {
      const nx = dx / mag;
      const ny = dy / mag;
      const dist = 340 * Math.min(1.35, Math.max(0.55, mag));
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
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    const worldPt = this.computeAimWorldFromVector(aimDx, aimDy);
    this.syncMouseScreenFromWorld(worldPt);
    this.tryPlayerAttack(worldPt);
  }

  public virtualJump(): void {
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    this.tryJump();
  }

  public virtualDodge(aimDx?: number, aimDy?: number): void {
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
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    this.tryDeflect();
  }

  public virtualSkillEDown(aimDx?: number, aimDy?: number): void {
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    const worldPt = this.computeAimWorldFromVector(aimDx, aimDy);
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
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    const worldPt = this.computeAimWorldFromVector(aimDx, aimDy);
    this.syncMouseScreenFromWorld(worldPt);
    this.trySkillQ();
  }

  public virtualSkillR(): void {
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
    }
  }

  public virtualSkillF(): void {
    if (this.phase !== 'playing' || this.paused) return;
    if (this.characterId === 'chind') this.toggleChindPetalRecall();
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
    this.phase = 'lobby';
    this.paused = false;
    this.setupLobbyStage();
    this.syncBgmScene();
    this.emitHud(true);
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
    if (!p && ((this.pendingRelicChoices && this.pendingRelicChoices.length > 0) || this.campaignVictory)) {
      return;
    }
    this.paused = p;
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualAimActive = false;
    this.virtualAimWorld = null;
    this.leftMouseDown = false;
    if (p && this.mode !== 'pvp_local') sound.stopAllSkillAudio(0.08);
    if (this.mode !== 'pvp_local') sound.setBgmPaused(p);
    this.emitHud(true);
  }

  public applyHeroLoadout(characterId: CharacterId, nextLoadout: HeroLoadout): void {
    const clean = sanitizeLoadoutForInventory(nextLoadout, this.inventory);
    this.heroLoadouts = {
      ...this.heroLoadouts,
      [characterId]: clean,
    };
    if (characterId === this.characterId) {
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
    if (!item || this.souls < item.buyCost) return false;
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

    if (heroId === this.characterId) {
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
    const owned = this.inventory.gear[itemId] ?? 0;
    if (owned <= 0) return 0;
    const { gearIds: equippedGear } = getEquippedIdsAcrossLoadouts(this.heroLoadouts);
    const minKeep = equippedGear.has(itemId) ? 1 : 0;
    const maxSalvage = Math.max(0, owned - minKeep);
    const actual = Math.min(Math.max(1, qty), maxSalvage);
    if (actual <= 0) return 0;
    const refund = actual * getGearSalvageValue(itemId);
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
    const { runeIds: equippedRunes } = getEquippedIdsAcrossLoadouts(this.heroLoadouts);
    const minKeep = equippedRunes.has(runeId) ? 1 : 0;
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
    }
  }

  public triggerPetalRecallFromUi(): void {
    if (this.phase !== 'playing' || this.paused) return;
    this.toggleChindPetalRecall();
  }

  public triggerSkillEFromUi(): void {
    if (this.phase === 'playing' && !this.paused) this.trySkillE();
  }

  public triggerSkillQFromUi(): void {
    if (this.phase === 'playing' && !this.paused) this.trySkillQ();
  }

  public triggerDodgeFromUi(): void {
    if (this.phase === 'playing' && !this.paused) this.tryDodge();
  }

  public triggerDeflectFromUi(): void {
    if (this.phase === 'playing' && !this.paused) this.tryDeflect();
  }

  public triggerAttackFromUi(): void {
    if (this.phase === 'playing' && !this.paused) this.tryPlayerAttack();
  }

  private recomputePlayerStats(healBonus: boolean): void {
    const prevMax = this.stats.maxHp;
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels)
    );
    if (this.player) {
      const targetMax = (this.mode === 'duel' || this.mode === 'pvp_local') && this.phase === 'playing'
        ? Math.round(this.stats.maxHp * 3.2)
        : this.stats.maxHp;
      const diff = targetMax - prevMax;
      this.player.maxHp = targetMax;
      this.player.armor = this.stats.armor;
      this.player.magicArmor = this.stats.magicArmor;
      if (healBonus) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.max(25, diff));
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
    this.chronos.reset(this.player?.x ?? ARENA_CENTER_X, this.arena.groundY, this.stats.maxHp);
    this.nagozae.reset();
    this.zhiming.reset(this.player?.x ?? ARENA_CENTER_X, this.arena.groundY);
    this.tfuneon.reset();
    this.veldris.reset();
    this.veldrisAimHoldTimer = 0;
    this.chindMarks.reset();
  }

  private getCharacterStance(): CharacterId {
    return this.characterId;
  }

  private getEffectivePlayerArmor(): number {
    const base =
      this.stats.armor +
      this.relicMods.bonusArmor +
      (this.characterId === 'takayo' ? this.takayo.getBonusArmor() : 0);
    const tfBonus = this.characterId === 'tfuneon' ? Math.round(base * this.tfuneon.getBonusArmorPct()) : 0;
    return base + tfBonus;
  }

  private getEffectivePlayerMagicArmor(): number {
    return (
      this.stats.magicArmor +
      this.relicMods.bonusMagicArmor +
      (this.characterId === 'takayo' ? this.takayo.getBonusMagicArmor() : 0)
    );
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
    const alkoneEdge = this.characterId === 'alkone' && this.alkoneBloodEdgeTimer > 0 ? 1.2 : 1.0;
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
      airBonus
    );
  }

  private getEffectiveCooldownMult(): number {
    return (
      this.stats.cooldownMult *
      (this.isChindAberration() ? 0.9 : 1.0) *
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
    this.chronos.reset(LOBBY_PLAYER_X, this.arena.groundY, this.stats.maxHp);
    this.nagozae.reset();
    this.zhiming.reset(LOBBY_PLAYER_X, this.arena.groundY);
    this.veldris.reset();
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
    this.lobbyIdleTimer = 0;
    this.opponentGear = null;
    this.opponentGearDamageScale = 1.0;
    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels)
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
    if (this.showcaseMode && this.enemies[0]) {
      this.enemies[0].renderer.container.visible = false;
    }
    this.camX = LOBBY_CAM_X;
    this.camY = 435;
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
    this.chronos.reset(ARENA_CENTER_X, this.arena.groundY, this.stats.maxHp);
    this.nagozae.reset();
    this.zhiming.reset(ARENA_CENTER_X, this.arena.groundY);
    this.veldris.reset();
    this.chindMarks.reset();
    this.hazards.clear();
    this.duelAi.clearAll();

    this.stats = computeHeroStatsWithLoadout(
      this.characterId,
      this.getHeroLoadout(this.characterId),
      getHeroLevel(this.characterId, this.heroLevels)
    );
    const char = CHARACTER_DEFINITIONS[this.characterId];

    this.energy = this.mode === 'duel' || this.mode === 'pvp_local' ? 50 : 100;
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
    if (this.mode === 'campaign') {
      this.expedition.stop();
      const stageDef = getCampaignStageDefinition(this.campaignMapId, this.campaignStage);
      this.arenaTheme = this.campaignMapId;
      this.arena.setTheme(this.campaignMapId);
      this.activeModifier = stageDef.modifierId;
      const stageSeed = this.campaignCustomSeed ?? stageDef.defaultSeed;
      this.terrain.setupForTheme(this.campaignMapId, this.activeModifier, true, ARENA_CENTER_X, stageSeed);
      this.syncArenaFloorAndVoidState(true);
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
      this.camX = ARENA_CENTER_X + 80;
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
    this.snapFighterToVoidRockIfNeeded(this.player);
    this.spawnModeWave(1);
    this.camX = ARENA_CENTER_X + 100;
  }

  private spawnDuelOpponent(): void {
    const oppDef = CHARACTER_DEFINITIONS[this.duelOpponentId];
    this.opponentGear = generateDuelAiLoadout(this.duelOpponentId);
    const oppBonus = computeOpponentGearBonus(this.opponentGear);
    this.opponentGearDamageScale = oppBonus.damageScale;
    const oppHp = Math.round(oppDef.stats.maxHp * 3.6 * oppBonus.hpScale);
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
    this.energy = 50;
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
      sendPacket: (packet) => localPvpClient.sendCombatPacket(packet),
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
        if (counterDmg > 0 && this.player && this.player.hp > 0) {
          const hpDmg = this.absorbPlayerDamageWithShield(counterDmg);
          this.player.hp = Math.max(0, this.player.hp - hpDmg);
          this.player.flashTimer = 0.14;
          this.spawnDamageNumber(this.player.x, this.player.y - 98, counterDmg, { kind: 'playerHit', heavy: true });
          if (this.player.hp <= 0) {
            this.pvpSync.notifyLocalPlayerKo();
          }
        }
      },
      onRemoteReflect: (dmg, x, y) => {
        if (dmg > 0 && this.player && this.player.hp > 0) {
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
        this.juraen.aimingQ = false;
        this.mujinkafu.drawingQ = false;
        this.zhiming.drawingQ = false;
        this.chindAimTimer = 0;
        this.targetCamTilt = 0;
        this.slowMoTimer = 0.45;
        this.shakeIntensity = Math.max(this.shakeIntensity, 20);
        sound.playUltimateBlast();
        this.pushEvent('ko', banner);
        if (winnerSlot && winnerSlot === this.pvpSync.mySlot) {
          this.souls += 150;
          this.persistSave();
        }
        this.emitHud(true);
      },
      onNextRoundSynced: (nextRound) => {
        this.startLocalPvpRound(nextRound);
      },
    });
  }

  private startLocalPvpRound(roundNumber: number): void {
    const payload = this.pvpMatchPayload;
    if (!payload) return;
    const isP1 = payload.mySlot === 'p1';
    const me = isP1 ? payload.p1 : payload.p2;
    const opp = isP1 ? payload.p2 : payload.p1;
    const char = CHARACTER_DEFINITIONS[me.heroId];
    const oppDef = CHARACTER_DEFINITIONS[opp.heroId];

    this.terrain.clear();
    this.arena.setFlatFloorVisible(true);
    this.activeModifier = null;
    this.vfx.clear();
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
    this.nagozae.reset();
    this.tfuneon.reset();
    this.veldris.reset();
    this.veldrisAimHoldTimer = 0;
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
    this.energy = 50;
    this.skillECooldown = 0;
    this.skillQCooldown = 0;
    this.dodgeCooldown = 0;
    this.attackCooldown = 0;
    this.combo = 0;
    this.activeRelics = [];
    this.relicMods = computeRelicModifiers([]);

    this.stats = computeHeroStatsWithLoadout(me.heroId, me.loadout, me.loadout?.heroLevel);
    const myStartX = isP1 ? ARENA_CENTER_X - 280 : ARENA_CENTER_X + 280;
    const oppStartX = isP1 ? ARENA_CENTER_X + 280 : ARENA_CENTER_X - 280;
    const myHp = Math.round(this.stats.maxHp * 3.2);
    const oppStats = computeHeroStatsWithLoadout(opp.heroId, opp.loadout, opp.loadout?.heroLevel);
    const oppHp = Math.round(oppStats.maxHp * 3.2);

    this.chronos.reset(myStartX, this.arena.groundY, myHp);
    this.zhiming.reset(myStartX, this.arena.groundY);
    this.veldris.reset();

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
    this.pvpBridge.setupOpponent(oppDef.id, oppStartX, this.arena.groundY, oppHp);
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
    this.vfx.mirrorEnabled = true;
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
    else if (this.tfuneon.isFortifying()) statusTag = 'THỦ KHIÊN';
    else if (this.zhiming.isDrunk()) statusTag = 'TÚY KIẾM';

    return {
      chindAberration: this.isChindAberration(),
      chindSwordMode: this.characterId === 'chind' && this.sakuraPetals.length > 0,
      takayoRobot: this.characterId === 'takayo' && this.takayo.isRobotActive(),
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
      statusTag,
    };
  }

  private handleIncomingPvpHit(hit: PvpHitPacket): void {
    const p = this.player;
    const rival = this.enemies[0];
    if (!p || p.state === 'death' || p.hp <= 0 || this.pvpSync.isInputLocked()) return;

    // 1. Dodge i-frame -> PERFECT DODGE!
    if (p.invincibleTimer > 0) {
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
      this.characterId === 'kensei' &&
      rival &&
      this.kensei.tryParryIncomingHit(rival.x, this.buildKenseiCtx({ x: rival.x, y: rival.y - 48 }))
    ) {
      this.pvpSync.sendParry(p.x, p.y, Math.round(this.stats.baseAtk * 1.15));
      return;
    }

    // 3. ChinD Q Sakura Substitute
    if (this.characterId === 'chind' && this.chindSubstituteTimer > 0) {
      this.triggerChindSakuraShatter();
      this.pvpSync.sendEvade(p.x, p.y, true);
      return;
    }

    // 4. Aether Storm Q Dome Immunity
    if (this.characterId === 'aether' && this.aetherStormTimer > 0) {
      this.vfx.spawnAuraRing(p.x, p.y - 48, 0x38bdf8, 90);
      this.vfx.spawnFloatingText(p.x, p.y - 108, 'KHIÊN BÃO SÉT!', 0x7dd3fc, 17);
      return;
    }

    // 5. Alkone Q Blood Rage Physical Immunity
    if (this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0 && hit.isPhysical) {
      this.vfx.spawnFloatingText(p.x, p.y - 108, 'IMMUNE!', 0xfef08a, 18);
      return;
    }

    let dmg = Math.max(2, Math.round(hit.dmg));

    // Ronin Q 20% DMG Resist
    if (this.characterId === 'ronin' && this.roninDmgResistTimer > 0) {
      dmg = Math.max(2, Math.round(dmg * 0.8));
    }

    // TFuneon SWAT Shield Fortify (-55% DMG & 15% Reflect!)
    if (this.characterId === 'tfuneon') {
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
    const hpDmg = this.absorbPlayerDamageWithShield(dmg);
    p.hp = Math.max(0, p.hp - hpDmg);
    p.flashTimer = 0.14;
    p.vx = hit.kbX;
    p.vy = Math.min(p.vy, hit.kbY);

    if (hit.slowSec > 0) p.slowTimer = Math.max(p.slowTimer, hit.slowSec);
    if (hit.burnSec > 0) {
      p.burnTimer = Math.max(p.burnTimer, hit.burnSec);
      p.burnDps = Math.max(p.burnDps, hit.burnDps);
    }
    if (hit.poisonSec > 0) p.poisonTimer = Math.max(p.poisonTimer, hit.poisonSec);
    if (hit.atkDebuffSec > 0) p.atkDebuffTimer = Math.max(p.atkDebuffTimer, hit.atkDebuffSec);
    if (hit.physVulnSec > 0) p.physVulnTimer = Math.max(p.physVulnTimer, hit.physVulnSec);
    if (hit.combatWeakenSec > 0) p.combatWeakenTimer = Math.max(p.combatWeakenTimer, hit.combatWeakenSec);

    const effStun = this.pvpSync.scalePvpStun(hit.stunSec);
    if (effStun > 0 && p.hp > 0) {
      p.currentAttack = null;
      p.state = 'stunned';
      p.stateTime = 0;
      p.stunTimer = Math.max(p.stunTimer, effStun);
      if (this.characterId === 'juraen') {
        this.juraen.cancelELeapAim();
        this.juraen.aimingQ = false;
      }
    } else if (hit.heavy && p.hp > 0) {
      p.currentAttack = null;
      p.state = 'hit';
      p.stateTime = 0;
      p.stateDuration = 0.28;
    }

    this.shakeIntensity = Math.max(this.shakeIntensity, hit.heavy ? 13 : 6);
    if (rival) {
      this.vfx.spawnImpact(p.x, p.y - 52, hit.dir, rival.palette, hit.heavy, this.stats.vfxScale);
    }
    this.spawnDamageNumber(p.x, p.y - 98, dmg, { kind: 'playerHit', heavy: hit.heavy, isCrit: hit.isCrit });
    sound.playHit(hit.heavy);

    if (p.hp <= 0) {
      p.state = 'knockback';
      p.vx = hit.dir * 380;
      p.vy = -240;
      this.pvpSync.notifyLocalPlayerKo();
    }
  }

  private updateRemotePvpVisuals(f: Fighter, dt: number, draw: boolean): void {
    f.animClock += dt;
    f.flashTimer = Math.max(0, f.flashTimer - dt);

    // Detect remote attack/skill/dodge transitions & trigger vivid PixiJS VFX + SFX!
    const stateChanged = f.state !== this.lastRemotePvpState;
    const stateRestarted = !stateChanged && f.stateTime + 0.04 < this.lastRemotePvpStateTime;
    if (stateChanged || stateRestarted) {
      this.spawnRemotePvpStateVfx(f);
    }
    this.lastRemotePvpState = f.state;
    this.lastRemotePvpStateTime = f.stateTime;

    const meta = this.pvpSync.opponentMeta;
    const chindSwordDrawn = f.stance === 'chind' && Boolean(meta.chindSwordMode);
    const isJuraenCannon = f.stance === 'juraen' && meta.juraenForm === 'cannon';
    const rawTargetPose = evaluateTargetPose(
      f.state,
      f.stateTime,
      f.stateDuration,
      f.animClock,
      f.vy,
      f.stance,
      chindSwordDrawn,
      isJuraenCannon
    );
    const targetPose = applyOrganicMotion(rawTargetPose, f.vx, f.vy, 0, f.facing);
    f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-22 * dt));
    f.joints = computeSkeleton(f.x, f.y, f.facing, f.pose, f.scale, {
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

    if ((isAttacking || f.state === 'dodge') && f.joints.bladeVisibleR) {
      f.bladeTrailR.push({ x: f.joints.bladeTipR.x, y: f.joints.bladeTipR.y });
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
      this.arena.groundY,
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
        isSlowed: f.slowTimer > 0,
        isBurning: f.burnTimer > 0,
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
        takayoChestOpen: f.stance === 'takayo' && f.state === 'takayoChestMissiles' ? 1 : 0,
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

    // 9. Mujinkafu: Q Monochrome Domain Slow & Exact Drawn Slash Lines!
    if (this.characterId === 'mujinkafu') {
      if (this.mujinkafu.drawingQ) {
        domainSlow = 0.42;
        domainColor = 0xf8fafc;
      }
      if (this.mujinkafu.afterimage.active) {
        fx.push({ k: 'clone', x: r(this.mujinkafu.afterimage.x), y: r(this.mujinkafu.afterimage.y), f: p.facing });
      }
      for (const stroke of this.mujinkafu.strokes) {
        if (stroke.length >= 2) {
          const a = stroke[0];
          const b = stroke[stroke.length - 1];
          fx.push({ k: 'chain', x1: r(a.x), y1: r(a.y), x2: r(b.x), y2: r(b.y), c: 0xf8fafc, w: 5 });
        }
      }
    }

    // 10. Takayo: 10 Chest Missiles
    if (this.characterId === 'takayo') {
      for (const m of this.takayo.getPvpMissiles()) {
        fx.push({ k: 'bullet', x: r(m.x), y: r(m.y), c: 0x6366f1, r: 8 });
      }
    }

    // 11. Oceanor: Great White Shark & Trident Lightning Beam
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

    // 16. ZhiMing: Orbiting Little Dragon, Q Domain Slow, Live Drawn Dragon Path, GIANT FIRE DRAGON & Flame Breath!
    if (this.characterId === 'zhiming') {
      const littlePts = this.zhiming.getPvpLittleDragonPts();
      if (littlePts.length >= 4) {
        fx.push({ k: 'drawPath', pts: littlePts, c: 0xf97316 });
      }
      if (this.zhiming.drawingQ) {
        domainSlow = 0.45;
        domainColor = 0xf97316;
        if (this.zhiming.drawPath.length >= 2) {
          const pts: number[] = [];
          const step = Math.max(1, Math.floor(this.zhiming.drawPath.length / 18));
          for (let i = 0; i < this.zhiming.drawPath.length; i += step) {
            pts.push(r(this.zhiming.drawPath[i].x), r(this.zhiming.drawPath[i].y));
          }
          const last = this.zhiming.drawPath[this.zhiming.drawPath.length - 1];
          pts.push(r(last.x), r(last.y));
          fx.push({ k: 'drawPath', pts, c: 0xf97316 });
        }
      }
      if (this.zhiming.greatDragon.active && this.zhiming.greatDragon.path.length >= 2) {
        const path = this.zhiming.greatDragon.path;
        const pts: number[] = [];
        const step = Math.max(1, Math.floor(path.length / 20));
        for (let i = 0; i < path.length; i += step) {
          pts.push(r(path[i].x), r(path[i].y));
        }
        const last = path[path.length - 1];
        pts.push(r(last.x), r(last.y));
        fx.push({
          k: 'dragon',
          pts,
          prog: Number(Math.min(1, Math.max(0, this.zhiming.greatDragon.progress)).toFixed(3)),
        });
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

    return { fx, domainSlow, domainColor };
  }

  /** Spawns crisp melee slashes, dodge arcs & hero SFX (while projectiles/dragons/tornadoes are mirrored 1-to-1 by liveFx!) */
  private spawnRemotePvpStateVfx(f: Fighter): void {
    const st = f.state;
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
    if (isQ || isE) {
      sound.playHeroBurst(f.stance);
      return;
    }

    const heavy = st.endsWith('3') || st.endsWith('4') || st.endsWith('5') || st.includes('Plunge');
    sound.playHeroBasicAttack(f.stance, heavy, heavy ? 4 : 1);
  }

  private clearFighters(): void {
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
    const clampedX = Math.max(this.arena.arenaLeft + 90, Math.min(this.arena.arenaRight - 90, x));
    const hasCustomWeaponVisual =
      archetype === 'berserker' ||
      archetype === 'cryomancer' ||
      archetype === 'chrono_warden' ||
      archetype === 'necro_summoner' ||
      archetype === 'sky_stalker' ||
      archetype === 'boss_ignis' ||
      archetype === 'boss_vexa';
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
      maxHp,
      armor:
        armorOverride ??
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
          : 8),
      magicArmor:
        magicArmorOverride ??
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
          : 10),
      maxGuardHp,
      palette,
      dodgeChance,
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

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (e.repeat) return;
    this.keys.add(code);

    if (code === 'KeyT') {
      this.toggleRig();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (code === 'Escape') {
      if (this.phase === 'playing' && !this.paused && this.characterId === 'huyiyang' && this.huyiyang.chargeStanceActive) {
        this.cancelHuyiyangChargeQ(true);
        return;
      }
      if (this.phase === 'playing') this.setPaused(!this.paused);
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
      if (this.hitstopTimer > 0) this.combatFeel.queueInput('dodge');
      else this.tryDodge();
    } else if (code === 'KeyE') {
      if (this.characterId === 'gnyx') {
        if (!e.repeat) {
          this.gnyx.beginHoldE(this.skillECooldown, this.phase);
        }
      } else if (this.characterId === 'tfuneon') {
        if (!e.repeat && this.player) {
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
      }
    } else if (code === 'KeyF') {
      if (this.characterId === 'chind') this.toggleChindPetalRecall();
    } else if (code === 'KeyX') {
      this.tryFinisher();
    } else if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
      this.tryJump();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
    if (e.code === 'KeyE' && this.characterId === 'tfuneon' && this.tfuneon.holdingE && this.player) {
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
    if (e.code === 'KeyE' && this.characterId === 'gnyx' && this.gnyx.holdingE && this.player) {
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
    const rect = this.app.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.hasMousePos = true;
    if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ && this.leftMouseDown) {
      this.mujinkafu.extendDrawStroke(this.getMouseWorldPos());
    }
    if (this.characterId === 'zhiming' && this.zhiming.drawingQ && this.leftMouseDown) {
      this.zhiming.onPointerMoveQ(this.getMouseWorldPos());
    }
  }

  private getMouseWorldPos(): Vec2 {
    const zoom = this.world.scale.x || 1;
    const dx = (this.mouseScreenX - this.world.x) / zoom;
    const dy = (this.mouseScreenY - this.world.y) / zoom;
    const cos = Math.cos(-this.world.rotation);
    const sin = Math.sin(-this.world.rotation);
    const wx = this.world.pivot.x + dx * cos - dy * sin;
    const wy = this.world.pivot.y + dx * sin + dy * cos;
    return {
      x: Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, wx)),
      y: Math.max(MIN_AIR_Y + 25, Math.min(this.arena.groundY - 4, wy)),
    };
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.phase !== 'playing' || this.paused) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    if (this.app) {
      const rect = this.app.canvas.getBoundingClientRect();
      this.mouseScreenX = e.clientX - rect.left;
      this.mouseScreenY = e.clientY - rect.top;
      this.hasMousePos = true;
    }
    if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ) {
      if (e.button === 0) {
        this.leftMouseDown = true;
        this.mujinkafu.beginDrawStroke(this.getMouseWorldPos());
      } else if (e.button === 2) {
        this.tryMujinkafuSheathe();
      }
      return;
    }
    if (this.characterId === 'zhiming' && this.zhiming.drawingQ) {
      if (e.button === 0) {
        this.leftMouseDown = true;
        this.zhiming.onPointerDownQ(this.getMouseWorldPos());
      } else if (e.button === 2) {
        this.zhiming.finalizeDrawQ(this.buildZhiMingCtx(this.getMouseWorldPos()), false);
      }
      return;
    }
    if (this.characterId === 'huyiyang' && this.huyiyang.chargeStanceActive) {
      if (e.button === 0) {
        this.leftMouseDown = true;
        this.huyiyang.beginChargeHold();
      } else if (e.button === 2) {
        this.cancelHuyiyangChargeQ(true);
      }
      return;
    }
    if (e.button === 0) {
      this.leftMouseDown = true;
      if (this.hitstopTimer > 0) this.combatFeel.queueInput('attack');
      else this.tryPlayerAttack(this.getMouseWorldPos());
    } else if (e.button === 2) {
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
    if (e.button === 0) {
      this.leftMouseDown = false;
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

  private handleTouchStart(e: TouchEvent): void {
    if (this.phase !== 'playing' || this.paused || !this.app) return;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const rect = this.app.canvas.getBoundingClientRect();
    this.mouseScreenX = t.clientX - rect.left;
    this.mouseScreenY = t.clientY - rect.top;
    this.hasMousePos = true;

    if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ) {
      e.preventDefault();
      this.leftMouseDown = true;
      this.mujinkafu.beginDrawStroke(this.getMouseWorldPos());
      return;
    }
    if (this.characterId === 'zhiming' && this.zhiming.drawingQ) {
      e.preventDefault();
      this.leftMouseDown = true;
      this.zhiming.onPointerDownQ(this.getMouseWorldPos());
      return;
    }
    if (this.characterId === 'huyiyang' && this.huyiyang.chargeStanceActive) {
      e.preventDefault();
      this.leftMouseDown = true;
      this.huyiyang.beginChargeHold();
      return;
    }
    if (
      (this.characterId === 'ronin' && this.roninAimingQTimer > 0) ||
      (this.characterId === 'juraen' && (this.juraen.aimingE || this.juraen.aimingQ)) ||
      (this.characterId === 'chind' && this.sakuraPetals.length > 0)
    ) {
      e.preventDefault();
      this.tryPlayerAttack(this.getMouseWorldPos());
    }
  }

  private handleTouchMove(e: TouchEvent): void {
    if (this.phase !== 'playing' || this.paused || !this.app) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const rect = this.app.canvas.getBoundingClientRect();
    this.mouseScreenX = t.clientX - rect.left;
    this.mouseScreenY = t.clientY - rect.top;
    this.hasMousePos = true;
    if (this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ && this.leftMouseDown) {
      e.preventDefault();
      this.mujinkafu.extendDrawStroke(this.getMouseWorldPos());
    } else if (this.characterId === 'zhiming' && this.zhiming.drawingQ && this.leftMouseDown) {
      e.preventDefault();
      this.zhiming.onPointerMoveQ(this.getMouseWorldPos());
    }
  }

  private handleTouchEnd(): void {
    if (!this.leftMouseDown) return;
    this.leftMouseDown = false;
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

  // --- Player Actions ---

  private isPlayerActionLocked(f: Fighter): boolean {
    return (
      f.state === 'hit' ||
      f.state === 'knockback' ||
      f.state === 'getup' ||
      f.state === 'death' ||
      f.state === 'stunned' ||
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
    const voidMode = this.terrain.isVoidFloatingMode();
    this.arena.setFlatFloorVisible(!voidMode);
    if (voidMode) {
      this.voidMaxLives = VOID_MAX_LIVES;
      if (resetLives || this.voidLives <= 0) {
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
      if (this.mode === 'training') {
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

      this.voidLives = Math.max(0, this.voidLives - 1);
      if (this.voidLives > 0) {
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
        f.hp = Math.max(1, Math.round(f.maxHp * VOID_RESPAWN_HP_RATIO));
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
        this.pushEvent('ko', 'RƠI VỰC — HẾT MẠNG!');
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
    if (f.isBoss || f.isDummy) {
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

    if (f.state !== 'death' && !f.killed) {
      f.hp = 0;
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
    return f.y >= this.arena.groundY - 2 || this.terrain.isStandingOnPlatform(f.x, f.y, dropTimer, String(f.id));
  }

  private isAirborne(f: Fighter): boolean {
    if (this.terrain.isVoidFloatingMode()) {
      return !this.isFighterGrounded(f);
    }
    return !this.isFighterGrounded(f) && f.y < this.arena.groundY - 14;
  }

  private performPlayerJump(): void {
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
    const p = this.player;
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
    const consumed = this.combatFeel.consumeBuffered();
    if (!consumed) return;
    if (consumed === 'deflect') this.tryDeflect();
    else if (consumed === 'dodge') this.tryDodge();
    else if (consumed === 'attack') this.tryPlayerAttack(this.hasMousePos ? this.getMouseWorldPos() : undefined);
    else if (consumed === 'skillE') this.trySkillE();
    else if (consumed === 'skillQ') this.trySkillQ();
  }

  private tryDodge(): void {
    const p = this.player;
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
    if (this.dodgeCooldown > 0) return;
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
    p.state = 'dodge';
    p.dodgeDir = dodgeDir;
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
        this.vfx.spawnFloatingText(p.x, p.y - 106, 'INSTANT RELOAD!', 0xfef08a, 18);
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
    this.vfx.spawnDodgeArc(p.x, p.y, travelDir, {
      outer: p.palette.slashOuter,
      mid: p.palette.outline,
      core: p.palette.slashCore,
    });
    this.vfx.spawnDust(p.x, this.arena.groundY, -travelDir, 8);
  }

  private tryPlayerAttack(clickWorld?: Vec2): void {
    const p = this.player;

    // If ChinD is currently mid Blossom Dash-Through -> Left-Click right as ChinD touches enemy leaves a Blood Suture Cut & teleports to initial LMB destination!
    if (this.characterId === 'chind' && this.chindBlossomDash) {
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

    // --- MUJINKAFU INVISIBLE BLADE ASSASSIN (7★) KIT ---
    if (this.characterId === 'mujinkafu') {
      if (this.mujinkafu.drawingQ || this.mujinkafu.isVoidDashing()) return;
      // NO auto-aim: always slash strictly toward cursor / manual facing!
      if (clickWorld && Math.abs(clickWorld.x - p.x) > 10) {
        p.facing = clickWorld.x >= p.x ? 1 : -1;
      }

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
            this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
          }
        } else {
          p.bufferedAttack = true;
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
        this.beginAttack(p, PLAYER_ATTACKS.mujinkafuAirSlash);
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
        this.beginAttack(p, PLAYER_ATTACKS.mujinkafuDashSlash);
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
        this.beginAttack(p, PLAYER_ATTACKS.mujinkafuAtk1);
      }
      return;
    }

    // --- JURAEN HYBRID GUNLANCE KIT ---
    if (this.characterId === 'juraen') {
      // Pressing Click while Q Radar is sweeping -> FIRE SPEAR IMMEDIATELY!
      if (this.juraen.aimingQ) {
        this.juraen.fireQSpear(
          p.x,
          p.y,
          p.facing,
          (heavy) => sound.playGunshot(heavy),
          (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
          (label) => this.pushEvent('juraen', label)
        );
        this.beginAttack(p, PLAYER_ATTACKS.juraenThrowQ);
        return;
      }

      // Pressing Click while E Pin-Aim is active -> LAUNCH PARABOLIC LEAP SLAM TO CLICKED X!
      if (this.juraen.aimingE) {
        const pinX = clickWorld ? clickWorld.x : this.hasMousePos ? this.getMouseWorldPos().x : p.x + p.facing * 320;
        const res = this.juraen.confirmELeap(
          p.x,
          p.y,
          pinX,
          this.arena.arenaLeft,
          this.arena.arenaRight,
          () => sound.playJuraenHookBlast(),
          (label) => this.pushEvent('juraen', label)
        );
        p.facing = res.facing;
        p.invincibleTimer = res.duration;
        if (this.phase === 'playing') {
          this.skillECooldown = CHARACTER_DEFINITIONS.juraen.stats.baseCdE * this.getEffectiveCooldownMult();
        }
        this.beginAttack(p, { ...PLAYER_ATTACKS.juraenLeapDive, duration: res.duration + 0.08 });
        return;
      }

      if (this.juraen.isBusy()) return;

      if (this.juraen.form === 'cannon') {
        if (this.attackCooldown > 0) return;
        if (p.currentAttack && p.stateTime < p.stateDuration * 0.72) return;
        if (clickWorld && Math.abs(clickWorld.x - p.x) > 16) {
          p.facing = clickWorld.x >= p.x ? 1 : -1;
        }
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
      if (!this.juraen.hasLance) {
        if (this.isAirborne(p)) {
          if (p.airComboUsed) return;
          p.airComboUsed = true;
          this.beginAttack(p, PLAYER_ATTACKS.juraenAirDagger);
          return;
        }
        this.beginAttack(p, PLAYER_ATTACKS.juraenDagger1);
        return;
      }
      if (this.isAirborne(p)) {
        if (p.airComboUsed) return;
        p.airComboUsed = true;
        this.beginAttack(p, PLAYER_ATTACKS.juraenAirLance);
        return;
      }
      this.beginAttack(p, PLAYER_ATTACKS.juraenLance1);
      return;
    }

    // --- TAKAYO MECHA TITAN FIGHTER KIT ---
    if (this.characterId === 'takayo') {
      if (this.takayo.isGrabDashing() || this.takayo.isChannelingMissiles()) return;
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
      if (this.kensei.isParryActive() || this.kensei.isWhiffVulnerable()) return;
      if (clickWorld && Math.abs(clickWorld.x - p.x) > 12) p.facing = clickWorld.x >= p.x ? 1 : -1;
      if (p.currentAttack && p.currentAttack.nextCombo) {
        const cancelAt = p.currentAttack.cancelAfter / p.attackSpeedScale;
        if (p.stateTime >= cancelAt) {
          this.beginAttack(p, PLAYER_ATTACKS[p.currentAttack.nextCombo]);
          this.kensei.onBasicAttackSwing(this.buildKenseiCtx(clickWorld ?? { x: p.x + p.facing * 260, y: p.y - 48 }));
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
        this.beginAttack(p, PLAYER_ATTACKS.kenseiAir1);
      } else {
        this.beginAttack(p, PLAYER_ATTACKS.kenseiAttack1);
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
    const p = this.player;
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
      const pinX = this.hasMousePos ? this.getMouseWorldPos().x : p.x + p.facing * 320;
      const res = this.juraen.confirmELeap(
        p.x,
        p.y,
        pinX,
        this.arena.arenaLeft,
        this.arena.arenaRight,
        () => sound.playDash(true),
        (label) => this.pushEvent('juraen', label)
      );
      p.facing = res.facing;
      p.invincibleTimer = res.duration;
      if (this.phase === 'playing') {
        this.skillECooldown = CHARACTER_DEFINITIONS.juraen.stats.baseCdE * this.getEffectiveCooldownMult();
      }
      this.beginAttack(p, { ...PLAYER_ATTACKS.juraenLeapDive, duration: res.duration + 0.08 });
      return;
    }

    if (this.skillECooldown > 0 && this.phase === 'playing') return;

    // TAKAYO Q-FORM E: Open Chest Hatch & Fire 10 Cursor-Aimed Missiles (shorter CD while in Robot Form!)
    if (this.characterId === 'takayo' && this.takayo.isRobotActive()) {
      if (this.takayo.isChannelingMissiles()) return;
      this.skillECooldown = TAKAYO_ROBOT_E_CD * this.getEffectiveCooldownMult();
      this.takayo.startChestMissilesE((label) => this.pushEvent('takayo', label));
      this.beginAttack(p, PLAYER_ATTACKS.takayoChestMissiles);
      return;
    }

    // Juraen Lance E Pin-Aim enters aiming BEFORE starting CD (and requires Lance in hand!)
    if (this.characterId === 'juraen' && this.juraen.form === 'lance') {
      if (this.juraen.isBusy()) return;
      if (!this.juraen.hasLance) {
        this.vfx.spawnFloatingText(p.x, p.y - 114, 'MẤT GIÁO! CHẠY NHẶT HOẶC [R] SANG PHÁO!', 0xfb923c, 16);
        return;
      }
      const mouseX = this.hasMousePos ? this.getMouseWorldPos().x : p.x + p.facing * 320;
      if (this.juraen.startELeapAim(p.x, mouseX, this.arena.arenaLeft, this.arena.arenaRight)) {
        this.beginAttack(p, PLAYER_ATTACKS.juraenLeapAim);
        this.vfx.spawnFloatingText(p.x, p.y - 118, 'CLICK CHUỘT GHIM VỊ TRÍ BỔ NHÀO!', 0xfef08a, 17);
      }
      return;
    }

    const baseE = CHARACTER_DEFINITIONS[this.characterId].stats.baseCdE;
    const cd = baseE * this.getEffectiveCooldownMult();
    this.skillECooldown = cd;
    this.applySkillHpCost();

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
      this.oceanor.fireOceanLightningE(this.buildOceanorCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.oceanorSkillE);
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
      this.beginAttack(p, PLAYER_ATTACKS.mujinkafuVoidStep);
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
      const moveDir = this.getMoveInput();
      if (moveDir !== 0) p.facing = moveDir;
      this.chindAimTimer = 3.0 * this.getEffectiveDurationMult();
      this.chindRadarPhase = 0;
      this.chindLobbyAutoFireE = false;
      this.beginAttack(p, PLAYER_ATTACKS.chindAimE);
      p.vx = -p.facing * 260;
      sound.playChainWhip(false);
      this.pushEvent('chind', 'RADAR QUÉT 3s — CLICK / E BẮN XÍCH LỬA 10M!');
      return;
    }

    if (this.characterId === 'denrai') {
      // DENRAI E: Toss spinning coin into the air + brief Stealth!
      this.denraiStealthTimer = 1.85;
      this.beginAttack(p, PLAYER_ATTACKS.denraiTossCoin);
      sound.playCoinToss();
      this.vfx.spawnAuraRing(p.x, p.y - 46, 0x34d399, 88);
      this.pushEvent('venom', 'STEALTH + COIN TOSS!');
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
    const p = this.player;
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

    // If Juraen is already aiming Q Spear Radar -> pressing Q again locks & fires!
    if (this.characterId === 'juraen' && this.juraen.aimingQ) {
      this.juraen.fireQSpear(
        p.x,
        p.y,
        p.facing,
        () => sound.playJuraenSpearQ(),
        (x, y, c, r) => this.vfx.spawnAuraRing(x, y, c, r),
        (label) => this.pushEvent('juraen', label)
      );
      this.beginAttack(p, PLAYER_ATTACKS.juraenThrowQ);
      return;
    }

    if (this.characterId === 'juraen' && !this.juraen.hasLance) {
      this.vfx.spawnFloatingText(p.x, p.y - 114, 'NHẶT GIÁO TRƯỚC KHI DÙNG Q!', 0xfb923c, 17);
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

    if (this.phase === 'playing' && (this.energy < this.maxEnergy || this.skillQCooldown > 0)) return;

    if (this.phase === 'playing') {
      this.energy = 0;
      const baseQ = CHARACTER_DEFINITIONS[this.characterId].stats.baseCdQ;
      this.skillQCooldown = baseQ * this.getEffectiveCooldownMult();
      this.applySkillHpCost();
    }

    if (this.characterId === 'takayo') {
      p.invincibleTimer = 0.65;
      this.skillECooldown = 0; // Ready to open chest missiles right after transforming!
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

    if (this.characterId === 'kensei') {
      const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 300, y: p.y - 48 };
      p.invincibleTimer = 0.45;
      this.kensei.startDomainQ(this.buildKenseiCtx(mw));
      this.beginAttack(p, PLAYER_ATTACKS.kenseiSkillQ);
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

    if (this.characterId === 'juraen') {
      // JURAEN Q: Phi Giáo Đoạt Mệnh — Fast Long-Range Radar Aim (Headshot = Instant Kill, loses lance!)
      if (this.hasMousePos) {
        const mw = this.getMouseWorldPos();
        if (Math.abs(mw.x - p.x) > 12) p.facing = mw.x >= p.x ? 1 : -1;
      } else {
        const moveDir = this.getMoveInput();
        if (moveDir !== 0) p.facing = moveDir;
      }
      if (this.juraen.startQAim(p.facing)) {
        this.beginAttack(p, PLAYER_ATTACKS.juraenAimQ);
        sound.playJuraenTransform();
        this.vfx.spawnAuraRing(p.x, p.y - 52, 0x14b8a6, 120);
        this.pushEvent('juraen', 'PHI GIÁO RADAR — BẤM Q / CLICK ĐỂ PHI (TRÚNG ĐẦU = TẤT SÁT!)');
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
      // KAZETSU Q: Cuồng Phong Cửu Thiên — Cast directly at CURSOR X (unlimited range!), larger tornado, spins enemies dizzy + 6 slashes + 15% speed boost!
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
      // DENRAI Q: DUAL HIGH NOON — Farther Backward Leap + 12 Dual-Revolver Shots + Backflip Holstering 1 Gun!
      p.invincibleTimer = 1.88;
      this.denraiAmmo = this.denraiMaxAmmo;
      this.denraiReloadTimer = 0;
      this.highNoonSunsetAlpha = 0.56;
      this.slowMoTimer = 0.65;
      this.targetZoom = 1.08;
      this.targetCamTilt = -p.facing * 0.14;
      this.beginAttack(p, PLAYER_ATTACKS.denraiHighNoon);
      // Leap much farther backward while fanning 12 alternating dual-gun shots, then backflip holstering 1 gun!
      p.vx = -p.facing * 740;
      p.vy = -280;
      sound.playHighNoonBell();
      this.vfx.spawnDust(p.x, this.arena.groundY, p.facing, 14);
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
    this.cinematicMotion.triggerHuyiyangThrowZoom(power, mode);
    this.beginAttack(p, PLAYER_ATTACKS.huyiyangSkillQ);
    this.emitHud(true);
  }

  private beginAttack(f: Fighter, spec: AttackSpec): void {
    const preserveFreeAimFacing =
      spec.state === 'denraiShoot' ||
      spec.state === 'denraiAirShoot' ||
      spec.state === 'huyiyangThrow' ||
      spec.state === 'huyiyangAirThrow' ||
      spec.state === 'huyiyangSkillQ';
    if (f.isPlayer && spec.state !== 'backSpin' && !preserveFreeAimFacing) {
      const moveDir = this.getMoveInput();
      if (moveDir !== 0) f.facing = moveDir;
      else {
        const nearest = this.findNearestEnemy(f.x);
        if (nearest && Math.abs(nearest.x - f.x) < 340) {
          f.facing = nearest.x >= f.x ? 1 : -1;
        }
      }
    }
    if (f.isPlayer && this.mode === 'pvp_local' && this.phase === 'playing') {
      const aimPt = this.hasMousePos
        ? this.getMouseWorldPos()
        : this.enemies[0]
        ? { x: this.enemies[0].x, y: this.enemies[0].y - 48 }
        : { x: f.x + f.facing * 320, y: f.y - 48 };
      this.pvpSync.sendAction({
        heroId: this.characterId,
        state: spec.state,
        duration: Math.min(2.5, spec.duration / Math.max(0.5, this.stats.attackSpeedMult)),
        x: Math.round(f.x),
        y: Math.round(f.y),
        facing: f.facing,
        aimX: Math.round(aimPt.x),
        aimY: Math.round(aimPt.y),
        heavy: Boolean(spec.heavy),
      });
    }

    const juraenHeatSlow =
      f.isPlayer &&
      this.characterId === 'juraen' &&
      (spec.state === 'juraenLance1' ||
        spec.state === 'juraenLance2' ||
        spec.state === 'juraenLance3' ||
        spec.state === 'juraenAirLance')
        ? this.juraen.getLanceSpeedMult()
        : 1.0;
    const takayoAtkSlow = f.isPlayer && this.characterId === 'takayo' ? this.takayo.getAttackSpeedMult() : 1.0;
    const zhimingDrunkAtk = f.isPlayer && this.characterId === 'zhiming' ? this.zhiming.getAttackSpeedMult() : 1.0;
    const speedScale = f.isPlayer ? this.stats.attackSpeedMult * juraenHeatSlow * takayoAtkSlow * zhimingDrunkAtk : 1;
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
      if (st === 'takayoSkillE' || st === 'takayoTransformQ' || st === 'takayoChestMissiles') return;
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
    } else if (st === 'takayoChestMissiles' || st === 'zhimingBreathE') {
      sound.stopChannel('channel_loop', 0.14);
    }
  }

  private getMoveInput(): -1 | 0 | 1 {
    if (this.phase !== 'playing') return 0;
    if (this.mode === 'pvp_local' && this.pvpSync.isInputLocked()) return 0;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualMoveX < 0;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualMoveX > 0;
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  private findNearestEnemy(x: number): Fighter | null {
    let best: Fighter | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      const d = Math.abs(e.x - x);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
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
      this.lastFeelOffsets = this.combatFeel.update(rawDt, 0);
      this.updateCamera(rawDt);
      this.renderScreenFlash(rawDt);
      return;
    }

    // Slow-motion world scale (Mujinkafu Q: 5% PvE / 42% PvP Duel so rivals can react; ChinD E & Juraen Q Radar: ~20%!)
    const mujinSlowMo = this.characterId === 'mujinkafu' && this.mujinkafu.drawingQ;
    const zhimingSlowMo = this.characterId === 'zhiming' && this.zhiming.drawingQ;
    const chindSlowMo = this.player?.state === 'chindAimE';
    const juraenSlowMo = this.characterId === 'juraen' && this.juraen.aimingQ;
    const remoteDomainScale =
      this.mode === 'pvp_local' && this.phase === 'playing' ? this.pvpSync.remoteDomainSlow : 1;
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
    const timeScale = Math.min(localTimeScale, remoteDomainScale);
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
    }

    const dt = rawDt * timeScale;
    this.clock += dt;
    this.lastFeelOffsets = this.combatFeel.update(rawDt, dt);
    if (this.combatFeel.peekBuffered() && this.player && !this.player.currentAttack) {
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
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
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
      for (const e of this.enemies) {
        if (e.state === 'death') continue;
        const dx = e.x - this.player.x;
        const dist = Math.abs(dx);
        if (dist < 112 && Math.abs(e.y - this.player.y) < 120) {
          const pushDir: 1 | -1 = dx >= 0 ? 1 : -1;
          e.x = Math.max(this.arena.arenaLeft + 50, Math.min(this.arena.arenaRight - 50, this.player.x + pushDir * 116));
          e.vx = pushDir * 320;
          if (Math.random() < dt * 8) {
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
            x: Math.max(this.arena.arenaLeft + 80, Math.min(this.arena.arenaRight - 80, this.player.x + (Math.random() - 0.5) * 650)),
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
    this.vfx.mirrorEnabled = Boolean(pvpRemote);
    if (pvpRemote) {
      this.pvpSync.applyRemoteToFighter(
        pvpRemote,
        rawDt,
        this.arena.groundY,
        this.arena.arenaLeft,
        this.arena.arenaRight
      );
    }
    const pvpRemoteBefore = pvpRemote
      ? {
          hp: pvpRemote.hp,
          stunTimer: pvpRemote.stunTimer,
          slowTimer: pvpRemote.slowTimer,
          burnTimer: pvpRemote.burnTimer,
          burnDps: pvpRemote.burnDps,
          poisonTimer: pvpRemote.poisonTimer,
          atkDebuffTimer: pvpRemote.atkDebuffTimer,
          physVulnTimer: pvpRemote.physVulnTimer,
          combatWeakenTimer: pvpRemote.combatWeakenTimer,
          vx: pvpRemote.vx,
          vy: pvpRemote.vy,
        }
      : null;

    // Update Fighters (Chronos Q Time Stop freezes regular enemies & slows Boss by 85%!)
    const chronosTimeStopped = this.characterId === 'chronos' && this.chronos.isTimeStopped();
    this.updateFighter(this.player, dt, draw);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (this.mode === 'pvp_local' && this.phase === 'playing') {
        this.updateRemotePvpVisuals(e, rawDt, draw);
        continue;
      }
      const eDt = chronosTimeStopped ? (e.isBoss || e.archetype === 'duelist' ? dt * 0.15 : 0) : dt;
      if (this.phase === 'playing' && eDt > 0) {
        this.updateEnemyAI(e, eDt);
      }
      if (eDt > 0) {
        this.updateFighter(e, eDt, draw);
      } else {
        // Frozen in Chronos Q Time Stop — keep exact pose & position while redrawing HP/flash!
        e.flashTimer = Math.max(0, e.flashTimer - dt);
        this.updateFighter(e, 0, draw);
      }

      // Keep Lobby/Training dummies immortal & fresh
      if (e.isDummy && e.hp < e.maxHp * 0.45) {
        e.hp = e.maxHp;
      }

      if (e.state === 'death') {
        e.deathFadeTimer += dt;
        e.renderer.container.alpha = Math.max(0, 1 - Math.max(0, e.deathFadeTimer - 0.85) / 0.65);
        if (e.deathFadeTimer > 1.55) {
          this.fighterLayer.removeChild(e.renderer.container);
          this.enemies.splice(i, 1);
        }
      }
    }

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

    if (this.phase === 'playing' && this.player) {
      const hazardDt = chronosTimeStopped ? 0 : dt;
      this.hazards.update(hazardDt, {
        playerX: this.player.x,
        playerY: this.player.y,
        playerInvincible: this.player.invincibleTimer > 0,
        playerStormDomeActive: this.characterId === 'aether' && this.aetherStormTimer > 0,
        playerDodging: this.player.state === 'dodge',
        groundY: this.arena.groundY,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        clock: this.clock,
        damagePlayer: (rawDmg, kbDir, label) => {
          if (this.player.state === 'death') return;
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
          const adjRaw = Math.round(rawDmg * (anyBossDebuffed ? 0.8 : 1.0) * (anyWeakened ? 0.7 : 1.0));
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
          this.player.flashTimer = 0.14;
          const hzKb = this.computePlayerEdgeAwareKnockback(this.player, kbDir * 240, 0);
          this.player.vx = hzKb.vx;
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
          if (!this.player || this.player.state === 'death') return;
          this.player.x = Math.max(
            this.arena.arenaLeft + 48,
            Math.min(this.arena.arenaRight - 48, this.player.x + dx)
          );
        },
        slowPlayer: (duration) => {
          if (!this.player || this.player.state === 'death') return;
          this.player.slowTimer = Math.max(this.player.slowTimer, duration);
        },
        healEnemiesNear: (hx, radius, healPct) => {
          for (const ally of this.enemies) {
            if (ally.state === 'death' || ally.killed || ally.isDummy) continue;
            if (Math.abs(ally.x - hx) <= radius) {
              const healAmt = Math.max(12, Math.round(ally.maxHp * healPct));
              ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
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
        this.terrain.update(dt, this.player.x, terrainFighters, tCb);
        for (const tf of terrainFighters) {
          if (!tf.isPlayer && tf.alive && tf.knockbackActive) {
            this.terrain.checkWallCrash(tf, tCb);
          }
        }
      }

      // Evaluate & draw Tử Ấn (Cinematic Finisher Execution Sigil)
      if (this.player && this.player.hp > 0 && this.mode !== 'training') {
        const cand = this.styleFinisher.evaluateFinisherCandidate(
          this.player.x,
          this.player.y,
          this.enemies
            .filter((e) => e.state !== 'death' && !e.killed && !e.isDummy)
            .map((e) => ({
              id: String(e.id),
              name: e.name,
              x: e.x,
              y: e.y,
              hp: e.hp,
              maxHp: e.maxHp,
              isBoss: e.isBoss,
              isStunned:
                e.state === 'stunned' ||
                (e.staggerTimer > 0 && e.hp / Math.max(1, e.maxHp) <= STAGGER_FINISHER_HP_RATIO),
            })),
          this.cursedMods.executionVow
        );
        this.renderFinisherSigil(cand);
      } else {
        this.finisherSigilGfx.clear();
      }

      // Render Flying Enemy (`sky_stalker`) aerial dive lock-on telegraphs
      renderFlyingEnemyTelegraphs(this.flyingTelegraphGfx, this.enemies, this.clock);
    } else {
      this.flyingTelegraphGfx.clear();
    }

    if (this.phase === 'playing' && this.mode !== 'training' && this.mode !== 'duel' && this.mode !== 'pvp_local') {
      const alive = this.enemies.filter((e) => e.state !== 'death' && !e.killed).length;
      if (alive === 0) {
        this.waveClearDelay += dt;
        if (this.waveClearDelay >= 1.15) {
          this.waveClearDelay = 0;

          if (this.mode === 'campaign') {
            const stageDef = getCampaignStageDefinition(this.campaignMapId, this.campaignStage);
            const rec = recordCampaignStageClear(
              this.campaignProgress,
              this.campaignMapId,
              this.campaignStage,
              this.styleFinisher.peakGrade
            );
            this.campaignProgress = rec.nextProgress;
            const styleMult = this.styleFinisher.getSoulsBonusMult();
            const baseReward = rec.isFirstClear ? stageDef.firstClearSouls : stageDef.repeatSouls;
            const soulsEarned = Math.round(baseReward * styleMult);
            this.souls += soulsEarned;
            if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
              this.highestStyleRank = this.styleFinisher.peakGrade;
            }
            this.campaignVictory = {
              mapId: this.campaignMapId,
              stage: this.campaignStage,
              soulsEarned,
              peakStyle: this.styleFinisher.peakGrade,
              unlockedNextStage: rec.unlockedNextStage,
              unlockedNextMapId: rec.unlockedNextMapId,
              isFirstClear: rec.isFirstClear,
            };
            this.paused = true;
            sound.stopAllSkillAudio(0.1);
            this.persistSave();
            this.pushEvent(
              'wave',
              rec.unlockedNextMapId
                ? `VƯỢT BOSS STAGE ${this.campaignStage} — MỞ KHÓA BẢN ĐỒ MỚI! +${soulsEarned} SOULS`
                : `VƯỢT STAGE ${this.campaignStage}! +${soulsEarned} SOULS`
            );
            this.emitHud(true);
            return;
          }

          if (this.mode === 'expedition' && this.expedition.active) {
            const curNode = this.expedition.getCurrentNode();
            const isBossNode = curNode?.type === 'boss';
            const isEliteNode = curNode?.type === 'elite';
            const styleMult = this.styleFinisher.getSoulsBonusMult() * this.cursedMods.soulsMult;
            const roomSouls = Math.round(
              ((isBossNode ? 120 : isEliteNode ? 72 : 45) + this.expedition.act * 18) * styleMult
            );
            this.souls += roomSouls;
            const healAmt = Math.round((isBossNode ? 65 : 28) * this.cursedMods.healMult);
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
            this.updateExpeditionRecord();
            if (compareStyleGrades(this.styleFinisher.peakGrade, this.highestStyleRank) > 0) {
              this.highestStyleRank = this.styleFinisher.peakGrade;
            }
            const adv = this.expedition.markCurrentNodeCleared();
            this.persistSave();
            if (adv.runVictory) {
              this.pushEvent('expedition', `CHINH PHỤC HÀNH TRÌNH ĐỘT KÍCH! +${roomSouls} SOULS!`);
            } else if (adv.actCleared) {
              this.pushEvent('expedition', `HOÀN THÀNH CHƯƠNG! MỞ KHÓA CHƯƠNG ${this.expedition.act}!`);
            } else {
              this.pushEvent('expedition', `VƯỢT TẦNG! +${roomSouls} SOULS · CHỌN PHÒNG TIẾP THEO`);
            }
            if (!adv.runVictory) {
              const choices = rollRelicChoices(this.activeRelics, 3);
              if (choices.length > 0 && (isEliteNode || isBossNode || Math.random() < 0.6)) {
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
          const waveBonus = Math.round(((this.mode === 'boss_rush' ? 68 : 34) + this.wave * 11) * styleMult);
          this.souls += waveBonus;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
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
    if (this.player.state === 'denraiHighNoon') {
      const norm = this.player.stateTime / Math.max(0.01, this.player.stateDuration);
      if (norm < 0.68) {
        const prog = Math.min(1, norm / 0.62);
        for (const e of this.enemies) {
          if (e.state === 'death') continue;
          lockOns.push({ x: e.x, y: e.y - 50 * e.scale, progress: prog });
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
        x: this.player.x + this.player.facing * 12,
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
    this.chindMarks.container.visible = this.characterId === 'chind';
    this.duelAi.container.visible = this.mode === 'duel' && this.phase === 'playing';

    // 1v1 HERO DUEL (VS AI DUELIST) BO3 ROUND TRANSITION & SMART AI UPDATE!
    if (this.mode === 'duel' && this.phase === 'playing' && this.player) {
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
            onGround: this.player.y >= this.arena.groundY - 2,
          },
          playerHeroId: this.characterId,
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
            onGround: rival.y >= this.arena.groundY - 2,
          },
          setAiPosition: (x, y, vx, vy, facing) => {
            rival.x = Math.max(this.arena.arenaLeft + 65, Math.min(this.arena.arenaRight - 65, x));
            rival.y = Math.min(this.arena.groundY, y);
            rival.vx = vx;
            rival.vy = vy;
            rival.facing = facing;
            if (
              rival.aiAnimTimer <= 0 &&
              !rival.currentAttack &&
              rival.state === 'idle' &&
              Math.abs(vx) > 40 &&
              rival.y >= this.arena.groundY - 2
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
          triggerAiMelee: (heavy) => {
            rival.aiAnimTimer = 0;
            rival.facing = this.player.x >= rival.x ? 1 : -1;
            const heroSpecMap: Record<CharacterId, { light: AttackSpec; heavy: AttackSpec }> = {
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
            };
            const picked = heroSpecMap[this.duelOpponentId];
            const visualSpec = heavy ? picked.heavy : picked.light;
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
          castSharedSkill: (slot, dir) => {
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
            if (this.player.state === 'death' || this.duelAi.roundTransitionTimer > 0) return;
            if (
              this.characterId === 'kensei' &&
              this.kensei.tryParryIncomingHit(
                rival.x,
                this.buildKenseiCtx({ x: rival.x, y: rival.y - 48 })
              )
            ) {
              return;
            }
            if (this.characterId === 'chind' && this.chindSubstituteTimer > 0) {
              this.triggerChindSakuraShatter();
              return;
            }
            if (this.alkoneBloodRageTimer > 0) {
              this.vfx.spawnFloatingText(this.player.x, this.player.y - 108, 'IMMUNE!', 0xfef08a, 18);
              return;
            }
            const debuffScale = (rival.atkDebuffTimer > 0 ? 0.8 : 1.0) * (rival.combatWeakenTimer > 0 ? 0.7 : 1.0);
            const totalArmor = this.getEffectivePlayerArmor();
            const red = 100 / (100 + Math.max(0, totalArmor));
            let dmg = Math.max(4, Math.round(rawDmg * this.opponentGearDamageScale * debuffScale * red));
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
            this.player.flashTimer = 0.14;
            const duelKb = this.computePlayerEdgeAwareKnockback(this.player, kbX, kbY);
            this.player.vx = duelKb.vx;
            this.player.vy = Math.min(this.player.vy, duelKb.vy);
            if (stunSec && stunSec > 0 && this.player.hp > 0) {
              this.player.currentAttack = null;
              this.player.state = 'stunned';
              this.player.stateTime = 0;
              this.player.stunTimer = Math.max(this.player.stunTimer, stunSec);
              if (this.characterId === 'juraen') {
                this.juraen.cancelELeapAim();
                this.juraen.aimingQ = false;
              }
            } else if (heavy && this.player.hp > 0) {
              this.player.currentAttack = null;
              this.player.state = 'hit';
              this.player.stateTime = 0;
              this.player.stateDuration = 0.32;
              if (this.characterId === 'juraen') {
                this.juraen.cancelELeapAim();
                this.juraen.aimingQ = false;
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

    if (this.characterId === 'mujinkafu' && this.player) {
      this.mujinkafu.update(dt, rawDt, this.buildMujinkafuCtx());
    }

    if (this.characterId === 'juraen' && this.player) {
      const juraenMaxE = 5.5 * this.getEffectiveCooldownMult();
      this.juraen.update(dt, {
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
          if (!target) return;
          if (target.isBoss) {
            target.slowTimer = Math.max(target.slowTimer, 2.5);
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
          if (!target) return;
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
            this.player.currentAttack = null;
            this.player.state = 'idle';
            this.player.stateTime = 0;
          }
        },
        finishAimQFire: () => {
          if (this.player.state === 'juraenAimQ') {
            this.beginAttack(this.player, PLAYER_ATTACKS.juraenThrowQ);
          }
        },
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
      if (!this.juraen.aimingE && this.player.state === 'juraenLeapAim') {
        this.player.currentAttack = null;
        this.player.state = 'idle';
      }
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
        enemies: this.enemies.map((e) => ({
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
          const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
          if (!target) return;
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
      if (!this.juraen.aimingE && this.player.state === 'juraenLeapAim') {
        this.player.currentAttack = null;
        this.player.state = 'idle';
      }
    }

    if (this.characterId === 'kazetsu' && this.player) {
      const kazetsuSkillEMax = 5.0 * this.getEffectiveCooldownMult();
      this.kazetsu.update(dt, {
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
        enemies: this.enemies.map((e) => ({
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
        dealDirectDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy) => {
          const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
          if (!target) return;
          const dmg = Math.max(1, rawDmg);
          target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
          target.flashTimer = 0.1;
          if (!target.isDummy) {
            if (kbX !== 0) target.vx = kbX;
            if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
          }
          if (stunSec > 0 && !target.isDummy) {
            target.stunTimer = Math.max(target.stunTimer, stunSec);
            target.state = 'stunned';
            target.currentAttack = null;
          }
          this.vfx.spawnImpact(target.x, target.y - 48, this.player.facing, this.player.palette, heavy, this.stats.vfxScale);
          this.vfx.spawnFloatingText(target.x, target.y - 84, `${dmg}`, heavy ? 0xfef08a : 0xd9f99d, heavy ? 22 : 16);
          this.combo++;
          this.comboTimer = 2.6;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          if (target.hp <= 0 && !target.isDummy) {
            this.handleEnemyKilled(this.player, target, (Math.sign(kbX) || this.player.facing) as 1 | -1);
          }
        },
        trapEnemyInVortex: (enemyId, x, y, facing, stunSec) => {
          const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
          if (!target) return;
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
        performStormSlashPose: (x, y, facing, slashIndex) => {
          this.vfx.spawnAfterimage(this.player.joints, this.player.palette.outline, this.player.scale);
          this.player.x = x;
          this.player.y = y;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.facing = facing;
          this.player.currentAttack = null;
          this.player.state = 'kazetsuStormSlash';
          this.player.stateTime = 0;
          this.player.stateDuration = 0.16;
          this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 0.22);
          this.vfx.spawnSlash(
            x + facing * 34,
            y - 48,
            facing,
            122 * this.stats.vfxScale,
            slashIndex % 2 === 0 ? -1.6 : 1.4,
            slashIndex % 2 === 0 ? 1.2 : -1.5,
            this.player.palette,
            slashIndex === 5 ? 'ultimate' : 'arc',
            this.stats.vfxScale
          );
        },
        endStormSlashPose: (x, groundY) => {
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
      // Sync enemy positions & slow timers modified by Q pull
      // (already synced directly on target via dealDirectDamage; pull updates handled below)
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
      this.veldris.update(dt, this.buildVeldrisCtx(mw, aimA));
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
        this.player.x = dash.startX + (dash.destX - dash.startX) * frac;
        this.player.y = dash.startY + (dash.destY - dash.startY) * frac;
        this.player.vx = 0;
        this.player.vy = 0;
        if (Math.random() < dt * 28) {
          this.vfx.spawnAfterimage(this.player.joints, 0xf472b6, this.player.scale);
        }
        if (frac >= 1) {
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
      if (pvpRemote && pvpRemoteBefore) {
        const dealtDmg = Math.max(0, Math.round(pvpRemoteBefore.hp - pvpRemote.hp));
        const newStun = pvpRemote.stunTimer > pvpRemoteBefore.stunTimer + 0.05 ? pvpRemote.stunTimer : 0;
        const newSlow = pvpRemote.slowTimer > pvpRemoteBefore.slowTimer + 0.05 ? pvpRemote.slowTimer : 0;
        const newBurn = pvpRemote.burnTimer > pvpRemoteBefore.burnTimer + 0.05 ? pvpRemote.burnTimer : 0;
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
            poisonSec: newPoison,
            atkDebuffSec: newAtkDebuff,
            physVulnSec: newPhysVuln,
            combatWeakenSec: newWeaken,
          });
          // Keep remote HP >= 1 locally until defender confirms authoritative K.O.
          pvpRemote.hp = Math.max(1, pvpRemote.hp);
        }
      }

      // Detect deferred Q launches (ZhiMing drawn dragon release & Mujinkafu drawn slash release)
      // and send exact curve/strokes immediately to the opponent's REAL hero controller!
      if (this.characterId === 'zhiming') {
        const nowDragon = this.zhiming.greatDragon.active;
        if (nowDragon && !this.prevZhiMingDragonActive && this.zhiming.greatDragon.path.length >= 2) {
          const path = this.zhiming.greatDragon.path;
          const pts: number[] = [];
          const step = Math.max(1, Math.floor(path.length / 26));
          for (let i = 0; i < path.length; i += step) {
            pts.push(Math.round(path[i].x), Math.round(path[i].y));
          }
          const last = path[path.length - 1];
          pts.push(Math.round(last.x), Math.round(last.y));
          this.pvpSync.sendAction({
            heroId: 'zhiming',
            state: 'zhimingDragonQ',
            duration: 1.2,
            x: Math.round(this.player.x),
            y: Math.round(this.player.y),
            facing: this.player.facing,
            aimX: Math.round(last.x),
            aimY: Math.round(last.y),
            heavy: true,
            pathPts: pts,
          });
        }
        this.prevZhiMingDragonActive = nowDragon;
      }
      if (this.characterId === 'mujinkafu') {
        const nowDraw = this.mujinkafu.drawingQ;
        if (!nowDraw && this.prevMujinkafuDrawingQ && this.mujinkafu.strokes.length > 0) {
          const strokesPts = this.mujinkafu.strokes.map((st) => {
            const flat: number[] = [];
            for (const pt of st) flat.push(Math.round(pt.x), Math.round(pt.y));
            return flat;
          });
          this.pvpSync.sendAction({
            heroId: 'mujinkafu',
            state: 'mujinkafuUltSheathe',
            duration: 0.65,
            x: Math.round(this.player.x),
            y: Math.round(this.player.y),
            facing: this.player.facing,
            aimX: Math.round(this.player.x),
            aimY: Math.round(this.player.y - 48),
            heavy: true,
            strokesPts,
          });
        }
        this.prevMujinkafuDrawingQ = nowDraw;
      }

      if (this.pvpSync.shouldSendLocalState(rawDt, this.player.state, draw)) {
        const liveFx = this.collectLocalPvpLiveFx();
        this.pvpSync.sendLocalState(
          this.player,
          this.playerShield,
          this.energy,
          this.buildLocalPvpVisualMeta(),
          this.pvpBridge.isModularHero(this.characterId)
            ? liveFx.fx.filter((it) => it.k === 'drawPath')
            : liveFx.fx,
          liveFx.domainSlow,
          liveFx.domainColor
        );
      }
      this.pvpSync.tickTimers(rawDt);

      // Step the opponent's REAL hero controller at full 60fps!
      if (pvpRemote) {
        const prevMirror = this.vfx.mirrorEnabled;
        this.vfx.mirrorEnabled = false;
        try {
          this.pvpBridge.update(
            dt,
            rawDt,
            this.clock,
            pvpRemote,
            this.player,
            this.arena.groundY,
            this.arena.arenaLeft,
            this.arena.arenaRight,
            this.getPvpBridgeVfxCallbacks(pvpRemote)
          );
        } finally {
          this.vfx.mirrorEnabled = prevMirror;
        }
      }

      this.pvpVfx.setLiveFx(this.pvpSync.remoteLiveFx);
      this.pvpVfx.update(rawDt, this.clock, this.arena.groundY, draw);

      if (this.pvpSync.matchWinnerSlot && this.pvpSync.roundTransitionTimer <= 0) {
        this.vfx.mirrorEnabled = false;
        this.phase = 'gameover';
        this.persistSave();
        this.emitHud(true);
      }
    }

    this.vfx.update(dt, draw || this.hitstopTimer > 0);
    this.updateCamera(rawDt);
    // Allow for tilt and shake. The off-centre lobby preview uses the full backdrop.
    const screen = this.app?.screen;
    const halfWidth = screen && this.phase === 'playing'
      ? (screen.width / 2 + screen.height * Math.abs(Math.sin(this.world.rotation)) + 80) / this.world.scale.x
      : Infinity;
    this.arena.update(dt, this.camX, this.clock, draw, halfWidth);
    this.renderScreenFlash(rawDt);

    this.hudThrottle += rawDt;
    const hudInterval = this.isMobileDevice || this.mode === 'pvp_local' ? 0.08 : 0.05;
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
        sw.x += sw.vx * dt;
        sw.y += sw.vy * dt;
        sw.trail.push({ x: sw.x, y: sw.y });
        if (sw.trail.length > 8) sw.trail.shift();

        // Hit enemies -> deal damage + MINI-STUN (0.45s) so swords pin enemies in place!
        for (const e of this.enemies) {
          if (e.state === 'death' || sw.hitIds.has(e.id)) continue;
          if (Math.abs(e.x - sw.x) < 46 && Math.abs(e.y - 48 - sw.y) < 58) {
            sw.hitIds.add(e.id);
            if (e.state !== 'knockback') {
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
      const stepX = td.vx * dt;
      td.x += stepX;
      td.traveled += Math.abs(stepX);
      td.trail.push({ x: td.x, y: td.y });
      if (td.trail.length > 8) td.trail.shift();

      let hitEnemy: Fighter | null = null;
      for (const e of this.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - td.x) < 42 && Math.abs(e.y - 48 - td.y) < 62) {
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

    // Stun target enemy for 1.0 second!
    if (enemy.state !== 'death') {
      enemy.currentAttack = null;
      enemy.pendingEnemyAttack = null;
      enemy.telegraphTimer = 0;
      enemy.state = 'stunned';
      enemy.stateTime = 0;
      enemy.stunTimer = Math.max(enemy.stunTimer, 1.0);
      this.vfx.spawnFloatingText(enemy.x, enemy.y - 122 * enemy.scale, 'STUN 1s!', 0xfef08a, 19);
    }

    p.facing = enemy.x >= p.x ? 1 : -1;
    p.x = Math.max(
      this.arena.arenaLeft + 60,
      Math.min(this.arena.arenaRight - 60, enemy.x - p.facing * 44)
    );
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
        // Power 7/9 Buff: 3-Dagger Burst inflicts Blood Mark Burn (18/s for 3s) + grants +20% Phys DMG (4s)!
        nearest.burnTimer = Math.max(nearest.burnTimer, 3.0);
        nearest.burnDps = Math.max(nearest.burnDps, Math.round(18 * this.getEffectiveDamageMult()));
      }
      this.alkoneBloodEdgeTimer = 4.0;
      this.vfx.spawnFloatingText(p.x, p.y - 128, 'TRIPLE BURST! +20% ST (4s) & -15% E', 0xfef08a, 22);
      this.pushEvent('alkoneBurst', 'TRIPLE DAGGER BURST — HUYẾT NHÃN +20% ST (4s) & HUYẾT ẤN!');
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
    this.triangleDaggers.splice(bestIdx, 1);

    const oldX = p.x;
    const oldY = p.y - 48;
    this.alkoneBlinkCooldown = 1.2 * this.getEffectiveCooldownMult();
    this.alkoneBasicStrikes = 0;
    this.alkoneOverheatPending = false;
    this.vfx.spawnBlinkBeam(oldX, oldY, chosen.x, chosen.y, 0xf43f5e, 0xfef08a);
    p.x = chosen.x;
    p.y = Math.min(this.arena.groundY, chosen.y + 40);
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
      this.vfx.spawnBlinkBeam(muzzleX, muzzleY, coin.x, coin.y, beamColor, 0xfef08a);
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
      } else if (info.zone === 'danger') {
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
      } else {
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
    this.vfx.spawnImpact(trueMuzzleX, trueMuzzleY, f.facing, f.palette, isLastBulletCrit, 0.55);
    this.shakeIntensity = Math.max(this.shakeIntensity, isLastBulletCrit ? 9 : 4.5);

    const speed = 1620;
    const vx = dirX * speed;
    const vy = dirY * speed;
    const dmg = Math.round((isLastBulletCrit ? 34 : 22) * this.stats.damageMult);

    this.bullets.push({
      x: trueMuzzleX,
      y: trueMuzzleY,
      vx,
      vy,
      damage: dmg,
      isCrit: isLastBulletCrit,
      isVenom: false,
      life: 0.85, // Travels up to ~1,377px (~27.5m) straight across multi-level terrain!
      trail: [{ x: trueMuzzleX, y: trueMuzzleY }],
    });

    if (this.denraiAmmo <= 0) this.startDenraiReload();
  }

  private updateBullets(dt: number): void {
    const p = this.player;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();

      let hit = false;
      for (const e of this.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - b.x) < 38 && Math.abs(e.y - 48 - b.y) < 58) {
          hit = true;
          const bulletSpec: AttackSpec = {
            ...PLAYER_ATTACKS.denraiShoot,
            damage: Math.round(b.damage / Math.max(0.01, this.stats.damageMult)),
            heavy: b.isCrit,
            knockbackX: b.isCrit ? 360 : 120,
            knockbackY: b.isCrit ? -180 : -30,
          };
          if (b.isVenom) {
            e.poisonTimer = Math.max(e.poisonTimer, 3.0);
            e.poisonTickAcc = 0;
            e.poisonTickCount = 0;
          }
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

  private spawnDenraiCoin(f: Fighter): void {
    this.tossedCoins = [
      {
        id: this.nextId++,
        x: f.x + f.facing * 64,
        y: f.y - 84,
        vx: f.facing * 125,
        vy: -370,
        spinAngle: 0.3,
        spinSpeed: 5.2, // Smooth readable spin so player can time the glowing face angle!
        life: 2.6,
        maxLife: 2.6,
      },
    ];
  }

  private updateTossedCoins(dt: number): void {
    for (let i = this.tossedCoins.length - 1; i >= 0; i--) {
      const c = this.tossedCoins[i];
      c.life -= dt;
      c.vy += 290 * dt; // Gentle cinematic coin arc gravity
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
    this.beginAttack(p, PLAYER_ATTACKS.chindFireE);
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
    for (const e of this.enemies) {
      if (e.state === 'death') continue;
      const ex = e.x;
      const ey = e.y - 48 * e.scale;
      const t = Math.max(0, Math.min(rangePx, (ex - originX) * dirX + (ey - originY) * dirY));
      const closestX = originX + dirX * t;
      const closestY = originY + dirY * t;
      const perpDist = Math.hypot(ex - closestX, ey - closestY);
      if (perpDist <= 58) {
        hitCount++;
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
    p.x = Math.max(this.arena.arenaLeft + 90, Math.min(this.arena.arenaRight - 90, safeX));
    p.y = this.arena.groundY;
    p.vx = 0;
    p.vy = 0;
    if (nearest) p.facing = nearest.x >= p.x ? 1 : -1;
    p.invincibleTimer = 0.65;
    p.currentAttack = null;
    p.state = 'idle';

    this.vfx.spawnBlinkBeam(oldX, oldY, p.x, p.y - 48, 0xf472b6, 0xfdf2f8);
    this.screenFlashColor = 0xfce7f3;
    this.screenFlashAlpha = 0.28;

    // Spawn 64 airy, sparse Cherry Blossom Petals evenly across the ENTIRE 100m (5000px) map!
    this.sakuraPetals = [];
    const fallRateMult = 1 / this.getEffectiveDurationMult(); // +5% longer in Aberration!
    const totalPetals = 64;
    const mapSpan = this.arena.arenaRight - this.arena.arenaLeft - 140;
    const spacing = mapSpan / totalPetals;
    for (let i = 0; i < totalPetals; i++) {
      const baseX = this.arena.arenaLeft + 70 + i * spacing;
      const px = Math.max(
        this.arena.arenaLeft + 60,
        Math.min(this.arena.arenaRight - 60, baseX + (Math.random() - 0.5) * spacing * 0.85)
      );
      const py = this.arena.groundY - 120 - Math.random() * 340;
      this.sakuraPetals.push({
        id: this.nextId++,
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 20,
        vy: (15 + Math.random() * 17) * fallRateMult,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3.8,
        size: 5 + Math.random() * 3.2,
        swayPhase: Math.random() * Math.PI * 2,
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

    const oldX = p.x;
    const oldY = p.y - 48;
    p.currentAttack = null;
    p.bufferedAttack = false;
    p.x = Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, chosen.x));
    p.y = Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 35, chosen.y + 42));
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
      enemies: this.enemies.map((e) => ({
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
        if (!en) return;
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
    for (const e of this.enemies) {
      if (e.state === 'death' || e.state === 'grabbed') continue;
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
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 52, 0xf59e0b, 105);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 126, '+30% TẦM NHÌN & XUYÊN KHIÊN (11s)!', 0xfef08a, 18);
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
    f.hp = Math.min(f.maxHp, f.hp + 12);
    this.roninSpeedBoostTimer = 3.0;
    this.vfx.spawnFloatingText(f.x, f.y - 118, 'SONG KIẾM Ý +12 HP & +15% TỐC CHẠY!', 0xfbbf24, 19);
  }

  private updateFireWaves(dt: number): void {
    const p = this.player;
    for (let i = this.fireWaves.length - 1; i >= 0; i--) {
      const fw = this.fireWaves[i];
      fw.life -= dt;
      fw.x += fw.vx * dt;
      for (const e of this.enemies) {
        if (e.state === 'death' || fw.hitIds.has(e.id)) continue;
        if (Math.abs(e.x - fw.x) < fw.radius * 0.85 && Math.abs(e.y - 48 - fw.y) < fw.radius * 1.1) {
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
      mp.life -= dt;
      mp.vy += 480 * dt;
      mp.x += mp.vx * dt;
      mp.y += mp.vy * dt;
      mp.rot += 11 * dt;
      mp.trail.push({ x: mp.x, y: mp.y });
      if (mp.trail.length > 8) mp.trail.shift();

      let exploded = false;
      for (const e of this.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - mp.x) < 44 && Math.abs(e.y - 48 - mp.y) < 58) {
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
        for (const e of this.enemies) {
          if (e.state === 'death') continue;
          if (Math.hypot(e.x - ex, e.y - 48 - ey) <= 82 * this.stats.vfxScale) {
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
          for (const e of this.enemies) {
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
    const totalMagicPen = Math.min(0.85, magicPenPct + (attacker.isPlayer ? this.stats.magicPenPct : 0));
    const effMagicArmor = Math.max(0, target.magicArmor * (1 - totalMagicPen));
    const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effMagicArmor))));
    target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
    target.flashTimer = 0.1;
    if (attacker.isPlayer && !target.isPlayer) {
      const totalLifesteal = this.stats.lifestealPct + this.relicMods.lifestealPct;
      if (totalLifesteal > 0) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.max(1, Math.round(dmg * totalLifesteal)));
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
    } else if (!keepStun && target.state !== 'stunned') {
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
    // Sanitize against NaN/Infinity poisoning
    if (!Number.isFinite(f.x)) f.x = ARENA_CENTER_X;
    if (!Number.isFinite(f.y)) f.y = this.arena.groundY;
    if (!Number.isFinite(f.vx)) f.vx = 0;
    if (!Number.isFinite(f.vy)) f.vy = 0;

    f.animClock += dt;
    f.stateTime += dt;
    f.invincibleTimer = Math.max(0, f.invincibleTimer - dt);
    f.flashTimer = Math.max(0, f.flashTimer - dt);
    f.telegraphTimer = Math.max(0, f.telegraphTimer - dt);
    f.enemyDodgeCooldown = Math.max(0, f.enemyDodgeCooldown - dt);
    f.blockCooldown = Math.max(0, f.blockCooldown - dt);
    f.slowTimer = Math.max(0, f.slowTimer - dt);
    f.electrifiedTimer = Math.max(0, f.electrifiedTimer - dt);
    f.atkDebuffTimer = Math.max(0, f.atkDebuffTimer - dt);
    f.physVulnTimer = Math.max(0, f.physVulnTimer - dt);
    f.combatWeakenTimer = Math.max(0, f.combatWeakenTimer - dt);

    // Huyiyang Q Firework Burn DoT (sparks falling & scorching!)
    if (f.burnTimer > 0 && f.state !== 'death') {
      f.burnTimer = Math.max(0, f.burnTimer - dt);
      f.burnTickAcc += dt;
      if (f.burnTickAcc >= 0.5) {
        f.burnTickAcc -= 0.5;
        const burnHit = Math.max(3, Math.round(f.burnDps * 0.5));
        f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - burnHit);
        f.flashTimer = Math.max(f.flashTimer, 0.06);
        this.spawnDamageNumber(f.x, f.y - 84 * f.scale, burnHit, { kind: 'burn' });
        if (f.hp <= 0 && !f.isDummy && !f.isPlayer) {
          this.handleEnemyKilled(this.player, f, f.facing);
        }
      }
    }

    // Dynamic Giant Mecha Scale for Takayo Q (both Player & Duel AI!)
    if (f.isPlayer && this.characterId === 'takayo') {
      const baseScale = this.phase === 'lobby' ? 1.12 : 1.06;
      f.scale = baseScale * this.takayo.robotScaleLerp;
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
    if (f.poisonTimer > 0 && f.state !== 'death') {
      f.poisonTimer = Math.max(0, f.poisonTimer - dt);
      f.poisonTickAcc += dt;
      if (f.poisonTickAcc >= 1.0) {
        f.poisonTickAcc -= 1.0;
        f.poisonTickCount++;
        const pctTable = [0.1, 0.12, 0.14, 0.17, 0.2]; // Escalating Venom: 10% -> 20% over 5s!
        const pct = pctTable[Math.min(pctTable.length - 1, f.poisonTickCount - 1)];
        const rawPoison = Math.min(140, Math.max(8, Math.round(f.maxHp * pct)));
        f.hp = Math.max(f.isDummy ? 1 : 0, f.hp - rawPoison);
        this.spawnDamageNumber(f.x, f.y - 88 * f.scale, rawPoison, { kind: 'poison' });
        if (f.hp <= 0 && !f.isDummy && !f.isPlayer) {
          this.handleEnemyKilled(this.player, f, f.facing);
        }
      }
    }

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
    let onGround = (!voidMode && f.y >= this.arena.groundY - 0.5) || onPlatform;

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
        if (Math.abs(other.x - f.x) < 68 && Math.abs(other.y - f.y) < 88) {
          f.thrownHitIds.add(other.id);
          other.currentAttack = null;
          other.pendingEnemyAttack = null;
          other.state = 'stunned';
          other.stateTime = 0;
          other.stunTimer = 1.9 * this.getEffectiveDurationMult();
          other.vx = f.vx * 0.35;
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
      f.impaleTimer -= dt;
      f.vx *= Math.pow(0.84, dt * 60);
      if (f.impaleTimer <= 0) {
        f.state = f.hp <= 0 ? 'death' : onGround ? 'stunned' : 'knockback';
        f.stunTimer = 0.65;
        f.stateTime = 0;
      }
    } else if (f.state === 'stunned') {
      f.stunTimer -= dt;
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
      if (move !== 0) {
        f.facing = move;
        // Alkone Q Blood Rage reduces movement speed by 15%; Kazetsu >=50 Wind boosts +8%; Ronin Song Kiếm Ý +15% (3s); TFuneon Fortify/SMG!
        const rageSlow = this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0 ? 0.85 : 1.0;
        const windBoost = this.characterId === 'kazetsu' ? this.kazetsu.getMoveSpeedMult() : 1.0;
        const takayoMove = this.characterId === 'takayo' ? this.takayo.getMoveSpeedMult() : 1.0;
        const zhimingMove = this.characterId === 'zhiming' ? this.zhiming.getMoveSpeedMult() : 1.0;
        const roninSpeedBoost = this.characterId === 'ronin' && this.roninSpeedBoostTimer > 0 ? 1.15 : 1.0;
        const tfuneonMove = this.characterId === 'tfuneon' ? this.tfuneon.getMoveSpeedMult() : 1.0;
        const huyiyangMove = this.characterId === 'huyiyang' ? this.huyiyang.getMoveSpeedMult() : 1.0;
        const speed =
          (onGround ? this.stats.moveSpeed : this.stats.moveSpeed * 0.92) *
          rageSlow *
          windBoost *
          takayoMove *
          zhimingMove *
          roninSpeedBoost *
          tfuneonMove *
          huyiyangMove;
        f.vx += (move * speed - f.vx) * Math.min(1, dt * (onGround ? 18 : 10));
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
          if (Math.random() < dt * 8) {
            this.vfx.spawnDust(f.x - f.facing * 12, f.y, -f.facing, 1);
          }
        }
      } else {
        f.vx *= Math.pow(onGround ? 0.76 : 0.92, dt * 60);
        if (Math.abs(f.vx) < 8) f.vx = 0;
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
        this.vfx.spawnAfterimage(f.joints, f.isPlayer ? f.palette.outline : f.palette.slashMid, f.scale);
      }
      if (f.stateTime >= f.stateDuration) {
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
          st === 'takayoChestMissiles' ||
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
      f.vx *= Math.pow(0.96, dt * 60);
      if ((onGround && f.vy >= 0 && f.stateTime > 0.18) || ((f.hp <= 0 || f.killed) && f.stateTime > 0.65)) {
        this.vfx.spawnDust(f.x, this.arena.groundY, 0, 10);
        f.consecutiveHitsTaken = 0;
        if (f.hp <= 0 || f.killed) {
          f.state = 'death';
          f.stateTime = 0;
          f.stateDuration = 0.55;
        } else {
          f.state = 'getup';
          f.stateTime = 0;
          f.stateDuration = 0.45;
          f.invincibleTimer = 0.38;
        }
      }
    } else if (f.state === 'getup') {
      f.vx *= Math.pow(0.8, dt * 60);
      if (f.stateTime >= f.stateDuration) {
        f.state = 'idle';
      }
    } else if (f.state === 'death') {
      f.vx *= Math.pow(0.84, dt * 60);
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
      (f.state === 'grabbed' ||
        f.state === 'kazetsuStormSlash' ||
        isActiveFlyingEnemy ||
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
    f.vy += GRAVITY * gravMult * this.terrain.gravityMult * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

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
          } else if (f.vy > 180) {
            this.vfx.spawnDust(f.x, platLandY, 0, 5);
          }
        }
        f.vy = 0;
        f.airComboUsed = false;
        f.airSkillUsed = false;
        if (f.state === 'jump' || f.state === 'fall') {
          f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
        }
      } else if (!voidMode && f.y >= this.arena.groundY) {
        f.y = this.arena.groundY;
        if (!onGround) {
          f.landSquash = Math.min(1, Math.max(0.28, Math.abs(f.vy) / 560));
          if (f.currentAttack && !f.plungeImpacted && f.currentAttack.plungeSpeed) {
            this.triggerAerialLandingImpact(f, f.currentAttack);
          } else if ((f.state === 'skillQ' || f.state === 'airSkillQ') && !f.roninSlamTriggered) {
            this.triggerRoninQLandingStun(f);
          } else if (f.isPlayer && this.characterId === 'takayo' && this.takayo.isRobotActive() && f.vy > 180) {
            this.triggerTakayoRobotLandingQuake(f, this.arena.groundY);
          } else if (f.vy > 220) {
            this.vfx.spawnDust(f.x, this.arena.groundY, 0, 6);
          }
        }
        f.vy = 0;
        f.airComboUsed = false;
        f.airSkillUsed = false;
        if (f.state === 'jump' || f.state === 'fall') {
          f.state = Math.abs(f.vx) > 35 ? 'run' : 'idle';
        }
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

    f.x = Math.max(this.arena.arenaLeft + 44, Math.min(this.arena.arenaRight - 44, f.x));

    const chindSwordDrawn = f.isPlayer
      ? f.stance === 'chind' && this.sakuraPetals.length > 0
      : f.stance === 'chind' && this.duelAi.chindSwordMode;
    const isJuraenCannon =
      f.stance === 'juraen' && (f.isPlayer ? this.juraen.form === 'cannon' : this.duelAi.juraenForm === 'cannon');
    const huyiyangChargingPose =
      f.isPlayer &&
      this.characterId === 'huyiyang' &&
      this.huyiyang.chargeStanceActive &&
      !f.currentAttack &&
      f.state !== 'dodge' &&
      f.state !== 'hit' &&
      f.state !== 'knockback' &&
      f.state !== 'stunned';

    let rawTargetPose = evaluateTargetPose(
      huyiyangChargingPose ? 'huyiyangChargeQ' : f.state,
      f.stateTime,
      f.stateDuration,
      f.animClock,
      f.vy,
      f.stance,
      chindSwordDrawn,
      isJuraenCannon,
      !f.isPlayer && !f.isDummy ? f.archetype : undefined,
      f.dodgeDir
    );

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

    // 2) Huyiyang Q charge stance & explosive throw release track free-aim angle with 2-Bone IK!
    if (huyiyangChargingPose) {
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
      f.state === 'dodge'
        ? rawTargetPose
        : applyOrganicMotion(rawTargetPose, f.vx, f.vy, f.landSquash, f.facing);
    const blendRate =
      f.state === 'dodge'
        ? 44
        : f.currentAttack || f.state === 'block' || f.state === 'hit'
        ? 25
        : 15;
    f.pose = lerpPose(f.pose, targetPose, 1 - Math.exp(-blendRate * dt));
    f.joints = computeSkeleton(f.x, f.y, f.facing, f.pose, f.scale, {
      hasDualKatanas: f.hasDualKatanas,
      hasSingleDagger: f.hasSingleDagger || chindSwordDrawn,
      hasLongsword: f.hasLongsword,
      hasSingleKatana: f.stance === 'kazetsu',
      bladeLengthMult: f.isPlayer ? this.stats.bladeLengthMult : 0.94,
      bladeCurvature: f.isPlayer ? this.stats.bladeCurvature : 6.2,
    });

    this.updateScarf(f, dt);

    const emitTrail = Boolean(f.currentAttack) || f.state === 'dodge' || f.state === 'kazetsuStormSlash';
    if (emitTrail && f.joints.bladeVisibleR) {
      f.bladeTrailR.push({ x: f.joints.bladeTipR.x, y: f.joints.bladeTipR.y });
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

    if ((f.isPlayer || f.isBoss) && f.state !== 'death' && Math.random() < dt * 11) {
      this.vfx.spawnEmber(
        f.x + (Math.random() - 0.5) * 34,
        f.y - 12 - Math.random() * 72,
        f.palette.outline
      );
    }

    if (!draw && this.hitstopTimer <= 0) return;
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
      this.arena.groundY,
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
        fighterState: huyiyangChargingPose ? 'huyiyangChargeQ' : f.state,
        isStealthed: f.isPlayer
          ? this.denraiStealthTimer > 0
          : f.stance === 'denrai' && this.duelAi.denraiStealthTimer > 0,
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
        isSlowed: f.slowTimer > 0,
        isElectrified: f.electrifiedTimer > 0,
        isAtkDebuffed: f.atkDebuffTimer > 0,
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
        takayoChestOpen:
          f.stance === 'takayo'
            ? f.isPlayer
              ? this.takayo.chestOpenRatio
              : this.duelAi.newHeroes.isTakayoChestOpen()
              ? 1
              : 0
            : 0,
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
            ? this.huyiyang.chargeStanceActive
              ? this.huyiyang.chargeAimAngle
              : this.huyiyangThrowAimAngle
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
        showHpBar: !f.isPlayer && f.state !== 'death',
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

    const targets = f.isPlayer ? this.enemies : [this.player];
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

  private updateAttackState(f: Fighter, dt: number): void {
    const spec = f.currentAttack!;
    const s = f.attackSpeedScale;
    const activeStart = spec.activeStart / s;
    const activeEnd = spec.activeEnd / s;
    const cancelAfter = spec.cancelAfter / s;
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
        for (const e of this.enemies) {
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
        for (const e of this.enemies) {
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
        for (const e of this.enemies) {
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

    // --- TAKAYO Q CHEST MISSILES: Allow slow walking (-45% move speed) while firing 10 cursor-aimed missiles! ---
    if (spec.state === 'takayoChestMissiles') {
      const move = this.phase === 'playing' ? this.getMoveInput() : 0;
      const slowSpd = this.stats.moveSpeed * this.takayo.getMoveSpeedMult();
      if (move !== 0) {
        f.vx += (move * slowSpd - f.vx) * Math.min(1, dt * 12);
      } else {
        f.vx *= Math.pow(0.8, dt * 60);
      }
      if (this.hasMousePos && this.phase === 'playing') {
        const mw = this.getMouseWorldPos();
        if (Math.abs(mw.x - f.x) > 12) f.facing = mw.x >= f.x ? 1 : -1;
      }
      if (f.stateTime >= f.stateDuration || !this.takayo.isChannelingMissiles()) {
        this.stopEndedAttackAudio(f, spec);
        f.currentAttack = null;
        f.state = this.isFighterGrounded(f) ? 'idle' : 'fall';
      }
      return;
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
      spec.state === 'veldrisSkillQ'
    ) {
      if (spec.state !== 'veldrisSkillE') {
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
      if (norm >= 0.16 && norm < 0.72 && f.denraiHighNoonShotsFired < 12) {
        const shotWindow = (norm - 0.16) / 0.56;
        const expectedShots = Math.min(12, Math.floor(shotWindow * 12) + 1);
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

          const living = this.enemies.filter((e) => e.state !== 'death' && !e.killed);
          const hand = idx % 2 === 0 ? f.joints.handR : f.joints.handL;
          const gunX = hand.x + f.facing * 24;
          const gunY = hand.y;
          if (living.length > 0) {
            const target = living[idx % living.length];
            f.facing = target.x >= f.x ? 1 : -1;
            this.vfx.spawnBlinkBeam(gunX, gunY, target.x, target.y - 48, idx % 2 === 0 ? 0xf59e0b : 0xfbbf24, 0xfef9c3);
            this.vfx.spawnImpact(target.x, target.y - 52, f.facing, f.palette, true, this.stats.vfxScale);
            target.guardHp = 0;
            this.applyDirectDamage(f, target, Math.round(24 * this.stats.damageMult), true, false);
          } else {
            this.vfx.spawnBlinkBeam(gunX, gunY, gunX + f.facing * 680, gunY + ((idx % 6) - 2.5) * 28, 0xf59e0b, 0xfef9c3);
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
        this.vfx.spawnAfterimage(f.joints, 0xf59e0b, f.scale);
        this.vfx.spawnFloatingText(f.x, f.y - 108, 'LỘN NGƯỢC CẤT SÚNG!', 0xfef08a, 17);
      }
      if (norm >= 0.88) {
        this.targetCamTilt = 0;
      }
      if (f.stateTime >= f.stateDuration) {
        this.targetZoom = 1;
        this.targetCamTilt = 0;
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
    if (!f.slashSpawned && f.stateTime >= activeStart) {
      f.slashSpawned = true;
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
    if (f.stateTime >= activeStart && f.stateTime <= activeEnd) {
      const targets = f.isPlayer ? this.enemies : [this.player];
      const hitCenterX = f.x + f.facing * spec.offsetX;
      const hitCenterY = f.y - 48 * f.scale;
      const reachMult = f.isPlayer ? (0.88 + this.stats.vfxScale * 0.12) * this.stats.reachMult : 1;

      for (const t of targets) {
        if (t.state === 'death' || f.hitTargets.has(t.id)) continue;

        const dx = Math.abs(t.x - hitCenterX);
        const dy = Math.abs(t.y - 46 * t.scale - hitCenterY);
        const rx = spec.rangeX * 0.65 * reachMult;
        const ry = spec.rangeY * 0.65 * reachMult;

        if (dx <= rx && dy <= ry) {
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
      this.beginAttack(f, nextSpec);
      if (this.characterId === 'kensei') {
        const mw = this.hasMousePos ? this.getMouseWorldPos() : { x: f.x + f.facing * 260, y: f.y - 48 };
        this.kensei.onBasicAttackSwing(this.buildKenseiCtx(mw));
      } else if (this.characterId === 'nagozae') {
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
        const cd = spec.recoveryCooldown * this.getEffectiveCooldownMult();
        this.attackCooldown = Math.max(this.attackCooldown, cd);
        this.attackMaxCooldown = cd;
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
    if (target.isPlayer || target.state === 'death' || target.killed || postureDmg <= 0) return;
    target.guardHp = Math.max(0, target.guardHp - postureDmg);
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
  private checkPlayerDefenseNegation(attacker: Fighter, target: Fighter): boolean {
    if (this.characterId === 'chind' && this.chindSubstituteTimer > 0) {
      attacker.hitTargets.add(target.id);
      this.triggerChindSakuraShatter();
      return true;
    }
    if (target.invincibleTimer > 0) {
      if (target.state === 'dodge' && !attacker.perfectDodgedThisAttack) {
        attacker.perfectDodgedThisAttack = true;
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
        attacker.hitTargets.add(target.id);
        attacker.currentAttack = null;
        attacker.pendingEnemyAttack = null;
        attacker.telegraphTimer = 0;
        attacker.vx = clashDir * (attacker.isBoss ? 220 : 340);
        target.state = this.isFighterGrounded(target) ? 'idle' : 'fall';
        this.energy = Math.min(this.maxEnergy, this.energy + defRes.energyGain * this.stats.energyGainMult);
        sound.playPerfectDeflect(this.combatFeel.deflectStreak);
        this.vfx.spawnBlockClash(clashX, clashY, clashDir);
        this.vfx.spawnAuraRing(target.x, target.y - 50, 0xfacc15, 138);
        this.vfx.spawnFloatingText(
          target.x,
          target.y - 122,
          this.combatFeel.deflectStreak >= 2
            ? `PHẢN ĐÒN ×${this.combatFeel.deflectStreak}!`
            : 'PHẢN ĐÒN HOÀN HẢO!',
          0xfef08a,
          22
        );
        this.hitstopTimer = Math.max(this.hitstopTimer, defRes.hitstop);
        this.combatFeel.addDirectionalImpact(clashDir, -0.15, defRes.shake, 11);
        this.applyEnemyPostureDamage(attacker, defRes.postureDamageToAttacker, clashDir);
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
        target.vx = -clashDir * 145;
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
    if (this.alkoneBloodRageTimer > 0) {
      attacker.hitTargets.add(target.id);
      sound.playBlock();
      this.vfx.spawnAuraRing(target.x, target.y - 48, 0xfef08a, 82);
      this.vfx.spawnFloatingText(target.x, target.y - 112, 'IMMUNE!', 0xfef08a, 20);
      return true;
    }
    return false;
  }

  private resolveIncomingHit(attacker: Fighter, target: Fighter, spec: AttackSpec): void {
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

    if (!target.isPlayer && target.state !== 'stunned') {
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
        Math.random() < (target.isDummy && this.trainingDummyMode === 'guard' ? 0.85 : target.enemyBlockChance);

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
    if (Math.random() > chance) return false;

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

    const flankBehind = (enemy.archetype === 'assassin' || enemy.isBoss) && Math.random() < 0.52;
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
      kind: 'physical' | 'magic' | 'pierce' | 'burn' | 'poison' | 'playerHit';
      isCrit?: boolean;
      heavy?: boolean;
    }
  ): void {
    const jx = x + (Math.random() - 0.5) * 18;
    const jy = y + (Math.random() - 0.5) * 8;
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
    const finalDmg = this.applyAlkoneBloodRageHitBonus(attacker, rawDmg);
    target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - finalDmg.dmg);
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
    } else if (!keepStun && target.state !== 'stunned') {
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
    const dmg = isRageCrit ? Math.round(baseDmg * 2.0) : baseDmg; // Power 7/9 Buff: 100% CRIT at 6+ stacks!

    // Power 7/9 Buff: Lifesteal 8% -> 14% scaling smoothly with Rage stacks
    const lifestealRate = 0.08 + Math.min(1, this.alkoneRageStacks / 6) * 0.06;
    const heal = Math.max(1, Math.round(dmg * lifestealRate));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    this.vfx.spawnFloatingText(attacker.x, attacker.y - 102, `+${heal}`, 0x4ade80, 16);

    if (this.alkoneRageStacks === 6) {
      this.pushEvent('combo', '6 RAGE — 100% CRIT & HÚT MÁU 14%!');
    }

    return { dmg, isRageCrit };
  }

  private applyHit(
    attacker: Fighter,
    target: Fighter,
    spec: AttackSpec,
    fromGuardBreak: boolean
  ): void {
    const dmgMult = attacker.isPlayer ? this.getEffectiveDamageMult() : 1;
    // Real CRIT System wired from Gear/Rune + Base Hero stats + Relic bonuses!
    const baseCharStats = CHARACTER_DEFINITIONS[this.characterId].stats;
    const isChindDirectBlossom = attacker.isPlayer && spec.state === 'chindPetalSlash';
    const effCritRate = attacker.isPlayer ? Math.min(0.95, this.stats.critRate + this.relicMods.critRateBonus) : 0;
    const effCritMult = attacker.isPlayer
      ? this.stats.critDamage + (isChindDirectBlossom ? 0.75 : 0) + this.relicMods.critDmgBonus
      : 1.15;
    const isCounterCrit = attacker.isPlayer && !target.isPlayer && this.combatFeel.consumeCounterCrit();
    const rolledCrit = isChindDirectBlossom || isCounterCrit || (attacker.isPlayer && Math.random() < effCritRate);
    const crit = rolledCrit || spec.heavy || fromGuardBreak;
    const critScale = rolledCrit ? effCritMult : crit ? 1.15 : 1;
    const isSkillHit =
      attacker.isPlayer &&
      (spec.heavy ||
        spec.state.includes('Skill') ||
        spec.state.endsWith('E') ||
        spec.state.endsWith('Q'));
    const levelSkillScale = isSkillHit ? this.stats.skillDmgMult : 1;
    let dmg = Math.round(spec.damage * dmgMult * levelSkillScale * critScale * (fromGuardBreak ? 0.85 : 1));
    if (!target.isPlayer && target.staggerTimer > 0) {
      dmg = Math.round(dmg * STAGGER_DAMAGE_MULT);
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
      const totalPen =
        baseCharStats.damageType === 'magic'
          ? this.stats.magicPenPct + this.relicMods.armorPenBonus * 0.5
          : this.stats.armorPenPct + this.relicMods.armorPenBonus;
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
      const totalLifesteal = this.stats.lifestealPct + this.relicMods.lifestealPct;
      if (totalLifesteal > 0) {
        const heal = Math.max(1, Math.round(dmg * totalLifesteal));
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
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
      if (spec.state === 'takayoAttack3' && !target.isBoss) {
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
        if (!target.isBoss && !target.isDummy) {
          target.stunTimer = Math.max(target.stunTimer, 0.8);
          target.state = 'stunned';
          target.currentAttack = null;
        }
        this.vfx.spawnFloatingText(target.x, target.y - 112, 'KẸP CHỈ! +55%', 0xe0f2fe, 19);
        this.pushEvent('gnyx', 'KẸP CHỈ — +55% SÁT THƯƠNG & CHOÁNG 0.8s!');
      }
      if (spec.state === 'gnyxAttack3' && !target.isBoss && !target.isDummy && this.gnyx.isPuppetAlive()) {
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

    // Player Armor Mitigation (+20 Armor Ronin, +10 Armor Alkone, +60 Bonus Armor Takayo Q!)
    const effArmor = this.getEffectivePlayerArmor();
    if (target.isPlayer && effArmor > 0) {
      dmg = Math.max(1, Math.round(dmg * (100 / (100 + effArmor))));
    }

    // Ronin 20% Damage Reduction (3s after Q slam!) & Kazetsu Q Slash 30% Damage Reduction!
    if (target.isPlayer && this.roninDmgResistTimer > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.8));
    }
    if (target.isPlayer && this.characterId === 'kazetsu' && this.kazetsu.isStormDamageReduced()) {
      dmg = Math.max(1, Math.round(dmg * 0.7));
    }
    if (target.isPlayer && this.characterId === 'tfuneon') {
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

    // CHIND BLOSSOM VULNERABILITY: Getting hit while Cherry Blossom Petals are active IMMEDIATELY destroys ALL petals!
    if (target.isPlayer && this.characterId === 'chind' && this.sakuraPetals.length > 0) {
      this.sakuraPetals = [];
      this.chindPetalSlashPendingRetreat = false;
      this.chindPetalRecallActive = false;
      this.vfx.spawnAuraRing(target.x, target.y - 48, 0xf43f5e, 145);
      this.vfx.spawnFloatingText(target.x, target.y - 126, 'BỊ TRÚNG ĐÒN — MẤT HOA!', 0xf43f5e, 22);
      this.pushEvent('chind', 'BỊ ĐÁNH TRÚNG — MẤT TOÀN BỘ HOA ANH ĐÀO!');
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

    const finalDmg = target.isPlayer ? this.absorbPlayerDamageWithShield(dmg) : dmg;
    target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - finalDmg);
    target.flashTimer = 0.12;

    if (!target.isPlayer) {
      target.consecutiveHitsTaken++;
    }

    // Enemy Poise (anti-stunlock): regular enemies resist flinching on light basic hits so players
    // must read enemy telegraphs, deflect, or break posture instead of stunlocking with basic spam.
    const isLightBasicHit = !spec.heavy && !fromGuardBreak && !isCounterCrit;
    const enemyResistsFlinch =
      !target.isPlayer &&
      !target.isDummy &&
      target.hp > 0 &&
      target.state !== 'stunned' &&
      target.staggerTimer <= 0 &&
      isLightBasicHit &&
      target.consecutiveHitsTaken % 4 !== 0 &&
      Math.random() < (target.isBoss || target.archetype === 'shield' || target.archetype === 'berserker' ? 0.88 : 0.75);

    if (!enemyResistsFlinch) {
      target.currentAttack = null;
      target.pendingEnemyAttack = null;
      target.telegraphTimer = 0;
    }

    const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
    const wasBehind = attacker.isPlayer && (attacker.x - target.x) * target.facing < -14;
    if (target.state !== 'stunned' && !enemyResistsFlinch) {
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
    this.spawnDamageNumber(target.x, target.y - 96 * target.scale, dmg, {
      kind: dmgKind,
      isCrit: attacker.isPlayer && isCritHit,
      heavy: spec.heavy || fromGuardBreak || wasBehind,
    });

    this.hitstopTimer = Math.max(this.hitstopTimer, spec.hitstop);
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
      this.applyEnemyPostureDamage(
        target,
        Math.round(
          computePostureCrackDamage(postureSource, target.maxGuardHp, target.isBoss) *
            this.stats.guardBreakMult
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
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + bmHeal);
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

    if (target.isPlayer) {
      sound.stopAllSkillAudio(0.09);
      if (this.characterId === 'juraen') {
        this.juraen.cancelELeapAim();
        this.juraen.aimingQ = false;
      }
      if (this.characterId === 'chind' && this.chindAimTimer > 0) {
        this.chindAimTimer = 0;
      }
    } else {
      target.aiAnimTimer = 0;
    }

    if (!target.isPlayer && target.archetype === 'duelist') {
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
        this.phase = 'gameover';
        this.slowMoTimer = 0.5;
        sound.stopAllSkillAudio(0.12);
        this.syncBgmScene();
        this.emitHud(true);
      }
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
      target.vx += dir * spec.knockbackX * 0.28;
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
    if (this.mode === 'pvp_local') return;
    if (target.killed || target.state === 'death') return;
    target.killed = true;
    target.currentAttack = null;
    target.pendingEnemyAttack = null;
    target.aiAnimTimer = 0;
    target.vx = dir * 440;
    target.vy = -260;
    target.state = 'knockback';
    target.stateTime = 0;
    target.stateDuration = 0.7;

    this.defeated++;
    if (!target.isDummy) {
      this.recordBestiaryKill(target.archetype);
    }
    if (this.stats.killHealPct > 0 && this.player && this.player.hp > 0) {
      const kHeal = Math.max(4, Math.round(this.player.maxHp * this.stats.killHealPct));
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + kHeal);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 108, `+${kHeal} HP`, 0x4ade80, 17);
    }
    // ALKONE BUFF: Killing an enemy during Q Blood Rage instantly RESETS Skill E (Triangle Daggers)!
    if (this.characterId === 'alkone' && this.alkoneBloodRageTimer > 0) {
      this.skillECooldown = 0;
      this.vfx.spawnAuraRing(this.player.x, this.player.y - 46, 0xf43f5e, 110);
      this.vfx.spawnFloatingText(this.player.x, this.player.y - 122, 'BLOOD RESET — E READY!', 0xfef08a, 19);
    }
    const baseReward = target.isBoss ? 80 : 24;
    const reward = Math.round(baseReward * this.styleFinisher.getSoulsBonusMult() * this.cursedMods.soulsMult);
    this.souls += reward;
    this.vfx.spawnFloatingText(target.x, target.y - 128, `+${reward} SOULS`, 0xfde047, 17);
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
    this.juraen.aimingQ = false;
    this.mujinkafu.drawingQ = false;
    this.chindAimTimer = 0;
    this.targetCamTilt = 0;
    if (winner === 'player') {
      this.duelAi.playerRounds++;
      this.souls += 40;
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

    // Route flying enemies (`sky_stalker`) to dedicated 2D flight & dive-telegraph AI!
    if (isFlyingArchetype(e.archetype)) {
      updateFlyingEnemyAI({
        enemy: e,
        player: this.player,
        dt,
        arenaLeft: this.arena.arenaLeft,
        arenaRight: this.arena.arenaRight,
        groundY: this.arena.groundY,
        denraiStealthActive: this.denraiStealthTimer > 0,
        aetherStormActive: this.characterId === 'aether' && this.aetherStormTimer > 0,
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

    // Enemies lose aggro while Denrai is stealthed!
    if (this.denraiStealthTimer > 0) {
      e.vx *= 0.86;
      e.state = 'idle';
      return;
    }

    const slowMult = (e.slowTimer > 0 ? 0.6 : 1.0) * (e.combatWeakenTimer > 0 ? 0.7 : 1.0); // 40% Aether slow & 30% ChinD Weaken!
    const berserkerFrenzy = e.archetype === 'berserker' && e.hp / Math.max(1, e.maxHp) <= 0.5 ? 1.28 : 1.0;
    const archSpeed = e.isBoss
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
    const baseSpeed = archSpeed * slowMult;
    const voidMode = this.terrain.isVoidFloatingMode();
    const canWalkSafelyInDir = (fighter: Fighter, dir: 1 | -1): boolean => {
      if (!voidMode) return true;
      const ledge = this.terrain.getLedgeProximity(String(fighter.id), fighter.x, fighter.y, dir);
      return !ledge.onElevatedSurface || ledge.distToEdge > 36;
    };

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
        player: this.player,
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
        resolveSafeBlinkPos: (bx, by) => this.terrain.clampSafeVoidPosition(bx, by),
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

    const dx = this.player.x - e.x;
    const dist = Math.abs(dx);
    e.facing = dx >= 0 ? 1 : -1;

    if (
      this.player.currentAttack &&
      dist < 175 &&
      e.blockCooldown <= 0 &&
      e.guardHp > 20 &&
      Math.random() < dt * 3.8 * e.enemyBlockChance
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
      this.player.currentAttack &&
      (this.player.state === 'skillE' || this.player.state === 'lungeSlash' || this.player.state === 'attack5') &&
      dist < 175 &&
      e.enemyDodgeCooldown <= 0 &&
      Math.random() < dt * 2.2 * e.enemyDodgeChance
    ) {
      this.triggerEnemyDodge(e, this.player);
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

    e.aiCooldown -= dt;
    e.aiStrafeTimer -= dt;
    if (e.aiStrafeTimer <= 0) {
      e.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
      e.aiStrafeTimer = 0.6 + Math.random() * 1.1;
    }

    const desiredRange = e.isBoss ? 115 : 88;
    const speed = baseSpeed;
    const dy = this.player.y - e.y; // negative => player ABOVE enemy; positive => player BELOW enemy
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

    const hasToken = hasEnemyAttackToken(e, this.enemies, this.player.x);
    const effectiveRange = hasToken ? desiredRange : desiredRange + 95;

    let desiredVx = 0;
    let desiredMoveState: 'run' | 'walk' | 'idle' = 'idle';
    let wantCrossGapToPlayer = false;

    if (dist > effectiveRange + 26) {
      desiredVx = e.facing * speed * (hasToken ? 1 : 0.78);
      desiredMoveState = hasToken ? 'run' : 'walk';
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
      const isBossP2 = e.isBoss && e.hp <= e.maxHp * 0.5;
      e.aiCooldown = (isBossP2 ? 0.26 : e.isBoss ? 0.36 : 0.46) + Math.random() * 0.26;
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

    let focusX = this.player.x + this.player.facing * 50;
    let focusY = this.arena.groundY - 125;

    if (this.phase === 'lobby') {
      if (this.showcaseMode && this.player) {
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
      // GSAP Cinematic Focus Pull (e.g., Huyiyang Q charge & dramatic throw zoom onto character)
      const cineFocus = this.cinematicMotion.cameraState.focusWeight;
      if (cineFocus > 0.005) {
        focusX = focusX + (this.player.x - focusX) * cineFocus;
        focusY = focusY + (this.player.y - 78 - focusY) * cineFocus;
      }
    }

    this.camX += (focusX - this.camX) * (1 - Math.exp(-7 * rawDt));
    this.camY += (focusY - this.camY) * (1 - Math.exp(-6.5 * rawDt));
    let effectiveTargetZoom = this.targetZoom;
    if (this.phase === 'lobby' && this.showcaseMode) {
      effectiveTargetZoom = w >= 960 ? 1.32 : 1.06;
    } else if (this.phase === 'playing') {
      if (this.styleFinisher.finisher.active) {
        effectiveTargetZoom = 1.32;
      } else {
        if (this.characterId === 'ronin' && (this.roninAimingQTimer > 0 || this.roninQPostFireTimer > 0)) {
          effectiveTargetZoom = Math.min(effectiveTargetZoom, 0.71); // +40% Wider Map Vision for Ronin Q!
        }
        if (this.characterId === 'denrai' && this.denraiFocusTimer > 0) {
          effectiveTargetZoom = Math.min(effectiveTargetZoom, 0.77); // +30% Wider Vision for Denrai Focus (11s)!
        }
        if (this.characterId === 'takayo' && this.takayo.hasVisionBoost() && this.aetherStormTimer <= 0) {
          effectiveTargetZoom = Math.min(effectiveTargetZoom, 0.82); // +20% Wider Vision!
        }
      }
    }
    this.camZoom += (effectiveTargetZoom - this.camZoom) * (1 - Math.exp(-6.5 * rawDt));
    this.camTilt += (this.targetCamTilt - this.camTilt) * (1 - Math.exp(-7.5 * rawDt));

    const baseScale =
      this.isMobileDevice && this.phase === 'playing'
        ? Math.max(0.5, Math.min(0.76, w / 1680))
        : Math.max(0.66, Math.min(1.02, w / 1420));
    const cineZoom = this.phase === 'playing' ? this.cinematicMotion.cameraState.zoomBonus : 0;
    const zoom = baseScale * (this.camZoom + cineZoom);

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
    const anchorY =
      this.phase === 'lobby' && this.showcaseMode
        ? h * (w >= 960 ? 0.55 : 0.31)
        : h * (this.phase === 'lobby' ? 0.56 : 0.58);

    this.world.pivot.set(this.camX, this.camY);
    this.world.position.set(
      anchorX + shakeX + this.lastFeelOffsets.shakeX + this.lastFeelOffsets.punchX,
      anchorY + shakeY + this.lastFeelOffsets.shakeY + this.lastFeelOffsets.punchY
    );
    this.world.scale.set(zoom);
    this.world.rotation = this.camTilt;
  }

  private renderScreenFlash(rawDt: number): void {
    if (!this.app) return;
    const g = this.screenFlash;
    g.clear();
    const w = this.app.screen.width;
    const h = this.app.screen.height;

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
      const frac = Math.max(0, Math.min(1, this.chronos.timeStopTimer / 3.5));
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

    // Remote PvP Opponent Domain Slow Frame (ZhiMing Q Draw, Mujinkafu Q Draw, Chronos Time Stop!)
    if (this.mode === 'pvp_local' && this.phase === 'playing' && this.pvpSync.remoteDomainSlow < 0.95) {
      g.rect(0, 0, w, h).fill({ color: 0x0a0610, alpha: 0.32 });
      g.rect(10, 10, w - 20, h - 20).stroke({ width: 3.5, color: this.pvpSync.remoteDomainColor, alpha: 0.85 });
    }

    // Mobile AOV Drag-to-Aim Vector & Reticle Indicator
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
      enemies: this.enemies.map((e) => ({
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
    const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
    if (!target) return;
    const dmg = Math.max(1, rawDmg);
    target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
    target.flashTimer = 0.1;
    if (!target.isBoss && !target.isDummy) {
      if (kbX !== 0) target.vx = kbX;
      if (kbY !== 0) target.vy = Math.min(target.vy, kbY);
    }
    if (stunSec > 0 && !target.isBoss && !target.isDummy) {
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

  private fireJuraenCannonBasic(isAir: boolean, aimTarget?: Vec2): void {
    const p = this.player;
    const spec = isAir ? PLAYER_ATTACKS.juraenAirCannon : PLAYER_ATTACKS.juraenCannonShot;
    this.beginAttack(p, spec);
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
    }));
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
    const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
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
      if (this.player.state !== 'mujinkafuUltSheathe') {
        this.beginAttack(this.player, PLAYER_ATTACKS.mujinkafuSheathe);
      }
    }
  }

  private buildMujinkafuCtx(): MujinkafuUpdateContext {
    return {
      playerX: this.player.x,
      playerY: this.player.y,
      playerFacing: this.player.facing,
      enemies: this.enemies.map((e) => ({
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
        const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
        if (!target) return;
        const effArmor = Math.max(0, target.armor * (1 - armorPenPct));
        const dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + effArmor))));
        target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
        target.flashTimer = 0.12;
        if (!target.isBoss && !target.isDummy) {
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
        const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
        if (!target) return;
        if (target.isBoss) {
          target.slowTimer = Math.max(target.slowTimer, bossSlowSec);
        } else if (!target.isDummy) {
          target.stunTimer = Math.max(target.stunTimer, stunSec);
          target.state = 'stunned';
          target.currentAttack = null;
        }
        this.vfx.spawnFloatingText(target.x, target.y - 96, tag, 0xcbd5e1, 17);
      },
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
    }
  ): void {
    const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
    if (!target || !this.player) return;
    let dmg = Math.max(1, Math.round(rawDmg));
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
    if (opts?.isPhysical && target.physVulnTimer > 0) {
      dmg = Math.round(dmg * 1.05);
    }
    if (opts?.guardBreak) {
      target.guardHp = 0;
    }
    const penRate = opts?.isPhysical ? this.stats.armorPenPct : Math.max(this.stats.armorPenPct, this.stats.magicPenPct);
    if (penRate > 0 && target.armor > 0) {
      dmg = Math.round(dmg * (1 + penRate * 0.35));
    }
    target.hp = Math.max(target.isDummy ? 1 : 0, target.hp - dmg);
    const totalLifesteal = this.stats.lifestealPct + this.relicMods.lifestealPct;
    if (totalLifesteal > 0) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.max(1, Math.round(dmg * totalLifesteal)));
    }
    if (this.stats.onHitSlowSec > 0) {
      target.slowTimer = Math.max(target.slowTimer, this.stats.onHitSlowSec);
    }
    if (this.stats.onHitBurnDps > 0) {
      target.burnTimer = Math.max(target.burnTimer, 2.5);
      target.burnDps = Math.max(target.burnDps, this.stats.onHitBurnDps);
    }
    target.flashTimer = 0.12;
    target.vx = kbX;
    target.vy = Math.min(target.vy, kbY);
    if (stunSec > 0 && !target.isBoss && !target.isDummy) {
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
    if (!target.isPlayer && target.archetype === 'duelist') {
      this.duelAi.onAiDamaged(dmg);
    }
    if (target.hp <= 0 && !target.isDummy) {
      this.handleEnemyKilled(this.player, target, (Math.sign(kbX) || this.player.facing) as 1 | -1);
    }
  }

  private buildTakayoCtx() {
    const p = this.player;
    const mw = this.phase === 'playing' && this.hasMousePos ? this.getMouseWorldPos() : { x: p.x + p.facing * 420, y: p.y - 60 };
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      chestPos: { x: p.joints.chest.x, y: p.joints.chest.y },
      mouseWorld: mw,
      enemies: this.enemies.map((e) => ({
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
      vfxScale: this.stats.vfxScale,
      clock: this.clock,
      movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => {
        if (spawnGhost) this.vfx.spawnAfterimage(p.joints, p.palette.outline, p.scale);
        p.x = x;
        p.y = y;
        p.facing = facing;
      },
      applyTakayoDebuff: (enemyId: number, durationSec: number) => {
        const en = this.enemies.find((e) => e.id === enemyId);
        if (!en) return;
        en.atkDebuffTimer = Math.max(en.atkDebuffTimer, durationSec);
        en.physVulnTimer = Math.max(en.physVulnTimer, durationSec);
        if (en.isBoss) en.slowTimer = Math.max(en.slowTimer, 2.0);
      },
      slamThrowEnemyBehind: (enemyId: number, destX: number, stunSec: number) => {
        const en = this.enemies.find((e) => e.id === enemyId && !e.isBoss && !e.isDummy);
        if (!en) return;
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
      playMissile: () => sound.playTakayoMissile(),
    };
  }

  private buildOceanorCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      tridentTip: { x: p.joints.handR.x + p.facing * 44, y: p.joints.handR.y - 6 },
      mouseWorld,
      enemies: this.enemies.map((e) => ({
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
        this.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { forceCrit, tag });
      },
      moveEnemyTo: (enemyId: number, x: number, y: number, state?: 'impaled' | 'thrown' | 'stunned') => {
        const en = this.enemies.find((e) => e.id === enemyId && e.state !== 'death' && !e.isBoss);
        if (!en) return;
        en.x = Math.max(this.arena.arenaLeft + 55, Math.min(this.arena.arenaRight - 55, x));
        en.y = Math.min(this.arena.groundY, Math.max(MIN_AIR_Y + 25, y));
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

  private buildHuyiyangCtx(mouseWorld: Vec2) {
    const p = this.player;
    return {
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
      mouseWorld,
      enemies: this.enemies.map((e) => ({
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
      enemies: this.enemies.map((e) => ({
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
      enemies: this.enemies.map((e) => ({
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
        p.hp = Math.min(p.maxHp, p.hp + amount);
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
      enemies: this.enemies.map((e) => ({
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
      playerX: p.x,
      playerY: p.y,
      playerFacing: p.facing,
      handPos: { x: p.joints.handR.x, y: p.joints.handR.y },
      mouseWorld,
      enemies: this.enemies.map((e) => ({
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
      enemies: this.enemies.map((e) => ({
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
        p.hp = Math.min(p.maxHp, p.hp + heal);
      },
      dealSwatDamage: (
        enemyId: number,
        rawDmg: number,
        armorPenPct: number,
        kbX: number,
        kbY: number,
        stunSec: number,
        heavy: boolean,
        opts?: { forceCrit?: boolean; guardBreak?: boolean; electrify?: boolean; knockdown?: boolean; tag?: string }
      ) => {
        const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
        if (!target) return;
        const effArmor = Math.max(0, target.armor * (1 - Math.min(0.85, armorPenPct + this.stats.armorPenPct)));
        const armorMit = target.armor > 0 ? (100 / (100 + effArmor)) / (100 / (100 + target.armor)) : 1;
        const scaledDmg = Math.max(1, Math.round(rawDmg * armorMit));
        if (opts?.electrify) {
          target.electrifiedTimer = Math.max(target.electrifiedTimer, 1.8);
          if (target.isBoss) target.slowTimer = Math.max(target.slowTimer, 2.0);
        }
        this.applyNewHeroDirectDamage(enemyId, scaledDmg, kbX, kbY, stunSec, heavy, {
          isPhysical: true,
          isArmorPen: armorPenPct >= 0.2,
          forceCrit: opts?.forceCrit,
          guardBreak: opts?.guardBreak,
          tag: opts?.tag,
        });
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
      enemies: this.enemies.map((e) => ({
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
      dealVeldrisDamage: (enemyId, rawDmg, kbX, kbY, stunSec, heavy, guardBreak, tag) => {
        this.applyNewHeroDirectDamage(enemyId, Math.max(1, Math.round(rawDmg)), kbX, kbY, stunSec, heavy, {
          isPhysical: true,
          isArmorPen: guardBreak,
          guardBreak,
          tag,
        });
      },
      slowEnemy: (enemyId, durationSec) => {
        const target = this.enemies.find((en) => en.id === enemyId && en.state !== 'death');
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
      characterId: this.characterId,
      accentHex: curCharDef.accentHex,
      comboStep: comboStepVal,
      isAirborne: isAirborneVal,
      attackCooldown: attackCdVal,
      ultReady: energyVal >= this.maxEnergy && skillQCdVal <= 0,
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
      juraenTransformCooldown: Number(this.juraen.transformCooldown.toFixed(1)),
      mujinkafuMana: Math.round(this.mujinkafu.mana),
      mujinkafuMaxMana: this.mujinkafu.maxMana,
      mujinkafuTotalMarks: this.mujinkafu.getTotalMarks(),
      mujinkafuPerfectSheatheReady: this.mujinkafu.isPerfectSheatheReady(),
      mujinkafuAfterimageTimer: Number(this.mujinkafu.getAfterimageTimer().toFixed(1)),
      mujinkafuDrawingQ: this.mujinkafu.drawingQ,
      mujinkafuDrawTimer: Number(this.mujinkafu.drawTimer.toFixed(1)),
      mujinkafuDrawStrokes: this.mujinkafu.strokes.length,
      takayoRobotTimer: Number(this.takayo.robotTimer.toFixed(1)),
      takayoMissileChannelTimer: Number(this.takayo.missileChannelTimer.toFixed(1)),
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
    };

    this.onHudUpdate({
      phase: this.phase,
      paused: this.paused,
      mode: this.mode,
      trainingDummyMode: this.trainingDummyMode,
      characterId: this.characterId,
      souls: this.souls,
      emeralds: this.emeralds,
      playerHp: Math.ceil(this.player?.hp ?? this.stats.maxHp),
      playerMaxHp: this.player?.maxHp ?? this.stats.maxHp,
      playerShield: Math.ceil(this.playerShield),
      playerMaxShield: Math.ceil(this.playerMaxShield),
      playerArmor: this.getEffectivePlayerArmor(),
      playerMagicArmor: this.getEffectivePlayerMagicArmor(),
      activeLoadout: this.getHeroLoadout(this.characterId),
      heroLoadouts: { ...this.heroLoadouts },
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
      statusPills: buildHeroStatusPills(heroHudState),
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
      pvpLocalCountdown:
        this.mode === 'pvp_local' && this.pvpSync.roundCountdownTimer > 0
          ? Math.ceil(this.pvpSync.roundCountdownTimer)
          : 0,
      pvpLocalPingMs: this.pvpPingMs,
      pvpLocalDisconnected: this.mode === 'pvp_local' && this.pvpSync.disconnected,
      pvpLocalOpponentShield: this.mode === 'pvp_local' ? Math.round(this.pvpSync.opponentShield) : 0,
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
