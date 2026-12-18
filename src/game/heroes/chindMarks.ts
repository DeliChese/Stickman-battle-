import { battleRandom } from '../features/duelRandom';
import { Container, Graphics } from 'pixi.js';

export const CHIND_MAX_BLEED_MARKS = 7; // 7 Vệt Cắt Sát -> Siết chặt nổ máu!
export const CHIND_MARK_LIFETIME = 22.0; // Persists long on enemy, refreshes on each new cut!
export const CHIND_WEAKEN_DURATION = 24.0; // -30% combat capability for 24s on 7-mark blood rupture!
export const CHIND_BASE_ATK = 34; // Upgraded ChinD 7★ baseAtk!
const BOSS_MARK_SCALE = 0.7;

export interface ChinDMarkEnemy {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
  combatWeakenTimer: number;
}

export interface ChinDMarksContext {
  playerX: number;
  playerY: number;
  enemies: ChinDMarkEnemy[];
  damageMult: number;
  vfxScale: number;
  clock: number;
  dealMarkDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    guardBreak: boolean,
    tag?: string
  ) => void;
  applyCombatWeaken: (enemyId: number, durationSec: number, shockSec: number) => void;
  addShake: (amount: number) => void;
  triggerScreenFlash: (color: number, alpha: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playSlash: (heavy: boolean) => void;
  playBurst: () => void;
}

interface SlashCutMark {
  angle: number;
  offsetX: number;
  offsetY: number;
  timer: number;
}

interface RuptureBurstVfx {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  angles: number[];
}

function pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-4) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

