import type {
  GachaPityState,
  HeroLoadout,
  InventoryState,
  OpponentGearSnapshot,
  ShopRotationState,
} from './features/gearTypes';
import type { BestiaryProgressData } from './features/bestiaryCatalog';

export interface Vec2 {
  x: number;
  y: number;
}

export type CharacterId =
  | 'ronin'
  | 'alkone'
  | 'denrai'
  | 'chind'
  | 'aether'
  | 'kazetsu'
  | 'gnyx'
  | 'juraen'
  | 'mujinkafu'
  | 'takayo'
  | 'oceanor'
  | 'huyiyang'
  | 'kensei'
  | 'chronos'
  | 'nagozae'
  | 'zhiming'
  | 'tfuneon';

export type HeroRole = 'fighter' | 'assassin' | 'marksman' | 'mage' | 'summoner' | 'hybrid';

export type HeroTier = 'SS' | 'S+' | 'S' | 'A+' | 'A' | 'B' | 'C';

export type CoinZone = 'perfect' | 'deflect' | 'danger';

export type GameMode =
  | 'campaign'
  | 'expedition'
  | 'survival'
  | 'boss_rush'
  | 'duel'
  | 'pvp_local'
  | 'training';

export type ArenaThemeId =
  | 'crimson_moon'
  | 'sakura_ruins'
  | 'thunder_citadel'
  | 'obsidian_foundry'
  | 'astral_void_spire';

export type StyleRankGrade = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export type ArenaModifierId =
  | 'storm_surge'
  | 'void_gravity'
  | 'blood_moon'
  | 'assassin_mist'
  | 'foundry_overheat'
  | 'sudden_impact';

export type ExpeditionNodeType =
  | 'combat'
  | 'elite'
  | 'anomaly'
  | 'sanctuary'
  | 'cursed'
  | 'boss';

export type CursedBoonId =
  | 'glass_monarch'
  | 'blood_pact'
  | 'gravity_breaker'
  | 'echo_blades'
  | 'execution_vow'
  | 'void_heart';

export interface StyleHudState {
  grade: StyleRankGrade;
  score: number;
  gradeProgress: number; // 0..1 within current tier
  peakGrade: StyleRankGrade;
  lastTag: string | null;
  staleMoveWarning: boolean;
  soulsBonusPct: number;
  energyBonusPct: number;
  wallCrashes: number;
  finishersLanded: number;
}

export interface ExpeditionNodeView {
  id: string;
  stage: number; // 1..5
  lane: number; // 0..2
  type: ExpeditionNodeType;
  title: string;
  subtitle: string;
  arenaTheme: ArenaThemeId;
  modifierId: ArenaModifierId | null;
  nextIds: string[];
  cleared: boolean;
  available: boolean;
  current: boolean;
}

export interface ExpeditionChoiceOption {
  id: string;
  title: string;
  effectText: string;
  riskText?: string;
  accentHex: string;
}

export interface ExpeditionEventView {
  nodeType: 'anomaly' | 'sanctuary' | 'cursed';
  title: string;
  description: string;
  options: ExpeditionChoiceOption[];
}

export interface ExpeditionHudState {
  active: boolean;
  act: 1 | 2 | 3;
  actName: string;
  stage: number; // 0 before first pick, 1..5
  totalStages: number;
  screen: 'map' | 'combat' | 'event' | 'victory';
  nodes: ExpeditionNodeView[];
  cursedBoons: CursedBoonId[];
  pendingEvent: ExpeditionEventView | null;
  currentRoomTitle: string | null;
  currentNodeType: ExpeditionNodeType | null;
}

export interface CampaignProgressData {
  unlockedMaps: ArenaThemeId[];
  clearedStages: Record<ArenaThemeId, number>;
  bestStyleByStage: Record<string, StyleRankGrade>;
}

export interface CampaignVictorySummary {
  mapId: ArenaThemeId;
  stage: number;
  soulsEarned: number;
  peakStyle: StyleRankGrade;
  unlockedNextStage: number | null;
  unlockedNextMapId: ArenaThemeId | null;
  isFirstClear: boolean;
}

