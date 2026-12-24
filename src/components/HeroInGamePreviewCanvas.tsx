import { useEffect, useRef } from 'react';
import { Application, Graphics } from 'pixi.js';
import { CHARACTER_DEFINITIONS } from '../game/classes';
import { FighterRenderer } from '../game/fighterRenderer';
import { drawDenraiBackdrop } from '../game/render/denraiVisuals';
import { HERO_PORTRAIT_FRAME } from '../game/render/heroPortraits';
import {
  buildHeroRenderOptions,
  buildHeroSkeletonOptions,
  createHeroScarfNodes,
  stepHeroScarfNodes,
} from '../game/render/heroRenderOptions';
import { destroyPixiAppSafely, initPixiAppWithFallback } from '../game/render/pixiBootstrap';
import {
  applyOrganicMotion,
  computeSkeleton,
  evaluateTargetPose,
  lerpPose,
} from '../game/rig';
import { CharacterId, FighterState, Vec2 } from '../game/types';

interface HeroInGamePreviewCanvasProps {
  heroId: CharacterId;
  /** Increment to play a brief signature flourish when the user clicks the frame */
  actionTrigger?: number;
  width?: number;
  height?: number;
  compact?: boolean;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  isPetal: boolean;
}

function hasVisiblePreview(canvas: HTMLCanvasElement): boolean {
  const sample = document.createElement('canvas');
  sample.width = 32;
  sample.height = 32;
  const context = sample.getContext('2d');
  if (!context) return false;
  context.drawImage(canvas, 0, 0, sample.width, sample.height);
  return context.getImageData(0, 0, sample.width, sample.height).data
    .some((value, index) => index % 4 === 3 && value > 0);
}

function getPreviewFlourishState(heroId: CharacterId): FighterState {
  switch (heroId) {
    case 'chind':
      return 'chindAttack2';
    case 'ronin':
      return 'attack2';
    case 'denrai':
      return 'denraiShoot';
    case 'aether':
      return 'aetherThrow';
    case 'kazetsu':
      return 'kazetsuAttack2';
    case 'gnyx':
      return 'gnyxAttack1';
    case 'juraen':
      return 'juraenLance1';
    case 'mujinkafu':
      return 'mujinkafuAtk1';
    case 'takayo':
      return 'takayoAttack1';
    case 'oceanor':
      return 'oceanorAttack1';
    case 'huyiyang':
      return 'huyiyangThrow';
    case 'kensei':
      return 'kenseiAttack1';
    case 'chronos':
      return 'chronosCast';
    case 'nagozae':
      return 'nagozaeAttack1';
    case 'zhiming':
      return 'zhimingAttack1';
    case 'tfuneon':
      return 'tfuneonBaton1';
    case 'veldris':
      return 'veldrisShoot';
    case 'kohano':
      return 'kohanoAttack1';
    case 'enader':
      return 'enaderPistol';
    case 'centone': return 'centoneAttack3';
    case 'boeshoko': return 'boeshokoAttack3';
    case 'takiiro':
      return 'takiiroBeam';
    default:
      return 'attack2';
  }
}

/**
 * Renders the EXACT in-game PixiJS FighterRenderer standing idle just like in the Lobby
 * (matching the live Stickman Battle lobby silhouette, cloak/mask/weapon, neon outline,
 * glowing floor horizon line & soft drifting motes).
 */
