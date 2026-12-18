import { Container, Graphics } from 'pixi.js';

export const VOID_TOWER_LIGHTNING_INTERVAL = 10; // fixed; never modified by wave / arena scaling
export const VOID_TOWER_DAMAGE_MULTIPLIER = 3;
export const VOID_TOWER_TELEGRAPH_DURATION = 2.0; // 2s non-directional light aura warning
export const VOID_TOWER_STRIKE_RADIUS = 136;

export interface VoidTowerFighterSnapshot {
  x: number;
  y: number;
  isPlayer: boolean;
  isBoss: boolean;
  alive: boolean;
}

export interface VoidTowerCallbacks {
  onTelegraphStart?: (towerX: number, towerCrownY: number) => void;
  resolveImpact?: (targetX: number, targetY: number) => { x: number; y: number };
  onLightningStrike: (targetX: number, targetY: number, radius: number) => void;
}

/**
 * Renders the Abandoned Void Tower ("Tháp Hư Không Bị Bỏ Rơi") in `astral_void_spire`
 * and manages its fixed 10-second Boss-stage purple lightning strike with a 2-second
 * non-directional violet light warning prioritizing initial positions of player & enemies.
 */
export class AbandonedVoidTowerHazard {
  public readonly root = new Container();
  private readonly towerGfx = new Graphics();
  private readonly auraGfx = new Graphics();
  private readonly boltGfx = new Graphics();

  public active = false;
  public towerX = 2500;
  public groundY = 560;
  public crownY = 165;
  private clock = 0;

  // Fixed lightning cycle state (only ticks while a live Boss is present).
  public phase: 'idle' | 'telegraph' | 'strike' = 'idle';
  private cycleTimer = 0;
  private strikeVisualTimer = 0;
  private strikeVisualDuration = 0.58;
  private lockedTargetX = 2500;
  private lockedTargetY = 540;
  private cachedBoltPoints: { x: number; y: number }[] = [];
  private cachedBranchPoints: { x1: number; y1: number; x2: number; y2: number }[] = [];

  constructor() {
    this.auraGfx.blendMode = 'add';
    this.boltGfx.blendMode = 'add';
    this.root.addChild(this.towerGfx);
    this.root.addChild(this.auraGfx);
    this.root.addChild(this.boltGfx);
  }

  public clear(): void {
    this.active = false;
    this.phase = 'idle';
    this.cycleTimer = 0;
    this.strikeVisualTimer = 0;
    this.cachedBoltPoints = [];
    this.cachedBranchPoints = [];
    this.towerGfx.clear();
    this.auraGfx.clear();
    this.boltGfx.clear();
  }

  public setup(centerX: number, groundY: number): void {
    this.clear();
    this.active = true;
    this.towerX = centerX + 36;
    this.groundY = groundY;
    this.crownY = groundY - 385;
    this.clock = 0;
    this.cycleTimer = 0;
    this.phase = 'idle';
    this.render();
  }

