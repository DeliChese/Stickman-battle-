import type {
  GachaPityState,
  HeroLoadout,
  InventoryState,
  OpponentGearSnapshot,
  ShopRotationState,
} from './features/gearTypes';
import type { BestiaryProgressData } from './features/bestiaryCatalog';
import type { FrameStats } from './features/frameTiming';
import type { CampaignJourneyHud } from './features/campaignJourney';
import type { PvpMatchReward } from './features/localPvpRewards';
import type { Locale } from '../i18n/types';
import type { StoryProgressData } from './features/storyProgress';
import type {
  EliteContractId,
  EliteProgressData,
  EliteTier,
  EliteVictorySummary,
} from './features/eliteBattle';
import type {
  ActiveMapDebuffHudItem,
  DifficultyMode,
  ExpansionMapId,
  ExpansionProgressState,
  ExpansionVictorySummary,
  HazardAlertHudState,
  NormalStageGearDrop,
} from '../types/mapExpansion';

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
  | 'tfuneon'
  | 'veldris'
  | 'futugo'
  | 'aodawa'
  | 'moutte'
  | 'achiko'
  | 'kohano'
  | 'enader'
  | 'centone'
  | 'boeshoko'
  | 'takiiro'
  | 'pilera'
  | 'mscapetank'
  | 'lortencha'
  | 'ruanguang'
  | 'onukatome'
  | 'shurunji'
  | 'mogolle';

export type HeroRole = 'fighter' | 'assassin' | 'marksman' | 'mage' | 'summoner' | 'hybrid' | 'support';

export type HeroTier = 'SSS Max' | 'SSS' | 'SS' | 'S+' | 'S' | 'A+' | 'A' | 'B';

export interface HeroGachaPityState {
  pullsSinceS: number;
  pullsSinceTop: number;
  totalPulls: number;
}

export interface EmeraldGachaPityState {
  pullsSinceRare: number;
  totalPulls: number;
}

export type CoinZone = 'perfect' | 'deflect' | 'danger';
export type TelegraphKind = 'parryable' | 'unblockable';

export type GameMode =
  | 'campaign'
  | 'expedition'
  | 'elite_battle'
  | 'rescue'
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
  hazardComboId?: import('./features/expeditionMutations').ExpeditionHazardComboId | null;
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
  activeMutations: import('./features/expeditionMutations').ExpeditionMutationId[];
  pendingEvent: ExpeditionEventView | null;
  currentRoomTitle: string | null;
  currentNodeType: ExpeditionNodeType | null;
}

export interface CampaignProgressData {
  unlockedMaps: ArenaThemeId[];
  clearedStages: Record<ArenaThemeId, number>;
  bestStyleByStage: Record<string, StyleRankGrade>;
  hardcoreBestStyleByStage: Record<string, StyleRankGrade>;
}

