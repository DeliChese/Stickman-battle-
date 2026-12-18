import { Container, Graphics } from 'pixi.js';
import { createSeededRng } from './terrainGenerator';
import { aodawaBlocksBlink, aodawaGroundProfile, aodawaStoneHeight, type AodawaStoneStep } from '../heroes/aodawa';

/**
 * Character visual stance width reference (~66px).
 * Floating rocks span ~1.55x to ~4.0x character width (105px .. 264px).
 */
export const HERO_REF_WIDTH = 66;
export const VOID_ROCK_MIN_WIDTH = Math.round(HERO_REF_WIDTH * 1.58); // 104px (~1.6x hero)
export const VOID_ROCK_MAX_WIDTH = Math.round(HERO_REF_WIDTH * 4.0); // 264px (4.0x hero)
export const VOID_ROCK_DIP_DURATION = 0.25; // ~0.25s landing dip + elastic rebound
export const VOID_MAX_LIVES = 3;
export const VOID_RESPAWN_HP_RATIO = 0.4;
export const VOID_RESPAWN_INVINCIBLE_SEC = 1.5;

export interface VoidFloatingRock {
  id: string;
  originX: number; // center X
  originY: number; // base surface center Y
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  width: number;
  depth: number;
  slope: number; // dy / dx across the top surface (-0.16 .. +0.16)
  tier: 1 | 2 | 3;
  isSafeSpawn: boolean;
  damageStage: 0 | 1; // destroyed rocks leave the active field entirely

  // Slow continuous orbital/drift motion
  driftAmpX: number;
  driftAmpY: number;
  driftSpeedX: number;
  driftSpeedY: number;
  phaseX: number;
  phaseY: number;

  // Elastic landing dip + rebound (~0.25s)
  dipOffset: number;
  prevDipOffset: number;
  dipTimer: number;
  dipPeak: number;
  landingFlash: number;

  // Precomputed polygonal underside & crystal accent shape (in local coords relative to (x, y + dipOffset))
  bodyPoly: { x: number; y: number }[];
  runeCracks: { x1: number; y1: number; x2: number; y2: number }[];
  shadeColor: number;
  rimColor: number;
}

export interface VoidDecorativeShard {
  originX: number;
  originY: number;
  x: number;
  y: number;
  radius: number;
  sides: number;
  rot: number;
  vRot: number;
  driftAmpX: number;
  driftAmpY: number;
  driftSpeed: number;
  phase: number;
  color: number;
  accentColor: number;
  alpha: number;
  points: { x: number; y: number }[];
}

export interface VoidRockCarryResult {
  rockId: string;
  dx: number;
  dy: number;
  snapY: number;
  slope: number;
}

export interface VoidRockLandingResult {
  rockId: string;
  y: number;
  slope: number;
  triggeredDip: boolean;
}

export interface VoidRockEdgeInfo {
  onRock: boolean;
  rock: VoidFloatingRock | null;
  distToEdge: number;
  rockWidth: number;
}

export interface VoidRockJumpTarget {
  rock: VoidFloatingRock;
  targetX: number;
  targetY: number;
  gapX: number;
  dy: number;
}


export class VoidFloatingRockField {
  public readonly root = new Container();
  private readonly debrisBackGfx = new Graphics();
  private readonly rockGfx = new Graphics();
  private readonly glowGfx = new Graphics();

  public active = false;
  public rocks: VoidFloatingRock[] = [];
  public shards: VoidDecorativeShard[] = [];
  public fallDeathY = 790;
  private groundY = 560;
  private clock = 0;
  private stoneSteps: readonly AodawaStoneStep[] = [];
  private previousStoneSteps: readonly AodawaStoneStep[] = [];

  /** Tracks which rock each fighter (by string id) is currently standing on for zero-slip carry */
  private standingRockByFighter = new Map<string, string>();

  constructor() {
    this.glowGfx.blendMode = 'add';
    this.root.addChild(this.debrisBackGfx);
    this.root.addChild(this.rockGfx);
    this.root.addChild(this.glowGfx);
  }

  public clear(): void {
    this.active = false;
    this.rocks = [];
    this.shards = [];
    this.standingRockByFighter.clear();
    this.stoneSteps = [];
    this.previousStoneSteps = [];
    this.debrisBackGfx.clear();
    this.rockGfx.clear();
    this.glowGfx.clear();
  }

  public clearFighterStanding(fighterId: string): void {
    this.standingRockByFighter.delete(fighterId);
  }

  public getStandingRockId(fighterId: string): string | null {
    return this.standingRockByFighter.get(fighterId) ?? null;
  }

  public getRockById(rockId: string): VoidFloatingRock | null {
    for (const r of this.rocks) {
      if (r.id === rockId) return r;
    }
    return null;
  }

