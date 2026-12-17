import { Container, Graphics } from 'pixi.js';
import { ArenaModifierId, ArenaThemeId } from '../types';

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
  public platforms: ArenaPlatform[] = [];
  public jumpPads: ArenaJumpPad[] = [];
  public explosiveProps: ExplosiveProp[] = [];
  public pillars: DestructiblePillar[] = [];
  public hazards: StageHazardTelegraph[] = [];
  private debris: StageDebris[] = [];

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
    this.root.addChild(this.railGfx);
    this.root.addChild(this.platformGfx);
    this.root.addChild(this.pillarGfx);
    this.root.addChild(this.propGfx);
    this.root.addChild(this.padGfx);
    this.root.addChild(this.hazardGfx);
    this.root.addChild(this.debrisGfx);
  }

  public clear(): void {
    this.enabled = false;
    this.platforms = [];
    this.jumpPads = [];
    this.explosiveProps = [];
    this.pillars = [];
    this.hazards = [];
    this.debris = [];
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

  private makePlatform(
    id: string,
    x: number,
    y: number,
    width: number,
    thickness: number,
    tier: 1 | 2 | 3,
    accentColor: number,
    bodyColor: number,
    motion?: { moveKind: 'horizontal' | 'vertical'; ampX: number; ampY: number; speed: number; phase: number }
  ): ArenaPlatform {
    return {
      id,
      x,
      y,
      originX: x,
      originY: y,
      width,
      thickness,
      tier,
      accentColor,
      bodyColor,
      moveKind: motion?.moveKind ?? 'static',
      ampX: motion?.ampX ?? 0,
      ampY: motion?.ampY ?? 0,
      speed: motion?.speed ?? 0,
      phase: motion?.phase ?? 0,
      deltaX: 0,
      deltaY: 0,
    };
  }

  public setupForTheme(
    themeId: ArenaThemeId,
    activeModifier: ArenaModifierId | null,
    enabled: boolean,
    centerX = ARENA_CENTER
  ): void {
    this.clear();
    this.themeId = themeId;
    this.activeModifier = activeModifier;
    this.enabled = enabled;
    if (!enabled) return;

    const gy = this.groundY;
    const palette = this.getThemeColors(themeId);
    const propMeta = this.getExplosivePropMeta(themeId);

    // 1. Multi-Tier Static + Moving Platforms across 3 arena clusters
    const clusterOffsets = [-980, 0, 980];
    clusterOffsets.forEach((offset, cIdx) => {
      const cx = centerX + offset;
      if (themeId === 'astral_void_spire') {
        // 3-tier orbiting floating monoliths (horizontal + vertical movers!)
        this.platforms.push(
          this.makePlatform(`p_${cIdx}_l1`, cx - 420, gy - 118, 210, 14, 1, palette.accent, palette.body),
          this.makePlatform(`p_${cIdx}_r1`, cx + 210, gy - 118, 210, 14, 1, palette.accent, palette.body),
          this.makePlatform(`p_${cIdx}_mid2`, cx - 125, gy - 216, 250, 14, 2, palette.secondary, palette.body, {
            moveKind: 'horizontal',
            ampX: 115,
            ampY: 0,
            speed: 1.15,
            phase: cIdx * 1.4,
          }),
          this.makePlatform(`p_${cIdx}_apex3`, cx - 95, gy - 310, 190, 12, 3, 0xfde047, palette.body, {
            moveKind: 'vertical',
            ampX: 0,
            ampY: 32,
            speed: 1.35,
            phase: cIdx * 1.1 + 0.6,
          })
        );
      } else if (themeId === 'obsidian_foundry') {
        // Forged elevator platforms (vertical lifts!) + high catwalk
        this.platforms.push(
          this.makePlatform(`p_${cIdx}_liftL`, cx - 410, gy - 140, 200, 15, 1, palette.accent, palette.body, {
            moveKind: 'vertical',
            ampX: 0,
            ampY: 56,
            speed: 1.25,
            phase: cIdx * 0.9,
          }),
          this.makePlatform(`p_${cIdx}_liftR`, cx + 210, gy - 140, 200, 15, 1, palette.accent, palette.body, {
            moveKind: 'vertical',
            ampX: 0,
            ampY: 56,
            speed: 1.25,
            phase: cIdx * 0.9 + Math.PI,
          }),
          this.makePlatform(`p_${cIdx}_top`, cx - 150, gy - 234, 300, 15, 2, palette.secondary, palette.body)
        );
      } else if (themeId === 'thunder_citadel') {
        // High-speed magnetic rail moving platforms
        this.platforms.push(
          this.makePlatform(`p_${cIdx}_l1`, cx - 430, gy - 122, 220, 14, 1, palette.accent, palette.body),
          this.makePlatform(`p_${cIdx}_r1`, cx + 210, gy - 122, 220, 14, 1, palette.accent, palette.body),
          this.makePlatform(`p_${cIdx}_rail`, cx - 130, gy - 226, 260, 15, 2, palette.secondary, palette.body, {
            moveKind: 'horizontal',
            ampX: 155,
            ampY: 0,
            speed: 1.5,
            phase: cIdx * 1.3,
          })
        );
      } else {
        // Crimson Moon & Sakura Ruins: 2 static side roofs + 1 smooth gliding center bridge!
        const tier1H = themeId === 'sakura_ruins' ? 128 : 122;
        const tier2H = themeId === 'sakura_ruins' ? 232 : 224;
        this.platforms.push(
          this.makePlatform(`p_${cIdx}_l1`, cx - 430, gy - tier1H, 230, 14, 1, palette.accent, palette.body),
          this.makePlatform(`p_${cIdx}_r1`, cx + 200, gy - tier1H, 230, 14, 1, palette.accent, palette.body),
          this.makePlatform(`p_${cIdx}_glide`, cx - 135, gy - tier2H, 270, 15, 2, palette.secondary, palette.body, {
            moveKind: 'horizontal',
            ampX: 118,
            ampY: 0,
            speed: themeId === 'sakura_ruins' ? 1.15 : 0.95,
            phase: cIdx * 1.2,
          })
        );
      }
    });

    // 2. Signature Jump Pads (Bệ Bật Nhảy!) placed at tactical launch spots across the arena
    const padOffsets =
      themeId === 'astral_void_spire'
        ? [-880, -490, 0, 490, 880]
        : [-920, -480, 480, 920];
    padOffsets.forEach((dx, idx) => {
      this.jumpPads.push({
        id: `pad_${idx}`,
        x: centerX + dx,
        y: gy,
        width: 78,
        boostVy: themeId === 'astral_void_spire' ? -890 : -855,
        color: palette.accent,
        secondaryColor: palette.secondary,
        pulseFlash: 0,
        cooldownByFighter: new Map(),
      });
    });

    // 3. Thematic Explosive Props (Vật Thể Nổ Theo Map!) on ground & elevated ledges
    const propSpots: Array<{ x: number; y: number }> = [
      { x: centerX - 315, y: gy - (themeId === 'sakura_ruins' ? 128 : 122) },
      { x: centerX + 315, y: gy - (themeId === 'sakura_ruins' ? 128 : 122) },
      { x: centerX - 155, y: gy },
      { x: centerX + 155, y: gy },
      { x: centerX - 790, y: gy },
      { x: centerX + 790, y: gy },
    ];
    // For Obsidian Foundry (where left/right tier 1 are vertical lifts), keep all explosive props on ground + top catwalk!
    const safeSpots =
      themeId === 'obsidian_foundry'
        ? [
            { x: centerX - 75, y: gy - 234 },
            { x: centerX + 75, y: gy - 234 },
            { x: centerX - 170, y: gy },
            { x: centerX + 170, y: gy },
            { x: centerX - 760, y: gy },
            { x: centerX + 760, y: gy },
          ]
        : propSpots;

    safeSpots.forEach((spot, idx) => {
      this.explosiveProps.push({
        id: `exp_${idx}`,
        kind: propMeta.kind,
        name: propMeta.name,
        x: spot.x,
        y: spot.y,
        radius: 26,
        hp: 36,
        maxHp: 36,
        intact: true,
        hitFlash: 0,
        respawnTimer: 0,
        primaryColor: propMeta.primaryColor,
        glowColor: propMeta.glowColor,
      });
    });

    // 4. Destructible Wall-Crash Pillars
    const effectKind = this.getPillarEffectForTheme(themeId);
    const pillarOffsets = [-640, -295, 295, 640];
    pillarOffsets.forEach((dx, idx) => {
      this.pillars.push({
        id: `pil_${idx}`,
        x: centerX + dx,
        y: gy,
        width: 34,
        height: 112,
        hp: 110,
        maxHp: 110,
        intact: true,
        hitFlash: 0,
        effectKind,
        accentColor: palette.accent,
        bodyColor: palette.body,
        respawnTimer: 0,
      });
    });

    // Sakura Ruins gentle permanent wind updrafts
    if (themeId === 'sakura_ruins') {
      this.hazards.push(
        {
          id: this.hazardSeq++,
          kind: 'updraft',
          x: centerX - 660,
          y: gy,
          width: 78,
          timer: 999,
          maxTimer: 999,
          triggered: true,
          activeDuration: 999,
          tickTimer: 0,
        },
        {
          id: this.hazardSeq++,
          kind: 'updraft',
          x: centerX + 660,
          y: gy,
          width: 78,
          timer: 999,
          maxTimer: 999,
          triggered: true,
          activeDuration: 999,
          tickTimer: 0,
        }
      );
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
   * One-way platform landing check. Returns platform Y if fighter crosses downward onto it.
   */
  public resolvePlatformLanding(
    prevY: number,
    nextY: number,
    x: number,
    vy: number,
    dropThroughTimer: number
  ): number | null {
    if (!this.enabled || vy < 0 || dropThroughTimer > 0) return null;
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
   * Checks if fighter is currently standing on top of any platform (for grounded checks).
   */
  public isStandingOnPlatform(x: number, y: number, dropThroughTimer: number): boolean {
    if (!this.enabled || dropThroughTimer > 0) return false;
    for (const p of this.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.width + 10 && Math.abs(y - p.y) <= 6) {
        return true;
      }
    }
    return false;
  }

  /**
   * Returns the per-frame (dx, dy) carry offset if fighter stands on a moving platform.
   */
  public getPlatformCarryDelta(
    x: number,
    y: number,
    dropThroughTimer: number
  ): { dx: number; dy: number; snapY: number } | null {
    if (!this.enabled || dropThroughTimer > 0) return null;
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
    callbacks: StageTerrainCallbacks
  ): void {
    if (!this.enabled) return;
    this.clock += dt;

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
      this.gravityMult = 0.72;
      this.voidPulseActive = true;
    } else if (this.themeId === 'astral_void_spire') {
      this.voidPulseTimer -= dt;
      if (this.voidPulseTimer <= 0) {
        this.voidPulseActive = !this.voidPulseActive;
        this.voidPulseTimer = this.voidPulseActive ? 5.5 : 7.0;
      }
      this.gravityMult = this.voidPulseActive ? 0.74 : 1.0;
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
          enemies.length > 0 && Math.random() < 0.6
            ? enemies[Math.floor(Math.random() * enemies.length)].x
            : playerX + (Math.random() - 0.5) * 340;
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

  private getExplosivePropMeta(themeId: ArenaThemeId): {
    kind: ExplosivePropKind;
    name: string;
    primaryColor: number;
    glowColor: number;
  } {
    switch (themeId) {
      case 'sakura_ruins':
        return { kind: 'sakura_lantern', name: 'Lồng Đèn Hoa Nổ', primaryColor: 0xf472b6, glowColor: 0xf9a8d4 };
      case 'thunder_citadel':
        return { kind: 'tesla_coil', name: 'Cuộn Lôi Điện', primaryColor: 0x38bdf8, glowColor: 0xe0f2fe };
      case 'obsidian_foundry':
        return { kind: 'magma_core', name: 'Lõi Dung Nham', primaryColor: 0xef4444, glowColor: 0xfbbf24 };
      case 'astral_void_spire':
        return { kind: 'void_orb', name: 'Cầu Hư Không', primaryColor: 0xa855f7, glowColor: 0xfde047 };
      case 'crimson_moon':
      default:
        return { kind: 'fire_keg', name: 'Thùng Hỏa Dược', primaryColor: 0xf97316, glowColor: 0xfef08a };
    }
  }

  private getThemeColors(themeId: ArenaThemeId): { body: number; accent: number; secondary: number } {
    switch (themeId) {
      case 'sakura_ruins':
        return { body: 0x261538, accent: 0xf472b6, secondary: 0xe879f9 };
      case 'thunder_citadel':
        return { body: 0x10233d, accent: 0x38bdf8, secondary: 0x7dd3fc };
      case 'obsidian_foundry':
        return { body: 0x2b1111, accent: 0xef4444, secondary: 0xf59e0b };
      case 'astral_void_spire':
        return { body: 0x1a1238, accent: 0xc084fc, secondary: 0x38bdf8 };
      case 'crimson_moon':
      default:
        return { body: 0x231426, accent: 0xf97316, secondary: 0xfacc15 };
    }
  }

  private getPillarEffectForTheme(themeId: ArenaThemeId): PillarEffectKind {
    switch (themeId) {
      case 'sakura_ruins':
        return 'sakura_updraft';
      case 'thunder_citadel':
        return 'thunder_chain';
      case 'obsidian_foundry':
        return 'molten_pool';
      case 'astral_void_spire':
        return 'void_vortex';
      case 'crimson_moon':
      default:
        return 'ember_blast';
    }
  }
}
