import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';

export const TAKAYO_ROBOT_DURATION = 10.0;
export const TAKAYO_VISION_DURATION = 10.0;
export const TAKAYO_DEBUFF_DURATION = 10.0;
export const TAKAYO_ROBOT_BONUS_ARMOR = 60;
export const TAKAYO_ROBOT_BONUS_MAGIC_ARMOR = 30;
export const TAKAYO_ROBOT_DMG_MULT = 1.55;
export const TAKAYO_ROBOT_ATK_SPEED_MULT = 0.72;
export const TAKAYO_MISSILE_MOVE_SPEED_MULT = 0.55;
export const TAKAYO_ROBOT_E_CD = 4.2;

export interface TakayoEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
  atkDebuffTimer: number;
}

export interface TakayoUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  chestPos: Vec2;
  mouseWorld: Vec2;
  enemies: TakayoEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => void;
  applyTakayoDebuff: (enemyId: number, durationSec: number) => void;
  slamThrowEnemyBehind: (enemyId: number, destX: number, stunSec: number) => void;
  dealPhysicalDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    tag?: string
  ) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playBurst: () => void;
  playDash: () => void;
  playMissile: () => void;
}

interface ChestMissile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  life: number;
  damage: number;
  trail: Vec2[];
}

interface GrabDashState {
  active: boolean;
  startX: number;
  facing: 1 | -1;
  timer: number;
  duration: number;
  grabbedId: number | null;
}

interface ShockRing {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
}

