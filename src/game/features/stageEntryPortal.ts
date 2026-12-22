import { Container, Graphics } from 'pixi.js';

export type EntryGateStyle = 'temple_gate' | 'tech_arch' | 'void_portal';

export const STAGE_ENTRY_PORTAL_CONFIG = Object.freeze({
  walkDurationSec: 0.72,
  walkCancelAfterSec: 0.42,
  enemyGraceSec: 1.35,
  portalFadeSec: 2.6,
  engageDistancePx: 230,
  classicSpawnOffsetLeft: 560,
  walkStepPx: 125,
});

export function getEntryGateStyle(mapKey: string): EntryGateStyle {
  if (mapKey === 'crimson_moon' || mapKey === 'sakura_ruins') return 'temple_gate';
  if (mapKey === 'thunder_citadel' || mapKey === 'obsidian_foundry') return 'tech_arch';
  return 'void_portal';
}

export interface PortalEntrySpawnParams {
  mapKey: string;
  centerX: number;
  arenaLeft: number;
  arenaRight: number;
  isExpansion: boolean;
  voidSafePos?: { x: number; y: number } | null;
}

export interface PortalEntrySpawnResult {
  portalX: number;
  landingX: number;
  minEnemyX: number;
}

/**
 * Computes safe left-side gate/portal spawn coordinates so PvE players enter
 * cleanly from a doorway instead of starting surrounded in the center of the arena.
 */
export function computePortalEntrySpawn(params: PortalEntrySpawnParams): PortalEntrySpawnResult {
  const cfg = STAGE_ENTRY_PORTAL_CONFIG;
  if (params.isExpansion) {
    return {
      portalX: 160,
      landingX: 285,
      minEnemyX: 680,
    };
  }
  if (params.mapKey === 'astral_void_spire' && params.voidSafePos) {
    const portalX = Math.max(params.arenaLeft + 140, params.voidSafePos.x);
    return {
      portalX,
      landingX: Math.min(params.arenaRight - 300, portalX + 60),
      minEnemyX: Math.min(params.arenaRight - 180, portalX + 260),
    };
  }
  const portalX = Math.max(params.arenaLeft + 200, params.centerX - cfg.classicSpawnOffsetLeft);
  const landingX = portalX + cfg.walkStepPx;
  return {
    portalX,
    landingX,
    minEnemyX: Math.min(params.arenaRight - 180, landingX + 340),
  };
}

/**
 * Renders and drives the PvE Stage Entry Gate / Dimensional Portal animation
 * plus brief enemy awareness grace so players can read the arena before combat starts.
 */
