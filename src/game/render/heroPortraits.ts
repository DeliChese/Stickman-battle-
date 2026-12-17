import { Rectangle } from 'pixi.js';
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
import { destroyPixiAppSafely, initPixiAppWithFallback } from './pixiBootstrap';

const portraitFrame = new Rectangle(0, 0, 280, 236);
const portraits = new Map<CharacterId, string>();
let pendingCapture: Promise<void> = Promise.resolve();

export function getCachedHeroPortraits(): ReadonlyMap<CharacterId, string> {
  return new Map(portraits);
}

// Capture lobby poses on one offscreen renderer and reuse the stills across cards.
export function loadHeroPortraits(heroIds: readonly CharacterId[]): Promise<ReadonlyMap<CharacterId, string>> {
  if (heroIds.every((id) => portraits.has(id))) return Promise.resolve(getCachedHeroPortraits());
  const capture = pendingCapture.then(async () => {
    const missing = [...new Set(heroIds)].filter((id) => !portraits.has(id));
    if (!missing.length) return;

    const { app } = await initPixiAppWithFallback({
      width: portraitFrame.width,
      height: portraitFrame.height,
      backgroundAlpha: 0,
      antialias: true,
      autoStart: false,
    });

    try {
      const fighter = new FighterRenderer();
      app.stage.addChild(fighter.container);
      const centerX = portraitFrame.width / 2;
      const groundY = portraitFrame.height - 22;
      const scale = 1.35;
      const facing = 1;
      const clock = 0.35;

      for (const id of missing) {
        const pose = evaluateTargetPose('idle', clock, 1, clock, 0, id, false, false);
        const joints = computeSkeleton(centerX, groundY, facing, pose, scale, buildHeroSkeletonOptions(id));
        const scarfNodes = createHeroScarfNodes(centerX, groundY, facing);
        stepHeroScarfNodes(scarfNodes, joints.neck, facing, scale, 0, clock, 1 / 60);

        fighter.render(
          joints, centerX, groundY, groundY, facing, CHARACTER_DEFINITIONS[id].palette, scale,
          buildHeroRenderOptions(id, { state: 'idle', clock, facing, scarfNodes })
        );
        portraits.set(id, await app.renderer.extract.base64({
          target: app.stage,
          frame: portraitFrame,
          antialias: true,
        }));
      }
    } finally {
      destroyPixiAppSafely(app);
    }
  });

  // A renderer failure should leave later requests free to retry.
  pendingCapture = capture.catch(() => {});
  return pendingCapture.then(() => new Map(portraits));
}