  /** First contact cracks the rock; second removes its collider and all standing references. */
  public damageFromLightning(x: number, y: number, radius: number): string[] {
    const destroyed: string[] = [];
    for (const rock of this.rocks) {
      const nearestX = Math.max(rock.x - rock.width / 2, Math.min(rock.x + rock.width / 2, x));
      const surfaceY = this.getSurfaceYAt(rock, nearestX);
      if (Math.abs(nearestX - x) > radius || y < surfaceY - 100 || y > surfaceY + rock.depth) continue;
      if (rock.damageStage === 0) {
        rock.damageStage = 1;
        rock.landingFlash = 1;
        rock.rimColor = 0xf472b6;
      } else {
        destroyed.push(rock.id);
      }
    }
    if (destroyed.length) {
      const ids = new Set(destroyed);
      this.rocks = this.rocks.filter((rock) => !ids.has(rock.id));
      for (const [fighterId, rockId] of this.standingRockByFighter) {
        if (ids.has(rockId)) this.standingRockByFighter.delete(fighterId);
      }
    }
    return destroyed;
  }

  /** Ray / stone slab intersection for actual overhead cover (not decorative shards). */
  public lightningCover(sx: number, sy: number, tx: number, ty: number): { x: number; y: number } | null {
    let nearest = 1;
    for (const rock of this.rocks) {
      const half = rock.width / 2;
      const top = rock.y + rock.dipOffset - Math.abs(half * rock.slope);
      const bounds = [[sx, tx - sx, rock.x - half, rock.x + half], [sy, ty - sy, top, rock.y + rock.dipOffset + rock.depth]];
      let entry = 0;
      let exit = 1;
      for (const [start, delta, min, max] of bounds) {
        if (Math.abs(delta) < 1e-8) {
          if (start < min || start > max) { exit = -1; break; }
        } else {
          const a = (min - start) / delta;
          const b = (max - start) / delta;
          entry = Math.max(entry, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
        }
      }
      if (entry <= exit && entry > 0.01 && entry < nearest && entry < 0.98) nearest = entry;
    }
    return nearest < 1 ? { x: sx + (tx - sx) * nearest, y: sy + (ty - sy) * nearest } : null;
  }

  public setStoneSteps(steps: readonly AodawaStoneStep[]): void {
    this.previousStoneSteps = this.stoneSteps;
    this.stoneSteps = steps;
  }

  private getBaseSurfaceY(rock: VoidFloatingRock, worldX: number): number {
    const halfW = rock.width * 0.5;
    const localX = Math.max(-halfW, Math.min(halfW, worldX - rock.x));
    return rock.y + rock.dipOffset + localX * rock.slope;
  }

  public getUndeformedSurfaceNearFeet(x: number, feetY: number): number | undefined {
    let nearest: number | undefined;
    for (const rock of this.rocks) {
      if (Math.abs(x - rock.x) > rock.width / 2 + 1) continue;
      const base = this.getBaseSurfaceY(rock, x);
      if (feetY <= base + 8 && (nearest === undefined || base < nearest)) nearest = base;
    }
    return nearest;
  }

  public limitStoneMovement(fromX: number, toX: number, feetY: number): number {
    if (fromX === toX) return toX;
    let limit = toX;
    const rightward = toX > fromX;
    for (const rock of this.rocks) {
      const left = rock.x - rock.width / 2;
      const right = rock.x + rock.width / 2;
      for (const step of this.stoneSteps) {
        const start = Math.max(left, step.left);
        const end = Math.min(right, step.right);
        if (start >= end) continue;
        const edge = rightward ? start : end;
        const base = this.getBaseSurfaceY(rock, edge);
        if (feetY > base + 8 || feetY <= base - aodawaStoneHeight(edge, [step]) + 10) continue;
        if (rightward && fromX <= edge && limit >= edge) limit = edge - 0.1;
        if (!rightward && fromX >= edge && limit <= edge) limit = edge + 0.1;
      }
    }
    return limit;
  }

  public stoneStopsBlink(from: { x: number; y: number }, to: { x: number; y: number }, bodyHeight: number): boolean {
    return this.rocks.some((rock) => aodawaBlocksBlink(from, to, this.stoneSteps,
      (x) => this.getBaseSurfaceY(rock, x), rock.x - rock.width / 2, rock.x + rock.width / 2, rock.depth, bodyHeight));
  }

  /** Surface Y on a rock at world X (includes dip, slope and the stone ridge). */
  public getSurfaceYAt(rock: VoidFloatingRock, worldX: number): number {
    const x = Math.max(rock.x - rock.width / 2, Math.min(rock.x + rock.width / 2, worldX));
    return this.getBaseSurfaceY(rock, x) - aodawaStoneHeight(x, this.stoneSteps);
  }

  /** Previous-frame surface Y on a rock at previous world X. */
  public getPrevSurfaceYAt(rock: VoidFloatingRock, prevWorldX: number): number {
    const halfW = rock.width * 0.5;
    const localX = Math.max(-halfW, Math.min(halfW, prevWorldX - rock.prevX));
    return rock.prevY + rock.prevDipOffset + localX * rock.slope -
      aodawaStoneHeight(rock.prevX + localX, this.previousStoneSteps);
  }

  /**
   * Generates a seeded archipelago of sloped, slowly drifting floating rocks
   * with guaranteed reachable gaps and decorative drifting void shards.
   */
  public setup(seed: number, groundY: number, centerX: number): {
    jumpPadAnchors: { rockId: string; localX: number }[];
    propAnchors: { rockId: string; localX: number }[];
  } {
    this.clear();
    this.active = true;
    this.groundY = groundY;
    this.fallDeathY = groundY + 230;
    this.clock = 0;

    const rng = createSeededRng(seed ^ 0x5a3c91d7);
    const rocks: VoidFloatingRock[] = [];
    let rockIdx = 0;

    const makeRock = (
      ox: number,
      oy: number,
      width: number,
      slope: number,
      tier: 1 | 2 | 3,
      ampX: number,
      ampY: number,
      safeOverride?: boolean
    ): VoidFloatingRock => {
      const clampedW = Math.max(VOID_ROCK_MIN_WIDTH, Math.min(VOID_ROCK_MAX_WIDTH, Math.round(width)));
      const halfW = clampedW * 0.5;
      const depth = Math.round(40 + (clampedW / VOID_ROCK_MAX_WIDTH) * 36 + rng() * 14);
      const topLeftY = -halfW * slope;
      const topRightY = halfW * slope;

      // Faceted meteorite body beneath the sloped top surface
      const bodyPoly: { x: number; y: number }[] = [
        { x: -halfW, y: topLeftY },
        { x: halfW, y: topRightY },
        { x: halfW - 6 - rng() * 8, y: topRightY + depth * (0.38 + rng() * 0.14) },
        { x: halfW * (0.38 + rng() * 0.18), y: depth * (0.86 + rng() * 0.16) },
        { x: (rng() - 0.5) * halfW * 0.45, y: depth * (1.02 + rng() * 0.18) },
        { x: -halfW * (0.4 + rng() * 0.18), y: depth * (0.82 + rng() * 0.18) },
        { x: -halfW + 6 + rng() * 8, y: topLeftY + depth * (0.36 + rng() * 0.16) },
      ];

      // Subtle glowing fracture veins inside the stone mass
      const runeCracks: { x1: number; y1: number; x2: number; y2: number }[] = [];
      const crackCount = clampedW > 180 ? 3 : 2;
      for (let c = 0; c < crackCount; c++) {
        const cx = -halfW * 0.55 + (c / Math.max(1, crackCount - 1)) * halfW * 1.1 + (rng() - 0.5) * 16;
        const startY = cx * slope + 8 + rng() * 8;
        runeCracks.push({
          x1: cx,
          y1: startY,
          x2: cx + (rng() - 0.5) * 26,
          y2: startY + depth * (0.38 + rng() * 0.25),
        });
      }

      const shadePalette = [0x1c1438, 0x221744, 0x181332, 0x261a4b];
      const rimPalette = [0xc084fc, 0xa855f7, 0x818cf8, 0x38bdf8];
      const id = `vrock_${rockIdx++}`;

      return {
        id,
        damageStage: 0,
        originX: Math.round(ox),
        originY: Math.round(oy),
        x: Math.round(ox),
        y: Math.round(oy),
        prevX: Math.round(ox),
        prevY: Math.round(oy),
        width: clampedW,
        depth,
        slope,
        tier,
        isSafeSpawn: safeOverride ?? (tier <= 2 && clampedW >= 132),
        driftAmpX: ampX,
        driftAmpY: ampY,
        driftSpeedX: 0.58 + rng() * 0.36,
        driftSpeedY: 0.68 + rng() * 0.4,
        phaseX: rng() * Math.PI * 2,
        phaseY: rng() * Math.PI * 2,
        dipOffset: 0,
        prevDipOffset: 0,
        dipTimer: 0,
        dipPeak: 0,
        landingFlash: 0,
        bodyPoly,
        runeCracks,
        shadeColor: shadePalette[Math.floor(rng() * shadePalette.length)],
        rimColor: tier === 3 ? 0x38bdf8 : rimPalette[Math.floor(rng() * rimPalette.length)],
      };
    };

    const pickSlope = (maxAbs = 0.145, preferSign?: 1 | -1): number => {
      const sign = preferSign ?? (rng() < 0.5 ? -1 : 1);
      // Clear noticeable incline/decline (0.055 .. maxAbs), readable yet smooth for melee & projectiles
      return Number((sign * (0.055 + rng() * (maxAbs - 0.055))).toFixed(3));
    };

    // 1. Central Anchor Rock (player spawn zone, comfortable 3.1x–3.8x hero width, gentle slope)
    const centerWidth = 210 + rng() * 48;
    const centerRock = makeRock(
      centerX,
      groundY - 8,
      centerWidth,
      pickSlope(0.095),
      1,
      14 + rng() * 8,
      7 + rng() * 5,
      true
    );
    rocks.push(centerRock);

    // 2. Build guaranteed-traversable main rock chain outward LEFT and RIGHT from center rock
    // Tuned slightly sparser & faster while staying strictly inside safe jump + coyote bounds
    const buildWing = (dir: -1 | 1) => {
      let anchorEdgeX = centerRock.originX + dir * (centerRock.width * 0.5);
      let prevY = centerRock.originY;
      let count = 0;

      while (count < 8) {
        const w = VOID_ROCK_MIN_WIDTH + rng() * (VOID_ROCK_MAX_WIDTH - VOID_ROCK_MIN_WIDTH - 14);
        // Slightly livelier drift + wider gaps (78..126px base -> worst-case ~174px, safely inside ~195px jump + coyote)
        const ampX = 16 + rng() * 14;
        const ampY = 9 + rng() * 9;
        const gap = 48 + rng() * 32;
        const nextCenterX = anchorEdgeX + dir * (gap + w * 0.5);

        if (nextCenterX < centerX - 1380 || nextCenterX > centerX + 1380) break;

        // Smooth vertical variation between groundY - 76 and groundY + 18, step <= 62px
        const stepY = (rng() - 0.52) * 112;
        const rawY = prevY + Math.max(-62, Math.min(62, stepY));
        const nextY = Math.max(groundY - 76, Math.min(groundY + 18, rawY));

        const slope = pickSlope(0.15);
        const r = makeRock(nextCenterX, nextY, w, slope, 1, ampX, ampY);
        rocks.push(r);

        anchorEdgeX = nextCenterX + dir * (w * 0.5);
        prevY = nextY;
        count++;
      }
    };

    buildWing(-1);
    buildWing(1);

    // 3. Elevated Tier 2 & Tier 3 Floating Rocks (reachable via jump or rock-mounted Jump Pads)
    const baseRocks = [...rocks].sort((a, b) => a.originX - b.originX);
    const jumpPadAnchors: { rockId: string; localX: number }[] = [];
    const propAnchors: { rockId: string; localX: number }[] = [];

    for (let i = 1; i < baseRocks.length - 1; i++) {
      const base = baseRocks[i];
      if (i % 2 === 1) {
        // Sparser Tier 2 floating rock above gap/base rock (vertical step 94..110px, comfortably jumpable!)
        const offsetX = (rng() - 0.5) * 85;
        const t2Width = VOID_ROCK_MIN_WIDTH + 14 + rng() * 102;
        const t2Y = base.originY - (94 + rng() * 16);
        const t2Rock = makeRock(
          base.originX + offsetX,
          t2Y,
          t2Width,
          pickSlope(0.155),
          2,
          18 + rng() * 14,
          10 + rng() * 8
        );
        rocks.push(t2Rock);

        // Add Tier 3 spire rock on one mid-wing + place Jump Pad on the base rock
        if (i === 4 || i === baseRocks.length - 2) {
          const t3Width = VOID_ROCK_MIN_WIDTH + 20 + rng() * 86;
          const t3Y = t2Rock.originY - (96 + rng() * 14);
          const t3Rock = makeRock(
            t2Rock.originX + (rng() - 0.5) * 65,
            t3Y,
            t3Width,
            pickSlope(0.13),
            3,
            20 + rng() * 12,
            11 + rng() * 6,
            false
          );
          rocks.push(t3Rock);
          jumpPadAnchors.push({ rockId: base.id, localX: 0 });
        }
      } else if (base.width >= 150 && propAnchors.length < 4 && Math.abs(base.originX - centerX) > 160) {
        propAnchors.push({
          rockId: base.id,
          localX: (rng() - 0.5) * (base.width * 0.35),
        });
      }
    }

    // Ensure at least 2 Jump Pads exist on Tier 1 rocks for exhilarating aerial combat
    if (jumpPadAnchors.length < 2 && baseRocks.length >= 5) {
      const leftPick = baseRocks[Math.floor(baseRocks.length * 0.28)];
      const rightPick = baseRocks[Math.floor(baseRocks.length * 0.72)];
      if (leftPick && !jumpPadAnchors.some((a) => a.rockId === leftPick.id)) {
        jumpPadAnchors.push({ rockId: leftPick.id, localX: 0 });
      }
      if (rightPick && !jumpPadAnchors.some((a) => a.rockId === rightPick.id)) {
        jumpPadAnchors.push({ rockId: rightPick.id, localX: 0 });
      }
    }

    this.rocks = rocks;

    // 4. Decorative drifting debris shards (zero collision, clearly non-standable)
    const shards: VoidDecorativeShard[] = [];
    const shardColors = [0x1c1536, 0x261b47, 0x151129, 0x2e1f54];
    const shardAccents = [0x8b5cf6, 0x6366f1, 0x38bdf8, 0xa855f7];
    for (let i = 0; i < 42; i++) {
      const ox = centerX - 1550 + rng() * 3100;
      const oy = groundY - 340 + rng() * 540;
      const radius = 5 + rng() * 13;
      const sides = 4 + Math.floor(rng() * 3);
      const pts: { x: number; y: number }[] = [];
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2 + (rng() - 0.5) * 0.4;
        const rr = radius * (0.58 + rng() * 0.55);
        pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
      }
      shards.push({
        originX: ox,
        originY: oy,
        x: ox,
        y: oy,
        radius,
        sides,
        rot: rng() * Math.PI * 2,
        vRot: (rng() - 0.5) * 0.65,
        driftAmpX: 16 + rng() * 28,
        driftAmpY: 10 + rng() * 22,
        driftSpeed: 0.35 + rng() * 0.55,
        phase: rng() * Math.PI * 2,
        color: shardColors[Math.floor(rng() * shardColors.length)],
        accentColor: shardAccents[Math.floor(rng() * shardAccents.length)],
        alpha: 0.28 + rng() * 0.24,
        points: pts,
      });
    }
    this.shards = shards;

    // Initialize exact positions at t = 0
    this.update(0.0001);
    for (const r of this.rocks) {
      r.prevX = r.x;
      r.prevY = r.y;
      r.prevDipOffset = r.dipOffset;
    }

    return { jumpPadAnchors, propAnchors };
  }