export interface CampaignVictorySummary {
  difficulty: DifficultyMode;
  mapId: ArenaThemeId;
  stage: number;
  soulsEarned: number;
  peakStyle: StyleRankGrade;
  unlockedNextStage: number | null;
  unlockedNextMapId: ArenaThemeId | null;
  isFirstClear: boolean;
  gearDrop?: NormalStageGearDrop | null;
  materialDrop?: { cores: number; rubies: number };
  celestialStoneDrop?: import('./features/celestialGate').CelestialStoneDropEvent | null;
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
  | 'sky_stalker'
  | 'slag_guard'
  | 'void_archer'
  | 'armor_breaker'
  | 'pressure_sniper'
  | 'frost_hunter'
  | 'trap_setter'
  | 'mutant_cocoon'
  | 'duelist'
  | 'boss_kurogane'
  | 'boss_vexa'
  | 'boss_raiden'
  | 'boss_ignis'
  | 'boss_eclipse'
  | 'void_lancer'
  | 'aegis_tactician'
  | 'mirage_weaver'
  | 'rift_stalker'
  | 'boss_daritod';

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
  | 'railbow'
  | 'seed_staff'
  | 'stone_cleaver'
  | 'lightning_wings'
  | 'hawk_bow'
  | 'iron_bat'
  | 'tactical_pistol'
  | 'resonance_fork'
  | 'twin_tonfa'
  | 'gravity_sigil'
  | 'pylon_staff'
  | 'aegis_cape'
  | 'soul_lantern'
  | 'solar_halberd'
  | 'eclipse_longbow'
  | 'phantom_twinblade'
  | 'astral_codex'
  | 'tbd';

export type DodgeStyle = 'roll' | 'slide' | 'hop' | 'vault' | 'matrix';
export type DeathStyle = 'classic' | 'kneel_collapse';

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
  | 'juraenLeapLand'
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
  | 'takayoRocketPunchE'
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
  // Veldris (Eclipse Rail-Crossbow Marksman 5★)
  | 'veldrisShoot'
  | 'veldrisAirShoot'
  | 'veldrisPierceShot'
  | 'veldrisSkillE'
  | 'veldrisSkillQ'
  | 'futugoShot'
  | 'futugoSkillE'
  | 'futugoSkillQ'
  | 'aodawaCut'
  | 'aodawaCross'
  | 'aodawaCleave'
  | 'aodawaAirCut'
  | 'aodawaSkillE'
  | 'aodawaAimQ'
  | 'aodawaSkillQ'
  | 'moutteStrike'
  | 'moutteStrikeL'
  | 'moutteSkillE'
  | 'moutteAimQ'
  | 'moutteSkillQ'
  | 'achikoShot'
  | 'achikoAimQ'
  | 'achikoSkillE'
  | 'achikoSkillQ'
  // Kohano (Iron Bat Fighter/Summoner S+)
  | 'kohanoAttack1'
  | 'kohanoAttack2'
  | 'kohanoAttack3'
  | 'kohanoAttack4'
  | 'kohanoAttack5'
  | 'kohanoAir1'
  | 'kohanoSkillE'
  | 'kohanoEscapeR'
  | 'kohanoBlinkF'
  | 'kohanoUltQ'
  | 'kohanoChokeHold'
  // Enader (City Illusion & Scouter Sniper Marksman SS)
  | 'enaderPistol'
  | 'enaderAirPistol'
  | 'enaderReload'
  | 'enaderCityE'
  | 'enaderSniperQ'
  | 'enaderSniperFire'
  // Takii-ro (Gravity Lord Hybrid SS)
  | 'centoneAttack1'
  | 'centoneAttack2'
  | 'centoneAttack3'
  | 'centoneAir'
  | 'centoneSkillE'
  | 'centoneSkillQ'
  | 'centoneSkillR'
  | 'boeshokoAttack1'
  | 'boeshokoAttack2'
  | 'boeshokoAttack3'
  | 'boeshokoAir'
  | 'boeshokoSkillE'
  | 'boeshokoSkillQ'
  | 'takiiroBeam'
  | 'takiiroAirBeam'
  | 'takiiroFist1'
  | 'takiiroFist2'
  | 'takiiroFist3'
  | 'takiiroAirFist'
  | 'takiiroPullE'
  | 'takiiroSpatialR'
  | 'takiiroSphereSlam'
  | 'takiiroMeteorQ'
  // Support Heroes: Pilera, MS-Capetank, Lortencha
  | 'pileraCast1'
  | 'pileraCast2'
  | 'pileraCast3'
  | 'pileraAirCast'
  | 'pileraPylonE'
  | 'pileraObeliskQ'
  | 'mscapetankHit1'
  | 'mscapetankHit2'
  | 'mscapetankHit3'
  | 'mscapetankAir'
  | 'mscapetankWallE'
  | 'mscapetankTransformQ'
  | 'mscapetankCannon'
  | 'lortenchaSwing1'
  | 'lortenchaSwing2'
  | 'lortenchaSwing3'
  | 'lortenchaAirSwing'
  | 'lortenchaTideE'
  | 'lortenchaLanternQ'
  // Enemy & Boss dedicated skill animations
  | 'enemyStrikerDash'
  | 'enemyShieldBash'
  | 'enemyAssassinBlink'
  | 'enemyBerserkerSlam'
  | 'enemyCastSpell'
  | 'enemySlagSweep'
  | 'enemyVoidArrow'
  | 'enemyArmorBreakChop'
  | 'enemySniperCritShot'
  | 'enemyFrostSpear'
  | 'enemyPredatorPounce'
  | 'enemySkyDive'
  | 'bossMeteorSlam'
  | 'bossMagmaSlam'
  | 'bossCastChannel'
  | 'bossSpinCleave'
  | 'enemyVoidLancerThrust'
  | 'enemyAegisPulse'
  | 'enemyMirageCross'
  | 'enemyRiftDive'
  | 'daritodCombo1'
  | 'daritodCombo2'
  | 'daritodCombo3'
  | 'daritodRangedVolley'
  | 'daritodUlti1'
  | 'daritodUlti2'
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
  coreShadow?: number;
  coreHighlight?: number;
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
  /** Relative drop weight within the same tier bucket (defaults to 1.0). Lower = rarer. */
  gachaWeight?: number;
  /** When true, hero cannot be purchased directly with Gold/Souls in Shop. */
  directBuyDisabled?: boolean;
  /** When true, hero is strictly Rescue-Mode exclusive (0% Gacha, not for sale). */
  rescueOnly?: boolean;
  /** Localized unlock/drop hint shown in Shop & Armory when direct buy is disabled. */
  unlockHintVi?: string;
  summonQuote: string;
  hasRevealCinematic?: boolean;
  role: HeroRole;
  secondaryRoles?: HeroRole[];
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
    armorPenPct?: number;
    trueDamageChance?: number;
  };
}

