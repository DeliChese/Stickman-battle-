import { battleRandom } from '../features/duelRandom';
import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';
import { projectileHitsFighter } from '../features/hurtboxes';

const MAX_CLONES = 3;
const CLONE_LIFETIME = 6.0;
const CLONE_MIMIC_DELAY = 0.25;
const CLONE_DMG_RATIO = 0.45;

export interface NagozaeEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
}

export interface NagozaeUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  mouseWorld: Vec2;
  enemies: NagozaeEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => void;
  canBlinkTo?: (x: number, y: number) => boolean;
  limitDashX?: (x: number, y: number) => number;
  dealShadowDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    tag?: string
  ) => void;
  slowBoss: (enemyId: number, durationSec: number, slowFactor: number) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playKunai: () => void;
  playShadowSwap: () => void;
  playShadowSlash: (heavy: boolean) => void;
}

interface QueuedMimic {
  delay: number;
  kind: 'melee' | 'kunai';
  damage: number;
}

interface ShadowClone {
  id: number;
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  slashFlash: number;
  queued: QueuedMimic[];
}

interface ShadowKunai {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  fromClone: boolean;
}

interface ShadowSlashLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: number;
  width: number;
}

interface UltSequence {
  active: boolean;
  centerX: number;
  centerY: number;
  targetId: number | null;
  strikesLeft: number;
  strikeAcc: number;
}

