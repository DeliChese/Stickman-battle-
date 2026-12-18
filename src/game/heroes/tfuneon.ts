import { battleRandom } from '../features/duelRandom';
import type { SonLamShotPath } from './sonLam';
import { Container, Graphics } from 'pixi.js';
import { PIXELS_PER_METER } from '../arena';
import { Vec2 } from '../types';

export const TFUNEON_BASE_ATK = 31;
export const TFUNEON_MELEE_RANGE_PX = 1.5 * PIXELS_PER_METER; // 1.5 meters = 75px!
export const TFUNEON_CLOSE_Q_RANGE_PX = 2.2 * PIXELS_PER_METER; // 2.2 meters = 110px!
export const TFUNEON_SHOVE_DIST_PX = 5.0 * PIXELS_PER_METER; // 5 meters = 250px pushback!
export const TFUNEON_MAX_AMMO = 6;
export const TFUNEON_RELOAD_TIME = 1.45;
export const TFUNEON_REFLECT_PCT = 0.15; // Reflect 15% of ANY incoming damage while fortifying!
export const TFUNEON_EMPOWER_DURATION = 5.0; // 5s Empowered E & Q window!

import { segmentHitsHead, type HeadHurtbox } from '../features/hurtboxes';

export interface TFuneonEnemyTarget {
  head?: HeadHurtbox;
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

export interface TFuneonUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  muzzlePos: Vec2;
  mouseWorld: Vec2;
  enemies: TFuneonEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  baseAtk: number; // Effective baseAtk (character + gear)
  damageMult: number;
  vfxScale: number;
  clock: number;
  movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => void;
  limitDashX?: (x: number, y: number) => number;
  healPlayerPct: (pct: number) => void;
  dealSwatDamage: (
    enemyId: number,
    rawDmg: number,
    armorPenPct: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    opts?: { forceCrit?: boolean; guardBreak?: boolean; electrify?: boolean; knockdown?: boolean; tag?: string; shot?: SonLamShotPath }
  ) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playRifle: (heavy: boolean) => void;
  playSmgShot: () => void;
  playTaser: () => void;
  playShieldSlam: () => void;
  playReload: () => void;
}

interface SwatBullet {
  origin?: Vec2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  armorPenPct: number;
  isSmg: boolean;
  life: number;
  trail: Vec2[];
}

interface AirHeadbashState {
  active: boolean;
  startX: number;
  startY: number;
  facing: 1 | -1;
  timer: number;
  duration: number;
  impacted: boolean;
  empowered: boolean;
}

interface CloseCrushQState {
  active: boolean;
  timer: number;
  shieldHitDone: boolean;
  batonCrushDone: boolean;
  empowered: boolean;
}

interface ShockArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: number;
}

