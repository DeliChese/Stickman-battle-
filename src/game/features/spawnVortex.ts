import { Container, Graphics } from 'pixi.js';
import type { ExpansionMapNumber } from '../../types/mapExpansion';
import type { ArenaThemeId, EnemyArchetype } from '../types';
import { createSeededRng, expansionSeed } from './terrainGenerator';

export const SPAWN_VORTEX_RULES = Object.freeze({
  telegraphSec: 1.6,
  waveIntervalSec: 4.2,
  closingSec: 0.6,
  minDistFromCheckpointPx: 260,
  gateBufferPx: 160,
  emergeAiCooldownSec: 0.65,
  emergeSpecialCooldownSec: 1.6,
});

export interface VortexSpawnRequest {
  vortexId: string;
  waveNumber: number;
  spawnKey: string;
  archetype: EnemyArchetype;
  x: number;
  y: number;
  hpScale: number;
}

export interface SpawnVortexEntry {
  id: string;
  x: number;
  y: number;
  phase: 'dormant' | 'warning' | 'waiting_next_wave' | 'closing';
  timer: number;
  totalWaves: number;
  wavesRemaining: number;
  wavesSpawned: number;
  waveArchetypes: EnemyArchetype[][];
  hpScale: number;
  announced: boolean;
}

const CLASSIC_VORTEX_POOLS: Readonly<Record<ArenaThemeId, EnemyArchetype[]>> = {
  crimson_moon: ['striker', 'assassin', 'shield'],
  sakura_ruins: ['frost_hunter', 'trap_setter', 'assassin'],
  thunder_citadel: ['armor_breaker', 'pressure_sniper', 'striker'],
  obsidian_foundry: ['slag_guard', 'mutant_cocoon', 'berserker'],
  astral_void_spire: ['void_archer', 'pressure_sniper', 'sky_stalker'],
};

const EXPANSION_VORTEX_POOLS: Readonly<Record<ExpansionMapNumber, EnemyArchetype[]>> = {
  6: ['frost_hunter', 'trap_setter', 'slag_guard'],
  7: ['armor_breaker', 'mutant_cocoon', 'pressure_sniper'],
  8: ['pressure_sniper', 'mutant_cocoon', 'armor_breaker', 'void_lancer'],
  9: ['void_lancer', 'aegis_tactician', 'armor_breaker'],
  10: ['rift_stalker', 'mirage_weaver', 'pressure_sniper'],
  11: ['void_lancer', 'mirage_weaver', 'aegis_tactician'],
  12: ['rift_stalker', 'void_lancer', 'aegis_tactician', 'mirage_weaver'],
};

function pickSafeVortexX(
  preferredX: number,
  minX: number,
  maxX: number,
  avoidX: number,
  resolveSafeX?: (x: number) => number
): number {
  const lo = Math.min(minX, maxX);
  const hi = Math.max(minX, maxX);
  let x = Math.max(lo, Math.min(hi, preferredX));
  if (Math.abs(x - avoidX) < SPAWN_VORTEX_RULES.minDistFromCheckpointPx) {
    const rightCandidate = Math.min(hi, avoidX + SPAWN_VORTEX_RULES.minDistFromCheckpointPx);
    const leftCandidate = Math.max(lo, avoidX - SPAWN_VORTEX_RULES.minDistFromCheckpointPx);
    x = Math.abs(rightCandidate - avoidX) >= Math.abs(leftCandidate - avoidX) ? rightCandidate : leftCandidate;
  }
  if (resolveSafeX) {
    x = Math.max(lo, Math.min(hi, resolveSafeX(x)));
  }
  return Math.round(x);
}

/**
 * Finite, indestructible Spawn Vortex controller.
 * Pure dt-driven simulation (zero setTimeout) so reset, victory and checkpoint
 * restore can cancel pending spawns deterministically without stray callbacks.
 */
