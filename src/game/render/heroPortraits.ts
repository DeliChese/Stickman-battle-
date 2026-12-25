import { Application } from 'pixi.js';
import { CHARACTER_DEFINITIONS } from '../classes';
import { FighterRenderer } from '../fighterRenderer';
import { computeSkeleton, evaluateTargetPose } from '../rig';
import type { CharacterId } from '../types';
import {
  buildHeroRenderOptions,
  buildHeroSkeletonOptions,
  createHeroScarfNodes,
  stepHeroScarfNodes,
} from './heroRenderOptions';
import { destroyPixiAppSafely } from './pixiBootstrap';

export const HERO_PORTRAIT_FRAME = { width: 280, height: 236, groundY: 214, scale: 1.35 } as const;
const listeners = new Set<() => void>();
let portraits: ReadonlyMap<CharacterId, string> = new Map();
let pendingIds = new Set<CharacterId>();
let capturing = false;

export function getCachedHeroPortraits(): ReadonlyMap<CharacterId, string> {
  return portraits;
}

export function subscribeToHeroPortraits(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function requestHeroPortraits(heroIds: readonly CharacterId[]): void {
  const missing = heroIds.filter((id) => !portraits.has(id));
  if (!missing.length) return;

  // Results opened during a roster capture can request their portraits first.
  pendingIds = new Set([...missing, ...pendingIds]);
  if (capturing) return;
  capturing = true;
  void captureQueuedPortraits();
}

async function captureQueuedPortraits(): Promise<void> {
  try {
    await capturePortraits();
    if (pendingIds.size) await capturePortraits(true);
  } finally {
    pendingIds.clear();
    capturing = false;
  }
}

async function capturePortraits(useCanvas = false): Promise<void> {
  if (typeof document !== 'undefined' && document.hidden) return;
  const { width, height } = HERO_PORTRAIT_FRAME;
  let app: Application | undefined;
  const failed: CharacterId[] = [];
  try {
    const options = { width, height, backgroundAlpha: 0, antialias: true, autoStart: false };
    app = new Application();
    if (useCanvas) {
      await app.init({ ...options, preference: 'canvas' });
    } else {
      // Prefer WebGL (not WebGPU) so temporary offscreen capture never contends with the main WebGPU device.
      await app.init({ ...options, preference: 'webgl' });
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;

    const fighter = new FighterRenderer();
    app.stage.addChild(fighter.container);

    while (pendingIds.size) {
      const id = pendingIds.values().next().value!;
      pendingIds.delete(id);
      if (portraits.has(id)) continue;
      try {
        drawPortrait(fighter, id);
        app.render();
        // Copy the completed frame before the renderer presents or clears its canvas.
        context.clearRect(0, 0, width, height);
        context.drawImage(app.canvas, 0, 0);
        const pixels = context.getImageData(0, 0, width, height).data;
        if (!pixels.some((value, index) => index % 4 === 3 && value > 0)) {
          throw new Error('Empty hero portrait');
        }
        const image = canvas.toDataURL();
        if (image === 'data:,') throw new Error('Hero portrait encoding failed');
        portraits = new Map(portraits).set(id, image);
        listeners.forEach((listener) => listener());
      } catch {
        failed.push(id);
      }
      // Yield between stills so tab changes and card flips can render during a roster load.
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }
  } catch {
    // Pending IDs can be retried with a different renderer.
  } finally {
    if (app) destroyPixiAppSafely(app);
    failed.forEach((id) => pendingIds.add(id));
  }
}

function drawPortrait(fighter: FighterRenderer, id: CharacterId): void {
  const { width, groundY, scale } = HERO_PORTRAIT_FRAME;
  const centerX = width / 2;
  const facing = 1;
  const clock = 0.35;
  const pose = evaluateTargetPose('idle', clock, 1, clock, 0, id, false, false);
  const joints = computeSkeleton(centerX, groundY, facing, pose, scale, buildHeroSkeletonOptions(id));
  const scarfNodes = createHeroScarfNodes(centerX, groundY, facing);
  stepHeroScarfNodes(scarfNodes, joints.neck, facing, scale, 0, clock, 1 / 60);

  fighter.render(
    joints, centerX, groundY, groundY, facing, CHARACTER_DEFINITIONS[id].palette, scale,
    buildHeroRenderOptions(id, { state: 'idle', clock, facing, scarfNodes })
  );
}
