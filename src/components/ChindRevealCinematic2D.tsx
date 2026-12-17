import { useEffect, useRef, useState } from 'react';
import { Application, Container, Graphics } from 'pixi.js';
import { FastForward } from 'lucide-react';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { FighterRenderer } from '../game/fighterRenderer';
import {
  buildHeroRenderOptions,
  buildHeroSkeletonOptions,
  createHeroScarfNodes,
  stepHeroScarfNodes,
} from '../game/render/heroRenderOptions';
import { initPixiAppWithFallback } from '../game/render/pixiBootstrap';
import {
  applyOrganicMotion,
  computeSkeleton,
  evaluateTargetPose,
  lerpPose,
} from '../game/rig';
import { FighterPalette, FighterState } from '../game/types';
import { RenderableChain, RenderableSakuraPetal, VfxManager } from '../game/vfx';

interface ChindRevealCinematic2DProps {
  muted?: boolean;
  onComplete: () => void;
}

const TOTAL_DURATION = 3.95;
const WORLD_W = 1280;
const WORLD_H = 720;
const GROUND_Y = 550;

const ENEMY_PALETTE: FighterPalette = {
  outline: 0xf43f5e,
  core: 0x0b0712,
  glow: 0xe11d48,
  aura: 0xf43f5e,
  eye: 0xfda4af,
  bladeEdge: 0xfecdd3,
  bladeHilt: 0x3f0a1d,
  slashOuter: 0x9f1239,
  slashMid: 0xf43f5e,
  slashCore: 0xfff1f2,
};

interface FallingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  highlighted: boolean;
}

class Cutscene2DAudio {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
          if (this.ctx.state === 'suspended') void this.ctx.resume();
        } catch {
          return null;
        }
      }
    }
    return this.ctx;
  }

  playSpearThrow() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.24);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playSakuraVanish() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft bell chime + wind flutter
    [880, 1174.6, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.035);
      gain.gain.setValueAtTime(0.045, now + i * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.45);
    });
  }

  playSpearThud() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playFireChainFinisher() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Fiery whip noise burst
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.14));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.4);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Metallic chain ring + deep impact punch
    const impact = ctx.createOscillator();
    const iGain = ctx.createGain();
    impact.type = 'sine';
    impact.frequency.setValueAtTime(175, now + 0.08);
    impact.frequency.exponentialRampToValueAtTime(36, now + 0.44);
    iGain.gain.setValueAtTime(0.22, now + 0.08);
    iGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    impact.connect(iGain);
    iGain.connect(ctx.destination);
    impact.start(now + 0.08);
    impact.stop(now + 0.48);
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}

/**
 * Fast, crisp 2D PixiJS Cutscene for ChinD [SS] Reveal:
 * 1) ChinD stands calmly under a sakura tree.
 * 2) Enemy throws a spear -> ChinD vanishes & cherry blossom petals pour densely.
 * 3) ChinD immediately reappears behind the enemy and swings the blazing Fire Chain-Spear to finish them.
 * 4) Smooth sakura-crimson flash transition directly into the Hero Reveal Banner.
 */