  /** Triggers elastic downward dip + rebound (~0.25s) when a fighter lands on a rock. */
  public triggerRockDip(rock: VoidFloatingRock, impactVy: number): void {
    const strength = Math.max(7.5, Math.min(15, 6.5 + Math.abs(impactVy) * 0.013));
    if (rock.dipTimer <= 0 || strength > rock.dipPeak * 0.75) {
      rock.dipPeak = strength;
      rock.dipTimer = 0.001; // starts dip progression [0 .. VOID_ROCK_DIP_DURATION]
      rock.landingFlash = 1.0;
    }
  }

  /** Advance continuous drift, landing dip springs, and decorative debris. */
  public update(dt: number): void {
    if (!this.active) return;
    this.clock += dt;

    for (const r of this.rocks) {
      r.prevX = r.x;
      r.prevY = r.y;
      r.prevDipOffset = r.dipOffset;

      // Smooth continuous low-frequency orbital drift
      r.x = r.originX + Math.sin(this.clock * r.driftSpeedX + r.phaseX) * r.driftAmpX;
      r.y = r.originY + Math.cos(this.clock * r.driftSpeedY + r.phaseY) * r.driftAmpY;

      // Crisp ~0.25s damped spring dip & rebound
      if (r.dipTimer > 0) {
        r.dipTimer += dt;
        if (r.dipTimer >= VOID_ROCK_DIP_DURATION) {
          r.dipTimer = 0;
          r.dipOffset = 0;
        } else {
          const u = r.dipTimer / VOID_ROCK_DIP_DURATION; // 0 -> 1 over 0.25s
          // Quick dip down, slight elastic overshoot up, smooth rest at u=1
          r.dipOffset = r.dipPeak * Math.sin(u * Math.PI * 1.48) * Math.exp(-u * 2.55) * 1.32;
        }
      } else {
        r.dipOffset = 0;
      }

      if (r.landingFlash > 0) {
        r.landingFlash = Math.max(0, r.landingFlash - dt * 4.2);
      }
    }

    for (const s of this.shards) {
      s.rot += s.vRot * dt;
      s.x = s.originX + Math.sin(this.clock * s.driftSpeed + s.phase) * s.driftAmpX;
      s.y = s.originY + Math.cos(this.clock * s.driftSpeed * 0.85 + s.phase * 1.3) * s.driftAmpY;
    }
  }

