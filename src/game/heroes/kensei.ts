import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';
import { KENSEI_Q } from './kenseiQ';

export const KENSEI_BASIC_COOLDOWN = 1;
export const KENSEI_BASIC_SPEED = 1.25;
export const KENSEI_DOMAIN_RUN_SPEED = 1.25;
export const KENSEI_DOMAIN_STUN_CHANCE = 0.1;
export const KENSEI_DOMAIN_STUN_SECONDS = 0.35;
export const KENSEI_GROUND_BASICS = ['kenseiAttack1', 'kenseiAttack2', 'kenseiAttack3'] as const;

export interface KenseiEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
}

export interface KenseiUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  mouseWorld: Vec2;
  enemies: KenseiEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  dealKenseiDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    guardBreak: boolean,
    tag?: string
  ) => void;
  slowBoss: (enemyId: number, durationSec: number, slowFactor: number) => void;
  resetSkillECooldown: () => void;
  addEnergy: (amount: number) => void;
  triggerSlowMo: (durationSec: number) => void;
  triggerCounterSlashState: (facing: 1 | -1) => void;
  addShake: (amount: number) => void;
  triggerScreenFlash: (color: number, alpha: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playParryClang: () => void;
  playVacuumSlash: (heavy: boolean) => void;
  playDomainOpen: () => void;
}

interface VacuumWave {
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  radius: number;
  damage: number;
  stunSec: number;
  isCounter: boolean;
  life: number;
  maxLife: number;
  hitIds: Set<number>;
}

interface CrescentSlashVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  width: number;
  color: number;
}

