import type { CharacterId } from '../types';

export type CoopModeId = 'campaign' | 'expansion' | 'expedition' | 'survival' | 'boss_rush';
export type CoopTransportKind = 'ws' | 'bc' | 'webrtc' | 'offline';

export interface CoopPlayerProfile {
  name: string;
  heroId: CharacterId;
  heroLevel: number;
  circuitPoints: number;
  loadoutSummary?: string;
}

export interface CoopOnlinePlayer {
  clientId: string;
  name: string;
  heroId: CharacterId;
  heroLevel: number;
  circuitPoints: number;
  status: 'idle' | 'in_party';
  partyId: string | null;
}

export interface CoopPartyMember {
  clientId: string;
  role: 'host' | 'guest';
  name: string;
  heroId: CharacterId;
  heroLevel: number;
  circuitPoints: number;
  ready: boolean;
  loadoutSummary?: string;
}

export interface CoopPartyConfig {
  mode: CoopModeId;
  mapId: string;
  stage: number;
  difficulty: 'NORMAL' | 'HARDCORE';
}

export interface CoopPartyView {
  id: string;
  host: CoopPartyMember;
  guest: CoopPartyMember | null;
  config: CoopPartyConfig;
  phase: 'forming' | 'ready' | 'launched';
  lastLaunchId: string | null;
}

export interface CoopInviteView {
  inviteId: string;
  fromClientId: string;
  fromName: string;
  fromHeroId: CharacterId;
  fromCircuitPoints: number;
  createdAt: number;
}

export interface CoopLaunchPayload {
  partyId: string;
  sessionId: string;
  seed: number;
  config: CoopPartyConfig;
  host: CoopPartyMember;
  guest: CoopPartyMember;
}

export interface CoopNetworkInfo {
  lanIps: string[];
  port: number;
  onlineCount: number;
  openPartyCount: number;
}

export interface CoopHitReport {
  attackSlowSec?: number;
  gearSlowSec?: number;
  enemyId: number;
  dmg: number;
  guardDmg: number;
  knockbackX: number;
  knockbackY: number;
  label?: string;
  color?: number;
  crit?: boolean;
}

export interface CoopActorNetState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: string;
  stateTime: number;
  hp: number;
  maxHp: number;
  shield: number;
  downed: boolean;
  bleedoutLeft: number;
  revivingPartner: boolean;
  reviveProgress: number;
  flash: boolean;
}

export interface CoopEnemyNetState {
  id: number;
  archetype: string;
  name: string;
  isBoss: boolean;
  scale: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: string;
  stateTime: number;
  hp: number;
  maxHp: number;
  guardHp: number;
  maxGuardHp: number;
  flash: boolean;
  telegraph: number;
  palette: { primary: number; secondary: number; accent: number; eye: number };
  eliteKind?: string | null;
}

export interface CoopGuestStatePacket {
  sessionId: string;
  seq: number;
  actor: CoopActorNetState;
  hits: CoopHitReport[];
}

export interface CoopHostSnapshotPacket {
  sessionId: string;
  seq: number;
  phase: 'playing' | 'victory' | 'gameover';
  wave: number;
  host: CoopActorNetState;
  guestAuth: {
    hp: number;
    maxHp: number;
    downed: boolean;
    bleedoutLeft: number;
    reviveProgress: number;
    flash: boolean;
    knockbackVx?: number;
    knockbackVy?: number;
  };
  enemies: CoopEnemyNetState[];
  hazardAlert?: { label: string; color: string } | null;
}

export interface CoopCombatEndPacket {
  sessionId: string;
  outcome: 'victory' | 'defeat';
  soulsEarned: number;
  emeraldsEarned?: number;
  bonusText: string;
}

export interface CoopHudSnapshot {
  active: boolean;
  role: 'host' | 'guest';
  sessionId: string;
  partnerName: string;
  partnerHeroId: CharacterId;
  partnerHp: number;
  partnerMaxHp: number;
  partnerDowned: boolean;
  partnerBleedoutLeft: number;
  selfDowned: boolean;
  selfBleedoutLeft: number;
  reviveProgress: number;
  revivingPartner: boolean;
  beingRevived: boolean;
  scaleLabel: string;
  disconnected: boolean;
}

export const DEFAULT_COOP_CONFIG: CoopPartyConfig = Object.freeze({
  mode: 'campaign',
  mapId: 'crimson_moon',
  stage: 1,
  difficulty: 'NORMAL',
});