  /**
   * Computes zero-slip carry offset for a fighter standing on a drifting/dipping rock.
   * Should be called BEFORE fighter horizontal movement each frame.
   */
  public getFighterCarryDelta(
    fighterId: string,
    x: number,
    y: number,
    dropThroughTimer: number
  ): VoidRockCarryResult | null {
    if (!this.active || dropThroughTimer > 0) {
      this.standingRockByFighter.delete(fighterId);
      return null;
    }

    const trackedId = this.standingRockByFighter.get(fighterId);
    if (trackedId) {
      const r = this.getRockById(trackedId);
      if (r) {
        const halfW = r.width * 0.5;
        const prevSurfY = this.getPrevSurfaceYAt(r, x);
        if (x >= r.prevX - halfW - 11 && x <= r.prevX + halfW + 11 && Math.abs(y - prevSurfY) <= 18) {
          const dx = r.x - r.prevX;
          const nextX = x + dx;
          const snapY = this.getSurfaceYAt(r, nextX);
          return {
            rockId: r.id,
            dx,
            dy: snapY - y,
            snapY,
            slope: r.slope,
          };
        }
      }
      this.standingRockByFighter.delete(fighterId);
    }

    // Fallback check if fighter just settled on a rock without tracked id
    for (const r of this.rocks) {
      const halfW = r.width * 0.5;
      if (x >= r.prevX - halfW - 10 && x <= r.prevX + halfW + 10) {
        const prevSurfY = this.getPrevSurfaceYAt(r, x);
        if (Math.abs(y - prevSurfY) <= 12) {
          this.standingRockByFighter.set(fighterId, r.id);
          const dx = r.x - r.prevX;
          const snapY = this.getSurfaceYAt(r, x + dx);
          return {
            rockId: r.id,
            dx,
            dy: snapY - y,
            snapY,
            slope: r.slope,
          };
        }
      }
    }

    return null;
  }