export type EnemyArchetype =
  | 'striker'
  | 'shield'
  | 'ranger'
  | 'assassin'
  | 'berserker'
  | 'cryomancer'
  | 'chrono_warden'
  | 'necro_summoner'
  | 'duelist'
  | 'boss_kurogane'
  | 'boss_vexa'
  | 'boss_raiden'
  | 'boss_ignis'
  | 'boss_eclipse';

export type RelicId =
  | 'blood_sigil'
  | 'phantom_step'
  | 'storm_conduit'
  | 'executioner_edge'
  | 'frost_core'
  | 'overdrive_core'
  | 'aegis_relic'
  | 'berserker_fang'
  | 'plague_vial'
  | 'sunder_rune';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  accentHex: string;
  shortDesc: string;
}

export type TrainingDummyMode = 'stand' | 'guard' | 'combat';

export type WeaponStyle =
  | 'longsword'
  | 'dual_katana'
  | 'throwing_daggers'
  | 'revolver'
  | 'chain_spear'
  | 'magic_staff'
  | 'wind_katana'
  | 'puppet_strings'
  | 'gun_lance'
  | 'invisible_blade'
  | 'cyber_gauntlet'
  | 'trident'
  | 'firecrackers'
  | 'nodachi_parry'
  | 'chrono_clock'
  | 'shadow_kunai'
  | 'dragon_alcohol_sword'
  | 'swat_shield'
  | 'tbd';

