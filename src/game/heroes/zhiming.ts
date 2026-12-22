import { battleRandom } from '../features/duelRandom';
import { Container, Graphics, Text } from 'pixi.js';
import { Vec2 } from '../types';

import { DRAWN_ULTIMATE_RANGE_MULT } from './mujinkafu';

const MAX_WINE_STACKS = 4;
const WINE_DURATION = 5.0;
const MAX_FIRE_STACKS = 6;
const FIRE_DURATION = 6.0;
const FIRE_DMG_PER_STACK = 0.12; // +12% per stack -> max +72%!
const BOSS_MARK_SCALE = 0.7;
export const ZHIMING_Q_DRAW_DURATION = 2.0;
export const ZHIMING_Q_VISION_MULT = 1.45;
const MAX_DRAGON_PATH_LEN = 1800 * ZHIMING_Q_VISION_MULT;

export interface ZhiMingEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
}

export interface ZhiMingUpdateContext {
  hideQPath?: boolean;
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  handPos: Vec2;
  mouseWorld: Vec2;
  enemies: ZhiMingEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  dealZhiMingDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    guardBreak: boolean,
    tag?: string
  ) => void;
  applyBurnDot: (enemyId: number, durationSec: number, dps: number) => void;
  slowBoss: (enemyId: number, durationSec: number, slowFactor: number) => void;
  addEnergy: (amount: number) => void;
  onQDragonLaunched: () => void;
  addShake: (amount: number) => void;
  triggerScreenFlash: (color: number, alpha: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playDragonBreath: () => void;
  playWineIgnite: () => void;
  playDragonRoar: () => void;
}

interface WineState {
  stacks: number;
  timer: number;
  dotAcc: number;
}

interface FireState {
  stacks: number;
  timer: number;
}

interface FlameParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
}

interface GreatDragonFlight {
  active: boolean;
  path: Vec2[];
  cumLen: number[];
  totalLen: number;
  progress: number; // 0..1
  prevHeadDist: number;
  duration: number;
  styleBonus: number; // 0..0.35
  firstHitIds: Set<number>;
  touchCooldowns: Map<number, number>; // Multi-hit per enemy as dragon head sweeps/loops across!
}

