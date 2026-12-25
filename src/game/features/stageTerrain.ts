import { Container, Graphics } from 'pixi.js';
import { ArenaModifierId, ArenaThemeId } from '../types';
import { computeStageTerrainSeed, generateSeededTerrain } from './terrainGenerator';
import { VoidFloatingRockField, VoidRockJumpTarget } from './voidFloatingRocks';
import { AbandonedVoidTowerHazard } from './voidTowerHazard';
import { NATURAL_HAZARDS, NaturalHazardController } from './naturalHazards';
import { battleRandom } from './duelRandom';

export interface ArenaPlatform {
  id: string;
  x: number; // current left edge
  y: number; // current top surface Y
  originX: number;
  originY: number;
  width: number;
  thickness: number;
  tier: 1 | 2 | 3;
  accentColor: number;
  bodyColor: number;
  moveKind: 'static' | 'horizontal' | 'vertical';
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
  deltaX: number;
  deltaY: number;
  /** Optional elastic bamboo bounce surface (Map 2 sakura_ruins). */
  elasticBounce?: boolean;
}

export interface ArenaJumpPad {
  id: string;
  x: number;
  y: number; // surface Y
  width: number;
  boostVy: number;
  color: number;
  secondaryColor: number;
  pulseFlash: number;
  cooldownByFighter: Map<string, number>;
}

export type ExplosivePropKind =
  | 'fire_keg'
  | 'sakura_lantern'
  | 'tesla_coil'
  | 'magma_core'
  | 'void_orb';

export interface ExplosiveProp {
  id: string;
  kind: ExplosivePropKind;
  name: string;
  x: number;
  y: number; // bottom Y standing on floor or platform
  radius: number;
  hp: number;
  maxHp: number;
  intact: boolean;
  hitFlash: number;
  respawnTimer: number;
  primaryColor: number;
  glowColor: number;
}

export type PillarEffectKind =
  | 'ember_blast'
  | 'sakura_updraft'
  | 'thunder_chain'
  | 'molten_pool'
  | 'void_vortex';

export interface DestructiblePillar {
  id: string;
  x: number;
  y: number; // groundY
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  intact: boolean;
  hitFlash: number;
  effectKind: PillarEffectKind;
  accentColor: number;
  bodyColor: number;
  respawnTimer: number;
}

export interface StageDebris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  life: number;
  maxLife: number;
  color: number;
  accent: number;
}

export interface StageHazardTelegraph {
  id: number;
  kind: 'lightning' | 'geyser' | 'updraft' | 'molten_pool';
  x: number;
  y: number;
  width: number;
  timer: number;
  maxTimer: number;
  triggered: boolean;
  activeDuration: number;
  tickTimer: number;
}

export interface TerrainFighterRef {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isPlayer: boolean;
  isBoss: boolean;
  alive: boolean;
  knockbackActive: boolean;
}

export interface StageTerrainCallbacks {
  onWallCrash: (
    targetId: string,
    pillarX: number,
    pillarY: number,
    bounceVx: number,
    bonusDamage: number,
    effectKind: PillarEffectKind,
    shattered: boolean
  ) => void;
  onPillarShatterEffect: (x: number, y: number, effectKind: PillarEffectKind) => void;
  onHazardStrike: (
    kind: 'lightning' | 'geyser' | 'molten_pool',
    x: number,
    width: number,
    damage: number,
    hitsPlayerToo: boolean
  ) => void;
  onUpdraftLaunch: (targetId: string, boostVy: number) => void;
  onJumpPadLaunch?: (
    targetId: string,
    padX: number,
    padY: number,
    boostVy: number,
    color: number
  ) => void;
  onExplosiveDetonate?: (
    prop: ExplosiveProp,
    triggeredByKnockback: boolean
  ) => void;
  onVoidTowerTelegraphStart?: (towerX: number, crownY: number) => void;
  onVoidTowerLightningStrike?: (targetX: number, targetY: number, radius: number) => void;
}

const ARENA_CENTER = 2500;

export class StageTerrainManager {
  public readonly root = new Container();
  private readonly railGfx = new Graphics();
  private readonly platformGfx = new Graphics();
  private readonly pillarGfx = new Graphics();
  private readonly propGfx = new Graphics();
  private readonly padGfx = new Graphics();
  private readonly hazardGfx = new Graphics();
  private readonly debrisGfx = new Graphics();

  public enabled = false;
  public themeId: ArenaThemeId = 'crimson_moon';
  public activeModifier: ArenaModifierId | null = null;
  public currentSeed = 0;
  public segmentIds: string[] = [];
  public platforms: ArenaPlatform[] = [];
  public jumpPads: ArenaJumpPad[] = [];
  public explosiveProps: ExplosiveProp[] = [];
  public pillars: DestructiblePillar[] = [];
  public hazards: StageHazardTelegraph[] = [];
  private debris: StageDebris[] = [];
  public readonly voidRocks = new VoidFloatingRockField();
  public readonly voidTower = new AbandonedVoidTowerHazard();
  public readonly natural = new NaturalHazardController();
  private jumpPadRockHosts = new Map<string, { rockId: string; localX: number }>();
  private propRockHosts = new Map<string, { rockId: string; localX: number }>();

  private groundY = 560;
  private hazardSpawnTimer = 4.2;
  private hazardSeq = 1;
  private clock = 0;

  /** Gravity multiplier exposed to engine (e.g., Astral Void Spire / Void Gravity modifier) */
  public gravityMult = 1.0;
  public voidPulseActive = false;
  private voidPulseTimer = 0;

  constructor(groundY = 560) {
    this.groundY = groundY;
    this.hazardGfx.blendMode = 'add';
    this.padGfx.blendMode = 'add';
    this.root.addChild(this.voidTower.root);
    this.root.addChild(this.voidRocks.root);
    this.root.addChild(this.railGfx);
    this.root.addChild(this.platformGfx);
    this.root.addChild(this.pillarGfx);
    this.root.addChild(this.propGfx);
    this.root.addChild(this.padGfx);
    this.root.addChild(this.hazardGfx);
    this.root.addChild(this.debrisGfx);
  }