export type FighterState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'dash'
  | 'dodge'
  | 'block'
  | 'stunned'
  | 'impaled' // Skewered reaction from ChinD 20m Fire Chain-Spear!
  | 'grabbed' // Lifted overhead by ChinD R-Throw!
  | 'thrown' // Hurled across the arena knocking down other enemies!
  // Ronin
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'attack4'
  | 'attack5'
  | 'backSpin'
  | 'lungeSlash'
  | 'airAttack1'
  | 'airAttack2'
  | 'skillE'
  | 'airSkillE'
  | 'skillQ'
  | 'airSkillQ'
  // Alkone
  | 'alkoneAttack1'
  | 'alkoneAttack2'
  | 'alkoneAttack3'
  | 'alkoneAttack4'
  | 'alkoneEmpoweredStab'
  | 'alkoneAirStab'
  | 'alkoneAirPlunge'
  | 'alkoneThrowE'
  | 'alkoneBlinkStrike'
  | 'alkoneUltDash'
  // Denrai
  | 'denraiShoot'
  | 'denraiAirShoot'
  | 'denraiReload'
  | 'denraiTossCoin'
  | 'denraiHighNoon'
  // ChinD
  | 'chindAttack1' // Medium horizontal chain-spear whip
  | 'chindAttack2' // Diagonal upward chain-spear toss
  | 'chindAttack3' // Heavy vertical overhead chain-spear slam
  | 'chindAirAttack' // Mid-air diagonal chain-spear whip
  | 'chindAimE' // Step-back bowed head, eyes up, 3s slow-mo conical radar sweep
  | 'chindFireE' // 10m blazing chain-spear pierce release!
  | 'chindPetalSlash' // Straight-sword teleport slash onto cherry blossom petals!
  | 'chindGrabThrow' // Lift & hurl enemy into enemy pile-up!
  // Aether (Mage)
  | 'aetherThrow' // Toss glowing Magic Spell Pouch (Magic DMG!)
  | 'aetherAirThrow' // Mid-air diagonal Magic Pouch toss
  | 'aetherBeamE' // 180° slow sweeping Lightning Beam (40% Slow 2s, +15% Magic Pen, 110% Burst!)
  | 'aetherStormQ' // Staff Ground Slam -> Wide Camera + 7s Impenetrable Shield + Dark Clouds Thunderbolts!
  // Kazetsu (Wind Fighter)
  | 'kazetsuAttack1'
  | 'kazetsuAttack2'
  | 'kazetsuAttack3'
  | 'kazetsuAttack4'
  | 'kazetsuLunge'
  | 'kazetsuBackSlash'
  | 'kazetsuAir1'
  | 'kazetsuAir2'
  | 'kazetsuSkillE'
  | 'kazetsuAirSkillE'
  | 'kazetsuSkillQ'
  | 'kazetsuStormSlash'
  // G-Nyx (Puppet Summoner)
  | 'gnyxAttack1'
  | 'gnyxAttack2'
  | 'gnyxAttack3'
  | 'gnyxAirAttack'
  | 'gnyxSkillE'
  | 'gnyxSkillQ'
  // Juraen (Hybrid Gunlance Knight)
  | 'juraenLance1'
  | 'juraenLance2'
  | 'juraenLance3'
  | 'juraenAirLance'
  | 'juraenAirPlunge'
  | 'juraenDagger1'
  | 'juraenDagger2'
  | 'juraenAirDagger'
  | 'juraenCannonShot'
  | 'juraenAirCannon'
  | 'juraenTransform'
  | 'juraenSkillEBlast'
  | 'juraenLeapAim'
  | 'juraenLeapDive'
  | 'juraenSkillEHook'
  | 'juraenAimQ'
  | 'juraenThrowQ'
  | 'juraenSkillQ'
  | 'juraenSkillQDash'
  // Mujinkafu (Invisible Blade Assassin 7★)
  | 'mujinkafuAtk1'
  | 'mujinkafuAtk2'
  | 'mujinkafuAtk3'
  | 'mujinkafuDashSlash'
  | 'mujinkafuAirSlash'
  | 'mujinkafuAirPlunge'
  | 'mujinkafuSheathe'
  | 'mujinkafuVoidStep'
  | 'mujinkafuVoidReturn'
  | 'mujinkafuUltDraw'
  | 'mujinkafuUltSheathe'
  // Takayo (Mecha Titan Fighter)
  | 'takayoAttack1'
  | 'takayoAttack2'
  | 'takayoAttack3'
  | 'takayoAttack4'
  | 'takayoLunge'
  | 'takayoAir1'
  | 'takayoAirPlunge'
  | 'takayoSkillE'
  | 'takayoTransformQ'
  | 'takayoChestMissiles'
  // Oceanor (Abyssal Trident Summoner)
  | 'oceanorAttack1'
  | 'oceanorAttack2'
  | 'oceanorAttack3'
  | 'oceanorAir1'
  | 'oceanorSkillE'
  | 'oceanorSkillQ'
  // Huyiyang (Chinese Firecracker Marksman)
  | 'huyiyangThrow'
  | 'huyiyangAirThrow'
  | 'huyiyangSkillE'
  | 'huyiyangChargeQ'
  | 'huyiyangSkillQ'
  // Kensei (Nodachi Parry Fighter 6★)
  | 'kenseiAttack1'
  | 'kenseiAttack2'
  | 'kenseiAttack3'
  | 'kenseiAir1'
  | 'kenseiParryE'
  | 'kenseiCounterSlash'
  | 'kenseiSkillQ'
  // Chronos (Time-Space Mage 5★)
  | 'chronosCast'
  | 'chronosAirCast'
  | 'chronosRewindE'
  | 'chronosTimeStopQ'
  // Nagozae (Shadow Clone Assassin 5★)
  | 'nagozaeAttack1'
  | 'nagozaeAttack2'
  | 'nagozaeAttack3'
  | 'nagozaeAttack4'
  | 'nagozaeAir1'
  | 'nagozaeAirPlunge'
  | 'nagozaeSkillE'
  | 'nagozaeSkillQ'
  // ZhiMing (Dragon Wine Sword-Mage 7★)
  | 'zhimingAttack1'
  | 'zhimingAttack2'
  | 'zhimingAttack3'
  | 'zhimingAttack4'
  | 'zhimingAir1'
  | 'zhimingBreathE'
  | 'zhimingAirDrinkE'
  | 'zhimingDrawQ'
  | 'zhimingDragonQ'
  // TFuneon (SWAT Tactical Hybrid 5★)
  | 'tfuneonBaton1'
  | 'tfuneonBaton2'
  | 'tfuneonBaton3'
  | 'tfuneonAir1'
  | 'tfuneonRifleShot'
  | 'tfuneonAirRifle'
  | 'tfuneonReload'
  | 'tfuneonShockE'
  | 'tfuneonAirHeadbashE'
  | 'tfuneonFortifyE'
  | 'tfuneonCloseCrushQ'
  | 'tfuneonSmgSprayQ'
  // Enemy & Boss dedicated skill animations
  | 'enemyStrikerDash'
  | 'enemyShieldBash'
  | 'enemyAssassinBlink'
  | 'enemyBerserkerSlam'
  | 'enemyCastSpell'
  | 'bossMeteorSlam'
  | 'bossMagmaSlam'
  | 'bossCastChannel'
  | 'bossSpinCleave'
  // Common reactions
  | 'hit'
  | 'knockback'
  | 'getup'
  | 'death';