export class SpawnVortexController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly active: SpawnVortexEntry[] = [];
  private readonly completedIds = new Set<string>();

  constructor() {
    this.container.addChild(this.gfx);
    this.container.eventMode = 'none';
  }

  public setupClassicCampaignStage(params: {
    mapId: ArenaThemeId;
    stage: number;
    seed: number;
    arenaLeft: number;
    arenaRight: number;
    groundY: number;
    playerX: number;
    resolveSafeX?: (x: number) => number;
  }): void {
    this.clear();
    const isBossStage = params.stage === 15;
    const isNormalVortexStage =
      params.stage === 4 || params.stage === 7 || params.stage === 11 || params.stage === 13;
    if (!isBossStage && !isNormalVortexStage) return;

    const vortexId = `classic:${params.mapId}:s${params.stage}`;
    const rng = createSeededRng(expansionSeed(params.seed, `vortex/${vortexId}`));
    const pool = CLASSIC_VORTEX_POOLS[params.mapId];
    const totalWaves = isBossStage || params.stage >= 11 ? 2 : 1;
    const waveArchetypes: EnemyArchetype[][] = [];
    for (let w = 0; w < totalWaves; w++) {
      const count = isBossStage ? 1 : w === 0 && rng() < 0.45 ? 2 : 1;
      const list: EnemyArchetype[] = [];
      for (let i = 0; i < count; i++) {
        list.push(pool[Math.floor(rng() * pool.length)]);
      }
      waveArchetypes.push(list);
    }

    const minX = params.arenaLeft + 180;
    const maxX = params.arenaRight - 180;
    const side = rng() < 0.5 ? 1 : -1;
    const rawX = params.playerX + side * (360 + Math.round(rng() * 180));
    const x = pickSafeVortexX(rawX, minX, maxX, params.playerX, params.resolveSafeX);
    const mapIdx = ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].indexOf(params.mapId);
    const hpScale = Math.round(((1 + Math.max(0, mapIdx) * 0.24) * (1 + (params.stage - 1) * 0.06)) * 100) / 100;

    this.active.push({
      id: vortexId,
      x,
      y: params.groundY,
      phase: 'dormant',
      timer: isBossStage ? 7.5 : 4.0,
      totalWaves,
      wavesRemaining: totalWaves,
      wavesSpawned: 0,
      waveArchetypes,
      hpScale,
      announced: false,
    });
  }

  public tryScheduleExpansionZoneVortex(params: {
    zoneId: string;
    zoneIndex: number;
    mapNumber: ExpansionMapNumber;
    stage: number;
    seed: number;
    areaLeft: number;
    areaRight: number;
    groundY: number;
    checkpointX: number;
    playerX: number;
  }): boolean {
    const vortexId = `exp:${params.zoneId}`;
    if (this.completedIds.has(vortexId) || this.active.some((v) => v.id === vortexId)) {
      return false;
    }

    const rng = createSeededRng(expansionSeed(params.seed, `vortex/${vortexId}`));
    const isBossZone = params.stage === 20 && params.zoneIndex === 3;
    const isNormalCandidate = params.zoneIndex === 1 || params.zoneIndex === 2;
    if (!isBossZone && (!isNormalCandidate || rng() >= 0.5)) {
      return false;
    }

    const pool = EXPANSION_VORTEX_POOLS[params.mapNumber];
    const totalWaves = isBossZone || rng() < 0.4 ? 2 : 1;
    const waveArchetypes: EnemyArchetype[][] = [];
    for (let w = 0; w < totalWaves; w++) {
      const count = isBossZone ? 1 : w === 0 && totalWaves === 1 && rng() < 0.5 ? 2 : 1;
      const list: EnemyArchetype[] = [];
      for (let i = 0; i < count; i++) {
        list.push(pool[Math.floor(rng() * pool.length)]);
      }
      waveArchetypes.push(list);
    }

    const minX = params.areaLeft + 180;
    const maxX = Math.max(minX, params.areaRight - SPAWN_VORTEX_RULES.gateBufferPx);
    const rawSpan = Math.max(0, maxX - minX);
    const preferredX = minX + Math.round(rawSpan * (0.42 + rng() * 0.42));
    const avoidX = params.checkpointX;
    let x = pickSafeVortexX(preferredX, minX, maxX, avoidX);
    if (Math.abs(x - avoidX) < SPAWN_VORTEX_RULES.minDistFromCheckpointPx) {
      const tightLo = params.areaLeft + 140;
      const tightHi = Math.max(tightLo, params.areaRight - 140);
      x = Math.abs(tightHi - avoidX) >= Math.abs(tightLo - avoidX) ? tightHi : tightLo;
    }
    const hpScale = Math.round((1 + (params.mapNumber - 5) * 0.14 + (params.stage - 1) * 0.04) * 100) / 100;

    this.active.push({
      id: vortexId,
      x: Math.round(x),
      y: params.groundY,
      phase: 'dormant',
      timer: isBossZone ? 6.5 : 3.2,
      totalWaves,
      wavesRemaining: totalWaves,
      wavesSpawned: 0,
      waveArchetypes,
      hpScale,
      announced: false,
    });
    return true;
  }

  public update(
    dt: number,
    clock: number,
    draw: boolean,
    onSpawnEnemy: (spec: VortexSpawnRequest) => void,
    onAnnounce?: (x: number, y: number, text: string) => void
  ): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const v = this.active[i];
      v.timer -= dt;

      if (v.phase === 'dormant' || v.phase === 'waiting_next_wave') {
        if (v.timer <= 0) {
          v.phase = 'warning';
          v.timer = SPAWN_VORTEX_RULES.telegraphSec;
          v.announced = true;
          onAnnounce?.(v.x, v.y - 132, 'VÒNG XOÁY SINH QUÁI!');
        }
      } else if (v.phase === 'warning') {
        if (!v.announced) {
          v.announced = true;
          onAnnounce?.(v.x, v.y - 132, 'VÒNG XOÁY SINH QUÁI!');
        }
        if (v.timer <= 0) {
          const waveIdx = v.wavesSpawned;
          const archetypes = v.waveArchetypes[waveIdx] ?? [];
          archetypes.forEach((archetype, idx) => {
            const offset = (idx - (archetypes.length - 1) * 0.5) * 58;
            onSpawnEnemy({
              vortexId: v.id,
              waveNumber: waveIdx + 1,
              spawnKey: `vortex:${v.id}:${waveIdx + 1}:${idx}`,
              archetype,
              x: v.x + offset,
              y: v.y,
              hpScale: v.hpScale,
            });
          });
          v.wavesSpawned++;
          v.wavesRemaining = Math.max(0, v.totalWaves - v.wavesSpawned);
          if (v.wavesRemaining > 0) {
            v.phase = 'waiting_next_wave';
            v.timer = SPAWN_VORTEX_RULES.waveIntervalSec;
          } else {
            v.phase = 'closing';
            v.timer = SPAWN_VORTEX_RULES.closingSec;
          }
        }
      } else if (v.phase === 'closing') {
        if (v.timer <= 0) {
          this.completedIds.add(v.id);
          this.active.splice(i, 1);
        }
      }
    }

    if (draw) this.render(clock);
  }

  public hasPendingSpawns(): boolean {
    return this.active.some((v) => v.wavesRemaining > 0);
  }

  public getActiveVortexes(): ReadonlyArray<Readonly<SpawnVortexEntry>> {
    return this.active;
  }

  public exportCompletedIds(): string[] {
    return [...this.completedIds];
  }

  public restoreCompletedIds(ids: readonly string[]): void {
    this.completedIds.clear();
    for (const id of ids) this.completedIds.add(id);
  }

  public clear(): void {
    this.active.length = 0;
    this.completedIds.clear();
    this.gfx.clear();
  }

  private render(clock: number): void {
    const g = this.gfx;
    g.clear();
    for (const v of this.active) {
      if (v.phase === 'dormant') continue;
      const isWarning = v.phase === 'warning';
      const isClosing = v.phase === 'closing';
      const scale = isClosing
        ? Math.max(0.05, v.timer / SPAWN_VORTEX_RULES.closingSec)
        : isWarning
        ? 0.5 + 0.5 * (1 - Math.max(0, v.timer) / SPAWN_VORTEX_RULES.telegraphSec)
        : 0.65;
      const cy = v.y - 68;
      const rx = 44 * scale;
      const ry = 66 * scale;
      const spin = clock * (isWarning ? 7.5 : 4.2);

      // Dark core + outer neon violet/cyan rings
      g.ellipse(v.x, cy, rx * 0.72, ry * 0.72).fill({ color: 0x1e1b4b, alpha: isWarning ? 0.78 : 0.45 });
      g.ellipse(v.x, cy, rx, ry).stroke({ width: isWarning ? 4.5 : 3, color: 0xa855f7, alpha: isWarning ? 0.92 : 0.55 });
      g.ellipse(v.x, cy, rx * 0.64, ry * 0.64).stroke({ width: 2.5, color: 0x38bdf8, alpha: 0.85 });

      // Rotating spiral arcs signaling active indestructible vortex
      for (let k = 0; k < 3; k++) {
        const a = spin + (k * Math.PI * 2) / 3;
        const px = v.x + Math.cos(a) * rx * 0.86;
        const py = cy + Math.sin(a) * ry * 0.86;
        g.circle(px, py, (isWarning ? 5 : 3.5) * scale).fill({ color: k % 2 === 0 ? 0xc084fc : 0x7dd3fc, alpha: 0.95 });
      }

      // Ground anchor glow
      g.ellipse(v.x, v.y - 2, rx * 1.25, 10 * scale).fill({ color: 0x9333ea, alpha: isWarning ? 0.36 : 0.18 });

      // Finite remaining-wave pips above vortex
      for (let w = 0; w < v.totalWaves; w++) {
        const px = v.x + (w - (v.totalWaves - 1) * 0.5) * 16;
        const py = cy - ry - 18;
        const activePip = w < v.wavesRemaining;
        g.circle(px, py, 4.5).fill({ color: activePip ? 0x38bdf8 : 0x334155, alpha: activePip ? 0.96 : 0.5 });
      }
    }
  }
}
