import type { ExpansionMapId } from '../../types/mapExpansion';
import { drawExpansionBackdrop, EXPANSION_PALETTES } from './expansionBackdrop';
import { Container, Graphics } from 'pixi.js';
import { ArenaThemeId } from '../types';

const ARENA_CENTER_X = 2500;

interface SwayingTuft {
  x: number;
  y: number;
  height: number;
  blades: number;
  phase: number;
  color: number;
  highlightColor: number;
  alpha: number;
}

interface WindRibbon {
  x: number;
  y: number;
  length: number;
  speed: number;
  amp: number;
  phase: number;
  alpha: number;
  color: number;
}

interface DriftingSpaceRock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  vAngle: number;
  sides: number;
  layer: 'mid' | 'near';
  color: number;
  rimColor: number;
  alpha: number;
}

interface HangingChain {
  x: number;
  topY: number;
  length: number;
  phase: number;
  speed: number;
  amp: number;
}

/** Deterministic PRNG so map backgrounds are rich, balanced, and reproducible */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Multi-layer parallax background renderer for all 5 Stickman Battle arenas.
 * - Zero collision: purely decorative, drawn strictly behind floor, platforms, fighters, and VFX.
 * - Depth lighting:
 *   - Dark / Space maps: Far = dark & soft/hazy, Near = brighter rim-lit & sharper.
 *   - Daytime map (Sakura Ruins): Far fades into bright warm sky color (atmospheric perspective).
 * - Visual clarity: no glowing flat horizontal edges at jumpable heights so props never look standable.
 */
export class ArenaParallaxBackdrop {
  public readonly root = new Container();

  private readonly skyGfx = new Graphics();
  private readonly farContainer = new Container();
  private readonly farGfx = new Graphics();
  private readonly farDynamicGfx = new Graphics();
  private readonly farHazeGfx = new Graphics();

  private readonly midContainer = new Container();
  private readonly midGfx = new Graphics();
  private readonly midDynamicGfx = new Graphics();
  private readonly midHazeGfx = new Graphics();

  private readonly nearContainer = new Container();
  private readonly nearGfx = new Graphics();
  private readonly nearDynamicGfx = new Graphics();

  private expansionSeed = 0;
  private themeId: ArenaThemeId | ExpansionMapId = 'crimson_moon';
  private overrideScene: 'enader_city' | null = null;
  private readonly groundY: number;

  private tufts: SwayingTuft[] = [];
  private windRibbons: WindRibbon[] = [];
  private spaceRocks: DriftingSpaceRock[] = [];
  private chains: HangingChain[] = [];
  private lightningFlash = 0;
  private lightningCooldown = 2.4;
  private lightningX = 0;

  constructor(groundY = 560) {
    this.groundY = groundY;

    this.farContainer.addChild(this.farGfx);
    this.farContainer.addChild(this.farDynamicGfx);

    this.midContainer.addChild(this.midGfx);
    this.midContainer.addChild(this.midDynamicGfx);

    this.nearContainer.addChild(this.nearGfx);
    this.nearContainer.addChild(this.nearDynamicGfx);

    this.root.addChild(this.skyGfx);
    this.root.addChild(this.farContainer);
    this.root.addChild(this.farHazeGfx);
    this.root.addChild(this.midContainer);
    this.root.addChild(this.midHazeGfx);
    this.root.addChild(this.nearContainer);

    this.setTheme('crimson_moon');
  }

  public setTheme(themeId: ArenaThemeId | ExpansionMapId, seed = 0): void {
    this.expansionSeed = seed;
    this.themeId = themeId;
    this.rebuildBackdrop();
  }

  public setOverrideScene(scene: 'enader_city' | null): void {
    if (this.overrideScene === scene) return;
    this.overrideScene = scene;
    this.rebuildBackdrop();
  }

  public getOverrideScene(): 'enader_city' | null {
    return this.overrideScene;
  }

  private rebuildBackdrop(): void {
    this.tufts = [];
    this.windRibbons = [];
    this.spaceRocks = [];
    this.chains = [];
    this.lightningFlash = 0;
    this.lightningCooldown = 1.8;

    this.skyGfx.clear();
    this.farGfx.clear();
    this.farDynamicGfx.clear();
    this.farHazeGfx.clear();
    this.midGfx.clear();
    this.midDynamicGfx.clear();
    this.midHazeGfx.clear();
    this.nearGfx.clear();
    this.nearDynamicGfx.clear();

    if (this.overrideScene === 'enader_city') {
      this.buildEnaderCity();
      return;
    }

    switch (this.themeId) {
      case 'map6':
      case 'map7':
      case 'map8':
      case 'map9':
      case 'map10':
      case 'map11':
      case 'map12': {
        const { sky, mist, dark } = EXPANSION_PALETTES[this.themeId];
        this.drawSmoothSkyGradient([
          { y: -1800, color: sky[0] }, { y: -180, color: sky[0] },
          { y: 145, color: sky[1] }, { y: 375, color: sky[2] }, { y: 660, color: dark },
        ]);
        drawExpansionBackdrop(this.themeId, this.expansionSeed, this.groundY, this.farGfx, this.midGfx, this.nearGfx);
        this.drawAtmosphericVeil(this.farHazeGfx, mist, 20, 600, 0, 0.34);
        this.drawAtmosphericVeil(this.midHazeGfx, dark, 180, 640, 0, 0.8);
        break;
      }
      case 'sakura_ruins':
        this.buildSakuraDaytime();
        break;
      case 'thunder_citadel':
        this.buildThunderCitadel();
        break;
      case 'obsidian_foundry':
        this.buildObsidianFoundry();
        break;
      case 'astral_void_spire':
        this.buildAstralVoidSpire();
        break;
      case 'crimson_moon':
      default:
        this.buildCrimsonMoon();
        break;
    }
  }

  public update(dt: number, cameraX: number, clock: number, halfWidth: number): void {
    const offsetFromCenter = cameraX - ARENA_CENTER_X;

    // Sky & atmospheric veil strips stay centered on camera
    this.skyGfx.x = cameraX;
    this.farHazeGfx.x = cameraX;
    this.midHazeGfx.x = cameraX;

    // 3 distinct parallax speeds: Far (0.12x), Mid (0.32x), Near (0.58x)
    this.farContainer.x = cameraX - offsetFromCenter * 0.12;
    this.midContainer.x = cameraX - offsetFromCenter * 0.32;
    this.nearContainer.x = cameraX - offsetFromCenter * 0.58;

    this.updateDynamicDetails(dt, clock, cameraX - this.nearContainer.x, halfWidth);
  }

  // ==================== SHARED GRADIENT & SHAPE HELPERS ====================

