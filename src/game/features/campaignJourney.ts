import type { CharacterId } from '../types';
import type { TriggerZoneDefinition } from './triggerZoneSpawner';
import { createSeededRng, expansionSeed } from './terrainGenerator';

export const CAMPAIGN_JOURNEY_RULES = Object.freeze({
  gateChance: 0.55,
  recoveryThreshold: 0.8,
  recoveryFraction: 0.2,
  restoreProtectionSeconds: 1,
});

export interface CheckpointMember {
  heroId: CharacterId;
  alive: boolean;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  cooldowns: { attack: number; e: number; q: number; dodge: number };
}

export interface CampaignGate {
  id: string;
  number: number;
  x: number;
  areaLeft: number;
  keeperKey: string;
  state: 'held' | 'dropped' | 'carried' | 'open';
  keyX: number;
}

export interface JourneyCheckpoint<Enemy = unknown> {
  gateId: string | null;
  x: number;
  members: CheckpointMember[];
  enemies: Enemy[];
  triggeredZones: string[];
  defeatedKeys: string[];
  openedGates: string[];
  summonCounters: [string, number][];
  completedVortexIds?: string[];
  defeatedCount: number;
}

export interface JourneyResume<Enemy = unknown> {
  checkpoint: JourneyCheckpoint<Enemy>;
  rewardedKeys: string[];
}

export interface CampaignJourneyHud {
  seed: number;
  checkpointGate: number | null;
  gateTotal: number;
  nextGate: number | null;
  keyState: CampaignGate['state'] | null;
}

/** Applied once when a new gate opens; dead members stay dead. */
export function recoverCheckpointMembers(members: readonly CheckpointMember[]): CheckpointMember[] {
  const seen = new Set<CharacterId>();
  return members.filter((member) => {
    if (seen.has(member.heroId)) return false;
    seen.add(member.heroId);
    return true;
  }).slice(0, 2).map((member) => {
    const recover = (current: number, maximum: number) => {
      const value = Math.max(0, Math.min(maximum, current));
      return value <= maximum * CAMPAIGN_JOURNEY_RULES.recoveryThreshold
        ? Math.min(maximum, value + maximum * CAMPAIGN_JOURNEY_RULES.recoveryFraction) : value;
    };
    const alive = member.alive && member.hp > 0;
    return {
      ...member, alive, hp: alive ? recover(member.hp, member.maxHp) : 0,
      energy: alive ? recover(member.energy, member.maxEnergy) : member.energy,
      cooldowns: { ...member.cooldowns },
    };
  });
}

export function campaignEnemyKey(zoneId: string, enemyIndex: number): string {
  return `${zoneId}:${enemyIndex}`;
}

/** Run-local state only. Save v2 and LAN payloads are deliberately unchanged. */
export class CampaignJourney<Enemy = unknown> {
  active = false;
  seed = 0;
  worldWidth = 0;
  gates: CampaignGate[] = [];
  checkpoint: JourneyCheckpoint<Enemy> | null = null;
  readonly defeatedKeys = new Set<string>();
  private readonly rewardedKeys = new Set<string>();
  private readonly summonCounters = new Map<string, number>();

  setup(seed: number, worldWidth: number, zones: readonly TriggerZoneDefinition[]): void {
    this.clear();
    this.active = true;
    this.seed = (seed >>> 0) || 1;
    this.worldWidth = worldWidth;
    const rng = createSeededRng(expansionSeed(this.seed, 'gates/' + zones[0]?.id));
    for (let index = 0; index < zones.length - 1; index++) {
      const zone = zones[index];
      // Some seeds have no gates; keeper drops never use a probability roll.
      if (rng() >= CAMPAIGN_JOURNEY_RULES.gateChance || zone.enemies.length === 0) continue;
      const x = zones[index + 1].triggerX - 140;
      const areaLeft = this.gates.at(-1)?.x ?? 0;
      this.gates.push({
        id: `${zone.id}:gate`, number: this.gates.length + 1, x, areaLeft,
        keeperKey: campaignEnemyKey(zone.id, Math.floor(rng() * zone.enemies.length)),
        state: 'held', keyX: x - 180,
      });
    }
  }

  get nextGate(): CampaignGate | undefined {
    return this.gates.find((gate) => gate.state !== 'open');
  }