export interface BonePose {
  hipY: number;
  hipX: number;
  torso: number;
  head: number;
  upperArmL: number;
  lowerArmL: number;
  upperArmR: number;
  lowerArmR: number;
  upperLegL: number;
  lowerLegL: number;
  upperLegR: number;
  lowerLegR: number;
  bladeLenR?: number;
  bladeAngleR?: number;
  bladeLenL?: number;
  bladeAngleL?: number;
  scaleX?: number;
  scaleY?: number;
}

export interface SkeletonJoints {
  hip: Vec2;
  chest: Vec2;
  neck: Vec2;
  head: Vec2;
  shoulderL: Vec2;
  elbowL: Vec2;
  handL: Vec2;
  shoulderR: Vec2;
  elbowR: Vec2;
  handR: Vec2;
  kneeL: Vec2;
  footL: Vec2;
  kneeR: Vec2;
  footR: Vec2;
  bladeTipR: Vec2;
  bladeMidR: Vec2;
  bladeHiltR: Vec2;
  bladeVisibleR: boolean;
  bladeTipL: Vec2;
  bladeMidL: Vec2;
  bladeHiltL: Vec2;
  bladeVisibleL: boolean;
}

export interface FighterPalette {
  core: number;
  outline: number;
  glow: number;
  slashOuter: number;
  slashMid: number;
  slashCore: number;
  eye: number;
  aura: number;
  bladeEdge: number;
  bladeHilt: number;
  scarfPrimary?: number;
  scarfTrim?: number;
}

export interface CharacterSkillSummary {
  basic: string;
  skillE: string;
  skillQ: string;
  passive: string;
}

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  titleVi: string;
  tier: HeroTier;
  summonQuote: string;
  hasRevealCinematic?: boolean;
  role: HeroRole;
  roleLabelVi: string;
  archetype: string;
  weaponStyle: WeaponStyle;
  weaponName: string;
  playable: boolean;
  /** Difficulty rating on a 1..7 star scale! */
  difficultyStars: number;
  difficultyLabel: string;
  ratings: {
    power: number; // 1..9 Sức mạnh
    mobility: number; // 1..9 Cơ động
  };
  description: string;
  skills: CharacterSkillSummary;
  accentHex: string;
  palette: FighterPalette;
  stats: {
    maxHp: number;
    baseAtk: number;
    damageType: 'physical' | 'magic' | 'hybrid';
    critRate: number; // 0..1 (e.g. 0.15 = 15%)
    critDamage: number; // multiplier (e.g. 1.5 = 150%)
    baseCdE: number;
    baseCdQ: number;
    armor: number;
    magicArmor: number;
    moveSpeed: number;
    damageMult: number;
    reachMult: number;
    attackSpeedMult: number;
    cooldownMult: number;
    bladeLengthMult: number;
    bladeCurvature: number;
    vfxScale: number;
    dodgeSpeedMult: number;
    energyGainMult: number;
  };
}

