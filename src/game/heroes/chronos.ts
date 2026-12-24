import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';
import { projectileHitsFighter } from '../features/hurtboxes';

const HISTORY_SECONDS = 3.5;
export const CHRONOS_TIME_STOP_SECONDS = 1.9;
const BOSS_MARK_SCALE = 0.7;

export interface ChronosEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
}

export interface ChronosUpdateContext {
  playerX: number;
  playerY: number;
  playerHp: number;
  playerMaxHp: number;
  playerFacing: 1 | -1;
  handPos: Vec2;
  mouseWorld: Vec2;
  enemies: ChronosEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  movePlayerTo: (x: number, y: number, facing: 1 | -1) => void;
  canBlinkTo?: (x: number, y: number) => boolean;
  healPlayer: (amount: number) => void;
  dealChronoDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    slowSec: number,
    slowFactor: number,
    tag?: string,
    bypassTimeStore?: boolean
  ) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  triggerScreenFlash: (color: number, alpha: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playSandCast: () => void;
  playRewind: () => void;
  playTimeStop: () => void;
  playTimeShatter: () => void;
}

interface HistorySnapshot {
  t: number;
  x: number;
  y: number;
  hp: number;
  facing: 1 | -1;
}

interface TimeSandBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  trail: Vec2[];
}

interface PulseRing {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
}