  /**
   * Advances the ambient animation & fixed Boss-stage lightning cycle.
   */
  public update(
    dt: number,
    hasLiveBoss: boolean,
    fighters: VoidTowerFighterSnapshot[],
    callbacks: VoidTowerCallbacks
  ): void {
    if (!this.active) return;
    this.clock += dt;

    if (this.phase === 'strike') {
      this.strikeVisualTimer -= dt;
      if (this.strikeVisualTimer <= 0) {
        this.phase = 'idle';
        this.cachedBoltPoints = [];
        this.cachedBranchPoints = [];
      }
    }

    if (!hasLiveBoss) {
      // Outside boss encounters, the abandoned spire remains dormant & atmospheric
      if (this.phase === 'telegraph') {
        this.phase = 'idle';
      }
      this.cycleTimer = 0;
      this.render();
      return;
    }

    const telegraphStart = VOID_TOWER_LIGHTNING_INTERVAL - VOID_TOWER_TELEGRAPH_DURATION;
    let remaining = Math.max(0, dt);
    while (remaining > 1e-9) {
      const warning = this.cycleTimer < telegraphStart - 1e-9;
      const boundary = warning ? telegraphStart : VOID_TOWER_LIGHTNING_INTERVAL;
      const step = Math.min(remaining, boundary - this.cycleTimer);
      this.cycleTimer += step;
      remaining -= step;
      if (this.cycleTimer < boundary - 1e-9) break;
      if (warning) {
        this.phase = 'telegraph';
        this.lockInitialTargetArea(fighters);
        callbacks.onTelegraphStart?.(this.towerX, this.crownY);
      } else {
        this.cycleTimer = 0;
        this.phase = 'strike';
        this.strikeVisualTimer = this.strikeVisualDuration;
        const impact = callbacks.resolveImpact?.(this.lockedTargetX, this.lockedTargetY);
        if (impact) { this.lockedTargetX = impact.x; this.lockedTargetY = impact.y; }
        this.generateBoltGeometry();
        callbacks.onLightningStrike(this.lockedTargetX, this.lockedTargetY, VOID_TOWER_STRIKE_RADIUS);
      }
    }

    this.render();
  }

  /**
   * Snapshots initial positions of living fighters (both player AND enemies/boss)
   * right when the 2s non-directional light warning starts, prioritizing pinning one of them.
   */
  private lockInitialTargetArea(fighters: VoidTowerFighterSnapshot[]): void {
    const alive = fighters.filter((f) => f.alive);
    if (alive.length > 0) {
      // Weight slightly so player & boss/enemies all have fair priority when multiple exist
      const pool: VoidTowerFighterSnapshot[] = [];
      for (const f of alive) {
        pool.push(f);
        if (f.isPlayer || f.isBoss) {
          pool.push(f);
        }
      }
      const picked = pool[Math.floor(Math.random() * pool.length)];
      this.lockedTargetX = Math.max(1150, Math.min(3850, picked.x + (Math.random() - 0.5) * 28));
      this.lockedTargetY = picked.y;
      return;
    }

    this.lockedTargetX = this.towerX + (Math.random() - 0.5) * 900;
    this.lockedTargetY = this.groundY - 24;
  }

  private generateBoltGeometry(): void {
    const pts: { x: number; y: number }[] = [];
    const branches: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const sx = this.towerX;
    const sy = this.crownY;
    const tx = this.lockedTargetX;
    const ty = this.lockedTargetY;

    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const archLift = Math.sin(t * Math.PI) * -55;
      const jitter = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 58;
      const px = sx + (tx - sx) * t + jitter;
      const py = sy + (ty - sy) * t + archLift + (i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 24);
      pts.push({ x: px, y: py });

      if (i >= 2 && i <= segs - 2 && Math.random() < 0.65) {
        const bAngle = Math.atan2(ty - sy, tx - sx) + (Math.random() < 0.5 ? -0.65 : 0.65);
        const bLen = 44 + Math.random() * 64;
        branches.push({
          x1: px,
          y1: py,
          x2: px + Math.cos(bAngle) * bLen,
          y2: py + Math.sin(bAngle) * bLen,
        });
      }
    }