export function HeroInGamePreviewCanvas({
  heroId,
  actionTrigger = 0,
  width = 300,
  height = 320,
  compact = false,
}: HeroInGamePreviewCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const triggerStateRef = useRef<{ active: boolean; elapsed: number; variant: number }>({
    active: false,
    elapsed: 0,
    variant: 0,
  });

  useEffect(() => {
    if (actionTrigger > 0) {
      triggerStateRef.current = { active: true, elapsed: 0, variant: (actionTrigger - 1) % 2 };
    }
  }, [actionTrigger]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const hero = CHARACTER_DEFINITIONS[heroId];
    let cancelled = false;
    let pixiApp: Application | null = null;

    const boot = async () => {
      const { app } = await initPixiAppWithFallback({
        resizeTo: host,
        background: 0x0f0c20,
        backgroundAlpha: compact ? 0 : 1,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2),
        autoDensity: true,
        autoStart: false,
      });

      if (cancelled) {
        destroyPixiAppSafely(app);
        return;
      }

      pixiApp = app;
      if (compact) app.ticker.maxFPS = 30;
      app.canvas.style.display = 'block';
      app.canvas.style.width = '100%';
      app.canvas.style.height = '100%';

      const bgGfx = new Graphics();
      const motesGfx = new Graphics();
      motesGfx.blendMode = 'add';
      const fighterRenderer = new FighterRenderer();

      app.stage.addChild(bgGfx);
      app.stage.addChild(fighterRenderer.container);
      app.stage.addChild(motesGfx);

      const defaultScale = Math.max(1.05, Math.min(1.52, height / 215));
      const facing: 1 | -1 = 1;
      const centerX = width * 0.5;
      const groundY = height * 0.785;

      // Subtle lobby backdrop + crisp neon floor line (exact Lobby look)
      const drawBackdrop = (w: number, h: number, gY: number, scale: number) => {
        bgGfx.clear();
        if (heroId === 'denrai') {
          drawDenraiBackdrop(bgGfx, w, h, gY, scale, hero.palette);
          return;
        }
        // Upper dark twilight sky
        bgGfx.rect(0, 0, w, gY).fill({ color: 0x131026, alpha: 1 });
        // Soft ambient haze behind character
        bgGfx.ellipse(w * 0.5, gY - 72 * scale, 105 * scale, 95 * scale).fill({
          color: hero.palette.glow,
          alpha: 0.08,
        });
        // Subtle darker mid horizon band like sakura_ruins lobby
        bgGfx.rect(0, gY - 58 * scale, w, 58 * scale).fill({
          color: 0x0d0b1a,
          alpha: 0.45,
        });
        // Deep floor below horizon
        bgGfx.rect(0, gY, w, h - gY).fill({ color: 0x080611, alpha: 1 });
        // Soft glow reflection along floor edge
        bgGfx.moveTo(0, gY).lineTo(w, gY).stroke({
          width: 7,
          color: heroId === 'chind' ? 0xf472b6 : hero.palette.glow,
          alpha: 0.22,
        });
        // Crisp luminous floor line (identical to Lobby pink-purple floor line!)
        bgGfx.moveTo(0, gY).lineTo(w, gY).stroke({
          width: 2.2,
          color: heroId === 'chind' ? 0xf472b6 : hero.palette.outline,
          alpha: 0.85,
        });
      };

      if (!compact) drawBackdrop(width, height, groundY, defaultScale);

      let clock = 0;
      let pose = evaluateTargetPose('idle', 0, 1, 0, 0, heroId, false, false);
      const scarfNodes = createHeroScarfNodes(centerX, groundY, facing, 6);
      const bladeTrailR: Vec2[] = [];
      const bladeTrailL: Vec2[] = [];

      const motes: AmbientMote[] = [];
      const spawnMote = (x: number, y: number, scale: number, initial = false) => {
        const isPetal = heroId === 'chind' && Math.random() < 0.35;
        motes.push({
          x: x + (Math.random() - 0.5) * 68 * scale,
          y: y - (initial ? Math.random() * 110 : 8 + Math.random() * 78) * scale,
          vx: (Math.random() - 0.5) * 14 + (isPetal ? 10 : 0),
          vy: isPetal ? 8 + Math.random() * 10 : -(12 + Math.random() * 22),
          r: (isPetal ? 4.2 : heroId === 'denrai' ? 0.8 + Math.random() * 0.6 : 2.8 + Math.random() * 2.6) * (scale * 0.78),
          life: initial ? Math.random() * 1.4 : 0,
          maxLife: 1.1 + Math.random() * 1.2,
          isPetal,
        });
      };
      if (!compact) {
        for (let i = 0; i < 8; i++) spawnMote(centerX, groundY, defaultScale, true);
      }

      let moteSpawnAccum = 0;

      const drawFrame = (dt: number) => {
        clock += dt;

        const w = app.screen.width || width;
        const h = app.screen.height || height;
        const cX = w * 0.5;
        const frame = HERO_PORTRAIT_FRAME;
        const fit = Math.min(w / frame.width, h / frame.height);
        const gY = compact ? (h - frame.height * fit) / 2 + frame.groundY * fit : h * 0.785;
        const scale = compact ? frame.scale * fit : defaultScale;

        let activeState: FighterState = 'idle';
        let stateTime = clock;
        const stateDur = 0.52;

        if (triggerStateRef.current.active) {
          triggerStateRef.current.elapsed += dt;
          if (triggerStateRef.current.elapsed >= stateDur) {
            triggerStateRef.current.active = false;
          } else {
            activeState = getPreviewFlourishState(heroId);
            stateTime = triggerStateRef.current.elapsed;
          }
        }

        const rawTarget = evaluateTargetPose(
          activeState,
          stateTime,
          stateDur,
          clock,
          0,
          heroId,
          false,
          false
        );
        const organic = applyOrganicMotion(rawTarget, 0, 0, 0, facing);
        pose = lerpPose(pose, organic, 1 - Math.exp(-20 * dt));

        const joints = computeSkeleton(
          cX,
          gY,
          facing,
          pose,
          scale,
          buildHeroSkeletonOptions(heroId, { chindSwordDrawn: false })
        );
        stepHeroScarfNodes(scarfNodes, joints.neck, facing, scale, 0, clock, dt);

        if (activeState !== 'idle' && joints.bladeVisibleR) {
          bladeTrailR.push({ x: joints.bladeTipR.x, y: joints.bladeTipR.y });
          if (bladeTrailR.length > 8) bladeTrailR.shift();
        } else if (bladeTrailR.length > 0) {
          bladeTrailR.shift();
        }
        if (activeState !== 'idle' && joints.bladeVisibleL) {
          bladeTrailL.push({ x: joints.bladeTipL.x, y: joints.bladeTipL.y });
          if (bladeTrailL.length > 8) bladeTrailL.shift();
        } else if (bladeTrailL.length > 0) {
          bladeTrailL.shift();
        }

        fighterRenderer.render(
          joints,
          cX,
          gY,
          gY,
          facing,
          hero.palette,
          scale,
          buildHeroRenderOptions(heroId, {
            state: activeState,
            previewVariant: triggerStateRef.current.variant,
            clock,
            facing,
            scarfNodes,
            bladeTrailR,
            bladeTrailL,
            chindSwordDrawn: false,
            attackProgress: activeState === 'idle' ? 0 : Math.min(1, stateTime / stateDur),
            boeshokoCharged: heroId === 'boeshoko' && activeState !== 'idle',
          })
        );

        // Gentle lobby embers & occasional soft petal around the hero (matches screenshot)
        moteSpawnAccum += dt;
        if (moteSpawnAccum > 0.16 && motes.length < 14) {
          moteSpawnAccum = 0;
          spawnMote(cX, gY, scale);
        }

        motesGfx.clear();
        for (let i = motes.length - 1; i >= 0; i--) {
          const m = motes[i];
          m.life += dt;
          if (m.life >= m.maxLife) {
            motes.splice(i, 1);
            continue;
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          const t = m.life / m.maxLife;
          const fade = Math.sin(t * Math.PI);
          if (m.isPetal) {
            motesGfx.ellipse(m.x, m.y, m.r * 1.4, m.r * 0.65).fill({
              color: 0xf472b6,
              alpha: 0.55 * fade,
            });
          } else {
            motesGfx.circle(m.x, m.y, m.r * 1.9).fill({
              color: hero.palette.glow,
              alpha: 0.24 * fade,
            });
            motesGfx.circle(m.x, m.y, m.r).fill({
              color: hero.palette.outline,
              alpha: 0.8 * fade,
            });
            motesGfx.circle(m.x, m.y, m.r * 0.45).fill({
              color: 0xffffff,
              alpha: 0.9 * fade,
            });
          }
        }
      };

      drawFrame(0);
      app.render();
      if (compact && !hasVisiblePreview(app.canvas)) {
        destroyPixiAppSafely(app);
        pixiApp = null;
        return;
      }
      host.appendChild(app.canvas);
      app.ticker.add((ticker) => drawFrame(Math.min(0.05, ticker.deltaMS / 1000)));
      app.start();
    };

    void boot().catch(() => {
      if (pixiApp) destroyPixiAppSafely(pixiApp);
      pixiApp = null;
    });

    return () => {
      cancelled = true;
      if (pixiApp) {
        destroyPixiAppSafely(pixiApp);
        pixiApp = null;
      }
    };
  }, [compact, heroId, width, height]);

  return (
    <div
      ref={hostRef}
      style={{
        width: compact ? '100%' : `${width}px`,
        height: compact ? '100%' : `${height}px`,
        maxWidth: '100%',
        borderRadius: 12,
        overflow: 'hidden',
      }}
    />
  );
}