export class ChronosController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  // Passive: 3.5s Time Ghost history buffer
  private history: HistorySnapshot[] = [];
  private simTime = 0;
  private sampleAcc = 0;

  // Skill Q: ĐÓNG BĂNG THỜI GIAN
  public timeStopTimer = 0;
  private storedDamage = new Map<number, number>();
  private enemyPosCache = new Map<number, Vec2>();

  private bolts: TimeSandBolt[] = [];
  private rings: PulseRing[] = [];
  private rewindRibbon: { x1: number; y1: number; x2: number; y2: number; life: number } | null = null;

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(playerX = 2500, playerY = 560, playerHp = 138): void {
    this.history = [{ t: 0, x: playerX, y: playerY, hp: playerHp, facing: 1 }];
    this.simTime = 0;
    this.sampleAcc = 0;
    this.timeStopTimer = 0;
    this.storedDamage.clear();
    this.enemyPosCache.clear();
    this.bolts = [];
    this.rings = [];
    this.rewindRibbon = null;
    this.gfx.clear();
  }

  public isTimeStopped(): boolean {
    return this.timeStopTimer > 0;
  }

  public getPvpBolts(): Array<{ x: number; y: number }> {
    return this.bolts.map((b) => ({ x: b.x, y: b.y }));
  }

  public getTotalStoredDamage(): number {
    let sum = 0;
    for (const v of this.storedDamage.values()) sum += v;
    return Math.round(sum);
  }

  public getPastSnapshot(): HistorySnapshot | null {
    if (this.history.length === 0) return null;
    const targetT = this.simTime - HISTORY_SECONDS;
    for (let i = 0; i < this.history.length; i++) {
      if (this.history[i].t >= targetT) return this.history[i];
    }
    return this.history[0];
  }

  public getRewindHealPreview(currentHp: number): number {
    const past = this.getPastSnapshot();
    if (!past) return 0;
    return Math.round(Math.max(0, past.hp - currentHp) * 0.7);
  }

  /** Store damage into Time Mark during Q Time Stop (returns true if intercepted & stored!) */
  public tryStoreTimeDamage(
    enemyId: number,
    rawDmg: number,
    enemyX: number,
    enemyY: number,
    spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void
  ): boolean {
    if (this.timeStopTimer <= 0) return false;
    const prev = this.storedDamage.get(enemyId) ?? 0;
    const next = prev + rawDmg;
    this.storedDamage.set(enemyId, next);
    spawnFloatingText(enemyX, enemyY - 96, `+${rawDmg} DẤU THỜI GIAN (${Math.round(next)})`, 0xfbbf24, 15);
    return true;
  }

  /** Basic Attack: Fire mid-long range Time Sand Bolt (Magic DMG + 15% Slow 1.5s) */
  public fireSandBolt(ctx: ChronosUpdateContext, isAerial: boolean): void {
    const ox = ctx.handPos.x;
    const oy = ctx.handPos.y;
    const dx = ctx.mouseWorld.x - ox;
    const dy = ctx.mouseWorld.y - oy;
    const ang = Math.atan2(dy + (isAerial ? 18 : 0), Math.abs(dx) < 8 ? ctx.playerFacing * 100 : dx);
    const speed = 1040;
    this.bolts.push({
      x: ox,
      y: oy,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      damage: Math.round(27 * ctx.damageMult),
      life: 0.92,
      trail: [{ x: ox, y: oy }],
    });
    ctx.playSandCast();
  }

  /** E: Đảo Ngược Thời Gian — Rewind to 3.5s-ago Ghost, heal 70% lost HP, pulse-explode BOTH spots! */
  public triggerRewindE(ctx: ChronosUpdateContext): void {
    const past = this.getPastSnapshot() ?? {
      t: this.simTime,
      x: Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ctx.playerX - ctx.playerFacing * 240)),
      y: ctx.playerY,
      hp: ctx.playerHp,
      facing: ctx.playerFacing,
    };

    const oldX = ctx.playerX;
    const oldY = ctx.playerY;
    const newX = Math.max(ctx.arenaLeft + 65, Math.min(ctx.arenaRight - 65, past.x));
    const newY = Math.min(ctx.groundY, past.y);
    if (ctx.canBlinkTo?.(newX, newY) === false) return;

    // 1. Departure Chrono Pulse Explosion
    this.detonateChronoPulse(oldX, oldY, 165, Math.round(34 * ctx.damageMult), ctx);

    // 2. Teleport & Restore 70% of HP lost over the last 3.5s!
    ctx.movePlayerTo(newX, newY, past.facing);
    const heal = Math.round(Math.max(0, past.hp - ctx.playerHp) * 0.7);
    if (heal > 0) {
      ctx.healPlayer(heal);
      ctx.spawnFloatingText(newX, newY - 122, `TUA THỜI GIAN +${heal} HP!`, 0x38bdf8, 20);
    } else {
      ctx.spawnFloatingText(newX, newY - 118, 'ĐẢO NGƯỢC THỜI GIAN!', 0xfbbf24, 19);
    }

    // 3. Arrival Chrono Pulse Explosion
    this.detonateChronoPulse(newX, newY, 178, Math.round(38 * ctx.damageMult), ctx);

    this.rewindRibbon = { x1: oldX, y1: oldY - 48, x2: newX, y2: newY - 48, life: 0.48 };
    ctx.playRewind();
    ctx.addShake(14);
    ctx.pushEvent(heal > 0 ? `E: ĐẢO NGƯỢC THỜI GIAN (+${heal} HP & NỔ 2 ĐIỂM)!` : 'E: ĐẢO NGƯỢC THỜI GIAN — NỔ XUNG NHỊP 2 ĐIỂM!');
  }

  private detonateChronoPulse(cx: number, cy: number, baseRad: number, dmg: number, ctx: ChronosUpdateContext): void {
    const rad = baseRad * Math.max(1, ctx.vfxScale * 0.92);
    this.rings.push({ x: cx, y: cy - 42, life: 0.42, maxLife: 0.42, radius: rad, color: 0xfbbf24 });
    this.rings.push({ x: cx, y: cy - 42, life: 0.34, maxLife: 0.34, radius: rad * 0.72, color: 0x38bdf8 });
    ctx.spawnAuraRing(cx, cy - 44, 0xfbbf24, rad);

    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      if (Math.hypot(e.x - cx, e.y - cy) <= rad) {
        const dir = e.x >= cx ? 1 : -1;
        ctx.dealChronoDamage(e.id, dmg, dir * 290, -135, 0, true, 1.5, 0.85, 'XUNG NHỊP!');
      }
    }
  }

  /** Q: Freeze combat around Chronos and release stored damage when time resumes. */
  public startTimeStopQ(ctx: ChronosUpdateContext): void {
    this.timeStopTimer = CHRONOS_TIME_STOP_SECONDS;
    this.storedDamage.clear();
    ctx.playTimeStop();
    ctx.addShake(18);
    ctx.triggerScreenFlash(0x38bdf8, 0.28);
    this.rings.push({ x: ctx.playerX, y: ctx.playerY - 48, life: 0.65, maxLife: 0.65, radius: 520, color: 0xfbbf24 });
    ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 138, `ĐÓNG BĂNG THỜI GIAN (${CHRONOS_TIME_STOP_SECONDS}s)!`, 0xfef08a, 24);
    ctx.pushEvent(`Q: ĐÓNG BĂNG THỜI GIAN ${CHRONOS_TIME_STOP_SECONDS}s — TÍCH DẤU THỜI GIAN NỔ DỒN +25%!`);
  }

  private detonateAllTimeMarks(ctx: ChronosUpdateContext): void {
    let detonatedAny = false;
    for (const [enemyId, stored] of this.storedDamage) {
      if (stored <= 0) continue;
      const e = ctx.enemies.find((en) => en.id === enemyId && en.state !== 'death');
      if (!e) continue;
      detonatedAny = true;
      // Full accumulated base damage + 25% burst bonus (Boss applies bossMarkScale = 0.7 on mark bonus!)
      const bonusRate = 0.25 * (e.isBoss ? BOSS_MARK_SCALE : 1.0);
      const fractureBase = Math.round(26 * ctx.damageMult * (e.isBoss ? BOSS_MARK_SCALE : 1.0));
      const finalDmg = Math.max(1, Math.round(stored * (1 + bonusRate) + fractureBase));
      const dir = e.x >= ctx.playerX ? 1 : -1;
      ctx.dealChronoDamage(
        e.id,
        finalDmg,
        dir * (e.isBoss ? 160 : 380),
        e.isBoss ? -60 : -190,
        e.isBoss ? 0 : 0.9,
        true,
        2.0,
        0.75,
        `VỠ THỜI GIAN! (${finalDmg})`,
        true
      );
      this.rings.push({ x: e.x, y: e.y - 48, life: 0.5, maxLife: 0.5, radius: 165, color: 0xfbbf24 });
      ctx.spawnAuraRing(e.x, e.y - 48, 0x38bdf8, 155);
    }
    this.storedDamage.clear();
    if (detonatedAny) {
      ctx.playTimeShatter();
      ctx.triggerScreenFlash(0xfbbf24, 0.32);
      ctx.addShake(24);
      ctx.pushEvent('THỜI GIAN CHẠY LẠI — NỔ DỒN TOÀN BỘ DẤU THỜI GIAN (+25% ST)!');
    }
  }

  public update(dt: number, ctx: ChronosUpdateContext): void {
    this.simTime += dt;
    this.sampleAcc += dt;
    if (this.sampleAcc >= 0.08) {
      this.sampleAcc = 0;
      this.history.push({
        t: this.simTime,
        x: ctx.playerX,
        y: ctx.playerY,
        hp: ctx.playerHp,
        facing: ctx.playerFacing,
      });
      const cutoff = this.simTime - (HISTORY_SECONDS + 0.5);
      while (this.history.length > 2 && this.history[0].t < cutoff) {
        this.history.shift();
      }
    }

    // Cache enemy positions for Time Mark visuals
    this.enemyPosCache.clear();
    for (const e of ctx.enemies) {
      if (e.state !== 'death') this.enemyPosCache.set(e.id, { x: e.x, y: e.y });
    }

    // Tick Q Time Stop
    if (this.timeStopTimer > 0) {
      this.timeStopTimer -= dt;
      if (this.timeStopTimer <= 0) {
        this.timeStopTimer = 0;
        this.detonateAllTimeMarks(ctx);
      }
    }

    // Update Time Sand Bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      const prev = { x: b.x, y: b.y };
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 9) b.trail.shift();

      let hit = b.life <= 0 || b.y >= ctx.groundY || b.x < ctx.arenaLeft || b.x > ctx.arenaRight;
      if (!hit) {
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (projectileHitsFighter(prev, b, { x: e.x, y: e.y }, 1, 38, undefined, 10)) {
            hit = true;
            const dir = b.vx >= 0 ? 1 : -1;
            ctx.dealChronoDamage(e.id, b.damage, dir * 110, -30, 0, false, 1.5, 0.85, 'CÁT THỜI GIAN');
            ctx.addEnergy(9);
            this.rings.push({ x: b.x, y: b.y, life: 0.24, maxLife: 0.24, radius: 52, color: 0x38bdf8 });
            break;
          }
        }
      }
      if (hit) {
        this.bolts.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    if (this.rewindRibbon) {
      this.rewindRibbon.life -= dt;
      if (this.rewindRibbon.life <= 0) this.rewindRibbon = null;
    }

    this.render(ctx);
  }

  private render(ctx: ChronosUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // 1. Q Time Stop serene gold-cyan stasis overlay & giant arcane clock face!
    if (this.timeStopTimer > 0) {
      const fade = Math.min(1, this.timeStopTimer * 2.2);
      const cx = ctx.playerX;
      const cy = ctx.groundY - 190;
      // Giant translucent celestial astrolabe clock dial in background
      g.circle(cx, cy, 276).stroke({ width: 2.0, color: 0xfde047, alpha: 0.24 * fade });
      g.circle(cx, cy, 260).stroke({ width: 4.5, color: 0xfbbf24, alpha: 0.36 * fade });
      g.circle(cx, cy, 225).stroke({ width: 2.2, color: 0x38bdf8, alpha: 0.42 * fade });
      g.circle(cx, cy, 178).stroke({ width: 1.5, color: 0xfef08a, alpha: 0.26 * fade });
      for (let h = 0; h < 12; h++) {
        const ang = (h / 12) * Math.PI * 2;
        const cardinal = h % 3 === 0;
        g.moveTo(cx + Math.cos(ang) * (cardinal ? 196 : 214), cy + Math.sin(ang) * (cardinal ? 196 : 214))
          .lineTo(cx + Math.cos(ang) * (cardinal ? 256 : 246), cy + Math.sin(ang) * (cardinal ? 256 : 246))
          .stroke({ width: cardinal ? 5 : 2.2, color: cardinal ? 0xfde047 : 0xfbbf24, alpha: (cardinal ? 0.52 : 0.4) * fade, cap: 'round' });
      }
      // Sweeping stasis crescent arcs
      for (let k = 0; k < 3; k++) {
        const a0 = ctx.clock * 0.25 + (k * Math.PI * 2) / 3;
        g.arc(cx, cy, 242, a0, a0 + 0.62)
          .stroke({ width: 3.2, color: 0x38bdf8, alpha: 0.38 * fade, cap: 'round' });
      }
      // Slowed clock hands sweeping across the 1.9s stasis window
      const handAng = -Math.PI * 0.5 + (CHRONOS_TIME_STOP_SECONDS - this.timeStopTimer) * 0.15;
      g.moveTo(cx, cy).lineTo(cx + Math.cos(handAng) * 190, cy + Math.sin(handAng) * 190)
        .stroke({ width: 5, color: 0xfef08a, alpha: 0.56 * fade, cap: 'round' });
      g.moveTo(cx, cy).lineTo(cx + Math.cos(handAng * 0.25) * 124, cy + Math.sin(handAng * 0.25) * 124)
        .stroke({ width: 6.5, color: 0x38bdf8, alpha: 0.58 * fade, cap: 'round' });
      g.circle(cx, cy, 9).fill({ color: 0xfde047, alpha: 0.58 * fade });
    }

    // 2. Passive 3.5s Time Ghost (Bóng Đồng Hồ) showing exact E Rewind destination!
    const past = this.getPastSnapshot();
    if (past) {
      const gx = past.x;
      const gy = past.y;
      const pulse = 0.72 + Math.sin(ctx.clock * 6) * 0.2;
      // Connecting faint temporal tether
      if (Math.hypot(gx - ctx.playerX, gy - ctx.playerY) > 45) {
        g.moveTo(ctx.playerX, ctx.playerY - 48)
          .lineTo(gx, gy - 48)
          .stroke({ width: 1.8, color: 0x38bdf8, alpha: 0.22 });
      }
      // Clock ring under Ghost
      g.ellipse(gx, gy - 4, 30, 10).stroke({ width: 2.2, color: 0xfbbf24, alpha: 0.62 * pulse });
      // Translucent silhouette & spinning mini clock halo
      g.circle(gx, gy - 78, 10).stroke({ width: 2, color: 0x38bdf8, alpha: 0.72 * pulse });
      g.moveTo(gx, gy - 68).lineTo(gx, gy - 32).stroke({ width: 4, color: 0x38bdf8, alpha: 0.48 * pulse, cap: 'round' });
      g.moveTo(gx, gy - 32).lineTo(gx - 12, gy - 4)
        .moveTo(gx, gy - 32).lineTo(gx + 12, gy - 4)
        .stroke({ width: 3.2, color: 0x38bdf8, alpha: 0.44 * pulse, cap: 'round' });
      g.circle(gx, gy - 52, 22).stroke({ width: 1.8, color: 0xfbbf24, alpha: 0.55 * pulse });
      const tickA = -ctx.clock * 3.2;
      g.moveTo(gx, gy - 52)
        .lineTo(gx + Math.cos(tickA) * 15, gy - 52 + Math.sin(tickA) * 15)
        .stroke({ width: 2.2, color: 0xfef08a, alpha: 0.85 });
    }

    // 3. Rewind Ribbon VFX
    if (this.rewindRibbon) {
      const a = this.rewindRibbon.life / 0.48;
      g.moveTo(this.rewindRibbon.x1, this.rewindRibbon.y1)
        .lineTo(this.rewindRibbon.x2, this.rewindRibbon.y2)
        .stroke({ width: 14 * a, color: 0x38bdf8, alpha: 0.5 * a, cap: 'round' });
      g.moveTo(this.rewindRibbon.x1, this.rewindRibbon.y1)
        .lineTo(this.rewindRibbon.x2, this.rewindRibbon.y2)
        .stroke({ width: 4.5 * a, color: 0xfef08a, alpha: 0.95 * a, cap: 'round' });
    }

    // 4. Stored Time Marks spinning around frozen enemies!
    for (const [enemyId, stored] of this.storedDamage) {
      if (stored <= 0) continue;
      const pos = this.enemyPosCache.get(enemyId);
      if (!pos) continue;
      const r = 34 + Math.min(24, stored * 0.12);
      g.circle(pos.x, pos.y - 48, r).stroke({ width: 2.8, color: 0xfbbf24, alpha: 0.88 });
      const a1 = ctx.clock * 4;
      g.moveTo(pos.x, pos.y - 48)
        .lineTo(pos.x + Math.cos(a1) * r * 0.8, pos.y - 48 + Math.sin(a1) * r * 0.8)
        .stroke({ width: 2.4, color: 0x38bdf8, alpha: 0.95 });
    }

    // 5. Flying Time Sand Bolts
    for (const b of this.bolts) {
      if (b.trail.length >= 2) {
        for (let t = 1; t < b.trail.length; t++) {
          const f = t / b.trail.length;
          g.moveTo(b.trail[t - 1].x, b.trail[t - 1].y)
            .lineTo(b.trail[t].x, b.trail[t].y)
            .stroke({ width: 8 * f, color: t % 2 === 0 ? 0xfbbf24 : 0x38bdf8, alpha: 0.72 * f, cap: 'round' });
        }
      }
      g.circle(b.x, b.y, 11).fill({ color: 0xfbbf24, alpha: 0.45 });
      g.circle(b.x, b.y, 5.5).fill({ color: 0xfef9c3, alpha: 0.98 });
    }

    // 6. Chrono Pulse Rings
    for (const r of this.rings) {
      const p = 1 - r.life / r.maxLife;
      const a = 1 - p;
      const rad = r.radius * (0.28 + 0.72 * p);
      g.circle(r.x, r.y, rad).stroke({ width: 6 * a, color: r.color, alpha: 0.82 * a });
    }
  }
}