    this.cachedBoltPoints = pts;
    this.cachedBranchPoints = branches;
  }

  public render(): void {
    const tg = this.towerGfx;
    const ag = this.auraGfx;
    const bg = this.boltGfx;
    tg.clear();
    ag.clear();
    bg.clear();
    if (!this.active) return;

    const tx = this.towerX;
    const baseY = this.groundY + 250;
    const cy = this.crownY;
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * 2.1);

    const isTelegraph = this.phase === 'telegraph';
    const isStrike = this.phase === 'strike';
    const telegraphProgress = isTelegraph
      ? Math.max(
          0,
          Math.min(
            1,
            (this.cycleTimer - (VOID_TOWER_LIGHTNING_INTERVAL - VOID_TOWER_TELEGRAPH_DURATION)) /
              VOID_TOWER_TELEGRAPH_DURATION
          )
        )
      : 0;

    // 1. Abandoned Ruined Void Tower Silhouette (weathered monolith behind floating rocks, zero collision)
    // Lower weathered pedestal tapering into the abyss
    const mainShaft = [
      tx - 88, baseY,
      tx - 64, this.groundY - 40,
      tx - 54, cy + 120,
      tx - 46, cy + 28,
      tx - 32, cy - 12,
      tx - 16, cy + 16, // broken jagged crown notch
      tx + 4, cy - 28,
      tx + 22, cy + 8,
      tx + 42, cy - 6,
      tx + 52, cy + 42,
      tx + 62, cy + 135,
      tx + 72, this.groundY - 30,
      tx + 96, baseY,
    ];
    tg.poly(mainShaft).fill({ color: 0x0d081c, alpha: 0.78 });
    tg.poly(mainShaft).stroke({
      width: 1.8,
      color: isTelegraph || isStrike ? 0xc084fc : 0x4c1d95,
      alpha: isTelegraph ? 0.45 + telegraphProgress * 0.45 : 0.34,
    });

    // Crumbled Gothic buttresses & side ruins
    tg.poly([
      tx - 118, this.groundY + 130,
      tx - 96, this.groundY - 120,
      tx - 78, this.groundY - 155,
      tx - 62, this.groundY - 95,
      tx - 64, this.groundY + 130,
    ]).fill({ color: 0x110a24, alpha: 0.66 });

    tg.poly([
      tx + 64, this.groundY + 140,
      tx + 72, this.groundY - 110,
      tx + 94, this.groundY - 175,
      tx + 112, this.groundY - 125,
      tx + 124, this.groundY + 140,
    ]).fill({ color: 0x110a24, alpha: 0.66 });

    // Hollowed abandoned archway & shattered windows along shaft
    const archY = this.groundY - 135;
    tg.roundRect(tx - 24, archY - 62, 48, 84, 24).fill({ color: 0x05030d, alpha: 0.76 });
    tg.roundRect(tx - 24, archY - 62, 48, 84, 24).stroke({
      width: 1.4,
      color: isTelegraph ? 0xd8b4fe : 0x6b21a8,
      alpha: isTelegraph ? 0.55 + telegraphProgress * 0.4 : 0.32,
    });

    // Cracked upper slit windows
    tg.rect(tx - 9, cy + 56, 18, 46).fill({ color: 0x04020a, alpha: 0.8 });
    tg.rect(tx - 4, cy + 60, 8, 38).fill({
      color: isTelegraph ? 0xe879f9 : 0x7e22ce,
      alpha: isTelegraph ? 0.5 + telegraphProgress * 0.5 : 0.22 + pulse * 0.14,
    });

    // Weathered stone cracks & ancient rune fissures along tower body
    const crackColor = isTelegraph || isStrike ? 0xe879f9 : 0x7c3aed;
    const crackAlpha = isTelegraph ? 0.42 + telegraphProgress * 0.52 : 0.22 + pulse * 0.12;
    tg.moveTo(tx - 38, cy + 88)
      .lineTo(tx - 18, cy + 126)
      .lineTo(tx - 26, cy + 168)
      .moveTo(tx + 34, cy + 72)
      .lineTo(tx + 16, cy + 118)
      .lineTo(tx + 30, cy + 174)
      .moveTo(tx - 12, archY + 34)
      .lineTo(tx + 8, archY + 86)
      .stroke({ width: 1.8, color: crackColor, alpha: crackAlpha });

    // Hanging broken chains swaying gently in the void wind
    const sway = Math.sin(this.clock * 1.4) * 8;
    tg.moveTo(tx - 48, cy + 44)
      .lineTo(tx - 58 + sway * 0.5, cy + 96)
      .lineTo(tx - 52 + sway, cy + 148)
      .moveTo(tx + 50, cy + 52)
      .lineTo(tx + 62 - sway * 0.4, cy + 104)
      .lineTo(tx + 58 - sway * 0.8, cy + 162)
      .stroke({ width: 1.5, color: 0x3b2a66, alpha: 0.52 });

    // Detached floating ruin fragments orbiting slowly around the broken tower crown
    for (let i = 0; i < 5; i++) {
      const a = this.clock * (0.45 + i * 0.08) + i * 1.28;
      const rx = 56 + (i % 2) * 24;
      const ry = 18 + (i % 3) * 8;
      const fx = tx + Math.cos(a) * rx;
      const fy = cy - 6 + Math.sin(a) * ry + Math.sin(this.clock * 1.9 + i) * 6;
      const sz = 7 + (i % 3) * 3.5;
      tg.poly([
        fx - sz, fy,
        fx - sz * 0.3, fy - sz * 0.85,
        fx + sz * 0.9, fy - sz * 0.25,
        fx + sz * 0.4, fy + sz * 0.85,
      ]).fill({ color: 0x1e133b, alpha: 0.78 });
      tg.poly([
        fx - sz, fy,
        fx - sz * 0.3, fy - sz * 0.85,
        fx + sz * 0.9, fy - sz * 0.25,
        fx + sz * 0.4, fy + sz * 0.85,
      ]).stroke({
        width: 1.1,
        color: isTelegraph ? 0xf0abfc : 0x8b5cf6,
        alpha: isTelegraph ? 0.75 : 0.38,
      });
    }

    // Dormant / Charged Shattered Crystal Core floating in the broken crown
    const coreBob = Math.sin(this.clock * 2.8) * 5;
    const coreY = cy - 18 + coreBob;
    const coreR = isTelegraph ? 15 + telegraphProgress * 12 : isStrike ? 28 : 11;
    tg.poly([
      tx, coreY - coreR * 1.45,
      tx + coreR * 0.78, coreY,
      tx, coreY + coreR * 1.45,
      tx - coreR * 0.78, coreY,
    ]).fill({ color: isTelegraph || isStrike ? 0xf5d0fe : 0x6d28d9, alpha: 0.86 });

    // Ambient subtle spire halo
    ag.circle(tx, coreY, 44 + pulse * 14).fill({ color: 0x7e22ce, alpha: 0.14 + pulse * 0.08 });

    // 2. NON-DIRECTIONAL 2-SECOND VIOLET LIGHT SURGE TELEGRAPH!
    // Radiates symmetrically 360° from the tower crown so player knows purple lightning is coming
    // in the next 2 seconds WITHOUT ever revealing which direction or rock will be struck!
    if (isTelegraph) {
      const rapidPulse = 0.55 + 0.45 * Math.sin(this.clock * (11 + telegraphProgress * 18));
      const glowRadius = 90 + telegraphProgress * 220;

      // Wide pulsing violet flare radiating equally in all directions
      ag.circle(tx, coreY, glowRadius).fill({
        color: 0x9333ea,
        alpha: (0.14 + telegraphProgress * 0.24) * rapidPulse,
      });
      ag.circle(tx, coreY, glowRadius * 0.56).fill({
        color: 0xd946ef,
        alpha: (0.22 + telegraphProgress * 0.34) * rapidPulse,
      });
      ag.circle(tx, coreY, 26 + telegraphProgress * 32).fill({
        color: 0xffffff,
        alpha: 0.45 + telegraphProgress * 0.48,
      });

      // Expanding symmetric concentric warning rings from the tower crown
      for (let r = 0; r < 3; r++) {
        const wave = ((this.clock * 1.85 + r * 0.33) % 1);
        const ringR = 32 + wave * (210 + telegraphProgress * 190);
        const ringAlpha = (1 - wave) * (0.42 + telegraphProgress * 0.45);
        ag.circle(tx, coreY, ringR).stroke({
          width: 2.5 + telegraphProgress * 3.5,
          color: r === 0 ? 0xf5d0fe : 0xc084fc,
          alpha: ringAlpha,
        });
      }

      // Symmetric 360° radiant violet light beams (12 evenly-spaced rays rotating slowly — zero directional hint!)
      const rayCount = 12;
      const rayLen = 135 + telegraphProgress * 265;
      for (let i = 0; i < rayCount; i++) {
        const ang = (i / rayCount) * Math.PI * 2 + this.clock * 0.75;
        const spread = 0.045 + telegraphProgress * 0.04;
        ag.poly([
          tx, coreY,
          tx + Math.cos(ang - spread) * rayLen, coreY + Math.sin(ang - spread) * rayLen,
          tx + Math.cos(ang + spread) * rayLen, coreY + Math.sin(ang + spread) * rayLen,
        ]).fill({
          color: i % 2 === 0 ? 0xc084fc : 0xe879f9,
          alpha: (0.11 + telegraphProgress * 0.22) * rapidPulse,
        });
      }

      // Crackling symmetric purple mini-arcs hugging the tower crown
      for (let a = 0; a < 6; a++) {
        const ang = this.clock * 4.2 + (a / 6) * Math.PI * 2;
        const r1 = 24 + telegraphProgress * 24;
        const r2 = 62 + telegraphProgress * 65;
        const midAng = ang + (Math.sin(this.clock * 28 + a * 3) * 0.28);
        ag.moveTo(tx + Math.cos(ang) * r1, coreY + Math.sin(ang) * r1)
          .lineTo(tx + Math.cos(midAng) * ((r1 + r2) * 0.5), coreY + Math.sin(midAng) * ((r1 + r2) * 0.5))
          .lineTo(tx + Math.cos(ang) * r2, coreY + Math.sin(ang) * r2)
          .stroke({ width: 2.2, color: 0xf5d0fe, alpha: 0.65 * rapidPulse });
      }
    }

    // 3. MASSIVE PURPLE VOID LIGHTNING BOLT STRIKE!
    if (isStrike && this.cachedBoltPoints.length >= 2) {
      const alpha = Math.max(0, Math.min(1, this.strikeVisualTimer / this.strikeVisualDuration));
      const pts = this.cachedBoltPoints;

      // Outer violet plasma bloom
      bg.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) bg.lineTo(pts[i].x, pts[i].y);
      bg.stroke({ width: 34 * alpha + 6, color: 0x9333ea, alpha: 0.45 * alpha });

      // Mid neon fuchsia bolt
      bg.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) bg.lineTo(pts[i].x, pts[i].y);
      bg.stroke({ width: 15 * alpha + 3, color: 0xe879f9, alpha: 0.82 * alpha });

      // Seering white-violet core
      bg.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) bg.lineTo(pts[i].x, pts[i].y);
      bg.stroke({ width: 5.5 * alpha + 1.5, color: 0xffffff, alpha: 0.98 * alpha });

      // Forked lightning branches
      for (const br of this.cachedBranchPoints) {
        bg.moveTo(br.x1, br.y1)
          .lineTo(br.x2, br.y2)
          .stroke({ width: 6 * alpha, color: 0xc084fc, alpha: 0.58 * alpha });
        bg.moveTo(br.x1, br.y1)
          .lineTo(br.x2, br.y2)
          .stroke({ width: 2 * alpha, color: 0xffffff, alpha: 0.92 * alpha });
      }

      // Impact explosion dome at target zone
      const expand = 1 - alpha;
      const blastR = VOID_TOWER_STRIKE_RADIUS * (0.45 + expand * 0.72);
      bg.circle(this.lockedTargetX, this.lockedTargetY - 26, blastR).fill({
        color: 0xa855f7,
        alpha: 0.34 * alpha,
      });
      bg.circle(this.lockedTargetX, this.lockedTargetY - 26, blastR * 0.55).fill({
        color: 0xf5d0fe,
        alpha: 0.55 * alpha,
      });
      bg.circle(this.lockedTargetX, this.lockedTargetY - 26, blastR * 1.05).stroke({
        width: 5 * alpha,
        color: 0xe879f9,
        alpha: 0.88 * alpha,
      });
      // Crown discharge flash
      bg.circle(tx, coreY, 85 * alpha + 18).fill({ color: 0xf0abfc, alpha: 0.55 * alpha });
    }
  }
}
