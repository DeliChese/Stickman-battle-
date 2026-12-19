import type { Container } from 'pixi.js';
import type { ExpansionMapConfig } from '../../types/mapExpansion';

export const WIDE_MAP_EDGE_MARGIN = 40;

export function clampNumber(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Clamps any player, enemy, knockback, or grab X position inside [40, worldWidth - 40].
 */
export function clampWideMapEntityX(x: number, worldWidth: number): number {
  return clampNumber(x, WIDE_MAP_EDGE_MARGIN, Math.max(WIDE_MAP_EDGE_MARGIN, worldWidth - WIDE_MAP_EDGE_MARGIN));
}

export function computeWideMapTargetWorldX(
  playerX: number,
  viewportWidth: number,
  worldWidth: number
): number {
  if (worldWidth <= viewportWidth) return 0;
  const maxScroll = worldWidth - viewportWidth;
  return -clampNumber(playerX - viewportWidth / 2, 0, maxScroll);
}

/**
 * Wide-Map Camera Controller for Maps 6–8 only.
 * Maps 1–5 keep their original fixed/pivot camera behavior inside engine.ts.
 */
export class WideMapCameraController {
  private active = false;
  private worldWidth = 0;
  private currentWorldX = 0;
  private lerpRate = 7.0;

  public activate(mapConfig: ExpansionMapConfig, initialPlayerX: number, viewportWidth: number): void {
    this.active = true;
    this.worldWidth = mapConfig.worldWidth;
    this.currentWorldX = computeWideMapTargetWorldX(initialPlayerX, viewportWidth, this.worldWidth);
  }

  public isActive(): boolean {
    return this.active;
  }

  public getWorldWidth(): number {
    return this.worldWidth;
  }

  public getCurrentWorldX(): number {
    return this.currentWorldX;
  }

  public clampEntityX(x: number): number {
    return clampWideMapEntityX(x, this.worldWidth);
  }

  /**
   * Smoothly lerps worldContainer.x when mapConfig.worldWidth > viewportWidth.
   * Does not allocate or emit React state.
   */
  public update(
    worldContainer: Container,
    playerX: number,
    viewportWidth: number,
    rawDt: number,
    zoom = 1,
  ): boolean {
    if (!this.active || this.worldWidth <= viewportWidth) {
      return false;
    }

    const targetX = computeWideMapTargetWorldX(playerX, viewportWidth / zoom, this.worldWidth);
    const alpha = 1 - Math.exp(-this.lerpRate * Math.max(0, rawDt));
    this.currentWorldX += (targetX - this.currentWorldX) * alpha;

    worldContainer.pivot.x = 0;
    worldContainer.x = this.currentWorldX * zoom;
    return true;
  }

  public dispose(): void {
    this.active = false;
    this.worldWidth = 0;
    this.currentWorldX = 0;
  }
}