export class NagozaeController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  private nextCloneId = 1;
  public clones: ShadowClone[] = [];
  private kunais: ShadowKunai[] = [];
  private slashes: ShadowSlashLine[] = [];
  private hoveredCloneId: number | null = null;

  private ult: UltSequence = {
    active: false,
    centerX: 0,
    centerY: 0,
    targetId: null,
    strikesLeft: 0,
    strikeAcc: 0,
  };

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.clones = [];
    this.kunais = [];
    this.slashes = [];
    this.hoveredCloneId = null;
    this.ult.active = false;
    this.gfx.clear();
  }

  public getCloneCount(): number {
    return this.clones.length;
  }

  public getPvpFxState(): {
    kunais: Array<{ x: number; y: number }>;
    slashes: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  } {
    return {
      kunais: this.kunais.map((k) => ({ x: k.x, y: k.y })),
      slashes: this.slashes.map((s) => ({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 })),
    };
  }

  public isSwapReady(): boolean {
    return this.hoveredCloneId !== null;
  }

  public isUltActive(): boolean {
    return this.ult.active;
  }

  /** Passive: Spawn 1 Shadow Clone (max 3, lasts 6.0s) — called on Dodge or E! */
  public spawnClone(x: number, y: number, facing: 1 | -1): void {
    if (this.clones.length >= MAX_CLONES) {
      this.clones.shift();
    }
    this.clones.push({
      id: this.nextCloneId++,
      x,
      y,
      facing,
      life: CLONE_LIFETIME,
      maxLife: CLONE_LIFETIME,
      slashFlash: 0.16,
      queued: [],
    });
  }

  /** Passive: Every active Shadow Clone mimics Nagozae's basic attack / kunai after 0.25s for 45% DMG! */
  public onPlayerBasicAttack(comboStep: number, baseDamage: number, ctx: NagozaeUpdateContext): void {
    const isKunai = comboStep === 4;
    if (isKunai) {
      // Hit 4 throws a piercing Shadow Kunai toward cursor!
      const ox = ctx.playerX + ctx.playerFacing * 24;
      const oy = ctx.playerY - 52;
      const dx = ctx.mouseWorld.x - ox;
      const dy = ctx.mouseWorld.y - oy;
      const ang = Math.atan2(dy, Math.abs(dx) < 8 ? ctx.playerFacing * 100 : dx);
      this.kunais.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * 1160,
        vy: Math.sin(ang) * 1160,
        damage: Math.round(18 * ctx.damageMult),
        life: 0.72,
        fromClone: false,
      });
      ctx.playKunai();
    }

    const mimicDmg = Math.max(1, Math.round(baseDamage * CLONE_DMG_RATIO * ctx.damageMult));
    for (const c of this.clones) {
      c.queued.push({
        delay: CLONE_MIMIC_DELAY,
        kind: isKunai ? 'kunai' : 'melee',
        damage: mimicDmg,
      });
    }
  }

  /** Find if cursor is aiming at an existing Shadow Clone for E Swap! */
  private findHoveredClone(mouseWorld: Vec2): ShadowClone | null {
    let best: ShadowClone | null = null;
    let bestDist = 140;
    for (const c of this.clones) {
      const d = Math.hypot(c.x - mouseWorld.x, c.y - 46 - mouseWorld.y);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  /**
   * E: Ảnh Bộ Hoán Vị
   * - Aiming at an existing Shadow Clone -> SWAP positions + detonate clone for Shadow Burst!
   * - Otherwise -> Shadow Dash 280px through enemies, leave 1 Clone & throw 3-Kunai fan!
   */
  public castSkillE(ctx: NagozaeUpdateContext): void {
    const swapTarget = this.findHoveredClone(ctx.mouseWorld);
    if (swapTarget) {
      const oldX = ctx.playerX;
      const oldY = ctx.playerY;
      const tx = swapTarget.x;
      const ty = swapTarget.y;
      if (ctx.canBlinkTo?.(tx, ty) === false) return;

      // Remove swapped clone & spawn fresh clone at Nagozae's departure spot
      this.clones = this.clones.filter((c) => c.id !== swapTarget.id);
      this.spawnClone(oldX, oldY, ctx.playerFacing);

      ctx.movePlayerTo(tx, ty, ctx.playerFacing, true);
      ctx.playShadowSwap();
      ctx.addShake(12);
      ctx.spawnAuraRing(tx, ty - 46, 0x38bdf8, 165);
      ctx.spawnAuraRing(oldX, oldY - 46, 0x7c3aed, 95);
      ctx.spawnFloatingText(tx, ty - 116, 'HOÁN VỊ NỔ BÓNG!', 0x38bdf8, 20);
      ctx.pushEvent('E: HOÁN VỊ PHÂN THÂN — NỔ BÓNG DIỆN RỘNG!');

      // Shadow Clone Detonation at arrival!
      const blastR = 170 * Math.max(1, ctx.vfxScale * 0.92);
      const blastDmg = Math.round(44 * ctx.damageMult);
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if (Math.hypot(e.x - tx, e.y - ty) <= blastR) {
          const kbDir = e.x >= tx ? 1 : -1;
          ctx.dealShadowDamage(e.id, blastDmg, kbDir * 240, -110, e.isBoss ? 0 : 0.45, true, 'NỔ BÓNG!');
        }
      }
      this.slashes.push({
        x1: oldX,
        y1: oldY - 46,
        x2: tx,
        y2: ty - 46,
        life: 0.3,
        maxLife: 0.3,
        color: 0x38bdf8,
        width: 8,
      });
      return;
    }

    // Standard Shadow Dash 280px leaving a Shadow Clone + 3-Kunai Fan!
    const dir: 1 | -1 = ctx.mouseWorld.x >= ctx.playerX ? 1 : -1;
    const oldX = ctx.playerX;
    const oldY = ctx.playerY;
    const targetX = Math.max(ctx.arenaLeft + 60, Math.min(ctx.arenaRight - 60, oldX + dir * 280));
    const destX = ctx.limitDashX?.(targetX, oldY) ?? targetX;
    this.spawnClone(oldX, oldY, dir);
    ctx.movePlayerTo(destX, oldY, dir, true);
    ctx.playShadowSwap();
    ctx.addShake(9);
    ctx.spawnAuraRing(oldX, oldY - 46, 0x7c3aed, 92);

    // Slash through enemies caught in the 280px dash path
    const minX = Math.min(oldX, destX) - 30;
    const maxX = Math.max(oldX, destX) + 30;
    const dashDmg = Math.round(28 * ctx.damageMult);
    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      if (e.x >= minX && e.x <= maxX && Math.abs(e.y - oldY) <= 105) {
        ctx.dealShadowDamage(e.id, dashDmg, dir * 160, -65, 0, false, 'ẢNH BỘ!');
      }
    }

    // Fan of 3 Shadow Kunai toward cursor!
    const ox = destX + dir * 20;
    const oy = oldY - 52;
    const baseAng = Math.atan2(ctx.mouseWorld.y - oy, Math.abs(ctx.mouseWorld.x - ox) < 12 ? dir * 140 : ctx.mouseWorld.x - ox);
    for (const off of [-0.16, 0, 0.16]) {
      const ang = baseAng + off;
      this.kunais.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * 1140,
        vy: Math.sin(ang) * 1140,
        damage: Math.round(16 * ctx.damageMult),
        life: 0.72,
        fromClone: false,
      });
    }
    ctx.playKunai();
    this.slashes.push({
      x1: oldX,
      y1: oldY - 48,
      x2: destX,
      y2: oldY - 48,
      life: 0.28,
      maxLife: 0.28,
      color: 0x7c3aed,
      width: 12,
    });
    ctx.pushEvent('E: ẢNH BỘ — LƯỚT 280PX, ĐỂ LẠI BÓNG & PHÓNG 3 KUNAI!');
  }

  /** Q: BÁCH ẢNH LOẠN TRẢM — Summon 3 Clones surrounding target, 6 synchronized X-Cross blink slashes + Stun Implosion! */
  public castSkillQ(ctx: NagozaeUpdateContext): void {
    // Pick enemy nearest cursor (or nearest player), fallback to cursor/ahead
    let target: NagozaeEnemyTarget | null = null;
    let bestScore = Infinity;
    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      const d = Math.hypot(e.x - ctx.mouseWorld.x, e.y - 46 - ctx.mouseWorld.y);
      if (d < bestScore) {
        bestScore = d;
        target = e;
      }
    }
    const cx = target
      ? target.x
      : Math.max(ctx.arenaLeft + 140, Math.min(ctx.arenaRight - 140, ctx.mouseWorld.x));
    const cy = target ? target.y : ctx.groundY;

    // Immediately summon full 3 Shadow Clones surrounding the zone!
    this.clones = [];
    const offsets = [-120, 120, 0];
    for (let i = 0; i < 3; i++) {
      const sx = Math.max(ctx.arenaLeft + 60, Math.min(ctx.arenaRight - 60, cx + offsets[i]));
      const sy = i === 2 ? Math.max(ctx.groundY - 120, cy - 95) : cy;
      this.spawnClone(sx, sy, sx <= cx ? 1 : -1);
      ctx.spawnAuraRing(sx, sy - 46, 0x7c3aed, 86);
    }

    this.ult = {
      active: true,
      centerX: cx,
      centerY: cy,
      targetId: target?.id ?? null,
      strikesLeft: 6,
      strikeAcc: 0.04,
    };
    ctx.playShadowSwap();
    ctx.addShake(16);
    ctx.spawnFloatingText(cx, cy - 134, 'BÁCH ẢNH LOẠN TRẢM!', 0x38bdf8, 24);
    ctx.pushEvent('Q: BÁCH ẢNH LOẠN TRẢM — 3 BÓNG HỢP KÍCH 6 NHÁT CHỮ X!');
  }

  public update(dt: number, ctx: NagozaeUpdateContext): void {
    // 1. Track hover clone for swap indicator
    this.hoveredCloneId = this.findHoveredClone(ctx.mouseWorld)?.id ?? null;

    // 2. Update Shadow Clones & process their 0.25s delayed mimics!
    for (let i = this.clones.length - 1; i >= 0; i--) {
      const c = this.clones[i];
      c.life -= dt;
      if (c.slashFlash > 0) c.slashFlash = Math.max(0, c.slashFlash - dt);

      for (let q = c.queued.length - 1; q >= 0; q--) {
        c.queued[q].delay -= dt;
        if (c.queued[q].delay <= 0) {
          const m = c.queued[q];
          c.queued.splice(q, 1);
          this.executeCloneMimic(c, m, ctx);
        }
      }

      if (c.life <= 0) {
        this.clones.splice(i, 1);
      }
    }

    // 3. Update Q Bách Ảnh Loạn Trảm (6 X-Cross coordinated strikes + Implosion Finale!)
    if (this.ult.active) {
      this.ult.strikeAcc -= dt;
      if (this.ult.strikeAcc <= 0 && this.ult.strikesLeft > 0) {
        const idx = 6 - this.ult.strikesLeft;
        this.ult.strikesLeft--;
        this.ult.strikeAcc = 0.125;

        const target =
          this.ult.targetId !== null
            ? ctx.enemies.find((e) => e.id === this.ult.targetId && e.state !== 'death')
            : null;
        if (target) {
          this.ult.centerX = target.x;
          this.ult.centerY = target.y;
        }
        const cx = this.ult.centerX;
        const cy = this.ult.centerY - 48;

        // X-Cross diagonal slash lines across the zone!
        const ang = (idx % 2 === 0 ? -0.62 : 0.62) + (battleRandom() - 0.5) * 0.28;
        const len = 175;
        this.slashes.push({
          x1: cx - Math.cos(ang) * len,
          y1: cy - Math.sin(ang) * len,
          x2: cx + Math.cos(ang) * len,
          y2: cy + Math.sin(ang) * len,
          life: 0.34,
          maxLife: 0.34,
          color: idx % 2 === 0 ? 0x38bdf8 : 0x8b5cf6,
          width: 11,
        });
        this.slashes.push({
          x1: cx - Math.cos(-ang) * len * 0.85,
          y1: cy - Math.sin(-ang) * len * 0.85,
          x2: cx + Math.cos(-ang) * len * 0.85,
          y2: cy + Math.sin(-ang) * len * 0.85,
          life: 0.3,
          maxLife: 0.3,
          color: 0xffffff,
          width: 4.5,
        });

        // Blink Nagozae rapidly across target!
        const side: 1 | -1 = idx % 2 === 0 ? -1 : 1;
        const bx = Math.max(ctx.arenaLeft + 65, Math.min(ctx.arenaRight - 65, cx + side * 88));
        if (ctx.canBlinkTo?.(bx, this.ult.centerY) !== false) {
          ctx.movePlayerTo(bx, this.ult.centerY, (side * -1) as 1 | -1, true);
        }
        ctx.playShadowSlash(false);
        ctx.addShake(10);

        const strikeDmg = Math.round(22 * ctx.damageMult);
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - cx) <= 195 && Math.abs(e.y - this.ult.centerY) <= 135) {
            ctx.dealShadowDamage(e.id, strikeDmg, 0, -45, 0, false, 'LOẠN TRẢM!');
          }
        }

        // Finale Shadow Implosion on the 6th slash!
        if (this.ult.strikesLeft <= 0) {
          this.ult.active = false;
          const implosionR = 230 * Math.max(1, ctx.vfxScale * 0.92);
          const finaleDmg = Math.round(52 * ctx.damageMult);
          ctx.playShadowSlash(true);
          ctx.addShake(22);
          ctx.spawnAuraRing(cx, cy, 0x7c3aed, implosionR);
          ctx.spawnAuraRing(cx, cy, 0x38bdf8, implosionR * 0.72);
          ctx.spawnFloatingText(cx, cy - 86, 'NỔ ẢNH ĐỘN! STUN 1.0s', 0xfef08a, 22);
          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            if (Math.abs(e.x - cx) <= implosionR && Math.abs(e.y - this.ult.centerY) <= 155) {
              const kbDir = e.x >= cx ? 1 : -1;
              ctx.dealShadowDamage(
                e.id,
                finaleDmg,
                kbDir * (e.isBoss ? 140 : 320),
                e.isBoss ? -50 : -165,
                e.isBoss ? 0 : 1.0,
                true,
                'NỔ BÓNG!'
              );
              if (e.isBoss) {
                ctx.slowBoss(e.id, 2.2, 0.75);
              }
            }
          }
        }
      }
    }

    // 4. Update Shadow Kunai projectiles
    for (let i = this.kunais.length - 1; i >= 0; i--) {
      const k = this.kunais[i];
      const prev = { x: k.x, y: k.y };
      k.life -= dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;

      let hit = k.life <= 0 || k.y >= ctx.groundY || k.x < ctx.arenaLeft || k.x > ctx.arenaRight;
      if (!hit) {
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (projectileHitsFighter(prev, k, { x: e.x, y: e.y }, 1, 34, undefined, 10)) {
            hit = true;
            const dir = k.vx >= 0 ? 1 : -1;
            ctx.dealShadowDamage(e.id, k.damage, dir * 85, -25, 0, false, k.fromClone ? 'BÓNG KUNAI' : 'KUNAI');
            if (!k.fromClone) ctx.addEnergy(5);
            ctx.spawnAuraRing(k.x, k.y, 0x38bdf8, 40);
            break;
          }
        }
      }
      if (hit) this.kunais.splice(i, 1);
    }

    // 5. Decay slash lines
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    this.render(ctx);
  }

  private executeCloneMimic(c: ShadowClone, m: QueuedMimic, ctx: NagozaeUpdateContext): void {
    c.slashFlash = 0.22;
    // Aim toward nearest live enemy!
    let nearest: NagozaeEnemyTarget | null = null;
    let bestD = Infinity;
    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      const d = Math.hypot(e.x - c.x, e.y - c.y);
      if (d < bestD) {
        bestD = d;
        nearest = e;
      }
    }
    if (nearest) {
      c.facing = nearest.x >= c.x ? 1 : -1;
    }

    if (m.kind === 'kunai' || (nearest && bestD > 145)) {
      // Throw shadow kunai toward nearest enemy (so distant clones ALWAYS contribute!)
      const tx = nearest ? nearest.x : c.x + c.facing * 260;
      const ty = nearest ? nearest.y - 48 : c.y - 48;
      const ang = Math.atan2(ty - (c.y - 48), tx - c.x);
      this.kunais.push({
        x: c.x + c.facing * 16,
        y: c.y - 48,
        vx: Math.cos(ang) * 1120,
        vy: Math.sin(ang) * 1120,
        damage: m.damage,
        life: 0.72,
        fromClone: true,
      });
      ctx.playKunai();
    } else {
      // Close-range shadow slash mimic!
      this.slashes.push({
        x1: c.x - c.facing * 18,
        y1: c.y - 68,
        x2: c.x + c.facing * 98,
        y2: c.y - 30,
        life: 0.2,
        maxLife: 0.2,
        color: 0x8b5cf6,
        width: 7,
      });
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - (c.x + c.facing * 48)) <= 96 && Math.abs(e.y - c.y) <= 95) {
          ctx.dealShadowDamage(e.id, m.damage, c.facing * 75, -20, 0, false, 'BÓNG 45%');
        }
      }
      ctx.playShadowSlash(false);
    }
  }

  private render(ctx: NagozaeUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // 1. Render Active Shadow Clones (Bóng Đen Tím-Lam)
    for (const c of this.clones) {
      const a = Math.min(1, c.life * 0.9);
      const isHovered = c.id === this.hoveredCloneId;
      const d = c.facing;
      const cx = c.x;
      const cy = c.y;
      const glowCol = isHovered ? 0x38bdf8 : 0x7c3aed;

      // Ground shadow ring (glows bright cyan when cursor aims for E Swap!)
      g.ellipse(cx, cy - 4, isHovered ? 38 : 26, isHovered ? 12 : 8).stroke({
        width: isHovered ? 3.2 : 2,
        color: glowCol,
        alpha: (isHovered ? 0.95 : 0.65) * a,
      });
      if (isHovered) {
        g.moveTo(ctx.playerX, ctx.playerY - 48)
          .lineTo(cx, cy - 48)
          .stroke({ width: 2, color: 0x38bdf8, alpha: 0.4 });
      }

      // Shinobi Shadow Silhouette + Flowing Scarf + Glowing Cyan Eyes
      g.circle(cx, cy - 78, 10.5).fill({ color: 0x1e1038, alpha: 0.85 * a });
      g.circle(cx, cy - 78, 10.5).stroke({ width: 2.2, color: glowCol, alpha: 0.9 * a });
      g.circle(cx + d * 4, cy - 79, 2.4).fill({ color: 0x38bdf8, alpha: 0.98 * a });

      // Flowing shadow scarf tail
      const wave = Math.sin(ctx.clock * 10 + c.id) * 6;
      g.moveTo(cx - d * 4, cy - 68)
        .quadraticCurveTo(cx - d * 24, cy - 64 + wave, cx - d * 44, cy - 52 - wave * 0.6)
        .stroke({ width: 5, color: 0x7c3aed, alpha: 0.72 * a, cap: 'round' });

      // Torso & limbs
      g.moveTo(cx, cy - 67).lineTo(cx, cy - 32).stroke({ width: 5.5, color: 0x2e1065, alpha: 0.88 * a, cap: 'round' });
      g.moveTo(cx, cy - 32).lineTo(cx - 12, cy - 2)
        .moveTo(cx, cy - 32).lineTo(cx + 12, cy - 2)
        .moveTo(cx, cy - 58).lineTo(cx + d * 22, cy - 46)
        .moveTo(cx, cy - 58).lineTo(cx - d * 14, cy - 42)
        .stroke({ width: 3.6, color: glowCol, alpha: 0.78 * a, cap: 'round' });

      // Flashing tanto blade on mimic strike!
      const bladeLen = c.slashFlash > 0 ? 44 : 24;
      g.moveTo(cx + d * 22, cy - 46)
        .lineTo(cx + d * (22 + bladeLen), cy - 46 - (c.slashFlash > 0 ? 12 : 4))
        .stroke({ width: c.slashFlash > 0 ? 5 : 2.6, color: 0x38bdf8, alpha: 0.95 * a, cap: 'round' });
    }

    // 2. Render Shadow Kunai
    for (const k of this.kunais) {
      const ang = Math.atan2(k.vy, k.vx);
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      g.moveTo(k.x - dx * 22, k.y - dy * 22)
        .lineTo(k.x + dx * 12, k.y + dy * 12)
        .stroke({ width: 5.5, color: 0x7c3aed, alpha: 0.65, cap: 'round' });
      g.moveTo(k.x - dx * 10, k.y - dy * 10)
        .lineTo(k.x + dx * 14, k.y + dy * 14)
        .stroke({ width: 2.6, color: 0xbae6fd, alpha: 0.98, cap: 'round' });
    }

    // 3. Render X-Cross Slash Lines
    for (const s of this.slashes) {
      const a = Math.max(0, s.life / s.maxLife);
      g.moveTo(s.x1, s.y1)
        .lineTo(s.x2, s.y2)
        .stroke({ width: s.width * a, color: s.color, alpha: 0.92 * a, cap: 'round' });
    }
  }
}