export class KenseiController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  // Passive: Kiếm Khí (0..3 stacks) gained on Parry -> empowers next strikes +35% ST & +6 NL!
  public qiStacks = 0;
  private qiTimer = 0;
  private basicStep = 0;
  private basicChainUntil = 0;

  // Skill E: Tuyệt Phản (0.24s base window, 0.40s inside Q Kiếm Vực!)
  public parryTimer = 0;
  public parryWhiffTimer = 0;
  private parrySuccessThisCast = false;

  // Skill Q: Nhất Kiếm Đoạt Thời (4.5s Moonlit Sword Domain!)
  public domainTimer = 0;
  private domainCenterX = 0;

  private waves: VacuumWave[] = [];
  private slashes: CrescentSlashVfx[] = [];

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.qiStacks = 0;
    this.qiTimer = 0;
    this.basicStep = 0;
    this.basicChainUntil = 0;
    this.parryTimer = 0;
    this.parryWhiffTimer = 0;
    this.parrySuccessThisCast = false;
    this.domainTimer = 0;
    this.waves = [];
    this.slashes = [];
    this.gfx.clear();
  }

  public nextGroundBasic(clock: number) {
    if (clock > this.basicChainUntil) this.basicStep = 0;
    const next = KENSEI_GROUND_BASICS[this.basicStep];
    this.basicStep = (this.basicStep + 1) % KENSEI_GROUND_BASICS.length;
    this.basicChainUntil = clock + 1;
    return next;
  }

  public isParryActive(): boolean {
    return this.parryTimer > 0;
  }

  public isWhiffVulnerable(): boolean {
    return this.parryWhiffTimer > 0;
  }

  public isDomainActive(): boolean {
    return this.domainTimer > 0;
  }

  public getPvpWaves(): Array<{ x: number; y: number; facing: 1 | -1 }> {
    return this.waves.map((w) => ({ x: w.x, y: w.y, facing: w.facing }));
  }

  /** Consumes 1 Kiếm Khí stack on basic attack hit for +35% DMG & +6 Energy! */
  public consumeQiForAttack(
    addEnergy: (amt: number) => void,
    spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void,
    x: number,
    y: number
  ): number {
    if (this.qiStacks <= 0) return 1.0;
    this.qiStacks--;
    addEnergy(6);
    spawnFloatingText(x, y - 108, 'KIẾM KHÍ +35%!', 0xfef08a, 16);
    return 1.35;
  }

  /** E: Tuyệt Phản — Enter Iaido Parry window (0.24s, or 0.40s in Q Domain!) */
  public startParryE(ctx: KenseiUpdateContext): void {
    const windowSec = this.domainTimer > 0 ? 0.4 : 0.24;
    this.parryTimer = windowSec;
    this.parryWhiffTimer = 0;
    this.parrySuccessThisCast = false;
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 48, 0xe2e8f0, 74);
    ctx.spawnFloatingText(
      ctx.playerX,
      ctx.playerY - 106,
      this.domainTimer > 0 ? 'TUYỆT PHẢN (0.40s)!' : 'TUYỆT PHẢN (0.24s)',
      0xe2e8f0,
      16
    );
  }

  /**
   * Intercepts ANY incoming attack/projectile/hazard/duel strike during the Parry window!
   * Returns true if parried (100% damage negated, triggers Vacuum Counter Slash, +22 NL, RESET E CD!).
   */
  public tryParryIncomingHit(sourceX: number, ctx: KenseiUpdateContext): boolean {
    if (this.parryTimer <= 0) return false;

    const dir: 1 | -1 = sourceX >= ctx.playerX ? 1 : -1;
    this.parryTimer = 0;
    this.parryWhiffTimer = 0;
    this.parrySuccessThisCast = true;

    // Passive Kiếm Khí +1 (max 3), +22 Energy, RESET Skill E immediately!
    this.qiStacks = Math.min(3, this.qiStacks + 1);
    this.qiTimer = 7.0;
    ctx.resetSkillECooldown();
    ctx.addEnergy(22);
    ctx.triggerSlowMo(0.18);
    ctx.triggerCounterSlashState(dir);
    ctx.triggerScreenFlash(0xf8fafc, 0.28);
    ctx.playParryClang();
    ctx.playVacuumSlash(true);
    ctx.addShake(18);
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 50, 0x38bdf8, 150);
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 50, 0xc4b5fd, 108);
    ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 126, 'TUYỆT PHẢN! RESET E • +22 NL', 0xe0f2fe, 20);
    ctx.pushEvent('TUYỆT PHẢN THÀNH CÔNG — SÓNG CHÂN KHÔNG & RESET HỒI CHIÊU E!');

    // Launch massive Vacuum Counter Slash Wave!
    this.waves.push({
      x: ctx.playerX + dir * 40,
      y: ctx.playerY - 52,
      vx: dir * 1360,
      facing: dir,
      radius: 108 * Math.max(1, ctx.vfxScale * 0.92),
      damage: Math.round(64 * ctx.damageMult),
      stunSec: 0.9,
      isCounter: true,
      life: 0.34,
      maxLife: 0.34,
      hitIds: new Set(),
    });

    // Dramatic abyssal-moonlight cross-slash VFX
    this.slashes.push({
      x1: ctx.playerX - dir * 60,
      y1: ctx.playerY - 22,
      x2: ctx.playerX + dir * 240,
      y2: ctx.playerY - 82,
      life: 0.34,
      maxLife: 0.34,
      width: 15,
      color: 0x6366f1,
    });
    this.slashes.push({
      x1: ctx.playerX - dir * 50,
      y1: ctx.playerY - 26,
      x2: ctx.playerX + dir * 245,
      y2: ctx.playerY - 80,
      life: 0.28,
      maxLife: 0.28,
      width: 5.5,
      color: 0xf0f9ff,
    });

    return true;
  }

  /** Called on every basic attack swing: inside Q Kiếm Vực, launches an extra Ảo Ảnh Phản Kiếm wave! */
  public onBasicAttackSwing(ctx: KenseiUpdateContext): void {
    if (this.domainTimer <= 0) return;
    const dir = ctx.playerFacing;
    this.waves.push({
      x: ctx.playerX + dir * 48,
      y: ctx.playerY - 52,
      vx: dir * 1120,
      facing: dir,
      radius: 78 * Math.max(1, ctx.vfxScale * 0.9),
      damage: Math.round(24 * ctx.damageMult),
      stunSec: 0,
      isCounter: false,
      life: 0.36,
      maxLife: 0.36,
      hitIds: new Set(),
    });
    ctx.playVacuumSlash(false);
  }

  /** Q: Nhất Kiếm Đoạt Thời — Opens 4.5s Moonlit Sword Domain! */
  public startDomainQ(ctx: KenseiUpdateContext): void {
    if (this.domainTimer > 0) return; // repeated Q input cannot refresh the domain or mint Ki stacks
    this.domainTimer = KENSEI_Q.domainDuration;
    this.domainCenterX = ctx.playerX;
    this.qiStacks = Math.min(3, this.qiStacks + 2);
    this.qiTimer = 7.0;
    ctx.playDomainOpen();
    ctx.addShake(16);
    ctx.triggerScreenFlash(0x312e81, 0.22);
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 48, 0x7dd3fc, 265);
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 48, 0x6366f1, 195);
    ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 134, 'KIẾM VỰC ÁNH TRĂNG (4.5s)!', 0xe0f2fe, 22);
    ctx.pushEvent('Q: NHẤT KIẾM ĐOẠT THỜI — KIẾM VỰC 4.5s (PARRY 0.4s • ẢO ẢNH PHẢN KIẾM)!');
  }

  /** Finale when Q Domain expires: Arena-wide Dimension Cleave (Chém Đứt Không Gian)! */
  private triggerDimensionCleave(ctx: KenseiUpdateContext): void {
    const cx = ctx.playerX;
    const cy = ctx.playerY - 56;
    const cleaveRange = 640 * Math.max(1, ctx.vfxScale * 0.92);
    const cleaveDmg = Math.round(78 * ctx.damageMult);

    ctx.playVacuumSlash(true);
    ctx.triggerScreenFlash(0xe0f2fe, 0.34);
    ctx.addShake(24);
    ctx.spawnAuraRing(cx, cy, 0x6366f1, 290);
    ctx.spawnFloatingText(cx, cy - 88, 'CHÉM ĐỨT KHÔNG GIAN!', 0xe0f2fe, 24);
    ctx.pushEvent('NHẤT KIẾM ĐOẠT THỜI — CHÉM ĐỨT KHÔNG GIAN DIỆN RỘNG!');

    // Massive horizontal abyssal-moonlight dimension rift cut lines
    this.slashes.push({
      x1: cx - cleaveRange,
      y1: cy + 28,
      x2: cx + cleaveRange,
      y2: cy - 38,
      life: 0.56,
      maxLife: 0.56,
      width: 26,
      color: 0x4338ca,
    });
    this.slashes.push({
      x1: cx - cleaveRange,
      y1: cy + 28,
      x2: cx + cleaveRange,
      y2: cy - 38,
      life: 0.5,
      maxLife: 0.5,
      width: 11,
      color: 0x38bdf8,
    });
    this.slashes.push({
      x1: cx - cleaveRange,
      y1: cy + 28,
      x2: cx + cleaveRange,
      y2: cy - 38,
      life: 0.44,
      maxLife: 0.44,
      width: 5,
      color: 0xf0f9ff,
    });

    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      if (Math.abs(e.x - cx) <= cleaveRange && Math.abs(e.y - ctx.playerY) <= 190) {
        const dir = e.x >= cx ? 1 : -1;
        ctx.dealKenseiDamage(
          e.id,
          cleaveDmg,
          dir * (e.isBoss ? 180 : 380),
          e.isBoss ? -60 : -170,
          e.isBoss ? 0 : 1.0,
          true,
          true,
          'CHÉM ĐỨT KHÔNG GIAN!'
        );
        if (e.isBoss) {
          ctx.slowBoss(e.id, 2.2, 0.75);
        }
      }
    }
  }

  public update(dt: number, ctx: KenseiUpdateContext): void {
    // 1. Decay Kiếm Khí timer
    if (this.qiStacks > 0) {
      this.qiTimer -= dt;
      if (this.qiTimer <= 0) {
        this.qiStacks = 0;
        this.qiTimer = 0;
      }
    }

    // 2. Tick Parry Window -> brief 0.2s whiff vulnerability if nothing hit Kensei
    if (this.parryTimer > 0) {
      this.parryTimer -= dt;
      if (this.parryTimer <= 0) {
        this.parryTimer = 0;
        if (!this.parrySuccessThisCast) {
          this.parryWhiffTimer = 0.2;
          ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 102, 'PARRY HỤT (HỞ 0.2s)', 0x94a3b8, 14);
        }
      }
    } else if (this.parryWhiffTimer > 0) {
      this.parryWhiffTimer = Math.max(0, this.parryWhiffTimer - dt);
    }

    // 3. Tick Q Moonlit Sword Domain (4.5s)
    if (this.domainTimer > 0) {
      this.domainTimer -= dt;
      this.domainCenterX += (ctx.playerX - this.domainCenterX) * Math.min(1, dt * 4);
      if (this.domainTimer <= 0) {
        this.domainTimer = 0;
        this.triggerDimensionCleave(ctx);
      }
    }

    // 4. Update Vacuum Counter Waves & Q Phantom Counter Blades
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      w.x += w.vx * dt;
      for (const e of ctx.enemies) {
        if (e.state === 'death' || w.hitIds.has(e.id)) continue;
        if (Math.abs(e.x - w.x) <= w.radius && w.y >= e.y - 130 && w.y <= e.y + 18) {
          w.hitIds.add(e.id);
          ctx.dealKenseiDamage(
            e.id,
            w.damage,
            w.facing * (w.isCounter ? 360 : 140),
            w.isCounter ? -150 : -45,
            e.isBoss ? 0 : w.stunSec,
            w.isCounter,
            w.isCounter,
            w.isCounter ? 'PHẢN CHÉM CHÂN KHÔNG!' : 'ẢO ẢNH KIẾM!'
          );
          if (w.isCounter && e.isBoss) {
            ctx.slowBoss(e.id, 2.0, 0.75);
          }
          ctx.spawnAuraRing(e.x, e.y - 48, w.isCounter ? 0x6366f1 : 0x7dd3fc, w.isCounter ? 112 : 74);
        }
      }
      if (w.life <= 0 || w.x < ctx.arenaLeft - 80 || w.x > ctx.arenaRight + 80) {
        this.waves.splice(i, 1);
      }
    }

    // 5. Decay slash lines
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: KenseiUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // 1. Q Abyssal Moonlight Sword Domain (Crescent Moon disc + concentric lunar sigil)
    if (this.domainTimer > 0) {
      const fade = Math.min(1, this.domainTimer * 1.8);
      const pulse = 0.88 + Math.sin(ctx.clock * 6.5) * 0.12;
      const mx = this.domainCenterX;
      const my = ctx.groundY - 220;
      const mr = 132 * pulse;
      // Abyssal indigo moonlight glow + sharp silver crescent moon arc
      g.circle(mx, my, mr * 1.12).fill({ color: 0x312e81, alpha: 0.18 * fade });
      g.circle(mx, my, mr).stroke({ width: 2.2, color: 0x6366f1, alpha: 0.44 * fade });
      g.moveTo(mx + Math.cos(-Math.PI * 0.72) * mr * 0.92, my + Math.sin(-Math.PI * 0.72) * mr * 0.92)
        .arc(mx, my, mr * 0.92, -Math.PI * 0.72, Math.PI * 0.78)
        .stroke({ width: 10, color: 0x38bdf8, alpha: 0.46 * fade, cap: 'round' });
      g.moveTo(mx + Math.cos(-Math.PI * 0.7) * mr * 0.92, my + Math.sin(-Math.PI * 0.7) * mr * 0.92)
        .arc(mx, my, mr * 0.92, -Math.PI * 0.7, Math.PI * 0.76)
        .stroke({ width: 3.6, color: 0xf0f9ff, alpha: 0.88 * fade, cap: 'round' });
      // Subtle drifting moonlit motes inside domain
      for (let i = 0; i < 6; i++) {
        const ang = ctx.clock * 0.9 + (i * Math.PI * 2) / 6;
        const px = ctx.playerX + Math.cos(ang) * (240 + (i % 2) * 110);
        const py = ctx.groundY - 40 - ((ctx.clock * 32 + i * 55) % 190);
        g.circle(px, py, 2.8 + (i % 2) * 1.2).fill({
          color: i % 2 === 0 ? 0x7dd3fc : 0xc4b5fd,
          alpha: 0.55 * fade,
        });
      }
      // Ground domain boundary ellipses
      g.ellipse(ctx.playerX, ctx.groundY - 6, 420, 24).stroke({ width: 3.2, color: 0x6366f1, alpha: 0.56 * fade });
      g.ellipse(ctx.playerX, ctx.groundY - 6, 360, 18).stroke({ width: 1.8, color: 0x7dd3fc, alpha: 0.58 * fade });
    }

    // 2. Active Parry Guard Crescent Halo around Kensei
    if (this.parryTimer > 0) {
      const d = ctx.playerFacing;
      const px = ctx.playerX + d * 18;
      const py = ctx.playerY - 52;
      const r = 56;
      const start = d === 1 ? -1.25 : Math.PI - 1.25;
      const end = d === 1 ? 1.25 : Math.PI + 1.25;
      g.moveTo(px + Math.cos(start) * r, py + Math.sin(start) * r)
        .arc(px, py, r, start, end)
        .stroke({ width: 9, color: 0x38bdf8, alpha: 0.58, cap: 'round' });
      g.moveTo(px + Math.cos(start) * r, py + Math.sin(start) * r)
        .arc(px, py, r, start, end)
        .stroke({ width: 3.2, color: 0xf0f9ff, alpha: 0.98, cap: 'round' });
    }

    // 3. Orbiting Kiếm Khí Abyssal-Moonlight Orbs (0..3)
    for (let k = 0; k < this.qiStacks; k++) {
      const ang = ctx.clock * 4.5 + (k * Math.PI * 2) / Math.max(1, this.qiStacks);
      const ox = ctx.playerX + Math.cos(ang) * 40;
      const oy = ctx.playerY - 56 + Math.sin(ang) * 16;
      g.circle(ox, oy, 8).fill({ color: 0x6366f1, alpha: 0.45 });
      g.circle(ox, oy, 5).fill({ color: 0x38bdf8, alpha: 0.72 });
      g.circle(ox, oy, 2.8).fill({ color: 0xf0f9ff, alpha: 0.99 });
    }

    // 4. Flying Abyssal Moonlight Counter Waves & Q Phantom Blades
    for (const w of this.waves) {
      const a = Math.max(0, w.life / w.maxLife);
      const d = w.facing;
      const h = w.isCounter ? 82 : 56;
      g.moveTo(w.x - d * 24, w.y - h)
        .quadraticCurveTo(w.x + d * 38, w.y, w.x - d * 24, w.y + h)
        .stroke({ width: (w.isCounter ? 20 : 12) * a, color: 0x4338ca, alpha: 0.52 * a, cap: 'round' });
      g.moveTo(w.x - d * 18, w.y - h * 0.94)
        .quadraticCurveTo(w.x + d * 36, w.y, w.x - d * 18, w.y + h * 0.94)
        .stroke({ width: (w.isCounter ? 12 : 7) * a, color: 0x38bdf8, alpha: 0.78 * a, cap: 'round' });
      g.moveTo(w.x - d * 12, w.y - h * 0.86)
        .quadraticCurveTo(w.x + d * 34, w.y, w.x - d * 12, w.y + h * 0.86)
        .stroke({ width: (w.isCounter ? 4.8 : 2.8) * a, color: 0xf0f9ff, alpha: 0.98 * a, cap: 'round' });
    }

    // 5. Sharp Dimension / Counter Cut Lines
    for (const s of this.slashes) {
      const a = Math.max(0, s.life / s.maxLife);
      g.moveTo(s.x1, s.y1)
        .lineTo(s.x2, s.y2)
        .stroke({ width: s.width * a, color: s.color, alpha: 0.92 * a, cap: 'round' });
    }
  }
}
