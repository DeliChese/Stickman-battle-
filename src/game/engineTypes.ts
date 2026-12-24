import { AttackSpec } from './attacks';
import { PIXELS_PER_METER } from './arena';
import { FighterRenderer } from './fighterRenderer';
import {
  BonePose,
  CharacterId,
  DeathStyle,
  DodgeStyle,
  EnemyArchetype,
  FighterPalette,
  FighterState,
  SkeletonJoints,
  TelegraphKind,
  Vec2,
} from './types';

export const GRAVITY = 1720;
export const JUMP_VELOCITY = -690;
export const DODGE_SPEED = 740;
export const MIN_AIR_Y = 95;
export const ARENA_CENTER_X = 2500; // 50m dead center of the 100m arena!
export const LOBBY_PLAYER_X = 2370;
export const LOBBY_DUMMY_X = 2640;
export const LOBBY_CAM_X = 2515;
export const CHIND_E_RANGE_PX = 11.5 * PIXELS_PER_METER; // 11.5 meters = 575px!

export const ENEMY_STRIKER_PALETTE: FighterPalette = {
  core: 0x0d0914,
  outline: 0xf43f5e,
  glow: 0xe11d48,
  slashOuter: 0x9f1239,
  slashMid: 0xfb7185,
  slashCore: 0xffe4e6,
  eye: 0xfda4af,
  aura: 0xf43f5e,
  bladeEdge: 0xfda4af,
  bladeHilt: 0x4c0519,
};

export const ENEMY_ASSASSIN_PALETTE: FighterPalette = {
  core: 0x0a0918,
  outline: 0xa855f7,
  glow: 0x9333ea,
  slashOuter: 0x6b21a8,
  slashMid: 0xc084fc,
  slashCore: 0xf3e8ff,
  eye: 0xe9d5ff,
  aura: 0xa855f7,
  bladeEdge: 0xe9d5ff,
  bladeHilt: 0x3b0764,
};

export const BOSS_PALETTE: FighterPalette = {
  core: 0x18070c,
  outline: 0xff2a4b,
  glow: 0xff1744,
  slashOuter: 0x991b1b,
  slashMid: 0xff6b2b,
  slashCore: 0xfef08a,
  eye: 0xfef08a,
  aura: 0xff2a4b,
  bladeEdge: 0xfef08a,
  bladeHilt: 0x450a0a,
};

export const DUMMY_PALETTE: FighterPalette = {
  core: 0x101522,
  outline: 0x94a3b8,
  glow: 0x64748b,
  slashOuter: 0x475569,
  slashMid: 0x94a3b8,
  slashCore: 0xf1f5f9,
  eye: 0x38bdf8,
  aura: 0x64748b,
  bladeEdge: 0xe2e8f0,
  bladeHilt: 0x1e293b,
};

export interface FlyingSword {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  phase: 'summon' | 'launch';
  launchDelay: number;
  timer: number;
  orbitAngle: number;
  orbitRadius: number;
  hitIds: Set<number>;
  trail: Vec2[];
  life: number;
}

export interface ThrownDagger {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  traveled: number;
  maxDist: number;
  trail: Vec2[];
}

export interface TriangleDagger {
  id: number;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  index: number;
}

export interface RevolverBullet {
  origin?: Vec2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  isCrit: boolean;
  isVenom: boolean;
  life: number;
  trail: Vec2[];
}

export interface TossedCoin {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spinAngle: number;
  spinSpeed: number;
  life: number;
  maxLife: number;
  lobbyAutoShoot?: boolean;
}

export interface SakuraPetal {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  swayPhase: number;
}

export interface FireWave {
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  hitIds: Set<number>;
}

export interface MagicPouch {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  damage: number;
  life: number;
  trail: Vec2[];
}

export interface StormStrike {
  id: number;
  x: number;
  phase: 'telegraph' | 'strike';
  timer: number;
  telegraphDuration: number;
  strikeDuration: number;
  hitIds: Set<number>;
}