export function ChindRevealCinematic2D({
  muted = false,
  onComplete,
}: ChindRevealCinematic2DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const [flashOpacity, setFlashOpacity] = useState(0);

  const triggerFinish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let pixiApp: Application | null = null;
    const audio = new Cutscene2DAudio(muted);
    const chindDef = CHARACTER_DEFINITIONS.chind;

    const boot = async () => {
      const { app } = await initPixiAppWithFallback({
        resizeTo: host,
        background: 0x0b0818,
        backgroundAlpha: 1,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      });

      if (cancelled) {
        try {
          app.destroy(true, { children: true });
        } catch {
          // ignore
        }
        return;
      }

      pixiApp = app;
      host.innerHTML = '';
      app.canvas.style.display = 'block';
      app.canvas.style.width = '100%';
      app.canvas.style.height = '100%';
      host.appendChild(app.canvas);

      // World root container scaled to fill viewport with camera zoom/pan!
      const world = new Container();
      app.stage.addChild(world);

      const bgGfx = new Graphics();
      const treeGfx = new Graphics();
      const spearGfx = new Graphics();
      const chindRenderer = new FighterRenderer();
      const enemyRenderer = new FighterRenderer();
      const vfx = new VfxManager();

      world.addChild(bgGfx);
      world.addChild(treeGfx);
      world.addChild(enemyRenderer.container);
      world.addChild(chindRenderer.container);
      world.addChild(spearGfx);
      world.addChild(vfx.container);

      // Draw twilight sakura ruins backdrop (static once in world coordinates)
      bgGfx.rect(-300, -200, WORLD_W + 600, GROUND_Y + 200).fill({ color: 0x0f0b1e });
      bgGfx.rect(-300, 210, WORLD_W + 600, GROUND_Y - 210).fill({ color: 0x17102c, alpha: 0.72 });
      // Pale sakura moon
      bgGfx.circle(860, 175, 118).fill({ color: 0xf472b6, alpha: 0.08 });
      bgGfx.circle(860, 175, 74).fill({ color: 0xfbcfe8, alpha: 0.16 });
      bgGfx.circle(860, 175, 48).fill({ color: 0xfdf2f8, alpha: 0.88 });
      // Distant misty ridge & temple roofline
      bgGfx
        .poly([-200, GROUND_Y, 80, 410, 430, 470, 790, 390, 1140, 445, 1550, GROUND_Y])
        .fill({ color: 0x0b0817, alpha: 0.78 });
      // Distant torii gate silhouette on right horizon
      bgGfx.rect(745, 430, 8, 120).fill({ color: 0x160f29, alpha: 0.85 });
      bgGfx.rect(815, 430, 8, 120).fill({ color: 0x160f29, alpha: 0.85 });
      bgGfx.rect(728, 424, 112, 10).fill({ color: 0x1c1233, alpha: 0.9 });
      bgGfx.rect(738, 444, 92, 6).fill({ color: 0x1c1233, alpha: 0.85 });
      // Deep ground + crisp sakura neon floor line (exact Lobby look)
      bgGfx.rect(-300, GROUND_Y, WORLD_W + 600, 420).fill({ color: 0x07050f });
      bgGfx.moveTo(-300, GROUND_Y).lineTo(WORLD_W + 300, GROUND_Y).stroke({
        width: 10,
        color: 0xf472b6,
        alpha: 0.22,
      });
      bgGfx.moveTo(-300, GROUND_Y).lineTo(WORLD_W + 300, GROUND_Y).stroke({
        width: 2.6,
        color: 0xf472b6,
        alpha: 0.9,
      });

      // Draw stylized 2D Sakura Tree on the left (trunk around x=295, canopy hanging over ChinD at x=430)
      const drawSakuraTree = (shakeX: number) => {
        treeGfx.clear();
        const tx = 295 + shakeX;
        // Gnarled obsidian trunk & spreading branches
        treeGfx
          .moveTo(tx - 24, GROUND_Y + 4)
          .quadraticCurveTo(tx - 10, 430, tx + 8, 310)
          .quadraticCurveTo(tx + 24, 230, tx + 96, 178)
          .stroke({ width: 34, color: 0x100a1c, cap: 'round' });
        treeGfx
          .moveTo(tx + 4, 330)
          .quadraticCurveTo(tx + 95, 250, tx + 245, 232)
          .stroke({ width: 16, color: 0x100a1c, cap: 'round' });
        treeGfx
          .moveTo(tx - 6, 300)
          .quadraticCurveTo(tx - 75, 235, tx - 145, 215)
          .stroke({ width: 15, color: 0x100a1c, cap: 'round' });
        treeGfx
          .moveTo(tx + 58, 222)
          .quadraticCurveTo(tx + 140, 170, tx + 225, 165)
          .stroke({ width: 11, color: 0x100a1c, cap: 'round' });
        // Subtle moonlight rim on trunk
        treeGfx
          .moveTo(tx + 12, GROUND_Y)
          .quadraticCurveTo(tx + 20, 420, tx + 32, 318)
          .stroke({ width: 2.2, color: 0xc084fc, alpha: 0.32, cap: 'round' });

        // Layered blossom canopy clusters (dark plum base -> sakura pink -> luminous highlight)
        const clusters = [
          { x: tx + 110, y: 168, rx: 148, ry: 74 },
          { x: tx + 245, y: 215, rx: 122, ry: 58 },
          { x: tx - 45, y: 190, rx: 128, ry: 66 },
          { x: tx - 138, y: 225, rx: 94, ry: 50 },
          { x: tx + 24, y: 132, rx: 120, ry: 56 },
          { x: tx + 195, y: 150, rx: 100, ry: 48 },
        ];
        for (const c of clusters) {
          treeGfx.ellipse(c.x, c.y + 8, c.rx * 1.04, c.ry * 1.04).fill({
            color: 0x4a1238,
            alpha: 0.88,
          });
          treeGfx.ellipse(c.x, c.y, c.rx * 0.92, c.ry * 0.88).fill({
            color: 0xdb2777,
            alpha: 0.65,
          });
          treeGfx.ellipse(c.x + 12, c.y - 10, c.rx * 0.62, c.ry * 0.56).fill({
            color: 0xf472b6,
            alpha: 0.72,
          });
          treeGfx.ellipse(c.x + 22, c.y - 16, c.rx * 0.32, c.ry * 0.28).fill({
            color: 0xfbcfe8,
            alpha: 0.45,
          });
        }
      };
      drawSakuraTree(0);

      // Sakura petals array (gentle at first, then pours densely when ChinD vanishes!)
      const petals: FallingPetal[] = [];
      const spawnPetal = (x: number, y: number, denseBurst = false) => {
        petals.push({
          x,
          y,
          vx: (denseBurst ? -85 - Math.random() * 140 : -24 - Math.random() * 34),
          vy: (denseBurst ? 65 + Math.random() * 120 : 34 + Math.random() * 44),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * (denseBurst ? 7.5 : 3.5),
          size: denseBurst ? 5.2 + Math.random() * 4.4 : 4.2 + Math.random() * 3.0,
          highlighted: Math.random() < (denseBurst ? 0.45 : 0.25),
        });
      };

      for (let i = 0; i < 20; i++) {
        spawnPetal(160 + Math.random() * 760, 120 + Math.random() * 410, false);
      }

      // Character states
      let t = 0;
      let clock = 0;
      let chindX = 435;
      let chindFacing: 1 | -1 = 1;
      let chindVisible = true;
      let chindPose = evaluateTargetPose('idle', 0, 1, 0, 0, 'chind', false, false);
      const chindScarf = createHeroScarfNodes(chindX, GROUND_Y, 1, 6);

      let enemyX = 1120;
      let enemyY = GROUND_Y;
      let enemyVx = 0;
      let enemyVy = 0;
      const enemyFacing: 1 | -1 = -1;
      let enemyVisible = false;
      let enemyAlpha = 1;
      let enemyPose = evaluateTargetPose('idle', 0, 1, 0, 0, 'alkone', false, false, 'assassin');

      // Thrown spear state
      let spearActive = false;
      let spearEmbedded = false;
      let spearX = 860;
      const spearY = GROUND_Y - 62;
      const spearTrail: { x: number; y: number }[] = [];
      let treeShakeTimer = 0;

      // Camera & shake state
      let camX = 560;
      let camY = 420;
      let camZoom = 1.06;
      let shakeAmp = 0;

      // One-shot cue flags
      const cues = {
        enemyArrived: false,
        spearThrown: false,
        chindVanished: false,
        spearHitTree: false,
        chindReappeared: false,
        fireChainWhipped: false,
        enemyFinished: false,
      };

      let lastFlashState = 0;

      app.ticker.add((ticker) => {
        if (cancelled || completedRef.current) return;
        const dt = Math.min(0.04, ticker.deltaMS / 1000);
        t += dt;
        clock += dt;

        // ==================== CHOREOGRAPHY CUES ====================
        // 1. Enemy dashes in from the right (0.85s)
        if (!cues.enemyArrived && t >= 0.82) {
          cues.enemyArrived = true;
          enemyVisible = true;
          enemyX = 1090;
        }

        // Smooth enemy dash into throwing stance at x = 855
        if (enemyVisible && !cues.enemyFinished) {
          if (t < 1.15) {
            const p = Math.min(1, (t - 0.82) / 0.33);
            const easeOut = 1 - Math.pow(1 - p, 3);
            enemyX = 1090 + (855 - 1090) * easeOut;
          }
        }

        // 2. Enemy throws spear toward ChinD (1.16s)
        if (!cues.spearThrown && t >= 1.16) {
          cues.spearThrown = true;
          spearActive = true;
          spearX = enemyX - 28;
          audio.playSpearThrow();
        }

        // Update thrown spear flying left toward ChinD & tree trunk!
        if (spearActive && !spearEmbedded) {
          spearX -= 1650 * dt;
          spearTrail.push({ x: spearX, y: spearY });
          if (spearTrail.length > 9) spearTrail.shift();

          // 3. Split-second before spear hits ChinD -> CHIND VANISHES + DENSE SAKURA PETALS!
          if (!cues.chindVanished && spearX <= chindX + 68) {
            cues.chindVanished = true;
            chindVisible = false;
            audio.playSakuraVanish();

            // Afterimage + sakura burst at ChinD's vacated spot
            const vanishJoints = computeSkeleton(
              chindX,
              GROUND_Y,
              chindFacing,
              chindPose,
              1.18,
              buildHeroSkeletonOptions('chind')
            );
            vfx.spawnAfterimage(vanishJoints, 0xc084fc, 1.18);
            vfx.spawnAuraRing(chindX, GROUND_Y - 56, 0xf472b6, 95);

            // Pour dense cherry blossom petals across screen ("hoa đào rơi nhiều hơn")!
            for (let i = 0; i < 68; i++) {
              spawnPetal(
                140 + Math.random() * 1120,
                -20 + Math.random() * 440,
                true
              );
            }
            // Extra tight swirl right where ChinD vanished
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * Math.PI * 2;
              petals.push({
                x: chindX + Math.cos(a) * (12 + Math.random() * 28),
                y: GROUND_Y - 55 + Math.sin(a) * (20 + Math.random() * 35),
                vx: Math.cos(a) * (95 + Math.random() * 110) - 40,
                vy: Math.sin(a) * (60 + Math.random() * 80) - 25,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 9,
                size: 5.5 + Math.random() * 3.8,
                highlighted: i % 2 === 0,
              });
            }
          }

          // Spear embeds into the sakura tree trunk behind ChinD!
          if (!cues.spearHitTree && spearX <= 318) {
            cues.spearHitTree = true;
            spearEmbedded = true;
            spearX = 318;
            treeShakeTimer = 0.24;
            shakeAmp = Math.max(shakeAmp, 6);
            audio.playSpearThud();
            vfx.spawnImpact(324, spearY, -1, ENEMY_PALETTE, false, 0.85);
            // Shake more blossoms loose from canopy
            for (let i = 0; i < 26; i++) {
              spawnPetal(170 + Math.random() * 420, 150 + Math.random() * 110, true);
            }
          }
        }

        // 4. Immediately reappear BEHIND the enemy (1.84s)!
        if (!cues.chindReappeared && t >= 1.84) {
          cues.chindReappeared = true;
          chindX = 1020;
          chindFacing = -1;
          chindVisible = true;
          // Snap scarf cleanly to new location behind enemy
          for (let i = 0; i < chindScarf.length; i++) {
            chindScarf[i].x = chindX + i * 8;
            chindScarf[i].y = GROUND_Y - 54 + i * 2;
          }
          vfx.spawnAuraRing(chindX, GROUND_Y - 58, 0xf472b6, 86);
          for (let i = 0; i < 16; i++) {
            spawnPetal(chindX + (Math.random() - 0.5) * 70, GROUND_Y - 90 + Math.random() * 75, true);
          }
        }

        // 5. Swing the Blazing Fire Chain-Spear (2.02s)!
        if (!cues.fireChainWhipped && t >= 2.02) {
          cues.fireChainWhipped = true;
          audio.playFireChainFinisher();
          shakeAmp = 14;
        }

        // 6. Enemy hit & obliterated by Fire Chain-Spear (2.16s)!
        if (!cues.enemyFinished && t >= 2.16) {
          cues.enemyFinished = true;
          enemyVx = -420;
          enemyVy = -190;
          shakeAmp = 18;
          const firePalette: FighterPalette = {
            ...chindDef.palette,
            slashOuter: 0xea580c,
            slashMid: 0xf97316,
            slashCore: 0xfef08a,
          };
          vfx.spawnImpact(enemyX, GROUND_Y - 58, -1, firePalette, true, 1.45);
          vfx.spawnGroundExplosion(enemyX - 24, GROUND_Y, -1, firePalette, true, 1.05);
          vfx.spawnSlash(enemyX + 10, GROUND_Y - 62, -1, 138, -0.7, 0.9, firePalette, 'ultimate', 1.25);
          for (let i = 0; i < 24; i++) {
            vfx.spawnEmber(
              enemyX + (Math.random() - 0.5) * 80,
              GROUND_Y - 25 - Math.random() * 90,
              i % 2 === 0 ? 0xf97316 : 0xf472b6
            );
          }
        }

        // Enemy knockback & dissolve after finisher hit
        if (cues.enemyFinished && enemyVisible) {
          enemyX += enemyVx * dt;
          enemyY += enemyVy * dt;
          enemyVy += 780 * dt;
          if (enemyY > GROUND_Y) {
            enemyY = GROUND_Y;
            enemyVy = 0;
            enemyVx *= 0.86;
          }
          const deathProgress = Math.max(0, (t - 2.16) / 0.58);
          enemyAlpha = Math.max(0, 1 - deathProgress);
          if (enemyAlpha <= 0.02) {
            enemyVisible = false;
          }
        }

        // ==================== CONTINUOUS PETAL RAIN ====================
        const petalRate = cues.chindVanished ? 0.018 : 0.14;
        if (Math.random() < dt / petalRate && petals.length < 160) {
          spawnPetal(
            180 + Math.random() * 1160,
            cues.chindVanished ? -12 : 120 + Math.random() * 110,
            cues.chindVanished
          );
        }

        const renderPetals: RenderableSakuraPetal[] = [];
        for (let i = petals.length - 1; i >= 0; i--) {
          const p = petals[i];
          p.x += (p.vx + Math.sin(clock * 2.6 + i) * 24) * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          if (p.y > GROUND_Y + 40 || p.x < -120) {
            petals.splice(i, 1);
            continue;
          }
          renderPetals.push({
            x: p.x,
            y: p.y,
            rot: p.rot,
            size: p.size,
            highlighted: p.highlighted,
          });
        }

        // ==================== TREE SHAKE ====================
        if (treeShakeTimer > 0) {
          treeShakeTimer = Math.max(0, treeShakeTimer - dt);
          drawSakuraTree(Math.sin(clock * 62) * 5.5 * (treeShakeTimer / 0.24));
        }

        // ==================== RENDER CHIND (EXACT IN-GAME RIG) ====================
        let chindState: FighterState = 'idle';
        let chindStateTime = clock;
        let chindStateDur = 1;
        if (cues.fireChainWhipped && t < 2.62) {
          chindState = 'chindAttack3';
          chindStateTime = t - 2.02;
          chindStateDur = 0.58;
        }
        const rawChindPose = evaluateTargetPose(
          chindState,
          chindStateTime,
          chindStateDur,
          clock,
          0,
          'chind',
          false,
          false
        );
        chindPose = lerpPose(
          chindPose,
          applyOrganicMotion(rawChindPose, 0, 0, 0, chindFacing),
          1 - Math.exp(-24 * dt)
        );
        const chindJoints = computeSkeleton(
          chindX,
          GROUND_Y,
          chindFacing,
          chindPose,
          1.18,
          buildHeroSkeletonOptions('chind')
        );
        stepHeroScarfNodes(chindScarf, chindJoints.neck, chindFacing, 1.18, 0, clock, dt);

        chindRenderer.container.visible = chindVisible;
        if (chindVisible) {
          chindRenderer.render(
            chindJoints,
            chindX,
            GROUND_Y,
            GROUND_Y,
            chindFacing,
            chindDef.palette,
            1.18,
            buildHeroRenderOptions('chind', {
              state: chindState,
              clock,
              facing: chindFacing,
              scarfNodes: chindScarf,
              energyAura: cues.fireChainWhipped && t < 2.75 ? 0.85 : 0.15,
            })
          );
        }

        // ==================== RENDER ENEMY (EXACT IN-GAME RIG) ====================
        enemyRenderer.container.visible = enemyVisible;
        enemyRenderer.container.alpha = enemyAlpha;
        if (enemyVisible) {
          let eState: FighterState = 'idle';
          let eStateTime = clock;
          let eStateDur = 1;
          if (cues.enemyFinished) {
            eState = 'knockback';
            eStateTime = t - 2.16;
            eStateDur = 0.6;
          } else if (t >= 1.05 && t < 1.5) {
            eState = 'attack2';
            eStateTime = t - 1.05;
            eStateDur = 0.45;
          } else if (t < 1.05) {
            eState = 'run';
          }
          const rawEnemyPose = evaluateTargetPose(
            eState,
            eStateTime,
            eStateDur,
            clock,
            enemyVy,
            'alkone',
            false,
            false,
            'assassin'
          );
          enemyPose = lerpPose(
            enemyPose,
            applyOrganicMotion(rawEnemyPose, enemyVx, enemyVy, 0, enemyFacing),
            1 - Math.exp(-22 * dt)
          );
          const enemyJoints = computeSkeleton(enemyX, enemyY, enemyFacing, enemyPose, 1.12);
          enemyRenderer.render(
            enemyJoints,
            enemyX,
            GROUND_Y,
            enemyY,
            enemyFacing,
            ENEMY_PALETTE,
            1.12,
            {
              flashWhite: cues.enemyFinished && t < 2.34,
              invincible: false,
              isBlocking: false,
              isStunned: false,
              guardRatio: 1,
              telegraph: t >= 1.02 && t < 1.18 ? 0.9 : 0,
              bladeTrailR: [],
              bladeTrailL: [],
              enemyArchetype: 'assassin',
              empoweredBlades: false,
              vfxIntensity: 1,
              showRig: false,
              hpRatio: 1,
              showHpBar: false,
              isBoss: false,
              energyAura: 0,
              clock,
            }
          );
        }

        // ==================== RENDER THROWN SPEAR ====================
        spearGfx.clear();
        if (spearActive) {
          // Motion streak while flying
          if (!spearEmbedded && spearTrail.length >= 2) {
            for (let i = 1; i < spearTrail.length; i++) {
              const f = i / spearTrail.length;
              spearGfx
                .moveTo(spearTrail[i - 1].x, spearTrail[i - 1].y)
                .lineTo(spearTrail[i].x, spearTrail[i].y)
                .stroke({ width: 10 * f, color: 0xf43f5e, alpha: f * 0.55, cap: 'round' });
            }
          }
          const wobble = spearEmbedded && treeShakeTimer > 0 ? Math.sin(clock * 68) * 3.5 : 0;
          // Dark spear shaft + glowing crimson spearhead pointing left
          spearGfx
            .moveTo(spearX + 94, spearY + wobble)
            .lineTo(spearX - 10, spearY)
            .stroke({ width: 5.5, color: 0x160a1f, cap: 'round' });
          spearGfx
            .moveTo(spearX + 92, spearY + wobble)
            .lineTo(spearX - 8, spearY)
            .stroke({ width: 2.2, color: 0xf43f5e, alpha: 0.9, cap: 'round' });
          // Glowing barbed tip
          spearGfx
            .poly([
              spearX - 32, spearY,
              spearX + 2, spearY - 9,
              spearX - 6, spearY,
              spearX + 2, spearY + 9,
            ])
            .fill({ color: 0xf43f5e, alpha: 0.96 });
          spearGfx
            .poly([
              spearX - 24, spearY,
              spearX - 2, spearY - 4.5,
              spearX - 6, spearY,
              spearX - 2, spearY + 4.5,
            ])
            .fill({ color: 0xfff1f2, alpha: 0.98 });
        }

        // ==================== RENDER BLAZING FIRE CHAIN-SPEAR + PETALS ====================
        const activeChains: RenderableChain[] = [];
        if (cues.fireChainWhipped && t < 2.66) {
          const ct = (t - 2.02) / 0.64;
          // Rapid whip extension across enemy's back & slight retract
          const ext = ct < 0.28 ? ct / 0.28 : Math.max(0, 1 - (ct - 0.28) / 0.72);
          const reach = 340 * Math.sin(Math.min(1, ext) * (Math.PI * 0.5));
          const sweepY = (ct - 0.35) * 48;
          activeChains.push({
            x1: chindJoints.handR.x,
            y1: chindJoints.handR.y,
            x2: chindJoints.handR.x - reach,
            y2: chindJoints.handR.y - 12 + sweepY,
            fiery: true,
            aberration: false,
            waveAmp: 22 * (1 - ct * 0.5),
            wavePhase: clock * 36,
            sag: 8 * (1 - ext),
            showSpearhead: true,
          });
        }

        vfx.update(dt);
        vfx.renderWorldEntities(
          [],
          [],
          [],
          [],
          [],
          [],
          activeChains,
          null,
          renderPetals
        );

        // ==================== CINEMATIC 2D CAMERA ====================
        let targetCamX = 560;
        let targetCamY = 425;
        let targetZoom = 1.08;
        if (t < 1.0) {
          // Framing ChinD peacefully under the sakura tree
          targetCamX = 485;
          targetCamY = 415;
          targetZoom = 1.12 + t * 0.06;
        } else if (t < 1.82) {
          // Widen slightly to show enemy throwing spear + dense sakura burst
          targetCamX = 635;
          targetCamY = 425;
          targetZoom = 1.02;
        } else {
          // Snap focus onto ChinD appearing behind enemy & swinging Fire Chain-Spear!
          targetCamX = 880;
          targetCamY = 435;
          targetZoom = 1.18;
        }

        const camLerp = 1 - Math.exp(-7.5 * dt);
        camX += (targetCamX - camX) * camLerp;
        camY += (targetCamY - camY) * camLerp;
        camZoom += (targetZoom - camZoom) * camLerp;

        shakeAmp *= Math.exp(-9 * dt);
        const sx = shakeAmp > 0.3 ? (Math.random() - 0.5) * shakeAmp * 2 : 0;
        const sy = shakeAmp > 0.3 ? (Math.random() - 0.5) * shakeAmp * 2 : 0;

        const sw = app.screen.width || window.innerWidth;
        const sh = app.screen.height || window.innerHeight;
        const baseScale = Math.max(sw / WORLD_W, sh / WORLD_H);
        const finalScale = baseScale * camZoom;

        world.scale.set(finalScale);
        world.position.set(
          sw * 0.5 - camX * finalScale + sx,
          sh * 0.54 - camY * finalScale + sy
        );

        // ==================== SMOOTH TRANSITION FLASH TO BANNER ====================
        if (t >= 3.32) {
          const nextFlash = Math.min(1, (t - 3.32) / 0.58);
          if (Math.abs(nextFlash - lastFlashState) > 0.03 || nextFlash >= 0.99) {
            lastFlashState = nextFlash;
            setFlashOpacity(nextFlash);
          }
        }

        if (t >= TOTAL_DURATION) {
          triggerFinish();
        }
      });
    };

    void boot();

    return () => {
      cancelled = true;
      audio.dispose();
      if (pixiApp) {
        try {
          pixiApp.destroy(true, { children: true });
        } catch {
          // ignore
        }
        pixiApp = null;
      }
    };
  }, [muted]);

  return (
    <div
      className="cinematic-3d-overlay"
      role="dialog"
      aria-label="Hoạt ảnh giới thiệu ChinD hạng SS"
    >
      <div ref={hostRef} className="cinematic-3d-canvas-host" />

      {/* Subtle cinema letterbox */}
      <div className="cinematic-letterbox top" />
      <div className="cinematic-letterbox bottom" />

      {/* Minimal top-left tag & skip button */}
      <div className="cinematic-hud-top">
        <div className="cinematic-tag font-display">
          <span className="cinematic-tag-dot" />
          <span>SS · CHIND</span>
        </div>

        <button
          type="button"
          className="cinematic-skip-btn font-display"
          onClick={triggerFinish}
        >
          <FastForward size={14} /> Bỏ qua
        </button>
      </div>

      {/* Smooth sakura-crimson transition flash into Hero Reveal Banner */}
      <div
        className="cinematic-transition-flash"
        style={{ opacity: flashOpacity }}
      />
    </div>
  );
}