export class StageEntryPortalController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public active = false;
  public style: EntryGateStyle = 'temple_gate';
  public portalX = 200;
  public landingX = 325;
  public groundY = 560;
  public accentColor = 0xf97316;
  public elapsed = 0;
  public walkLeft = 0;
  public graceLeft = 0;

  constructor() {
    this.container.addChild(this.gfx);
  }

  public activate(
    mapKey: string,
    portalX: number,
    groundY: number,
    accentColor: number,
    landingX?: number
  ): void {
    this.style = getEntryGateStyle(mapKey);
    this.portalX = portalX;
    this.landingX = landingX ?? portalX + STAGE_ENTRY_PORTAL_CONFIG.walkStepPx;
    this.groundY = groundY;
    this.accentColor = accentColor;
    this.active = true;
    this.elapsed = 0;
    this.walkLeft = STAGE_ENTRY_PORTAL_CONFIG.walkDurationSec;
    this.graceLeft = STAGE_ENTRY_PORTAL_CONFIG.enemyGraceSec;
  }

  public clear(): void {
    this.active = false;
    this.elapsed = 0;
    this.walkLeft = 0;
    this.graceLeft = 0;
    this.gfx.clear();
  }

  public isWalkLocked(): boolean {
    return this.active && this.walkLeft > 0;
  }

  public canCancelWalk(): boolean {
    return this.elapsed >= STAGE_ENTRY_PORTAL_CONFIG.walkCancelAfterSec;
  }

  public isEnemyAwarenessHeld(): boolean {
    return this.active && this.graceLeft > 0;
  }

  public breakGraceEarly(): void {
    this.graceLeft = 0;
  }

  public cancelWalk(): void {
    this.walkLeft = 0;
  }

  public update(dt: number, _playerX: number, nearestEnemyDist: number, render = true): void {
    if (!this.active) return;
    this.elapsed += dt;
    if (this.walkLeft > 0) this.walkLeft = Math.max(0, this.walkLeft - dt);
    if (this.graceLeft > 0) {
      this.graceLeft = Math.max(0, this.graceLeft - dt);
      if (nearestEnemyDist <= STAGE_ENTRY_PORTAL_CONFIG.engageDistancePx) {
        this.graceLeft = 0;
      }
    }
    if (this.elapsed >= STAGE_ENTRY_PORTAL_CONFIG.portalFadeSec) {
      this.active = false;
      this.walkLeft = 0;
      this.graceLeft = 0;
      this.gfx.clear();
      return;
    }
    if (render) this.render();
  }

  private render(): void {
    const g = this.gfx;
    g.clear();
    const fadeStart = STAGE_ENTRY_PORTAL_CONFIG.portalFadeSec * 0.6;
    const alpha =
      this.elapsed <= fadeStart
        ? Math.min(1, this.elapsed / 0.16)
        : Math.max(0, 1 - (this.elapsed - fadeStart) / (STAGE_ENTRY_PORTAL_CONFIG.portalFadeSec - fadeStart));
    const x = this.portalX;
    const gy = this.groundY;
    const pulse = 1 + Math.sin(this.elapsed * 10) * 0.08;

    if (this.style === 'temple_gate') {
      // Crimson / Sakura Torii-style temple doorway
      g.rect(x - 52, gy - 178, 12, 178).fill({ color: 0x3b1520, alpha: 0.92 * alpha });
      g.rect(x + 40, gy - 178, 12, 178).fill({ color: 0x3b1520, alpha: 0.92 * alpha });
      g.rect(x - 68, gy - 188, 136, 14).fill({ color: this.accentColor, alpha: 0.9 * alpha });
      g.rect(x - 56, gy - 156, 112, 8).fill({ color: this.accentColor, alpha: 0.72 * alpha });
      g.rect(x - 40, gy - 148, 80, 148).fill({ color: this.accentColor, alpha: 0.18 * alpha * pulse });
    } else if (this.style === 'tech_arch') {
      // Thunder / Foundry armored energy airlock
      g.roundRect(x - 56, gy - 176, 112, 176, 16).stroke({ color: this.accentColor, width: 5, alpha: 0.88 * alpha });
      g.roundRect(x - 44, gy - 162, 88, 162, 10).fill({ color: this.accentColor, alpha: 0.22 * alpha * pulse });
      g.moveTo(x - 44, gy - 84).lineTo(x + 44, gy - 84).stroke({ color: 0xfef08a, width: 2, alpha: 0.55 * alpha });
    } else {
      // Void / Dimensional swirling portal
      g.ellipse(x, gy - 86, 48 * pulse, 86 * pulse).fill({ color: this.accentColor, alpha: 0.22 * alpha });
      g.ellipse(x, gy - 86, 42 * pulse, 78 * pulse).stroke({ color: this.accentColor, width: 4, alpha: 0.9 * alpha });
      g.ellipse(x, gy - 86, 26 * pulse, 52 * pulse).stroke({ color: 0xf8fafc, width: 2, alpha: 0.75 * alpha });
    }
    // Ground landing glow
    g.ellipse(x, gy - 2, 62 * pulse, 10).fill({ color: this.accentColor, alpha: 0.32 * alpha });
  }
}