  /**
   * Keeps a grounded fighter smoothly glued to the sloped rock surface as they walk up/downhill.
   * Returns new surface Y if still on the rock, or null if they walked off the edge.
   */
  public followSlopeAfterHorizontalMove(
    fighterId: string,
    x: number,
    vy: number,
    dropThroughTimer: number
  ): number | null {
    if (!this.active || vy < 0 || dropThroughTimer > 0) return null;
    const trackedId = this.standingRockByFighter.get(fighterId);
    if (!trackedId) return null;
    const r = this.getRockById(trackedId);
    if (!r) {
      this.standingRockByFighter.delete(fighterId);
      return null;
    }
    const halfW = r.width * 0.5;
    if (x >= r.x - halfW - 9 && x <= r.x + halfW + 9) {
      return this.getSurfaceYAt(r, x);
    }
    this.standingRockByFighter.delete(fighterId);
    return null;
  }

  /**
   * Checks whether a fighter is currently standing on any floating rock.
   */
  public isStandingOnRock(
    fighterId: string,
    x: number,
    y: number,
    dropThroughTimer: number
  ): boolean {
    if (!this.active || dropThroughTimer > 0) return false;
    const trackedId = this.standingRockByFighter.get(fighterId);
    if (trackedId) {
      const r = this.getRockById(trackedId);
      if (r) {
        const halfW = r.width * 0.5;
        const surfY = this.getSurfaceYAt(r, x);
        if (x >= r.x - halfW - 10 && x <= r.x + halfW + 10 && Math.abs(y - surfY) <= 10) {
          return true;
        }
      }
    }
    for (const r of this.rocks) {
      const halfW = r.width * 0.5;
      if (x >= r.x - halfW - 10 && x <= r.x + halfW + 10) {
        const surfY = this.getSurfaceYAt(r, x);
        if (Math.abs(y - surfY) <= 8) return true;
      }
    }
    return false;
  }