export interface HudSnapshot {
  phase: 'lobby' | 'playing' | 'gameover';
  paused: boolean;
  mode: GameMode;
  trainingDummyMode: TrainingDummyMode;
  characterId: CharacterId;
  souls: number;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  playerMaxShield: number;
  playerArmor: number;
  playerMagicArmor: number;
  activeLoadout: HeroLoadout;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  inventory: InventoryState;
  gachaPity: GachaPityState;
  shopRotation: ShopRotationState;
  opponentGear: OpponentGearSnapshot | null;
  playerPosMeters: number;
  energy: number;
  maxEnergy: number;
  attackCooldown: number;
  attackMaxCooldown: number;
  comboStep: number;
  isAirborne: boolean;
  skillECooldown: number;
  skillEMaxCooldown: number;
  skillQCooldown: number;
  skillQMaxCooldown: number;
  dodgeCooldown: number;
  dodgeMaxCooldown: number;
  // Ronin buffs
  roninDmgResistTimer: number;
  roninSwordIntent: number; // 0..5 -> 5 triggers Twin Fire Wave + Speed!
  roninAimingQTimer: number; // 0..7.0s manual aerial aim window (cancel -> 90% Q CD refund!)
  roninSpeedBoostTimer: number; // 3s +15% Move Speed after Kiếm Ý!
  // Alkone buffs
  alkoneBloodRageTimer: number;
  alkoneBloodRageElapsed: number;
  alkoneRageStacks: number;
  alkoneBloodEdgeTimer: number; // 4s +20% Phys DMG after 3-Dagger X-Cross!
  alkoneActiveDaggers: number;
  alkoneDaggersCollected: number;
  alkoneDaggerTimer: number;
  alkoneEmpoweredStabReady: boolean;
  alkoneBasicStrikes: number; // 0..5 -> 5 triggers 1.5s basic attack cooldown!
  alkoneBlinkCooldown: number; // [R] Blink to active dagger cooldown!
  // Denrai mechanics
  denraiAmmo: number;
  denraiMaxAmmo: number;
  denraiReloading: boolean;
  denraiStealthTimer: number;
  denraiFocusTimer: number; // 0..11s (+30% Vision + Unblockable Basic Shots when stepping back!)
  denraiCoinActive: boolean;
  denraiCoinAngleDeg: number;
  denraiCoinZone: CoinZone;
  denraiCoinSweetSpot: boolean;
  // ChinD mechanics
  chindAberrationActive: boolean; // < 20% HP (+15% Phys DMG, -10% CD, +5% Duration, Kasa + Blue Eyes!)
  chindAimingE: boolean;
  chindAimTimer: number;
  chindSubstituteTimer: number; // Up to 60s waiting for first hit!
  chindBlossomPetals: number; // Remaining airborne sakura petals!
  chindNearbyPetals: number; // Petals currently inside active combat range!
  chindPetalRecallActive: boolean; // [F] Toggle: Call distant petals into combat range / cancel!
  chindSwordMode: boolean; // True while straight sword is drawn during Blossom Phase!
  chindGrabCooldown: number;
  chindBleedMarksMax: number; // Highest ChinD 7★ Vết Cắt Sát stacks on an enemy (0..7)
  chindWeakenedEnemies: number; // Enemies suffering -30% combat capability (24s)
  // Aether Mage mechanics
  aetherBeamTimer: number; // Remaining duration of 180° sweeping Lightning Beam (E)
  aetherStormTimer: number; // Remaining duration of 7s Impenetrable Dome + Storm (Q)
  aetherAltitudeMeters: number; // Current flight altitude in meters during Storm Q
  // Kazetsu Wind Fighter mechanics
  kazetsuWind: number; // 0..100 Phong Lực
  kazetsuWindPrimedTimer: number; // 0..6.0s Phong Khai (100 Gió -> Lốc Xoáy)
  kazetsuStormActive: boolean;
  kazetsuPostQSpeedTimer: number; // +15% Move Speed for 5s after Q wind slashes!
  // G-Nyx Puppet Summoner mechanics
  gnyxPuppetHp: number;
  gnyxPuppetMaxHp: number;
  gnyxPuppetRespawnTimer: number; // > 0 when shattered (6s)
  gnyxPuppetMode: 'follow' | 'hold';
  gnyxChainPullTimer: number; // > 0 (3s window for free +30% E Pull after Throw!)
  gnyxStageTimer: number; // > 0 (4s Q Sân Khấu Rối Ma active!)
  gnyxLinkedCount: number; // Number of enemies currently bound by Q stage strings
  // Juraen Hybrid Gunlance mechanics
  juraenForm: 'lance' | 'cannon';
  juraenHasLance: boolean;
  juraenAimingE: boolean;
  juraenAimingQ: boolean;
  juraenAimQTimer: number;
  juraenAmmo: number; // 0..4 Đạn Áp Suất
  juraenMaxAmmo: number;
  juraenHeat: number; // 0..100 Nhiệt Lưỡi
  juraenOverheatTimer: number; // > 0 (3s Overheat slows Lance attack speed -35%)
  juraenCritShotTimer: number; // > 0 (1.5s +40% Crit Cannon shot after E Blast!)
  juraenTransformCooldown: number;
  juraenQDashWindow: number; // Legacy kept for compatibility
  // 1v1 Hero Duel (VS AI Duelist)
  duelOpponentId: CharacterId;
  duelPlayerRounds: number;
  duelAiRounds: number;
  duelRoundNumber: number;
  duelRoundBanner: string | null;
  duelOpponentName: string | null;
  duelOpponentHp: number;
  duelOpponentMaxHp: number;
  duelOpponentEnergy: number;
  duelOpponentStatus: string | null;
  duelWinner: 'player' | 'ai' | null;
  // Local Realtime PvP (Room ID + Blind Pick)
  pvpLocalRoomId: string | null;
  pvpLocalSlot: 'p1' | 'p2' | null;
  pvpLocalPlayerName: string | null;
  pvpLocalOpponentName: string | null;
  pvpLocalBestOf: 1 | 3 | 5;
  pvpLocalCountdown: number;
  pvpLocalPingMs: number;
  pvpLocalDisconnected: boolean;
  pvpLocalOpponentShield: number;
  // Mujinkafu Invisible Blade 7★ mechanics
  mujinkafuMana: number; // 0..100 Sword Qi Mana consumed by basic attacks!
  mujinkafuMaxMana: number;
  mujinkafuTotalMarks: number; // Total active hidden slash marks across enemies
  mujinkafuPerfectSheatheReady: boolean; // True when oldest mark is in final 0.5s (Nhất Thiểm!)
  mujinkafuAfterimageTimer: number; // > 0 (2.5s E Ảnh Kiếm active -> press E again to cut!)
  mujinkafuDrawingQ: boolean; // True during 2.2s monochrome freehand drawing phase!
  mujinkafuDrawTimer: number; // Remaining real seconds in Q draw phase
  mujinkafuDrawStrokes: number; // Current strokes used (max 9)
  mujinkafuDrawIntersections: number; // Live count of detected slash intersections!
  // Takayo Mecha Titan Fighter mechanics
  takayoRobotTimer: number; // > 0 (10s Giant Robot Form: +Armor, +Burst, -AtkSpd!)
  takayoMissileChannelTimer: number; // > 0 (Chest missile barrage in Q, slows move speed)
  takayoVisionTimer: number; // > 0 (10s +20% wider camera vision after landing E!)
  takayoDebuffedEnemies: number; // Enemies suffering -20% ATK & +5% Phys Vuln
  // Oceanor Abyssal Summoner mechanics
  oceanorSharkActive: boolean;
  oceanorSharkPhase: 'none' | 'outbound' | 'returning';
  oceanorSoakedCount: number;
  // Huyiyang Chinese Firecracker Marksman mechanics
  huyiyangThrowCount: number; // 0..2 (3rd throw = Tam Liên Pháo!)
  huyiyangPowderTargets: number; // Enemies with active Powder Spark stacks
  huyiyangUltActive: boolean;
  huyiyangUltMode: 'none' | 'sky' | 'direct';
  huyiyangChargingQ: boolean; // True while Huyiyang is in Q free-aim / power charge stance
  huyiyangChargePower: number; // 0..100% power gauge
  huyiyangChargeMode: 'sky' | 'direct';
  // Kensei Nodachi Parry Fighter mechanics
  kenseiQiStacks: number; // 0..3 Kiếm Khí stacks
  kenseiParryActive: boolean; // Inside parry window
  kenseiDomainTimer: number; // 0..4.5s Q Kiếm Vực ánh trăng
  // Chronos Time-Space Mage mechanics
  chronosGhostReady: boolean;
  chronosRewindHealPreview: number; // Estimated HP restored if E pressed now
  chronosTimeStopTimer: number; // 0..3.5s Q Đóng Băng Thời Gian
  chronosStoredDamageTotal: number; // Accumulated Dấu Thời Gian damage pending detonation
  // Nagozae Shadow Clone Assassin mechanics
  nagozaeCloneCount: number; // 0..3 active Shadow Clones
  nagozaeSwapReady: boolean; // Cursor hovering a clone for E swap
  nagozaeUltActive: boolean;
  // ZhiMing Dragon Wine Sword-Mage mechanics
  zhimingWineTargets: number; // Enemies with Rượu Độc (Tửu Độc)
  zhimingFireTargets: number; // Enemies with Lửa Đạo (Hỏa Đạo)
  zhimingMaxFireStacks: number; // Highest Hỏa Đạo stack count on an enemy (0..6)
  zhimingBreathActive: boolean; // E Phun Lửa Đạo active
  zhimingBreathEmpowered: boolean; // Drunken Wine-Flared Giant Flame Breath!
  zhimingDrunkTimer: number; // 0..5.5s Say Rượu (+28% AtkSpd, +22% DMG; Ground E flares giant fire!)
  zhimingHangoverTimer: number; // 0..3.2s Ngấm Rượu (-30% MoveSpeed if Ground E wasn't used!)
  zhimingDrawingQ: boolean; // Phase 1: Múa Đường Rồng (2.0s)
  zhimingDrawTimer: number;
  zhimingDrawBonusPct: number; // 0..35% bonus power from sinuous path
  zhimingDragonActive: boolean; // Phase 2: Cự Long Lửa flying along path
  // TFuneon SWAT Tactical Hybrid mechanics
  tfuneonStance: 'melee' | 'ranged'; // Auto-switches <= 1.5m (Baton+Shield) vs > 1.5m (Rifle)
  tfuneonAmmo: number; // 0..6 Rifle rounds
  tfuneonMaxAmmo: number;
  tfuneonReloading: boolean;
  tfuneonFortifying: boolean; // Hold E / R deep SWAT shield stance (reflects 15% DMG!)
  tfuneonRage: number; // 0..100 Ức Chế
  tfuneonEmpoweredTimer: number; // 0..5.0s Empowered E & Q window (expires -> heals HP + Armor!)
  tfuneonArmorBuffTimer: number; // 0..6.0s Bonus Armor from unused Rage recovery
  tfuneonSmgHeat: number; // 0..100 SMG barrel heat during Ranged Q
  tfuneonSmgActive: boolean;
  combo: number;
  comboTimer: number;
  maxCombo: number;
  wave: number;
  defeated: number;
  enemiesAlive: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase2: boolean;
  arenaTheme: ArenaThemeId;
  activeRelics: RelicId[];
  pendingRelicChoices: RelicDefinition[] | null;
  bestWave: number;
  bestBossKills: number;
  bestExpeditionAct: number;
  bestExpeditionStage: number;
  highestStyleRank: StyleRankGrade;
  style: StyleHudState;
  finisherReady: boolean;
  finisherTargetName: string | null;
  finisherActive: boolean;
  activeModifier: ArenaModifierId | null;
  activeModifierLabel: string | null;
  activeModifierDesc: string | null;
  terrainPillarsIntact: number;
  terrainPillarsTotal: number;
  expedition: ExpeditionHudState | null;
  campaignMapId: ArenaThemeId;
  campaignStage: number;
  campaignProgress: CampaignProgressData;
  campaignVictory: CampaignVictorySummary | null;
  bestiaryProgress: BestiaryProgressData;
  fps: number;
  showRig: boolean;
  muted: boolean;
  bgmMuted: boolean;
  bgmLabel: string | null;
  bgmTrackCount: number;
  lastEvent: {
    id: number;
    type:
      | 'combo'
      | 'ultimate'
      | 'wave'
      | 'dodge'
      | 'ko'
      | 'air'
      | 'upgrade'
      | 'gear'
      | 'guardBreak'
      | 'alkoneBurst'
      | 'venom'
      | 'chind'
      | 'aether'
      | 'kazetsu'
      | 'gnyx'
      | 'juraen'
      | 'mujinkafu'
      | 'takayo'
      | 'oceanor'
      | 'huyiyang'
      | 'kensei'
      | 'chronos'
      | 'nagozae'
      | 'zhiming'
      | 'tfuneon'
      | 'style'
      | 'wallCrash'
      | 'finisher'
      | 'expedition'
      | 'bestiary';
    label: string;
  } | null;
}