  public isVoidFloatingMode(): boolean {
    return this.enabled && this.themeId === 'astral_void_spire' && this.voidRocks.active;
  }

  public clear(): void {
    this.enabled = false;
    this.currentSeed = 0;
    this.segmentIds = [];
    this.platforms = [];
    this.jumpPads = [];
    this.explosiveProps = [];
    this.pillars = [];
    this.hazards = [];
    this.debris = [];
    this.voidRocks.clear();
    this.voidTower.clear();
    this.natural.clear();
    this.jumpPadRockHosts.clear();
    this.propRockHosts.clear();
    this.gravityMult = 1.0;
    this.voidPulseActive = false;
    this.railGfx.clear();
    this.platformGfx.clear();
    this.pillarGfx.clear();
    this.propGfx.clear();
    this.padGfx.clear();
    this.hazardGfx.clear();
    this.debrisGfx.clear();
  }

  public setupForTheme(
    themeId: ArenaThemeId,
    activeModifier: ArenaModifierId | null,
    enabled: boolean,
    centerX = ARENA_CENTER,
    seed?: number
  ): void {
    this.clear();
    this.themeId = themeId;
    this.activeModifier = activeModifier;
    this.enabled = enabled;
    this.natural.setup(themeId, enabled);
    if (!enabled) return;

    const resolvedSeed =
      typeof seed === 'number' && Number.isFinite(seed) && seed > 0
        ? Math.floor(seed)
        : computeStageTerrainSeed(themeId, 1);

    if (themeId === 'astral_void_spire') {
      this.currentSeed = resolvedSeed;
      this.segmentIds = ['void_floating_archipelago'];
      this.voidTower.setup(centerX, this.groundY);
      const { jumpPadAnchors, propAnchors } = this.voidRocks.setup(
        resolvedSeed,
        this.groundY,
        centerX
      );

      jumpPadAnchors.forEach((anchor, idx) => {
        const rock = this.voidRocks.getRockById(anchor.rockId);
        if (!rock) return;
        const padId = `void_pad_${idx}`;
        const wx = rock.x + anchor.localX;
        const wy = this.voidRocks.getSurfaceYAt(rock, wx);
        this.jumpPads.push({
          id: padId,
          x: wx,
          y: wy,
          width: 66,
          boostVy: -880,
          color: 0xc084fc,
          secondaryColor: 0x38bdf8,
          pulseFlash: 0,
          cooldownByFighter: new Map(),
        });
        this.jumpPadRockHosts.set(padId, anchor);
      });

      propAnchors.forEach((anchor, idx) => {
        const rock = this.voidRocks.getRockById(anchor.rockId);
        if (!rock) return;
        const propId = `void_prop_${idx}`;
        const wx = rock.x + anchor.localX;
        const wy = this.voidRocks.getSurfaceYAt(rock, wx);
        this.explosiveProps.push({
          id: propId,
          kind: 'void_orb',
          name: 'Cầu Hư Không',
          x: wx,
          y: wy,
          radius: 23,
          hp: 55,
          maxHp: 55,
          intact: true,
          hitFlash: 0,
          respawnTimer: 0,
          primaryColor: 0xa855f7,
          glowColor: 0xfde047,
        });
        this.propRockHosts.set(propId, anchor);
      });

      this.hazardSpawnTimer = 4.2;
      this.voidPulseTimer = 4.5;
      this.gravityMult = activeModifier === 'void_gravity' ? 0.76 : 0.88;
      this.render();
      return;
    }

    const layout = generateSeededTerrain(themeId, resolvedSeed, this.groundY, centerX);
    this.currentSeed = layout.seed;
    this.segmentIds = layout.segmentIds;
    this.platforms = layout.platforms;
    this.jumpPads = layout.jumpPads;
    this.explosiveProps = layout.explosiveProps;
    this.pillars = layout.pillars;

    // Sakura Ruins gentle permanent wind updrafts from generated segment layout
    for (const ux of layout.updraftXs) {
      this.hazards.push({
        id: this.hazardSeq++,
        kind: 'updraft',
        x: ux,
        y: this.groundY,
        width: 78,
        timer: 999,
        maxTimer: 999,
        triggered: true,
        activeDuration: 999,
        tickTimer: 0,
      });
    }

    this.hazardSpawnTimer = 3.8;
    this.voidPulseTimer = 4.5;
    this.gravityMult = activeModifier === 'void_gravity' ? 0.72 : 1.0;
  }

  public getIntactPillarCounts(): { intact: number; total: number } {
    const total = this.pillars.length;
    const intact = this.pillars.filter((p) => p.intact).length;
    return { intact, total };
  }