  /**
   * Checks whether another floating rock exists below (x, y) — prevents accidental void suicide on drop-through.
   */
  public hasRockBelow(x: number, y: number): boolean {
    if (!this.active) return false;
    for (const r of this.rocks) {
      const halfW = r.width * 0.5;
      if (x >= r.x - halfW - 32 && x <= r.x + halfW + 32) {
        const surfY = this.getSurfaceYAt(r, x);
        if (surfY > y + 26) return true;
      }
    }
    return false;
  }

  /**
   * Swept downward landing detection onto sloped floating rocks.
   * Triggers the ~0.25s landing dip + rebound when landing from air.
   */
  public resolveRockLanding(
    fighterId: string,
    prevY: number,
    nextY: number,
    x: number,
    vy: number,
    dropThroughTimer: number,
    wasGrounded: boolean
  ): VoidRockLandingResult | null {
    if (!this.active || vy < 0 || dropThroughTimer > 0) return null;

    let best: { rock: VoidFloatingRock; surfY: number } | null = null;
    for (const r of this.rocks) {
      const halfW = r.width * 0.5;
      if (x >= r.x - halfW - 10 && x <= r.x + halfW + 10) {
        const prevSurfY = this.getPrevSurfaceYAt(r, x);
        const surfY = this.getSurfaceYAt(r, x);
        if (prevY <= prevSurfY + 18 && nextY >= surfY - 5) {
          if (!best || surfY < best.surfY) {
            best = { rock: r, surfY };
          }
        }
      }
    }

    if (!best) return null;

    const prevRockId = this.standingRockByFighter.get(fighterId);
    const shouldDip = !wasGrounded || prevRockId !== best.rock.id;
    if (shouldDip && vy >= 110) {
      this.triggerRockDip(best.rock, vy);
    }
    this.standingRockByFighter.set(fighterId, best.rock.id);

    const finalY = this.getSurfaceYAt(best.rock, x);
    return {
      rockId: best.rock.id,
      y: finalY,
      slope: best.rock.slope,
      triggeredDip: shouldDip && vy >= 110,
    };
  }

  /**
   * Returns the nearest safe rock for spawning or void-fall respawn.
   */
  public findNearestSafeRock(x: number): { rock: VoidFloatingRock; x: number; y: number } | null {
    if (!this.active || this.rocks.length === 0) return null;
    let best: VoidFloatingRock | null = null;
    let bestScore = Infinity;

    for (const r of this.rocks) {
      const dist = Math.abs(r.x - x);
      const score = dist + (r.isSafeSpawn ? 0 : 280) + (r.tier === 3 ? 220 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = r;
      }
    }

    if (!best) return null;
    return {
      rock: best,
      x: best.x,
      y: this.getSurfaceYAt(best, best.x),
    };
  }