export type HeroPillKind = 'gauge' | 'timer' | 'stack' | 'toggle' | 'text';

export type HeroPillTone =
  | 'default'
  | 'buff'
  | 'danger'
  | 'empowered'
  | 'aberration'
  | 'stealth';

export type HeroPillIcon =
  | 'sword'
  | 'flame'
  | 'shield'
  | 'clock'
  | 'ghost'
  | 'zap'
  | 'sparkle'
  | 'wind'
  | 'eye'
  | 'crosshair'
  | 'users';

export interface HeroStatusPill {
  id: string;
  characterId: CharacterId;
  kind: HeroPillKind;
  label: string;
  value?: string;
  detail?: string;
  tone: HeroPillTone;
  cssClass?: string;
  icon: HeroPillIcon;
  priority: number;
}

export type SkillCardHighlight = '' | 'ready-ult' | 'air-ready';
export type SkillExtraAction = 'skillR' | 'skillF';
export type SkillExtraIcon =
  | 'shield'
  | 'flame'
  | 'sword'
  | 'crosshair'
  | 'users'
  | 'zap'
  | 'sparkle'
  | 'hand';

export interface SkillExtraButtonHint {
  id: string;
  keyLabel: 'R' | 'F';
  action: SkillExtraAction;
  label: string;
  title: string;
  icon: SkillExtraIcon;
  iconColor: string;
  highlight: SkillCardHighlight;
  overlayText?: string;
  overlaySmall?: boolean;
}

export interface HeroAmmoChamberHud {
  reloadProgress?: number;
  current: number;
  max: number;
  reloading: boolean;
  label: string;
  highlightLastCrit: boolean;
}

export interface HeroCoinGaugeHud {
  angleDeg: number;
  zone: CoinZone;
}

export interface HeroTankArmorGaugeHud {
  pct: number;
  integrity: 'normal' | 'damaged' | 'critical';
  inTank: boolean;
  overloadTimer: number;
  tankRemaining: number;
  tankMaxTimer: number;
  cooldown: number;
  canDeploy: boolean;
}

export interface SkillHintSnapshot {
  basicLabel: string;
  basicHighlight: SkillCardHighlight;
  basicHideCooldown: boolean;
  basicLegendText?: string;
  dodgeLabel: string;
  skillELabel: string;
  skillEHighlight: SkillCardHighlight;
  skillEShowAirTag: boolean;
  skillEHideCooldown: boolean;
  skillQLabel: string;
  ultReady: boolean;
  ultHighlight: boolean;
  skillQIconActive: boolean;
  skillQHideOverlay: boolean;
  accentHex: string | null;
  hudThemeVariant?: 'default' | 'aberrant';
  extraButtons: SkillExtraButtonHint[];
  ammoChamber: HeroAmmoChamberHud | null;
  coinGauge: HeroCoinGaugeHud | null;
  tankArmorGauge?: HeroTankArmorGaugeHud | null;
}

