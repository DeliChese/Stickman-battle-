import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';

export const JURAEN_BASE_ATK = 25;
export const JURAEN_E_SLAM_BASE_DMG = 150;
export const JURAEN_E_STUN_SEC = 1.0;
export const JURAEN_Q_RANGE_PX = 1180; // ~23.6m (much longer than ChinD 10m!)
export const JURAEN_Q_RADAR_SPEED = 4.9; // Faster sweep than ChinD!
export const JURAEN_Q_SPEAR_SPEED = 2200;
export const JURAEN_SPEAR_PICKUP_RADIUS = 82;

export interface JuraenEnemyTarget {
  id: number;
  x: number;
  y: number;
  scale: number;
  hp: number;
  maxHp: number;
  armor: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
}

export interface JuraenUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  muzzlePos: Vec2;
  mouseWorld: Vec2;
  enemies: JuraenEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  skillEMaxCd: number;
  clock: number;
  rawDt: number;
  dealDirectDamage: (
    enemyId: number,
    rawDmg: number,
    armorPenPct: number,
    knockbackX: number,
    knockbackY: number,
    heavy: boolean,
    tag?: string
  ) => void;
  stunEnemy: (enemyId: number, durationSec: number) => void;
  executeHeadshot: (enemyId: number, hitX: number, hitY: number) => void;
  movePlayerTo: (x: number, y: number, facing: 1 | -1, spawnGhost?: boolean) => void;
  finishLeapLanding: () => void;
  finishAimQFire: () => void;
  setSkillECooldown: (cd: number) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playShoot: (heavy: boolean) => void;
  playSlash: (comboStep: number) => void;
  playDash: () => void;
  playBurst: () => void;
}

interface PressureBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  traveled: number;
  maxDist: number;
  baseDmg: number;
  maxHits: number;
  hitIds: Set<number>;
  isVentWeak: boolean;
  isEmpowered: boolean;
  isCrit: boolean;
  trail: Vec2[];
}

interface HookMotionState {
  active: boolean;
  phase: 'extend' | 'pull' | 'missRetract';
  startX: number;
  startY: number;
  tipX: number;
  tipY: number;
  targetEnemyId: number | null;
  facing: 1 | -1;
  timer: number;
  duration: number;
}

interface LeapDiveState {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  peakHeight: number;
  facing: 1 | -1;
  timer: number;
  duration: number;
}

interface ThrownSpearState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  traveled: number;
  maxDist: number;
  hitIds: Set<number>;
  trail: Vec2[];
}

interface StuckSpearState {
  x: number;
  y: number;
  angle: number;
}

interface ShockwaveRingVfx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: number;
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 0.0001) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

