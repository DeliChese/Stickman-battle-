import type { SonLamFx, SonLamShotPath } from '../heroes/sonLam';
import { ArenaThemeId, CharacterId, FighterState, Vec2 } from '../types';
import type { ExpansionMapId } from '../../types/mapExpansion';
import { HeroLoadout } from './gearTypes';
import type { CircuitNodeId } from './heroCircuitGrid';

export type PvpSlot = 'p1' | 'p2';
export type PvpTeamMode = '1v1' | '2v2';
export type PvpBanMode = 0 | 2;
export type PvpDraftStage = 'ban' | 'pick';
export type PvpMapId = ArenaThemeId | ExpansionMapId;
export type PvpMapSelection = PvpMapId | 'random';
export const PVP_SLOT_COLORS = { p1: '#67e8f9', p2: '#fda4af' } as const;
export const PVP_START_HALF_SPACING_PX = 1100; // 2200px (44m) apart at round start
export const PVP_MAX_BANS = 2;
export type PvpRoomPhase = 'waiting' | 'draft' | 'reveal' | 'playing';
export type PvpTransportKind = 'ws' | 'broadcast' | 'webrtc' | 'disconnected';
// Only the selected build travels with the pick. Never import it into inventory.
export type PvpLoadout = HeroLoadout & { heroLevel?: number; circuitNodes?: CircuitNodeId[] };

export interface PvpOpenRoomInfo {
  roomId: string;
  hostName: string;
  arenaTheme: PvpMapSelection;
  bestOf: 1 | 3 | 5;
  teamMode?: PvpTeamMode;
  maxBans?: PvpBanMode;
  createdAt: number;
}

export interface PvpNetworkInfo {
  lanIps: string[];
  port: number;
  openRooms: PvpOpenRoomInfo[];
}

export interface PvpRoomView {
  roomId: string;
  phase: PvpRoomPhase;
  arenaTheme: PvpMapSelection;
  bestOf: 1 | 3 | 5;
  teamMode?: PvpTeamMode;
  maxBans?: PvpBanMode;
  draftStage?: PvpDraftStage;
  bannedHeroes?: CharacterId[];
  draftSecondsLeft: number;
  mySlot: PvpSlot;
  me: {
    name: string;
    heroId: CharacterId;
    partnerHeroId?: CharacterId | null;
    bannedHeroId?: CharacterId | null;
    banLocked?: boolean;
    locked: boolean;
    connected: boolean;
  } | null;
  opponent: {
    name: string;
    /** Strictly NULL during 'waiting' and 'draft' (Server-Enforced Blind Pick!) */
    heroId: CharacterId | null;
    /** Strictly NULL during 'waiting' and 'draft' (Server-Enforced Blind Pick!) */
    partnerHeroId?: CharacterId | null;
    bannedHeroId?: CharacterId | null;
    banLocked?: boolean;
    hasPicked: boolean;
    locked: boolean;
    connected: boolean;
  } | null;
}

export interface PvpMatchStartPayload {
  matchId: string;
  roomId: string;
  arenaTheme: PvpMapId;
  bestOf: 1 | 3 | 5;
  teamMode?: PvpTeamMode;
  bannedHeroes?: CharacterId[];
  mySlot: PvpSlot;
  p1: {
    name: string;
    heroId: CharacterId;
    partnerHeroId?: CharacterId | null;
    loadout: PvpLoadout | null;
  };
  p2: {
    name: string;
    heroId: CharacterId;
    partnerHeroId?: CharacterId | null;
    loadout: PvpLoadout | null;
  };
}

export interface PvpHeroVisualMeta {
  chindAberration?: boolean;
  chindSwordMode?: boolean;
  takayoRobot?: boolean;
  takayoRocketAngle?: number;
  aetherStorm?: boolean;
  alkoneBloodRage?: boolean;
  denraiStealth?: boolean;
  juraenForm?: 'lance' | 'cannon';
  juraenHasLance?: boolean;
  tfuneonStance?: 'melee' | 'ranged';
  tfuneonFortifying?: boolean;
  kenseiParry?: boolean;
  kenseiDomain?: boolean;
  zhimingDrunk?: boolean;
  enaderCityActive?: boolean;
  enaderStealth?: boolean;
  enaderSniper?: boolean;
  enaderAimAngle?: number;
  kohanoUlt?: boolean;
  boeshokoCharged?: boolean;
  kohanoSilence?: boolean;
  kohanoSilenceRemaining?: number;
  takiiroSpatial?: boolean;
  takiiroPulling?: boolean;
  takiiroUlt?: boolean;
  centoneOverdrive?: boolean;
  centoneAimAngle?: number;
  statusTag?: string | null;
}