export interface Fighter {
  /** Stable run-local identity for checkpoint rewards and key keepers. */
  campaignSpawnKey?: string;
  frostStacks?: number;
  frostStackDecayTimer?: number;
  freezeTimer?: number;
  freezeImmuneTimer?: number;
  sniperAimX?: number;
  sniperAimY?: number;
  mutantForm?: 'cocoon' | 'predator';
  boeshokoCharge?: number;
  shockTimer?: number;
  shockTickAcc?: number;
  shockDps?: number;
  id: number;
  isPlayer: boolean;
  isBoss: boolean;
  isDummy: boolean;
  isEliteCommander?: boolean;
  eliteContractId?: import('./features/eliteBattle').EliteContractId;
  eliteTier?: import('./features/eliteBattle').EliteTier;
  phaseCalloutTriggered?: boolean;
  archetype: EnemyArchetype;
  specialCooldown: number;
  phase2Announced: boolean;
  landSquash: number;
  stance: CharacterId;
  hasDualKatanas: boolean;
  hasSingleDagger: boolean;
  hasLongsword: boolean;
  hasRevolver: boolean;
  hasMagicStaff: boolean;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  dodgeDir: 1 | -1;
  dodgeStyle?: DodgeStyle;
  deathStyle?: DeathStyle;
  scale: number;
  hp: number;
  maxHp: number;
  revivalBlocked?: boolean;
  immortalTimer?: number;
  armor: number;
  magicArmor: number;
  guardHp: number;
  maxGuardHp: number;
  guardRegenDelay: number;
  blockCooldown: number;
  staggerTimer: number; // PHÁ THẾ vulnerability window (+35% damage taken!)
  stunTimer: number;
  impaleTimer: number;
  slowTimer: number; // 40% movement slow (Aether E / Boss stun fallback)
  attackSlowTimer?: number; // Gear: -15% attack speed, bosses -7.5%; no stacking
  electrifiedTimer: number; // Numb attack slowdown +0.3s/strike (Aether Q)
  // Takayo E debuffs (-20% ATK any type for 10s + +5% Physical Damage taken for 10s!)
  atkDebuffTimer: number;
  defDebuffTimer: number;
  physVulnTimer: number;
  // ChinD 7★ 12-Stack Blood Suture Rupture: -30% Combat Capability (ATK + Move/Atk Speed) for 24s!
  combatWeakenTimer: number;
  // Huyiyang Q Burn DoT (sparks falling from fireworks!)
  burnTimer: number;
  burnTickAcc: number;
  burnDps: number;
  burnOwner?: CharacterId;
  poisonOwner?: CharacterId;
  achikoBleed?: { remaining: number; dps: number; tick: number };
  aodawaLeap?: { from: Vec2; to: Vec2; range: number; blocked: boolean; trackAim: boolean };
  aodawaSlamSlow?: number;
  bossControlSlowTimer?: number;
  combatResolveTimer?: number;
  combatResolveCooldown?: number;
  legendaryCooldown?: number;
  legendaryCast?: import('./heroes/legendaryArts').ArtZone;
  legendaryAimAngle?: number;
  legendaryComboStep?: number;
  legendaryComboResetTimer?: number;
  ruanguangFCooldown?: number;
  ruanguangFState?: 'leap' | 'diving' | null;
  ruanguangFTimeout?: boolean;
  ruanguangFTimer?: number;
  ruanguangFDiveFrom?: Vec2;
  ruanguangFDiveTarget?: Vec2;
  ruanguangFHintTimer?: number;
  onuAmmo?: number;
  onuReloadTimer?: number;
  legendaryQPending?: {
    id: 'onukatome' | 'mogolle' | 'shurunji';
    timer: number;
    aimX: number;
    aimY: number;
    preMarkedIds: number[];
    qHitIds?: number[];
    stage: number;
  };
  eclipsePinTimer?: number;
  astralBlazeTimer?: number;
  shurunjiStealthed?: boolean;
  aodawaWeaken?: number;
  aodawaLaunched?: boolean;
  aodawaColumnsLeft?: number;
  aodawaNextPlacementAt?: number;
  takayoRemoteRobot?: boolean;
  denraiStealthed?: boolean;
  denraiHighNoonPoint?: Vec2;
  takayoRocketAngle?: number;
  // Escalating Venom Poison (Denrai Coin Ricochet)
  poisonTimer: number;
  poisonTickAcc: number;
  poisonTickCount: number;
  // Domino pile-up hits when thrown by ChinD [R] / Takayo [E]
  thrownHitIds: Set<number>;
  state: FighterState;
  stateTime: number;
  stateDuration: number;
  animClock: number;
  pose: BonePose;
  joints: SkeletonJoints;
  palette: FighterPalette;
  renderer: FighterRenderer;
  currentAttack: AttackSpec | null;
  attackSpeedScale: number;
  hitTargets: Set<number>;
  slashSpawned: boolean;
  plungeImpacted: boolean;
  roninSwordsSummoned: boolean;
  roninSlamTriggered: boolean;
  alkoneDaggerThrown: boolean;
  denraiShotFired: boolean;
  denraiCoinTossed: boolean;
  denraiHighNoonShotsFired: number;
  aetherPouchThrown: boolean;
  aetherStaffSlammed: boolean;
  bufferedAttack: boolean;
  bufferedAttackFacing?: 1 | -1;
  airComboUsed: boolean;
  airSkillUsed: boolean;
  invincibleTimer: number;
  flashTimer: number;
  afterimageTimer: number;
  bladeTrailR: Vec2[];
  bladeTrailL: Vec2[];
  scarfNodes: Vec2[];
  // Enemy AI, Dodge & Block
  aiCooldown: number;
  aiStrafeDir: number;
  aiStrafeTimer: number;
  telegraphTimer: number;
  telegraphMax: number;
  telegraphKind: TelegraphKind;
  comboFollowupLeft: number;
  pendingEnemyAttack: AttackSpec | null;
  enemyDodgeCooldown: number;
  enemyDodgeChance: number;
  enemyBlockChance: number;
  consecutiveHitsTaken: number;
  deathFadeTimer: number;
  perfectDodgedThisAttack: boolean;
  killed: boolean;
  aiAnimTimer: number;
  dropThroughTimer: number;
  aiJumpCooldown: number;
  // Flying Enemy AI (sky_stalker)
  flyPhase?: 'chase' | 'telegraph' | 'dive' | 'recover';
  flyTimer?: number;
  flyCooldown?: number;
  flyLockX?: number;
  flyLockY?: number;
  flyDiveVx?: number;
  flyDiveVy?: number;
  flyFlankSide?: 1 | -1;
}