  /**
   * Snaps an intended spawn X onto the closest floating rock surface so fighters never spawn over empty void.
   */
  public getSpawnSurfaceNear(x: number): { x: number; y: number; rockId: string } | null {
    const safe = this.findNearestSafeRock(x);
    if (!safe) return null;
    const halfSafe = Math.max(12, safe.rock.width * 0.5 - 24);
    const clampedX = Math.max(safe.rock.x - halfSafe, Math.min(safe.rock.x + halfSafe, x));
    return {
      x: clampedX,
      y: this.getSurfaceYAt(safe.rock, clampedX),
      rockId: safe.rock.id,
    };
  }

  /**
   * Returns which rock a fighter is currently standing on (or closely perched above)
   * and the signed horizontal distance remaining to the cliff edge in direction `dir`.
   */
  public getRockEdgeDistance(
    fighterId: string,
    x: number,
    y: number,
    dir: 1 | -1
  ): VoidRockEdgeInfo {
    if (!this.active) {
      return { onRock: false, rock: null, distToEdge: Infinity, rockWidth: 0 };
    }
    const trackedId = this.standingRockByFighter.get(fighterId);
    let rock: VoidFloatingRock | null = trackedId ? this.getRockById(trackedId) : null;
    if (rock) {
      const halfW = rock.width * 0.5;
      const surfY = this.getSurfaceYAt(rock, x);
      if (x < rock.x - halfW - 18 || x > rock.x + halfW + 18 || Math.abs(y - surfY) > 26) {
        rock = null;
      }
    }
    if (!rock) {
      for (const r of this.rocks) {
        const halfW = r.width * 0.5;
        if (x >= r.x - halfW - 14 && x <= r.x + halfW + 14) {
          const surfY = this.getSurfaceYAt(r, x);
          if (Math.abs(y - surfY) <= 22) {
            rock = r;
            break;
          }
        }
      }
    }
    if (!rock) {
      return { onRock: false, rock: null, distToEdge: Infinity, rockWidth: 0 };
    }
    const halfW = rock.width * 0.5;
    const edgeX = dir > 0 ? rock.x + halfW : rock.x - halfW;
    const distToEdge = dir > 0 ? edgeX - x : x - edgeX;
    return {
      onRock: true,
      rock,
      distToEdge,
      rockWidth: rock.width,
    };
  }

  /**
   * Finds the best reachable neighboring rock in direction `dir` from the fighter's current rock.
   * Returns null if jumping across the gap would fall into the void.
   */
  public findReachableRockInDir(
    fromRock: VoidFloatingRock | null,
    x: number,
    y: number,
    dir: 1 | -1,
    maxGapX = 195,
    maxStepUp = 132
  ): VoidRockJumpTarget | null {
    if (!this.active) return null;
    const fromEdgeX = fromRock
      ? fromRock.x + dir * (fromRock.width * 0.5)
      : x;

    let best: VoidRockJumpTarget | null = null;
    let bestScore = Infinity;

    for (const r of this.rocks) {
      if (fromRock && r.id === fromRock.id) continue;
      const halfW = r.width * 0.5;
      const nearEdgeX = r.x - dir * halfW;
      const farEdgeX = r.x + dir * halfW;

      // Target rock must lie ahead in direction `dir`
      if (dir > 0 ? farEdgeX <= x + 16 : farEdgeX >= x - 16) continue;

      const gapX = dir > 0 ? nearEdgeX - fromEdgeX : fromEdgeX - nearEdgeX;
      if (gapX > maxGapX || gapX < -r.width * 0.65) continue;

      // Aim cleanly inside the target rock (at least 26px inward from near edge)
      const inset = Math.min(halfW * 0.72, Math.max(28, halfW * 0.42));
      const targetX = r.x - dir * (halfW - inset);
      const targetY = this.getSurfaceYAt(r, targetX);
      const dy = targetY - y; // negative = higher rock, positive = lower rock

      // Reject rocks too high to jump onto or absurdly far below
      if (dy < -maxStepUp || dy > 220) continue;

      // Total horizontal travel distance must be jumpable
      const travelX = Math.abs(targetX - x);
      if (travelX > maxGapX + 95) continue;

      const score = Math.max(0, gapX) + Math.abs(dy) * 0.65;
      if (score < bestScore) {
        bestScore = score;
        best = { rock: r, targetX, targetY, gapX: Math.max(0, gapX), dy };
      }
    }

    return best;
  }