export class ZhiMingController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly drawPrompt: Text;

  // Passive debuffs tracked per enemy
  private wineByEnemy = new Map<number, WineState>();
  private fireByEnemy = new Map<number, FireState>();
  private enemyPosCache = new Map<number, Vec2>();

  // Little Fire Dragon (Tiểu Long) undulating continuously around ZhiMing!
  private littleSegments: Vec2[] = [];
  private littleHead: Vec2 = { x: 2500, y: 500 };
  private littleDartTimer = 0;
  private littleDartTarget: Vec2 | null = null;

  // Skill E: Shoulder Little Dragon Flame Breath (Normal 1.1s OR Drunken Wine-Flared 1.38s!)
  public breathTimer = 0;
  public breathEmpowered = false;
  private breathTickAcc = 0;
  private breathAngle = 0;

  // Air E: Mid-Air Wine Drink -> Drunken Sword (5.5s) -> Ground E flares giant fire OR Hangover Slow (3.2s)!
  public drunkTimer = 0;
  public hangoverTimer = 0;

  // Skill Q Phase 1: Múa Đường Rồng (2.0s freehand sinuous path drawing)
  public drawingQ = false;
  public drawTimer = 0;
  public drawPath: Vec2[] = [];
  public drawLength = 0;
  public drawStyleBonus = 0;
  private isMouseDrawing = false;

  // Skill Q Phase 2: Cự Long Lửa surging along exact drawn path!
  public greatDragon: GreatDragonFlight = {
    active: false,
    path: [],
    cumLen: [],
    totalLen: 0,
    progress: 0,
    prevHeadDist: 0,
    duration: 0.92,
    styleBonus: 0,
    firstHitIds: new Set(),
    touchCooldowns: new Map(),
  };

  private particles: FlameParticle[] = [];

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
    this.drawPrompt = new Text({
      text: '',
      style: {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: 15,
        fontWeight: '700',
        fill: '#fef08a',
        stroke: { color: '#1c0904', width: 4 },
        letterSpacing: 1,
      },
    });
    this.drawPrompt.anchor.set(0.5, 1);
    this.drawPrompt.visible = false;
    this.container.addChild(this.drawPrompt);
  }

  public reset(playerX = 2500, playerY = 560): void {
    this.wineByEnemy.clear();
    this.fireByEnemy.clear();
    this.enemyPosCache.clear();
    this.littleHead = { x: playerX - 36, y: playerY - 72 };
    this.littleSegments = Array.from({ length: 12 }, (_, i) => ({
      x: playerX - 36 - i * 8,
      y: playerY - 72 + Math.sin(i * 0.5) * 6,
    }));
    this.littleDartTimer = 0;
    this.littleDartTarget = null;
    this.breathTimer = 0;
    this.breathEmpowered = false;
    this.breathTickAcc = 0;
    this.drunkTimer = 0;
    this.hangoverTimer = 0;
    this.drawingQ = false;
    this.drawTimer = 0;
    this.drawPath = [];
    this.drawLength = 0;
    this.drawStyleBonus = 0;
    this.isMouseDrawing = false;
    this.greatDragon.active = false;
    this.greatDragon.prevHeadDist = 0;
    this.greatDragon.path = [];
    this.greatDragon.firstHitIds.clear();
    this.greatDragon.touchCooldowns.clear();
    this.particles = [];
    this.drawPrompt.visible = false;
    this.gfx.clear();
  }

  public getWineTargetCount(): number {
    return this.wineByEnemy.size;
  }

  public getFireTargetCount(): number {
    return this.fireByEnemy.size;
  }

  public getMaxFireStacks(): number {
    let best = 0;
    for (const f of this.fireByEnemy.values()) {
      if (f.stacks > best) best = f.stacks;
    }
    return best;
  }

  public isDrunk(): boolean {
    return this.drunkTimer > 0;
  }

  public getPvpBreathAngle(): number {
    return this.breathAngle;
  }

  public getPvpLittleDragonPts(): number[] {
    if (this.littleSegments.length < 2) return [];
    const pts: number[] = [];
    for (let i = 0; i < this.littleSegments.length; i += 2) {
      pts.push(Math.round(this.littleSegments[i].x), Math.round(this.littleSegments[i].y));
    }
    return pts;
  }

  public isHangover(): boolean {
    return this.hangoverTimer > 0;
  }

  /** While Drunk (after Air E wine drink): +28% Attack Speed for fierce Drunken Sword combos! */
  public getAttackSpeedMult(): number {
    return this.drunkTimer > 0 ? 1.28 : 1.0;
  }

  /** While Drunk: +22% Sword Damage! */
  public getSwordDamageMult(): number {
    return this.drunkTimer > 0 ? 1.22 : 1.0;
  }

  /** If Drunk expires without casting Ground E Wine-Flared Fire: -30% Move Speed Hangover for 3.2s! */
  public getMoveSpeedMult(): number {
    return this.hangoverTimer > 0 ? 0.7 : 1.0;
  }

  /** Passive: +12% DMG per Hỏa Đạo stack (up to +72% on regular; Boss applies bossMarkScale = 0.7)! */
  public getFireDaoDamageMultiplier(enemyId: number, isBoss: boolean): number {
    const f = this.fireByEnemy.get(enemyId);
    if (!f || f.stacks <= 0) return 1.0;
    return 1 + f.stacks * FIRE_DMG_PER_STACK * (isBoss ? BOSS_MARK_SCALE : 1.0);
  }

  /** Basic Attack Sword Hit: Applies Rượu Độc (Tửu Độc — 5s, max 4 stacks); Hit 4 commands Tiểu Long ember bite! */
  public onSwordHit(enemy: ZhiMingEnemyTarget, comboStep: number, ctx: ZhiMingUpdateContext): void {
    const prev = this.wineByEnemy.get(enemy.id);
    const nextStacks = Math.min(MAX_WINE_STACKS, (prev?.stacks ?? 0) + 1);
    this.wineByEnemy.set(enemy.id, {
      stacks: nextStacks,
      timer: WINE_DURATION,
      dotAcc: prev?.dotAcc ?? 0.45,
    });

    // Emerald wine-splash particles
    for (let k = 0; k < 4; k++) {
      this.particles.push({
        x: enemy.x + (battleRandom() - 0.5) * 26,
        y: enemy.y - 48 + (battleRandom() - 0.5) * 26,
        vx: (battleRandom() - 0.5) * 160,
        vy: -50 - battleRandom() * 90,
        life: 0.32,
        maxLife: 0.32,
        radius: 6,
        color: 0x10b981,
      });
    }

    // Hit 4 commands Tiểu Long to dart out & bite with Fire Dao!
    if (comboStep >= 4) {
      this.commandLittleDragonBite(enemy, ctx);
    }
  }

  private commandLittleDragonBite(enemy: ZhiMingEnemyTarget, ctx: ZhiMingUpdateContext): void {
    this.littleDartTimer = 0.34;
    this.littleDartTarget = { x: enemy.x, y: enemy.y - 54 };
    const biteDmg = Math.round(18 * ctx.damageMult * this.getFireDaoDamageMultiplier(enemy.id, enemy.isBoss));
    ctx.dealZhiMingDamage(enemy.id, biteDmg, 0, -45, 0, false, false, 'TIỂU LONG CẮN!');
    this.applyFireDao(enemy, 1, ctx);
  }

  /** Apply Hỏa Đạo stack(s); if enemy has Rượu Độc, trigger TỬU HỎA BỘC PHÁ (+1 Hỏa Đạo, AoE explosion & +6 NL)! */
  public applyFireDao(enemy: ZhiMingEnemyTarget, addStacks: number, ctx: ZhiMingUpdateContext): void {
    const prevFire = this.fireByEnemy.get(enemy.id);
    let nextFire = Math.min(MAX_FIRE_STACKS, (prevFire?.stacks ?? 0) + addStacks);

    const wine = this.wineByEnemy.get(enemy.id);
    if (wine && wine.stacks > 0) {
      // TỬU HỎA BỘC PHÁ (7★ Reaction!)
      const consumedWine = wine.stacks;
      this.wineByEnemy.delete(enemy.id);
      nextFire = Math.min(MAX_FIRE_STACKS, nextFire + 1);
      this.fireByEnemy.set(enemy.id, { stacks: nextFire, timer: FIRE_DURATION });

      const bossMult = enemy.isBoss ? BOSS_MARK_SCALE : 1.0;
      const fireBonus = this.getFireDaoDamageMultiplier(enemy.id, enemy.isBoss);
      const burstDmg = Math.round((22 + consumedWine * 13) * bossMult * fireBonus * ctx.damageMult);
      const blastR = 148 * Math.max(1, ctx.vfxScale * 0.92);

      ctx.addEnergy(6);
      ctx.playWineIgnite();
      ctx.addShake(11);
      ctx.spawnAuraRing(enemy.x, enemy.y - 48, 0x10b981, blastR);
      ctx.spawnAuraRing(enemy.x, enemy.y - 48, 0xfacc15, blastR * 0.72);
      ctx.spawnFloatingText(
        enemy.x,
        enemy.y - 122,
        `TỬU HỎA BỘC PHÁ! (${consumedWine} RƯỢU • +6 NL)`,
        0xfef08a,
        18
      );
      ctx.pushEvent(`PHẢN ỨNG TỬU HỎA — BÙNG NỔ ${consumedWine} TẦNG RƯỢU ĐỘC (+1 HỎA ĐẠO • +6 NL)!`);

      // Little dragon darts to celebrate reaction!
      this.littleDartTimer = 0.3;
      this.littleDartTarget = { x: enemy.x, y: enemy.y - 54 };

      for (const other of ctx.enemies) {
        if (other.state === 'death') continue;
        if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= blastR) {
          ctx.dealZhiMingDamage(other.id, burstDmg, 0, -90, 0, true, false, 'TỬU HỎA!');
          ctx.applyBurnDot(other.id, 3.5, Math.round(10 * ctx.damageMult));
        }
      }
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2;
        this.particles.push({
          x: enemy.x,
          y: enemy.y - 48,
          vx: Math.cos(ang) * (160 + battleRandom() * 140),
          vy: Math.sin(ang) * (120 + battleRandom() * 110) - 50,
          life: 0.42,
          maxLife: 0.42,
          radius: 9,
          color: k % 2 === 0 ? 0xf97316 : 0x10b981,
        });
      }
      return;
    }

    this.fireByEnemy.set(enemy.id, { stacks: nextFire, timer: FIRE_DURATION });
  }

  /** Air E: Drink Wine mid-air -> Drunken Sword (5.5s: +28% AtkSpd, +22% DMG; Ground E flares GIANT fire, else 3.2s Hangover Slow!) */
  public startAirDrinkE(ctx: ZhiMingUpdateContext): void {
    this.drunkTimer = 5.5;
    this.hangoverTimer = 0;
    ctx.addEnergy(8);
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 58, 0x10b981, 95);
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 58, 0xfacc15, 68);
    ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 118, 'TÚY KIẾM! (+28% TỐC ĐÁNH • BẤM E ĐẤT BÙNG LỬA!)', 0x34d399, 18);
    ctx.pushEvent('AIR E: UỐNG RƯỢU — CHÉM HĂNG TÚY KIẾM 5.5s (BẤM E TRÊN ĐẤT ĐỂ THỔI BÙNG LỬA LỚN!)');
    for (let k = 0; k < 10; k++) {
      this.particles.push({
        x: ctx.playerX + (battleRandom() - 0.5) * 32,
        y: ctx.playerY - 68 + (battleRandom() - 0.5) * 24,
        vx: (battleRandom() - 0.5) * 140,
        vy: -60 - battleRandom() * 90,
        life: 0.45,
        maxLife: 0.45,
        radius: 7,
        color: k % 2 === 0 ? 0x10b981 : 0xfef08a,
      });
    }
  }

  /**
   * Ground E: Little Dragon perches on ZhiMing's shoulder & breathes Dragon Flame toward cursor!
   * COMBO: If ZhiMing is Drunk (from Air E), sprays wine into Little Dragon's fire -> GIANT WINE-FLARED INFERNO (+45% range, 1.7x width, +65% DMG) & clears Hangover risk!
   */
  public startBreathE(ctx: ZhiMingUpdateContext): { empowered: boolean; duration: number } {
    const empowered = this.drunkTimer > 0;
    if (empowered) {
      this.drunkTimer = 0; // Consumed wine cleanly -> no hangover slow!
      this.hangoverTimer = 0;
    }
    this.breathEmpowered = empowered;
    this.breathTimer = empowered ? 1.38 : 1.1;
    this.breathTickAcc = 0.04;
    const shoulderX = ctx.playerX - ctx.playerFacing * 8;
    const shoulderY = ctx.playerY - 72;
    this.breathAngle = Math.atan2(
      ctx.mouseWorld.y - shoulderY,
      Math.abs(ctx.mouseWorld.x - shoulderX) < 10 ? ctx.playerFacing * 100 : ctx.mouseWorld.x - shoulderX
    );
    if (empowered) {
      ctx.playDragonRoar();
      ctx.addShake(16);
      ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 62, 0xf97316, 155);
      ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 62, 0x10b981, 118);
      ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 134, 'TỬU HỎA BÙNG CHÁY! (+65% ST • LỬA CỰC ĐẠI!)', 0xfef08a, 21);
      ctx.pushEvent('COMBO TỬU HỎA — ZHIMING PHUN RƯỢU VÀO LỬA TIỂU LONG THỔI BÙNG CỰC LỚN!');
    } else {
      ctx.playDragonBreath();
      ctx.pushEvent('E: TIỂU LONG ĐẬU VAI PHUN LỬA ĐẠO — CHỒNG HỎA ĐẠO & KÍCH NỔ TỬU HỎA!');
    }
    return { empowered, duration: this.breathTimer };
  }

  /** Q Phase 1: Múa Đường Rồng (2.0s slow-mo freehand dragon path drawing!) */
  public startDrawQ(ctx: ZhiMingUpdateContext): void {
    this.drawingQ = true;
    this.drawTimer = ZHIMING_Q_DRAW_DURATION;
    this.drawPath = [];
    this.drawLength = 0;
    this.drawStyleBonus = 0;
    this.isMouseDrawing = false;
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 52, 0xfacc15, 165);
    ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 134, 'MÚA ĐƯỜNG RỒNG (2.0s) — KÉO CHUỘT!', 0xfef08a, 22);
    ctx.pushEvent('Q PHA 1: MÚA ĐƯỜNG RỒNG — KÉO CHUỘT VẼ ĐƯỜNG RỒNG (BẤM R/RMB PHÓNG NGAY)!');
  }

  public onPointerDownQ(worldPt: Vec2): void {
    if (!this.drawingQ) return;
    this.isMouseDrawing = true;
    this.drawPath = [{ x: worldPt.x, y: worldPt.y }];
    this.drawLength = 0;
  }

  public onPointerMoveQ(worldPt: Vec2): void {
    if (!this.drawingQ || !this.isMouseDrawing) return;
    if (this.drawPath.length === 0) {
      this.drawPath.push({ x: worldPt.x, y: worldPt.y });
      return;
    }
    const last = this.drawPath[this.drawPath.length - 1];
    const dist = Math.hypot(worldPt.x - last.x, worldPt.y - last.y);
    if (dist < 14) return;
    const step = Math.min(dist, MAX_DRAGON_PATH_LEN - this.drawLength);
    if (step <= 0) return;
    this.drawPath.push({ x: last.x + (worldPt.x - last.x) * step / dist, y: last.y + (worldPt.y - last.y) * step / dist });
    this.drawLength += step;
  }

  public onPointerUpQ(): void {
    this.isMouseDrawing = false;
  }

  /** Compute sinuous curve & multi-enemy sweep bonus (up to +35%) */
  private computePathStyleBonus(path: Vec2[], enemies: ZhiMingEnemyTarget[]): number {
    if (path.length < 4) return 0;
    let totalTurn = 0;
    for (let i = 2; i < path.length; i++) {
      const a1 = Math.atan2(path[i - 1].y - path[i - 2].y, path[i - 1].x - path[i - 2].x);
      const a2 = Math.atan2(path[i].y - path[i - 1].y, path[i].x - path[i - 1].x);
      let d = a2 - a1;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      totalTurn += Math.abs(d);
    }
    const curveScore = Math.min(0.2, totalTurn * 0.032);
    let covered = 0;
    for (const e of enemies) {
      if (e.state === 'death') continue;
      for (let i = 0; i < path.length; i += 2) {
        if (Math.hypot(e.x - path[i].x, e.y - 48 - path[i].y) <= 135) {
          covered++;
          break;
        }
      }
    }
    const enemyScore = Math.min(0.15, covered * 0.05);
    return Math.min(0.35, curveScore + enemyScore);
  }

  /** Generate a gorgeous S-curve Dragon Path automatically (used in Lobby Preview or if player didn't drag!) */
  public buildAutoSCurvePath(playerX: number, playerFacing: 1 | -1, groundY: number): Vec2[] {
    const pts: Vec2[] = [];
    const steps = 26;
    const startX = playerX - playerFacing * 110;
    const span = 860 * ZHIMING_Q_VISION_MULT * playerFacing;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = startX + span * t;
      const y = groundY - 95 - Math.sin(t * Math.PI * 2.4) * 115 - Math.sin(t * Math.PI) * 55;
      pts.push({ x, y });
    }
    return pts;
  }

  /** Q Phase 2: Launch Colossal Fire Dragon along exact drawn path! */
  public finalizeDrawQ(ctx: ZhiMingUpdateContext, forceAutoCurve = false): void {
    if (!this.drawingQ && !forceAutoCurve) return;
    this.drawingQ = false;
    this.isMouseDrawing = false;
    this.drawPrompt.visible = false;

    const finalPath =
      forceAutoCurve || this.drawPath.length < 4 || this.drawLength < 110
        ? this.buildAutoSCurvePath(ctx.playerX, ctx.playerFacing, ctx.groundY)
        : [...this.drawPath];

    const cumLen: number[] = [0];
    let total = 0;
    for (let i = 1; i < finalPath.length; i++) {
      total += Math.hypot(finalPath[i].x - finalPath[i - 1].x, finalPath[i].y - finalPath[i - 1].y);
      cumLen.push(total);
    }

    const styleBonus = this.computePathStyleBonus(finalPath, ctx.enemies);
    this.drawStyleBonus = styleBonus;

    this.greatDragon = {
      active: true,
      path: finalPath,
      cumLen,
      totalLen: Math.max(1, total),
      progress: 0,
      prevHeadDist: 0,
      duration: 0.96,
      styleBonus,
      firstHitIds: new Set(),
      touchCooldowns: new Map(),
    };

    ctx.onQDragonLaunched();
    ctx.playDragonRoar();
    ctx.triggerScreenFlash(0xf97316, 0.34);
    ctx.addShake(28);
    ctx.spawnFloatingText(
      ctx.playerX,
      ctx.playerY - 144,
      `CỰ LONG LỬA CỬU THIÊN! (+${Math.round(styleBonus * 100)}% UY LỰC)`,
      0xfef08a,
      24
    );
    ctx.pushEvent(
      `Q PHA 2: TRIỆU HỒI CỰ LONG LỬA (+${Math.round(styleBonus * 100)}% UY LỰC) — ÁP 6 HỎA ĐẠO & CHOÁNG 1.4s!`
    );
  }

  private samplePathAt(path: Vec2[], cumLen: number[], dist: number): { x: number; y: number; ang: number } {
    if (path.length === 0) return { x: 0, y: 0, ang: 0 };
    if (path.length === 1 || dist <= 0) {
      const ang = path.length > 1 ? Math.atan2(path[1].y - path[0].y, path[1].x - path[0].x) : 0;
      return { x: path[0].x, y: path[0].y, ang };
    }
    const maxLen = cumLen[cumLen.length - 1];
    if (dist >= maxLen) {
      const n = path.length;
      const ang = Math.atan2(path[n - 1].y - path[n - 2].y, path[n - 1].x - path[n - 2].x);
      return { x: path[n - 1].x, y: path[n - 1].y, ang };
    }
    let idx = 1;
    while (idx < cumLen.length - 1 && cumLen[idx] < dist) idx++;
    const segLen = Math.max(0.001, cumLen[idx] - cumLen[idx - 1]);
    const t = (dist - cumLen[idx - 1]) / segLen;
    const p0 = path[idx - 1];
    const p1 = path[idx];
    return {
      x: p0.x + (p1.x - p0.x) * t,
      y: p0.y + (p1.y - p0.y) * t,
      ang: Math.atan2(p1.y - p0.y, p1.x - p0.x),
    };
  }

  public update(dt: number, rawDt: number, ctx: ZhiMingUpdateContext): void {
    // Cache live enemy positions
    this.enemyPosCache.clear();
    for (const e of ctx.enemies) {
      if (e.state !== 'death') this.enemyPosCache.set(e.id, { x: e.x, y: e.y });
    }

    // 1. Tick Rượu Độc (Tửu Độc light poison DoT) & Hỏa Đạo stacks
    for (const [enemyId, w] of this.wineByEnemy) {
      w.timer -= dt;
      w.dotAcc -= dt;
      if (w.dotAcc <= 0) {
        w.dotAcc = 0.55;
        const target = ctx.enemies.find((e) => e.id === enemyId && e.state !== 'death');
        if (target) {
          const tickDmg = Math.max(1, Math.round(w.stacks * 3.5 * ctx.damageMult));
          ctx.dealZhiMingDamage(target.id, tickDmg, 0, 0, 0, false, false, 'TỬU ĐỘC');
        }
      }
      if (w.timer <= 0) this.wineByEnemy.delete(enemyId);
    }

    for (const [enemyId, f] of this.fireByEnemy) {
      f.timer -= dt;
      if (f.timer <= 0) this.fireByEnemy.delete(enemyId);
    }

    // 1b. Tick Drunk & Hangover Timers (If Drunk expires without Ground E -> Hangover -30% MoveSpeed for 3.2s!)
    if (this.drunkTimer > 0) {
      this.drunkTimer -= dt;
      if (battleRandom() < dt * 7) {
        this.particles.push({
          x: ctx.playerX + (battleRandom() - 0.5) * 28,
          y: ctx.playerY - 68 + (battleRandom() - 0.5) * 24,
          vx: (battleRandom() - 0.5) * 35,
          vy: -38 - battleRandom() * 30,
          life: 0.4,
          maxLife: 0.4,
          radius: 5,
          color: 0x10b981,
        });
      }
      if (this.drunkTimer <= 0) {
        this.drunkTimer = 0;
        this.hangoverTimer = 3.2;
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 120, 'NGẤM RƯỢU! (-30% TỐC CHẠY 3.2s)', 0xa855f7, 19);
        ctx.pushEvent('KHÔNG KỊP THỔI LỬA — NGẤM RƯỢU BỊ LÀM CHẬM 30% TRONG 3.2s!');
      }
    } else if (this.hangoverTimer > 0) {
      this.hangoverTimer = Math.max(0, this.hangoverTimer - dt);
    }

    // 2. Update Little Fire Dragon (Tiểu Long):
    //    - During E Breath: PERCHES right on ZhiMing's shoulder facing the aim angle to blow Dragon Flame!
    //    - Otherwise: smoothly coils & orbits around ZhiMing (or darts to bite on Hit 4 / Tửu Hỏa)!
    if (this.littleSegments.length === 0) {
      this.reset(ctx.playerX, ctx.playerY);
    }
    if (this.breathTimer > 0) {
      const shoulderX = ctx.playerX - ctx.playerFacing * 8;
      const shoulderY = ctx.playerY - 72;
      const aimX = Math.cos(this.breathAngle);
      const aimY = Math.sin(this.breathAngle);
      const headX = shoulderX + aimX * 14;
      const headY = shoulderY + aimY * 14;
      this.littleHead.x += (headX - this.littleHead.x) * Math.min(1, dt * 24);
      this.littleHead.y += (headY - this.littleHead.y) * Math.min(1, dt * 24);
      this.littleSegments[0] = { x: this.littleHead.x, y: this.littleHead.y };
      // Coil Little Dragon body gracefully around ZhiMing's shoulder & back!
      for (let i = 1; i < this.littleSegments.length; i++) {
        const curlAngle = i * 0.42;
        const targetSegX = shoulderX - aimX * (i * 5.2) - ctx.playerFacing * Math.sin(curlAngle) * 12;
        const targetSegY = shoulderY + i * 3.8 + Math.cos(ctx.clock * 14 + i * 0.6) * 2.5;
        this.littleSegments[i].x += (targetSegX - this.littleSegments[i].x) * Math.min(1, dt * 20);
        this.littleSegments[i].y += (targetSegY - this.littleSegments[i].y) * Math.min(1, dt * 20);
      }
    } else {
      let targetX = ctx.playerX + Math.cos(ctx.clock * 2.6) * 58;
      let targetY = ctx.playerY - 78 + Math.sin(ctx.clock * 5.2) * 22;
      if (this.littleDartTimer > 0 && this.littleDartTarget) {
        this.littleDartTimer = Math.max(0, this.littleDartTimer - dt);
        targetX = this.littleDartTarget.x;
        targetY = this.littleDartTarget.y;
      }
      this.littleHead.x += (targetX - this.littleHead.x) * Math.min(1, dt * 11);
      this.littleHead.y += (targetY - this.littleHead.y) * Math.min(1, dt * 11);
      this.littleSegments[0] = { x: this.littleHead.x, y: this.littleHead.y };
      for (let i = 1; i < this.littleSegments.length; i++) {
        const prev = this.littleSegments[i - 1];
        const cur = this.littleSegments[i];
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const dist = Math.hypot(dx, dy) || 1;
        const segSpacing = 7.5;
        cur.x = prev.x + (dx / dist) * segSpacing;
        cur.y = prev.y + (dy / dist) * segSpacing + Math.sin(ctx.clock * 12 + i * 0.7) * 0.8;
      }
    }

    // 3. Update Skill E: Shoulder Little Dragon Flame Breath (+ Drunken Wine-Flared Giant Inferno!)
    if (this.breathTimer > 0) {
      this.breathTimer = Math.max(0, this.breathTimer - dt);
      const emp = this.breathEmpowered;
      // Fire originates directly from Little Dragon perched on ZhiMing's shoulder!
      const ox = this.littleHead.x;
      const oy = this.littleHead.y;
      const desiredAng = Math.atan2(
        ctx.mouseWorld.y - oy,
        Math.abs(ctx.mouseWorld.x - ox) < 10 ? ctx.playerFacing * 100 : ctx.mouseWorld.x - ox
      );
      this.breathAngle = desiredAng;

      // Continuous roaring flame stream from Little Dragon's mouth (+ emerald wine mist from ZhiMing's mouth if Drunk!)
      const pCount = emp ? 6 : 3;
      const spreadMax = emp ? 0.56 : 0.34;
      for (let p = 0; p < pCount; p++) {
        const spread = (battleRandom() - 0.5) * spreadMax;
        const spd = (emp ? 840 : 620) + battleRandom() * (emp ? 340 : 260);
        const a = this.breathAngle + spread;
        this.particles.push({
          x: ox + Math.cos(a) * 14,
          y: oy + Math.sin(a) * 14,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: (emp ? 0.44 : 0.34) + battleRandom() * 0.14,
          maxLife: emp ? 0.58 : 0.46,
          radius: (emp ? 16 : 10) + battleRandom() * (emp ? 13 : 8),
          color: emp
            ? p === 0
              ? 0x34d399
              : p <= 2
              ? 0xfef08a
              : p <= 4
              ? 0xf97316
              : 0xdc2626
            : p === 0
            ? 0xfef08a
            : p === 1
            ? 0xf97316
            : 0xdc2626,
        });
      }
      if (emp) {
        // Wine spray jet from ZhiMing's mouth igniting into the Little Dragon's flame!
        const mouthX = ctx.playerX + ctx.playerFacing * 8;
        const mouthY = ctx.playerY - 78;
        this.particles.push({
          x: mouthX,
          y: mouthY,
          vx: Math.cos(this.breathAngle) * 520,
          vy: Math.sin(this.breathAngle) * 520,
          life: 0.18,
          maxLife: 0.18,
          radius: 8,
          color: 0x10b981,
        });
      }

      this.breathTickAcc -= dt;
      if (this.breathTickAcc <= 0) {
        this.breathTickAcc = emp ? 0.19 : 0.21;
        const coneLen = (emp ? 530 : 365) * Math.max(1, ctx.vfxScale * 0.94);
        const dirX = Math.cos(this.breathAngle);
        const dirY = Math.sin(this.breathAngle);
        if (emp) ctx.addShake(5);
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          const ex = e.x - ox;
          const ey = e.y - 48 - oy;
          const proj = ex * dirX + ey * dirY;
          if (proj < -20 || proj > coneLen) continue;
          const perp = Math.abs(-ex * dirY + ey * dirX);
          const coneHalfW = (emp ? 78 : 46) + (proj / coneLen) * (emp ? 148 : 86);
          if (perp <= coneHalfW) {
            const mult = this.getFireDaoDamageMultiplier(e.id, e.isBoss);
            const baseTick = emp ? 23 : 14;
            const tickDmg = Math.round(baseTick * mult * ctx.damageMult);
            ctx.dealZhiMingDamage(
              e.id,
              tickDmg,
              dirX * (emp ? 165 : 95),
              emp ? -45 : -20,
              0,
              emp,
              false,
              emp ? 'TỬU HỎA BÙNG!' : 'LỬA TIỂU LONG'
            );
            this.applyFireDao(e, emp ? 2 : 1, ctx);
            ctx.addEnergy(emp ? 4 : 3);
          }
        }
      }
      if (this.breathTimer <= 0) {
        this.breathEmpowered = false;
      }
    }

    // 4. Update Q Phase 1: Múa Đường Rồng (uses real time rawDt!)
    if (this.drawingQ) {
      this.drawTimer -= rawDt;
      this.drawStyleBonus = this.computePathStyleBonus(this.drawPath, ctx.enemies);
      if (this.drawTimer <= 0) {
        this.finalizeDrawQ(ctx, false);
      }
    }

    // 5. Update Q Phase 2: Colossal Fire Dragon surging along exact drawn path!
    if (this.greatDragon.active) {
      const gd = this.greatDragon;
      gd.progress += dt / gd.duration;
      const headDist = Math.min(gd.totalLen, gd.progress * gd.totalLen * 1.18);
      const head = this.samplePathAt(gd.path, gd.cumLen, headDist);

      // Emit roaring embers along dragon head
      for (let k = 0; k < 2; k++) {
        this.particles.push({
          x: head.x + (battleRandom() - 0.5) * 44,
          y: head.y + (battleRandom() - 0.5) * 44,
          vx: (battleRandom() - 0.5) * 180,
          vy: -40 - battleRandom() * 140,
          life: 0.42,
          maxLife: 0.42,
          radius: 13,
          color: k === 0 ? 0xfacc15 : 0xf97316,
        });
      }

      // Tick per-enemy touch cooldowns so dragon head deals CONTINUOUS MULTI-TOUCH damage whenever it sweeps or loops over enemies!
      for (const [id, cd] of gd.touchCooldowns) {
        if (cd - dt <= 0) gd.touchCooldowns.delete(id);
        else gd.touchCooldowns.set(id, cd - dt);
      }

      // Swept collision along dragon head trajectory -> hits EVERY enemy touched, MULTIPLE TIMES on loops/coils!
      const hitRad = 158 * Math.max(1, ctx.vfxScale * 0.94);
      const sweepStart = Math.max(0, gd.prevHeadDist - 45);
      const sweepSamples: Array<{ x: number; y: number; ang: number }> = [];
      for (let d = sweepStart; d <= headDist; d += 26) {
        sweepSamples.push(this.samplePathAt(gd.path, gd.cumLen, d));
      }
      sweepSamples.push(head);
      gd.prevHeadDist = headDist;

      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if ((gd.touchCooldowns.get(e.id) ?? 0) > 0) continue;
        let matchedSample: { x: number; y: number; ang: number } | null = null;
        for (const sp of sweepSamples) {
          if (
            Math.hypot(e.x - sp.x, e.y - 48 - sp.y) <= hitRad ||
            Math.hypot(e.x - sp.x, e.y - 22 - sp.y) <= hitRad * 0.92
          ) {
            matchedSample = sp;
            break;
          }
        }
        if (matchedSample) {
          const isFirst = !gd.firstHitIds.has(e.id);
          gd.firstHitIds.add(e.id);
          gd.touchCooldowns.set(e.id, 0.16); // Multi-touch every 0.16s while head sweeps/loops over enemy!

          // Apply Hỏa Đạo (max 6 on first touch, refresh on repeat touches!) & detonate any Rượu Độc!
          this.applyFireDao(e, isFirst ? MAX_FIRE_STACKS : 2, ctx);
          const fireMult = this.getFireDaoDamageMultiplier(e.id, e.isBoss);
          const baseDragonDmg = (isFirst ? 54 : 34) * (1 + gd.styleBonus);
          const finalDmg = Math.round(baseDragonDmg * fireMult * ctx.damageMult);
          const dir = Math.cos(matchedSample.ang) >= 0 ? 1 : -1;
          ctx.dealZhiMingDamage(
            e.id,
            finalDmg,
            dir * (e.isBoss ? 90 : isFirst ? 220 : 120),
            e.isBoss ? -35 : isFirst ? -145 : -65,
            isFirst && !e.isBoss ? 1.4 : 0,
            true,
            isFirst,
            isFirst ? 'CỰ LONG CỬU THIÊN!' : 'LONG TRẢM LIÊN HỒI!'
          );
          ctx.applyBurnDot(e.id, 5.5, Math.round(18 * ctx.damageMult));
          if (e.isBoss && isFirst) {
            ctx.slowBoss(e.id, 2.5, 0.75);
          }
          ctx.spawnAuraRing(e.x, e.y - 48, isFirst ? 0xfacc15 : 0xf97316, isFirst ? 160 : 115);
          ctx.addShake(isFirst ? 18 : 11);
        }
      }

      if (gd.progress >= 1.12) {
        gd.active = false;
      }
    }

    // 6. Update Flame Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: ZhiMingUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // 1. Enemy Rượu Độc (emerald bubbles) & Hỏa Đạo (crimson-gold flame marks)
    for (const [id, pos] of this.enemyPosCache) {
      const wine = this.wineByEnemy.get(id);
      const fire = this.fireByEnemy.get(id);
      if (wine && wine.stacks > 0) {
        for (let k = 0; k < wine.stacks; k++) {
          const ang = ctx.clock * 4 + (k * Math.PI * 2) / wine.stacks;
          const bx = pos.x + Math.cos(ang) * 28;
          const by = pos.y - 54 + Math.sin(ang) * 14;
          g.circle(bx, by, 5.2).fill({ color: 0x10b981, alpha: 0.86 });
          g.circle(bx, by, 2.2).fill({ color: 0xa7f3d0, alpha: 0.98 });
        }
      }
      if (fire && fire.stacks > 0) {
        const ringR = 24 + fire.stacks * 3.5;
        g.ellipse(pos.x, pos.y - 6, ringR, 9).stroke({ width: 2.4, color: 0xf97316, alpha: 0.78 });
        for (let k = 0; k < fire.stacks; k++) {
          const fx = pos.x + (k - (fire.stacks - 1) * 0.5) * 11;
          const fy = pos.y - 102 - Math.sin(ctx.clock * 14 + k) * 3;
          g.circle(fx, fy, 4.2).fill({ color: 0xfacc15, alpha: 0.95 });
        }
      }
    }

    // 2. Little Fire Dragon (Tiểu Long) — Smooth Multi-Segment Serpentine Dragon!
    if (this.littleSegments.length >= 2) {
      // Glowing tail-to-neck sinuous spine
      for (let i = this.littleSegments.length - 1; i >= 1; i--) {
        const p0 = this.littleSegments[i];
        const p1 = this.littleSegments[i - 1];
        const frac = 1 - i / this.littleSegments.length;
        const w = 3 + frac * 7.5;
        g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: w + 4, color: 0xf97316, alpha: 0.45, cap: 'round' });
        g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: w, color: i % 2 === 0 ? 0xfacc15 : 0xfb923c, alpha: 0.95, cap: 'round' });
      }
      // Little Dragon Head + Mini Horns + Whiskers
      const h = this.littleSegments[0];
      const neck = this.littleSegments[1];
      const ang = Math.atan2(h.y - neck.y, h.x - neck.x);
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const nx = -dy;
      const ny = dx;
      g.circle(h.x, h.y, 7.2).fill({ color: 0xf97316, alpha: 0.96 });
      g.circle(h.x + dx * 3, h.y + dy * 3, 4.2).fill({ color: 0xfef08a, alpha: 0.98 });
      // Mini dragon horns
      g.moveTo(h.x - dx * 2 + nx * 4, h.y - dy * 2 + ny * 4)
        .lineTo(h.x - dx * 10 + nx * 9, h.y - dy * 10 + ny * 9)
        .moveTo(h.x - dx * 2 - nx * 4, h.y - dy * 2 - ny * 4)
        .lineTo(h.x - dx * 10 - nx * 9, h.y - dy * 10 - ny * 9)
        .stroke({ width: 2.2, color: 0xfef08a, alpha: 0.95, cap: 'round' });
    }

    // 3. Flame & Wine Particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      g.circle(p.x, p.y, p.radius * (0.45 + 0.55 * a)).fill({ color: p.color, alpha: 0.72 * a });
    }

    // 4. Q Phase 1 — Drawn Dragon Path Preview!
    if (this.drawingQ && !ctx.hideQPath) {
      this.drawPrompt.text = `MÚA ĐƯỜNG RỒNG (${this.drawTimer.toFixed(1)}s) • UY LỰC +${Math.round(this.drawStyleBonus * 100)}% • [R / RMB] PHÓNG NGAY`;
      this.drawPrompt.position.set(ctx.playerX, ctx.playerY - 148);
      this.drawPrompt.visible = true;

      if (this.drawPath.length >= 2) {
        for (let i = 1; i < this.drawPath.length; i++) {
          g.moveTo(this.drawPath[i - 1].x, this.drawPath[i - 1].y)
            .lineTo(this.drawPath[i].x, this.drawPath[i].y)
            .stroke({ width: 14, color: 0xf97316, alpha: 0.42, cap: 'round' });
          g.moveTo(this.drawPath[i - 1].x, this.drawPath[i - 1].y)
            .lineTo(this.drawPath[i].x, this.drawPath[i].y)
            .stroke({ width: 4.5, color: 0xfef08a, alpha: 0.96, cap: 'round' });
        }
        const tip = this.drawPath[this.drawPath.length - 1];
        g.circle(tip.x, tip.y, 14).fill({ color: 0xfacc15, alpha: 0.92 });
      }
    } else {
      this.drawPrompt.visible = false;
    }

    // 5. Q Phase 2 — COLOSSAL FIRE DRAGON (Cự Long Lửa: Horned Head, Whiskers, Glowing Mane & Fiery Serpentine Body!)
    if (this.greatDragon.active) {
      const gd = this.greatDragon;
      const headDist = gd.progress * gd.totalLen * 1.18;
      const bodyLength = Math.min(540, gd.totalLen * 0.72);
      const segCount = 26;

      // Subtle glowing trace of full drawn path
      for (let i = 1; !ctx.hideQPath && i < gd.path.length; i++) {
        g.moveTo(gd.path[i - 1].x, gd.path[i - 1].y)
          .lineTo(gd.path[i].x, gd.path[i].y)
          .stroke({ width: 8, color: 0xf97316, alpha: 0.24, cap: 'round' });
      }

      // Draw dragon segments from tail -> head
      const pts: Array<{ x: number; y: number; ang: number }> = [];
      for (let s = segCount; s >= 0; s--) {
        const d = headDist - (s / segCount) * bodyLength;
        if (d < 0 || d > gd.totalLen) continue;
        const pt = this.samplePathAt(gd.path, gd.cumLen, d);
        const wave = Math.sin(ctx.clock * 22 + s * 0.6) * 8;
        pts.push({
          x: pt.x - Math.sin(pt.ang) * wave,
          y: pt.y + Math.cos(pt.ang) * wave,
          ang: pt.ang,
        });
      }

      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const frac = i / pts.length;
        const radius = 10 + Math.sin(frac * Math.PI * 0.85) * 28;
        g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: radius * 1.65, color: 0xdc2626, alpha: 0.42, cap: 'round' });
        g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: radius, color: 0xf97316, alpha: 0.88, cap: 'round' });
        g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: radius * 0.42, color: 0xfef08a, alpha: 0.96, cap: 'round' });
        // Dorsal golden fire ridge spikes
        if (i % 3 === 0) {
          const nx = -Math.sin(p1.ang);
          const ny = Math.cos(p1.ang);
          g.moveTo(p1.x, p1.y)
            .lineTo(p1.x + nx * (radius * 0.95), p1.y + ny * (radius * 0.95))
            .stroke({ width: 4.5, color: 0xfacc15, alpha: 0.92, cap: 'round' });
        }
      }

      // Colossal Horned Dragon Head + Flowing Whiskers!
      if (pts.length > 0) {
        const head = pts[pts.length - 1];
        const dx = Math.cos(head.ang);
        const dy = Math.sin(head.ang);
        const nx = -dy;
        const ny = dx;

        // Fiery Aura around head
        g.circle(head.x, head.y, 48).fill({ color: 0xf97316, alpha: 0.34 });
        // Dragon snout & jaws
        const headPoly = [
          head.x + dx * 48, head.y + dy * 48,
          head.x + dx * 10 + nx * 26, head.y + dy * 10 + ny * 26,
          head.x - dx * 28 + nx * 22, head.y - dy * 22 + ny * 22,
          head.x - dx * 28 - nx * 22, head.y - dy * 22 - ny * 22,
          head.x + dx * 10 - nx * 26, head.y + dy * 10 - ny * 26,
        ];
        g.poly(headPoly).fill({ color: 0xf97316, alpha: 0.96 }).stroke({ width: 4, color: 0xfef08a, alpha: 0.98 });

        // Twin Antler Dragon Horns sweeping back!
        g.moveTo(head.x - dx * 6 + nx * 16, head.y - dy * 6 + ny * 16)
          .lineTo(head.x - dx * 46 + nx * 42, head.y - dy * 46 + ny * 42)
          .moveTo(head.x - dx * 6 - nx * 16, head.y - dy * 6 - ny * 16)
          .lineTo(head.x - dx * 46 - nx * 42, head.y - dy * 46 - ny * 42)
          .stroke({ width: 6, color: 0xfef08a, alpha: 0.98, cap: 'round' });

        // Long Sinuous Dragon Whiskers streaming behind!
        const wWave = Math.sin(ctx.clock * 24) * 14;
        g.moveTo(head.x + dx * 26 + nx * 12, head.y + dy * 26 + ny * 12)
          .quadraticCurveTo(
            head.x - dx * 14 + nx * (46 + wWave),
            head.y - dy * 14 + ny * (46 + wWave),
            head.x - dx * 64 + nx * (32 - wWave),
            head.y - dy * 64 + ny * (32 - wWave)
          )
          .moveTo(head.x + dx * 26 - nx * 12, head.y + dy * 26 - ny * 12)
          .quadraticCurveTo(
            head.x - dx * 14 - nx * (46 - wWave),
            head.y - dy * 14 - ny * (46 - wWave),
            head.x - dx * 64 - nx * (32 + wWave),
            head.y - dy * 64 - ny * (32 + wWave)
          )
          .stroke({ width: 3.5, color: 0xfacc15, alpha: 0.95, cap: 'round' });

        // Glowing Dragon Eyes (Emerald-Gold)
        g.circle(head.x + dx * 12 + nx * 11, head.y + dy * 12 + ny * 11, 5.2).fill({ color: 0x34d399, alpha: 1 });
        g.circle(head.x + dx * 12 - nx * 11, head.y + dy * 12 - ny * 11, 5.2).fill({ color: 0x34d399, alpha: 1 });
      }
    }
  }
}
