import { Container, Graphics } from 'pixi.js';

export const TAKAYO_ROBOT_DURATION = 10.0;
export const TAKAYO_VISION_DURATION = 10.0;
export const TAKAYO_DEBUFF_DURATION = 10.0;
export const TAKAYO_ROBOT_BONUS_ARMOR = 85;
export const TAKAYO_ROBOT_BONUS_MAGIC_ARMOR = 45;
export const TAKAYO_ROBOT_MOVE_MULT = 1.08;
export const TAKAYO_ROBOT_DMG_MULT = 1.55;
export const TAKAYO_ROBOT_ATK_SPEED_MULT = 0.72;
export const TAKAYO_ROBOT_E_CD = 4.2;
export const TAKAYO_ROCKET_PUNCH = { attackScale: 2.6, stun: 1.35, reach: 138, radius: 62, thrust: 1070 } as const;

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
  enemies: TakayoEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => void;
  limitDashX?: (x: number, y: number) => number;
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
  groundPulse?: boolean;
}

export class TakayoController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public robotTimer = 0; // 10s Giant Robot Transformation!
  public visionTimer = 0; // 10s +20% Vision Boost (ONLY granted when normal E grabs an enemy!)
  public robotScaleLerp = 1.0; // Smoothly grows 1.0 -> 1.48 during Q!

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
    this.robotScaleLerp = 1.0;
    this.shockRings = [];
    this.grabDash.active = false;
    this.grabDash.grabbedId = null;
    this.gfx.clear();
  }

  public isRobotActive(): boolean {
    return this.robotTimer > 0;
  }

  public isGrabDashing(): boolean {
    return this.grabDash.active;
  }

  public hasVisionBoost(): boolean {
    return this.visionTimer > 0 || this.robotTimer > 0;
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
    return this.robotTimer > 0 ? TAKAYO_ROBOT_MOVE_MULT : 1.0;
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

  /** Q: Transform into Giant Mecha Robot for 10s (+85 Armor, +55% Burst DMG, -28% AtkSpd, +20% Vision) */
  public activateRobotQ(
    playerX: number,
    playerY: number,
    enemies: TakayoEnemyTarget[],
    ctx: Pick<
      TakayoUpdateContext,
      'damageMult' | 'dealPhysicalDamage' | 'addShake' | 'spawnFloatingText' | 'pushEvent' | 'playBurst'
    >
  ): void {
    this.robotTimer = TAKAYO_ROBOT_DURATION;
    this.grabDash.active = false;
    this.shockRings.push({
      x: playerX,
      y: playerY - 4,
      life: 0.45,
      maxLife: 0.45,
      radius: 210,
      color: 0xffca68,
      groundPulse: true,
    });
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
    ctx.pushEvent('Q: BIẾN HÌNH ROBOT ĐẠI CỠ (10s) — BẤM [E] ĐẤM TÊN LỬA!');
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
        ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 52, 0x818cf8, 120);
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 120, 'HẾT DẠNG ROBOT', 0x94a3b8, 16);
      }
    }
    if (this.visionTimer > 0) {
      this.visionTimer = Math.max(0, this.visionTimer - dt);
    }

    const targetScale = this.robotTimer > 0 ? 1.48 : 1.0;
    this.robotScaleLerp += (targetScale - this.robotScaleLerp) * Math.min(1, dt * 8.5);

    // 2. Normal E: Grab-Dash -> Must catch an enemy to slam backward & unlock +20% Vision!
    if (this.grabDash.active) {
      this.grabDash.timer += dt;
      const t = Math.min(1, this.grabDash.timer / this.grabDash.duration);
      const dashDist = 315;
      const nextX = Math.max(
        ctx.arenaLeft + 55,
        Math.min(ctx.arenaRight - 55, this.grabDash.startX + this.grabDash.facing * dashDist * t)
      );
      const curX = ctx.limitDashX?.(nextX, ctx.playerY) ?? nextX;
      ctx.movePlayerTo(curX, ctx.playerY, this.grabDash.facing, true);

      // Scan for first enemy in grab reach!
      let caught: TakayoEnemyTarget | null = null;
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - curX) <= 72 && Math.abs(e.y - ctx.playerY) <= 100 &&
          (!ctx.limitDashX || ctx.limitDashX(e.x, ctx.playerY) === e.x)) {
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
      } else if (t >= 1 || curX !== nextX) {
        // Missed grab: NO vision boost!
        this.grabDash.active = false;
        ctx.spawnFloatingText(curX, ctx.playerY - 108, 'TRƯỢT VẬT!', 0x94a3b8, 16);
      }
    }

    // 5. Update shock rings
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      this.shockRings[i].life -= dt;
      if (this.shockRings[i].life <= 0) this.shockRings.splice(i, 1);
    }

    this.render();
  }

  private render(): void {
    const g = this.gfx;
    g.clear();

    // Impact & Transformation Shock Rings
    for (const s of this.shockRings) {
      const p = 1 - s.life / s.maxLife;
      const alpha = 1 - p;
      const rad = s.radius * (0.28 + 0.72 * p);
      if (s.groundPulse) {
        g.ellipse(s.x, s.y, rad, rad * 0.10)
          .stroke({ width: 5 * alpha, color: s.color, alpha: 0.80 * alpha });
        continue;
      }
      g.circle(s.x, s.y, rad).stroke({ width: 8 * alpha, color: s.color, alpha: 0.85 * alpha });
      g.circle(s.x, s.y, rad * 0.7).fill({ color: 0xfef08a, alpha: 0.22 * alpha });
    }
  }
}
