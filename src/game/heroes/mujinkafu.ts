import { battleRandom } from '../features/duelRandom';
import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';

export interface MujinkafuEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  armor: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
}

export interface MujinkafuUpdateContext {
  hideQPath?: boolean;
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  enemies: MujinkafuEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  dealDirectDamage: (
    enemyId: number,
    rawDmg: number,
    armorPenPct: number,
    knockbackX: number,
    knockbackY: number,
    stunSec: number,
    heavy: boolean,
    tag?: string
  ) => void;
  stunOrSlowEnemy: (enemyId: number, stunSec: number, bossSlowSec: number, tag: string) => void;
  movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => void;
  canBlinkTo?: (x: number, y: number) => boolean;
  limitDashX?: (x: number, y: number) => number;
  modifyEnergy: (delta: number) => void;
  addSkillECooldown: (extraSec: number) => void;
  onQFinished: () => void;
  addShake: (amount: number) => void;
  triggerScreenFlash: (color: number, alpha: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playSlash: (comboStep: number) => void;
  playDash: () => void;
  playBurst: () => void;
}

interface HiddenMark {
  remain: number; // starts at 3.5s; <= 0.5s flashes for Nhất Thiểm!
  angle: number;
  offsetX: number;
  offsetY: number;
}

interface VoidAfterimage {
  active: boolean;
  x: number;
  y: number;
  timer: number;
}

interface VoidDashState {
  active: boolean;
  startX: number;
  endX: number;
  y: number;
  facing: 1 | -1;
  timer: number;
  duration: number;
  hitIds: Set<number>;
}

interface SlashLineVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  width: number;
  color: number;
}

const MAX_MARKS_PER_ENEMY = 6;
const MARK_DURATION = 3.5;
const PERFECT_SHEATHE_WINDOW = 0.5;
const MAX_Q_STROKES = 9;
export const DRAWN_ULTIMATE_RANGE_MULT = 1.4;
const MAX_Q_TOTAL_LEN = 2900 * DRAWN_ULTIMATE_RANGE_MULT;
export const MUJINKAFU_Q_DRAW_DURATION = 3.7; // Extended +1.5s from 2.2s -> 3.7s!
const VOID_AFTERIMAGE_DURATION = 4.5;
const Q_STROKE_DAMAGE = 22;
const Q_STROKE_CONTROL_SECONDS = 1;
const BOSS_MARK_SCALE = 0.7;
export const MUJINKAFU_BASIC_MANA_COST = 14;
export const MUJINKAFU_DASH_MANA_COST = 18;

function segmentIntersection(a: Vec2, b: Vec2, c: Vec2, d: Vec2): Vec2 | null {
  const rX = b.x - a.x;
  const rY = b.y - a.y;
  const sX = d.x - c.x;
  const sY = d.y - c.y;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-4) return null;
  const qpX = c.x - a.x;
  const qpY = c.y - a.y;
  const t = (qpX * sY - qpY * sX) / denom;
  const u = (qpX * rY - qpY * rX) / denom;
  if (t >= 0.02 && t <= 0.98 && u >= 0.02 && u <= 0.98) {
    return { x: a.x + t * rX, y: a.y + t * rY };
  }
  return null;
}

function pointToSegmentDist(p: Vec2, a: Vec2, b: Vec2): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-4) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