export class ChinDMarksController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  private marksByEnemy = new Map<number, SlashCutMark[]>();
  private enemyCache = new Map<number, { x: number; y: number; weakened: boolean }>();
  private pendingBlinkPath: { x1: number; y1: number; x2: number; y2: number } | null = null;
  private cutIdsThisDash = new Set<number>();
  private ruptures: RuptureBurstVfx[] = [];

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.marksByEnemy.clear();
    this.enemyCache.clear();
    this.pendingBlinkPath = null;
    this.cutIdsThisDash.clear();
    this.ruptures = [];
    this.gfx.clear();
  }

  public getTotalMarks(): number {
    let total = 0;
    for (const list of this.marksByEnemy.values()) total += list.length;
    return total;
  }

  public getMaxMarks(): number {
    let max = 0;
    for (const list of this.marksByEnemy.values()) {
      if (list.length > max) max = list.length;
    }
    return max;
  }

  public recordPendingBlinkPath(x1: number, y1: number, x2: number, y2: number): void {
    this.pendingBlinkPath = { x1, y1, x2, y2 };
    this.cutIdsThisDash.clear();
  }

  /** Helper: Does the segment from (x1,y1) to (x2,y2) cross near any living enemy? */
  public pathCrossesAnyEnemy(x1: number, y1: number, x2: number, y2: number, enemies: ChinDMarkEnemy[]): boolean {
    if (Math.hypot(x2 - x1, y2 - y1) < 85) return false;
    for (const e of enemies) {
      if (e.state === 'death') continue;
      if (pointToSegDist(e.x, e.y - 48, x1, y1, x2, y2) <= 90) return true;
    }
    return false;
  }

  private applyBloodCutToEnemy(e: ChinDMarkEnemy, cutAngle: number, ctx: ChinDMarksContext, prefix: string): void {
    const grazeDmg = Math.max(1, Math.round(CHIND_BASE_ATK * 0.1 * ctx.damageMult));
    const list = this.marksByEnemy.get(e.id) ?? [];
    for (const m of list) {
      m.timer = CHIND_MARK_LIFETIME;
    }
    list.push({
      angle: cutAngle,
      offsetX: (battleRandom() - 0.5) * 32,
      offsetY: -48 + (battleRandom() - 0.5) * 38,
      timer: CHIND_MARK_LIFETIME,
    });

    ctx.playSlash(false);
    ctx.dealMarkDamage(e.id, grazeDmg, 0, 0, 0, false, false, `${prefix} (${list.length}/${CHIND_MAX_BLEED_MARKS})`);

    if (list.length >= CHIND_MAX_BLEED_MARKS) {
      // 7 STACKS REACHED -> ALL 7 CUTS TIGHTEN & RUPTURE FOR MASSIVE BLOOD EXPLOSION + SHOCK + -30% COMBAT (24s)!
      const angles = list.map((m) => m.angle);
      this.marksByEnemy.delete(e.id);
      this.ruptures.push({
        x: e.x,
        y: e.y - 48,
        life: 0.62,
        maxLife: 0.62,
        angles,
      });

      const bossScale = e.isBoss ? BOSS_MARK_SCALE : 1.0;
      const ruptureDmg = Math.round(CHIND_BASE_ATK * 6.0 * ctx.damageMult * bossScale);
      const dir = e.x >= ctx.playerX ? 1 : -1;
      ctx.dealMarkDamage(
        e.id,
        ruptureDmg,
        dir * (e.isBoss ? 160 : 320),
        e.isBoss ? -55 : -175,
        e.isBoss ? 0 : 1.4,
        true,
        true,
        'SIẾT 7 VẾT NỔ MÁU!'
      );
      ctx.applyCombatWeaken(e.id, CHIND_WEAKEN_DURATION, 2.5);
      ctx.playBurst();
      ctx.triggerScreenFlash(0xe11d48, 0.34);
      ctx.addShake(22);
      ctx.spawnAuraRing(e.x, e.y - 48, 0xe11d48, 185);
      ctx.spawnAuraRing(e.x, e.y - 48, 0xf472b6, 125);
      ctx.spawnFloatingText(
        e.x,
        e.y - 134,
        '7 VẾT SIẾT CHẶT! SỐC & -30% CHIẾN ĐẤU (24s)!',
        0xfde047,
        20
      );
      ctx.pushEvent('CHIND 7★ — 7 VẾT SÁT SIẾT CHẶT: NỔ MÁU CỰC ĐẠI, GÂY SỐC & GIẢM 30% CHIẾN ĐẤU (24s)!');
    } else {
      this.marksByEnemy.set(e.id, list);
    }
  }

  /**
   * 7★ Timing Touch-Cut: When player presses Left-Click right as ChinD dashes through & touches an enemy!
   * Applies 1 Blood Suture Cut (10% base ATK -> 7 stacks rupture) and returns true so ChinD teleports straight to original click point!
   */
  public tryTriggerDashTouchCut(ctx: ChinDMarksContext): boolean {
    let hitAny = false;
    const baseAngle = this.pendingBlinkPath
      ? Math.atan2(this.pendingBlinkPath.y2 - this.pendingBlinkPath.y1, this.pendingBlinkPath.x2 - this.pendingBlinkPath.x1)
      : 0;
    for (const e of ctx.enemies) {
      if (e.state === 'death' || this.cutIdsThisDash.has(e.id)) continue;
      if (Math.hypot(e.x - ctx.playerX, e.y - 48 - (ctx.playerY - 48)) <= 102) {
        this.cutIdsThisDash.add(e.id);
        hitAny = true;
        ctx.spawnAuraRing(e.x, e.y - 48, 0xf472b6, 76);
        this.applyBloodCutToEnemy(e, baseAngle + (battleRandom() - 0.5) * 0.65, ctx, 'CHẠM CẮT!');
      }
    }
    return hitAny;
  }

  /**
   * Called when ChinD finishes a Left-Click Blossom Blink-Slash:
   * If direct slash MISSED (`!didDirectHit`) BUT ChinD crossed enemy(ies) not already cut via touch-cut,
   * leaves 1 persistent 10% base ATK Vết Cắt Sát (up to 7 -> Blood Rupture!).
   */
  public resolvePetalSlashOutcome(didDirectHit: boolean, ctx: ChinDMarksContext): void {
    const path = this.pendingBlinkPath;
    this.pendingBlinkPath = null;
    if (didDirectHit || !path) {
      this.cutIdsThisDash.clear();
      return;
    }

    for (const e of ctx.enemies) {
      if (e.state === 'death' || this.cutIdsThisDash.has(e.id)) continue;
      const dist = pointToSegDist(e.x, e.y - 48, path.x1, path.y1, path.x2, path.y2);
      if (dist > 82) continue;
      this.cutIdsThisDash.add(e.id);
      const cutAngle = Math.atan2(path.y2 - path.y1, path.x2 - path.x1) + (battleRandom() - 0.5) * 0.85;
      this.applyBloodCutToEnemy(e, cutAngle, ctx, 'VẾT SÁT');
    }
    this.cutIdsThisDash.clear();
  }

  public update(dt: number, enemies: ChinDMarkEnemy[], clock: number): void {
    this.enemyCache.clear();
    const aliveIds = new Set<number>();
    for (const e of enemies) {
      if (e.state !== 'death') {
        aliveIds.add(e.id);
        this.enemyCache.set(e.id, { x: e.x, y: e.y, weakened: e.combatWeakenTimer > 0 });
      }
    }

    for (const [id, list] of this.marksByEnemy) {
      if (!aliveIds.has(id)) {
        this.marksByEnemy.delete(id);
        continue;
      }
      for (let i = list.length - 1; i >= 0; i--) {
        list[i].timer -= dt;
        if (list[i].timer <= 0) list.splice(i, 1);
      }
      if (list.length === 0) this.marksByEnemy.delete(id);
    }

    for (let i = this.ruptures.length - 1; i >= 0; i--) {
      this.ruptures[i].life -= dt;
      if (this.ruptures[i].life <= 0) this.ruptures.splice(i, 1);
    }

    this.render(clock);
  }

  private render(clock: number): void {
    const g = this.gfx;
    g.clear();

    // 1. Render persistent Crimson-Sakura Blood Suture Cuts on every marked enemy (0..7)!
    for (const [id, list] of this.marksByEnemy) {
      const info = this.enemyCache.get(id);
      if (!info) continue;
      const urgency = list.length >= 5 ? 1.25 + Math.sin(clock * 22) * 0.25 : 1.0;
      for (let k = 0; k < list.length; k++) {
        const m = list[k];
        const cx = info.x + m.offsetX;
        const cy = info.y + m.offsetY;
        const len = (26 + list.length * 2.2) * urgency;
        const dx = Math.cos(m.angle) * len;
        const dy = Math.sin(m.angle) * len;
        g.moveTo(cx - dx, cy - dy)
          .lineTo(cx + dx, cy + dy)
          .stroke({ width: 4.8, color: 0xe11d48, alpha: 0.65, cap: 'round' });
        g.moveTo(cx - dx * 0.8, cy - dy * 0.8)
          .lineTo(cx + dx * 0.8, cy + dy * 0.8)
          .stroke({ width: 1.9, color: 0xfdf2f8, alpha: 0.95, cap: 'round' });
      }
      // Circular stack progress ring under enemy feet
      const ratio = list.length / CHIND_MAX_BLEED_MARKS;
      g.ellipse(info.x, info.y - 4, 28 + ratio * 16, 9).stroke({
        width: 2.4,
        color: list.length >= 5 ? 0xfef08a : 0xf43f5e,
        alpha: 0.82,
      });
    }

    // 2. Render -30% Combat Weaken Sigil (24s) on ruptured enemies!
    for (const [, info] of this.enemyCache) {
      if (!info.weakened) continue;
      const pulse = 0.72 + Math.sin(clock * 8) * 0.22;
      g.ellipse(info.x, info.y - 46, 32, 42).stroke({ width: 2.2, color: 0xbe123c, alpha: 0.55 * pulse });
      g.moveTo(info.x - 10, info.y - 112)
        .lineTo(info.x, info.y - 100)
        .lineTo(info.x + 10, info.y - 112)
        .stroke({ width: 3, color: 0xf43f5e, alpha: 0.92, cap: 'round', join: 'round' });
    }

    // 3. Render 7-Stack Tightening Blood Rupture VFX!
    for (const r of this.ruptures) {
      const p = 1 - r.life / r.maxLife;
      const a = 1 - p;
      const tighten = p < 0.25 ? 1 - p * 3 : 0.25 + (p - 0.25) * 2.2;
      const rad = 120 * tighten;
      g.circle(r.x, r.y, rad).stroke({ width: 8 * a, color: 0xe11d48, alpha: 0.88 * a });
      g.circle(r.x, r.y, rad * 0.55).fill({ color: 0xf43f5e, alpha: 0.34 * a });
      for (const ang of r.angles) {
        const len = 140 * (0.4 + p * 0.9);
        g.moveTo(r.x - Math.cos(ang) * len, r.y - Math.sin(ang) * len)
          .lineTo(r.x + Math.cos(ang) * len, r.y + Math.sin(ang) * len)
          .stroke({ width: 4.5 * a, color: 0xfdf2f8, alpha: 0.95 * a, cap: 'round' });
      }
    }
  }
}
