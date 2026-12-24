import { drawHighNoonTrace, drawCylinderSight, type HighNoonTrace } from './render/denraiEffects';
import { battleRandom } from './features/duelRandom';
import { Assets, Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { FighterPalette, SkeletonJoints, Vec2 } from './types';
import { RIG_DIMS } from './rig';
import { publicUrl } from '../utils/publicUrl';
import { tx } from '../i18n/i18n';
import {
  renderLegendarySignatureVfx,
  type LegendaryArrowFx,
  type LegendaryArrowTheme,
  type LegendaryBurstFx,
  type LegendaryBurstKind,
} from './render/legendarySignatureVfx';

let impactFlare: Promise<Texture | null> | undefined;
let loadedFlare: Texture | null = null;

export function preloadImpactFlare(): Promise<Texture | null> {
  impactFlare ??= Assets.load<Texture>(publicUrl('vfx/impact_flare.jpg'))
    .then(texture => (loadedFlare = texture)).catch(() => null);
  return impactFlare;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: number;
  gravity: number;
  drag: number;
  kind: 'spark' | 'ember' | 'smoke' | 'shard' | 'streak';
  angle: number;
  vAngle: number;
}

interface SlashEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  radius: number;
  thickness: number;
  startAngle: number;
  endAngle: number;
  life: number;
  maxLife: number;
  outerColor: number;
  midColor: number;
  secondaryMidColor?: number;
  coreColor: number;
  style: 'arc' | 'pierce' | 'dive' | 'ultimate';
}

interface RingEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: number;
  width: number;
  scaleY: number;
}

interface PillarEffect {
  x: number;
  groundY: number;
  width: number;
  height: number;
  life: number;
  maxLife: number;
  outerColor: number;
  midColor: number;
  coreColor: number;
}

interface StarburstEffect {
  x: number;
  y: number;
  radius: number;
  spikes: number;
  rotation: number;
  life: number;
  maxLife: number;
  outerColor: number;
  coreColor: number;
}

interface AfterimageEffect {
  joints: SkeletonJoints;
  color: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface GroundShard {
  x: number;
  y: number;
  height: number;
  width: number;
  tilt: number;
  life: number;
  maxLife: number;
  color: number;
  edgeColor: number;
}

export interface BlinkBeam {
  highNoon?: HighNoonTrace;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  coreColor: number;
  life: number;
  maxLife: number;
}

interface SonicShotEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  angle: number;
  reach: number;
  life: number;
  maxLife: number;
  vfxScale: number;
  heavy: boolean;
  ultimate: boolean;
  outerColor: number;
  midColor: number;
  coreColor: number;
  waveColor: number;
}

export interface RenderableSword {
  x: number;
  y: number;
  angle: number;
  scale: number;
  outerColor: number;
  midColor: number;
  coreColor: number;
  trail: Vec2[];
}

export interface RenderableTriangleDagger {
  x: number;
  y: number;
  remainingRatio: number; // 0..1 (5s countdown ring)
  pulse: number;
  index: number;
}

export interface RenderableThrownDagger {
  x: number;
  y: number;
  angle: number;
  trail: Vec2[];
}

export interface RenderableBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isCrit: boolean;
  isVenom: boolean;
  trail: Vec2[];
}

export interface RenderableCoin {
  x: number;
  y: number;
  spinAngle: number;
  zone: 'perfect' | 'deflect' | 'danger';
  reflectDirX: number;
  reflectDirY: number;
  remainingRatio: number;
}

export interface RenderableLockOn {
  x: number;
  y: number;
  progress: number; // 0..1 shrinking crosshair
  shots: number;
  palette: FighterPalette;
}

export interface RenderableChain {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  fiery: boolean; // Blazing 10m Fire Chain-Spear (E) vs normal Chain-Spear
  aberration: boolean;
  waveAmp: number;
  wavePhase: number;
  sag: number;
  showSpearhead?: boolean;
}

export interface RenderableRadar {
  x: number;
  y: number;
  facing: 1 | -1;
  minAngle: number;
  maxAngle: number;
  currentAngle: number;
  radius: number;
  remainingRatio: number;
}

export interface RenderableSakuraPetal {
  x: number;
  y: number;
  rot: number;
  size: number;
  highlighted: boolean;
}

export interface RenderableFireWave {
  x: number;
  y: number;
  facing: 1 | -1;
  radius: number;
  alpha: number;
}

export interface RenderableMagicPouch {
  x: number;
  y: number;
  rot: number;
  trail: Vec2[];
}

export interface RenderableLightningBeam {
  x1: number;
  y1: number;
  angle: number;
  length: number;
  facing: 1 | -1;
  clock: number;
}

export interface RenderableStormStrike {
  x: number;
  groundY: number;
  phase: 'telegraph' | 'strike';
  progress: number; // 0..1
}

interface FloatingLabel {
  text: Text;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface FlareSpriteEffect {
  sprite: Sprite;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  spinSpeed: number;
}

export class VfxManager {
  public readonly container = new Container();
  public mirrorEnabled = false;
  public onMirrorVfx: ((vfx: {
    kind: 'slash' | 'aura' | 'beam' | 'explosion' | 'dodge';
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
  }) => void) | null = null;
  private readonly backGraphics = new Graphics();
  private readonly additiveGraphics = new Graphics();
  private readonly flareLayer = new Container();
  private readonly textLayer = new Container();
  private flareEffects: FlareSpriteEffect[] = [];

  private particles: Particle[] = [];
  private slashes: SlashEffect[] = [];
  private rings: RingEffect[] = [];
  private pillars: PillarEffect[] = [];
  private starbursts: StarburstEffect[] = [];
  private afterimages: AfterimageEffect[] = [];
  private groundShards: GroundShard[] = [];
  private blinkBeams: BlinkBeam[] = [];
  private sonicShots: SonicShotEffect[] = [];
  private legendaryArrows: LegendaryArrowFx[] = [];
  private legendaryBursts: LegendaryBurstFx[] = [];
  private labels: FloatingLabel[] = [];
  private dynamicGfx = new Graphics();

  constructor() {
    this.additiveGraphics.blendMode = 'add';
    this.dynamicGfx.blendMode = 'add';
    this.container.addChild(this.backGraphics);
    this.container.addChild(this.additiveGraphics);
    this.container.addChild(this.dynamicGfx);
    this.container.addChild(this.flareLayer);
    this.container.addChild(this.textLayer);
    void preloadImpactFlare();
  }

  public spawnImpactFlareAsset(x: number, y: number, color: number, scale = 0.28): void {
    // Asset readiness must never change the random sequence of later particles.
    const rotation = battleRandom() * Math.PI * 2;
    const spinSpeed = (battleRandom() < 0.5 ? -1 : 1) * 3.2;
    if (!loadedFlare) {
      this.starbursts.push({
        x,
        y,
        radius: 220 * scale,
        spikes: 6,
        rotation,
        life: 0,
        maxLife: 0.16,
        outerColor: color,
        coreColor: 0xffffff,
      });
      return;
    }
    const sp = new Sprite(loadedFlare);
    sp.anchor.set(0.5);
    sp.blendMode = 'add';
    sp.tint = color;
    sp.x = x;
    sp.y = y;
    sp.rotation = rotation;
    sp.scale.set(scale * 0.45);
    sp.alpha = 0.96;
    this.flareLayer.addChild(sp);
    this.flareEffects.push({
      sprite: sp,
      life: 0,
      maxLife: 0.22,
      startScale: scale * 0.45,
      endScale: scale * 1.28,
      spinSpeed,
    });
  }

  public clear(): void {
    this.particles = [];
    this.slashes = [];
    this.rings = [];
    this.pillars = [];
    this.starbursts = [];
    this.afterimages = [];
    this.groundShards = [];
    this.blinkBeams = [];
    this.sonicShots = [];
    this.legendaryArrows = [];
    this.legendaryBursts = [];
    for (const l of this.labels) {
      this.textLayer.removeChild(l.text);
      l.text.destroy();
    }
    this.labels = [];
    for (const fl of this.flareEffects) {
      this.flareLayer.removeChild(fl.sprite);
      fl.sprite.destroy();
    }
    this.flareEffects = [];
    this.backGraphics.clear();
    this.additiveGraphics.clear();
    this.dynamicGfx.clear();
  }

  public spawnBlinkBeam(
    x1: number, y1: number, x2: number, y2: number,
    color = 0xf43f5e, coreColor = 0xfff1f2, highNoon?: HighNoonTrace,
  ): void {
    this.blinkBeams.push({ x1, y1, x2, y2, color, coreColor, highNoon, life: 0, maxLife: highNoon ? 0.145 : 0.24 });
    if (this.mirrorEnabled && this.onMirrorVfx) {
      this.onMirrorVfx({
        kind: 'beam',
        x: Math.round(x1),
        y: Math.round(y1),
        x2: Math.round(x2),
        y2: Math.round(y2),
        color,
        coreColor,
      });
    }
  }

  public spawnLegendaryArrow(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    theme: LegendaryArrowTheme,
    giant = false,
    duration = giant ? 0.34 : 0.24
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    this.legendaryArrows.push({
      x1,
      y1,
      x2,
      y2,
      angle: Math.atan2(dy, dx),
      dist: Math.hypot(dx, dy),
      theme,
      giant,
      life: 0,
      maxLife: duration,
    });
  }