export class MujinkafuController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  // Sword Qi Mana (0..100) consumed by basic attacks — cannot spam basic attacks when empty!
  public mana = 100;
  public readonly maxMana = 100;
  private manaRegenDelay = 0;

  // Hidden Slash Marks per enemy
  private marksByEnemy = new Map<number, HiddenMark[]>();
  private enemyPosCache = new Map<number, Vec2>();
  private comboChainHitAny = false;

  // Skill E (Hư Không Bộ)
  public afterimage: VoidAfterimage = { active: false, x: 0, y: 0, timer: 0 };
  private voidDash: VoidDashState = {
    active: false,
    startX: 0,
    endX: 0,
    y: 0,
    facing: 1,
    timer: 0,
    duration: 0.2,
    hitIds: new Set(),
  };

  // Skill Q (VÔ HÌNH TRẢM — 2.2s Monochrome Freehand Drawing!)
  public drawingQ = false;
  public drawTimer = 0; // Real seconds (2.2s -> 0)
  public strokes: Vec2[][] = [];
  private activeStrokeIndex = -1;
  private totalDrawnLength = 0;
  public intersections: Vec2[] = [];
  private isMouseDrawing = false;
  private qFinishRequested = false;

  // Transient crisp slash & sheathe flash lines + Q directional stroke replay!
  private slashLines: SlashLineVfx[] = [];
  private replayStrokes: Vec2[][] = [];
  private replayTimer = 0;
  private readonly replayDuration = 0.62;
  private replayLastPlayedStroke = -1;
  private sheatheFlashTimer = 0;
  private sheatheFlashPos: Vec2 = { x: 0, y: 0 };

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.mana = this.maxMana;
    this.manaRegenDelay = 0;
    this.marksByEnemy.clear();
    this.enemyPosCache.clear();
    this.comboChainHitAny = false;
    this.afterimage.active = false;
    this.afterimage.timer = 0;
    this.voidDash.active = false;
    this.drawingQ = false;
    this.drawTimer = 0;
    this.strokes = [];
    this.activeStrokeIndex = -1;
    this.totalDrawnLength = 0;
    this.intersections = [];
    this.isMouseDrawing = false;
    this.qFinishRequested = false;
    this.slashLines = [];
    this.replayStrokes = [];
    this.replayTimer = 0;
    this.replayLastPlayedStroke = -1;
    this.sheatheFlashTimer = 0;
    this.gfx.clear();
  }

  /** Consume Sword Qi Mana for basic attacks; blocks attacking when out of mana until regenerated! */
  public tryConsumeBasicMana(
    cost: number,
    playerX: number,
    playerY: number,
    spawnFloatingText?: (x: number, y: number, text: string, color: number, size: number) => void
  ): boolean {
    if (this.mana < cost) {
      spawnFloatingText?.(playerX, playerY - 102, 'HẾT KIẾM KHÍ — CHỜ HỒI!', 0x94a3b8, 15);
      return false;
    }
    this.mana = Math.max(0, this.mana - cost);
    this.manaRegenDelay = 0.5;
    return true;
  }

  public getTotalMarks(): number {
    let total = 0;
    for (const list of this.marksByEnemy.values()) total += list.length;
    return total;
  }

  public isPerfectSheatheReady(): boolean {
    for (const list of this.marksByEnemy.values()) {
      for (const m of list) {
        if (m.remain > 0 && m.remain <= PERFECT_SHEATHE_WINDOW) return true;
      }
    }
    return false;
  }

  public getAfterimageTimer(): number {
    return this.afterimage.active ? this.afterimage.timer : 0;
  }

  public isVoidDashing(): boolean {
    return this.voidDash.active;
  }

  public onBasicChainStart(): void {
    this.comboChainHitAny = false;
  }

  /** Place 1 Hidden Slash Mark on enemy (max 6 per enemy, 3.5s individual lifetime) */
  public addMark(enemyId: number, enemyX: number, enemyY: number, count = 1): void {
    this.comboChainHitAny = true;
    const list = this.marksByEnemy.get(enemyId) ?? [];
    for (let i = 0; i < count; i++) {
      if (list.length >= MAX_MARKS_PER_ENEMY) {
        list.shift(); // Refresh oldest if capped at 6
      }
      const angle = -1.2 + battleRandom() * 2.4;
      list.push({
        remain: MARK_DURATION,
        angle,
        offsetX: (battleRandom() - 0.5) * 28,
        offsetY: -46 + (battleRandom() - 0.5) * 34,
      });
      // Brief 0.08s invisible-blade flash line right across the cut!
      const len = 46;
      this.slashLines.push({
        x1: enemyX - Math.cos(angle) * len,
        y1: enemyY - 46 - Math.sin(angle) * len,
        x2: enemyX + Math.cos(angle) * len,
        y2: enemyY - 46 + Math.sin(angle) * len,
        life: 0.1,
        maxLife: 0.1,
        width: 3.5,
        color: 0xffffff,
      });
    }
    this.marksByEnemy.set(enemyId, list);
  }

  /** Called when Mujinkafu finishes Hit 3 of basic combo: if whole 3-hit chain whiffed, penalize -10 Energy! */
  public onBasicHit3Finished(
    playerX: number,
    playerY: number,
    modifyEnergy: (delta: number) => void,
    spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void
  ): void {
    if (!this.comboChainHitAny) {
      modifyEnergy(-10);
      spawnFloatingText(playerX, playerY - 108, 'CHÉM HỤT CHUỖI (-10 NL)', 0x94a3b8, 15);
    }
    this.comboChainHitAny = false;
  }

  /** [R] Tra Kiếm: detonate ALL hidden slash marks simultaneously! */
  public triggerSheatheR(ctx: MujinkafuUpdateContext): boolean {
    if (this.drawingQ) {
      // Resolve after the PvP tick has recorded the defender's starting HP.
      this.qFinishRequested = true;
      this.endDrawStroke();
      return true;
    }
    const total = this.getTotalMarks();
    if (total <= 0) return false;

    const isPerfect = this.isPerfectSheatheReady();
    this.sheatheFlashTimer = 0.28;
    this.sheatheFlashPos = { x: ctx.playerX - ctx.playerFacing * 10, y: ctx.playerY - 44 };

    let totalDetonated = 0;
    for (const [enemyId, list] of this.marksByEnemy) {
      if (list.length === 0) continue;
      const target = ctx.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!target) continue;

      const n = list.length;
      totalDetonated += n;
      const stackBonus = 1 + Math.min(0.5, 0.1 * (n - 1));
      const perfectMult = isPerfect ? 1.25 : 1.0;
      const bossMult = target.isBoss ? BOSS_MARK_SCALE : 1.0;
      const rawDmg = Math.round(n * 14 * stackBonus * perfectMult * bossMult * ctx.damageMult);
      const armorPen = n >= 4 ? 0.5 : 0;

      // Render crisp explosive slash lines along every hidden mark!
      for (const m of list) {
        const len = 62 + n * 5;
        const cx = target.x + m.offsetX;
        const cy = target.y + m.offsetY;
        this.slashLines.push({
          x1: cx - Math.cos(m.angle) * len,
          y1: cy - Math.sin(m.angle) * len,
          x2: cx + Math.cos(m.angle) * len,
          y2: cy + Math.sin(m.angle) * len,
          life: 0.28,
          maxLife: 0.28,
          width: isPerfect ? 7 : 5,
          color: isPerfect ? 0xfef08a : 0xffffff,
        });
      }

      const tag = isPerfect
        ? `NHẤT THIỂM (${n} VẾT)!`
        : n >= 4
        ? `TRA KIẾM (${n} VẾT • XUYÊN 50% GIÁP)!`
        : `TRA KIẾM (${n} VẾT)`;
      ctx.dealDirectDamage(enemyId, rawDmg, armorPen, ctx.playerFacing * 140, -65, 0, n >= 3 || isPerfect, tag);
      ctx.spawnAuraRing(target.x, target.y - 48, isPerfect ? 0xfef08a : 0xf8fafc, 74 + n * 10);
    }

    this.marksByEnemy.clear();

    const energyRefund = Math.min(20, totalDetonated * 4) + (isPerfect ? 15 : 0);
    if (energyRefund > 0) ctx.modifyEnergy(energyRefund);
    // Reward Sword Qi Mana on Sheathe detonation (+6/mark, +18 bonus on Nhất Thiểm!)
    const manaRefund = Math.min(40, totalDetonated * 6) + (isPerfect ? 18 : 0);
    this.mana = Math.min(this.maxMana, this.mana + manaRefund);

    ctx.playBurst();
    ctx.addShake(isPerfect ? 18 : 11);
    ctx.triggerScreenFlash(isPerfect ? 0xfef9c3 : 0xf8fafc, isPerfect ? 0.28 : 0.16);
    if (isPerfect) {
      ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 122, 'NHẤT THIỂM! +25% ST • +15 NL', 0xfef08a, 20);
      ctx.pushEvent('NHẤT THIỂM — TRA KIẾM HOÀN HẢO (+25% ST & +15 NĂNG LƯỢNG)!');
    } else {
      ctx.pushEvent(`TRA KIẾM — KÍCH NỔ ${totalDetonated} VẾT TRẢM ẨN!`);
    }
    return true;
  }

  /** Skill E (1st press): Dash toward the cursor and leave an Afterimage Blade. */
  public startVoidStepE(
    playerX: number,
    groundY: number,
    mouseX: number,
    arenaLeft: number,
    arenaRight: number,
    playDash: () => void,
    pushEvent: (label: string) => void
  ): void {
    const dir: 1 | -1 = mouseX >= playerX ? 1 : -1;
    const endX = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, playerX + dir * 300));
    this.afterimage = { active: true, x: playerX, y: groundY, timer: VOID_AFTERIMAGE_DURATION };
    this.voidDash = {
      active: true,
      startX: playerX,
      endX,
      y: groundY,
      facing: dir,
      timer: 0,
      duration: 0.2,
      hitIds: new Set(),
    };
    playDash();
    pushEvent(`HƯ KHÔNG BỘ — BẤM E LẦN 2 TRONG ${VOID_AFTERIMAGE_DURATION}s ĐỂ CẮT VỀ ẢNH KIẾM!`);
  }

  /** Skill E (2nd press): Blink back to the Afterimage Blade and cut along the return path. */
  public triggerVoidReturnE(ctx: MujinkafuUpdateContext): boolean {
    if (!this.afterimage.active) return false;
    const fromX = ctx.playerX;
    const toX = this.afterimage.x;
    const y = ctx.groundY;
    if (ctx.canBlinkTo?.(toX, y) === false) return false;
    const dir: 1 | -1 = toX >= fromX ? 1 : -1;

    this.afterimage.active = false;
    this.afterimage.timer = 0;
    this.voidDash.active = false;

    ctx.movePlayerTo(toX, y, dir, true);

    // Crisp connecting cut line across the entire dash segment!
    this.slashLines.push({
      x1: fromX,
      y1: y - 48,
      x2: toX,
      y2: y - 48,
      life: 0.34,
      maxLife: 0.34,
      width: 9,
      color: 0xffffff,
    });

    const minX = Math.min(fromX, toX) - 36;
    const maxX = Math.max(fromX, toX) + 36;
    const dmg = Math.round(12 * ctx.damageMult);
    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      if (e.x >= minX && e.x <= maxX && Math.abs(e.y - y) <= 115) {
        this.addMark(e.id, e.x, e.y, 2);
        ctx.dealDirectDamage(e.id, dmg, 0, 0, -20, 0, false, '+2 VẾT!');
      }
    }

    ctx.playSlash(4);
    ctx.addShake(12);
    ctx.spawnAuraRing(toX, y - 48, 0xf8fafc, 96);
    ctx.pushEvent('HƯ KHÔNG GIAO CẮT — +2 VẾT TRẢM MỌI ĐỊCH TRÊN ĐƯỜNG!');
    return true;
  }

  /** Start Q — VÔ HÌNH TRẢM (3.7s real-time freehand monochrome drawing!) */
  public startUltQ(pushEvent: (label: string) => void): void {
    this.drawingQ = true;
    this.qFinishRequested = false;
    this.drawTimer = MUJINKAFU_Q_DRAW_DURATION;
    this.strokes = [];
    this.activeStrokeIndex = -1;
    this.totalDrawnLength = 0;
    this.intersections = [];
    this.isMouseDrawing = false;
    this.mana = this.maxMana; // Refresh Sword Qi Mana when invoking Q
    pushEvent('VÔ HÌNH TRẢM (3.7s) — KÉO CHUỘT VẼ TỰ DO TẠO GIAO ĐIỂM TRÚNG ĐỊCH! (R/RMB KẾT THÚC)');
  }

  /** Freehand Q Drawing Mouse Handlers */
  public beginDrawStroke(worldPos: Vec2): void {
    if (!this.drawingQ || this.qFinishRequested) return;
    if (this.strokes.length >= MAX_Q_STROKES || this.totalDrawnLength >= MAX_Q_TOTAL_LEN) return;
    this.isMouseDrawing = true;
    this.strokes.push([{ x: worldPos.x, y: worldPos.y }]);
    this.activeStrokeIndex = this.strokes.length - 1;
  }

  public extendDrawStroke(worldPos: Vec2): void {
    if (!this.drawingQ || !this.isMouseDrawing || this.activeStrokeIndex < 0) return;
    if (this.totalDrawnLength >= MAX_Q_TOTAL_LEN) return;
    const stroke = this.strokes[this.activeStrokeIndex];
    if (!stroke || stroke.length === 0) return;
    const last = stroke[stroke.length - 1];
    const dist = Math.hypot(worldPos.x - last.x, worldPos.y - last.y);
    if (dist < 14) return; // Smooth polyline spacing
    const step = Math.min(dist, MAX_Q_TOTAL_LEN - this.totalDrawnLength);
    this.totalDrawnLength += step;
    stroke.push({ x: last.x + (worldPos.x - last.x) * step / dist, y: last.y + (worldPos.y - last.y) * step / dist });
    this.recomputeIntersections();
  }

  public endDrawStroke(): void {
    this.isMouseDrawing = false;
    this.activeStrokeIndex = -1;
  }

  private recomputeIntersections(): void {
    interface Seg {
      strokeIdx: number;
      segIdx: number;
      a: Vec2;
      b: Vec2;
    }
    const segs: Seg[] = [];
    for (let s = 0; s < this.strokes.length; s++) {
      const pts = this.strokes[s];
      for (let i = 0; i < pts.length - 1; i++) {
        segs.push({ strokeIdx: s, segIdx: i, a: pts[i], b: pts[i + 1] });
      }
    }

    const found: Vec2[] = [];
    for (let i = 0; i < segs.length; i++) {
      for (let j = i + 1; j < segs.length; j++) {
        const s1 = segs[i];
        const s2 = segs[j];
        // Ignore adjacent segments on the same stroke so smooth curves don't self-intersect falsely
        if (s1.strokeIdx === s2.strokeIdx && Math.abs(s1.segIdx - s2.segIdx) <= 2) continue;
        const pt = segmentIntersection(s1.a, s1.b, s2.a, s2.b);
        if (pt) {
          // Deduplicate intersections within 16px
          if (!found.some((f) => Math.hypot(f.x - pt.x, f.y - pt.y) < 16)) {
            found.push(pt);
          }
        }
      }
    }
    this.intersections = found;
  }

  /** End Q Draw Phase -> Mujinkafu sheathes blade ("CLICK"):
   *  - Enemy has >= 1 intersection on hitbox -> EXPLOSIVE BURST DMG (Q marks + existing normal marks + intersection bonus)!
   *  - Enemy only touched by normal stroke lines takes a direct hit and crowd control.
   */
  public finalizeQ(ctx: MujinkafuUpdateContext): void {
    if (!this.drawingQ) return;
    this.drawingQ = false;
    this.qFinishRequested = false;
    this.isMouseDrawing = false;
    this.drawTimer = 0;
    this.recomputeIntersections();

    this.sheatheFlashTimer = 0.48;
    this.sheatheFlashPos = { x: ctx.playerX - ctx.playerFacing * 10, y: ctx.playerY - 44 };

    // Save exact drawn strokes so animated directional sword slashes rip sequentially along EVERY drawn direction!
    this.replayStrokes = this.strokes.filter((s) => s.length >= 2).map((s) => s.map((pt) => ({ x: pt.x, y: pt.y })));
    this.replayTimer = this.replayStrokes.length > 0 ? this.replayDuration : 0;
    this.replayLastPlayedStroke = -1;

    let explodedAny = false;
    let strokeHitAny = false;

    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      const center: Vec2 = { x: e.x, y: e.y - 48 };

      // 1. Count intersections landing on enemy hitbox (56px radius around torso center)
      let k = 0;
      for (const ipt of this.intersections) {
        if (Math.abs(ipt.x - center.x) <= 52 && Math.abs(ipt.y - center.y) <= 62) {
          k++;
        }
      }

      // 2. Count distinct stroke passes crossing enemy hitbox (44px distance to torso center)
      let passCount = 0;
      for (const stroke of this.strokes) {
        let inHitbox = false;
        for (let i = 0; i < stroke.length - 1; i++) {
          const d = pointToSegmentDist(center, stroke[i], stroke[i + 1]);
          if (d <= 44) {
            if (!inHitbox) {
              passCount++;
              inHitbox = true;
            }
          } else if (d > 58) {
            inHitbox = false;
          }
        }
      }

      if (k >= 1) {
        // EXPLOSIVE BURST! (>= 1 intersection on enemy!)
        explodedAny = true;
        const normalList = this.marksByEnemy.get(e.id) ?? [];
        const nNormal = normalList.length;
        this.marksByEnemy.delete(e.id);

        const qMarks = Math.min(12, Math.max(2, passCount + k));
        const nTotal = Math.min(12, nNormal + qMarks);
        const baseSum = nNormal * 14 + qMarks * Q_STROKE_DAMAGE;
        const stackMult = 1 + Math.min(0.5, 0.1 * Math.max(0, nTotal - 1));
        const intersectMult = 1 + Math.min(0.75, 0.25 * k);
        const bossMult = e.isBoss ? BOSS_MARK_SCALE : 1.0;
        const finalDmg = Math.round(baseSum * stackMult * intersectMult * bossMult * ctx.damageMult);

        // Explosive crimson-white X cross slash right on the intersection target!
        for (const ang of [-0.75, 0.75]) {
          this.slashLines.push({
            x1: center.x - Math.cos(ang) * 115,
            y1: center.y - Math.sin(ang) * 115,
            x2: center.x + Math.cos(ang) * 115,
            y2: center.y + Math.sin(ang) * 115,
            life: 0.48,
            maxLife: 0.48,
            width: 10,
            color: 0xfef08a,
          });
        }
        ctx.spawnAuraRing(e.x, e.y - 48, 0xffffff, 138);
        ctx.dealDirectDamage(
          e.id,
          finalDmg,
          0.5,
          ctx.playerFacing * 280,
          -185,
          0,
          true,
          `VÔ HÌNH TRẢM! (${k} GIAO ĐIỂM)`
        );
      } else if (passCount >= 1) {
        strokeHitAny = true;
        const damage = Math.round(Q_STROKE_DAMAGE * ctx.damageMult);
        ctx.dealDirectDamage(e.id, damage, 0, 0, 0, 0, false, 'VÔ HÌNH TRẢM!');
        ctx.spawnAuraRing(e.x, e.y - 48, 0x94a3b8, 74);
        ctx.stunOrSlowEnemy(e.id, Q_STROKE_CONTROL_SECONDS, Q_STROKE_CONTROL_SECONDS, 'VỆT CHÉM!');
      }
    }

    this.strokes = [];
    this.intersections = [];
    this.totalDrawnLength = 0;

    ctx.playBurst();
    ctx.addShake(explodedAny ? 26 : 10);
    ctx.triggerScreenFlash(0xffffff, explodedAny ? 0.42 : 0.14);
    if (explodedAny) {
      ctx.pushEvent('VÔ HÌNH TRẢM — GIAO ĐIỂM BÙNG NỔ!');
    } else if (strokeHitAny) {
      ctx.pushEvent('VÔ HÌNH TRẢM — VỆT CHÉM TRÚNG ĐÍCH!');
    } else {
      ctx.pushEvent('VÔ HÌNH TRẢM — TRƯỢT MỤC TIÊU!');
    }
    ctx.onQFinished();
  }

  public update(dt: number, rawDt: number, ctx: MujinkafuUpdateContext): void {
    // Cache enemy positions for drawing hidden marks
    this.enemyPosCache.clear();
    for (const e of ctx.enemies) {
      if (e.state !== 'death') this.enemyPosCache.set(e.id, { x: e.x, y: e.y });
      else this.marksByEnemy.delete(e.id);
    }

    // 0. Regenerate Sword Qi Mana (16/s after 0.5s pause)
    if (!this.drawingQ) {
      if (this.manaRegenDelay > 0) {
        this.manaRegenDelay = Math.max(0, this.manaRegenDelay - dt);
      } else if (this.mana < this.maxMana) {
        this.mana = Math.min(this.maxMana, this.mana + 16 * dt);
      }
    }

    // 1. Update Q Real-Time 3.7s Freehand Drawing Countdown!
    if (this.drawingQ) {
      this.drawTimer -= rawDt;
      if (this.qFinishRequested || this.drawTimer <= 0) {
        this.finalizeQ(ctx);
      }
    }

    // 2. Tick Hidden Marks (3.5s) -> Expired marks penalize -10 Energy (max -20 per tick)!
    if (!this.drawingQ) {
      let expiredCount = 0;
      for (const [enemyId, list] of this.marksByEnemy) {
        for (let i = list.length - 1; i >= 0; i--) {
          list[i].remain -= dt;
          if (list[i].remain <= 0) {
            list.splice(i, 1);
            expiredCount++;
          }
        }
        if (list.length === 0) this.marksByEnemy.delete(enemyId);
      }
      if (expiredCount > 0) {
        const penalty = Math.min(20, expiredCount * 10);
        ctx.modifyEnergy(-penalty);
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 114, `VẾT HẾT HẠN (-${penalty} NL)`, 0x94a3b8, 15);
      }
    }

    // 3. Update E Void Step Dash
    if (this.voidDash.active) {
      this.voidDash.timer += dt;
      const prevX = ctx.playerX;
      const t = Math.min(1, this.voidDash.timer / this.voidDash.duration);
      const nextX = this.voidDash.startX + (this.voidDash.endX - this.voidDash.startX) * t;
      const curX = ctx.limitDashX?.(nextX, this.voidDash.y) ?? nextX;
      ctx.movePlayerTo(curX, this.voidDash.y, this.voidDash.facing, true);

      const minX = Math.min(prevX, curX) - 36;
      const maxX = Math.max(prevX, curX) + 36;
      for (const e of ctx.enemies) {
        if (e.state === 'death' || this.voidDash.hitIds.has(e.id)) continue;
        if (e.x >= minX && e.x <= maxX && Math.abs(e.y - this.voidDash.y) <= 115) {
          this.voidDash.hitIds.add(e.id);
          this.addMark(e.id, e.x, e.y, 1);
          ctx.spawnFloatingText(e.x, e.y - 96, '+1 VẾT ẨN', 0xf8fafc, 15);
        }
      }
      if (t >= 1 || curX !== nextX) {
        this.voidDash.active = false;
      }
    }

    // 4. Update E Afterimage Blade -> if unused, expire +1s CD E!
    if (this.afterimage.active && !this.drawingQ) {
      this.afterimage.timer -= dt;
      if (this.afterimage.timer <= 0) {
        this.afterimage.active = false;
        ctx.addSkillECooldown(1.0);
        ctx.spawnFloatingText(this.afterimage.x, this.afterimage.y - 94, 'ẢNH KIẾM TAN (+1s CD E)', 0x94a3b8, 14);
      }
    }

    // 5. Decay VFX slash flashes & advance Q directional stroke slash replay!
    if (this.replayTimer > 0) {
      this.replayTimer = Math.max(0, this.replayTimer - rawDt);
      const progress = 1 - this.replayTimer / this.replayDuration;
      const strokeIdx = Math.min(
        this.replayStrokes.length - 1,
        Math.floor(progress * this.replayStrokes.length)
      );
      if (strokeIdx > this.replayLastPlayedStroke && strokeIdx >= 0) {
        this.replayLastPlayedStroke = strokeIdx;
        ctx.playSlash(Math.min(5, strokeIdx + 1));
        ctx.addShake(8);
      }
      if (this.replayTimer <= 0) {
        this.replayStrokes = [];
      }
    }
    if (this.sheatheFlashTimer > 0) this.sheatheFlashTimer = Math.max(0, this.sheatheFlashTimer - rawDt);
    for (let i = this.slashLines.length - 1; i >= 0; i--) {
      this.slashLines[i].life -= rawDt;
      if (this.slashLines[i].life <= 0) this.slashLines.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: MujinkafuUpdateContext): void {
    const g = this.gfx;
    g.clear();
    const clock = ctx.clock;

    // 1. Render Hidden Slash Marks on Enemies (flashes bright gold-white during final 0.5s Nhất Thiểm!)
    for (const [enemyId, list] of this.marksByEnemy) {
      const pos = this.enemyPosCache.get(enemyId);
      if (!pos) continue;
      for (const m of list) {
        const cx = pos.x + m.offsetX;
        const cy = pos.y + m.offsetY;
        const isFlashing = m.remain <= PERFECT_SHEATHE_WINDOW;
        const blink = isFlashing ? 0.55 + 0.45 * Math.sin(clock * 40) : 0.72;
        const len = isFlashing ? 26 : 19;
        const col = isFlashing ? 0xfef08a : 0xe2e8f0;
        g.moveTo(cx - Math.cos(m.angle) * len, cy - Math.sin(m.angle) * len)
          .lineTo(cx + Math.cos(m.angle) * len, cy + Math.sin(m.angle) * len)
          .stroke({ width: isFlashing ? 4.2 : 2.2, color: col, alpha: blink, cap: 'round' });
      }
    }

    // 2. Render E Afterimage Blade + subtle guide thread back to Mujinkafu
    if (this.afterimage.active) {
      const ax = this.afterimage.x;
      const ay = this.afterimage.y;
      const hover = Math.sin(clock * 6) * 5;
      const a = Math.min(1, this.afterimage.timer / 0.5);
      // Spectral glowing sword suspended vertically
      g.moveTo(ax, ay - 92 + hover)
        .lineTo(ax, ay - 16 + hover)
        .stroke({ width: 9, color: 0x94a3b8, alpha: 0.35 * a, cap: 'round' });
      g.moveTo(ax, ay - 92 + hover)
        .lineTo(ax, ay - 16 + hover)
        .stroke({ width: 3.2, color: 0xffffff, alpha: 0.96 * a, cap: 'round' });
      g.moveTo(ax - 12, ay - 76 + hover)
        .lineTo(ax + 12, ay - 76 + hover)
        .stroke({ width: 3, color: 0xf8fafc, alpha: 0.9 * a, cap: 'round' });
      // Faint spatial cutting trajectory preview line
      g.moveTo(ctx.playerX, ctx.playerY - 48)
        .lineTo(ax, ay - 48)
        .stroke({ width: 1.8, color: 0xf8fafc, alpha: 0.28 * a });
    }

    // 3. Render Live Freehand Strokes & Glowing Intersection Crosses during Q VÔ HÌNH TRẢM!
    if (this.drawingQ && !ctx.hideQPath) {
      for (const stroke of this.strokes) {
        if (stroke.length < 2) continue;
        // Outer luminous silver glow
        g.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) g.lineTo(stroke[i].x, stroke[i].y);
        g.stroke({ width: 10, color: 0x94a3b8, alpha: 0.45, cap: 'round', join: 'round' });

        // Razor-sharp pure white inner slash line
        g.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) g.lineTo(stroke[i].x, stroke[i].y);
        g.stroke({ width: 3.4, color: 0xffffff, alpha: 0.98, cap: 'round', join: 'round' });
      }

      // Highlight every intersection point with a blazing crimson-white cross star!
      for (const pt of this.intersections) {
        const pulse = 1 + Math.sin(clock * 28) * 0.2;
        const r = 14 * pulse;
        g.circle(pt.x, pt.y, 7 * pulse).fill({ color: 0xf43f5e, alpha: 0.85 });
        g.moveTo(pt.x - r, pt.y).lineTo(pt.x + r, pt.y).stroke({ width: 3, color: 0xffffff, alpha: 0.98, cap: 'round' });
        g.moveTo(pt.x, pt.y - r).lineTo(pt.x, pt.y + r).stroke({ width: 3, color: 0xffffff, alpha: 0.98, cap: 'round' });
      }
    }

    // 4. Render Crisp Sheathe "CLICK" Cross Star on Scabbard Mouth!
    if (this.sheatheFlashTimer > 0) {
      const a = Math.min(1, this.sheatheFlashTimer / 0.28);
      const sx = this.sheatheFlashPos.x;
      const sy = this.sheatheFlashPos.y;
      const rH = 44 * a;
      const rV = 22 * a;
      g.moveTo(sx - rH, sy).lineTo(sx + rH, sy).stroke({ width: 4.5 * a, color: 0xffffff, alpha: a, cap: 'round' });
      g.moveTo(sx, sy - rV).lineTo(sx, sy + rV).stroke({ width: 3.2 * a, color: 0xfef08a, alpha: a, cap: 'round' });
    }

    // 5. Render Exploding Directional Slash Replay along EXACT user-drawn strokes!
    if (this.replayTimer > 0 && this.replayStrokes.length > 0) {
      const progress = 1 - this.replayTimer / this.replayDuration;
      const totalStrokes = this.replayStrokes.length;
      const fadeOut = Math.min(1, this.replayTimer / 0.16);

      for (let sIdx = 0; sIdx < totalStrokes; sIdx++) {
        const stroke = this.replayStrokes[sIdx];
        if (stroke.length < 2) continue;
        // Each stroke sweeps fast sequentially across its own slice of the replay timeline!
        const sliceStart = (sIdx / totalStrokes) * 0.72;
        const sliceEnd = sliceStart + Math.max(0.22, 0.72 / totalStrokes);
        if (progress < sliceStart) continue;
        const localT = Math.min(1, (progress - sliceStart) / Math.max(0.05, sliceEnd - sliceStart));

        const segCount = stroke.length - 1;
        const exactSeg = localT * segCount;
        const fullSegs = Math.floor(exactSeg);
        const segFrac = exactSeg - fullSegs;

        // Draw swept trail up to exact cutting head following user's exact direction
        const headX =
          fullSegs >= segCount
            ? stroke[segCount].x
            : stroke[fullSegs].x + (stroke[fullSegs + 1].x - stroke[fullSegs].x) * segFrac;
        const headY =
          fullSegs >= segCount
            ? stroke[segCount].y
            : stroke[fullSegs].y + (stroke[fullSegs + 1].y - stroke[fullSegs].y) * segFrac;

        // Outer silver-white wind cut glow
        g.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i <= Math.min(fullSegs, segCount); i++) g.lineTo(stroke[i].x, stroke[i].y);
        g.lineTo(headX, headY);
        g.stroke({ width: 16 * fadeOut, color: 0xcbd5e1, alpha: 0.45 * fadeOut, cap: 'round', join: 'round' });

        // Blazing razor core following exact drawn path
        g.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i <= Math.min(fullSegs, segCount); i++) g.lineTo(stroke[i].x, stroke[i].y);
        g.lineTo(headX, headY);
        g.stroke({ width: 5.5 * fadeOut, color: 0xffffff, alpha: 0.98 * fadeOut, cap: 'round', join: 'round' });

        // Directional cutting tip flash (arrow/spark shooting along exact tangent vector!)
        if (localT < 0.99) {
          const prevPt = stroke[Math.min(fullSegs, segCount - 1)];
          const nextPt = stroke[Math.min(fullSegs + 1, segCount)];
          const ang = Math.atan2(nextPt.y - prevPt.y, nextPt.x - prevPt.x);
          const dirX = Math.cos(ang);
          const dirY = Math.sin(ang);
          const perpX = -dirY;
          const perpY = dirX;
          // Sharp directional katana flash tip
          g.moveTo(headX - dirX * 42, headY - dirY * 42)
            .lineTo(headX + dirX * 26, headY + dirY * 26)
            .stroke({ width: 8, color: 0xfef08a, alpha: 0.96, cap: 'round' });
          g.moveTo(headX - perpX * 16, headY - perpY * 16)
            .lineTo(headX + perpX * 16, headY + perpY * 16)
            .stroke({ width: 3, color: 0xffffff, alpha: 0.9, cap: 'round' });
        }
      }
    }

    // 6. Render Exploding Slash Flashes
    for (const s of this.slashLines) {
      const a = Math.max(0, s.life / s.maxLife);
      g.moveTo(s.x1, s.y1).lineTo(s.x2, s.y2).stroke({
        width: s.width * 2.2 * a,
        color: 0x94a3b8,
        alpha: 0.36 * a,
        cap: 'round',
      });
      g.moveTo(s.x1, s.y1).lineTo(s.x2, s.y2).stroke({
        width: s.width * a,
        color: s.color,
        alpha: 0.96 * a,
        cap: 'round',
      });
    }
  }
}
