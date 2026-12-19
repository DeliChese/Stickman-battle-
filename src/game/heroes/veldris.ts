import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';

import { segmentDistance, segmentHitsHead, type HeadHurtbox } from '../features/hurtboxes';

export interface VeldrisEnemyTarget {
  head?: HeadHurtbox;
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
  invincibleTimer?: number;
}

export interface VeldrisUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  aimAngle: number;
  heroLevel: number;
  passiveProcMult: number;
  skillDmgMult: number;
  enemies: VeldrisEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  dealVeldrisDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    guardBreak: boolean,
    tag?: string
  ) => void;
  slowEnemy: (enemyId: number, durationSec: number, slowFactor: number) => void;
  reduceSkillECooldown: (seconds: number) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  triggerScreenFlash: (color: number, alpha: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playRailShot: (pierce: boolean) => void;
  playDetonate: () => void;
}

interface RailBolt {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  angle: number;
  damage: number;
  piercing: boolean;
  isTether: boolean;
  isRicochet: boolean;
  stacksToApply: number;
  life: number;
  maxLife: number;
  hitIds: Set<number>;
}

interface OrbitalBeamVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  color: number;
  life: number;
  maxLife: number;
}

interface PendingOrbitalStrike {
  targetId: number;
  delay: number;
  damage: number;
}

interface PinpointMark {
  stacks: number;
  timer: number;
}

const BOSS_MARK_SCALE = 0.7;
const LONG_RANGE_PX = 250; // 5 meters (1m = 50px)