  private drawSmoothSkyGradient(stops: Array<{ y: number; color: number }>): void {
    const g = this.skyGfx;
    const left = -2800;
    const width = 5600;
    const slicesPerSegment = this.expansionSeed ? 56 : 14;

    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      const segH = b.y - a.y;
      const stepH = segH / slicesPerSegment;
      for (let s = 0; s < slicesPerSegment; s++) {
        const t = s / slicesPerSegment;
        const col = this.lerpColor(a.color, b.color, t);
        g.rect(left, a.y + s * stepH, width, stepH + 1.5).fill({ color: col });
      }
    }
    const last = stops[stops.length - 1];
    g.rect(left, last.y, width, 900).fill({ color: last.color });
  }

  private drawAtmosphericVeil(
    target: Graphics,
    color: number,
    topY: number,
    bottomY: number,
    topAlpha: number,
    bottomAlpha: number
  ): void {
    const left = -2800;
    const width = 5600;
    const steps = this.expansionSeed ? 30 : 10;
    const stepH = (bottomY - topY) / steps;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const a = topAlpha + (bottomAlpha - topAlpha) * t;
      if (a <= 0.004) continue;
      target.rect(left, topY + i * stepH, width, stepH + 1).fill({ color, alpha: a });
    }
  }

  private drawMountainRange(
    g: Graphics,
    rng: () => number,
    minX: number,
    maxX: number,
    baseY: number,
    minH: number,
    maxH: number,
    stepMin: number,
    stepMax: number,
    fillColor: number,
    alpha: number,
    ridgeColor?: number,
    ridgeAlpha = 0
  ): void {
    const pts: Array<{ x: number; y: number }> = [];
    let x = minX;
    pts.push({ x, y: baseY - minH * 0.45 });
    while (x < maxX) {
      x += stepMin + rng() * (stepMax - stepMin);
      const peakH = minH + rng() * (maxH - minH);
      pts.push({ x: Math.min(maxX, x), y: baseY - peakH });
    }

    g.moveTo(minX, baseY + 120);
    for (const p of pts) {
      g.lineTo(p.x, p.y);
    }
    g.lineTo(maxX, baseY + 120);
    g.closePath();
    g.fill({ color: fillColor, alpha });

    if (ridgeColor !== undefined && ridgeAlpha > 0) {
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        g.lineTo(pts[i].x, pts[i].y);
      }
      g.stroke({ width: 2, color: ridgeColor, alpha: ridgeAlpha });
    }
  }

  private lerpColor(c1: number, c2: number, t: number): number {
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff;
    const g2 = (c2 >> 8) & 0xff;
    const b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
  }

  // ==================== MAP 1: ĐÊM TRĂNG ĐỎ (Tối / Đêm) ====================
  private buildCrimsonMoon(): void {
    const gy = this.groundY;
    const rng = createRng(101);

    // Smooth dark crimson-indigo night sky
    this.drawSmoothSkyGradient([
      { y: -900, color: 0x05050d },
      { y: -260, color: 0x0d0919 },
      { y: 120, color: 0x1b0d20 },
      { y: 380, color: 0x2c1121 },
      { y: gy + 20, color: 0x1a0b15 },
    ]);

    // FAR (0.12x): Dark, hazy blood moon + distant dark jagged peaks + thin night clouds
    const far = this.farGfx;
    const moonX = 240;
    const moonY = gy - 410;
    // Soft moon halo rings (no BlurFilter needed, zero GPU limit risk)
    far.circle(moonX, moonY, 220).fill({ color: 0x991b1b, alpha: 0.09 });
    far.circle(moonX, moonY, 155).fill({ color: 0xdc2626, alpha: 0.14 });
    far.circle(moonX, moonY, 104).fill({ color: 0xef4444, alpha: 0.24 });
    far.circle(moonX, moonY, 82).fill({ color: 0xb91c1c, alpha: 0.72 });
    far.circle(moonX - 18, moonY - 14, 62).fill({ color: 0xf97316, alpha: 0.18 });
    // Subtle dark craters
    far.circle(moonX + 20, moonY - 18, 16).fill({ color: 0x450a0a, alpha: 0.34 });
    far.circle(moonX - 24, moonY + 20, 22).fill({ color: 0x450a0a, alpha: 0.28 });

    // Distant drifting cloud wisps partially veiling the moon
    for (let i = 0; i < 16; i++) {
      const cx = -2400 + i * 330 + (rng() - 0.5) * 140;
      const cy = gy - 260 - rng() * 260;
      const rw = 140 + rng() * 190;
      const rh = 14 + rng() * 22;
      far.ellipse(cx, cy, rw, rh).fill({ color: 0x090713, alpha: 0.42 });
    }

    this.drawMountainRange(far, rng, -2800, 2800, gy + 10, 120, 310, 130, 260, 0x0c0714, 0.88);
    this.drawAtmosphericVeil(this.farHazeGfx, 0x180b1c, gy - 320, gy + 20, 0.05, 0.42);

    // MID (0.32x): Ruined ancient pagoda towers, curved shrine eaves, weathered Torii silhouettes
    const mid = this.midGfx;
    this.drawMountainRange(mid, rng, -3200, 3200, gy + 10, 58, 155, 110, 220, 0x130b1b, 0.92);

    for (let x = -2800; x <= 2800; x += 380 + Math.floor(rng() * 190)) {
      const pick = rng();
      if (pick < 0.36) {
        // Multi-tiered ruined pagoda silhouette (tapered roof tiers, clearly background)
        const tiers = 3 + Math.floor(rng() * 2);
        const baseW = 78 + rng() * 30;
        let curY = gy - 8;
        for (let t = 0; t < tiers; t++) {
          const w = baseW * (1 - t * 0.2);
          const h = 44 - t * 5;
          mid.rect(x - w * 0.36, curY - h, w * 0.72, h).fill({ color: 0x180d1e, alpha: 0.94 });
          // Upturned pagoda roof triangle (sloped, never flat)
          mid.moveTo(x - w * 0.68, curY - h + 6)
            .lineTo(x, curY - h - 22)
            .lineTo(x + w * 0.68, curY - h + 6)
            .closePath()
            .fill({ color: 0x1e0f24, alpha: 0.95 });
          // Faint warm moonlit rim on roof slope
          mid.moveTo(x - w * 0.62, curY - h + 4)
            .lineTo(x, curY - h - 22)
            .lineTo(x + w * 0.62, curY - h + 4)
            .stroke({ width: 1.2, color: 0xf97316, alpha: 0.2 });
          curY -= h + 8;
        }
        // Spire tip
        mid.moveTo(x, curY).lineTo(x, curY - 30).stroke({ width: 2.5, color: 0x2a142c, alpha: 0.9 });
      } else if (pick < 0.68) {
        // Old crooked Torii gate silhouette in distance
        const gateH = 128 + rng() * 44;
        const gateW = 92 + rng() * 30;
        const lean = (rng() - 0.5) * 10;
        mid.rect(x - gateW * 0.34, gy - gateH, 10, gateH).fill({ color: 0x190d1f, alpha: 0.92 });
        mid.rect(x + gateW * 0.34 - 10, gy - gateH + 4, 10, gateH).fill({ color: 0x190d1f, alpha: 0.92 });
        mid.moveTo(x - gateW * 0.56, gy - gateH - 6)
          .lineTo(x + lean, gy - gateH + 4)
          .lineTo(x + gateW * 0.56, gy - gateH - 10)
          .lineTo(x + gateW * 0.52, gy - gateH + 10)
          .lineTo(x - gateW * 0.52, gy - gateH + 10)
          .closePath()
          .fill({ color: 0x221024, alpha: 0.94 });
      } else {
        // Abandoned crooked shrine wall & dead pine silhouette
        const wallW = 110 + rng() * 50;
        const wallH = 62 + rng() * 38;
        mid.moveTo(x - wallW * 0.5, gy)
          .lineTo(x - wallW * 0.48, gy - wallH)
          .lineTo(x - wallW * 0.1, gy - wallH + 16)
          .lineTo(x + wallW * 0.2, gy - wallH * 0.55)
          .lineTo(x + wallW * 0.5, gy - wallH * 0.2)
          .lineTo(x + wallW * 0.5, gy)
          .closePath()
          .fill({ color: 0x160c1c, alpha: 0.9 });
      }
    }

    this.drawAtmosphericVeil(this.midHazeGfx, 0x230d1d, gy - 210, gy + 15, 0.0, 0.3);

    // NEAR (0.58x): Sharper rim-lit moss gravestones, broken stone lanterns, broken wooden fence, swaying dry grass
    const near = this.nearGfx;
    for (let x = -3500; x <= 3500; x += 210 + Math.floor(rng() * 140)) {
      const pick = rng();
      if (pick < 0.34) {
        // Broken stone lantern with subtle warm ember inside
        const h = 48 + rng() * 24;
        near.moveTo(x - 14, gy)
          .lineTo(x - 9, gy - h)
          .lineTo(x + 9, gy - h)
          .lineTo(x + 14, gy)
          .closePath()
          .fill({ color: 0x231326, alpha: 0.95 });
        near.moveTo(x - 20, gy - h)
          .lineTo(x, gy - h - 14)
          .lineTo(x + 20, gy - h)
          .closePath()
          .fill({ color: 0x2c172e, alpha: 0.95 });
        near.circle(x, gy - h + 7, 4.5).fill({ color: 0xf97316, alpha: 0.55 });
        near.circle(x, gy - h + 7, 13).fill({ color: 0xf97316, alpha: 0.14 });
      } else if (pick < 0.68) {
        // Tilted weathered stone tablet / boulder (low & angled)
        const w = 24 + rng() * 22;
        const h = 34 + rng() * 26;
        const tilt = (rng() - 0.5) * 10;
        near.moveTo(x - w * 0.5, gy)
          .lineTo(x - w * 0.42 + tilt, gy - h)
          .lineTo(x + tilt * 0.6, gy - h - 7)
          .lineTo(x + w * 0.42 + tilt, gy - h + 4)
          .lineTo(x + w * 0.52, gy)
          .closePath()
          .fill({ color: 0x211224, alpha: 0.94 });
        near.moveTo(x - w * 0.42 + tilt, gy - h)
          .lineTo(x + tilt * 0.6, gy - h - 7)
          .lineTo(x + w * 0.42 + tilt, gy - h + 4)
          .stroke({ width: 1.4, color: 0xfb923c, alpha: 0.36 });
      } else {
        // Broken wooden shrine fence posts
        const posts = 3 + Math.floor(rng() * 3);
        for (let p = 0; p < posts; p++) {
          const px = x + p * 22;
          const ph = 24 + rng() * 20;
          const lean = (rng() - 0.5) * 6;
          near.moveTo(px, gy).lineTo(px + lean, gy - ph).stroke({ width: 4, color: 0x281426, alpha: 0.92 });
        }
        near.moveTo(x - 4, gy - 16)
          .lineTo(x + (posts - 1) * 22 + 4, gy - 20)
          .stroke({ width: 2.2, color: 0x381b30, alpha: 0.85 });
      }
    }

    // Swaying dry grass tufts near ground
    for (let x = -3500; x <= 3500; x += 95 + Math.floor(rng() * 85)) {
      this.tufts.push({
        x,
        y: gy + 2,
        height: 16 + rng() * 22,
        blades: 3 + Math.floor(rng() * 3),
        phase: rng() * Math.PI * 2,
        color: 0x2e1528,
        highlightColor: 0xf97316,
        alpha: 0.82,
      });
    }

    // Night wind ribbons
    for (let i = 0; i < 14; i++) {
      this.windRibbons.push({
        x: -2400 + rng() * 4800,
        y: gy - 70 - rng() * 360,
        length: 90 + rng() * 140,
        speed: 140 + rng() * 120,
        amp: 6 + rng() * 10,
        phase: rng() * Math.PI * 2,
        alpha: 0.11 + rng() * 0.08,
        color: 0xfdba74,
      });
    }
  }

  // ==================== MAP 2: RỪNG ANH ĐÀO (Ban ngày / Chiều sáng ấm) ====================
  private buildSakuraDaytime(): void {
    const gy = this.groundY;
    const rng = createRng(202);

    // Daytime / warm golden-blossom afternoon sky (atmospheric light perspective)
    this.drawSmoothSkyGradient([
      { y: -900, color: 0x6ea8d6 }, // soft azure zenith
      { y: -320, color: 0x9ec5e6 }, // clear pastel sky blue
      { y: 60, color: 0xe6c7d9 },   // warm blossom rose-lavender
      { y: 310, color: 0xf7d6c4 },  // soft peach afternoon glow
      { y: gy + 20, color: 0xfbe5d0 }, // warm sunlit horizon haze
    ]);

    // FAR (0.12x): Warm afternoon sun + pale clouds + distant mountains fading into sky haze
    const far = this.farGfx;
    const sunX = 360;
    const sunY = gy - 380;
    far.circle(sunX, sunY, 250).fill({ color: 0xfff7ed, alpha: 0.16 });
    far.circle(sunX, sunY, 160).fill({ color: 0xfef3c7, alpha: 0.24 });
    far.circle(sunX, sunY, 84).fill({ color: 0xfffbeb, alpha: 0.62 });

    // Soft bright sunlit clouds
    for (let i = 0; i < 18; i++) {
      const cx = -2500 + i * 300 + (rng() - 0.5) * 140;
      const cy = gy - 320 - rng() * 240;
      const rw = 110 + rng() * 160;
      const rh = 20 + rng() * 24;
      far.ellipse(cx, cy, rw, rh).fill({ color: 0xfff5f7, alpha: 0.42 });
      far.ellipse(cx + rw * 0.25, cy - rh * 0.35, rw * 0.55, rh * 0.72).fill({ color: 0xffffff, alpha: 0.34 });
    }

    // Far mountain range: very pale blue-lavender fading into sky!
    this.drawMountainRange(far, rng, -2800, 2800, gy + 10, 140, 320, 150, 280, 0x9db0cc, 0.58);
    // Second distant ridge slightly warmer & more defined
    this.drawMountainRange(far, rng, -2800, 2800, gy + 10, 85, 205, 130, 240, 0xb8a3be, 0.55);

    // Bright horizon haze veil blending far mountains seamlessly into sky color
    this.drawAtmosphericVeil(this.farHazeGfx, 0xf7d9cb, gy - 300, gy + 20, 0.08, 0.5);

    // MID (0.32x): Layered pink sakura groves, distant wooden pavilion & arched bridge
    const mid = this.midGfx;
    // Soft rolling hills in dusty rose-violet
    this.drawMountainRange(mid, rng, -3200, 3200, gy + 10, 48, 120, 140, 240, 0x8f6b85, 0.52);

    // Diagonal warm sunbeams softly slanting behind mid trees
    for (let sx = -2400; sx <= 2400; sx += 580) {
      mid.moveTo(sx, gy - 640)
        .lineTo(sx + 130, gy - 640)
        .lineTo(sx - 120, gy + 10)
        .lineTo(sx - 230, gy + 10)
        .closePath()
        .fill({ color: 0xfff7ed, alpha: 0.07 });
    }

    // Mid cherry blossom trees & wooden pavilions
    for (let x = -2900; x <= 2900; x += 260 + Math.floor(rng() * 140)) {
      const pick = rng();
      if (pick < 0.74) {
        // Sakura tree trunk + multi-cloud blossom canopy (organic, rounded, never platform-like)
        const trunkH = 95 + rng() * 75;
        const lean = (rng() - 0.5) * 26;
        mid.moveTo(x - 7, gy)
          .lineTo(x - 3 + lean, gy - trunkH)
          .lineTo(x + 4 + lean, gy - trunkH)
          .lineTo(x + 9, gy)
          .closePath()
          .fill({ color: 0x5c3e4f, alpha: 0.78 });
        // Blossom puffs
        const cx = x + lean;
        const cy = gy - trunkH;
        const r = 42 + rng() * 34;
        mid.circle(cx - r * 0.55, cy + 8, r * 0.72).fill({ color: 0xe89ab8, alpha: 0.68 });
        mid.circle(cx + r * 0.55, cy + 6, r * 0.68).fill({ color: 0xf4b6ce, alpha: 0.66 });
        mid.circle(cx, cy - r * 0.25, r * 0.85).fill({ color: 0xf9c8db, alpha: 0.72 });
      } else {
        // Distant sunlit garden pavilion / arched wooden bridge silhouette
        const pw = 104 + rng() * 32;
        const ph = 74 + rng() * 24;
        mid.rect(x - pw * 0.34, gy - ph, 7, ph).fill({ color: 0x6b4557, alpha: 0.76 });
        mid.rect(x + pw * 0.34 - 7, gy - ph, 7, ph).fill({ color: 0x6b4557, alpha: 0.76 });
        mid.moveTo(x - pw * 0.58, gy - ph + 6)
          .lineTo(x, gy - ph - 32)
          .lineTo(x + pw * 0.58, gy - ph + 6)
          .closePath()
          .fill({ color: 0x593a4b, alpha: 0.8 });
      }
    }

    // Subtle warm haze separating mid layer from foreground combat
    this.drawAtmosphericVeil(this.midHazeGfx, 0xfbe1d4, gy - 200, gy + 15, 0.03, 0.26);

    // NEAR (0.58x): Richer, sharper foreground cherry trunks, mossy boulders, low wooden gates & swaying grass
    const near = this.nearGfx;
    for (let x = -3500; x <= 3500; x += 250 + Math.floor(rng() * 150)) {
      const pick = rng();
      if (pick < 0.42) {
        // Mossy river boulders at ground level
        const rw = 36 + rng() * 32;
        const rh = 20 + rng() * 18;
        near.ellipse(x, gy - rh * 0.35, rw * 0.55, rh * 0.65).fill({ color: 0x4b4252, alpha: 0.88 });
        near.ellipse(x - rw * 0.1, gy - rh * 0.55, rw * 0.36, rh * 0.35).fill({ color: 0x6b7c5c, alpha: 0.55 });
      } else if (pick < 0.76) {
        // Leaning near sakura trunk framing the edges (canopy high above combat or soft behind)
        const lean = (rng() < 0.5 ? -1 : 1) * (18 + rng() * 24);
        const h = 150 + rng() * 70;
        near.moveTo(x - 11, gy)
          .lineTo(x - 5 + lean, gy - h)
          .lineTo(x + 6 + lean, gy - h)
          .lineTo(x + 13, gy)
          .closePath()
          .fill({ color: 0x452a38, alpha: 0.86 });
        near.circle(x + lean, gy - h - 10, 56 + rng() * 22).fill({ color: 0xf472b6, alpha: 0.42 });
        near.circle(x + lean + 26, gy - h + 6, 42).fill({ color: 0xfbcfe8, alpha: 0.4 });
      } else {
        // Low garden wooden fence & stone lantern
        near.rect(x - 24, gy - 28, 5, 28).fill({ color: 0x5c3641, alpha: 0.88 });
        near.rect(x + 19, gy - 28, 5, 28).fill({ color: 0x5c3641, alpha: 0.88 });
        near.rect(x - 28, gy - 22, 56, 4).fill({ color: 0x6e414d, alpha: 0.86 });
        near.rect(x - 28, gy - 12, 56, 3.5).fill({ color: 0x6e414d, alpha: 0.82 });
      }
    }

    // Lush swaying sunlit grass tufts along the horizon
    for (let x = -3500; x <= 3500; x += 72 + Math.floor(rng() * 64)) {
      this.tufts.push({
        x,
        y: gy + 2,
        height: 18 + rng() * 24,
        blades: 4 + Math.floor(rng() * 3),
        phase: rng() * Math.PI * 2,
        color: 0x4d6b47,
        highlightColor: 0xa3c977,
        alpha: 0.86,
      });
    }

    // Gentle sunlit breeze ribbons & floating grass wisps
    for (let i = 0; i < 18; i++) {
      this.windRibbons.push({
        x: -2400 + rng() * 4800,
        y: gy - 50 - rng() * 380,
        length: 85 + rng() * 145,
        speed: 120 + rng() * 110,
        amp: 8 + rng() * 12,
        phase: rng() * Math.PI * 2,
        alpha: 0.18 + rng() * 0.12,
        color: 0xfff1f2,
      });
    }
  }

  // ==================== MAP 3: ĐỈNH LÔI ĐÀI CỔ (Tối / Bão điện) ====================
  private buildThunderCitadel(): void {
    const gy = this.groundY;
    const rng = createRng(303);

    this.drawSmoothSkyGradient([
      { y: -900, color: 0x030712 },
      { y: -280, color: 0x071124 },
      { y: 100, color: 0x0d1d38 },
      { y: 360, color: 0x122645 },
      { y: gy + 20, color: 0x0a162b },
    ]);

    // FAR (0.12x): Heavy storm cloud banks & towering craggy peaks
    const far = this.farGfx;
    for (let i = 0; i < 18; i++) {
      const cx = -2500 + i * 300 + (rng() - 0.5) * 120;
      const cy = gy - 320 - rng() * 240;
      far.ellipse(cx, cy, 170 + rng() * 170, 34 + rng() * 36).fill({ color: 0x050b18, alpha: 0.65 });
    }
    this.drawMountainRange(far, rng, -2800, 2800, gy + 10, 150, 350, 110, 220, 0x081326, 0.9);
    this.drawAtmosphericVeil(this.farHazeGfx, 0x0c1b33, gy - 300, gy + 20, 0.06, 0.44);

    // MID (0.32x): Ruined fortress battlements, crooked giant lightning spires, distant rune circles
    const mid = this.midGfx;
    this.drawMountainRange(mid, rng, -3200, 3200, gy + 10, 62, 165, 110, 210, 0x0c192e, 0.92);

    for (let x = -2800; x <= 2800; x += 360 + Math.floor(rng() * 180)) {
      const pick = rng();
      if (pick < 0.45) {
        // Giant crooked ancient lightning spire
        const h = 210 + rng() * 120;
        const lean = (rng() - 0.5) * 28;
        mid.moveTo(x - 24, gy)
          .lineTo(x - 8 + lean, gy - h)
          .lineTo(x + 8 + lean, gy - h)
          .lineTo(x + 24, gy)
          .closePath()
          .fill({ color: 0x10223d, alpha: 0.94 });
        // Broken conductor rings
        mid.ellipse(x + lean * 0.78, gy - h * 0.78, 30, 8).stroke({ width: 2, color: 0x38bdf8, alpha: 0.25 });
        mid.circle(x + lean, gy - h - 6, 7).fill({ color: 0x38bdf8, alpha: 0.35 });
      } else {
        // Shattered citadel ruin wall
        const w = 130 + rng() * 70;
        const h = 100 + rng() * 70;
        mid.moveTo(x - w * 0.5, gy)
          .lineTo(x - w * 0.46, gy - h)
          .lineTo(x - w * 0.2, gy - h + 22)
          .lineTo(x, gy - h * 0.82)
          .lineTo(x + w * 0.28, gy - h * 0.48)
          .lineTo(x + w * 0.5, gy - h * 0.25)
          .lineTo(x + w * 0.5, gy)
          .closePath()
          .fill({ color: 0x0e1d36, alpha: 0.92 });
        // Faint rune ring behind ruin
        if (rng() < 0.5) {
          mid.circle(x, gy - h * 0.55, 42).stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.16 });
        }
      }
    }
    this.drawAtmosphericVeil(this.midHazeGfx, 0x0f2340, gy - 200, gy + 15, 0.0, 0.3);

    // NEAR (0.58x): Cracked boulders, low snapped stone pillars, bent iron rods & storm-whipped reeds
    const near = this.nearGfx;
    for (let x = -3500; x <= 3500; x += 210 + Math.floor(rng() * 140)) {
      const pick = rng();
      if (pick < 0.5) {
        // Sharp jagged storm rock with cool cyan rim
        const w = 38 + rng() * 34;
        const h = 26 + rng() * 28;
        near.moveTo(x - w * 0.5, gy)
          .lineTo(x - w * 0.26, gy - h)
          .lineTo(x + w * 0.14, gy - h * 0.72)
          .lineTo(x + w * 0.5, gy)
          .closePath()
          .fill({ color: 0x132642, alpha: 0.95 });
        near.moveTo(x - w * 0.26, gy - h)
          .lineTo(x + w * 0.14, gy - h * 0.72)
          .stroke({ width: 1.6, color: 0x7dd3fc, alpha: 0.42 });
      } else {
        // Snapped pillar base & bent metal rod
        const h = 38 + rng() * 28;
        near.moveTo(x - 12, gy)
          .lineTo(x - 10, gy - h)
          .lineTo(x + 10, gy - h + 10)
          .lineTo(x + 12, gy)
          .closePath()
          .fill({ color: 0x162b4a, alpha: 0.94 });
        near.moveTo(x, gy - h + 4)
          .lineTo(x + 12, gy - h - 18)
          .stroke({ width: 2, color: 0x38bdf8, alpha: 0.48 });
      }
    }

    for (let x = -3500; x <= 3500; x += 110 + Math.floor(rng() * 90)) {
      this.tufts.push({
        x,
        y: gy + 2,
        height: 15 + rng() * 18,
        blades: 3 + Math.floor(rng() * 2),
        phase: rng() * Math.PI * 2,
        color: 0x162d4c,
        highlightColor: 0x38bdf8,
        alpha: 0.8,
      });
    }

    // Fast slanted storm wind / mist streaks
    for (let i = 0; i < 20; i++) {
      this.windRibbons.push({
        x: -2400 + rng() * 4800,
        y: gy - 60 - rng() * 420,
        length: 110 + rng() * 160,
        speed: 260 + rng() * 180,
        amp: 4 + rng() * 6,
        phase: rng() * Math.PI * 2,
        alpha: 0.13 + rng() * 0.1,
        color: 0xbae6fd,
      });
    }
  }

  // ==================== MAP 4: HẦM LÒ HUYẾT THIẾT (Tối / Lò rèn dung nham) ====================
  private buildObsidianFoundry(): void {
    const gy = this.groundY;
    const rng = createRng(404);

    this.drawSmoothSkyGradient([
      { y: -900, color: 0x070304 },
      { y: -260, color: 0x130607 },
      { y: 120, color: 0x220909 },
      { y: 380, color: 0x38100c },
      { y: gy + 20, color: 0x45140c },
    ]);

    // FAR (0.12x): Cavern walls & distant glowing lava waterfalls veiled in smoke
    const far = this.farGfx;
    this.drawMountainRange(far, rng, -2800, 2800, gy + 10, 170, 380, 140, 260, 0x120607, 0.92);
    // Distant magma falls
    for (let lx = -2100; lx <= 2100; lx += 720 + Math.floor(rng() * 300)) {
      const lw = 20 + rng() * 26;
      far.rect(lx - lw * 0.5, gy - 340, lw, 350).fill({ color: 0xef4444, alpha: 0.22 });
      far.rect(lx - lw * 0.22, gy - 340, lw * 0.44, 350).fill({ color: 0xfbbf24, alpha: 0.26 });
    }
    this.drawAtmosphericVeil(this.farHazeGfx, 0x260908, gy - 320, gy + 20, 0.1, 0.48);

    // MID (0.32x): Abandoned industrial foundry buildings, smokestacks, iron trusses & swaying chains
    const mid = this.midGfx;
    for (let x = -2900; x <= 2900; x += 360 + Math.floor(rng() * 180)) {
      const pick = rng();
      if (pick < 0.45) {
        // Abandoned foundry warehouse + angled broken roof + smokestack
        const w = 135 + rng() * 75;
        const h = 115 + rng() * 65;
        mid.moveTo(x - w * 0.5, gy)
          .lineTo(x - w * 0.5, gy - h)
          .lineTo(x + w * 0.08, gy - h - 26)
          .lineTo(x + w * 0.5, gy - h + 14)
          .lineTo(x + w * 0.5, gy)
          .closePath()
          .fill({ color: 0x1c0a0a, alpha: 0.94 });
        // Dim furnace windows
        for (let wx = -1; wx <= 1; wx++) {
          mid.rect(x + wx * 32 - 8, gy - h * 0.55, 16, 22).fill({ color: 0xdc2626, alpha: 0.24 });
        }
        // Tall tapered chimney
        const cx = x + w * 0.24;
        mid.moveTo(cx - 14, gy - h + 10)
          .lineTo(cx - 9, gy - h - 125)
          .lineTo(cx + 9, gy - h - 125)
          .lineTo(cx + 14, gy - h + 10)
          .closePath()
          .fill({ color: 0x180808, alpha: 0.94 });
      } else {
        // Giant rusted forge arch / steel support frame
        const span = 120 + rng() * 50;
        const h = 180 + rng() * 80;
        mid.moveTo(x - span * 0.5, gy).lineTo(x - span * 0.3, gy - h).stroke({ width: 12, color: 0x200b0b, alpha: 0.92 });
        mid.moveTo(x + span * 0.5, gy).lineTo(x + span * 0.3, gy - h).stroke({ width: 12, color: 0x200b0b, alpha: 0.92 });
        mid.moveTo(x - span * 0.35, gy - h + 20)
          .lineTo(x + span * 0.35, gy - h + 50)
          .stroke({ width: 7, color: 0x290e0d, alpha: 0.88 });
      }
    }

    // Swaying overhead foundry chains (animated in midDynamicGfx)
    for (let cx = -2800; cx <= 2800; cx += 420 + Math.floor(rng() * 190)) {
      this.chains.push({
        x: cx,
        topY: gy - 540,
        length: 190 + rng() * 180,
        phase: rng() * Math.PI * 2,
        speed: 0.9 + rng() * 0.6,
        amp: 14 + rng() * 16,
      });
    }

    this.drawAtmosphericVeil(this.midHazeGfx, 0x3b100b, gy - 190, gy + 15, 0.0, 0.34);

    // NEAR (0.58x): Slag mounds, shattered gears, cracked brick ruins lit from below by ember glow
    const near = this.nearGfx;
    for (let x = -3500; x <= 3500; x += 220 + Math.floor(rng() * 140)) {
      const pick = rng();
      if (pick < 0.45) {
        // Broken half-gear sticking out of ground
        const r = 24 + rng() * 18;
        near.circle(x, gy - 4, r).fill({ color: 0x291110, alpha: 0.94 });
        near.circle(x, gy - 4, r * 0.45).fill({ color: 0x130606, alpha: 0.95 });
        near.circle(x, gy - 4, r).stroke({ width: 2.2, color: 0xf97316, alpha: 0.36 });
      } else {
        // Jagged obsidian slag pile with faint glowing fissure
        const w = 44 + rng() * 36;
        const h = 24 + rng() * 24;
        near.moveTo(x - w * 0.5, gy)
          .lineTo(x - w * 0.2, gy - h)
          .lineTo(x + w * 0.22, gy - h * 0.68)
          .lineTo(x + w * 0.5, gy)
          .closePath()
          .fill({ color: 0x240e0e, alpha: 0.95 });
        near.moveTo(x - w * 0.14, gy - h * 0.78)
          .lineTo(x + w * 0.05, gy - 4)
          .stroke({ width: 1.6, color: 0xfbbf24, alpha: 0.45 });
      }
    }
  }

  // ==================== MAP 5: THÁP HƯ KHÔNG (Vũ trụ tối / Đá bay không gian) ====================
  private buildAstralVoidSpire(): void {
    const gy = this.groundY;
    const rng = createRng(505);

    this.drawSmoothSkyGradient([
      { y: -900, color: 0x020208 },
      { y: -280, color: 0x070518 },
      { y: 120, color: 0x100a2a },
      { y: 380, color: 0x170e38 },
      { y: gy + 20, color: 0x090518 },
    ]);

    // FAR (0.12x): Deep dark nebulae, distant starfield, eclipse planet & broken cosmic ring
    const far = this.farGfx;
    // Soft nebula washes
    const nebulae = [
      { x: -1100, y: gy - 340, rx: 420, ry: 170, col: 0x4c1d95, a: 0.16 },
      { x: 180, y: gy - 410, rx: 520, ry: 210, col: 0x6d28d9, a: 0.15 },
      { x: 1200, y: gy - 290, rx: 390, ry: 150, col: 0x1d4ed8, a: 0.13 },
    ];
    for (const n of nebulae) {
      far.ellipse(n.x, n.y, n.rx, n.ry).fill({ color: n.col, alpha: n.a });
      far.ellipse(n.x + 60, n.y - 25, n.rx * 0.55, n.ry * 0.55).fill({ color: 0xa855f7, alpha: n.a * 0.65 });
    }

    // Crisp distant stars
    for (let i = 0; i < 160; i++) {
      const sx = -2600 + rng() * 5200;
      const sy = gy - 720 + rng() * 820;
      const sr = 0.8 + rng() * 1.6;
      const col = rng() < 0.7 ? 0xe9d5ff : rng() < 0.5 ? 0xbae6fd : 0xfef08a;
      far.circle(sx, sy, sr).fill({ color: col, alpha: 0.25 + rng() * 0.5 });
    }

    // Distant cosmic eclipse body + broken orbital ring
    const px = 310;
    const py = gy - 390;
    far.circle(px, py, 140).fill({ color: 0x7c3aed, alpha: 0.12 });
    far.circle(px, py, 94).fill({ color: 0x050310, alpha: 0.94 });
    far.circle(px, py, 96).stroke({ width: 2.2, color: 0xc084fc, alpha: 0.45 });
    far.ellipse(px, py, 195, 36).stroke({ width: 2, color: 0x9333ea, alpha: 0.28 });

    this.drawAtmosphericVeil(this.farHazeGfx, 0x0b061d, gy - 280, gy + 60, 0.04, 0.34);

    // MID (0.32x): Distant floating broken spire columns & dark hovering monolith silhouettes
    const mid = this.midGfx;
    for (let x = -2800; x <= 2800; x += 380 + Math.floor(rng() * 180)) {
      const cy = gy - 140 - rng() * 260;
      const w = 44 + rng() * 48;
      const h = 75 + rng() * 90;
      // Angled floating obelisk / broken spire chunk (pointed bottom & angled top so never looks like a standable platform)
      mid.moveTo(x - w * 0.42, cy - h * 0.38)
        .lineTo(x + w * 0.18, cy - h * 0.56)
        .lineTo(x + w * 0.48, cy - h * 0.12)
        .lineTo(x + w * 0.15, cy + h * 0.55)
        .lineTo(x - w * 0.35, cy + h * 0.24)
        .closePath()
        .fill({ color: 0x130c29, alpha: 0.86 });
      mid.moveTo(x - w * 0.42, cy - h * 0.38)
        .lineTo(x + w * 0.18, cy - h * 0.56)
        .stroke({ width: 1.4, color: 0x7c3aed, alpha: 0.3 });
    }

    // Animated drifting space rock shards in both Mid (darker/smaller) and Near (sharper purple-gold rim)
    for (let i = 0; i < 24; i++) {
      this.spaceRocks.push({
        x: -2800 + rng() * 5600,
        y: gy - 50 - rng() * 470,
        vx: -10 + rng() * 20,
        vy: -5 + rng() * 10,
        radius: 10 + rng() * 18,
        angle: rng() * Math.PI * 2,
        vAngle: (rng() - 0.5) * 0.55,
        sides: 5 + Math.floor(rng() * 3),
        layer: 'mid',
        color: 0x170e33,
        rimColor: 0x9333ea,
        alpha: 0.72,
      });
    }
    for (let i = 0; i < 20; i++) {
      this.spaceRocks.push({
        x: -3300 + rng() * 6600,
        y: gy - 40 - rng() * 430,
        vx: -18 + rng() * 36,
        vy: -7 + rng() * 14,
        radius: 7 + rng() * 14,
        angle: rng() * Math.PI * 2,
        vAngle: (rng() - 0.5) * 0.9,
        sides: 4 + Math.floor(rng() * 3),
        layer: 'near',
        color: 0x221547,
        rimColor: rng() < 0.75 ? 0xc084fc : 0xfde047,
        alpha: 0.85,
      });
    }
  }

  private buildEnaderCity(): void {
    const rng = createRng(90421);
    const gy = this.groundY;

    // Night metropolis cyan-slate sky gradient
    this.drawSmoothSkyGradient([
      { y: -420, color: 0x03111c },
      { y: 120, color: 0x072638 },
      { y: gy - 60, color: 0x0c4a6e },
      { y: gy + 10, color: 0x082f49 },
    ]);

    // Glowing city horizon moon/halo
    this.farGfx.circle(120, gy - 320, 92).fill({ color: 0x22d3ee, alpha: 0.1 });
    this.farGfx.circle(120, gy - 320, 46).fill({ color: 0xa5f3fc, alpha: 0.24 });

    // Far skyscrapers
    for (let x = -2700; x < 2700; ) {
      const w = 85 + rng() * 115;
      const h = 190 + rng() * 260;
      this.farGfx.rect(x, gy - h, w, h + 60).fill({ color: 0x082032, alpha: 0.94 });
      this.farGfx.rect(x, gy - h, w, 3).fill({ color: 0x22d3ee, alpha: 0.22 });
      // Distant lit window dots
      for (let wy = gy - h + 18; wy < gy - 26; wy += 20) {
        for (let wx = x + 10; wx < x + w - 12; wx += 16) {
          if (rng() > 0.56) {
            this.farGfx.rect(wx, wy, 7, 10).fill({
              color: rng() > 0.25 ? 0x67e8f9 : 0xfef08a,
              alpha: 0.28 + rng() * 0.28,
            });
          }
        }
      }
      x += w + 12 + rng() * 28;
    }

    this.drawAtmosphericVeil(this.farHazeGfx, 0x0891b2, gy - 320, gy + 40, 0.0, 0.22);

    // Mid-layer urban towers + neon sign strips
    for (let x = -2600; x < 2600; ) {
      const w = 110 + rng() * 140;
      const h = 140 + rng() * 230;
      this.midGfx.rect(x, gy - h, w, h + 80).fill({ color: 0x061926, alpha: 0.97 });
      this.midGfx.rect(x, gy - h, 2, h).fill({ color: 0x06b6d4, alpha: 0.3 });
      this.midGfx.rect(x + w - 2, gy - h, 2, h).fill({ color: 0x22d3ee, alpha: 0.24 });
      // Apartment windows
      for (let wy = gy - h + 16; wy < gy - 24; wy += 24) {
        for (let wx = x + 14; wx < x + w - 16; wx += 22) {
          if (rng() > 0.48) {
            this.midGfx.rect(wx, wy, 10, 12).fill({
              color: rng() > 0.3 ? 0xa5f3fc : 0xfde68a,
              alpha: 0.42 + rng() * 0.3,
            });
          }
        }
      }
      // Vertical cyan neon billboard strip on select buildings
      if (rng() > 0.55) {
        const bx = x + w * (0.2 + rng() * 0.6);
        this.midGfx.rect(bx, gy - h + 28, 7, 56 + rng() * 44).fill({
          color: rng() > 0.35 ? 0x22d3ee : 0x38bdf8,
          alpha: 0.72,
        });
      }
      x += w + 26 + rng() * 48;
    }

    this.drawAtmosphericVeil(this.midHazeGfx, 0x0e7490, gy - 190, gy + 40, 0.0, 0.2);

    // Near-layer streetlamps & sidewalk curb accents
    for (let x = -2500; x < 2500; x += 260) {
      this.nearGfx.rect(x - 3, gy - 128, 6, 128).fill({ color: 0x0f172a });
      this.nearGfx.rect(x - 16, gy - 130, 32, 5).fill({ color: 0x164e63 });
      this.nearGfx.circle(x, gy - 123, 26).fill({ color: 0x22d3ee, alpha: 0.14 });
      this.nearGfx.circle(x, gy - 125, 5.5).fill({ color: 0xecfeff, alpha: 0.92 });
    }

    // Drifting cyan city mist/traffic light ribbons
    for (let i = 0; i < 16; i++) {
      this.windRibbons.push({
        x: -2800 + rng() * 5600,
        y: gy - 35 - rng() * 210,
        length: 90 + rng() * 140,
        speed: 45 + rng() * 65,
        amp: 4 + rng() * 6,
        phase: rng() * Math.PI * 2,
        alpha: 0.12 + rng() * 0.14,
        color: rng() > 0.3 ? 0x67e8f9 : 0xe0f2fe,
      });
    }
  }

  // ==================== DYNAMIC PER-FRAME ANIMATIONS (LIGHTWEIGHT) ====================

  private updateDynamicDetails(dt: number, clock: number, nearCenter: number, halfWidth: number): void {
    this.farDynamicGfx.clear();
    this.midDynamicGfx.clear();
    this.nearDynamicGfx.clear();

    // 1. Thunder Citadel occasional distant cloud lightning flash (Far layer)
    if (this.themeId === 'thunder_citadel') {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningCooldown = 2.6 + Math.random() * 3.8;
        this.lightningFlash = 0.28;
        this.lightningX = -900 + Math.random() * 1800;
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt);
        const a = Math.min(1, this.lightningFlash / 0.22);
        const fg = this.farDynamicGfx;
        fg.ellipse(this.lightningX, this.groundY - 370, 260, 90).fill({
          color: 0x7dd3fc,
          alpha: 0.22 * a,
        });
        let bx = this.lightningX;
        let by = this.groundY - 430;
        for (let seg = 1; seg <= 5; seg++) {
          const nx = bx + (Math.sin(clock * 40 + seg * 7) * 28);
          const ny = by + 46;
          fg.moveTo(bx, by).lineTo(nx, ny).stroke({ width: 2.2, color: 0xe0f2fe, alpha: 0.45 * a });
          bx = nx;
          by = ny;
        }
      }
    }

    // 2. Obsidian Foundry swaying hanging chains (Mid layer)
    if (this.chains.length > 0) {
      const mg = this.midDynamicGfx;
      for (const ch of this.chains) {
        const sway = Math.sin(clock * ch.speed + ch.phase) * ch.amp;
        const botX = ch.x + sway;
        const botY = ch.topY + ch.length;
        mg.moveTo(ch.x, ch.topY).lineTo(botX, botY).stroke({ width: 3.5, color: 0x260d0d, alpha: 0.85 });
        const links = 7;
        for (let l = 1; l <= links; l++) {
          const t = l / links;
          const lx = ch.x + sway * t;
          const ly = ch.topY + ch.length * t;
          mg.ellipse(lx, ly, 4.5, 8).stroke({ width: 1.6, color: 0x451a14, alpha: 0.78 });
        }
      }
    }

    // 3. Astral Void Spire drifting angular rock shards (Mid & Near layers)
    if (this.spaceRocks.length > 0) {
      for (const r of this.spaceRocks) {
        r.x += r.vx * dt;
        r.y += (r.vy + Math.sin(clock * 0.9 + r.angle) * 6) * dt;
        r.angle += r.vAngle * dt;
        const bound = r.layer === 'mid' ? 2900 : 3400;
        if (r.x < -bound) r.x = bound;
        if (r.x > bound) r.x = -bound;
        if (r.y < this.groundY - 560) r.y = this.groundY - 40;
        if (r.y > this.groundY - 20) r.y = this.groundY - 520;

        const g = r.layer === 'mid' ? this.midDynamicGfx : this.nearDynamicGfx;
        const pts: number[] = [];
        for (let s = 0; s < r.sides; s++) {
          const a = r.angle + (s / r.sides) * Math.PI * 2;
          const rad = r.radius * (0.72 + 0.28 * Math.sin(s * 2.3 + r.sides));
          pts.push(r.x + Math.cos(a) * rad, r.y + Math.sin(a) * rad);
        }
        g.poly(pts, true).fill({ color: r.color, alpha: r.alpha });
        g.poly(pts, true).stroke({
          width: r.layer === 'near' ? 1.3 : 1.0,
          color: r.rimColor,
          alpha: r.layer === 'near' ? 0.42 : 0.24,
        });
      }
    }

    // 4. Swaying ground grass tufts (Near layer)
    if (this.tufts.length > 0) {
      const ng = this.nearDynamicGfx;
      const windStrength = this.themeId === 'thunder_citadel' ? 11 : this.themeId === 'sakura_ruins' ? 7 : 5.5;
      const windFreq = this.themeId === 'thunder_citadel' ? 4.2 : 2.2;

      for (const tuft of this.tufts) {
        if (Math.abs(tuft.x - nearCenter) > halfWidth + 40) continue;
        const sway = Math.sin(clock * windFreq + tuft.phase) * windStrength + windStrength * 0.35;
        for (let b = 0; b < tuft.blades; b++) {
          const ratio = (b / Math.max(1, tuft.blades - 1)) - 0.5;
          const bx = tuft.x + ratio * 14;
          const bh = tuft.height * (0.75 + (1 - Math.abs(ratio)) * 0.35);
          const tipX = bx + ratio * 10 + sway;
          const tipY = tuft.y - bh;
          ng.moveTo(bx, tuft.y)
            .lineTo(tipX, tipY)
            .stroke({
              width: b % 2 === 0 ? 2.2 : 1.5,
              color: b === 0 ? tuft.highlightColor : tuft.color,
              alpha: b === 0 ? tuft.alpha * 0.55 : tuft.alpha,
            });
        }
      }
    }

    // 5. Flowing wind ribbons (Near layer)
    if (this.windRibbons.length > 0) {
      const ng = this.nearDynamicGfx;
      for (const w of this.windRibbons) {
        w.x += w.speed * dt;
        if (w.x > 3300) {
          w.x = -3300 - w.length;
        }
        if (w.x > nearCenter + halfWidth || w.x + w.length < nearCenter - halfWidth) continue;
        const wave = Math.sin(clock * 2.6 + w.phase) * w.amp;
        ng.moveTo(w.x, w.y)
          .quadraticCurveTo(w.x + w.length * 0.5, w.y - wave, w.x + w.length, w.y + wave * 0.4)
          .stroke({ width: 1.6, color: w.color, alpha: w.alpha });
      }
    }
  }
}