export interface HudSnapshot {
  minimap: import('./features/minimap').MinimapSnapshot;
  phase: 'lobby' | 'playing' | 'gameover';
  paused: boolean;
  mode: GameMode;
  trainingDummyMode: TrainingDummyMode;
  trainingSandbox: boolean;
  trainingTelemetry: import('./features/trainingTelemetry').TrainingTelemetrySnapshot | null;
  characterId: CharacterId;
  souls: number;
  emeralds: number;
  circuitCores: number;
  crimsonRubies: number;
  circuitForges: number;
  circuitLineTickets: number;
  specializationMaterialsUnlocked: boolean;
  runMaterialDrop: { cores: number; rubies: number };
  mapPhysicsAlert?: { label: string; color: string; countdownSec?: number } | null;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  playerMaxShield: number;
  playerArmor: number;
  playerMagicArmor: number;
  activeLoadout: HeroLoadout;
  playerHeroLevel: number;
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>;
  circuitLibrary: import('./features/heroCircuitGrid').CircuitNodeId[];
  heroCircuits: Partial<Record<CharacterId, import('./features/heroCircuitGrid').HeroCircuitState>>;
  heroLevels: Partial<Record<CharacterId, number>>;
  heroCopies: Partial<Record<CharacterId, number>>;
  heroShards: Partial<Record<CharacterId, number>>;
  heroGachaPity: HeroGachaPityState;
  emeraldGachaPity: EmeraldGachaPityState;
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
  deflectCooldown: number;
  deflectActive: boolean;
  counterCritTimer: number;
  metaRevision: number;
  statusPills: HeroStatusPill[];
  skillHint: SkillHintSnapshot;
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
  pvpLocalMatchReward: PvpMatchReward | null;
  pvpLocalCountdown: number;
  pvpLocalPingMs: number;
  pvpLocalDisconnected: boolean;
  pvpLocalOpponentShield: number;
  pvpLocalTeamMode?: '1v1' | '2v2';
  pvpLocalPartnerHeroId?: CharacterId | null;
  pvpLocalOpponentPartnerHeroId?: CharacterId | null;
  liveAlly?: {
    active: boolean;
    heroId: CharacterId;
    name: string;
    role: HeroRole;
    hp: number;
    maxHp: number;
    shield: number;
    energy: number;
    maxEnergy: number;
    alive: boolean;
    stance: 'follow' | 'peel' | 'aggressive';
    statusLabel: string | null;
    tankModeActive?: boolean;
  } | null;
  coop: import('./features/coopLanTypes').CoopHudSnapshot | null;
  combo: number;
  comboTimer: number;
  maxCombo: number;
  wave: number;
  defeated: number;
  enemiesAlive: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossGuardRatio: number;
  bossStaggered: boolean;
  bossPhase2: boolean;
  bossIsElite: boolean;
  bossCallout: { id: number; speakerName: string; textKey: string; accentHex: string } | null;
  arenaTheme: ArenaThemeId;
  activeRelics: RelicId[];
  pendingRelicChoices: RelicDefinition[] | null;
  pendingMutationChoices: import('./features/expeditionMutations').ExpeditionMutationDefinition[] | null;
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
  terrainSeed: number;
  voidLives: number;
  voidMaxLives: number;
  expedition: ExpeditionHudState | null;
  campaignMapId: ArenaThemeId;
  campaignStage: number;
  campaignProgress: CampaignProgressData;
  campaignVictory: CampaignVictorySummary | null;
  expansionVictory: ExpansionVictorySummary | null;
  eliteVictory: EliteVictorySummary | null;
  activeEliteContract: { contractId: EliteContractId; tier: EliteTier } | null;
  activeExpansionStage: { mapId: ExpansionMapId; stage: number } | null;
  campaignJourney: CampaignJourneyHud | null;
  partyReserve: CharacterId | null;
  partyPresets: import('./features/partyPresets').SoloPartyPresetSlot[];
  activePartyPresetIndex: number;
  party: ReturnType<typeof import('./features/soloParty').partyHud>;
  expansionProgress: ExpansionProgressState;
  selectedDifficultyMode: DifficultyMode;
  activeMapDebuffs: ActiveMapDebuffHudItem[];
  hazardAlert: HazardAlertHudState;
  skillLockActive: boolean;
  skillLockLabel: string | null;
  skillLockRemaining: number;
  lockedSkills: ('E' | 'Q')[];
  bestiaryProgress: BestiaryProgressData;
  language: Locale;
  storyProgress: StoryProgressData;
  eliteProgress: EliteProgressData;
  celestialGate: import('./features/celestialGate').CelestialGateState;
  recentCelestialStoneDrop: import('./features/celestialGate').CelestialStoneDropEvent | null;
  rescueProgress: import('./features/rescueMode').RescueProgressState;
  activeRescueMission: {
    heroId: import('./features/rescueMode').LegendaryHeroId;
    targetHeroName: string;
    tier: 'SSS' | 'SSS Max';
    callToTeamSummaryVi: string;
    callToTeamSummaryEn: string;
    waveIndex: number;
    totalWaves: number;
    elapsedSeconds: number;
    maxTimeSec: number;
    maxCombo: number;
    minMaxCombo: number;
    perfectCount: number;
    minPerfectCount: number;
    bossBreakCount: number;
    minBossBreaks: number;
  } | null;
  rescueVictory: import('./features/rescueMode').RescueRunSummary | null;
  earnedCrossModeSeals: import('./features/rescueMode').CrossModeSealId[];
  matchSummary?: import('./features/matchSummary').MatchSummarySnapshot | null;
  fps: number;
  frameStats: FrameStats;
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
      | 'deflect'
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
      | 'veldris'
      | 'kohano'
      | 'enader'
      | 'takiiro'
      | 'centone'
      | 'pilera'
      | 'mscapetank'
      | 'lortencha'
      | 'support'
      | 'style'
      | 'wallCrash'
      | 'finisher'
      | 'expedition'
      | 'bestiary';
    label: string;
  } | null;
}