export class JuraenController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly markGfx = new Graphics();

  public form: 'lance' | 'cannon' = 'lance';
  public hasLance = true;
  public ammo = 4;
  public readonly maxAmmo = 4;
  private lanceHitsCounter = 0;

  public heat = 0; // 0..100
  public overheatTimer = 0; // 3.0s -> -35% lance attack speed
  public critShotTimer = 0; // Bonus crit window
  public transformCooldown = 0; // 0.6s
  private heatDecayIdleTimer = 0;

  // E — Targeted Parabolic Leap Slam (Lance Form!)
  public aimingE = false;
  public aimETimer = 0;
  private aimEPreviewX = 0;
  private leap: LeapDiveState = {
    active: false,
    startX: 0,
    startY: 0,
    targetX: 0,
    peakHeight: 200,
    facing: 1,
    timer: 0,
    duration: 0.65,
  };

  // Q — High-Speed Long-Range Radar Spear Throw (Headshot = Instant Kill, loses lance!)
  public aimingQ = false;
  public aimQTimer = 0;
  public readonly aimQMaxTime = 2.6;
  private radarPhase = 0;
  private aimQFacing: 1 | -1 = 1;
  private thrownSpear: ThrownSpearState | null = null;
  private stuckSpear: StuckSpearState | null = null;

  // Target Marks (3.0s duration per enemy)
  private targetMarks = new Map<number, number>();
  private enemyPosCache = new Map<number, Vec2>();

  // Active projectiles & visual effects
  private bullets: PressureBullet[] = [];
  private shockwaves: ShockwaveRingVfx[] = [];
  private leapTrail: Array<{ x: number; y: number; life: number }> = [];

  private hook: HookMotionState = {
    active: false,
    phase: 'extend',
    startX: 0,
    startY: 0,
    tipX: 0,
    tipY: 0,
    targetEnemyId: null,
    facing: 1,
    timer: 0,
    duration: 0.14,
  };

  constructor() {
    this.gfx.blendMode = 'add';
    this.markGfx.blendMode = 'add';
    this.container.addChild(this.markGfx);
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.form = 'lance';
    this.hasLance = true;
    this.ammo = this.maxAmmo;
    this.lanceHitsCounter = 0;
    this.heat = 0;
    this.overheatTimer = 0;
    this.critShotTimer = 0;
    this.transformCooldown = 0;
    this.heatDecayIdleTimer = 0;
    this.aimingE = false;
    this.aimETimer = 0;
    this.leap.active = false;
    this.aimingQ = false;
    this.aimQTimer = 0;
    this.radarPhase = 0;
    this.thrownSpear = null;
    this.stuckSpear = null;
    this.targetMarks.clear();
    this.enemyPosCache.clear();
    this.bullets = [];
    this.shockwaves = [];
    this.leapTrail = [];
    this.hook.active = false;
    this.gfx.clear();
    this.markGfx.clear();
  }

  public isHighPressure(): boolean {
    return this.heat >= 60 && this.overheatTimer <= 0;
  }

  public getLanceSpeedMult(): number {
    return this.overheatTimer > 0 ? 0.65 : 1.0;
  }

  public isQDashWindowOpen(): boolean {
    return false;
  }

  public getQDashWindowTimer(): number {
    return 0;
  }

  public getPvpFxState(): {
    bullets: Array<{ x: number; y: number }>;
    spear: { x: number; y: number; angle: number } | null;
  } {
    const sp = this.thrownSpear
      ? { x: this.thrownSpear.x, y: this.thrownSpear.y, angle: this.thrownSpear.angle }
      : this.stuckSpear
      ? { x: this.stuckSpear.x, y: this.stuckSpear.y, angle: this.stuckSpear.angle }
      : null;
    return {
      bullets: this.bullets.map((b) => ({ x: b.x, y: b.y })),
      spear: sp,
    };
  }

  public isQActive(): boolean {
    return this.aimingQ;
  }

  public isHookActive(): boolean {
    return this.hook.active;
  }

  public isLeaping(): boolean {
    return this.leap.active;
  }

  public isBusy(): boolean {
    return this.leap.active || this.hook.active || this.aimingQ;
  }

  public getRadarAngle(): number {
    // Sweeps swiftly between -0.74 rad (~-42° up) and +0.36 rad (~+21° down)
    const mid = -0.19;
    const amp = 0.55;
    return mid + Math.sin(this.radarPhase) * amp;
  }

  public getStuckSpearPos(): Vec2 | null {
    return this.stuckSpear ? { x: this.stuckSpear.x, y: this.stuckSpear.y } : null;
  }

  /** [R] Toggle Lance (or Dagger if disarmed) <-> Cannon (0.6s CD) */
  public toggleForm(
    playerX: number,
    playerY: number,
    spawnAuraRing: (x: number, y: number, color: number, radius: number) => void,
    spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void
  ): boolean {
    if (this.transformCooldown > 0 || this.leap.active || this.hook.active || this.aimingQ) return false;
    if (this.aimingE) {
      this.aimingE = false;
      this.aimETimer = 0;
    }
    this.transformCooldown = 0.6;
    this.form = this.form === 'lance' ? 'cannon' : 'lance';
    const isCannon = this.form === 'cannon';
    spawnAuraRing(playerX, playerY - 48, isCannon ? 0xfacc15 : 0x14b8a6, 76);
    spawnFloatingText(
      playerX,
      playerY - 102,
      isCannon
        ? 'CHUYỂN: PHÁO ÁP SUẤT!'
        : this.hasLance
        ? 'CHUYỂN: XÍCH THƯƠNG!'
        : 'CHUYỂN: DAO GĂM (CHƯA NHẶT GIÁO)!',
      isCannon ? 0xfef08a : 0x2dd4bf,
      16
    );
    return true;
  }

  /** Called whenever a Lance melee hit lands: applies Target Mark (3s), +12 Heat, every 3 hits +1 Ammo! */
  public onLanceHit(
    enemyId: number,
    playerX: number,
    playerY: number,
    spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void,
    pushEvent: (label: string) => void
  ): void {
    this.heatDecayIdleTimer = 0;
    this.targetMarks.set(enemyId, 3.0);

    this.lanceHitsCounter++;
    if (this.lanceHitsCounter >= 3) {
      this.lanceHitsCounter = 0;
      if (this.ammo < this.maxAmmo) {
        this.ammo++;
        spawnFloatingText(playerX, playerY - 112, '+1 ĐẠN ÁP SUẤT!', 0xfef08a, 16);
      }
    }

    if (this.overheatTimer <= 0 && this.hasLance) {
      this.heat = Math.min(100, this.heat + 12);
      if (this.heat >= 100) {
        this.overheatTimer = 3.0;
        spawnFloatingText(playerX, playerY - 126, 'QUÁ NHIỆT! (-35% TỐC THƯƠNG)', 0xfb923c, 18);
        pushEvent('QUÁ NHIỆT — BẮN PHÁO ĐỂ XẢ NHIỆT NGAY!');
      }
    }
  }

  /** Fire Cannon basic shot (ground or aerial): uses 1 Ammo (or weak 9 DMG Vent Shot if 0 ammo!) */
  public fireCannonShot(
    origin: Vec2,
    facing: 1 | -1,
    isAir: boolean,
    aimTarget: Vec2 | null,
    spawnAuraRing: (x: number, y: number, color: number, radius: number) => void,
    spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void
  ): { isWeakVent: boolean; isCrit: boolean } {
    this.heatDecayIdleTimer = 0;
    let dx: number = facing;
    let dy = isAir ? 0.42 : 0;

    if (aimTarget && !isAir) {
      const adx = aimTarget.x - origin.x;
      const ady = aimTarget.y - origin.y;
      if (Math.abs(adx) > 20) {
        const len = Math.hypot(adx, ady) || 1;
        dx = adx / len;
        dy = Math.max(-0.42, Math.min(0.42, ady / len));
      }
    }
    const norm = Math.hypot(dx, dy) || 1;
    dx /= norm;
    dy /= norm;

    const hasAmmo = this.ammo > 0;
    let isEmpowered = false;
    let isCrit = false;

    if (hasAmmo) {
      this.ammo--;
      if (this.heat >= 60 && this.overheatTimer <= 0) {
        isEmpowered = true;
      }
      this.heat = Math.max(0, this.heat - 18);
      if (this.overheatTimer > 0) {
        this.overheatTimer = 0;
        spawnFloatingText(origin.x, origin.y - 68, 'XẢ QUÁ NHIỆT!', 0x2dd4bf, 16);
      }
      if (this.critShotTimer > 0) {
        this.critShotTimer = 0;
        isCrit = true;
      }
    }

    let baseDmg = hasAmmo ? (isAir ? 26 : 24) : 9;
    if (isEmpowered) baseDmg = Math.round(baseDmg * 1.15);
    if (isCrit) baseDmg = Math.round(baseDmg * 1.4);

    const speed = hasAmmo ? 1400 : 1050;
    this.bullets.push({
      x: origin.x,
      y: origin.y,
      vx: dx * speed,
      vy: dy * speed,
      traveled: 0,
      maxDist: hasAmmo ? 700 : 450,
      baseDmg,
      maxHits: hasAmmo ? 2 : 1,
      hitIds: new Set(),
      isVentWeak: !hasAmmo,
      isEmpowered,
      isCrit,
      trail: [{ x: origin.x, y: origin.y }],
    });

    spawnAuraRing(origin.x, origin.y, isCrit ? 0xfef08a : isEmpowered ? 0xfb923c : 0x2dd4bf, hasAmmo ? 48 : 28);
    return { isWeakVent: !hasAmmo, isCrit };
  }

  /** Step 1 of Lance E: Enter Pin-Position Aiming mode (click anywhere on the map to launch parabolic dive!) */
  public startELeapAim(
    playerX: number,
    mouseX: number,
    arenaLeft: number,
    arenaRight: number
  ): boolean {
    if (!this.hasLance || this.form !== 'lance' || this.leap.active || this.aimingQ) return false;
    this.aimingE = true;
    this.aimETimer = 4.5;
    this.aimEPreviewX = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, mouseX || playerX + 260));
    return true;
  }

  public cancelELeapAim(): void {
    this.aimingE = false;
    this.aimETimer = 0;
  }

  /** Step 2 of Lance E: Confirm pinned X and launch parabolic arc leap dive from ANY distance! */
  public confirmELeap(
    playerX: number,
    playerY: number,
    targetX: number,
    arenaLeft: number,
    arenaRight: number,
    playDash: () => void,
    pushEvent: (label: string) => void
  ): { facing: 1 | -1; duration: number } {
    this.aimingE = false;
    this.aimETimer = 0;
    const clampedX = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, targetX));
    const dist = Math.abs(clampedX - playerX);
    const facing: 1 | -1 = clampedX >= playerX ? 1 : -1;
    const duration = Math.max(0.46, Math.min(0.92, 0.44 + dist / 1450));
    const peakHeight = Math.max(165, Math.min(420, 155 + dist * 0.26));

    this.leap = {
      active: true,
      startX: playerX,
      startY: playerY,
      targetX: clampedX,
      peakHeight,
      facing,
      timer: 0,
      duration,
    };
    playDash();
    pushEvent('BỔ NHÀO VÒNG CUNG — 150 ST & CHOÁNG 1S!');
    return { facing, duration };
  }

  /** E in Cannon Form: Fire Hook Chain up to 450px (9m) -> pull Juraen into enemy for 40 DMG (50% Armor Pen), switch to melee & refund +1 Ammo! */
  public triggerEHook(
    playerX: number,
    playerY: number,
    facing: 1 | -1,
    enemies: JuraenEnemyTarget[],
    playDash: () => void
  ): { hitTarget: boolean } {
    let best: JuraenEnemyTarget | null = null;
    let bestDist = 450;
    for (const e of enemies) {
      if (e.state === 'death') continue;
      const dx = (e.x - playerX) * facing;
      if (dx >= 15 && dx <= bestDist && Math.abs(e.y - playerY) <= 145) {
        bestDist = dx;
        best = e;
      }
    }

    this.hook = {
      active: true,
      phase: best ? 'extend' : 'missRetract',
      startX: playerX,
      startY: playerY - 48,
      tipX: best ? best.x : playerX + facing * 360,
      tipY: best ? best.y - 48 : playerY - 48,
      targetEnemyId: best ? best.id : null,
      facing,
      timer: 0,
      duration: best ? 0.1 : 0.24,
    };
    playDash();
    return { hitTarget: Boolean(best) };
  }

  /** Q — Start High-Speed Long-Range Radar Spear Aim (requires Lance in hand!) */
  public startQAim(facing: 1 | -1): boolean {
    if (!this.hasLance || this.leap.active || this.hook.active || this.aimingQ) return false;
    this.aimingE = false;
    this.form = 'lance';
    this.aimingQ = true;
    this.aimQTimer = this.aimQMaxTime;
    this.aimQFacing = facing;
    this.radarPhase = -0.3; // Start near upper-mid sweep
    return true;
  }

  /** Q — Fire Spear along exact locked radar angle (loses lance until picked up!) */
  public fireQSpear(
    playerX: number,
    playerY: number,
    facing: 1 | -1,
    playShoot: (heavy: boolean) => void,
    spawnAuraRing: (x: number, y: number, color: number, radius: number) => void,
    pushEvent: (label: string) => void
  ): void {
    const relAngle = this.getRadarAngle();
    this.aimingQ = false;
    this.aimQTimer = 0;
    this.hasLance = false; // Disarms Juraen — must fight with Dagger or [R] Cannon until picked up!
    this.stuckSpear = null;

    const worldAngle = facing === 1 ? relAngle : Math.PI - relAngle;
    const originX = playerX + facing * 24;
    const originY = playerY - 56;
    const vx = Math.cos(worldAngle) * JURAEN_Q_SPEAR_SPEED;
    const vy = Math.sin(worldAngle) * JURAEN_Q_SPEAR_SPEED;

    this.thrownSpear = {
      x: originX,
      y: originY,
      vx,
      vy,
      angle: worldAngle,
      traveled: 0,
      maxDist: JURAEN_Q_RANGE_PX,
      hitIds: new Set(),
      trail: [{ x: originX, y: originY }],
    };

    playShoot(true);
    spawnAuraRing(originX, originY, 0xfef08a, 96);
    pushEvent('PHI GIÁO ĐOẠT MỆNH! (NHẶT GIÁO HOẶC [R] SANG PHÁO)');
  }

  public update(dt: number, ctx: JuraenUpdateContext): void {
    // Cache enemy positions for rendering marks
    this.enemyPosCache.clear();
    for (const e of ctx.enemies) {
      if (e.state !== 'death') {
        this.enemyPosCache.set(e.id, { x: e.x, y: e.y });
      } else {
        this.targetMarks.delete(e.id);
      }
    }

    // Timers & passive heat cooling
    if (this.transformCooldown > 0) this.transformCooldown = Math.max(0, this.transformCooldown - dt);
    if (this.critShotTimer > 0) this.critShotTimer = Math.max(0, this.critShotTimer - dt);
    if (this.overheatTimer > 0) {
      this.overheatTimer = Math.max(0, this.overheatTimer - dt);
      if (this.overheatTimer <= 0 && this.heat >= 100) {
        this.heat = 75;
      }
    }
    this.heatDecayIdleTimer += dt;
    if (this.heatDecayIdleTimer >= 0.7 && this.heat > 0 && this.overheatTimer <= 0) {
      this.heat = Math.max(0, this.heat - 6 * dt);
    }

    for (const [id, t] of this.targetMarks) {
      if (t - dt <= 0) this.targetMarks.delete(id);
      else this.targetMarks.set(id, t - dt);
    }

    // 0A. Update Pin-Aim E Preview
    if (this.aimingE) {
      this.aimEPreviewX = Math.max(ctx.arenaLeft + 65, Math.min(ctx.arenaRight - 65, ctx.mouseWorld.x));
      this.aimETimer -= ctx.rawDt;
      if (this.aimETimer <= 0) {
        this.aimingE = false;
        this.aimETimer = 0;
      }
    }

    // 0B. Update Fast Radar Q Aiming (uses real-time rawDt during slow-mo!)
    if (this.aimingQ) {
      this.radarPhase += ctx.rawDt * JURAEN_Q_RADAR_SPEED;
      this.aimQTimer = Math.max(0, this.aimQTimer - ctx.rawDt);
      if (this.aimQTimer <= 0) {
        this.fireQSpear(
          ctx.playerX,
          ctx.playerY,
          this.aimQFacing,
          ctx.playShoot,
          ctx.spawnAuraRing,
          ctx.pushEvent
        );
        ctx.finishAimQFire();
      }
    }

    // 1. Update Pressure Bullets (Cannon Form)
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const stepX = b.vx * dt;
      const stepY = b.vy * dt;
      b.x += stepX;
      b.y += stepY;
      b.traveled += Math.hypot(stepX, stepY);
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();

      let remove = b.traveled >= b.maxDist || b.y >= ctx.groundY + 4;

      for (const e of ctx.enemies) {
        if (e.state === 'death' || b.hitIds.has(e.id)) continue;
        if (Math.abs(e.x - b.x) <= 44 && Math.abs(e.y - 48 - b.y) <= 58) {
          b.hitIds.add(e.id);
          let dmg = Math.round(b.baseDmg * ctx.damageMult);
          let tag: string | undefined = b.isCrit ? 'CHÍ MẠNG +40%!' : b.isEmpowered ? 'ÁP SUẤT CAO!' : undefined;

          if (!b.isVentWeak && this.targetMarks.has(e.id)) {
            this.targetMarks.delete(e.id);
            const bonusScale = e.isBoss ? 0.6 * 0.7 : 0.6;
            dmg = Math.round(dmg * (1 + bonusScale));
            tag = 'KÍCH NỔ DẤU +60%!';
            ctx.spawnAuraRing(e.x, e.y - 48, 0xfacc15, 92);
            ctx.addShake(10);
          }

          ctx.dealDirectDamage(
            e.id,
            dmg,
            b.isVentWeak ? 0 : 0.15,
            Math.sign(b.vx) * (b.isCrit ? 220 : 120),
            -40,
            b.isCrit || Boolean(tag),
            tag
          );

          if (b.hitIds.size >= b.maxHits) {
            remove = true;
            break;
          }
        }
      }

      if (remove) this.bullets.splice(i, 1);
    }

    // 2. Update Lance E Parabolic Leap Dive -> 150 DMG + 1.0s Stun + Far Knockback!
    if (this.leap.active) {
      this.leap.timer += dt;
      const t = Math.min(1, this.leap.timer / this.leap.duration);
      const curX = this.leap.startX + (this.leap.targetX - this.leap.startX) * t;
      const baseLineY = this.leap.startY + (ctx.groundY - this.leap.startY) * t;
      const arcOffset = 4 * this.leap.peakHeight * t * (1 - t);
      const curY = baseLineY - arcOffset;

      ctx.movePlayerTo(curX, curY, this.leap.facing, t > 0.1 && t < 0.95);
      this.leapTrail.push({ x: curX, y: curY - 46, life: 0.28 });

      if (t >= 1) {
        this.leap.active = false;
        ctx.movePlayerTo(this.leap.targetX, ctx.groundY, this.leap.facing, false);

        const impactX = this.leap.targetX;
        const slamRadius = 175 * ctx.vfxScale;
        const slamDmg = Math.round(JURAEN_E_SLAM_BASE_DMG * ctx.damageMult);

        this.shockwaves.push({
          x: impactX,
          y: ctx.groundY - 8,
          radius: 26,
          maxRadius: slamRadius + 55,
          life: 0.36,
          maxLife: 0.36,
          color: 0x2dd4bf,
        });
        this.shockwaves.push({
          x: impactX,
          y: ctx.groundY - 8,
          radius: 16,
          maxRadius: slamRadius,
          life: 0.28,
          maxLife: 0.28,
          color: 0xfef08a,
        });

        let hitCount = 0;
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          const dist = Math.abs(e.x - impactX);
          if (dist <= slamRadius && Math.abs(e.y - ctx.groundY) <= 135) {
            hitCount++;
            this.targetMarks.set(e.id, 3.0);
            const pushDir: 1 | -1 = e.x === impactX ? this.leap.facing : e.x > impactX ? 1 : -1;
            ctx.dealDirectDamage(
              e.id,
              slamDmg,
              0.3,
              pushDir * 640, // Strong knockback sending enemies flying far away!
              -280,
              true,
              'BỔ NHÀO 150!'
            );
            ctx.stunEnemy(e.id, JURAEN_E_STUN_SEC);
          }
        }

        ctx.spawnAuraRing(impactX, ctx.groundY - 22, 0xfacc15, slamRadius);
        ctx.addShake(26);
        ctx.playBurst();
        if (hitCount > 0) {
          ctx.addEnergy(16);
          ctx.spawnFloatingText(impactX, ctx.groundY - 128, `CHOÁNG 1s! (${hitCount} ĐỊCH)`, 0xfef08a, 22);
        }
        ctx.finishLeapLanding();
      }
    }

    // 3. Update Cannon E Hook Chain motion
    if (this.hook.active) {
      this.hook.timer += dt;
      if (this.hook.phase === 'extend') {
        if (this.hook.timer >= this.hook.duration) {
          this.hook.phase = 'pull';
          this.hook.timer = 0;
          this.hook.duration = 0.24;
          this.hook.startX = ctx.playerX;
          this.hook.startY = ctx.playerY;
        }
      } else if (this.hook.phase === 'pull') {
        const target = ctx.enemies.find((e) => e.id === this.hook.targetEnemyId && e.state !== 'death');
        const destX = target ? target.x - this.hook.facing * 56 : this.hook.tipX - this.hook.facing * 56;
        const t = Math.min(1, this.hook.timer / this.hook.duration);
        const curX = this.hook.startX + (destX - this.hook.startX) * t;
        ctx.movePlayerTo(curX, ctx.groundY, this.hook.facing, t > 0.25 && t < 0.85);
        if (target) {
          this.hook.tipX = target.x;
          this.hook.tipY = target.y - 48;
        }
        if (t >= 1) {
          this.hook.active = false;
          this.form = 'lance';
          if (this.ammo < this.maxAmmo) this.ammo++;
          if (target) {
            this.targetMarks.set(target.id, 3.0);
            const pierceDmg = Math.round((this.hasLance ? 40 : 24) * ctx.damageMult);
            ctx.dealDirectDamage(target.id, pierceDmg, 0.5, this.hook.facing * 260, -145, true, 'XUYÊN 50% GIÁP!');
            ctx.spawnAuraRing(target.x, target.y - 48, 0x2dd4bf, 108);
            ctx.playSlash(4);
            ctx.addShake(15);
            ctx.pushEvent('MÓC XÍCH ÁP SÁT — HOÀN +1 ĐẠN!');
          }
        }
      } else {
        if (this.hook.timer >= this.hook.duration) {
          this.hook.active = false;
          ctx.setSkillECooldown(ctx.skillEMaxCd * 0.5);
          ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 102, 'MÓC HỤT — HOÀN 50% CD E', 0x94a3b8, 15);
        }
      }
    }

    // 4. Update Thrown Q Spear (Headshot = Instant Kill! Body = +15% Base ATK! Plants into ground!)
    if (this.thrownSpear) {
      const sp = this.thrownSpear;
      const prevX = sp.x;
      const prevY = sp.y;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      // Subtle realistic gravity drop only after traveling far so spear eventually lands on floor
      sp.vy += 260 * dt;
      sp.angle = Math.atan2(sp.vy, sp.vx);
      sp.traveled += Math.hypot(sp.x - prevX, sp.y - prevY);
      sp.trail.push({ x: sp.x, y: sp.y });
      if (sp.trail.length > 10) sp.trail.shift();

      for (const e of ctx.enemies) {
        if (e.state === 'death' || sp.hitIds.has(e.id)) continue;
        // Exact Head Hitbox (top of stickman head: y - 80 * scale, radius 21 * scale)
        const headX = e.x;
        const headY = e.y - 80 * e.scale;
        const headRad = 21 * e.scale;
        const headDistSq = pointToSegmentDistSq(headX, headY, prevX, prevY, sp.x, sp.y);

        if (headDistSq <= headRad * headRad) {
          sp.hitIds.add(e.id);
          ctx.executeHeadshot(e.id, headX, headY);
          ctx.spawnAuraRing(headX, headY, 0xef4444, 145);
          ctx.addShake(28);
          ctx.playBurst();
          continue;
        }

        // Body Hitbox (below head to feet): +15% over base ATK only!
        const bodyX = e.x;
        const bodyY = e.y - 36 * e.scale;
        const bodyDistSq = pointToSegmentDistSq(bodyX, bodyY, prevX, prevY, sp.x, sp.y);
        if (bodyDistSq <= (34 * e.scale) * (34 * e.scale)) {
          sp.hitIds.add(e.id);
          const bodyDmg = Math.round(JURAEN_BASE_ATK * 1.3 * ctx.damageMult);
          ctx.dealDirectDamage(
            e.id,
            bodyDmg,
            0.2,
            Math.sign(sp.vx) * 210,
            -80,
            false,
            'TRÚNG THÂN (+15% ATK)'
          );
          ctx.spawnAuraRing(bodyX, bodyY, 0x2dd4bf, 72);
          ctx.playSlash(3);
          ctx.addShake(8);
        }
      }

      const hitGround = sp.y >= ctx.groundY - 4;
      const hitWall = sp.x <= ctx.arenaLeft + 55 || sp.x >= ctx.arenaRight - 55;
      const maxRangeReached = sp.traveled >= sp.maxDist;

      if (hitGround || hitWall || maxRangeReached) {
        const plantX = Math.max(ctx.arenaLeft + 70, Math.min(ctx.arenaRight - 70, sp.x));
        this.stuckSpear = {
          x: plantX,
          y: ctx.groundY,
          angle: hitGround ? sp.angle : Math.sign(sp.vx) >= 0 ? 0.55 : Math.PI - 0.55,
        };
        this.thrownSpear = null;
        ctx.spawnAuraRing(plantX, ctx.groundY - 12, 0x2dd4bf, 88);
        ctx.spawnFloatingText(plantX, ctx.groundY - 76, 'GIÁO ĐÃ CẮM — CHẠY LẠI NHẶT!', 0xfef08a, 15);
      }
    }

    // 5. Auto-Pickup Stuck Spear when Juraen runs close!
    if (!this.hasLance && this.stuckSpear) {
      const dx = Math.abs(ctx.playerX - this.stuckSpear.x);
      const dy = Math.abs(ctx.playerY - this.stuckSpear.y);
      if (dx <= JURAEN_SPEAR_PICKUP_RADIUS && dy <= 95) {
        const pickX = this.stuckSpear.x;
        this.hasLance = true;
        this.stuckSpear = null;
        this.ammo = Math.min(this.maxAmmo, this.ammo + 1);
        ctx.spawnAuraRing(pickX, ctx.groundY - 38, 0xfef08a, 105);
        ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 116, 'NHẶT LẠI XÍCH THƯƠNG! (+1 ĐẠN)', 0x2dd4bf, 18);
        ctx.playDash();
        ctx.pushEvent('ĐÃ NHẶT LẠI XÍCH THƯƠNG!');
      }
    }

    // Decay transient VFX
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.leapTrail.length - 1; i >= 0; i--) {
      this.leapTrail[i].life -= dt;
      if (this.leapTrail[i].life <= 0) this.leapTrail.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: JuraenUpdateContext): void {
    const g = this.gfx;
    const mg = this.markGfx;
    g.clear();
    mg.clear();
    const clock = ctx.clock;

    // 1. Render Rotating Target Marks on Marked Enemies
    for (const [enemyId, remain] of this.targetMarks) {
      const pos = this.enemyPosCache.get(enemyId);
      if (!pos) continue;
      const cx = pos.x;
      const cy = pos.y - 52;
      const r = 26 + Math.sin(clock * 10) * 2.5;
      const alpha = Math.min(1, remain / 0.5);
      const rot = clock * 2.8;
      for (let k = 0; k < 4; k++) {
        const a = rot + (k * Math.PI) / 2;
        const ix = cx + Math.cos(a) * (r * 0.58);
        const iy = cy + Math.sin(a) * (r * 0.58);
        const ox = cx + Math.cos(a) * (r * 1.12);
        const oy = cy + Math.sin(a) * (r * 1.12);
        mg.moveTo(ix, iy).lineTo(ox, oy).stroke({
          width: 3,
          color: 0xfacc15,
          alpha: 0.92 * alpha,
          cap: 'round',
        });
      }
      mg.circle(cx, cy, r * 0.78).stroke({ width: 1.8, color: 0x2dd4bf, alpha: 0.78 * alpha });
    }

    // 2. Render Pin-Position E Ground Reticle + Parabolic Arc Preview!
    if (this.aimingE) {
      const tx = this.aimEPreviewX;
      const ty = ctx.groundY;
      const dist = Math.abs(tx - ctx.playerX);
      const peakH = Math.max(165, Math.min(420, 155 + dist * 0.26));
      const pulse = 0.75 + Math.sin(clock * 18) * 0.25;

      // Dashed parabolic trajectory preview
      const steps = 18;
      for (let i = 0; i < steps; i += 2) {
        const t1 = i / steps;
        const t2 = Math.min(1, (i + 1) / steps);
        const x1 = ctx.playerX + (tx - ctx.playerX) * t1;
        const y1 = ctx.playerY - 40 + (ty - (ctx.playerY - 40)) * t1 - 4 * peakH * t1 * (1 - t1);
        const x2 = ctx.playerX + (tx - ctx.playerX) * t2;
        const y2 = ctx.playerY - 40 + (ty - (ctx.playerY - 40)) * t2 - 4 * peakH * t2 * (1 - t2);
        g.moveTo(x1, y1).lineTo(x2, y2).stroke({
          width: 3.5,
          color: 0x2dd4bf,
          alpha: 0.85 * pulse,
          cap: 'round',
        });
      }

      // Ground slam zone impact ellipse & crosshair pin!
      g.ellipse(tx, ty - 4, 165, 22).fill({ color: 0x14b8a6, alpha: 0.14 * pulse });
      g.ellipse(tx, ty - 4, 165, 22).stroke({ width: 2.5, color: 0xfacc15, alpha: 0.88 * pulse });
      g.ellipse(tx, ty - 4, 48, 8).stroke({ width: 2.2, color: 0xffffff, alpha: 0.92 });
      g.moveTo(tx, ty - 110).lineTo(tx, ty - 4).stroke({
        width: 2.6,
        color: 0xfef08a,
        alpha: 0.72 * pulse,
      });
      // Downward chevron above target pin
      g.moveTo(tx - 14, ty - 120)
        .lineTo(tx, ty - 102)
        .lineTo(tx + 14, ty - 120)
        .stroke({ width: 3.2, color: 0xfacc15, alpha: 0.95, join: 'round' });
    }

    // 3. Render Fast Long-Range Radar Q Fan & Precision Headshot Laser!
    if (this.aimingQ) {
      const ox = ctx.playerX + this.aimQFacing * 18;
      const oy = ctx.playerY - 56;
      const minA = -0.74;
      const maxA = 0.36;
      const curA = this.getRadarAngle();
      const worldA = this.aimQFacing === 1 ? curA : Math.PI - curA;
      const startW = this.aimQFacing === 1 ? minA : Math.PI - maxA;
      const endW = this.aimQFacing === 1 ? maxA : Math.PI - minA;
      const previewR = 540;

      // Safe PixiJS v8 wedge: moveTo origin -> lineTo arc start -> arc -> closePath
      g.moveTo(ox, oy)
        .lineTo(ox + Math.cos(startW) * previewR, oy + Math.sin(startW) * previewR)
        .arc(ox, oy, previewR, startW, endW)
        .lineTo(ox, oy)
        .fill({ color: 0x14b8a6, alpha: 0.12 });

      // Sweeping full-range precision sight line (1180px!)
      const ex = ox + Math.cos(worldA) * JURAEN_Q_RANGE_PX;
      const ey = oy + Math.sin(worldA) * JURAEN_Q_RANGE_PX;
      g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 8, color: 0x2dd4bf, alpha: 0.35, cap: 'round' });
      g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 2.6, color: 0xfef08a, alpha: 0.96, cap: 'round' });

      // Highlight enemy HEADS inside range so player sees crisp headshot targets!
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        const hx = e.x;
        const hy = e.y - 80 * e.scale;
        const dist = Math.hypot(hx - ox, hy - oy);
        if (dist <= JURAEN_Q_RANGE_PX) {
          g.circle(hx, hy, 18 * e.scale).stroke({ width: 1.8, color: 0xef4444, alpha: 0.72 });
        }
      }
    }

    // 4. Render Leap Dive Trail & Ground Slam Shockwaves
    for (let i = 1; i < this.leapTrail.length; i++) {
      const a = Math.max(0, this.leapTrail[i].life / 0.28);
      g.moveTo(this.leapTrail[i - 1].x, this.leapTrail[i - 1].y)
        .lineTo(this.leapTrail[i].x, this.leapTrail[i].y)
        .stroke({ width: 18 * a, color: 0x14b8a6, alpha: 0.4 * a, cap: 'round' });
      g.moveTo(this.leapTrail[i - 1].x, this.leapTrail[i - 1].y)
        .lineTo(this.leapTrail[i].x, this.leapTrail[i].y)
        .stroke({ width: 6 * a, color: 0xfef08a, alpha: 0.9 * a, cap: 'round' });
    }
    for (const sw of this.shockwaves) {
      const prog = 1 - sw.life / sw.maxLife;
      const rad = sw.radius + (sw.maxRadius - sw.radius) * prog;
      const alpha = Math.max(0, sw.life / sw.maxLife);
      g.ellipse(sw.x, sw.y, rad, rad * 0.2).stroke({ width: 5 * alpha, color: sw.color, alpha: 0.9 * alpha });
    }

    // 5. Render Pressure Shots (Cannon Bullets)
    for (const b of this.bullets) {
      const outerCol = b.isCrit ? 0xfacc15 : b.isEmpowered ? 0xf97316 : b.isVentWeak ? 0x64748b : 0x14b8a6;
      const coreCol = b.isVentWeak ? 0xcbd5e1 : 0xfef08a;
      const wMult = b.isCrit ? 1.5 : b.isEmpowered ? 1.28 : b.isVentWeak ? 0.65 : 1.0;

      if (b.trail.length >= 2) {
        const tail = b.trail[0];
        g.moveTo(tail.x, tail.y).lineTo(b.x, b.y).stroke({
          width: 14 * wMult,
          color: outerCol,
          alpha: 0.42,
          cap: 'round',
        });
        g.moveTo(tail.x, tail.y).lineTo(b.x, b.y).stroke({
          width: 5.5 * wMult,
          color: coreCol,
          alpha: 0.96,
          cap: 'round',
        });
      }
      g.circle(b.x, b.y, 7 * wMult).fill({ color: coreCol, alpha: 0.96 });
    }

    // 6. Render Hook Chain (E in Cannon Form)
    if (this.hook.active) {
      const ox = ctx.playerX + this.hook.facing * 18;
      const oy = ctx.playerY - 48;
      const tx = this.hook.tipX;
      const ty = this.hook.tipY;
      g.moveTo(ox, oy).lineTo(tx, ty).stroke({ width: 7, color: 0x14b8a6, alpha: 0.45, cap: 'round' });
      g.moveTo(ox, oy).lineTo(tx, ty).stroke({ width: 2.6, color: 0xfef08a, alpha: 0.96, cap: 'round' });
      for (let k = 1; k < 7; k++) {
        const f = k / 7;
        g.circle(ox + (tx - ox) * f, oy + (ty - oy) * f, 3.6).fill({ color: 0xfacc15, alpha: 0.9 });
      }
      g.circle(tx, ty, 9).stroke({ width: 3, color: 0xfef08a, alpha: 0.95 });
    }

    // 7. Render Flying Thrown Q Spear!
    if (this.thrownSpear) {
      const sp = this.thrownSpear;
      const ux = Math.cos(sp.angle);
      const uy = Math.sin(sp.angle);
      const nx = -uy;
      const ny = ux;
      if (sp.trail.length >= 2) {
        const tail = sp.trail[0];
        g.moveTo(tail.x, tail.y).lineTo(sp.x, sp.y).stroke({
          width: 18,
          color: 0x14b8a6,
          alpha: 0.45,
          cap: 'round',
        });
        g.moveTo(tail.x, tail.y).lineTo(sp.x, sp.y).stroke({
          width: 6,
          color: 0xfef08a,
          alpha: 0.96,
          cap: 'round',
        });
      }
      const bx = sp.x - ux * 62;
      const by = sp.y - uy * 62;
      const tx = sp.x + ux * 36;
      const ty = sp.y + uy * 36;
      g.moveTo(bx, by).lineTo(tx, ty).stroke({ width: 4.5, color: 0xffffff, alpha: 0.98, cap: 'round' });
      const headPoly = [
        tx + ux * 16, ty + uy * 16,
        sp.x + ux * 10 + nx * 11, sp.y + uy * 10 + ny * 11,
        sp.x + ux * 10 - nx * 11, sp.y + uy * 10 - ny * 11,
      ];
      g.poly(headPoly).fill({ color: 0xfef08a, alpha: 0.95 });
    }

    // 8. Render Planted Stuck Spear on Ground + Glowing Pickup Beacon + Direction Indicator!
    if (this.stuckSpear && !this.hasLance) {
      const st = this.stuckSpear;
      const pulse = 0.68 + Math.sin(clock * 10) * 0.32;
      const ux = Math.cos(st.angle);
      const uy = Math.sin(st.angle);
      const nx = -uy;
      const ny = ux;

      // Vertical glowing retrieval beacon
      g.moveTo(st.x, st.y).lineTo(st.x, st.y - 160).stroke({
        width: 14 * pulse,
        color: 0x14b8a6,
        alpha: 0.22 * pulse,
      });
      g.moveTo(st.x, st.y).lineTo(st.x, st.y - 140).stroke({
        width: 3,
        color: 0xfef08a,
        alpha: 0.72 * pulse,
      });
      // Pulsing pickup circle on ground
      g.ellipse(st.x, st.y - 3, JURAEN_SPEAR_PICKUP_RADIUS * (0.88 + pulse * 0.12), 14).stroke({
        width: 2.4,
        color: 0xfacc15,
        alpha: 0.85 * pulse,
      });

      // Planted Spear shaft sticking out of ground
      const tipX = st.x + ux * 10;
      const tipY = st.y - 4;
      const buttX = st.x - ux * 88;
      const buttY = st.y - 4 - Math.abs(uy) * 78 - 22;
      g.moveTo(buttX, buttY).lineTo(tipX, tipY).stroke({ width: 5.5, color: 0x2dd4bf, alpha: 0.96, cap: 'round' });
      g.moveTo(buttX, buttY).lineTo(tipX, tipY).stroke({ width: 2.2, color: 0xfef08a, alpha: 0.98, cap: 'round' });
      g.circle(buttX, buttY, 5).fill({ color: 0xfacc15, alpha: 0.95 });
      // Spearhead flare near ground
      const wingPoly = [
        tipX, tipY,
        tipX - ux * 24 + nx * 10, tipY - 20 + ny * 10,
        tipX - ux * 24 - nx * 10, tipY - 20 - ny * 10,
      ];
      g.poly(wingPoly).stroke({ width: 2.4, color: 0xfef08a, alpha: 0.95 });

      // Directional arrow above Juraen if spear is far away
      const dx = st.x - ctx.playerX;
      if (Math.abs(dx) > 140) {
        const dir = Math.sign(dx);
        const ax = ctx.playerX + dir * 56;
        const ay = ctx.playerY - 96;
        g.moveTo(ax - dir * 10, ay - 9)
          .lineTo(ax + dir * 8, ay)
          .lineTo(ax - dir * 10, ay + 9)
          .stroke({ width: 3.2, color: 0xfacc15, alpha: 0.9 * pulse, join: 'round' });
      }
    }
  }
}