  public spawnLegendaryBurst(
    kind: LegendaryBurstKind,
    x: number,
    y: number,
    radius: number,
    scale = 1,
    opts?: { x2?: number; y2?: number; duration?: number }
  ): void {
    const defaultDur: Record<LegendaryBurstKind, number> = {
      solar_corona: 0.48,
      solar_overhead_slam: 0.42,
      solar_sphere_nova: 0.72,
      rising_sun_domain: 0.72,
      eclipse_convergence: 0.46,
      dimensional_rift: 0.56,
      astral_singularity: 0.56,
      supernova_implosion: 0.68,
    };
    this.legendaryBursts.push({
      kind,
      x,
      y,
      x2: opts?.x2,
      y2: opts?.y2,
      radius,
      scale,
      life: 0,
      maxLife: opts?.duration ?? defaultDur[kind],
      seed: battleRandom() * Math.PI * 2,
    });
  }

  public spawnSonicShot(
    x: number,
    y: number,
    facing: 1 | -1,
    reach: number,
    palette: FighterPalette,
    vfxScale = 1,
    heavy = false,
    ultimate = false,
    angle?: number
  ): void {
    const a = angle ?? (facing === 1 ? 0 : Math.PI);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const perpX = -sin;
    const perpY = cos;
    const maxLife = ultimate ? 0.42 : heavy ? 0.3 : 0.24;
    this.sonicShots.push({
      x,
      y,
      facing,
      angle: a,
      reach,
      life: 0,
      maxLife,
      vfxScale,
      heavy,
      ultimate,
      outerColor: palette.slashOuter,
      midColor: palette.slashMid,
      coreColor: palette.slashCore,
      waveColor: palette.bladeEdge,
    });
    this.spawnAuraRing(x, y, palette.bladeEdge, (ultimate ? 58 : heavy ? 42 : 26) * vfxScale);
    const sparkCount = Math.round((ultimate ? 14 : heavy ? 10 : 6) * vfxScale);
    for (let i = 0; i < sparkCount; i++) {
      const spd = (320 + Math.random() * (ultimate ? 560 : 380)) * vfxScale;
      const spread = (Math.random() - 0.5) * (ultimate ? 180 : 110);
      const jitter = (Math.random() - 0.5) * (ultimate ? 26 : 12);
      this.particles.push({
        x: x + perpX * jitter,
        y: y + perpY * jitter,
        vx: cos * spd + perpX * spread,
        vy: sin * spd + perpY * spread,
        size: (ultimate ? 3.8 : 2.8) * vfxScale,
        color: i % 2 === 0 ? palette.bladeEdge : palette.slashCore,
        life: 0,
        maxLife: 0.16 + Math.random() * 0.14,
        gravity: 0,
        drag: 0.9,
        angle: 0,
        vAngle: 0,
        kind: 'streak',
      });
    }
    if (this.mirrorEnabled && this.onMirrorVfx) {
      this.onMirrorVfx({
        kind: 'beam',
        x: Math.round(x),
        y: Math.round(y),
        x2: Math.round(x + cos * reach),
        y2: Math.round(y + sin * reach),
        color: palette.bladeEdge,
        coreColor: palette.slashCore,
      });
    }
  }

  public renderWorldEntities(
    swords: RenderableSword[],
    thrownDaggers: RenderableThrownDagger[],
    triangleDaggers: RenderableTriangleDagger[],
    bullets: RenderableBullet[] = [],
    coins: RenderableCoin[] = [],
    lockOns: RenderableLockOn[] = [],
    chains: RenderableChain[] = [],
    radar: RenderableRadar | null = null,
    sakuraPetals: RenderableSakuraPetal[] = [],
    fireWaves: RenderableFireWave[] = [],
    sakuraCursor: Vec2 | null = null,
    magicPouches: RenderableMagicPouch[] = [],
    lightningBeam: RenderableLightningBeam | null = null,
    stormStrikes: RenderableStormStrike[] = [],
    stormCloudIntensity = 0,
    cameraCenterX = 2500
  ): void {
    const g = this.dynamicGfx;
    g.clear();

    // 1. Triangle connection laser lines when 2+ floating daggers exist!
    if (triangleDaggers.length >= 2) {
      for (let i = 0; i < triangleDaggers.length; i++) {
        const a = triangleDaggers[i];
        const b = triangleDaggers[(i + 1) % triangleDaggers.length];
        g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({
          width: 2.2,
          color: 0xf43f5e,
          alpha: 0.34,
        });
      }
    }

    // 2. Floating Triangle Daggers with glowing 5s countdown ring!
    for (const d of triangleDaggers) {
      const bobY = d.y + Math.sin(d.pulse * 5.2 + d.index * 2) * 5;
      const r = 24;
      // Soft beacon halo
      g.circle(d.x, bobY, r + 9).fill({ color: 0xe11d48, alpha: 0.16 });
      // Background track ring
      g.circle(d.x, bobY, r).stroke({ width: 2.5, color: 0x881337, alpha: 0.55 });
      // Countdown arc (remaining 5s!) — moveTo arc start first so PixiJS v8 doesn't draw a line from (0,0)!
      const startA = -Math.PI * 0.5;
      const endA = startA + Math.PI * 2 * Math.max(0.02, d.remainingRatio);
      const arcStartX = d.x + Math.cos(startA) * r;
      const arcStartY = bobY + Math.sin(startA) * r;
      g.moveTo(arcStartX, arcStartY)
        .arc(d.x, bobY, r, startA, endA)
        .stroke({
          width: 3.6,
          color: d.remainingRatio < 0.25 ? 0xfef08a : 0xfb7185,
          alpha: 0.96,
          cap: 'round',
        });
      // Floating glowing dagger pointing slightly down
      const len = 18;
      g.moveTo(d.x, bobY - len * 0.65).lineTo(d.x, bobY + len).stroke({
        width: 8,
        color: 0xf43f5e,
        alpha: 0.45,
        cap: 'round',
      });
      g.moveTo(d.x, bobY - len * 0.55).lineTo(d.x, bobY + len * 0.95).stroke({
        width: 3.4,
        color: 0xfff1f2,
        alpha: 0.98,
        cap: 'round',
      });
      // Crossguard
      g.moveTo(d.x - 8, bobY - 4).lineTo(d.x + 8, bobY - 4).stroke({
        width: 2.8,
        color: 0xfef08a,
        alpha: 0.95,
        cap: 'round',
      });
    }

    // 3. Alkone Thrown E Dagger projectile
    for (const td of thrownDaggers) {
      if (td.trail.length >= 2) {
        for (let i = 1; i < td.trail.length; i++) {
          const p0 = td.trail[i - 1];
          const p1 = td.trail[i];
          const f = i / td.trail.length;
          g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
            width: 9 * f,
            color: 0xf43f5e,
            alpha: f * 0.65,
            cap: 'round',
          });
        }
      }
      const dx = Math.cos(td.angle);
      const dy = Math.sin(td.angle);
      g.moveTo(td.x - dx * 16, td.y - dy * 16)
        .lineTo(td.x + dx * 20, td.y + dy * 20)
        .stroke({ width: 9, color: 0xe11d48, alpha: 0.48, cap: 'round' });
      g.moveTo(td.x - dx * 12, td.y - dy * 12)
        .lineTo(td.x + dx * 18, td.y + dy * 18)
        .stroke({ width: 3.6, color: 0xfff1f2, alpha: 0.98, cap: 'round' });
    }