  public render(): void {
    const dbg = this.debrisBackGfx;
    const rg = this.rockGfx;
    const gg = this.glowGfx;
    dbg.clear();
    rg.clear();
    gg.clear();
    if (!this.active) return;

    // 1. Decorative drifting void debris (translucent, tilted, zero collision, clearly non-standable)
    for (const s of this.shards) {
      const cos = Math.cos(s.rot);
      const sin = Math.sin(s.rot);
      const flat: number[] = [];
      for (const p of s.points) {
        flat.push(s.x + p.x * cos - p.y * sin, s.y + p.x * sin + p.y * cos);
      }
      dbg.poly(flat).fill({ color: s.color, alpha: s.alpha });
      dbg.poly(flat).stroke({ width: 1, color: s.accentColor, alpha: s.alpha * 0.55 });
    }

    // 2. Standable Sloped Floating Rocks
    for (const r of this.rocks) {
      const cy = r.y + r.dipOffset;
      const halfW = r.width * 0.5;
      const topLeftX = r.x - halfW;
      const topLeftY = cy - halfW * r.slope;
      const topRightX = r.x + halfW;
      const topRightY = cy + halfW * r.slope;
      const pulse = 0.78 + 0.22 * Math.sin(this.clock * 2.6 + r.phaseX);
      const flash = r.landingFlash;

      // Subtle levitation aura under the rock base
      gg.ellipse(r.x, cy + r.depth * 0.92, halfW * 0.68, 10).fill({
        color: r.rimColor,
        alpha: (0.14 + flash * 0.25) * pulse,
      });

      // Main faceted rock silhouette
      const deformed = this.stoneSteps.some((step) => step.left < topRightX && step.right > topLeftX);
      const profile = deformed
        ? aodawaGroundProfile(topLeftX, topRightX, this.stoneSteps, (x) => this.getBaseSurfaceY(r, x))
        : [{ x: topLeftX, y: topLeftY }, { x: topRightX, y: topRightY }];
      const worldPoly = profile.flatMap(({ x, y }) => [x, y]);
      for (const pt of r.bodyPoly.slice(2)) {
        worldPoly.push(r.x + pt.x, cy + pt.y);
      }
      rg.poly(worldPoly).fill({ color: r.shadeColor, alpha: 0.97 });

      // Upper facet bevel for 3D depth under the sloped top plane
      const bevelPoly = [
        topLeftX,
        topLeftY,
        topRightX,
        topRightY,
        topRightX - 5,
        topRightY + 13,
        topLeftX + 5,
        topLeftY + 13,
      ];
      if (!deformed) rg.poly(bevelPoly).fill({ color: 0x33245e, alpha: 0.92 });

      // Dark stone edge outline
      rg.poly(worldPoly).stroke({
        width: 1.5,
        color: flash > 0.15 ? 0xf5d0fe : r.rimColor,
        alpha: 0.42 + flash * 0.48,
      });

      // Glowing arcane veins inside rock
      if (r.damageStage === 1) {
        rg.moveTo(r.x - halfW * 0.55, cy - halfW * 0.55 * r.slope)
          .lineTo(r.x - 8, cy + r.depth * 0.35).lineTo(r.x - 23, cy + r.depth * 0.55)
          .lineTo(r.x + 17, cy + r.depth * 0.9)
          .moveTo(r.x + halfW * 0.5, cy + halfW * 0.5 * r.slope)
          .lineTo(r.x + 8, cy + r.depth * 0.45)
          .stroke({ width: 5, color: 0x080410, alpha: 0.95 });
      }
      for (const cr of r.runeCracks) {
        rg.moveTo(r.x + cr.x1, cy + cr.y1)
          .lineTo(r.x + cr.x2, cy + cr.y2)
          .stroke({
            width: 1.4,
            color: r.rimColor,
            alpha: (0.34 + flash * 0.45) * pulse,
          });
      }

      // Crisp luminous top walkable surface edge (unmistakably readable as sloped footing!)
      rg.moveTo(profile[0].x, profile[0].y);
      for (const point of profile.slice(1)) rg.lineTo(point.x, point.y);
      rg.stroke({
          width: 3.4 + flash * 1.4,
          color: flash > 0.2 ? 0xffffff : r.rimColor,
          alpha: 0.94,
        });
      if (!deformed) rg.moveTo(topLeftX + 10, topLeftY + 0.5)
        .lineTo(topRightX - 10, topRightY + 0.5)
        .stroke({
          width: 1.3,
          color: 0xf8fafc,
          alpha: 0.85,
        });

      // Subtle landing impact ripple along top surface
      if (flash > 0.05) {
        gg.moveTo(topLeftX, topLeftY)
          .lineTo(topRightX, topRightY)
          .stroke({ width: 7 * flash, color: r.rimColor, alpha: 0.45 * flash });
      }
    }

    // 3. Subtle abyss warning mist far below lowest rocks so the void depth reads clearly
    const mistY = this.groundY + 150;
    gg.rect(800, mistY, 3400, 110).fill({ color: 0x581c87, alpha: 0.12 });
    gg.rect(800, mistY + 50, 3400, 90).fill({ color: 0x9333ea, alpha: 0.09 });
  }
}