  getHud(): CampaignJourneyHud | null {
    if (!this.active) return null;
    return {
      seed: this.seed, gateTotal: this.gates.length,
      checkpointGate: this.gates.find((gate) => gate.id === this.checkpoint?.gateId)?.number ?? null,
      nextGate: this.nextGate?.number ?? null, keyState: this.nextGate?.state ?? null,
    };
  }

  /** A full-height barrier also constrains dashes and teleport destinations. */
  constrainX(x: number, margin = 44): number {
    if (!this.active) return x;
    const right = this.nextGate?.x ?? this.worldWidth;
    return Math.max(margin, Math.min(right - margin, Number.isFinite(x) ? x : margin));
  }

  onEnemyKilled(key: string | undefined, x: number): boolean {
    if (!this.active || !key) return true;
    this.defeatedKeys.add(key);
    const gate = this.gates.find((candidate) => candidate.keeperKey === key && candidate.state !== 'open');
    if (gate?.state === 'held') {
      gate.state = 'dropped';
      gate.keyX = Math.max(gate.areaLeft + 110, Math.min(gate.x - 110, Number.isFinite(x) ? x : gate.x - 180));
    }
    if (this.rewardedKeys.has(key)) return false;
    this.rewardedKeys.add(key);
    return true;
  }

  nextSummonKey(parentKey: string): string {
    const counter = (this.summonCounters.get(parentKey) ?? 0) + 1;
    this.summonCounters.set(parentKey, counter);
    return `${parentKey}/summon/${counter}`;
  }

  collectKey(x: number, y: number, groundAt: (x: number) => number): CampaignGate | null {
    const gate = this.nextGate;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !gate || gate.state !== 'dropped' || Math.abs(x - gate.keyX) > 85
      || Math.abs(y - groundAt(gate.keyX)) > 105) return null;
    gate.state = 'carried';
    return gate;
  }

  openNearbyGate(x: number): CampaignGate | null {
    const gate = this.nextGate;
    if (!Number.isFinite(x) || !gate || gate.state !== 'carried' || Math.abs(x - gate.x) > 125) return null;
    gate.state = 'open';
    return gate;
  }

  saveCheckpoint(input: Pick<JourneyCheckpoint<Enemy>, 'x' | 'members' | 'enemies' | 'triggeredZones' | 'defeatedCount' | 'completedVortexIds'>,
    gateId: string | null): JourneyCheckpoint<Enemy> {
    if (this.checkpoint && (this.checkpoint.gateId === gateId
      || (gateId !== null && this.checkpoint.openedGates.includes(gateId)))) return structuredClone(this.checkpoint);
    if (gateId && !this.gates.some((gate) => gate.id === gateId && gate.state === 'open')) {
      throw new Error('Checkpoint requires an opened campaign gate');
    }
    const members = gateId ? recoverCheckpointMembers(input.members) : structuredClone(input.members);
    this.checkpoint = structuredClone({
      ...input, members, gateId,
      defeatedKeys: [...this.defeatedKeys],
      openedGates: this.gates.filter((gate) => gate.state === 'open').map((gate) => gate.id),
      summonCounters: [...this.summonCounters.entries()],
    });
    return structuredClone(this.checkpoint);
  }

  exportResume(): JourneyResume<Enemy> | null {
    return this.active && this.checkpoint
      ? { checkpoint: structuredClone(this.checkpoint), rewardedKeys: [...this.rewardedKeys] } : null;
  }

  restore(resume: JourneyResume<Enemy>): void {
    this.checkpoint = structuredClone(resume.checkpoint);
    this.defeatedKeys.clear();
    for (const key of this.checkpoint.defeatedKeys) this.defeatedKeys.add(key);
    this.rewardedKeys.clear();
    for (const key of resume.rewardedKeys) this.rewardedKeys.add(key);
    this.summonCounters.clear();
    for (const [key, counter] of this.checkpoint.summonCounters) this.summonCounters.set(key, counter);
    for (const gate of this.gates) {
      gate.state = this.checkpoint.openedGates.includes(gate.id) ? 'open' : 'held';
    }
  }

  clear(): void {
    this.active = false;
    this.seed = 0;
    this.worldWidth = 0;
    this.gates = [];
    this.checkpoint = null;
    this.defeatedKeys.clear();
    this.rewardedKeys.clear();
    this.summonCounters.clear();
  }
}