    // 4. Ronin's 10 Summoned Flying Energy Swords!
    for (const sw of swords) {
      if (sw.trail.length >= 2) {
        for (let i = 1; i < sw.trail.length; i++) {
          const p0 = sw.trail[i - 1];
          const p1 = sw.trail[i];
          const f = i / sw.trail.length;
          g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
            width: 11 * f * sw.scale,
            color: sw.midColor,
            alpha: f * 0.55,
            cap: 'round',
          });
        }
      }
      const dx = Math.cos(sw.angle);
      const dy = Math.sin(sw.angle);
      const nx = -dy;
      const ny = dx;
      const tipX = sw.x + dx * 38 * sw.scale;
      const tipY = sw.y + dy * 38 * sw.scale;
      const hiltX = sw.x - dx * 24 * sw.scale;
      const hiltY = sw.y - dy * 24 * sw.scale;

      g.moveTo(hiltX, hiltY).lineTo(tipX, tipY).stroke({
        width: 14 * sw.scale,
        color: sw.outerColor,
        alpha: 0.36,
        cap: 'round',
      });
      g.moveTo(hiltX, hiltY).lineTo(tipX, tipY).stroke({
        width: 6.5 * sw.scale,
        color: sw.midColor,
        alpha: 0.88,
        cap: 'round',
      });
      g.moveTo(sw.x - dx * 12 * sw.scale, sw.y - dy * 12 * sw.scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 2.8 * sw.scale, color: sw.coreColor, alpha: 0.98, cap: 'round' });
      // Sword crossguard
      const gx = sw.x - dx * 12 * sw.scale;
      const gy = sw.y - dy * 12 * sw.scale;
      g.moveTo(gx - nx * 9 * sw.scale, gy - ny * 9 * sw.scale)
        .lineTo(gx + nx * 9 * sw.scale, gy + ny * 9 * sw.scale)
        .stroke({ width: 3 * sw.scale, color: sw.coreColor, alpha: 0.92, cap: 'round' });
    }

    // 5. Denrai Revolver Bullets
    for (const b of bullets) {
      const colOuter = b.isVenom ? 0x16a34a : b.isCrit ? 0xf59e0b : 0xd97706;
      const colCore = b.isVenom ? 0x86efac : 0xfef9c3;
      if (b.trail.length >= 2) {
        for (let i = 1; i < b.trail.length; i++) {
          const p0 = b.trail[i - 1];
          const p1 = b.trail[i];
          const f = i / b.trail.length;
          g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
            width: (b.isCrit || b.isVenom ? 10 : 6.5) * f,
            color: colOuter,
            alpha: f * 0.72,
            cap: 'round',
          });
          g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
            width: (b.isCrit || b.isVenom ? 4 : 2.6) * f,
            color: colCore,
            alpha: f * 0.96,
            cap: 'round',
          });
        }
      }
      g.circle(b.x, b.y, b.isCrit || b.isVenom ? 5.5 : 3.6).fill({ color: colCore, alpha: 0.98 });
    }

    // 6. Denrai Tossed Spinning Coin with Live Angle Zone & Reflection Ray!
    for (const c of coins) {
      const faceScale = Math.max(0.14, Math.abs(Math.sin(c.spinAngle)));
      const rx = 16 * faceScale;
      const ry = 16;

      const isPerfect = c.zone === 'perfect';
      const isDanger = c.zone === 'danger';
      const ringColor = isPerfect ? 0x4ade80 : isDanger ? 0xf43f5e : 0xf59e0b;

      // Live reflected trajectory preview ray off the spinning coin!
      const rayLen = isPerfect ? 120 : isDanger ? 105 : 92;
      g.moveTo(c.x, c.y)
        .lineTo(c.x + c.reflectDirX * rayLen, c.y + c.reflectDirY * rayLen)
        .stroke({
          width: isPerfect ? 3.4 : 2.4,
          color: ringColor,
          alpha: isPerfect ? 0.85 : isDanger ? 0.8 : 0.45,
          cap: 'round',
        });

      // Countdown ring
      const ringR = 28;
      const startA = -Math.PI * 0.5;
      const endA = startA + Math.PI * 2 * Math.max(0.02, c.remainingRatio);
      g.moveTo(c.x + Math.cos(startA) * ringR, c.y + Math.sin(startA) * ringR)
        .arc(c.x, c.y, ringR, startA, endA)
        .stroke({
          width: isPerfect || isDanger ? 4.2 : 2.4,
          color: ringColor,
          alpha: isPerfect || isDanger ? 0.98 : 0.65,
          cap: 'round',
        });

      // Glint starburst on sweet spot OR danger cross on self-ricochet zone!
      if (isPerfect) {
        g.circle(c.x, c.y, 34).fill({ color: 0x22c55e, alpha: 0.24 });
        g.moveTo(c.x - 30, c.y).lineTo(c.x + 30, c.y).stroke({ width: 2.5, color: 0xfef08a, alpha: 0.95 });
        g.moveTo(c.x, c.y - 30).lineTo(c.x, c.y + 30).stroke({ width: 2.5, color: 0x86efac, alpha: 0.95 });
      } else if (isDanger) {
        g.circle(c.x, c.y, 32).fill({ color: 0xe11d48, alpha: 0.22 });
      }

      // 3D-style spinning coin ellipse
      g.ellipse(c.x, c.y, rx, ry).fill({
        color: isPerfect ? 0xfef08a : isDanger ? 0xfb7185 : 0xd97706,
        alpha: 0.96,
      });
      g.ellipse(c.x, c.y, rx, ry).stroke({
        width: 2.4,
        color: isPerfect ? 0x4ade80 : isDanger ? 0xfff1f2 : 0xfde68a,
        alpha: 0.98,
      });
    }

    // 7. Denrai High Noon Lock-On Crosshairs!
    for (const lk of lockOns) drawCylinderSight(g, lk);

    // 8. ChinD Conical Radar Sweep (Skill E — NO auto-aim assist!)
    if (radar) {
      const a0 = radar.facing === 1 ? radar.minAngle : Math.PI - radar.maxAngle;
      const a1 = radar.facing === 1 ? radar.maxAngle : Math.PI - radar.minAngle;
      const curA = radar.facing === 1 ? radar.currentAngle : Math.PI - radar.currentAngle;
      const conePts: number[] = [radar.x, radar.y];
      const segs = 16;
      for (let i = 0; i <= segs; i++) {
        const a = a0 + ((a1 - a0) * i) / segs;
        conePts.push(radar.x + Math.cos(a) * radar.radius, radar.y + Math.sin(a) * radar.radius);
      }
      g.poly(conePts).fill({ color: 0xf97316, alpha: 0.1 });
      // Cone boundary lines
      g.moveTo(radar.x, radar.y)
        .lineTo(radar.x + Math.cos(a0) * radar.radius, radar.y + Math.sin(a0) * radar.radius)
        .stroke({ width: 1.5, color: 0xfb923c, alpha: 0.42 });
      g.moveTo(radar.x, radar.y)
        .lineTo(radar.x + Math.cos(a1) * radar.radius, radar.y + Math.sin(a1) * radar.radius)
        .stroke({ width: 1.5, color: 0xfb923c, alpha: 0.42 });
      // Active sweeping aim beam (where 20m Fire Spear will strike when clicked!)
      const tipX = radar.x + Math.cos(curA) * (radar.radius * 1.15);
      const tipY = radar.y + Math.sin(curA) * (radar.radius * 1.15);
      g.moveTo(radar.x, radar.y).lineTo(tipX, tipY).stroke({
        width: 8,
        color: 0xea580c,
        alpha: 0.35,
        cap: 'round',
      });
      g.moveTo(radar.x, radar.y).lineTo(tipX, tipY).stroke({
        width: 2.8,
        color: 0xfef08a,
        alpha: 0.96,
        cap: 'round',
      });
    }

    // 9. ChinD Real Animated Interlocking Chain-Links + Barbed Spearhead (Whipping Sinuous Chain!)
    for (const ch of chains) {
      const dx = ch.x2 - ch.x1;
      const dy = ch.y2 - ch.y1;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const nx = -uy;
      const ny = ux;

      const glowCol = ch.fiery ? 0xf97316 : ch.aberration ? 0x38bdf8 : 0xc084fc;
      const linkRimCol = ch.fiery ? 0xfef08a : ch.aberration ? 0x7dd3fc : 0xe2e8f0;
      const linkCoreCol = ch.fiery ? 0x431407 : 0x0f172a;

      // Sample sinuous curved chain spine (whip wave + natural gravity sag!)
      const linkStep = ch.fiery ? 18 : 15;
      const numLinks = Math.max(4, Math.min(44, Math.floor(dist / linkStep)));
      const pts: Vec2[] = [];
      for (let i = 0; i <= numLinks; i++) {
        const u = i / numLinks;
        const env = Math.sin(u * Math.PI); // Anchored at hand (u=0) and tip (u=1)
        const wave = Math.sin(u * Math.PI * 2.5 - ch.wavePhase) * ch.waveAmp * env;
        const sagOff = ch.sag * env;
        pts.push({
          x: ch.x1 + dx * u + nx * wave,
          y: ch.y1 + dy * u + ny * wave + sagOff,
        });
      }

      // Soft wide ember glow behind the links (keeps individual hollow rings crystal clear!)
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.stroke({
        width: ch.fiery ? 15 : 8,
        color: glowCol,
        alpha: ch.fiery ? 0.3 : 0.16,
        cap: 'round',
        join: 'round',
      });

      // Draw alternating interlocking metallic chain links (hollow oval rings + edge-on connectors!)
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        const sdx = p1.x - p0.x;
        const sdy = p1.y - p0.y;
        const slen = Math.hypot(sdx, sdy) || 1;
        const sux = sdx / slen;
        const suy = sdy / slen;
        const snx = -suy;
        const sny = sux;

        if (i % 2 === 0) {
          // Flat face-on HOLLOW OVAL LINK (clearly visible chain rings!)
          const halfL = slen * 0.64;
          const halfW = ch.fiery ? 5.2 : 4.3;
          const ringPts = [
            mx - sux * halfL, my - suy * halfL,
            mx - sux * (halfL * 0.45) + snx * halfW, my - suy * (halfL * 0.45) + sny * halfW,
            mx + sux * (halfL * 0.45) + snx * halfW, my + suy * (halfL * 0.45) + sny * halfW,
            mx + sux * halfL, my + suy * halfL,
            mx + sux * (halfL * 0.45) - snx * halfW, my + suy * (halfL * 0.45) - sny * halfW,
            mx - sux * (halfL * 0.45) - snx * halfW, my - suy * (halfL * 0.45) - sny * halfW,
          ];
          g.poly(ringPts).fill({ color: linkCoreCol, alpha: 0.72 });
          g.poly(ringPts).stroke({ width: ch.fiery ? 2.6 : 2.1, color: linkRimCol, alpha: 0.96, join: 'round' });
        } else {
          // Interlocking 90-degree edge-on connector link
          const halfL = slen * 0.62;
          g.moveTo(mx - sux * halfL, my - suy * halfL)
            .lineTo(mx + sux * halfL, my + suy * halfL)
            .stroke({ width: ch.fiery ? 4.2 : 3.2, color: glowCol, alpha: 0.95, cap: 'round' });
          g.moveTo(mx - sux * (halfL * 0.7), my - suy * (halfL * 0.7))
            .lineTo(mx + sux * (halfL * 0.7), my + suy * (halfL * 0.7))
            .stroke({ width: 1.6, color: 0xffffff, alpha: 0.9, cap: 'round' });
        }
      }

      // Razor Barbed Spearhead attached to the tip tangent!
      if (ch.showSpearhead !== false) {
        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        const tdx = last.x - prev.x;
        const tdy = last.y - prev.y;
        const tlen = Math.hypot(tdx, tdy) || 1;
        const tux = tdx / tlen;
        const tuy = tdy / tlen;
        const tnx = -tuy;
        const tny = tux;
        const spLen = ch.fiery ? 42 : 28;
        const spW = ch.fiery ? 14 : 9.5;
        const spearPts = [
          last.x + tux * spLen, last.y + tuy * spLen,
          last.x - tux * 5 + tnx * spW, last.y - tuy * 5 + tny * spW,
          last.x - tux * 12, last.y - tuy * 12,
          last.x - tux * 5 - tnx * spW, last.y - tuy * 5 - tny * spW,
        ];
        g.poly(spearPts).fill({ color: ch.fiery ? 0xff5a12 : glowCol, alpha: 0.9 });
        g.poly(spearPts).stroke({ width: 2.2, color: 0xffffff, alpha: 0.98 });
      }
    }

    // 10. ChinD Falling Cherry Blossom Petals (Q Blossom Phase across 100m Map!)
    for (const pt of sakuraPetals) {
      const c = Math.cos(pt.rot);
      const s = Math.sin(pt.rot);
      const sz = pt.size * (pt.highlighted ? 1.35 : 1);
      if (pt.highlighted) {
        g.circle(pt.x, pt.y, sz * 2.4).fill({ color: 0xf472b6, alpha: 0.25 });
        g.circle(pt.x, pt.y, sz * 1.9).stroke({ width: 1.6, color: 0xfdf2f8, alpha: 0.8 });
      }
      const petalPts = [
        pt.x + c * sz * 1.5, pt.y + s * sz * 1.5,
        pt.x - s * sz * 0.8, pt.y + c * sz * 0.8,
        pt.x - c * sz * 1.2, pt.y - s * sz * 1.2,
        pt.x + s * sz * 0.8, pt.y - c * sz * 0.8,
      ];
      g.poly(petalPts).fill({ color: pt.highlighted ? 0xfdf2f8 : 0xf472b6, alpha: 0.92 });
      g.poly(petalPts).stroke({ width: 1.2, color: 0xfbcfe8, alpha: 0.9 });
    }

    // 10b. ChinD Blossom Blink Target Reticle at Mouse Cursor (Air or Ground!)
    if (sakuraCursor) {
      const cx = sakuraCursor.x;
      const cy = sakuraCursor.y;
      g.circle(cx, cy, 24).stroke({ width: 1.8, color: 0xf472b6, alpha: 0.8 });
      g.circle(cx, cy, 8).stroke({ width: 1.5, color: 0xfdf2f8, alpha: 0.92 });
      g.moveTo(cx - 30, cy).lineTo(cx - 12, cy).stroke({ width: 2, color: 0xfbcfe8, alpha: 0.9 });
      g.moveTo(cx + 12, cy).lineTo(cx + 30, cy).stroke({ width: 2, color: 0xfbcfe8, alpha: 0.9 });
      g.moveTo(cx, cy - 30).lineTo(cx, cy - 12).stroke({ width: 2, color: 0xfbcfe8, alpha: 0.9 });
      g.moveTo(cx, cy + 12).lineTo(cx, cy + 30).stroke({ width: 2, color: 0xfbcfe8, alpha: 0.9 });
    }

    // 11. Ronin 5-Stack Sword Intent Fire Waves!
    for (const fw of fireWaves) {
      const a0 = fw.facing === 1 ? -1.05 : Math.PI - 1.05;
      const a1 = fw.facing === 1 ? 1.05 : Math.PI + 1.05;
      const sx = fw.x + Math.cos(a0) * fw.radius;
      const sy = fw.y + Math.sin(a0) * fw.radius;
      g.moveTo(sx, sy).arc(fw.x, fw.y, fw.radius, a0, a1).stroke({
        width: 24,
        color: 0xea580c,
        alpha: fw.alpha * 0.42,
        cap: 'round',
      });
      g.moveTo(sx, sy).arc(fw.x, fw.y, fw.radius, a0, a1).stroke({
        width: 11,
        color: 0xff9b26,
        alpha: fw.alpha * 0.85,
        cap: 'round',
      });
      g.moveTo(sx, sy).arc(fw.x, fw.y, fw.radius, a0, a1).stroke({
        width: 4,
        color: 0xfffbeb,
        alpha: fw.alpha * 0.98,
        cap: 'round',
      });
    }

    // 12. Aether Basic Attack: Glowing Magic Spell Pouches!
    for (const mp of magicPouches) {
      if (mp.trail.length >= 2) {
        for (let i = 1; i < mp.trail.length; i++) {
          const frac = i / mp.trail.length;
          g.moveTo(mp.trail[i - 1].x, mp.trail[i - 1].y)
            .lineTo(mp.trail[i].x, mp.trail[i].y)
            .stroke({ width: 9 * frac, color: 0x38bdf8, alpha: frac * 0.55, cap: 'round' });
        }
      }
      g.circle(mp.x, mp.y, 17).fill({ color: 0x0284c7, alpha: 0.25 });
      g.circle(mp.x, mp.y, 10).fill({ color: 0x1e1b4b, alpha: 0.94 });
      g.circle(mp.x, mp.y, 10).stroke({ width: 2.4, color: 0x7dd3fc, alpha: 0.98 });
      // Swirling rune star inside magic pouch
      const c = Math.cos(mp.rot);
      const s = Math.sin(mp.rot);
      g.moveTo(mp.x - c * 7, mp.y - s * 7).lineTo(mp.x + c * 7, mp.y + s * 7).stroke({ width: 2.2, color: 0xfef08a, alpha: 0.96 });
      g.moveTo(mp.x + s * 7, mp.y - c * 7).lineTo(mp.x - s * 7, mp.y + c * 7).stroke({ width: 2.2, color: 0xffffff, alpha: 0.96 });
    }

    // 13. Aether Skill E: Sustained 180° Sweeping High-Voltage Lightning Beam!
    if (lightningBeam) {
      const { x1, y1, angle, length, clock } = lightningBeam;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      const nx = -uy;
      const ny = ux;
      const endX = x1 + ux * length;
      const endY = y1 + uy * length;

      // Subtle 180° hemisphere range guide arc overhead!
      g.moveTo(x1 - length, y1)
        .arc(x1, y1, length, Math.PI, Math.PI * 2)
        .stroke({ width: 1.4, color: 0x38bdf8, alpha: 0.22 });

      // Generate jagged high-voltage lightning segments from staff tip to beam end
      const segs = 14;
      const pts: Vec2[] = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const env = Math.sin(u * Math.PI);
        const jitter =
          i === 0 || i === segs
            ? 0
            : (Math.sin(clock * 62 + i * 2.7) * 14 + Math.cos(clock * 43 + i * 4.3) * 9) * env;
        pts.push({
          x: x1 + ux * (length * u) + nx * jitter,
          y: y1 + uy * (length * u) + ny * jitter,
        });
      }

      // Outer electric cyan halo
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.stroke({ width: 28, color: 0x0284c7, alpha: 0.36, cap: 'round', join: 'round' });

      // Mid vivid lightning core
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.stroke({ width: 12, color: 0x38bdf8, alpha: 0.88, cap: 'round', join: 'round' });

      // Blazing white-gold plasma filament
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.stroke({ width: 4.5, color: 0xfef9c3, alpha: 0.99, cap: 'round', join: 'round' });

      // Crackling orb at beam origin and tip
      g.circle(x1, y1, 18).fill({ color: 0x7dd3fc, alpha: 0.55 });
      g.circle(endX, endY, 26).fill({ color: 0x38bdf8, alpha: 0.42 });
      g.circle(endX, endY, 12).fill({ color: 0xffffff, alpha: 0.92 });
    }

    // 14. Aether Skill Q: Dark Rolling Storm Clouds + Telegraphed Ground Runes + Sky Thunderbolts!
    if (stormCloudIntensity > 0.02) {
      const a = stormCloudIntensity;
      // Billowing dark thunderclouds hovering high across widened arena view!
      for (let i = -7; i <= 7; i++) {
        const cx = cameraCenterX + i * 210 + Math.sin(i * 1.7) * 40;
        const cy = 22 + (Math.abs(i) % 3) * 26;
        g.ellipse(cx, cy, 170, 56).fill({ color: 0x1e293b, alpha: 0.36 * a });
        g.ellipse(cx, cy + 16, 125, 34).fill({ color: 0x38bdf8, alpha: 0.08 * a });
      }
    }

    for (const st of stormStrikes) {
      if (st.phase === 'telegraph') {
        // Urgent glowing danger rune circle on floor so both player & smart bots see incoming thunderbolt!
        const r = 56;
        const pulse = 0.5 + st.progress * 0.5;
        g.ellipse(st.x, st.groundY - 2, r, r * 0.28).fill({ color: 0x0ea5e9, alpha: 0.22 * pulse });
        g.ellipse(st.x, st.groundY - 2, r, r * 0.28).stroke({ width: 3, color: 0x38bdf8, alpha: 0.92 });
        g.ellipse(st.x, st.groundY - 2, r * (1 - st.progress * 0.72), r * 0.28 * (1 - st.progress * 0.72)).stroke({
          width: 2.5,
          color: 0xfef08a,
          alpha: 0.95,
        });
        // Vertical charging hair-line from storm cloud
        g.moveTo(st.x, -40).lineTo(st.x, st.groundY).stroke({
          width: 2 + st.progress * 4,
          color: 0x7dd3fc,
          alpha: 0.38 * pulse,
        });
      } else {
        // MASSIVE SKY-TO-GROUND THUNDERBOLT STRIKE!
        const fade = Math.max(0, 1 - st.progress);
        const topY = -80;
        const segs = 12;
        const pts: Vec2[] = [];
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const jag = i === 0 || i === segs ? 0 : Math.sin(st.x * 0.13 + i * 3.9 + st.progress * 14) * 26;
          pts.push({ x: st.x + jag, y: topY + (st.groundY - topY) * u });
        }
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        g.stroke({ width: 42 * fade, color: 0x0284c7, alpha: 0.45 * fade, cap: 'round', join: 'round' });

        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        g.stroke({ width: 18 * fade, color: 0x38bdf8, alpha: 0.92 * fade, cap: 'round', join: 'round' });

        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        g.stroke({ width: 6 * fade, color: 0xfef9c3, alpha: 0.99 * fade, cap: 'round', join: 'round' });

        g.ellipse(st.x, st.groundY - 2, 74 * (0.6 + st.progress * 0.7), 22).stroke({
          width: 4 * fade,
          color: 0xfef08a,
          alpha: fade,
        });
      }
    }
  }

  public spawnSlash(
    x: number,
    y: number,
    facing: 1 | -1,
    radius: number,
    startAngle: number,
    endAngle: number,
    palette: FighterPalette,
    style: 'arc' | 'pierce' | 'dive' | 'ultimate' = 'arc',
    vfxScale = 1
  ): void {
    const isUlt = style === 'ultimate';
    const scaledRadius = radius * vfxScale;
    if (this.mirrorEnabled && this.onMirrorVfx) {
      this.onMirrorVfx({
        kind: 'slash',
        x: Math.round(x),
        y: Math.round(y),
        dir: facing,
        radius: Math.round(radius),
        startAngle: Number(startAngle.toFixed(2)),
        endAngle: Number(endAngle.toFixed(2)),
        color: palette.outline,
        style,
        vfxScale: Number(vfxScale.toFixed(2)),
      });
    }
    this.slashes.push({
      x,
      y,
      facing,
      radius: scaledRadius,
      thickness:
        (isUlt ? 64 : style === 'pierce' || style === 'dive' ? 40 : Math.max(19, radius * 0.28)) *
        vfxScale,
      startAngle,
      endAngle,
      life: 0,
      maxLife: isUlt ? 0.44 : style === 'pierce' || style === 'dive' ? 0.3 : 0.24,
      outerColor: palette.slashOuter,
      midColor: palette.slashMid,
      secondaryMidColor: palette.glow !== palette.slashMid ? palette.glow : undefined,
      coreColor: palette.slashCore,
      style,
    });

    const sparkCount = Math.round((isUlt ? 42 : style === 'pierce' || style === 'dive' ? 24 : 13) * vfxScale);
    for (let i = 0; i < sparkCount; i++) {
      const t = battleRandom();
      const ang = startAngle + (endAngle - startAngle) * t;
      const dist = scaledRadius * (0.7 + battleRandom() * 0.35);
      const sx = x + Math.cos(ang) * dist * facing;
      const sy = y + Math.sin(ang) * dist;
      const speed = (isUlt ? 340 : 190) + battleRandom() * 260;
      this.particles.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * speed * facing + (battleRandom() - 0.5) * 90,
        vy: Math.sin(ang) * speed - 40 - battleRandom() * 110,
        size: (isUlt ? 4.5 : 2.6) + battleRandom() * 3,
        life: 0,
        maxLife: 0.24 + battleRandom() * 0.32,
        color: battleRandom() < 0.4 ? palette.slashCore : battleRandom() < 0.7 ? palette.slashMid : palette.glow,
        gravity: 340,
        drag: 0.94,
        kind: 'spark',
        angle: 0,
        vAngle: 0,
      });
    }
  }

  /** Kohano Hit 5 directional radial shockwave + metallic spark burst */
  public spawnKohanoHit5Shockwave(x: number, y: number, facing: 1 | -1, vfxScale = 1): void {
    this.rings.push({
      x: x + facing * 18,
      y,
      radius: 18,
      maxRadius: 175 * vfxScale,
      life: 0,
      maxLife: 0.3,
      color: 0x38bdf8,
      width: 6.5,
      scaleY: 0.72,
    });
    this.rings.push({
      x: x + facing * 24,
      y,
      radius: 12,
      maxRadius: 138 * vfxScale,
      life: 0,
      maxLife: 0.26,
      color: 0xa855f7,
      width: 4.5,
      scaleY: 0.88,
    });
    const count = Math.round(24 * vfxScale);
    for (let i = 0; i < count; i++) {
      const ang = (battleRandom() - 0.5) * 1.35;
      const spd = 280 + battleRandom() * 440;
      this.particles.push({
        x: x + facing * 12,
        y,
        vx: Math.cos(ang) * spd * facing,
        vy: Math.sin(ang) * spd - 60,
        size: 2.5 + battleRandom() * 3.0,
        life: 0,
        maxLife: 0.26 + battleRandom() * 0.22,
        color: i % 3 === 0 ? 0xf0f9ff : i % 3 === 1 ? 0x38bdf8 : 0xa855f7,
        gravity: 420,
        drag: 0.92,
        kind: 'spark',
        angle: 0,
        vAngle: 0,
      });
    }
  }

  /** Dual intersecting X-Cross katana cleave! */
  public spawnXSlash(
    x: number,
    y: number,
    facing: 1 | -1,
    radius: number,
    palette: FighterPalette,
    vfxScale = 1,
    ultimate = false
  ): void {
    const style = ultimate ? 'ultimate' : 'arc';
    this.spawnSlash(x, y - 6, facing, radius, -1.95, 1.05, palette, style, vfxScale);
    this.spawnSlash(x + facing * 12, y + 6, facing, radius * 0.92, 1.55, -1.55, palette, style, vfxScale);
  }

  /** Dramatic vertical energy pillar for aerial plunge / Air E / Air Q slams! */
  public spawnAirPillar(
    x: number,
    groundY: number,
    palette: FighterPalette,
    vfxScale = 1,
    mega = false
  ): void {
    this.pillars.push({
      x,
      groundY,
      width: (mega ? 128 : 74) * vfxScale,
      height: (mega ? 460 : 280) * vfxScale,
      life: 0,
      maxLife: mega ? 0.52 : 0.36,
      outerColor: palette.slashOuter,
      midColor: palette.slashMid,
      coreColor: palette.slashCore,
    });
    this.spawnAuraRing(x, groundY, palette.slashCore, (mega ? 260 : 155) * vfxScale);
    this.spawnAuraRing(x, groundY, palette.slashMid, (mega ? 330 : 205) * vfxScale);
  }

  /** Mid-air vortex ring burst for aerial attacks/skills */
  public spawnAerialVortex(x: number, y: number, palette: FighterPalette, vfxScale = 1): void {
    this.rings.push({
      x,
      y,
      radius: 16,
      maxRadius: 128 * vfxScale,
      life: 0,
      maxLife: 0.28,
      color: palette.slashCore,
      width: 5,
      scaleY: 0.42,
    });
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius: 96 * vfxScale,
      life: 0,
      maxLife: 0.32,
      color: palette.slashMid,
      width: 4,
      scaleY: 0.92,
    });
  }

  public spawnImpact(
    x: number,
    y: number,
    facing: 1 | -1,
    palette: FighterPalette,
    heavy: boolean,
    vfxScale = 1,
    highNoon = false,
  ): void {
    const size = highNoon ? 0.42 * vfxScale : vfxScale;
    this.starbursts.push({
      x,
      y,
      radius: (heavy ? 78 : 44) * size,
      spikes: heavy ? 12 : 8,
      rotation: battleRandom() * Math.PI,
      life: 0,
      maxLife: highNoon ? 0.11 : heavy ? 0.22 : 0.14,
      outerColor: palette.slashMid,
      coreColor: palette.slashCore,
    });
    if (heavy) {
      this.spawnImpactFlareAsset(x, y, palette.slashMid, 0.24 * size);
    }

    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius: (heavy ? 135 : 70) * size,
      life: 0,
      maxLife: heavy ? 0.28 : 0.19,
      color: heavy ? palette.slashMid : palette.slashCore,
      width: highNoon ? 2 : heavy ? 6 : 3.5,
      scaleY: 1,
    });

    const count = Math.round((heavy ? 28 : 14) * vfxScale);
    for (let i = 0; i < count; i++) {
      // Consume the same four random samples per shard on both duel peers.
      const spread = (battleRandom() - 0.5) * (highNoon ? 1.55 : 2.1);
      const speed = (heavy ? 320 : 190) + battleRandom() * 380;
      const sizeRoll = battleRandom(), lifeRoll = battleRandom();
      if (highNoon && i >= Math.min(12, Math.round(10 * vfxScale))) continue;
      this.particles.push({
        x,
        y,
        vx: Math.cos(spread) * speed * facing,
        vy: Math.sin(spread) * speed - 70,
        size: (highNoon ? 1.3 : heavy ? 4 : 2.5) + sizeRoll * (highNoon ? 1.6 : 3),
        life: 0,
        maxLife: highNoon ? 0.08 + lifeRoll * 0.1 : 0.22 + lifeRoll * 0.28,
        color: i % 3 === 0 ? palette.slashCore : i % 2 === 0 ? palette.slashMid : palette.slashOuter,
        gravity: 520,
        drag: 0.93,
        kind: 'streak',
        angle: 0,
        vAngle: 0,
      });
    }
  }

  public spawnDodgeArc(x: number, y: number, facing: 1 | -1, customColor?: { outer: number; mid: number; core: number }): void {
    const outer = customColor?.outer ?? 0x1d4ed8;
    const mid = customColor?.mid ?? 0x38bdf8;
    const core = customColor?.core ?? 0xe0f2fe;
    if (this.mirrorEnabled && this.onMirrorVfx) {
      this.onMirrorVfx({ kind: 'dodge', x: Math.round(x), y: Math.round(y), dir: facing, color: mid });
    }

    this.slashes.push({
      x: x + facing * 12,
      y: y - 48,
      facing,
      radius: 54,
      thickness: 22,
      startAngle: -1.45,
      endAngle: 1.25,
      life: 0,
      maxLife: 0.24,
      outerColor: outer,
      midColor: mid,
      coreColor: core,
      style: 'arc',
    });

    this.rings.push({
      x,
      y: y - 44,
      radius: 14,
      maxRadius: 96,
      life: 0,
      maxLife: 0.26,
      color: mid,
      width: 4,
      scaleY: 0.95,
    });

    for (let i = 0; i < 14; i++) {
      this.particles.push({
        x: x + (battleRandom() - 0.5) * 28,
        y: y - 16 - battleRandom() * 68,
        vx: -facing * (140 + battleRandom() * 220),
        vy: (battleRandom() - 0.5) * 80,
        size: 2.5 + battleRandom() * 2.5,
        life: 0,
        maxLife: 0.22 + battleRandom() * 0.18,
        color: i % 2 === 0 ? mid : core,
        gravity: 0,
        drag: 0.9,
        kind: 'streak',
        angle: 0,
        vAngle: 0,
      });
    }
  }

  public spawnAuraRing(x: number, y: number, color: number, maxRadius = 115): void {
    if (this.mirrorEnabled && this.onMirrorVfx) {
      this.onMirrorVfx({ kind: 'aura', x: Math.round(x), y: Math.round(y), color, radius: Math.round(maxRadius) });
    }
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius,
      life: 0,
      maxLife: 0.34,
      color,
      width: 6,
      scaleY: 0.34,
    });
  }

  /** Metallic steel clash sparks + shield arc when enemy blocks an attack */
  public spawnBlockClash(x: number, y: number, facing: 1 | -1): void {
    this.starbursts.push({
      x,
      y,
      radius: 42,
      spikes: 6,
      rotation: battleRandom() * Math.PI,
      life: 0,
      maxLife: 0.15,
      outerColor: 0x38bdf8,
      coreColor: 0xffffff,
    });

    this.slashes.push({
      x: x - facing * 8,
      y,
      facing,
      radius: 46,
      thickness: 16,
      startAngle: -1.15,
      endAngle: 1.15,
      life: 0,
      maxLife: 0.2,
      outerColor: 0x0284c7,
      midColor: 0x7dd3fc,
      coreColor: 0xffffff,
      style: 'arc',
    });

    for (let i = 0; i < 16; i++) {
      const ang = (battleRandom() - 0.5) * 2.4;
      const speed = 180 + battleRandom() * 340;
      this.particles.push({
        x,
        y,
        vx: -facing * Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 60,
        size: 2.2 + battleRandom() * 2.4,
        life: 0,
        maxLife: 0.18 + battleRandom() * 0.2,
        color: i % 2 === 0 ? 0xfef08a : 0xe0f2fe,
        gravity: 480,
        drag: 0.92,
        kind: 'streak',
        angle: 0,
        vAngle: 0,
      });
    }
  }

  /** Shattering shield burst when breaking an enemy's guard! */
  public spawnGuardBreak(x: number, y: number): void {
    this.starbursts.push({
      x,
      y,
      radius: 95,
      spikes: 12,
      rotation: 0.2,
      life: 0,
      maxLife: 0.28,
      outerColor: 0xfacc15,
      coreColor: 0xffffff,
    });

    this.rings.push({
      x,
      y,
      radius: 14,
      maxRadius: 155,
      life: 0,
      maxLife: 0.34,
      color: 0xfef08a,
      width: 7,
      scaleY: 1,
    });

    for (let i = 0; i < 28; i++) {
      const ang = battleRandom() * Math.PI * 2;
      const speed = 220 + battleRandom() * 420;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 80,
        size: 3.5 + battleRandom() * 4,
        life: 0,
        maxLife: 0.3 + battleRandom() * 0.32,
        color: i % 3 === 0 ? 0xffffff : i % 2 === 0 ? 0xfacc15 : 0x38bdf8,
        gravity: 560,
        drag: 0.94,
        kind: i % 2 === 0 ? 'shard' : 'streak',
        angle: battleRandom() * Math.PI * 2,
        vAngle: (battleRandom() - 0.5) * 16,
      });
    }
  }

  public spawnGroundExplosion(
    x: number,
    groundY: number,
    facing: 1 | -1,
    palette: FighterPalette,
    mega = false,
    vfxScale = 1
  ): void {
    const shardCount = mega ? 11 : 5;
    if (this.mirrorEnabled && this.onMirrorVfx) {
      this.onMirrorVfx({
        kind: 'explosion',
        x: Math.round(x),
        y: Math.round(groundY),
        dir: facing,
        color: palette.slashMid,
        heavy: mega,
        vfxScale: Number(vfxScale.toFixed(2)),
      });
    }
    for (let i = 0; i < shardCount; i++) {
      const spread = (i - (shardCount - 1) / 2) * (mega ? 38 : 26) * vfxScale + (battleRandom() - 0.5) * 14;
      this.groundShards.push({
        x: x + spread + facing * (mega ? 70 : 28),
        y: groundY,
        height: ((mega ? 58 : 34) + battleRandom() * (mega ? 62 : 28)) * vfxScale,
        width: ((mega ? 26 : 16) + battleRandom() * 14) * vfxScale,
        tilt: (battleRandom() - 0.5) * 0.45 + facing * 0.18,
        life: 0,
        maxLife: mega ? 0.72 : 0.46,
        color: palette.slashMid,
        edgeColor: palette.bladeEdge,
      });
    }

    this.spawnAuraRing(x + facing * (mega ? 60 : 24), groundY, palette.slashMid, (mega ? 260 : 128) * vfxScale);
    if (mega) {
      this.spawnAuraRing(x + facing * 60, groundY, palette.slashCore, 188 * vfxScale);
    }

    const pCount = Math.round((mega ? 64 : 26) * vfxScale);
    for (let i = 0; i < pCount; i++) {
      const ang = -Math.PI * (0.1 + battleRandom() * 0.8);
      const speed = (mega ? 260 : 145) + battleRandom() * (mega ? 540 : 270);
      const isDebris = i % 3 === 0;
      this.particles.push({
        x: x + facing * (mega ? 65 : 24) + (battleRandom() - 0.5) * (mega ? 180 : 64),
        y: groundY - 4,
        vx: Math.cos(ang) * speed + facing * (mega ? 110 : 35),
        vy: Math.sin(ang) * speed - 60,
        size: isDebris ? 4 + battleRandom() * 5 : 3 + battleRandom() * 4.5,
        life: 0,
        maxLife: (mega ? 0.5 : 0.32) + battleRandom() * 0.45,
        color: isDebris ? 0x3b2b3a : i % 2 === 0 ? palette.slashCore : palette.slashMid,
        gravity: isDebris ? 920 : 280,
        drag: isDebris ? 0.98 : 0.95,
        kind: isDebris ? 'shard' : 'spark',
        angle: battleRandom() * Math.PI * 2,
        vAngle: (battleRandom() - 0.5) * 14,
      });
    }
  }

  public spawnDust(x: number, groundY: number, dir: number, count = 6): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (battleRandom() - 0.5) * 18,
        y: groundY - 2,
        vx: dir * (40 + battleRandom() * 90) + (battleRandom() - 0.5) * 50,
        vy: -25 - battleRandom() * 65,
        size: 4 + battleRandom() * 6,
        life: 0,
        maxLife: 0.25 + battleRandom() * 0.22,
        color: 0x94a3b8,
        gravity: -20,
        drag: 0.92,
        kind: 'smoke',
        angle: 0,
        vAngle: 0,
      });
    }
  }

  public spawnEmber(x: number, y: number, color: number): void {
    this.particles.push({
      x,
      y,
      vx: (battleRandom() - 0.5) * 35,
      vy: -35 - battleRandom() * 65,
      size: 1.5 + battleRandom() * 2.2,
      life: 0,
      maxLife: 0.45 + battleRandom() * 0.45,
      color,
      gravity: -20,
      drag: 0.98,
      kind: 'ember',
      angle: 0,
      vAngle: 0,
    });
  }

  public spawnAfterimage(joints: SkeletonJoints, color: number, scale = 1): void {
    const clone = (p: Vec2): Vec2 => ({ x: p.x, y: p.y });
    this.afterimages.push({
      joints: {
        hip: clone(joints.hip),
        chest: clone(joints.chest),
        neck: clone(joints.neck),
        head: clone(joints.head),
        shoulderL: clone(joints.shoulderL),
        elbowL: clone(joints.elbowL),
        handL: clone(joints.handL),
        shoulderR: clone(joints.shoulderR),
        elbowR: clone(joints.elbowR),
        handR: clone(joints.handR),
        kneeL: clone(joints.kneeL),
        footL: clone(joints.footL),
        kneeR: clone(joints.kneeR),
        footR: clone(joints.footR),
        bladeTipR: clone(joints.bladeTipR),
        bladeMidR: clone(joints.bladeMidR),
        bladeHiltR: clone(joints.bladeHiltR),
        bladeVisibleR: joints.bladeVisibleR,
        bladeTipL: clone(joints.bladeTipL),
        bladeMidL: clone(joints.bladeMidL),
        bladeHiltL: clone(joints.bladeHiltL),
        bladeVisibleL: joints.bladeVisibleL,
      },
      color,
      life: 0,
      maxLife: 0.26,
      scale,
    });
  }

  public spawnFloatingText(x: number, y: number, label: string, color = 0xffedd5, size = 22): void {
    const text = new Text({
      text: tx(label),
      style: {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: size,
        fontWeight: '700',
        fill: color,
        stroke: { color: 0x09060d, width: 4 },
      },
    });
    text.anchor.set(0.5);
    text.x = x + (battleRandom() - 0.5) * 24;
    text.y = y;
    this.textLayer.addChild(text);

    this.labels.push({
      text,
      vx: (battleRandom() - 0.5) * 45,
      vy: -105 - battleRandom() * 45,
      life: 0,
      maxLife: 0.72,
      baseScale: 1,
    });
  }

  public update(dt: number, draw = true): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const d = Math.pow(p.drag, dt * 60);
      p.vx *= d;
      p.vy = p.vy * d + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.vAngle * dt;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life += dt;
      if (this.slashes[i].life >= this.slashes[i].maxLife) this.slashes.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }

    for (let i = this.pillars.length - 1; i >= 0; i--) {
      this.pillars[i].life += dt;
      if (this.pillars[i].life >= this.pillars[i].maxLife) this.pillars.splice(i, 1);
    }

    for (let i = this.starbursts.length - 1; i >= 0; i--) {
      this.starbursts[i].life += dt;
      if (this.starbursts[i].life >= this.starbursts[i].maxLife) this.starbursts.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life += dt;
      if (this.afterimages[i].life >= this.afterimages[i].maxLife) this.afterimages.splice(i, 1);
    }

    for (let i = this.groundShards.length - 1; i >= 0; i--) {
      this.groundShards[i].life += dt;
      if (this.groundShards[i].life >= this.groundShards[i].maxLife) this.groundShards.splice(i, 1);
    }

    for (let i = this.blinkBeams.length - 1; i >= 0; i--) {
      this.blinkBeams[i].life += dt;
      if (this.blinkBeams[i].life >= this.blinkBeams[i].maxLife) this.blinkBeams.splice(i, 1);
    }

    for (let i = this.sonicShots.length - 1; i >= 0; i--) {
      this.sonicShots[i].life += dt;
      if (this.sonicShots[i].life >= this.sonicShots[i].maxLife) this.sonicShots.splice(i, 1);
    }

    for (let i = this.legendaryArrows.length - 1; i >= 0; i--) {
      this.legendaryArrows[i].life += dt;
      if (this.legendaryArrows[i].life >= this.legendaryArrows[i].maxLife) this.legendaryArrows.splice(i, 1);
    }

    for (let i = this.legendaryBursts.length - 1; i >= 0; i--) {
      this.legendaryBursts[i].life += dt;
      if (this.legendaryBursts[i].life >= this.legendaryBursts[i].maxLife) this.legendaryBursts.splice(i, 1);
    }

    // Update additive sprite impact flares
    for (let i = this.flareEffects.length - 1; i >= 0; i--) {
      const fl = this.flareEffects[i];
      fl.life += dt;
      if (fl.life >= fl.maxLife) {
        this.flareLayer.removeChild(fl.sprite);
        fl.sprite.destroy();
        this.flareEffects.splice(i, 1);
      } else {
        const t = fl.life / fl.maxLife;
        const sc = fl.startScale + (fl.endScale - fl.startScale) * (1 - Math.pow(1 - t, 3));
        fl.sprite.scale.set(sc);
        fl.sprite.rotation += fl.spinSpeed * dt;
        fl.sprite.alpha = Math.max(0, 1 - t * t);
      }
    }

    for (let i = this.labels.length - 1; i >= 0; i--) {
      const l = this.labels[i];
      l.life += dt;
      if (l.life >= l.maxLife) {
        this.textLayer.removeChild(l.text);
        l.text.destroy();
        this.labels.splice(i, 1);
        continue;
      }
      const t = l.life / l.maxLife;
      l.text.x += l.vx * dt;
      l.text.y += l.vy * dt;
      l.vy *= Math.pow(0.92, dt * 60);
      const pop = t < 0.16 ? 0.65 + (t / 0.16) * 0.55 : 1.2 - (t - 0.16) * 0.25;
      l.text.scale.set(l.baseScale * pop);
      l.text.alpha = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
    }

    if (draw) this.render();
  }

  private render(): void {
    const bg = this.backGraphics;
    const g = this.additiveGraphics;
    bg.clear();
    g.clear();

    // 1. Smoke & rock shards
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.kind === 'smoke') {
        bg.circle(p.x, p.y, p.size * (1 + (1 - alpha) * 1.1)).fill({ color: p.color, alpha: alpha * 0.26 });
      } else if (p.kind === 'shard') {
        const s = p.size;
        const c = Math.cos(p.angle);
        const sn = Math.sin(p.angle);
        bg.poly([
          p.x + c * s, p.y + sn * s,
          p.x - sn * s * 0.7, p.y + c * s * 0.7,
          p.x - c * s * 0.8, p.y - sn * s * 0.8,
        ]).fill({ color: 0x1a1324, alpha: Math.min(1, alpha * 1.4) });
        g.poly([
          p.x + c * s, p.y + sn * s,
          p.x - sn * s * 0.7, p.y + c * s * 0.7,
          p.x - c * s * 0.8, p.y - sn * s * 0.8,
        ]).stroke({ width: 1.5, color: 0xff8a2b, alpha: alpha * 0.85 });
      }
    }

    // 2. Vertical Aerial Energy Pillars
    for (const pl of this.pillars) {
      const t = pl.life / pl.maxLife;
      const alpha = Math.pow(1 - t, 1.3);
      const w = pl.width * (0.65 + t * 0.85) * (1 - t * 0.55);
      const h = pl.height * Math.min(1, t * 5.2);
      g.rect(pl.x - w * 0.9, pl.groundY - h, w * 1.8, h).fill({ color: pl.outerColor, alpha: alpha * 0.3 });
      g.rect(pl.x - w * 0.5, pl.groundY - h, w, h).fill({ color: pl.midColor, alpha: alpha * 0.62 });
      g.rect(pl.x - w * 0.2, pl.groundY - h, w * 0.4, h).fill({ color: pl.coreColor, alpha: alpha * 0.92 });
    }

    // 3. Erupting ground crystalline shards
    for (const sh of this.groundShards) {
      const t = sh.life / sh.maxLife;
      const rise = t < 0.14 ? t / 0.14 : 1;
      const fade = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
      const h = sh.height * rise;
      const w = sh.width;
      const tipX = sh.x + Math.sin(sh.tilt) * h;
      const tipY = sh.y - Math.cos(sh.tilt) * h;

      const pts = [sh.x - w * 0.5, sh.y + 4, tipX, tipY, sh.x + w * 0.5, sh.y + 4];
      bg.poly(pts).fill({ color: 0x1b1222, alpha: fade * 0.92 });
      g.poly(pts).fill({ color: sh.color, alpha: fade * 0.34 });
      g.poly(pts).stroke({ width: 2.5, color: sh.edgeColor, alpha: fade * 0.92 });
    }

    // 4. Afterimages (including dual katana ghosts!)
    for (const a of this.afterimages) {
      const alpha = (1 - a.life / a.maxLife) * 0.4;
      const j = a.joints;
      const stroke = { width: 5.5 * a.scale, color: a.color, alpha, cap: 'round' as const, join: 'round' as const };
      g.moveTo(j.hip.x, j.hip.y).lineTo(j.neck.x, j.neck.y).stroke(stroke);
      g.moveTo(j.shoulderL.x, j.shoulderL.y).lineTo(j.elbowL.x, j.elbowL.y).lineTo(j.handL.x, j.handL.y).stroke(stroke);
      g.moveTo(j.shoulderR.x, j.shoulderR.y).lineTo(j.elbowR.x, j.elbowR.y).lineTo(j.handR.x, j.handR.y).stroke(stroke);
      g.moveTo(j.hip.x, j.hip.y).lineTo(j.kneeL.x, j.kneeL.y).lineTo(j.footL.x, j.footL.y).stroke(stroke);
      g.moveTo(j.hip.x, j.hip.y).lineTo(j.kneeR.x, j.kneeR.y).lineTo(j.footR.x, j.footR.y).stroke(stroke);
      g.circle(j.head.x, j.head.y, RIG_DIMS.headRadius * a.scale).fill({ color: a.color, alpha: alpha * 0.85 });
      if (j.bladeVisibleR) {
        g.moveTo(j.handR.x, j.handR.y)
          .quadraticCurveTo(j.bladeMidR.x, j.bladeMidR.y, j.bladeTipR.x, j.bladeTipR.y)
          .stroke({ width: 3.2 * a.scale, color: a.color, alpha: alpha * 0.85, cap: 'round' });
      }
      if (j.bladeVisibleL) {
        g.moveTo(j.handL.x, j.handL.y)
          .quadraticCurveTo(j.bladeMidL.x, j.bladeMidL.y, j.bladeTipL.x, j.bladeTipL.y)
          .stroke({ width: 3.2 * a.scale, color: a.color, alpha: alpha * 0.85, cap: 'round' });
      }
    }

    // 5. Slash Arcs, Horizontal Pierce Cones, & Diagonal Meteor Dive Cones
    for (const s of this.slashes) {
      const t = s.life / s.maxLife;
      const alpha = Math.pow(1 - t, 1.35);

      if (s.style === 'pierce' || s.style === 'dive') {
        const angle = s.style === 'dive' ? 0.68 : 0; // Diagonal down-forward for Air E!
        const dx = Math.cos(angle) * s.facing;
        const dy = Math.sin(angle);
        const nx = -dy;
        const ny = dx * s.facing;
        const len = s.radius * (1.2 + t * 0.55);
        const w = s.thickness * (1 - t * 0.45);
        const tipX = s.x + dx * len;
        const tipY = s.y + dy * len;
        const tailX = s.x - dx * len * 0.65;
        const tailY = s.y - dy * len * 0.65;

        const drawCone = (widthMult: number, tipExtra: number, col: number, a: number) => {
          const hw = w * widthMult;
          g.poly([
            tailX - nx * hw, tailY - ny * hw,
            tipX + dx * tipExtra, tipY + dy * tipExtra,
            tailX + nx * hw, tailY + ny * hw,
          ]).fill({ color: col, alpha: a });
        };

        drawCone(1.18, 26, s.outerColor, alpha * 0.46);
        drawCone(0.68, 14, s.midColor, alpha * 0.8);
        drawCone(0.28, 4, s.coreColor, alpha * 0.96);
      } else {
        this.drawCrescentArc(g, s, t, 1.48, s.outerColor, alpha * 0.36);
        this.drawCrescentArc(g, s, t, 1.0, s.midColor, alpha * 0.78);
        if (s.secondaryMidColor !== undefined) {
          this.drawCrescentArc(g, s, Math.min(1, t + 0.08), 0.74, s.secondaryMidColor, alpha * 0.52);
        }
        this.drawCrescentArc(g, s, t, 0.44, s.coreColor, alpha * 0.96);
      }
    }

    // 6. Shockwave Rings
    for (const r of this.rings) {
      const t = r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = r.radius + (r.maxRadius - r.radius) * ease;
      const alpha = 1 - t;
      g.ellipse(r.x, r.y, rad, rad * r.scaleY).stroke({
        width: Math.max(1, r.width * (1 - t * 0.65)),
        color: r.color,
        alpha: alpha * 0.85,
      });
    }

    // 7. Starburst Impacts
    for (const st of this.starbursts) {
      const t = st.life / st.maxLife;
      const scale = t < 0.25 ? 0.5 + (t / 0.25) * 0.7 : 1.2 - (t - 0.25) * 0.5;
      const alpha = 1 - t;
      const outerR = st.radius * scale;
      const innerR = outerR * 0.22;

      const pts: number[] = [];
      const total = st.spikes * 2;
      for (let i = 0; i < total; i++) {
        const ang = st.rotation + (i * Math.PI) / st.spikes;
        const rad = i % 2 === 0 ? outerR * (i % 4 === 0 ? 1.15 : 0.78) : innerR;
        pts.push(st.x + Math.cos(ang) * rad, st.y + Math.sin(ang) * rad);
      }
      g.poly(pts).fill({ color: st.outerColor, alpha: alpha * 0.72 });
      g.circle(st.x, st.y, outerR * 0.28).fill({ color: st.coreColor, alpha: alpha * 0.95 });
    }

    // 8. Blink Teleport Lightning Beams (Alkone!)
    for (const b of this.blinkBeams) {
      if (b.highNoon) {
        drawHighNoonTrace(g, b, b.highNoon);
        continue;
      }
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      g.moveTo(b.x1, b.y1).lineTo(b.x2, b.y2).stroke({
        width: 14 * alpha,
        color: b.color,
        alpha: alpha * 0.45,
        cap: 'round',
      });
      g.moveTo(b.x1, b.y1).lineTo(b.x2, b.y2).stroke({
        width: 4.5 * alpha,
        color: b.coreColor,
        alpha: alpha * 0.96,
        cap: 'round',
      });
    }

    // 8b. Centone Full-Range 360° Sonic Pulse Shots
    for (const sh of this.sonicShots) {
      const t = Math.min(1, sh.life / sh.maxLife);
      const alpha = Math.pow(1 - t, 1.25);
      const headFrac = Math.min(1, t * 4.5 + 0.35);
      const cos = Math.cos(sh.angle);
      const sin = Math.sin(sh.angle);
      const nx = -sin;
      const ny = cos;
      const endX = sh.x + cos * sh.reach * headFrac;
      const endY = sh.y + sin * sh.reach * headFrac;
      const wScale = (sh.ultimate ? 1.9 : sh.heavy ? 1.35 : 0.92) * sh.vfxScale;

      // Soft outer amethyst beam + orchid mid + crisp white core
      g.moveTo(sh.x, sh.y).lineTo(endX, endY).stroke({
        width: 24 * wScale * (1 - t * 0.42),
        color: sh.outerColor,
        alpha: alpha * 0.28,
        cap: 'round',
      });
      g.moveTo(sh.x, sh.y).lineTo(endX, endY).stroke({
        width: 10.5 * wScale * (1 - t * 0.48),
        color: sh.midColor,
        alpha: alpha * 0.62,
        cap: 'round',
      });
      g.moveTo(sh.x, sh.y).lineTo(endX, endY).stroke({
        width: 3.4 * wScale * (1 - t * 0.35),
        color: sh.coreColor,
        alpha: alpha * 0.95,
        cap: 'round',
      });

      // Counter-phase twin harmonic oscillating sine waves (S+ resonance signature)
      const segs = sh.ultimate ? 32 : 22;
      const waveAmp = (sh.ultimate ? 24 : sh.heavy ? 16 : 11) * sh.vfxScale * (1 - t * 0.22);
      for (const phaseSign of [1, -1]) {
        g.moveTo(sh.x, sh.y);
        for (let i = 1; i <= segs; i++) {
          const u = i / segs;
          const bx = sh.x + (endX - sh.x) * u;
          const by = sh.y + (endY - sh.y) * u;
          const taper = Math.sin(u * Math.PI);
          const off = Math.sin(u * Math.PI * (sh.ultimate ? 7 : 4.5) - t * 16) * waveAmp * taper * phaseSign;
          g.lineTo(bx + nx * off, by + ny * off);
        }
        g.stroke({
          width: (phaseSign === 1 ? (sh.ultimate ? 3.4 : 2.3) : (sh.ultimate ? 2.2 : 1.5)) * sh.vfxScale,
          color: phaseSign === 1 ? sh.waveColor : sh.midColor,
          alpha: alpha * (phaseSign === 1 ? 0.94 : 0.72),
          cap: 'round',
        });
      }

      // Gliding perpendicular sonic Mach compression rings along the angled beam
      const ringCount = sh.ultimate ? 7 : sh.heavy ? 5 : 3;
      const ringSegs = 12;
      for (let i = 0; i < ringCount; i++) {
        const frac = Math.min(0.98, i / ringCount + t * 0.48);
        const cx = sh.x + cos * sh.reach * frac;
        const cy = sh.y + sin * sh.reach * frac;
        const rY = (15 + (i % 2 === 0 ? 8 : 4) + frac * (sh.ultimate ? 28 : 14)) * sh.vfxScale;
        const rX = rY * 0.34;
        for (let k = 0; k <= ringSegs; k++) {
          const theta = (k / ringSegs) * Math.PI * 2;
          const px = cx + cos * Math.cos(theta) * rX + nx * Math.sin(theta) * rY;
          const py = cy + sin * Math.cos(theta) * rX + ny * Math.sin(theta) * rY;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke({
          width: Math.max(1.2, (i === 0 ? 3.2 : 2.0) * sh.vfxScale * (1 - t * 0.42)),
          color: i % 2 === 0 ? sh.waveColor : sh.coreColor,
          alpha: alpha * (0.86 - frac * 0.25),
        });
      }
    }

    // 9. Additive Sparks, Embers & Streaks
    for (const p of this.particles) {
      if (p.kind === 'smoke' || p.kind === 'shard') continue;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.kind === 'streak') {
        const tailX = p.x - p.vx * 0.032;
        const tailY = p.y - p.vy * 0.032;
        g.moveTo(tailX, tailY).lineTo(p.x, p.y).stroke({
          width: Math.max(1, p.size * alpha),
          color: p.color,
          alpha: alpha * 0.95,
          cap: 'round',
        });
      } else {
        g.circle(p.x, p.y, p.size * (0.5 + alpha * 0.6)).fill({ color: p.color, alpha: alpha * 0.9 });
        g.circle(p.x, p.y, p.size * 1.9 * alpha).fill({ color: p.color, alpha: alpha * 0.22 });
      }
    }

    // 10. Bespoke Legendary Arrows & Distinct SSS / SSS Max Burst Signatures
    renderLegendarySignatureVfx(bg, g, this.legendaryArrows, this.legendaryBursts);
  }

  private drawCrescentArc(
    g: Graphics,
    s: SlashEffect,
    t: number,
    thicknessScale: number,
    color: number,
    fillAlpha: number
  ): void {
    const segs = s.style === 'ultimate' ? 28 : 18;
    const sweepReveal = Math.min(1, t * 4.8);
    const tailRetract = Math.max(0, (t - 0.16) / 0.84);
    const curStart = s.startAngle + (s.endAngle - s.startAngle) * (tailRetract * 0.78);
    const curEnd = s.startAngle + (s.endAngle - s.startAngle) * sweepReveal;
    const rad = s.radius * (1 + t * 0.14);
    const maxThick = s.thickness * thicknessScale * (1 - t * 0.45);

    const outerPts: Vec2[] = [];
    const innerPts: Vec2[] = [];

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const ang = curStart + (curEnd - curStart) * u;
      const profile = Math.sin(u * Math.PI) * (0.55 + u * 0.65);
      const halfT = maxThick * profile * 0.5;
      const rOut = rad + halfT;
      const rIn = Math.max(8, rad - halfT * 1.15);

      const cx = Math.cos(ang) * s.facing;
      const sy = Math.sin(ang);
      outerPts.push({ x: s.x + cx * rOut, y: s.y + sy * rOut });
      innerPts.push({ x: s.x + cx * rIn, y: s.y + sy * rIn });
    }

    const poly: number[] = [];
    for (const p of outerPts) poly.push(p.x, p.y);
    for (let i = innerPts.length - 1; i >= 0; i--) poly.push(innerPts[i].x, innerPts[i].y);

    g.poly(poly).fill({ color, alpha: fillAlpha });
  }
}