export class TakayoController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public robotTimer = 0; // 10s Giant Robot Transformation!
  public visionTimer = 0; // 10s +20% Vision Boost (ONLY granted when normal E grabs an enemy!)
  public missileChannelTimer = 0; // 1.55s Chest Missile barrage while in Q!
  public robotScaleLerp = 1.0; // Smoothly grows 1.0 -> 1.48 during Q!
  public chestOpenRatio = 0; // 0..1 visual chest hatch open state
  public aimAngle = 0;

  private missileFireAcc = 0;
  private missilesRemaining = 0;
  private missiles: ChestMissile[] = [];
  private shockRings: ShockRing[] = [];
  private grabDash: GrabDashState = {
    active: false,
    startX: 0,
    facing: 1,
    timer: 0,
    duration: 0.28,
    grabbedId: null,
  };

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.robotTimer = 0;
    this.visionTimer = 0;
    this.missileChannelTimer = 0;
    this.robotScaleLerp = 1.0;
    this.chestOpenRatio = 0;
    this.missileFireAcc = 0;
    this.missilesRemaining = 0;
    this.missiles = [];
    this.shockRings = [];
    this.grabDash.active = false;
    this.grabDash.grabbedId = null;
    this.gfx.clear();
  }

  public isRobotActive(): boolean {
    return this.robotTimer > 0;
  }

  public isChannelingMissiles(): boolean {
    return this.missileChannelTimer > 0;
  }

  public isGrabDashing(): boolean {
    return this.grabDash.active;
  }

  public hasVisionBoost(): boolean {
    return this.visionTimer > 0 || this.robotTimer > 0;
  }

  public getPvpMissiles(): Array<{ x: number; y: number }> {
    return this.missiles.map((m) => ({ x: m.x, y: m.y }));
  }

  public getBonusArmor(): number {
    return this.robotTimer > 0 ? TAKAYO_ROBOT_BONUS_ARMOR : 0;
  }

  public getBonusMagicArmor(): number {
    return this.robotTimer > 0 ? TAKAYO_ROBOT_BONUS_MAGIC_ARMOR : 0;
  }

  public getDamageMult(): number {
    return this.robotTimer > 0 ? TAKAYO_ROBOT_DMG_MULT : 1.0;
  }

  public getAttackSpeedMult(): number {
    return this.robotTimer > 0 ? TAKAYO_ROBOT_ATK_SPEED_MULT : 1.0;
  }

  public getMoveSpeedMult(): number {
    if (this.missileChannelTimer > 0) return TAKAYO_MISSILE_MOVE_SPEED_MULT;
    return this.robotTimer > 0 ? 0.92 : 1.0;
  }

  /** Normal E: Dash forward — MUST grab an enemy to flip-slam them behind, apply -20% ATK +5% Phys Vuln 10s, and widen vision +20%! */
  public startGrabDashE(playerX: number, facing: 1 | -1): void {
    this.grabDash = {
      active: true,
      startX: playerX,
      facing,
      timer: 0,
      duration: 0.28,
      grabbedId: null,
    };
  }

  /** Q: Transform into Giant Mecha Robot for 10s (+60 Armor, +55% Burst DMG, -28% AtkSpd, +20% Vision) */
  public activateRobotQ(
    playerX: number,
    playerY: number,
    enemies: TakayoEnemyTarget[],
    ctx: Pick<
      TakayoUpdateContext,
      'damageMult' | 'dealPhysicalDamage' | 'addShake' | 'spawnAuraRing' | 'spawnFloatingText' | 'pushEvent' | 'playBurst'
    >
  ): void {
    this.robotTimer = TAKAYO_ROBOT_DURATION;
    this.grabDash.active = false;
    this.shockRings.push({
      x: playerX,
      y: playerY - 62,
      life: 0.45,
      maxLife: 0.45,
      radius: 260,
      color: 0x6366f1,
    });
    ctx.spawnAuraRing(playerX, playerY - 62, 0x38bdf8, 220);
    ctx.spawnAuraRing(playerX, playerY - 62, 0xef4444, 150);
    ctx.addShake(22);
    ctx.playBurst();

    const burstDmg = Math.round(44 * ctx.damageMult);
    for (const e of enemies) {
      if (e.state === 'death') continue;
      if (Math.abs(e.x - playerX) <= 290 && Math.abs(e.y - playerY) <= 145) {
        const dir = e.x >= playerX ? 1 : -1;
        // Blast nearby enemies outward to long range + 1.0s Stun!
        ctx.dealPhysicalDamage(
          e.id,
          burstDmg,
          dir * (e.isBoss ? 360 : 720),
          e.isBoss ? -90 : -230,
          e.isBoss ? 0 : 1.0,
          true,
          'BẬT XA & CHOÁNG 1s!'
        );
      }
    }
    ctx.spawnFloatingText(playerX, playerY - 148, 'ROBOT ĐẠI CỠ! ĐẨY VĂNG + CHOÁNG 1s!', 0x93c5fd, 21);
    ctx.pushEvent('Q: BIẾN HÌNH ROBOT ĐẠI CỠ (10s) — BẤM [E] MỞ NGỰC BẮN TÊN LỬA!');
  }

  /** E while in Q: Open chest hatch & fire 10 homing/cursor-aimed missiles continuously (-45% move speed)! */
  public startChestMissilesE(pushEvent: (label: string) => void): void {
    this.missileChannelTimer = 1.55;
    this.missilesRemaining = 10;
    this.missileFireAcc = 0.08; // Fire first missile almost immediately!
    pushEvent('E [ROBOT]: MỞ NGỰC XẢ 10 TÊN LỬA THEO HƯỚNG CHUỘT (-45% TỐC CHẠY)!');
  }

  /** Shockwave bonus on every Robot basic slam! */
  public spawnRobotPunchShockwave(x: number, y: number, color = 0x38bdf8): void {
    this.shockRings.push({
      x,
      y,
      life: 0.28,
      maxLife: 0.28,
      radius: 135,
      color,
    });
  }

  public update(dt: number, ctx: TakayoUpdateContext): void {
    // 1. Robot Form & Vision timers
    if (this.robotTimer > 0) {
      this.robotTimer = Math.max(0, this.robotTimer - dt);
      if (this.robotTimer <= 0) {
        this.missileChannelTimer = 0;
        this.missilesRemaining = 0;
        ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 52, 0x818cf8, 120);
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 120, 'HẾT DẠNG ROBOT', 0x94a3b8, 16);
      }
    }
    if (this.visionTimer > 0) {
      this.visionTimer = Math.max(0, this.visionTimer - dt);
    }

    const targetScale = this.robotTimer > 0 ? 1.48 : 1.0;
    this.robotScaleLerp += (targetScale - this.robotScaleLerp) * Math.min(1, dt * 8.5);

    const targetChest = this.missileChannelTimer > 0 ? 1 : 0;
    this.chestOpenRatio += (targetChest - this.chestOpenRatio) * Math.min(1, dt * 11);

    this.aimAngle = Math.atan2(ctx.mouseWorld.y - ctx.chestPos.y, ctx.mouseWorld.x - ctx.chestPos.x);

    // 2. Normal E: Grab-Dash -> Must catch an enemy to slam backward & unlock +20% Vision!
    if (this.grabDash.active) {
      this.grabDash.timer += dt;
      const t = Math.min(1, this.grabDash.timer / this.grabDash.duration);
      const dashDist = 315;
      const curX = Math.max(
        ctx.arenaLeft + 55,
        Math.min(ctx.arenaRight - 55, this.grabDash.startX + this.grabDash.facing * dashDist * t)
      );
      ctx.movePlayerTo(curX, ctx.playerY, this.grabDash.facing, true);

      // Scan for first enemy in grab reach!
      let caught: TakayoEnemyTarget | null = null;
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - curX) <= 72 && Math.abs(e.y - ctx.playerY) <= 100) {
          caught = e;
          break;
        }
      }

      if (caught) {
        this.grabDash.active = false;
        this.grabDash.grabbedId = caught.id;
        // Apply -20% ATK & +5% Physical Vulnerability for 10s AND unlock +20% Vision for 10s!
        this.visionTimer = TAKAYO_VISION_DURATION;
        ctx.applyTakayoDebuff(caught.id, TAKAYO_DEBUFF_DURATION);

        const slamDestX = Math.max(
          ctx.arenaLeft + 70,
          Math.min(ctx.arenaRight - 70, curX - this.grabDash.facing * 205)
        );
        const slamDmg = Math.round((caught.isBoss ? 46 : 38) * ctx.damageMult);
        if (!caught.isBoss) {
          ctx.slamThrowEnemyBehind(caught.id, slamDestX, 0.95);
          ctx.dealPhysicalDamage(caught.id, slamDmg, -this.grabDash.facing * 220, -140, 0.95, true, 'VẬT NGÃ!');
          // Secondary shockwave damaging nearby enemies at landing spot
          for (const other of ctx.enemies) {
            if (other.state === 'death' || other.id === caught.id) continue;
            if (Math.abs(other.x - slamDestX) <= 115) {
              ctx.dealPhysicalDamage(other.id, Math.round(slamDmg * 0.55), -this.grabDash.facing * 180, -110, 0.45, false);
            }
          }
          this.shockRings.push({ x: slamDestX, y: ctx.groundY - 12, life: 0.34, maxLife: 0.34, radius: 145, color: 0xef4444 });
        } else {
          // Boss rule: immune to hard throw/stun -> crushing impact + 25% slow + debuffs still apply!
          ctx.dealPhysicalDamage(caught.id, slamDmg, this.grabDash.facing * 140, -60, 0, true, 'PHÁ CÔNG -20% ATK!');
          this.shockRings.push({ x: caught.x, y: ctx.groundY - 16, life: 0.34, maxLife: 0.34, radius: 155, color: 0xef4444 });
        }
        ctx.addEnergy(16);
        ctx.addShake(15);
        ctx.playBurst();
        ctx.spawnAuraRing(curX, ctx.playerY - 52, 0x38bdf8, 125);
        ctx.spawnFloatingText(caught.x, caught.y - 126, '-20% ATK (10s) • +5% ST VẬT LÝ!', 0xfca5a5, 18);
        ctx.spawnFloatingText(curX, ctx.playerY - 144, '+20% TẦM NHÌN (10s)!', 0x38bdf8, 19);
        ctx.pushEvent('VẬT NGÃ THÀNH CÔNG — -20% ATK ĐỊCH (10s) & +20% TẦM NHÌN!');
      } else if (t >= 1) {
        // Missed grab: NO vision boost!
        this.grabDash.active = false;
        ctx.spawnFloatingText(curX, ctx.playerY - 108, 'TRƯỢT VẬT!', 0x94a3b8, 16);
      }
    }

    // 3. Chest Missile Barrage (E while in Q Robot Form!)
    if (this.missileChannelTimer > 0) {
      this.missileChannelTimer = Math.max(0, this.missileChannelTimer - dt);
      this.missileFireAcc -= dt;
      if (this.missileFireAcc <= 0 && this.missilesRemaining > 0) {
        this.missileFireAcc = 0.135;
        this.missilesRemaining--;
        const spread = (Math.random() - 0.5) * 0.14;
        const angle = this.aimAngle + spread;
        const speed = 1120;
        this.missiles.push({
          x: ctx.chestPos.x + Math.cos(angle) * 20,
          y: ctx.chestPos.y + Math.sin(angle) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          angle,
          life: 1.45,
          damage: Math.round(25 * ctx.damageMult),
          trail: [{ x: ctx.chestPos.x, y: ctx.chestPos.y }],
        });
        ctx.playMissile();
        ctx.addShake(4.5);
      }
    }

    // 4. Update flying Chest Missiles
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.life -= dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 9) m.trail.shift();

      let exploded = m.life <= 0 || m.y >= ctx.groundY - 4 || m.x < ctx.arenaLeft || m.x > ctx.arenaRight;
      if (!exploded) {
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - m.x) <= 44 && Math.abs(e.y - 48 - m.y) <= 62) {
            exploded = true;
            break;
          }
        }
      }

      if (exploded) {
        const blastR = 92 * Math.max(1, ctx.vfxScale * 0.9);
        this.shockRings.push({ x: m.x, y: Math.min(ctx.groundY - 8, m.y), life: 0.24, maxLife: 0.24, radius: blastR, color: 0xef4444 });
        ctx.addShake(7);
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          const dist = Math.hypot(e.x - m.x, e.y - 46 - m.y);
          if (dist <= blastR) {
            const kbDir = e.x >= m.x ? 1 : -1;
            ctx.dealPhysicalDamage(e.id, m.damage, kbDir * 170, -85, 0, false, 'TÊN LỬA');
          }
        }
        this.missiles.splice(i, 1);
      }
    }

    // 5. Update shock rings
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      this.shockRings[i].life -= dt;
      if (this.shockRings[i].life <= 0) this.shockRings.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: TakayoUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // Chest Missile Aim Laser Guide while channeling in Q!
    if (this.missileChannelTimer > 0) {
      const len = 360;
      const ex = ctx.chestPos.x + Math.cos(this.aimAngle) * len;
      const ey = ctx.chestPos.y + Math.sin(this.aimAngle) * len;
      g.moveTo(ctx.chestPos.x, ctx.chestPos.y)
        .lineTo(ex, ey)
        .stroke({ width: 2.5, color: 0xef4444, alpha: 0.52 });
      g.circle(ctx.chestPos.x, ctx.chestPos.y, 18 + Math.sin(ctx.clock * 40) * 4)
        .fill({ color: 0xfef08a, alpha: 0.45 });
    }

    // Flying Chest Missiles + Fiery Plasma Exhaust Trails
    for (const m of this.missiles) {
      if (m.trail.length >= 2) {
        for (let t = 1; t < m.trail.length; t++) {
          const frac = t / m.trail.length;
          g.moveTo(m.trail[t - 1].x, m.trail[t - 1].y)
            .lineTo(m.trail[t].x, m.trail[t].y)
            .stroke({ width: 7 * frac, color: t > m.trail.length - 3 ? 0xfef08a : 0xef4444, alpha: 0.72 * frac, cap: 'round' });
        }
      }
      const nx = Math.cos(m.angle);
      const ny = Math.sin(m.angle);
      g.moveTo(m.x - nx * 14, m.y - ny * 14)
        .lineTo(m.x + nx * 12, m.y + ny * 12)
        .stroke({ width: 6, color: 0xe0f2fe, alpha: 0.98, cap: 'round' });
      g.circle(m.x + nx * 10, m.y + ny * 10, 4.5).fill({ color: 0xef4444, alpha: 0.95 });
    }

    // Impact & Transformation Shock Rings
    for (const s of this.shockRings) {
      const p = 1 - s.life / s.maxLife;
      const alpha = 1 - p;
      const rad = s.radius * (0.28 + 0.72 * p);
      g.circle(s.x, s.y, rad).stroke({ width: 8 * alpha, color: s.color, alpha: 0.85 * alpha });
      g.circle(s.x, s.y, rad * 0.7).fill({ color: 0xfef08a, alpha: 0.22 * alpha });
    }
  }
}