  /**
   * One-way platform or sloped floating rock landing check.
   * Returns surface Y if fighter crosses downward onto it.
   */
  public resolvePlatformLanding(
    prevY: number,
    nextY: number,
    x: number,
    vy: number,
    dropThroughTimer: number,
    fighterId = 'generic',
    wasGrounded = false
  ): number | null {
    if (!this.enabled || vy < 0 || dropThroughTimer > 0) return null;
    if (this.isVoidFloatingMode()) {
      const hit = this.voidRocks.resolveRockLanding(
        fighterId,
        prevY,
        nextY,
        x,
        vy,
        dropThroughTimer,
        wasGrounded
      );
      return hit ? hit.y : null;
    }
    for (const p of this.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.width + 10) {
        // Generous upper tolerance (+14px) handles vertical moving platforms rising smoothly into feet
        if (prevY <= p.y + 14 && nextY >= p.y - 2) {
          return p.y;
        }
      }
    }
    return null;
  }

  /**
   * Checks if fighter is currently standing on top of any platform or floating rock.
   */
  public isStandingOnPlatform(
    x: number,
    y: number,
    dropThroughTimer: number,
    fighterId = 'generic'
  ): boolean {
    if (!this.enabled || dropThroughTimer > 0) return false;
    if (this.isVoidFloatingMode()) {
      return this.voidRocks.isStandingOnRock(fighterId, x, y, dropThroughTimer);
    }
    for (const p of this.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.width + 10 && Math.abs(y - p.y) <= 6) {
        return true;
      }
    }
    return false;
  }

  /**
   * Returns the per-frame (dx, dy) carry offset if fighter stands on a moving platform or drifting void rock.
   */
  public getPlatformCarryDelta(
    x: number,
    y: number,
    dropThroughTimer: number,
    fighterId = 'generic'
  ): { dx: number; dy: number; snapY: number } | null {
    if (!this.enabled || dropThroughTimer > 0) return null;
    if (this.isVoidFloatingMode()) {
      const carry = this.voidRocks.getFighterCarryDelta(fighterId, x, y, dropThroughTimer);
      if (!carry) return null;
      return { dx: carry.dx, dy: carry.dy, snapY: carry.snapY };
    }
    for (const p of this.platforms) {
      if (p.moveKind === 'static') continue;
      const prevPlatX = p.x - p.deltaX;
      const prevPlatY = p.y - p.deltaY;
      if (
        x >= prevPlatX - 12 &&
        x <= prevPlatX + p.width + 12 &&
        Math.abs(y - prevPlatY) <= 10
      ) {
        return { dx: p.deltaX, dy: p.deltaY, snapY: p.y };
      }
    }
    return null;
  }

  /**
   * Keeps grounded fighters smoothly following sloped floating rocks while running uphill/downhill.
   */
  public followSlopeAfterMove(
    fighterId: string,
    x: number,
    vy: number,
    dropThroughTimer: number
  ): number | null {
    if (!this.isVoidFloatingMode()) return null;
    return this.voidRocks.followSlopeAfterHorizontalMove(fighterId, x, vy, dropThroughTimer);
  }

  public clearFighterStanding(fighterId: string): void {
    this.voidRocks.clearFighterStanding(fighterId);
  }

  public hasSurfaceBelow(x: number, y: number): boolean {
    if (!this.isVoidFloatingMode()) return true;
    return this.voidRocks.hasRockBelow(x, y);
  }

  /**
   * Returns ledge proximity in movement/knockback direction `dir` for either
   * Void Floating Rocks (astral_void_spire) or elevated platforms (all maps).
   */
  public getLedgeProximity(
    fighterId: string,
    x: number,
    y: number,
    dir: 1 | -1
  ): {
    onElevatedSurface: boolean;
    isVoidMode: boolean;
    distToEdge: number;
    surfaceWidth: number;
  } {
    if (!this.enabled) {
      return { onElevatedSurface: false, isVoidMode: false, distToEdge: Infinity, surfaceWidth: 0 };
    }
    if (this.isVoidFloatingMode()) {
      const info = this.voidRocks.getRockEdgeDistance(fighterId, x, y, dir);
      return {
        onElevatedSurface: info.onRock,
        isVoidMode: true,
        distToEdge: info.distToEdge,
        surfaceWidth: info.rockWidth,
      };
    }
    for (const p of this.platforms) {
      if (x >= p.x - 12 && x <= p.x + p.width + 12 && Math.abs(y - p.y) <= 22) {
        const edgeX = dir > 0 ? p.x + p.width : p.x;
        const distToEdge = dir > 0 ? edgeX - x : x - edgeX;
        return {
          onElevatedSurface: true,
          isVoidMode: false,
          distToEdge,
          surfaceWidth: p.width,
        };
      }
    }
    return { onElevatedSurface: false, isVoidMode: false, distToEdge: Infinity, surfaceWidth: 0 };
  }

  /**
   * Finds a reachable target floating rock in direction `dir` for walking enemy gap-jumps.
   * Returns null if there is no safe rock to land on in that direction.
   */
  public findReachableVoidJumpTarget(
    fighterId: string,
    x: number,
    y: number,
    dir: 1 | -1
  ): VoidRockJumpTarget | null {
    if (!this.isVoidFloatingMode()) return null;
    const edgeInfo = this.voidRocks.getRockEdgeDistance(fighterId, x, y, dir);
    return this.voidRocks.findReachableRockInDir(edgeInfo.rock, x, y, dir);
  }

  /**
   * Snaps teleport/blink target positions onto the nearest floating rock when in Void Mode
   * so enemies never blink straight into empty void.
   */
  public clampSafeVoidPosition(x: number, y: number): { x: number; y: number } {
    if (!this.isVoidFloatingMode()) return { x, y };
    const snap = this.voidRocks.getSpawnSurfaceNear(x);
    return snap ? { x: snap.x, y: snap.y } : { x, y };
  }

  /**
   * Returns nearest Jump Pad X within searchRadius for smart AI vertical navigation.
   */
  public findNearestJumpPad(x: number, maxRange = 280): ArenaJumpPad | null {
    if (!this.enabled) return null;
    let best: ArenaJumpPad | null = null;
    let bestDist = maxRange;
    for (const pad of this.jumpPads) {
      const d = Math.abs(pad.x - x);
      if (d < bestDist) {
        bestDist = d;
        best = pad;
      }
    }
    return best;
  }

  /**
   * Checks knockback collision with any intact pillar (WALL CRASH!) OR explosive prop (INSTANT DETONATE!).
   */
  public checkWallCrash(
    fighter: TerrainFighterRef,
    callbacks: StageTerrainCallbacks
  ): boolean {
    if (!this.enabled || !fighter.knockbackActive || fighter.isPlayer) return false;
    if (Math.abs(fighter.vx) < 150) return false;

    // 1. Knocked enemy slams into an Explosive Prop -> INSTANT DETONATION!
    for (const prop of this.explosiveProps) {
      if (!prop.intact) continue;
      const dx = Math.abs(fighter.x - prop.x);
      const dy = Math.abs(fighter.y - 38 - (prop.y - prop.radius));
      if (dx <= prop.radius + 28 && dy <= prop.radius + 46) {
        this.detonateProp(prop, true, callbacks);
        return true;
      }
    }

    // 2. Knocked enemy slams into Destructible Pillar
    for (const pil of this.pillars) {
      if (!pil.intact) continue;
      const inX = Math.abs(fighter.x - pil.x) <= pil.width * 0.5 + 22;
      const inY = fighter.y >= pil.y - pil.height - 18 && fighter.y <= pil.y + 12;
      if (inX && inY) {
        const dmgToPillar = fighter.isBoss ? 80 : 65;
        pil.hp -= dmgToPillar;
        pil.hitFlash = 0.22;
        const shattered = pil.hp <= 0;
        if (shattered) {
          this.shatterPillar(pil, callbacks);
        } else {
          this.spawnDebris(pil.x, pil.y - pil.height * 0.5, 8, pil.bodyColor, pil.accentColor);
        }
        const bounceVx = -Math.sign(fighter.vx || 1) * (fighter.isBoss ? 180 : 340);
        const bonusDamage =
          (shattered ? 58 : 36) * (this.activeModifier === 'sudden_impact' ? 1.6 : 1.0);
        callbacks.onWallCrash(
          fighter.id,
          pil.x,
          pil.y - pil.height * 0.5,
          bounceVx,
          Math.round(bonusDamage),
          pil.effectKind,
          shattered
        );
        return true;
      }
    }
    return false;
  }

  /**
   * Allows direct attacks/skills to damage and break pillars AND detonate explosive props strategically.
   */
  public damagePillarsInRadius(
    x: number,
    y: number,
    radius: number,
    damage: number,
    callbacks: StageTerrainCallbacks
  ): number {
    if (!this.enabled || damage <= 0) return 0;
    let shatteredCount = 0;

    // Damage Explosive Props too!
    for (const prop of this.explosiveProps) {
      if (!prop.intact) continue;
      const dist = Math.hypot(x - prop.x, y - (prop.y - prop.radius));
      if (dist <= radius + prop.radius + 22) {
        prop.hp -= damage;
        prop.hitFlash = 0.16;
        if (prop.hp <= 0) {
          this.detonateProp(prop, false, callbacks);
          shatteredCount++;
        }
      }
    }

    for (const pil of this.pillars) {
      if (!pil.intact) continue;
      const dist = Math.hypot(x - pil.x, y - (pil.y - pil.height * 0.5));
      if (dist <= radius + 28) {
        pil.hp -= damage;
        pil.hitFlash = 0.16;
        this.spawnDebris(pil.x, pil.y - pil.height * 0.5, 5, pil.bodyColor, pil.accentColor);
        if (pil.hp <= 0) {
          this.shatterPillar(pil, callbacks);
          shatteredCount++;
        }
      }
    }
    return shatteredCount;
  }

  private detonateProp(
    prop: ExplosiveProp,
    triggeredByKnockback: boolean,
    callbacks: StageTerrainCallbacks
  ): void {
    if (!prop.intact) return;
    prop.intact = false;
    prop.hp = 0;
    prop.respawnTimer = 20;
    this.spawnDebris(prop.x, prop.y - prop.radius, 24, prop.primaryColor, prop.glowColor);

    if (prop.kind === 'magma_core') {
      this.hazards.push({
        id: this.hazardSeq++,
        kind: 'molten_pool',
        x: prop.x,
        y: this.groundY,
        width: 175,
        timer: 0,
        maxTimer: 0.1,
        triggered: true,
        activeDuration: 5.5,
        tickTimer: 0,
      });
    }

    callbacks.onExplosiveDetonate?.(prop, triggeredByKnockback);
  }

  private shatterPillar(pil: DestructiblePillar, callbacks: StageTerrainCallbacks): void {
    pil.intact = false;
    pil.hp = 0;
    pil.respawnTimer = 26;
    this.spawnDebris(pil.x, pil.y - pil.height * 0.5, 22, pil.bodyColor, pil.accentColor);

    if (pil.effectKind === 'molten_pool') {
      this.hazards.push({
        id: this.hazardSeq++,
        kind: 'molten_pool',
        x: pil.x,
        y: this.groundY,
        width: 155,
        timer: 0,
        maxTimer: 0.1,
        triggered: true,
        activeDuration: 5.5,
        tickTimer: 0,
      });
    }
    callbacks.onPillarShatterEffect(pil.x, pil.y - 38, pil.effectKind);
  }

  private spawnDebris(x: number, y: number, count: number, color: number, accent: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 340;
      this.debris.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 45,
        vx: Math.cos(angle) * spd,
        vy: -160 - Math.random() * 280,
        size: 4 + Math.random() * 7,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 14,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        color,
        accent,
      });
    }
  }

  public update(
    dt: number,
    playerX: number,
    fighters: TerrainFighterRef[],
    callbacks: StageTerrainCallbacks,
    towerDt = dt
  ): void {
    if (!this.enabled) return;
    this.clock += dt;

    // 0. Update Void Floating Rocks (Astral Void Spire) & sync rock-mounted Jump Pads / Void Orbs + Abandoned Void Tower
    if (this.isVoidFloatingMode()) {
      this.voidRocks.update(dt);
      this.voidTower.update(
        towerDt,
        fighters.map((f) => ({
          x: f.x,
          y: f.y,
          isPlayer: f.isPlayer,
          isBoss: f.isBoss,
          alive: f.alive,
        })),
        {
          onTelegraphStart: callbacks.onVoidTowerTelegraphStart,
          resolveImpact: (tx, ty) => this.voidRocks.lightningCover(this.voidTower.towerX, this.voidTower.crownY, tx, ty - 48) ?? { x: tx, y: ty },
          onLightningStrike: (tx, ty, radius) => {
            // Resolve fighters while the cover still exists, then remove broken colliders.
            callbacks.onVoidTowerLightningStrike?.(tx, ty, radius);
            this.voidRocks.damageFromLightning(tx, ty, radius);
            this.jumpPads = this.jumpPads.filter((pad) => {
              const host = this.jumpPadRockHosts.get(pad.id);
              if (!host || this.voidRocks.getRockById(host.rockId)) return true;
              this.jumpPadRockHosts.delete(pad.id);
              return false;
            });
            this.explosiveProps = this.explosiveProps.filter((prop) => {
              const host = this.propRockHosts.get(prop.id);
              if (!host || this.voidRocks.getRockById(host.rockId)) return true;
              this.propRockHosts.delete(prop.id);
              return false;
            });
          },
        }
      );
      for (const pad of this.jumpPads) {
        const host = this.jumpPadRockHosts.get(pad.id);
        if (!host) continue;
        const rock = this.voidRocks.getRockById(host.rockId);
        if (!rock) continue;
        pad.x = rock.x + host.localX;
        pad.y = this.voidRocks.getSurfaceYAt(rock, pad.x);
      }
      for (const prop of this.explosiveProps) {
        const host = this.propRockHosts.get(prop.id);
        if (!host) continue;
        const rock = this.voidRocks.getRockById(host.rockId);
        if (!rock) continue;
        prop.x = rock.x + host.localX;
        prop.y = this.voidRocks.getSurfaceYAt(rock, prop.x);
      }
    }

    // 1. Update Moving Platforms & compute exact frame delta
    for (const p of this.platforms) {
      if (p.moveKind === 'static') {
        p.deltaX = 0;
        p.deltaY = 0;
        continue;
      }
      const nextX =
        p.moveKind === 'horizontal'
          ? p.originX + Math.sin(this.clock * p.speed + p.phase) * p.ampX
          : p.originX;
      const nextY =
        p.moveKind === 'vertical'
          ? p.originY + Math.sin(this.clock * p.speed + p.phase) * p.ampY
          : p.originY;
      p.deltaX = nextX - p.x;
      p.deltaY = nextY - p.y;
      p.x = nextX;
      p.y = nextY;
    }

    // 2. Update Jump Pads & launch stepping fighters
    for (const pad of this.jumpPads) {
      if (pad.pulseFlash > 0) pad.pulseFlash = Math.max(0, pad.pulseFlash - dt * 2.2);
      for (const [fid, rem] of pad.cooldownByFighter.entries()) {
        const next = rem - dt;
        if (next <= 0) pad.cooldownByFighter.delete(fid);
        else pad.cooldownByFighter.set(fid, next);
      }

      for (const f of fighters) {
        if (!f.alive) continue;
        if (pad.cooldownByFighter.has(f.id)) continue;
        const onPadX = Math.abs(f.x - pad.x) <= pad.width * 0.5 + 10;
        const onPadY = Math.abs(f.y - pad.y) <= 18 && f.vy >= -80;
        if (onPadX && onPadY) {
          pad.cooldownByFighter.set(f.id, 0.72);
          pad.pulseFlash = 1.0;
          if (callbacks.onJumpPadLaunch) {
            callbacks.onJumpPadLaunch(f.id, pad.x, pad.y, pad.boostVy, pad.color);
          } else {
            callbacks.onUpdraftLaunch(f.id, pad.boostVy);
          }
        }
      }
    }

    // 3. Update Explosive Props
    for (const prop of this.explosiveProps) {
      if (prop.hitFlash > 0) prop.hitFlash = Math.max(0, prop.hitFlash - dt);
      if (!prop.intact && prop.respawnTimer > 0) {
        prop.respawnTimer -= dt;
        if (prop.respawnTimer <= 0) {
          prop.intact = true;
          prop.hp = prop.maxHp;
          prop.hitFlash = 0.3;
        }
      }
    }

    // 4. Update pillars
    for (const pil of this.pillars) {
      if (pil.hitFlash > 0) pil.hitFlash = Math.max(0, pil.hitFlash - dt);
      if (!pil.intact && pil.respawnTimer > 0) {
        pil.respawnTimer -= dt;
        if (pil.respawnTimer <= 0) {
          pil.intact = true;
          pil.hp = pil.maxHp;
          pil.hitFlash = 0.25;
        }
      }
    }

    // 5. Update Astral Void Spire / Void Gravity pulse
    if (this.activeModifier === 'void_gravity') {
      this.gravityMult = 0.74;
      this.voidPulseActive = true;
    } else if (this.themeId === 'astral_void_spire') {
      this.voidPulseTimer -= dt;
      if (this.voidPulseTimer <= 0) {
        this.voidPulseActive = !this.voidPulseActive;
        this.voidPulseTimer = this.voidPulseActive ? 5.5 : 7.0;
      }
      this.gravityMult = this.voidPulseActive ? 0.78 : 0.9;
    } else {
      this.gravityMult = 1.0;
      this.voidPulseActive = false;
    }

    // 6. Periodic stage hazards
    const shouldSpawnLightning =
      this.themeId === 'thunder_citadel' || this.activeModifier === 'storm_surge';
    const shouldSpawnGeyser =
      this.themeId === 'obsidian_foundry' || this.activeModifier === 'foundry_overheat';

    if (shouldSpawnLightning || shouldSpawnGeyser) {
      this.hazardSpawnTimer -= dt;
      if (this.hazardSpawnTimer <= 0) {
        this.hazardSpawnTimer =
          this.activeModifier === 'storm_surge' || this.activeModifier === 'foundry_overheat'
            ? 3.4
            : 5.2;
        const enemies = fighters.filter((f) => !f.isPlayer && f.alive);
        const anchor =
          enemies.length > 0 && battleRandom() < 0.6
            ? enemies[Math.floor(battleRandom() * enemies.length)].x
            : playerX + (battleRandom() - 0.5) * 340;
        const clampedX = Math.max(350, Math.min(4650, anchor));
        this.hazards.push({
          id: this.hazardSeq++,
          kind: shouldSpawnLightning ? 'lightning' : 'geyser',
          x: clampedX,
          y: this.groundY,
          width: shouldSpawnLightning ? 76 : 92,
          timer: 1.35,
          maxTimer: 1.35,
          triggered: false,
          activeDuration: 0.45,
          tickTimer: 0,
        });
      }
    }

    // Update active hazards
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.kind === 'updraft') {
        for (const f of fighters) {
          if (!f.alive) continue;
          if (Math.abs(f.x - h.x) <= h.width * 0.52 && f.y > this.groundY - 220 && f.vy > -380) {
            if (f.y < this.groundY - 8 || (f.isPlayer && f.vy < 0)) {
              callbacks.onUpdraftLaunch(f.id, -690);
            }
          }
        }
        continue;
      }

      if (h.kind === 'molten_pool') {
        h.activeDuration -= dt;
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.55;
          callbacks.onHazardStrike('molten_pool', h.x, h.width, 14, false);
        }
        if (h.activeDuration <= 0) this.hazards.splice(i, 1);
        continue;
      }

      if (!h.triggered) {
        h.timer -= dt;
        if (h.timer <= 0) {
          h.triggered = true;
          callbacks.onHazardStrike(h.kind, h.x, h.width, h.kind === 'lightning' ? 38 : 34, true);
        }
      } else {
        h.activeDuration -= dt;
        if (h.activeDuration <= 0) {
          this.hazards.splice(i, 1);
        }
      }
    }

    // Update debris particles
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.debris.splice(i, 1);
        continue;
      }
      d.vy += 980 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > this.groundY - 2) {
        d.y = this.groundY - 2;
        d.vy *= -0.35;
        d.vx *= 0.68;
      }
      d.angle += d.vAngle * dt;
    }

    this.render();
  }

  public render(): void {
    const rg = this.railGfx;
    const pg = this.platformGfx;
    const pilg = this.pillarGfx;
    const prg = this.propGfx;
    const padg = this.padGfx;
    const hg = this.hazardGfx;
    const dg = this.debrisGfx;

    rg.clear();
    pg.clear();
    pilg.clear();
    prg.clear();
    padg.clear();
    hg.clear();
    dg.clear();

    if (!this.enabled) return;

    const naturalZone = this.natural.zone;
    if (naturalZone) {
      const warning = naturalZone.age < NATURAL_HAZARDS.telegraph;
      const pulse = 0.6 + 0.4 * Math.sin(this.clock * 10);
      const color = warning ? 0xfbbf24 : 0x84cc16;
      hg.ellipse(naturalZone.x, naturalZone.y - 4, NATURAL_HAZARDS.radius, 22)
        .fill({ color, alpha: warning ? 0.1 + pulse * 0.12 : 0.3 })
        .stroke({ color, width: warning ? 3 : 5, alpha: 0.7 + pulse * 0.3 });
      hg.rect(naturalZone.x - NATURAL_HAZARDS.radius, naturalZone.y - 140, NATURAL_HAZARDS.radius * 2, 140)
        .fill({ color, alpha: warning ? 0.025 : 0.12 });
    }

    if (this.isVoidFloatingMode()) {
      this.voidRocks.render();
    }

    // 0. Render Guide Rails for Moving Platforms so motion path is crystal clear
    for (const p of this.platforms) {
      if (p.moveKind === 'horizontal') {
        const yMid = p.originY + p.thickness * 0.5;
        const left = p.originX - p.ampX + 18;
        const right = p.originX + p.width + p.ampX - 18;
        rg.moveTo(left, yMid)
          .lineTo(right, yMid)
          .stroke({ width: 2, color: p.accentColor, alpha: 0.24 });
        rg.circle(left, yMid, 4).fill({ color: p.accentColor, alpha: 0.5 });
        rg.circle(right, yMid, 4).fill({ color: p.accentColor, alpha: 0.5 });
      } else if (p.moveKind === 'vertical') {
        const xMid = p.originX + p.width * 0.5;
        const top = p.originY - p.ampY;
        const bot = p.originY + p.ampY + p.thickness;
        rg.moveTo(xMid, top)
          .lineTo(xMid, bot)
          .stroke({ width: 2.2, color: p.accentColor, alpha: 0.26 });
        rg.circle(xMid, top, 4).fill({ color: p.accentColor, alpha: 0.5 });
        rg.circle(xMid, bot, 4).fill({ color: p.accentColor, alpha: 0.5 });
      }
    }

    // 1. Render Multi-Tier Platforms (Static + Moving)
    for (const p of this.platforms) {
      const pulse = 0.72 + 0.28 * Math.sin(this.clock * 3.2 + p.x * 0.01);
      const isMoving = p.moveKind !== 'static';

      pg.rect(p.x + 6, p.y + p.thickness, p.width - 12, 8).fill({ color: 0x03040a, alpha: 0.48 });
      pg.roundRect(p.x, p.y, p.width, p.thickness, 3).fill({ color: p.bodyColor, alpha: 0.94 });
      pg.rect(p.x + 12, p.y + p.thickness - 3, p.width - 24, 3).fill({
        color: p.accentColor,
        alpha: isMoving ? 0.55 : 0.28,
      });

      // Top glowing standing edge
      pg.moveTo(p.x + 2, p.y + 1)
        .lineTo(p.x + p.width - 2, p.y + 1)
        .stroke({ width: isMoving ? 3.2 : 2.6, color: p.accentColor, alpha: 0.92 * pulse });
      pg.moveTo(p.x + 14, p.y + 1)
        .lineTo(p.x + p.width - 14, p.y + 1)
        .stroke({ width: 1.2, color: 0xffffff, alpha: 0.78 * pulse });

      // Side thruster brackets
      pg.rect(p.x, p.y - 3, 7, p.thickness + 6).fill({ color: p.accentColor, alpha: isMoving ? 0.95 : 0.72 });
      pg.rect(p.x + p.width - 7, p.y - 3, 7, p.thickness + 6).fill({
        color: p.accentColor,
        alpha: isMoving ? 0.95 : 0.72,
      });

      // Direction chevrons for moving platforms
      if (isMoving) {
        const cx = p.x + p.width * 0.5;
        const cy = p.y + p.thickness * 0.5 + 1;
        if (p.moveKind === 'horizontal') {
          pg.moveTo(cx - 18, cy)
            .lineTo(cx - 10, cy - 3.5)
            .moveTo(cx - 18, cy)
            .lineTo(cx - 10, cy + 3.5)
            .moveTo(cx + 18, cy)
            .lineTo(cx + 10, cy - 3.5)
            .moveTo(cx + 18, cy)
            .lineTo(cx + 10, cy + 3.5)
            .stroke({ width: 1.6, color: 0xffffff, alpha: 0.72 });
        } else {
          pg.moveTo(cx, cy - 4)
            .lineTo(cx - 5, cy + 2)
            .lineTo(cx + 5, cy + 2)
            .closePath()
            .fill({ color: 0xffffff, alpha: 0.75 });
        }
      }
    }

    // 2. Render Jump Pads (Bệ Bật Nhảy!)
    for (const pad of this.jumpPads) {
      const half = pad.width * 0.5;
      const flash = pad.pulseFlash;
      const wave = (this.clock * 85) % 44;

      // Armored base plate
      pg.roundRect(pad.x - half, pad.y - 10, pad.width, 10, 4).fill({
        color: 0x0f172a,
        alpha: 0.95,
      });
      pg.roundRect(pad.x - half + 4, pad.y - 8, pad.width - 8, 5, 2).fill({
        color: flash > 0.1 ? 0xffffff : pad.color,
        alpha: 0.85,
      });

      // Additive energy dome & rising chevrons
      padg.ellipse(pad.x, pad.y - 6, half * (0.95 + flash * 0.4), 9 + flash * 10).fill({
        color: pad.color,
        alpha: 0.34 + flash * 0.5,
      });
      for (let i = 0; i < 3; i++) {
        const lift = (wave + i * 15) % 44;
        const a = Math.max(0, 1 - lift / 44) * (0.68 + flash * 0.32);
        const cy = pad.y - 12 - lift;
        padg.moveTo(pad.x - 16, cy + 7)
          .lineTo(pad.x, cy)
          .lineTo(pad.x + 16, cy + 7)
          .stroke({ width: 2.4, color: i === 0 ? 0xffffff : pad.secondaryColor, alpha: a });
      }
    }

    // 3. Render Thematic Explosive Props (Vật Thể Nổ Theo Map!)
    for (const prop of this.explosiveProps) {
      if (!prop.intact) {
        // Scorch ring while respawning
        prg.ellipse(prop.x, prop.y - 2, prop.radius * 0.9, 5).fill({ color: 0x02040a, alpha: 0.45 });
        continue;
      }

      const cx = prop.x;
      const cy = prop.y - prop.radius;
      const pulse = 0.72 + 0.28 * Math.sin(this.clock * 6 + prop.x * 0.05);
      const flash = prop.hitFlash > 0;
      const col = flash ? 0xffffff : prop.primaryColor;
      const glow = flash ? 0xffffff : prop.glowColor;

      // Subtle danger aura under prop
      padg.circle(cx, cy, prop.radius * 1.45).fill({ color: glow, alpha: 0.14 * pulse });

      if (prop.kind === 'fire_keg') {
        // Explosive Crimson Barrel with glowing hazard bands & spark fuse
        prg.roundRect(cx - 17, prop.y - 44, 34, 44, 6).fill({ color: 0x2a0f12, alpha: 0.96 });
        prg.rect(cx - 17, prop.y - 34, 34, 7).fill({ color: col, alpha: 0.92 });
        prg.rect(cx - 17, prop.y - 16, 34, 6).fill({ color: col, alpha: 0.85 });
        prg.roundRect(cx - 17, prop.y - 44, 34, 44, 6).stroke({ width: 1.8, color: glow, alpha: 0.8 });
        // Fuse spark at top
        padg.circle(cx, prop.y - 50, 5.5 * pulse).fill({ color: 0xfef08a, alpha: 0.95 });
      } else if (prop.kind === 'sakura_lantern') {
        // Floating Blossom Bomb Lantern
        const bob = Math.sin(this.clock * 3.8 + cx) * 4;
        prg.roundRect(cx - 15, cy - 18 + bob, 30, 36, 12).fill({ color: 0x3b123a, alpha: 0.94 });
        prg.circle(cx, cy + bob, 11).fill({ color: col, alpha: 0.9 * pulse });
        prg.roundRect(cx - 15, cy - 18 + bob, 30, 36, 12).stroke({ width: 2, color: glow, alpha: 0.9 });
        prg.rect(cx - 10, cy - 22 + bob, 20, 5).fill({ color: glow, alpha: 0.85 });
      } else if (prop.kind === 'tesla_coil') {
        // Electric Storm Coil Pylon
        prg.rect(cx - 14, prop.y - 10, 28, 10).fill({ color: 0x10233d, alpha: 0.95 });
        prg.rect(cx - 6, prop.y - 42, 12, 32).fill({ color: 0x1e3a5f, alpha: 0.95 });
        prg.rect(cx - 12, prop.y - 34, 24, 4).fill({ color: col, alpha: 0.9 });
        prg.rect(cx - 12, prop.y - 22, 24, 4).fill({ color: col, alpha: 0.9 });
        prg.circle(cx, prop.y - 46, 10).fill({ color: glow, alpha: 0.95 });
        padg.circle(cx, prop.y - 46, 16 * pulse).stroke({ width: 1.8, color: col, alpha: 0.75 });
      } else if (prop.kind === 'magma_core') {
        // Cracked Molten Core Sphere
        prg.circle(cx, cy, 20).fill({ color: 0x2b0c0c, alpha: 0.96 });
        prg.circle(cx, cy, 13 * pulse).fill({ color: col, alpha: 0.92 });
        prg.circle(cx, cy, 7).fill({ color: 0xfef08a, alpha: 0.95 });
        prg.circle(cx, cy, 20).stroke({ width: 2.2, color: glow, alpha: 0.85 });
      } else {
        // Astral Void Implosion Orb
        const bob = Math.sin(this.clock * 4 + cx) * 5;
        prg.circle(cx, cy + bob, 17).fill({ color: 0x180b30, alpha: 0.95 });
        prg.circle(cx, cy + bob, 10).fill({ color: col, alpha: 0.95 });
        padg.ellipse(cx, cy + bob, 25, 8).stroke({ width: 2, color: glow, alpha: 0.8 * pulse });
      }
    }

    // 4. Render Destructible Pillars
    for (const pil of this.pillars) {
      if (!pil.intact) {
        pilg.rect(pil.x - pil.width * 0.55, pil.y - 12, pil.width * 1.1, 12).fill({
          color: pil.bodyColor,
          alpha: 0.55,
        });
        pilg.rect(pil.x - pil.width * 0.3, pil.y - 18, pil.width * 0.55, 8).fill({
          color: pil.bodyColor,
          alpha: 0.45,
        });
        continue;
      }

      const hpRatio = pil.hp / pil.maxHp;
      const flash = pil.hitFlash > 0;
      const left = pil.x - pil.width * 0.5;
      const top = pil.y - pil.height;

      pilg.rect(left - 6, pil.y - 14, pil.width + 12, 14).fill({
        color: flash ? 0xffffff : pil.bodyColor,
        alpha: 0.95,
      });
      pilg.rect(left, top, pil.width, pil.height - 12).fill({
        color: flash ? 0xffffff : pil.bodyColor,
        alpha: 0.9,
      });
      pilg.rect(pil.x - 3, top + 12, 6, pil.height - 32).fill({
        color: flash ? 0xffffff : pil.accentColor,
        alpha: 0.72 + 0.25 * Math.sin(this.clock * 5 + pil.x),
      });
      pilg.rect(left - 5, top - 8, pil.width + 10, 10).fill({
        color: flash ? 0xffffff : pil.accentColor,
        alpha: 0.82,
      });
      pilg.rect(left, top, pil.width, pil.height).stroke({
        width: 1.6,
        color: pil.accentColor,
        alpha: 0.65,
      });

      if (hpRatio < 0.75) {
        pilg.moveTo(left + 4, top + 28)
          .lineTo(pil.x + 5, top + 52)
          .lineTo(left + 8, top + 76)
          .stroke({ width: 2, color: 0xffffff, alpha: 0.85 });
      }
      if (hpRatio < 0.42) {
        pilg.moveTo(left + pil.width - 4, top + 20)
          .lineTo(pil.x - 6, top + 48)
          .lineTo(left + pil.width - 5, top + 84)
          .stroke({ width: 2.2, color: pil.accentColor, alpha: 0.95 });
      }
    }

    // 5. Render Stage Hazards & Telegraphs
    for (const h of this.hazards) {
      if (h.kind === 'updraft') {
        const wave = (this.clock * 110) % 180;
        hg.rect(h.x - h.width * 0.5, this.groundY - 210, h.width, 210).fill({
          color: 0xf472b6,
          alpha: 0.08,
        });
        for (let s = 0; s < 3; s++) {
          const sy = this.groundY - ((wave + s * 62) % 190);
          hg.moveTo(h.x - h.width * 0.35, sy)
            .lineTo(h.x, sy - 16)
            .lineTo(h.x + h.width * 0.35, sy)
            .stroke({ width: 2.2, color: 0xf9a8d4, alpha: 0.55 });
        }
        continue;
      }

      if (h.kind === 'molten_pool') {
        const fade = Math.min(1, h.activeDuration / 1.0);
        hg.ellipse(h.x, this.groundY - 2, h.width * 0.52, 9).fill({
          color: 0xef4444,
          alpha: 0.52 * fade,
        });
        hg.ellipse(h.x, this.groundY - 2, h.width * 0.35, 5).fill({
          color: 0xfef08a,
          alpha: 0.65 * fade,
        });
        continue;
      }

      if (!h.triggered) {
        const progress = 1 - h.timer / h.maxTimer;
        const col = h.kind === 'lightning' ? 0x38bdf8 : 0xf97316;
        hg.rect(h.x - h.width * 0.5, this.groundY - 8, h.width, 10).fill({
          color: col,
          alpha: 0.25 + progress * 0.45,
        });
        hg.moveTo(h.x - h.width * 0.5, this.groundY - 2)
          .lineTo(h.x + h.width * 0.5, this.groundY - 2)
          .stroke({ width: 3, color: 0xffffff, alpha: 0.45 + progress * 0.55 });
        if (h.kind === 'lightning') {
          hg.moveTo(h.x, this.groundY - 520)
            .lineTo(h.x, this.groundY)
            .stroke({ width: 1.5 + progress * 3, color: col, alpha: 0.2 + progress * 0.4 });
        } else {
          hg.rect(
            h.x - h.width * 0.45 * progress,
            this.groundY - 46 * progress,
            h.width * 0.9 * progress,
            46 * progress
          ).fill({
            color: 0xef4444,
            alpha: 0.22 + progress * 0.3,
          });
        }
      } else {
        const alpha = Math.min(1, h.activeDuration / 0.35);
        if (h.kind === 'lightning') {
          let prevX = h.x;
          let prevY = this.groundY - 560;
          for (let seg = 1; seg <= 8; seg++) {
            const nx = h.x + (seg === 8 ? 0 : (Math.random() - 0.5) * 34);
            const ny = this.groundY - 560 + seg * 70;
            hg.moveTo(prevX, prevY).lineTo(nx, ny).stroke({ width: 14, color: 0x38bdf8, alpha: 0.42 * alpha });
            hg.moveTo(prevX, prevY).lineTo(nx, ny).stroke({ width: 4.5, color: 0xffffff, alpha: 0.95 * alpha });
            prevX = nx;
            prevY = ny;
          }
          hg.circle(h.x, this.groundY - 6, h.width * 0.65).fill({ color: 0x38bdf8, alpha: 0.45 * alpha });
        } else {
          hg.rect(h.x - h.width * 0.45, this.groundY - 290, h.width * 0.9, 290).fill({
            color: 0xef4444,
            alpha: 0.52 * alpha,
          });
          hg.rect(h.x - h.width * 0.22, this.groundY - 270, h.width * 0.44, 270).fill({
            color: 0xfef08a,
            alpha: 0.85 * alpha,
          });
        }
      }
    }

    // 6. Render Shatter Debris
    for (const d of this.debris) {
      const alpha = Math.min(1, d.life / 0.35);
      dg.rect(d.x - d.size * 0.5, d.y - d.size * 0.5, d.size, d.size * 0.72).fill({
        color: d.color,
        alpha,
      });
      dg.rect(d.x - d.size * 0.5, d.y - d.size * 0.5, d.size, 2).fill({
        color: d.accent,
        alpha,
      });
    }
  }
}
