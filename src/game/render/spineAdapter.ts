import { Assets, Container } from 'pixi.js';
import { Spine } from '@esotericsoftware/spine-pixi-v8';
import spineManifestJson from '../../data/spineManifest.json';
import { FighterState } from '../types';

export interface SpineAssetConfig {
  skeletonUrl: string; // e.g. "/spine/denrai/denrai.json" or ".skel"
  atlasUrl: string; // e.g. "/spine/denrai/denrai.atlas"
  scale?: number;
  offsetY?: number;
  skin?: string;
  aimBoneName?: string; // Optional Spine IK target bone name for free-aim
  stateMap?: Partial<Record<FighterState, string>>;
}

interface SpineManifest {
  version: number;
  defaultMix: number;
  entries: Record<string, SpineAssetConfig>;
}

const MANIFEST = spineManifestJson as SpineManifest;

const DEFAULT_ANIM_FALLBACKS: Partial<Record<FighterState, string[]>> = {
  idle: ['idle', 'stand'],
  run: ['run', 'walk', 'move'],
  jump: ['jump', 'air_up'],
  fall: ['fall', 'air_down'],
  dodge: ['dodge', 'dash'],
  block: ['block', 'guard'],
  stunned: ['stun', 'hit'],
  hit: ['hit', 'hurt'],
  knockback: ['knockback', 'hit'],
  getup: ['getup', 'stand'],
  death: ['death', 'die'],
  denraiShoot: ['shoot', 'attack1', 'attack'],
  denraiAirShoot: ['air_shoot', 'shoot', 'attack'],
  huyiyangChargeQ: ['charge_q', 'aim_q', 'charge', 'idle'],
  huyiyangSkillQ: ['throw_q', 'skill_q', 'ult', 'attack'],
};

const LOOPING_STATES = new Set<FighterState>([
  'idle',
  'run',
  'jump',
  'fall',
  'block',
  'stunned',
  'huyiyangChargeQ',
]);

/**
 * Ready-to-use Spine 2D Adapter for PixiJS v8 (`@esotericsoftware/spine-pixi-v8`).
 *
 * - Register character Spine assets in `src/data/spineManifest.json` (or via `registerSpineAsset`).
 * - When an asset exists and loads, FighterRenderer displays the Spine 2D skeleton with
 *   automatic cross-fade blending (`defaultMix`), facing flip, and optional IK aim bone updates.
 * - When no Spine asset is configured for a hero/enemy, it cleanly yields to the
 *   Procedural Vector Stickman + 2-Bone IK renderer with zero overhead.
 */
export class SpineAdapterRegistry {
  private readonly configs = new Map<string, SpineAssetConfig>();
  private readonly loadPromises = new Map<string, Promise<boolean>>();
  private readonly loadedIds = new Set<string>();
  private readonly failedIds = new Set<string>();

  constructor() {
    for (const [id, cfg] of Object.entries(MANIFEST.entries ?? {})) {
      if (cfg && cfg.skeletonUrl && cfg.atlasUrl) {
        this.configs.set(id, cfg);
      }
    }
  }

  public registerAsset(entityId: string, config: SpineAssetConfig): void {
    this.configs.set(entityId, config);
    this.failedIds.delete(entityId);
  }

  public hasConfig(entityId: string): boolean {
    return this.configs.has(entityId) && !this.failedIds.has(entityId);
  }

  public isLoaded(entityId: string): boolean {
    return this.loadedIds.has(entityId);
  }

  public async preload(entityId: string): Promise<boolean> {
    const cfg = this.configs.get(entityId);
    if (!cfg || this.failedIds.has(entityId)) return false;
    if (this.loadedIds.has(entityId)) return true;

    const existing = this.loadPromises.get(entityId);
    if (existing) return existing;

    const skelAlias = `spine:${entityId}:skeleton`;
    const atlasAlias = `spine:${entityId}:atlas`;

    const task = (async () => {
      try {
        Assets.add({ alias: skelAlias, src: cfg.skeletonUrl });
        Assets.add({ alias: atlasAlias, src: cfg.atlasUrl });
        await Assets.load([skelAlias, atlasAlias]);
        this.loadedIds.add(entityId);
        return true;
      } catch {
        this.failedIds.add(entityId);
        return false;
      } finally {
        this.loadPromises.delete(entityId);
      }
    })();

    this.loadPromises.set(entityId, task);
    return task;
  }

  public createInstance(entityId: string): SpineCharacterView | null {
    const cfg = this.configs.get(entityId);
    if (!cfg || !this.loadedIds.has(entityId)) return null;
    try {
      const spine = Spine.from({
        skeleton: `spine:${entityId}:skeleton`,
        atlas: `spine:${entityId}:atlas`,
        scale: cfg.scale ?? 1,
      });
      spine.state.data.defaultMix = MANIFEST.defaultMix ?? 0.14;
      if (cfg.skin) {
        spine.skeleton.setSkin(cfg.skin);
        spine.skeleton.setupPoseSlots();
      }
      return new SpineCharacterView(entityId, spine, cfg);
    } catch {
      this.failedIds.add(entityId);
      return null;
    }
  }
}

export class SpineCharacterView {
  public readonly container = new Container();
  private lastState: FighterState | null = null;

  constructor(
    public readonly entityId: string,
    public readonly spine: Spine,
    private readonly config: SpineAssetConfig
  ) {
    this.container.addChild(spine);
  }

  private resolveAnimationName(state: FighterState): string | null {
    const mapped = this.config.stateMap?.[state];
    if (mapped && this.spine.skeleton.data.findAnimation(mapped)) return mapped;
    if (this.spine.skeleton.data.findAnimation(state)) return state;
    const fallbacks = DEFAULT_ANIM_FALLBACKS[state] ?? ['attack', 'idle'];
    for (const candidate of fallbacks) {
      if (this.spine.skeleton.data.findAnimation(candidate)) return candidate;
    }
    return this.spine.skeleton.data.animations[0]?.name ?? null;
  }

  public sync(params: {
    x: number;
    y: number;
    facing: 1 | -1;
    scale: number;
    state: FighterState;
    alpha?: number;
    aimWorldAngle?: number;
    dt?: number;
  }): void {
    const baseScale = (this.config.scale ?? 1) * params.scale;
    this.spine.x = params.x;
    this.spine.y = params.y + (this.config.offsetY ?? 0);
    this.spine.scale.set(params.facing * baseScale, baseScale);
    this.container.alpha = params.alpha ?? 1;

    if (params.state !== this.lastState) {
      const anim = this.resolveAnimationName(params.state);
      if (anim) {
        this.spine.state.setAnimation(0, anim, LOOPING_STATES.has(params.state));
      }
      this.lastState = params.state;
    }

    // Optional Spine IK aim bone tracking for free-aim characters
    if (this.config.aimBoneName && params.aimWorldAngle !== undefined) {
      const bone = this.spine.skeleton.findBone(this.config.aimBoneName);
      if (bone) {
        const localAngle = Math.atan2(
          Math.sin(params.aimWorldAngle),
          Math.cos(params.aimWorldAngle) * params.facing
        );
        bone.pose.x = Math.cos(localAngle) * 140;
        bone.pose.y = -Math.sin(localAngle) * 140;
      }
    }

    if (params.dt !== undefined && params.dt > 0) {
      this.spine.update(params.dt);
    }
  }

  public destroy(): void {
    this.spine.destroy();
    this.container.destroy();
  }
}

export const spineRegistry = new SpineAdapterRegistry();