export class VeldrisController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  /** Shot counter (0..2); every 3rd shot (shotCount === 2) fires a Piercing Rail Bolt! */
  public shotCount = 0;
  /** True after Skill E tether hit -> next basic attack is guaranteed Piercing Rail Bolt */
  public empoweredShotReady = false;
  /** Pinpoint Lock stacks (1..3) tracked per enemy ID */
  private marks = new Map<number, PinpointMark>();
  private bolts: RailBolt[] = [];
  private beams: OrbitalBeamVfx[] = [];
  private orbitalQueue: PendingOrbitalStrike[] = [];
  private orbitalLock?: { id: number; remaining: number };

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.shotCount = 0;
    this.empoweredShotReady = false;
    this.marks.clear();
    this.bolts = [];
    this.beams = [];
    this.orbitalQueue = [];
    this.orbitalLock = undefined;
    this.gfx.clear();
  }

  public getMaxMarkStacks(): number {
    let best = 0;
    for (const m of this.marks.values()) {
      if (m.stacks > best) best = m.stacks;
    }
    return best;
  }

  public getMarkedCount(): number {
    return this.marks.size;
  }

  public isNextShotPierce(): boolean {
    return this.empoweredShotReady || this.shotCount >= 2;
  }

  public isOrbitalActive(): boolean {
    return this.orbitalQueue.length > 0;
  }

  public getPvpBolts(): Array<{ x: number; y: number; angle: number; piercing: boolean }> {
    return this.bolts.map((b) => ({
      x: b.x,
      y: b.y,
      angle: b.angle,
      piercing: b.piercing,
    }));
  }

  public fireBasicShot(
    origin: Vec2,
    angle: number,
    ctx: VeldrisUpdateContext
  ): { wasPierce: boolean } {
    const isPierce = this.empoweredShotReady || this.shotCount >= 2;
    if (this.empoweredShotReady) {
      this.empoweredShotReady = false;
    } else {
      this.shotCount = (this.shotCount + 1) % 3;
    }

    const speed = isPierce ? 1720 : 1460;
    const baseDmg = isPierce ? 36 : 24;
    this.bolts.push({
      x: origin.x,
      y: origin.y,
      originX: origin.x,
      originY: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      damage: baseDmg,
      piercing: isPierce,
      isTether: false,
      isRicochet: false,
      stacksToApply: isPierce ? 2 : 1,
      life: isPierce ? 0.76 : 0.62,
      maxLife: isPierce ? 0.76 : 0.62,
      hitIds: new Set<number>(),
    });

    // Brief muzzle flash line
    this.beams.push({
      x1: origin.x,
      y1: origin.y,
      x2: origin.x + Math.cos(angle) * (isPierce ? 95 : 54),
      y2: origin.y + Math.sin(angle) * (isPierce ? 95 : 54),
      width: isPierce ? 7 : 4,
      color: isPierce ? 0xa7f3d0 : 0x34d399,
      life: 0.12,
      maxLife: 0.12,
    });

    ctx.playRailShot(isPierce);
    if (isPierce) {
      ctx.addShake(5.5);
    }
    return { wasPierce: isPierce };
  }

  /** Skill E: Neo Dây & Bật Lộn — Fires emerald tether bolt + loads Empowered Pierce Shot */
  public fireTetherE(origin: Vec2, angle: number, ctx: VeldrisUpdateContext): void {
    const speed = 1580;
    this.bolts.push({
      x: origin.x,
      y: origin.y,
      originX: origin.x,
      originY: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      damage: 30 * ctx.skillDmgMult,
      piercing: false,
      isTether: true,
      isRicochet: false,
      stacksToApply: 2,
      life: 0.48,
      maxLife: 0.48,
      hitIds: new Set<number>(),
    });
    this.empoweredShotReady = true;
    ctx.spawnAuraRing(origin.x, origin.y, 0x10b981, 52);
    ctx.playRailShot(true);
    ctx.addShake(7);
  }

  /** Skill Q: Hyper Railbeam and one orbital strike on the target pinned by E. */
  public fireOrbitalQ(origin: Vec2, angle: number, ctx: VeldrisUpdateContext): void {
    const beamLen = 980;
    const endX = origin.x + Math.cos(angle) * beamLen;
    const endY = origin.y + Math.sin(angle) * beamLen;

    this.beams.push({
      x1: origin.x,
      y1: origin.y,
      x2: endX,
      y2: endY,
      width: 24,
      color: 0x34d399,
      life: 0.36,
      maxLife: 0.36,
    });
    this.beams.push({
      x1: origin.x,
      y1: origin.y,
      x2: endX,
      y2: endY,
      width: 9,
      color: 0xffffff,
      life: 0.28,
      maxLife: 0.28,
    });

    // Hit all enemies intersected by the main Hyper Railbeam
    const dx = endX - origin.x;
    const dy = endY - origin.y;
    const lenSq = Math.max(1, dx * dx + dy * dy);
    const mainDmg = 62 * ctx.damageMult * ctx.skillDmgMult;

    for (const enemy of ctx.enemies) {
      if (enemy.hp <= 0 || enemy.state === 'death') continue;
      const ex = enemy.x;
      const ey = enemy.y - 54;
      const t = Math.max(0, Math.min(1, ((ex - origin.x) * dx + (ey - origin.y) * dy) / lenSq));
      const px = origin.x + dx * t;
      const py = origin.y + dy * t;
      if (!(enemy.invincibleTimer && enemy.invincibleTimer > 0) && Math.hypot(ex - px, ey - py) <= 68) {
        ctx.dealVeldrisDamage(
          enemy.id,
          mainDmg,
          Math.cos(angle) * 260,
          -110,
          0.26,
          true,
          true,
          'SIÊU TIỄN'
        );
        this.applyMarksAndMaybeDetonate(enemy, 2, ctx, true);
      }
    }

    if (this.orbitalLock) {
      this.orbitalQueue.push({
        targetId: this.orbitalLock.id,
        delay: 0.24,
        damage: 34 * ctx.damageMult * ctx.skillDmgMult,
      });
      this.orbitalLock = undefined;
    }

    ctx.triggerScreenFlash(0x10b981, 0.26);
    ctx.addShake(15);
    ctx.playRailShot(true);
    ctx.pushEvent('VELDRIS · MƯA TIỄN VỆ TINH!');
  }

  private applyMarksAndMaybeDetonate(
    enemy: VeldrisEnemyTarget,
    addStacks: number,
    ctx: VeldrisUpdateContext,
    forceDetonate = false
  ): void {
    const existing = this.marks.get(enemy.id) ?? { stacks: 0, timer: 5.0 };
    const total = existing.stacks + addStacks;

    if (total >= 3 || (forceDetonate && existing.stacks > 0)) {
      this.marks.delete(enemy.id);
      const scale = enemy.isBoss ? BOSS_MARK_SCALE : 1.0;
      const lv3Bonus = ctx.heroLevel >= 3 ? 1.25 : 1.0;
      const burstDmg = 46 * ctx.damageMult * ctx.passiveProcMult * lv3Bonus * scale;

      ctx.dealVeldrisDamage(
        enemy.id,
        burstDmg,
        ctx.playerFacing * 210,
        -120,
        enemy.isBoss ? 0 : 0.34,
        true,
        true,
        'XUYÊN TÂM!'
      );

      // Reduce Skill E cooldown (1.0s base, 1.6s at Lv.4+)
      const cdCut = ctx.heroLevel >= 4 ? 1.6 : 1.0;
      ctx.reduceSkillECooldown(cdCut);

      ctx.spawnAuraRing(enemy.x, enemy.y - 54, 0x34d399, 76);
      ctx.spawnFloatingText(enemy.x, enemy.y - 122, '✦ XUYÊN TÂM!', 0x6ee7b7, 17);
      ctx.addShake(9);
      ctx.playDetonate();

      // Lv.5 Awakening: Xạ Tiễn Liên Hoàn — +12 Energy + automatic homing ricochet bolt!
      if (ctx.heroLevel >= 5) {
        ctx.addEnergy(12);
        const other = ctx.enemies.find(
          (e) => e.id !== enemy.id && e.hp > 0 && e.state !== 'death' && Math.hypot(e.x - enemy.x, e.y - enemy.y) < 720
        );
        if (other) {
          const rAng = Math.atan2(other.y - 52 - (enemy.y - 52), other.x - enemy.x);
          this.bolts.push({
            x: enemy.x,
            y: enemy.y - 52,
            originX: enemy.x,
            originY: enemy.y - 52,
            vx: Math.cos(rAng) * 1520,
            vy: Math.sin(rAng) * 1520,
            angle: rAng,
            damage: 28,
            piercing: false,
            isTether: false,
            isRicochet: true,
            stacksToApply: 1,
            life: 0.55,
            maxLife: 0.55,
            hitIds: new Set<number>([enemy.id]),
          });
          this.beams.push({
            x1: enemy.x,
            y1: enemy.y - 52,
            x2: other.x,
            y2: other.y - 52,
            width: 5,
            color: 0xa7f3d0,
            life: 0.16,
            maxLife: 0.16,
          });
        }
      }
    } else {
      this.marks.set(enemy.id, { stacks: Math.min(3, total), timer: 5.0 });
    }
  }

  public update(dt: number, ctx: VeldrisUpdateContext, draw = true): void {
    // 1. Decay marks & prune dead enemies
    const aliveIds = new Set(ctx.enemies.filter((e) => e.hp > 0 && e.state !== 'death').map((e) => e.id));
    if (this.orbitalLock) {
      this.orbitalLock.remaining -= dt;
      if (this.orbitalLock.remaining <= 0 || !aliveIds.has(this.orbitalLock.id)) this.orbitalLock = undefined;
    }
    for (const [id, m] of this.marks.entries()) {
      m.timer -= dt;
      if (m.timer <= 0 || !aliveIds.has(id)) {
        this.marks.delete(id);
      }
    }

    // 2. Update flying Rail Bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      const previous = { x: b.x, y: b.y };
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.life <= 0 || b.x < ctx.arenaLeft - 80 || b.x > ctx.arenaRight + 80 || b.y > ctx.groundY + 30) {
        this.bolts.splice(i, 1);
        continue;
      }

      let consumed = false;
      for (const enemy of ctx.enemies) {
        if (enemy.hp <= 0 || enemy.state === 'death' || (enemy.invincibleTimer ?? 0) > 0 || b.hitIds.has(enemy.id)) continue;
        const dist = segmentDistance({ x: enemy.x, y: enemy.y - 54 }, previous, b);
        if (dist <= (b.piercing ? 52 : 42) || segmentHitsHead(enemy.head, previous, b, b.piercing ? 8 : 4)) {
          b.hitIds.add(enemy.id);

          // Long-range sniper bonus (>5m): +18% base, +24% at Lv.2+
          const travelDist = Math.hypot(enemy.x - b.originX, enemy.y - 54 - b.originY);
          const longRangeMult =
            travelDist >= LONG_RANGE_PX ? (ctx.heroLevel >= 2 ? 1.24 : 1.18) : 1.0;

          const dmg = b.damage * ctx.damageMult * longRangeMult;
          const kbDir = b.vx >= 0 ? 1 : -1;

          ctx.dealVeldrisDamage(
            enemy.id,
            dmg,
            kbDir * (b.piercing ? 180 : 95),
            b.piercing ? -65 : -20,
            b.isTether ? 0.22 : 0.08,
            b.piercing || b.isTether,
            b.piercing || b.isTether,
            longRangeMult > 1 ? 'BẮN TỈA!' : undefined
          );
          ctx.addEnergy(b.piercing ? 11 : 7);

          if (b.isTether) {
            this.orbitalLock = { id: enemy.id, remaining: 5 };
            ctx.pushEvent('ĐÃ GHIM MỤC TIÊU VỆ TINH');
            // Tether bolt slows enemies (Boss: 25% slow; regular: 35% slow) + draws green tether beam
            ctx.slowEnemy(enemy.id, 2.2, enemy.isBoss ? 0.75 : 0.65);
            this.beams.push({
              x1: ctx.playerX,
              y1: ctx.playerY - 58,
              x2: enemy.x,
              y2: enemy.y - 54,
              width: 5,
              color: 0x34d399,
              life: 0.24,
              maxLife: 0.24,
            });
          }

          this.applyMarksAndMaybeDetonate(enemy, b.stacksToApply, ctx, false);

          if (!b.piercing) {
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        this.bolts.splice(i, 1);
      }
    }

    // 3. Process queued Orbital Satellite Strikes from Q
    for (let i = this.orbitalQueue.length - 1; i >= 0; i--) {
      const strike = this.orbitalQueue[i];
      strike.delay -= dt;
      if (strike.delay <= 0) {
        this.orbitalQueue.splice(i, 1);
        const target = ctx.enemies.find((enemy) => enemy.id === strike.targetId && enemy.hp > 0 && enemy.state !== 'death');
        if (!target) continue;
        const skyX = target.x;
        const skyY = target.y - 640;
        this.beams.push({
          x1: skyX,
          y1: skyY,
          x2: target.x,
          y2: target.y - 25,
          width: 14,
          color: 0x34d399,
          life: 0.28,
          maxLife: 0.28,
        });
        this.beams.push({
          x1: skyX,
          y1: skyY,
          x2: target.x,
          y2: target.y - 25,
          width: 5,
          color: 0xffffff,
          life: 0.2,
          maxLife: 0.2,
        });
        ctx.spawnAuraRing(target.x, target.y - 12, 0x10b981, 88);
        ctx.addShake(6.5);
        ctx.playRailShot(false);

        if ((target.invincibleTimer ?? 0) <= 0) {
          ctx.dealVeldrisDamage(
            target.id,
            strike.damage,
            ctx.playerFacing * 145,
            -95,
            0.2,
            true,
            true,
            'VỆ TINH'
          );
          this.applyMarksAndMaybeDetonate(target, 1, ctx, true);
        }
      }
    }

    // 4. Decay Beam VFX
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) {
        this.beams.splice(i, 1);
      }
    }

    if (draw) this.draw(ctx);
  }

  private draw(ctx: VeldrisUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // Subtle emerald laser sightline while empowered shot is ready
    if (this.empoweredShotReady) {
      const sx = ctx.playerX + Math.cos(ctx.aimAngle) * 28;
      const sy = ctx.playerY - 62 + Math.sin(ctx.aimAngle) * 28;
      const ex = sx + Math.cos(ctx.aimAngle) * 240;
      const ey = sy + Math.sin(ctx.aimAngle) * 240;
      g.moveTo(sx, sy).lineTo(ex, ey).stroke({ width: 1.6, color: 0x6ee7b7, alpha: 0.42 });
    }

    const pinned = ctx.enemies.find((enemy) => enemy.id === this.orbitalLock?.id);
    if (pinned) {
      g.ellipse(pinned.x, pinned.y - 6, 31, 9).stroke({ width: 2, color: 0xa7f3d0, alpha: 0.88 });
    }

    // Draw Pinpoint Lock reticles on marked enemies
    for (const enemy of ctx.enemies) {
      if (enemy.hp <= 0 || enemy.state === 'death') continue;
      const m = this.marks.get(enemy.id);
      if (!m) continue;
      const cx = enemy.x;
      const cy = enemy.y - 58;
      const r = 24 + m.stacks * 4;
      const rot = ctx.clock * 2.2;
      const col = m.stacks >= 2 ? 0x6ee7b7 : 0x10b981;
      g.circle(cx, cy, r).stroke({ width: 2, color: col, alpha: 0.72 });

      // Reticle pips representing current Pinpoint Lock stacks (1..3)
      for (let s = 0; s < m.stacks; s++) {
        const a = rot + (s * Math.PI * 2) / Math.max(1, m.stacks);
        const px = cx + Math.cos(a) * (r + 5);
        const py = cy + Math.sin(a) * (r + 5);
        g.circle(px, py, 3.8).fill({ color: 0xd1fae5, alpha: 0.95 });
      }
    }

    // Draw Rail Bolts
    for (const b of this.bolts) {
      const tailLen = b.piercing ? 68 : b.isTether ? 54 : 38;
      const tx = b.x - Math.cos(b.angle) * tailLen;
      const ty = b.y - Math.sin(b.angle) * tailLen;
      const mainCol = b.isTether ? 0x34d399 : b.piercing ? 0x6ee7b7 : 0x10b981;

      g.moveTo(tx, ty)
        .lineTo(b.x, b.y)
        .stroke({ width: b.piercing ? 7 : 4.5, color: mainCol, alpha: 0.85, cap: 'round' });
      g.moveTo(tx + (b.x - tx) * 0.35, ty + (b.y - ty) * 0.35)
        .lineTo(b.x, b.y)
        .stroke({ width: b.piercing ? 3 : 2, color: 0xffffff, alpha: 0.95, cap: 'round' });
      g.circle(b.x, b.y, b.piercing ? 5.5 : 3.5).fill({ color: 0xd1fae5, alpha: 0.95 });
    }

    // Draw Orbital / Hyper Railbeam / Tether VFX
    for (const beam of this.beams) {
      const ratio = Math.max(0, beam.life / beam.maxLife);
      g.moveTo(beam.x1, beam.y1)
        .lineTo(beam.x2, beam.y2)
        .stroke({
          width: beam.width * (0.45 + 0.55 * ratio),
          color: beam.color,
          alpha: ratio * 0.92,
          cap: 'round',
        });
    }
  }
}