export type PvpLiveFxItem =
  | { k: 'sonLam'; effect: SonLamFx }
  | { k: 'tornado'; x: number; y: number; r: number }
  | { k: 'cyclone'; x: number; y: number; f: 1 | -1; r: number }
  | { k: 'dragon'; pts: number[]; prog: number }
  | { k: 'drawPath'; pts: number[]; c: number }
  | { k: 'flame'; x: number; y: number; a: number; len: number; emp: boolean }
  | { k: 'sword'; x: number; y: number; a: number }
  | { k: 'fwave'; x: number; y: number; f: 1 | -1; r: number; c: number }
  | { k: 'dagger'; x: number; y: number }
  | { k: 'bullet'; x: number; y: number; c: number; r: number }
  | { k: 'coin'; x: number; y: number }
  | { k: 'chain'; x1: number; y1: number; x2: number; y2: number; c: number; w: number; jag?: boolean }
  | { k: 'petal'; x: number; y: number }
  | { k: 'bolt'; x: number; strike: boolean }
  | { k: 'puppet'; x: number; y: number; ox: number; oy: number; stg: boolean }
  | { k: 'spear'; x: number; y: number; a: number }
  | { k: 'shark'; x: number; y: number; f: 1 | -1 }
  | { k: 'clone'; x: number; y: number; f: 1 | -1 }
  | { k: 'domain'; x: number; y: number; r: number; c: number; clock?: boolean }
  | { k: 'enaderNpc'; id: number; x: number; y: number; f: 1 | -1; hp: number; maxHp: number; mv: boolean; fl: boolean }
  | { k: 'enaderBullet'; x: number; y: number; vx: number; vy: number; crit: boolean }
  | { k: 'enaderLaser'; x1: number; y1: number; x2: number; y2: number; locked: boolean }
  | { k: 'enaderTrail'; x1: number; y1: number; x2: number; y2: number; a: number }
  | { k: 'kohanoLockRing'; x: number; y: number; r: number }
  | { k: 'kohanoAfterimage'; x: number; y: number; f: 1 | -1; c: number }
  | { k: 'takiiroBeam'; x: number; y: number; vx: number; vy: number }
  | { k: 'takiiroPull'; x1: number; y1: number; x2: number; y2: number; warn: boolean }
  | { k: 'takiiroSphere'; x: number; y: number; r: number; parry: boolean }
  | { k: 'takiiroMeteor'; zx: number; zy: number; zr: number; mx: number; my: number; imp: boolean };

export interface PvpStatePacket {
  type: 'pvp_state';
  seq: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  scale: number;
  state: FighterState;
  stateTime: number;
  stateDuration: number;
  dodgeDir?: 1 | -1;
  dodgeStyle?: import('../types').DodgeStyle;
  deathStyle?: import('../types').DeathStyle;
  hp: number;
  maxHp: number;
  shield: number;
  energy: number;
  invincible: boolean;
  stunTimer: number;
  slowTimer: number;
  attackSlowTimer?: number;
  flashTimer: number;
  meta?: PvpHeroVisualMeta;
  fx?: PvpLiveFxItem[];
  domainSlow?: number;
  domainColor?: number;
}

export interface PvpActionPacket {
  type: 'pvp_action';
  heroId: CharacterId;
  state: FighterState;
  duration: number;
  x: number;
  y: number;
  facing: 1 | -1;
  aimX: number;
  aimY: number;
  heavy: boolean;
  /** Optional exact curve/stroke coordinates for ZhiMing Q dragon path or Mujinkafu Q slash web */
  pathPts?: number[];
  strokesPts?: number[][];
}

export interface PvpHitPacket {
  moutteLockedHit?: boolean;
  aodawaTrueDamage?: number;
  shots?: Array<{ path: SonLamShotPath; damage: number }>;
  piercingArrow?: boolean;
  achikoBleed?: { seconds: number; dps: number };
  type: 'pvp_hit';
  dmg: number;
  heavy: boolean;
  isCrit: boolean;
  isPhysical: boolean;
  dir: 1 | -1;
  kbX: number;
  kbY: number;
  stunSec: number;
  freezeSec?: number;
  slowSec: number;
  attackSlowSec?: number;
  burnDps: number;
  burnSec: number;
  shockSec?: number;
  shockDps?: number;
  poisonSec: number;
  atkDebuffSec: number;
  physVulnSec: number;
  combatWeakenSec: number;
  aodawaImpact?: 'slam' | 'ridge';
  denraiHighNoonPoint?: Vec2;
  tag?: string;
}

export interface PvpVfxPacket {
  type: 'pvp_vfx';
  kind: 'slash' | 'aura' | 'beam' | 'explosion' | 'dodge' | 'callout';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  color: number;
  coreColor?: number;
  radius?: number;
  startAngle?: number;
  endAngle?: number;
  style?: 'arc' | 'pierce' | 'dive' | 'ultimate';
  vfxScale?: number;
  dir?: 1 | -1;
  heavy?: boolean;
  text?: string;
}

export interface PvpEvadePacket {
  type: 'pvp_evade';
  x: number;
  y: number;
  perfect: boolean;
}

export interface PvpParryPacket {
  type: 'pvp_parry';
  x: number;
  y: number;
  counterDmg: number;
}

export interface PvpReflectPacket {
  type: 'pvp_reflect';
  dmg: number;
  x: number;
  y: number;
}

export interface PvpKoPacket {
  type: 'pvp_ko';
  loserSlot: PvpSlot;
  roundNumber: number;
}

export interface PvpRoundSyncPacket {
  type: 'pvp_round_sync';
  action: 'round_end' | 'next_round' | 'match_end';
  p1Rounds: number;
  p2Rounds: number;
  roundNumber: number;
  winnerSlot?: PvpSlot;
  banner: string;
}

export type PvpCombatPacket =
  | PvpStatePacket
  | PvpActionPacket
  | PvpHitPacket
  | PvpVfxPacket
  | PvpEvadePacket
  | PvpParryPacket
  | PvpReflectPacket
  | PvpKoPacket
  | PvpRoundSyncPacket;