export class TFuneonController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public stance: 'melee' | 'ranged' = 'ranged';
  public activeBaton: 'steel' | 'electric' = 'steel';
  public ammo = TFUNEON_MAX_AMMO;
  public readonly maxAmmo = TFUNEON_MAX_AMMO;
  public reloadTimer = 0;

  // Hold E / R Fortify Stance + Suppression Rage (Ức Chế 0..100)
  public holdingE = false;
  public holdETimer = 0;
  public fortifyTimer = 0;
  public rage = 0; // 0..100
  public empoweredTimer = 0; // 5.0s Empowered E & Q window
  private empoweredUsed = false;
  public armorBuffTimer = 0; // 6.0s +25% Bonus Armor if Empowered window expires unused!

  // Ranged Q: SMG Spray until Barrel Overheat (0..100)
  public smgActive = false;
  public smgHeat = 0;
  private smgFireAcc = 0;
  private smgEmpowered = false;
  public aimAngle = 0;

  private airHeadbash: AirHeadbashState = {
    active: false,
    startX: 0,
    startY: 0,
    facing: 1,
    timer: 0,
    duration: 0.48,
    impacted: false,
    empowered: false,
  };

  private closeCrushQ: CloseCrushQState = {
    active: false,
    timer: 0,
    shieldHitDone: false,
    batonCrushDone: false,
    empowered: false,
  };

  private bullets: SwatBullet[] = [];
  private shockArcs: ShockArc[] = [];

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.stance = 'ranged';
    this.activeBaton = 'steel';
    this.ammo = TFUNEON_MAX_AMMO;
    this.reloadTimer = 0;
    this.holdingE = false;
    this.holdETimer = 0;
    this.fortifyTimer = 0;
    this.rage = 0;
    this.empoweredTimer = 0;
    this.empoweredUsed = false;
    this.armorBuffTimer = 0;
    this.smgActive = false;
    this.smgHeat = 0;
    this.smgFireAcc = 0;
    this.smgEmpowered = false;
    this.airHeadbash.active = false;
    this.closeCrushQ.active = false;
    this.bullets = [];
    this.shockArcs = [];
    this.gfx.clear();
  }

  public isFortifying(): boolean {
    return this.fortifyTimer > 0;
  }

  public getPvpBullets(): Array<{ x: number; y: number }> {
    return this.bullets.map((b) => ({ x: b.x, y: b.y }));
  }

  public isReloading(): boolean {
    return this.reloadTimer > 0;
  }

  public isBusy(): boolean {
    return this.airHeadbash.active || this.closeCrushQ.active;
  }

  public getMoveSpeedMult(): number {
    if (this.fortifyTimer > 0) return 0.32;
    if (this.smgActive) return 0.84; // Slight movement slowdown while spraying SMG!
    return 1.0;
  }

  public getBonusArmorPct(): number {
    return this.armorBuffTimer > 0 ? 0.25 : 0;
  }

  /** Incoming Damage Reduction & 15% Reflection when Fortifying! */
  public processIncomingDamage(
    rawDmg: number,
    isCloseStance: boolean,
    attackerX: number,
    playerX: number,
    playerY: number,
    spawnFloatingText: TFuneonUpdateContext['spawnFloatingText'],
    pushEvent: TFuneonUpdateContext['pushEvent']
  ): { dmgMult: number; reflectedDmg: number } {
    if (this.fortifyTimer > 0) {
      const reflected = Math.max(2, Math.round(rawDmg * TFUNEON_REFLECT_PCT));
      this.addRage(28, playerX, playerY, spawnFloatingText, pushEvent);
      this.shockArcs.push({
        x1: playerX,
        y1: playerY - 52,
        x2: attackerX,
        y2: playerY - 52,
        life: 0.24,
        maxLife: 0.24,
        color: 0xfacc15,
      });
      return { dmgMult: 0.45, reflectedDmg: reflected };
    }
    if (isCloseStance) {
      // Holding SWAT shield in CQC <= 1.5m reduces incoming damage by 22%!
      this.addRage(10, playerX, playerY, spawnFloatingText, pushEvent);
      return { dmgMult: 0.78, reflectedDmg: 0 };
    }
    return { dmgMult: 1.0, reflectedDmg: 0 };
  }

  private addRage(
    amount: number,
    px: number,
    py: number,
    spawnFloatingText: TFuneonUpdateContext['spawnFloatingText'],
    pushEvent: TFuneonUpdateContext['pushEvent']
  ): void {
    if (this.empoweredTimer > 0) return;
    this.rage = Math.min(100, this.rage + amount);
    if (this.rage >= 100) {
      this.rage = 0;
      this.empoweredTimer = TFUNEON_EMPOWER_DURATION;
      this.empoweredUsed = false;
      spawnFloatingText(px, py - 134, 'ỨC CHẾ BÙNG PHÁT! CƯỜNG HÓA E & Q (5s)!', 0xfacc15, 20);
      pushEvent('ỨC CHẾ ĐẦY 100% — CƯỜNG HÓA CẢ E & Q TRONG 5s (KHÔNG DÙNG TỰ HỒI HP + GIÁP)!');
    }
  }

  private consumeEmpowerment(): boolean {
    if (this.empoweredTimer > 0) {
      this.empoweredUsed = true;
      return true;
    }
    return false;
  }

  /** Detect auto-switch distance: <= 1.5m (75px) => Melee Baton+Shield; > 1.5m => Tactical Rifle! */
  public evaluateDistanceStance(playerX: number, enemies: TFuneonEnemyTarget[]): 'melee' | 'ranged' {
    let minDist = Infinity;
    for (const e of enemies) {
      if (e.state === 'death') continue;
      const d = Math.abs(e.x - playerX);
      if (d < minDist) minDist = d;
    }
    // Slight hysteresis so melee combo doesn't flicker right at 75px boundary
    const threshold = this.stance === 'melee' ? TFUNEON_MELEE_RANGE_PX + 16 : TFUNEON_MELEE_RANGE_PX;
    this.stance = minDist <= threshold ? 'melee' : 'ranged';
    if (this.stance === 'melee') this.activeBaton = 'steel';
    return this.stance;
  }

  public isEnemyWithinCloseQ(playerX: number, enemies: TFuneonEnemyTarget[]): boolean {
    for (const e of enemies) {
      if (e.state === 'death') continue;
      if (Math.abs(e.x - playerX) <= TFUNEON_CLOSE_Q_RANGE_PX) return true;
    }
    return false;
  }

  /** Ranged Basic (> 1.5m): High-Damage Tactical Rifle Shot (6 rounds + reload timer!) */
  public fireRifleShot(ctx: TFuneonUpdateContext): boolean {
    if (this.reloadTimer > 0) {
      ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 108, 'ĐANG NẠP ĐẠN...', 0x93c5fd, 15);
      return false;
    }
    if (this.ammo <= 0) {
      this.startReload(ctx);
      return false;
    }

    this.ammo--;
    const ox = ctx.muzzlePos.x;
    const oy = ctx.muzzlePos.y;
    const dx = ctx.mouseWorld.x - ox;
    const dy = ctx.mouseWorld.y - oy;
    const angle = Math.abs(dx) < 10 && Math.abs(dy) < 10 ? (ctx.playerFacing === 1 ? 0 : Math.PI) : Math.atan2(dy, dx);
    const speed = 1520;
    const dmg = Math.round(ctx.baseAtk * 1.18 * ctx.damageMult); // High-damage assault rifle round!

    this.bullets.push({
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage: dmg,
      armorPenPct: 0.1,
      isSmg: false,
      life: 0.9,
      trail: [{ x: ox, y: oy }],
    });
    ctx.playRifle(false);
    ctx.addShake(6);

    if (this.ammo <= 0) {
      this.startReload(ctx);
    }
    return true;
  }

  public startReload(ctx: Pick<TFuneonUpdateContext, 'playerX' | 'playerY' | 'spawnFloatingText' | 'playReload'>): void {
    if (this.reloadTimer > 0 || this.ammo >= this.maxAmmo) return;
    this.reloadTimer = TFUNEON_RELOAD_TIME;
    ctx.playReload();
    ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 114, 'NẠP ĐẠN SÚNG TRƯỜNG...', 0x60a5fa, 15);
  }

  /** Ground Tap E: SWAT Shield Shove 5m (250px) + Electric Stun Baton Shock! */
  public triggerShockShoveE(ctx: TFuneonUpdateContext): void {
    const emp = this.consumeEmpowerment();
    this.activeBaton = 'electric';
    const range = emp ? 175 : 145;
    const dmg = Math.round((emp ? 52 : 40) * ctx.damageMult);
    ctx.playShieldSlam();
    ctx.playTaser();
    ctx.addShake(15);
    ctx.spawnAuraRing(ctx.playerX + ctx.playerFacing * 56, ctx.playerY - 48, 0x38bdf8, range);

    let hitAny = false;
    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      const dx = e.x - ctx.playerX;
      if (dx * ctx.playerFacing >= -24 && Math.abs(dx) <= range && Math.abs(e.y - ctx.playerY) <= 105) {
        hitAny = true;
        // Shove back 5 meters (~250px impulse / push!) + Electric Shock!
        const pushSpeed = e.isBoss ? 290 : 720; // Translates to ~5m shove across floor!
        ctx.dealSwatDamage(
          e.id,
          dmg,
          0.12,
          ctx.playerFacing * pushSpeed,
          e.isBoss ? -40 : -115,
          e.isBoss ? 0 : emp ? 1.15 : 0.75,
          true,
          { electrify: true, tag: emp ? 'CHÍCH ĐIỆN 5M+!' : 'ĐẨY 5M + CHÍCH ĐIỆN!' }
        );
        this.shockArcs.push({
          x1: ctx.playerX + ctx.playerFacing * 36,
          y1: ctx.playerY - 52,
          x2: e.x,
          y2: e.y - 48,
          life: 0.34,
          maxLife: 0.34,
          color: 0x38bdf8,
        });
      }
    }
    if (hitAny) {
      ctx.addEnergy(14);
      ctx.pushEvent(emp ? 'E CƯỜNG HÓA: ĐẨY LÙI 5M + SỐC ĐIỆN MẠNH!' : 'E: LÁ CHẮN ĐẨY 5M + DÙI CUI ĐIỆN!');
    }
  }

  /** Air E: Dive from outside smashing straight onto enemy skull -> 2.0s Stun & Knockdown if unblocked! */
  public startAirHeadbashE(playerX: number, playerY: number, facing: 1 | -1): void {
    const emp = this.consumeEmpowerment();
    this.activeBaton = 'steel';
    this.airHeadbash = {
      active: true,
      startX: playerX,
      startY: playerY,
      facing,
      timer: 0,
      duration: 0.44,
      impacted: false,
      empowered: emp,
    };
  }

  /** Hold E / [R]: Plant SWAT Shield deeply -> -55% DMG, Reflect 15% of ANY DMG, Build Suppression Rage! */
  public startFortify(ctx: Pick<TFuneonUpdateContext, 'playerX' | 'playerY' | 'spawnAuraRing' | 'playShieldSlam' | 'pushEvent'>): void {
    this.fortifyTimer = 2.4;
    this.smgActive = false;
    ctx.playShieldSlam();
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 46, 0x3b82f6, 108);
    ctx.pushEvent('THỦ SÂU SWAT — GIẢM 55% ST • PHẢN 15% MỌI ST & TÍCH ỨC CHẾ!');
  }

  public stopFortify(): void {
    this.fortifyTimer = 0;
  }

  /** Close Q (<= 2.2m): Shield Bash -> Flexed Arm Heavy Baton Crush (190% BaseAtk CRIT + 1.6s Stun)! */
  public startCloseCrushQ(ctx: Pick<TFuneonUpdateContext, 'playerX' | 'playerY' | 'spawnAuraRing' | 'playShieldSlam' | 'pushEvent'>): void {
    const emp = this.consumeEmpowerment();
    this.activeBaton = 'steel';
    this.fortifyTimer = 0;
    this.smgActive = false;
    this.closeCrushQ = {
      active: true,
      timer: 0,
      shieldHitDone: false,
      batonCrushDone: false,
      empowered: emp,
    };
    ctx.playShieldSlam();
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 52, 0xfacc15, 130);
    ctx.pushEvent(
      emp
        ? 'Q CẬN CHIẾN [CƯỜNG HÓA]: ĐẬP KHIÊN → GỒNG DÙI CUI ÁP CHẾ!'
        : 'Q CẬN CHIẾN: ĐẬP KHIÊN → GỒNG DÙI CUI ÁP CHẾ (190% BASE ATK CRIT)!'
    );
  }

  /** Ranged Q (> 2.2m): Draw SMG & Spray toward cursor until Barrel Overheat (+20% Phys Pen, +50 DMG, slight slow)! */
  public startSmgSprayQ(ctx: Pick<TFuneonUpdateContext, 'playerX' | 'playerY' | 'spawnAuraRing' | 'playReload' | 'pushEvent'>): void {
    const emp = this.consumeEmpowerment();
    this.fortifyTimer = 0;
    this.smgActive = true;
    this.smgHeat = 0;
    this.smgFireAcc = 0.04;
    this.smgEmpowered = emp;
    this.ammo = this.maxAmmo;
    this.reloadTimer = 0;
    ctx.playReload();
    ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 52, 0x60a5fa, 135);
    ctx.pushEvent(
      emp
        ? 'Q TẦM XA [CƯỜNG HÓA]: TIỂU LIÊN SẤY NÓNG NÒNG (+20% XUYÊN GIÁP • +50 ST)!'
        : 'Q TẦM XA: RÚT TIỂU LIÊN SẤY THEO CHUỘT TỚI KHI NÓNG NÒNG (+20% XUYÊN GIÁP • +50 ST)!'
    );
  }

  public update(dt: number, ctx: TFuneonUpdateContext): void {
    // 1. Auto-update CQC vs Ranged stance
    this.evaluateDistanceStance(ctx.playerX, ctx.enemies);
    this.aimAngle = Math.atan2(ctx.mouseWorld.y - ctx.muzzlePos.y, ctx.mouseWorld.x - ctx.muzzlePos.x);

    // 2. Reload timer
    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - dt);
      if (this.reloadTimer <= 0) {
        this.ammo = this.maxAmmo;
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 108, 'ĐẦY ĐẠN (6/6)!', 0x60a5fa, 15);
      }
    }

    // 3. Fortify Stance timer (passive rage trickle while holding shield!)
    if (this.fortifyTimer > 0) {
      this.fortifyTimer = Math.max(0, this.fortifyTimer - dt);
      this.addRage(10 * dt, ctx.playerX, ctx.playerY, ctx.spawnFloatingText, ctx.pushEvent);
    }

    // 4. Empowered E & Q 5s window -> If unused on expiry, heal 15% Max HP + +25% Armor (6s)!
    if (this.empoweredTimer > 0) {
      this.empoweredTimer = Math.max(0, this.empoweredTimer - dt);
      if (this.empoweredTimer <= 0 && !this.empoweredUsed) {
        this.armorBuffTimer = 6.0;
        ctx.healPlayerPct(0.15);
        ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 50, 0x4ade80, 130);
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 128, 'HỒI 15% HP & +25% GIÁP (6s)!', 0x4ade80, 19);
        ctx.pushEvent('ỨC CHẾ CHUYỂN HÓA — TỰ HỒI 15% HP & +25% GIÁP!');
      }
    }
    if (this.armorBuffTimer > 0) {
      this.armorBuffTimer = Math.max(0, this.armorBuffTimer - dt);
    }

    // 5. Air E Headbash Dive!
    if (this.airHeadbash.active) {
      const ab = this.airHeadbash;
      ab.timer += dt;
      const t = Math.min(1, ab.timer / ab.duration);
      const nextX = Math.max(ctx.arenaLeft + 55, Math.min(ctx.arenaRight - 55, ab.startX + ab.facing * 240 * t));
      const curY = ab.startY + (ctx.groundY - ab.startY) * (t * t);
      const curX = ctx.limitDashX?.(nextX, curY) ?? nextX;
      ctx.movePlayerTo(curX, curY, ab.facing, t < 0.85);

      if (!ab.impacted && (curY >= ctx.groundY - 12 || t >= 0.92)) {
        ab.impacted = true;
        ab.active = false;
        ctx.playShieldSlam();
        ctx.addShake(18);
        ctx.spawnAuraRing(curX + ab.facing * 26, ctx.groundY - 16, 0xfacc15, 145);
        const dmg = Math.round((ab.empowered ? 58 : 44) * ctx.damageMult);
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - (curX + ab.facing * 24)) <= 125 && Math.abs(e.y - ctx.groundY) <= 110) {
            const blocked = e.state === 'block';
            if (blocked) {
              ctx.dealSwatDamage(e.id, Math.round(dmg * 0.55), 0.2, ab.facing * 180, -40, 0, true, {
                guardBreak: true,
                tag: 'PHÁ CHẮN!',
              });
            } else {
              // Unblocked Headbash -> 2.0s Stun & Knockdown to the floor!
              ctx.dealSwatDamage(e.id, dmg, 0.15, ab.facing * 210, -140, e.isBoss ? 0 : 2.0, true, {
                knockdown: !e.isBoss,
                tag: e.isBoss ? 'ĐẬP ĐẦU!' : 'CHOÁNG 2s & NGÃ ĐẤT!',
              });
            }
          }
        }
        ctx.pushEvent('AIR E: ĐẬP ĐẦU ÁP CHẾ!');
      }
    }

    // 6. Close-Range Q: Shield Slam -> Flexed Arm Heavy Baton Crush (190% BaseAtk CRIT + Stun!)
    if (this.closeCrushQ.active) {
      const cq = this.closeCrushQ;
      cq.timer += dt;

      if (!cq.shieldHitDone && cq.timer >= 0.16) {
        cq.shieldHitDone = true;
        ctx.playShieldSlam();
        ctx.addShake(14);
        ctx.spawnAuraRing(ctx.playerX + ctx.playerFacing * 56, ctx.playerY - 52, 0x3b82f6, 125);
        const bashDmg = Math.round((cq.empowered ? 36 : 28) * ctx.damageMult);
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - (ctx.playerX + ctx.playerFacing * 60)) <= 125) {
            ctx.dealSwatDamage(e.id, bashDmg, 0.15, ctx.playerFacing * 60, -35, e.isBoss ? 0 : 0.7, true, {
              guardBreak: true,
              tag: 'ĐẬP KHIÊN!',
            });
          }
        }
      }

      if (!cq.batonCrushDone && cq.timer >= 0.5) {
        cq.batonCrushDone = true;
        ctx.playShieldSlam();
        ctx.addShake(25);
        ctx.spawnAuraRing(ctx.playerX + ctx.playerFacing * 68, ctx.groundY - 22, 0xfacc15, 175);
        // Formula requested: baseAtk + 90% * baseAtk = 190% baseAtk Guaranteed CRIT!
        const empMult = cq.empowered ? 1.3 : 1.0;
        const crushDmg = Math.round((ctx.baseAtk + ctx.baseAtk * 0.9) * ctx.damageMult * empMult);
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - (ctx.playerX + ctx.playerFacing * 68)) <= 150) {
            ctx.dealSwatDamage(e.id, crushDmg, 0.25, ctx.playerFacing * 280, -175, e.isBoss ? 0 : 1.6, true, {
              forceCrit: true,
              guardBreak: true,
              tag: 'ÁP CHẾ CRIT 190%!',
            });
          }
        }
      }

      if (cq.timer >= 0.82) {
        cq.active = false;
      }
    }

    // 7. Ranged Q: SMG Spray toward cursor until Barrel Overheat (0 -> 100)!
    if (this.smgActive) {
      const heatRate = this.smgEmpowered ? 34 : 40; // ~2.5s (or 2.9s empowered) continuous spray!
      this.smgHeat = Math.min(100, this.smgHeat + heatRate * dt);
      this.smgFireAcc -= dt;
      if (this.smgFireAcc <= 0) {
        this.smgFireAcc = 0.115; // Rapid SMG cadence (~22 rounds before overheat!)
        const spread = (battleRandom() - 0.5) * 0.1;
        const ang = this.aimAngle + spread;
        const spd = 1480;
        // +50 Bonus Damage scaling + +20% Physical Armor Pen!
        const perRoundDmg = Math.round(((ctx.baseAtk + 50) * 0.34) * ctx.damageMult * (this.smgEmpowered ? 1.25 : 1.0));
        this.bullets.push({
          x: ctx.muzzlePos.x,
          y: ctx.muzzlePos.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          damage: perRoundDmg,
          armorPenPct: 0.2, // +20% Physical Armor Penetration!
          isSmg: true,
          life: 0.85,
          trail: [{ x: ctx.muzzlePos.x, y: ctx.muzzlePos.y }],
        });
        ctx.playSmgShot();
        ctx.addShake(3.8);
      }

      if (this.smgHeat >= 100) {
        this.smgActive = false;
        this.smgHeat = 0;
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 120, 'NÓNG NÒNG TIỂU LIÊN!', 0xfb923c, 18);
      }
    }

    // 8. Update Rifle & SMG Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const previous = { x: b.x, y: b.y };
      const origin = b.origin ?? (b.origin = previous);
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 6) b.trail.shift();

      let hit = b.life <= 0 || b.y >= ctx.groundY - 4 || b.x < ctx.arenaLeft || b.x > ctx.arenaRight;
      if (!hit) {
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if ((Math.abs(e.x - b.x) <= 34 && Math.abs(e.y - 48 - b.y) <= 56) ||
            segmentHitsHead(e.head, previous, b, 5)) {
            hit = true;
            const kbDir = b.vx >= 0 ? 1 : -1;
            ctx.dealSwatDamage(
              e.id,
              b.damage,
              b.armorPenPct,
              kbDir * (b.isSmg ? 65 : 145),
              -20,
              0,
              !b.isSmg,
              {
                tag: b.isSmg ? 'SMG +20%PEN' : 'SÚNG TRƯỜNG',
                shot: b.isSmg ? undefined : { from: origin, to: { x: b.x, y: b.y } },
              }
            );
            if (!b.isSmg) ctx.addEnergy(9);
            break;
          }
        }
      }
      if (hit) {
        this.bullets.splice(i, 1);
      }
    }

    // 9. Update shock arcs
    for (let i = this.shockArcs.length - 1; i >= 0; i--) {
      this.shockArcs[i].life -= dt;
      if (this.shockArcs[i].life <= 0) this.shockArcs.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: TFuneonUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // 1. Fortify SWAT Energy Barrier Dome + 15% Reflect Aura
    if (this.fortifyTimer > 0) {
      const sx = ctx.playerX + ctx.playerFacing * 28;
      const sy = ctx.playerY - 48;
      const pulse = 0.85 + Math.sin(ctx.clock * 16) * 0.15;
      g.moveTo(sx, sy - 46)
        .lineTo(sx, sy + 44)
        .stroke({ width: 14 * pulse, color: 0x3b82f6, alpha: 0.45, cap: 'round' });
      g.moveTo(sx, sy - 44)
        .lineTo(sx, sy + 42)
        .stroke({ width: 4.5, color: 0xfacc15, alpha: 0.92, cap: 'round' });
    }

    // 2. SMG Overheat Barrel Glow & Laser Aim Line!
    if (this.smgActive) {
      const heatFrac = this.smgHeat / 100;
      const col = heatFrac > 0.7 ? 0xef4444 : 0xfacc15;
      const ex = ctx.muzzlePos.x + Math.cos(this.aimAngle) * 440;
      const ey = ctx.muzzlePos.y + Math.sin(this.aimAngle) * 440;
      g.moveTo(ctx.muzzlePos.x, ctx.muzzlePos.y)
        .lineTo(ex, ey)
        .stroke({ width: 2, color: col, alpha: 0.42 });
      g.circle(ctx.muzzlePos.x, ctx.muzzlePos.y, 10 + heatFrac * 12).fill({ color: col, alpha: 0.35 + heatFrac * 0.45 });
    }

    // 3. Flying Rifle / SMG Tracer Bullets
    for (const b of this.bullets) {
      if (b.trail.length >= 2) {
        const tail = b.trail[0];
        g.moveTo(tail.x, tail.y)
          .lineTo(b.x, b.y)
          .stroke({ width: b.isSmg ? 3.5 : 5.5, color: b.isSmg ? 0xfacc15 : 0x60a5fa, alpha: 0.85, cap: 'round' });
      }
      g.circle(b.x, b.y, b.isSmg ? 3.5 : 4.8).fill({ color: 0xfef9c3, alpha: 0.98 });
    }

    // 4. Electric Stun Baton & Shield Reflect Arcs!
    for (const a of this.shockArcs) {
      const al = a.life / a.maxLife;
      const mx = (a.x1 + a.x2) * 0.5 + (battleRandom() - 0.5) * 26;
      const my = (a.y1 + a.y2) * 0.5 + (battleRandom() - 0.5) * 24;
      g.moveTo(a.x1, a.y1)
        .lineTo(mx, my)
        .lineTo(a.x2, a.y2)
        .stroke({ width: 6 * al, color: a.color, alpha: 0.78 * al, cap: 'round', join: 'round' });
      g.moveTo(a.x1, a.y1)
        .lineTo(mx, my)
        .lineTo(a.x2, a.y2)
        .stroke({ width: 2.2 * al, color: 0xffffff, alpha: 0.96 * al, cap: 'round', join: 'round' });
    }
  }
}
