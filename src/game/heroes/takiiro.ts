import { Container, Graphics } from 'pixi.js';

export const TAKIIRO_CONFIG = {
  // Passive: Xiềng Trọng Lực (Gravity Shackles)
  beamRangePx: 750, // 15m (1m = 50px)
  beamSpeedPx: 2350,
  beamFireInterval: 0.24,
  beamDamageScale: 0.88,
  passiveMaxStacks: 6,
  passiveStackDecaySec: 5.5,
  passiveRootDuration: 1.5,
  passiveBossSlowDuration: 1.5,
  passiveShredBasePct: 0.12,
  passiveShredLv2Pct: 0.18,
  passiveShredDuration: 4.0,
  lv2BeamBonusEnergy: 1.5,

  // [E] Ấn Kéo Vô Hình (Invisible Pull)
  ePinRangePx: 700, // 14m
  eWarningDuration: 0.28,
  ePullDuration: 0.2,
  ePullLandOffsetPx: 82,
  eSlamDamageScale: 1.65,
  eCritDmgBonus: 0.25, // +25% bonus Crit DMG on top of 100% Guaranteed Crit
  eBossSlowDuration: 1.8,
  lv3EPostureMult: 1.2,
  lv3ECdRefundSec: 1.5,

  // [R] Không Gian Lực Trường (Spatial Strike Mode)
  rBuffDuration: 12.0,
  rCooldownAfterEnd: 18.0, // Cooldown begins strictly AFTER 12s buff expires
  rMeleeAtkSpeedMult: 1.12,
  rMeleePostureMult: 1.22,
  rSphereIcd: 6.0,
  rSphereMaxTriggers: 2,
  rSphereStarterParryWindow: 0.24, // Yellow Parryable starter
  rSphereFloatDuration: 0.45,
  rSphereSpinDuration: 0.4,
  rSphereSlamDuration: 0.4,
  rSphereBossCrushDuration: 0.38,
  rSphereAoeRadius: 185,
  rSphereStunDuration: 1.0,
  rSphereBossSlowDuration: 2.0,
  rSphereDamageScale: 2.05,
  lv4RLifestealBonus: 0.05,
  lv4RCdrBonus: 0.06,
  lv4SphereDmgMult: 1.18,

  // [Q] Thiên Thạch Vô Trọng (Weightless Meteor)
  qZoneMaxRangePx: 500, // 10m
  qZoneRadiusPx: 200, // 4m
  qZoneDuration: 2.2,
  qLevitateHeightPx: 175,
  defaultVisionMult: 0.85, // -15% default map vision for Takii-ro
  qVisionZoomDivisor: 1.55, // +55% over standard (+82% over Takii-ro default vision!)
  qShieldBaseRatio: 0.15, // 15% current HP (NO invulnerability!)
  qShieldLv5Ratio: 0.22, // 22% current HP at Lv.5
  qMeteorImpactTime: 1.55,
  qMeteorDamageScale: 3.15,
  lv5MeteorDmgMult: 1.24,
  bossMarkScale: 0.7,
} as const;

export interface TakiiroTargetView {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy?: boolean;
  isDeflecting?: boolean;
  isDashingOrBlinking?: boolean;
  state: string;
}

export interface TakiiroPassiveMark {
  targetId: number;
  stacks: number;
  decayTimer: number;
  shredTimer: number;
  shredPct: number;
  rootTimer: number;
  x: number;
  y: number;
}

export interface TakiiroBeamShot {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  traveled: number;
  maxRange: number;
  damage: number;
  isCrit: boolean;
  heroLevel: number;
  hitIds: Set<number>;
}

export interface TakiiroBeamTrail {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  maxLife: number;
}

export interface TakiiroPullState {
  phase: 'warning' | 'pulling' | 'done';
  timer: number;
  targetId: number;
  targetIsBoss: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  destX: number;
  destY: number;
  casterX: number;
  casterY: number;
  facing: 1 | -1;
  heroLevel: number;
  targetHadShred: boolean;
  arenaLeft: number;
  arenaRight: number;
  groundY: number;
}

export type TakiiroSpherePhase = 'starter' | 'float' | 'spin' | 'slam' | 'boss_crush' | 'done';

export interface TakiiroSphereState {
  phase: TakiiroSpherePhase;
  timer: number;
  totalElapsed: number;
  targetId: number;
  targetIsBoss: boolean;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  anchorGroundY: number;
  facing: 1 | -1;
  heroLevel: number;
  parried: boolean;
  detonated: boolean;
  spinAngle: number;
}

export interface TakiiroMeteorQState {
  timer: number;
  duration: number;
  zoneX: number;
  zoneY: number;
  zoneRadius: number;
  casterAnchorX: number;
  casterGroundY: number;
  levitateY: number;
  meteorStartX: number;
  meteorStartY: number;
  meteorX: number;
  meteorY: number;
  impacted: boolean;
  heroLevel: number;
  shieldGranted: number;
  shieldActive: boolean;
}

export interface TakiiroShockwave {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  maxRadius: number;
  color: number;
  accent: number;
}

export interface TakiiroSpatialFistVfx {
  x: number;
  y: number;
  facing: 1 | -1;
  style: 'fist1' | 'fist2' | 'fist3' | 'air';
  scale: number;
  life: number;
  maxLife: number;
}

export interface TakiiroUpdateCallbacks {
  onBeamHit: (
    targetId: number,
    dmg: number,
    isCrit: boolean,
    passiveTriggered: boolean,
    rootSec: number,
    bossSlowSec: number,
    shredPct: number,
    shredDuration: number,
    bonusEnergy: number,
    hitX: number,
    hitY: number
  ) => void;
  onPullMoveTarget: (targetId: number, x: number, y: number) => void;
  onPullSlam: (
    targetId: number,
    isBoss: boolean,
    slamX: number,
    slamY: number,
    guaranteedCrit: boolean,
    critDmgBonus: number,
    postureMult: number,
    bossSlowSec: number,
    cdRefundSec: number
  ) => void;
  onSphereParried: (targetId: number, x: number, y: number) => void;
  onSphereMoveTarget: (targetId: number, x: number, y: number, floatActive: boolean) => void;
  onSphereDetonate: (
    centerX: number,
    centerY: number,
    radius: number,
    primaryTargetId: number,
    isBossPrimary: boolean,
    dmgMult: number,
    stunSec: number,
    bossSlowSec: number
  ) => void;
  onZeroGZoneTick: (
    zoneX: number,
    zoneY: number,
    radius: number,
    dt: number,
    progress: number
  ) => void;
  onMeteorImpact: (
    zoneX: number,
    zoneY: number,
    radius: number,
    dmgMult: number,
    applyFullShred: boolean,
    shredPct: number,
    shredDuration: number
  ) => void;
  onQEnded: (stripShieldAmount: number) => void;
  onRBuffExpired: (cooldownSec: number) => void;
}

export class TakiiroController {
  public readonly container: Container;
  private readonly gfx: Graphics;

  public targetMarks = new Map<number, TakiiroPassiveMark>();
  public beams: TakiiroBeamShot[] = [];
  public beamTrails: TakiiroBeamTrail[] = [];
  public shockwaves: TakiiroShockwave[] = [];
  public spatialFists: TakiiroSpatialFistVfx[] = [];
  private nextBeamId = 1;

  // [E] Invisible Pull state
  public pullE: TakiiroPullState | null = null;

  // [R] Spatial Strike Mode state
  public rBuffTimer = 0;
  public rCooldown = 0;
  public sphereIcd = 0;
  public sphereTriggersUsed = 0;
  public sphereSeq: TakiiroSphereState | null = null;

  // [Q] Weightless Meteor state
  public meteorQ: TakiiroMeteorQState | null = null;

  constructor() {
    this.container = new Container();
    this.gfx = new Graphics();
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.targetMarks.clear();
    this.beams = [];
    this.beamTrails = [];
    this.shockwaves = [];
    this.spatialFists = [];
    this.pullE = null;
    this.rBuffTimer = 0;
    this.rCooldown = 0;
    this.sphereIcd = 0;
    this.sphereTriggersUsed = 0;
    this.sphereSeq = null;
    this.meteorQ = null;
    this.gfx.clear();
  }

  // --- Progression & Combat Helpers ---

  public getShredPct(heroLevel: number): number {
    return heroLevel >= 2 ? TAKIIRO_CONFIG.passiveShredLv2Pct : TAKIIRO_CONFIG.passiveShredBasePct;
  }

  public getBeamBonusEnergy(heroLevel: number): number {
    return heroLevel >= 2 ? TAKIIRO_CONFIG.lv2BeamBonusEnergy : 0;
  }

  public getEPostureMult(heroLevel: number): number {
    return heroLevel >= 3 ? TAKIIRO_CONFIG.lv3EPostureMult : 1.0;
  }

  public getECdRefund(heroLevel: number, targetHadShred: boolean): number {
    return heroLevel >= 3 && targetHadShred ? TAKIIRO_CONFIG.lv3ECdRefundSec : 0;
  }

  public isSpatialRActive(): boolean {
    return this.rBuffTimer > 0;
  }

  public getSpatialAttackSpeedMult(): number {
    return this.rBuffTimer > 0 ? TAKIIRO_CONFIG.rMeleeAtkSpeedMult : 1.0;
  }

  public getSpatialPostureMult(): number {
    return this.rBuffTimer > 0 ? TAKIIRO_CONFIG.rMeleePostureMult : 1.0;
  }

  public getSpatialLifestealBonus(heroLevel: number): number {
    return this.rBuffTimer > 0 && heroLevel >= 4 ? TAKIIRO_CONFIG.lv4RLifestealBonus : 0;
  }

  public getSpatialCdrBonus(heroLevel: number): number {
    return this.rBuffTimer > 0 && heroLevel >= 4 ? TAKIIRO_CONFIG.lv4RCdrBonus : 0;
  }

  public getSphereDamageMult(heroLevel: number): number {
    return heroLevel >= 4 ? TAKIIRO_CONFIG.lv4SphereDmgMult : 1.0;
  }

  public getMeteorDamageMult(heroLevel: number): number {
    return heroLevel >= 5 ? TAKIIRO_CONFIG.lv5MeteorDmgMult : 1.0;
  }

  public getQShieldRatio(heroLevel: number): number {
    return heroLevel >= 5 ? TAKIIRO_CONFIG.qShieldLv5Ratio : TAKIIRO_CONFIG.qShieldBaseRatio;
  }

  public isUltVisionActive(): boolean {
    return this.meteorQ !== null && this.meteorQ.timer < this.meteorQ.duration;
  }

  public getTargetArmorShredPct(targetId: number): number {
    const m = this.targetMarks.get(targetId);
    if (!m || m.shredTimer <= 0) return 0;
    return m.shredPct;
  }

  public getTargetStacks(targetId: number): number {
    return this.targetMarks.get(targetId)?.stacks ?? 0;
  }

  public getTopPassiveHudState(): {
    stacks: number;
    shredRemaining: number;
    shredPct: number;
  } {
    let bestStacks = 0;
    let bestShredTimer = 0;
    let bestShredPct = 0;
    for (const m of this.targetMarks.values()) {
      if (m.stacks > bestStacks) bestStacks = m.stacks;
      if (m.shredTimer > bestShredTimer) {
        bestShredTimer = m.shredTimer;
        bestShredPct = m.shredPct;
      }
    }
    return {
      stacks: bestStacks,
      shredRemaining: bestShredTimer,
      shredPct: bestShredPct,
    };
  }

  public applyPassiveShredDirect(
    targetId: number,
    x: number,
    y: number,
    shredPct: number,
    durationSec: number
  ): void {
    const existing = this.targetMarks.get(targetId);
    if (existing) {
      existing.shredPct = Math.max(existing.shredPct, shredPct);
      existing.shredTimer = Math.max(existing.shredTimer, durationSec);
      existing.x = x;
      existing.y = y;
    } else {
      this.targetMarks.set(targetId, {
        targetId,
        stacks: 0,
        decayTimer: 0,
        shredTimer: durationSec,
        shredPct,
        rootTimer: 0,
        x,
        y,
      });
    }
  }

  public registerBeamStack(
    targetId: number,
    x: number,
    y: number,
    isBoss: boolean,
    heroLevel: number
  ): {
    stacks: number;
    triggered: boolean;
    rootSec: number;
    bossSlowSec: number;
    shredPct: number;
    shredDuration: number;
  } {
    let mark = this.targetMarks.get(targetId);
    if (!mark) {
      mark = {
        targetId,
        stacks: 0,
        decayTimer: TAKIIRO_CONFIG.passiveStackDecaySec,
        shredTimer: 0,
        shredPct: 0,
        rootTimer: 0,
        x,
        y,
      };
      this.targetMarks.set(targetId, mark);
    }
    mark.x = x;
    mark.y = y;
    mark.stacks += 1;
    mark.decayTimer = TAKIIRO_CONFIG.passiveStackDecaySec;

    if (mark.stacks >= TAKIIRO_CONFIG.passiveMaxStacks) {
      const shredPct = this.getShredPct(heroLevel);
      mark.stacks = 0;
      mark.shredPct = shredPct;
      mark.shredTimer = TAKIIRO_CONFIG.passiveShredDuration;
      mark.rootTimer = isBoss ? 0 : TAKIIRO_CONFIG.passiveRootDuration;
      this.shockwaves.push({
        x,
        y: y - 44,
        life: 0.42,
        maxLife: 0.42,
        maxRadius: 96,
        color: 0x22c55e,
        accent: 0xa855f7,
      });
      return {
        stacks: 0,
        triggered: true,
        rootSec: isBoss ? 0 : TAKIIRO_CONFIG.passiveRootDuration,
        bossSlowSec: isBoss ? TAKIIRO_CONFIG.passiveBossSlowDuration : 0,
        shredPct,
        shredDuration: TAKIIRO_CONFIG.passiveShredDuration,
      };
    }
    return {
      stacks: mark.stacks,
      triggered: false,
      rootSec: 0,
      bossSlowSec: 0,
      shredPct: 0,
      shredDuration: 0,
    };
  }

  // --- Basic Attack: Luminous Green Beam (Base Form, 15m) ---

  public fireBeam(
    originX: number,
    originY: number,
    targetX: number,
    targetY: number,
    damage: number,
    isCrit: boolean,
    heroLevel: number
  ): TakiiroBeamShot {
    const dx = targetX - originX;
    const dy = targetY - originY;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const shot: TakiiroBeamShot = {
      id: this.nextBeamId++,
      x: originX,
      y: originY,
      prevX: originX,
      prevY: originY,
      vx: ux * TAKIIRO_CONFIG.beamSpeedPx,
      vy: uy * TAKIIRO_CONFIG.beamSpeedPx,
      traveled: 0,
      maxRange: TAKIIRO_CONFIG.beamRangePx,
      damage,
      isCrit,
      heroLevel,
      hitIds: new Set<number>(),
    };
    this.beams.push(shot);
    const trailEndDist = Math.min(len, TAKIIRO_CONFIG.beamRangePx * 0.45);
    this.beamTrails.push({
      x0: originX,
      y0: originY,
      x1: originX + ux * trailEndDist,
      y1: originY + uy * trailEndDist,
      life: 0.16,
      maxLife: 0.16,
    });
    return shot;
  }

  // --- [E] Invisible Pull (Pin nearest to cursor within 14m, prioritize passive stacks) ---

  public pickPullTarget(
    casterX: number,
    cursorWorld: { x: number; y: number },
    targets: TakiiroTargetView[]
  ): TakiiroTargetView | null {
    const valid = targets.filter(
      (t) =>
        t.hp > 0 &&
        t.state !== 'death' &&
        Math.abs(t.x - casterX) <= TAKIIRO_CONFIG.ePinRangePx
    );
    if (valid.length === 0) return null;

    // Prioritize enemies with active passive stacks (or active shred) when multiple targets are within range
    const score = (t: TakiiroTargetView): number => {
      const distCursor = Math.hypot(t.x - cursorWorld.x, (t.y - 48) - cursorWorld.y);
      const mark = this.targetMarks.get(t.id);
      const stackBias = mark && mark.stacks > 0 ? -240 - mark.stacks * 25 : 0;
      const shredBias = mark && mark.shredTimer > 0 ? -120 : 0;
      return distCursor + stackBias + shredBias;
    };

    valid.sort((a, b) => score(a) - score(b));
    return valid[0];
  }

  public beginPullE(
    casterX: number,
    casterY: number,
    facing: 1 | -1,
    cursorWorld: { x: number; y: number },
    targets: TakiiroTargetView[],
    arenaLeft: number,
    arenaRight: number,
    heroLevel: number
  ): TakiiroPullState | null {
    const picked = this.pickPullTarget(casterX, cursorWorld, targets);
    if (!picked) return null;

    const pullFacing: 1 | -1 = picked.x >= casterX ? 1 : -1;
    const rawDestX = casterX + pullFacing * TAKIIRO_CONFIG.ePullLandOffsetPx;
    const destX = Math.max(arenaLeft + 60, Math.min(arenaRight - 60, rawDestX));
    const targetHadShred = this.getTargetArmorShredPct(picked.id) > 0;

    this.pullE = {
      phase: 'warning',
      timer: 0,
      targetId: picked.id,
      targetIsBoss: picked.isBoss,
      startX: picked.x,
      startY: picked.y,
      targetX: picked.x,
      targetY: picked.y,
      destX,
      destY: casterY,
      casterX,
      casterY,
      facing: pullFacing,
      heroLevel,
      targetHadShred,
      arenaLeft,
      arenaRight,
      groundY: casterY,
    };
    return this.pullE;
  }

  /** Spawns a bespoke emerald-violet spatial fist impact cone (replaces default sword slash). */
  public spawnSpatialFistVfx(
    x: number,
    y: number,
    facing: 1 | -1,
    style: 'fist1' | 'fist2' | 'fist3' | 'air',
    scale = 1
  ): void {
    const maxLife = style === 'fist3' ? 0.34 : style === 'air' ? 0.26 : 0.24;
    this.spatialFists.push({ x, y, facing, style, scale, life: maxLife, maxLife });
    if (this.spatialFists.length > 10) this.spatialFists.shift();
    if (style === 'fist3') {
      this.shockwaves.push({
        x: x + facing * 28 * scale,
        y,
        life: 0.36,
        maxLife: 0.36,
        maxRadius: 118 * scale,
        color: 0x4ade80,
        accent: 0xa855f7,
      });
    }
  }

  // --- [R] Spatial Strike Mode & Stone Sphere Slam ---

  public canActivateSpatialR(): boolean {
    return this.rBuffTimer <= 0 && this.rCooldown <= 0;
  }

  public activateSpatialR(): boolean {
    if (!this.canActivateSpatialR()) return false;
    this.rBuffTimer = TAKIIRO_CONFIG.rBuffDuration;
    this.sphereIcd = 0;
    this.sphereTriggersUsed = 0;
    this.sphereSeq = null;
    return true;
  }

  public canTriggerSphereSlam(): boolean {
    return (
      this.rBuffTimer > 0 &&
      this.sphereIcd <= 0 &&
      this.sphereTriggersUsed < TAKIIRO_CONFIG.rSphereMaxTriggers &&
      this.sphereSeq === null
    );
  }

  public startSphereSlam(
    casterX: number,
    casterY: number,
    facing: 1 | -1,
    target: TakiiroTargetView,
    groundY: number,
    heroLevel: number
  ): TakiiroSphereState | null {
    if (!this.canTriggerSphereSlam()) return null;
    this.sphereTriggersUsed += 1;
    this.sphereIcd = TAKIIRO_CONFIG.rSphereIcd;
    this.sphereSeq = {
      phase: target.isBoss ? 'boss_crush' : 'starter',
      timer: 0,
      totalElapsed: 0,
      targetId: target.id,
      targetIsBoss: target.isBoss,
      originX: casterX,
      originY: casterY,
      targetX: target.x,
      targetY: target.y,
      anchorGroundY: Math.min(groundY, target.y),
      facing,
      heroLevel,
      parried: false,
      detonated: false,
      spinAngle: 0,
    };
    return this.sphereSeq;
  }

  // --- [Q] Weightless Meteor (10m range, 4m radius, +40% camera, vulnerable shield) ---

  public beginMeteorQ(
    casterX: number,
    casterY: number,
    groundY: number,
    cursorWorld: { x: number; y: number },
    arenaLeft: number,
    arenaRight: number,
    currentHp: number,
    heroLevel: number
  ): TakiiroMeteorQState {
    const dx = cursorWorld.x - casterX;
    const clampedDx = Math.max(-TAKIIRO_CONFIG.qZoneMaxRangePx, Math.min(TAKIIRO_CONFIG.qZoneMaxRangePx, dx));
    const margin = Math.min(180, TAKIIRO_CONFIG.qZoneRadiusPx * 0.75);
    const zoneX = Math.max(arenaLeft + margin, Math.min(arenaRight - margin, casterX + clampedDx));
    const zoneY = groundY;
    const shieldGranted = Math.max(1, Math.round(Math.max(0, currentHp) * this.getQShieldRatio(heroLevel)));

    const meteorStartX = zoneX + (zoneX >= casterX ? -240 : 240);
    const meteorStartY = zoneY - 760;

    this.meteorQ = {
      timer: 0,
      duration: TAKIIRO_CONFIG.qZoneDuration,
      zoneX,
      zoneY,
      zoneRadius: TAKIIRO_CONFIG.qZoneRadiusPx,
      casterAnchorX: casterX,
      casterGroundY: Math.min(groundY, casterY),
      levitateY: Math.min(groundY, casterY),
      meteorStartX,
      meteorStartY,
      meteorX: meteorStartX,
      meteorY: meteorStartY,
      impacted: false,
      heroLevel,
      shieldGranted,
      shieldActive: true,
    };
    this.shockwaves.push({
      x: zoneX,
      y: zoneY - 12,
      life: 0.48,
      maxLife: 0.48,
      maxRadius: TAKIIRO_CONFIG.qZoneRadiusPx,
      color: 0x22c55e,
      accent: 0xa855f7,
    });
    return this.meteorQ;
  }

  public cancelMeteorQOnInterrupt(): number {
    if (!this.meteorQ) return 0;
    const strip = this.meteorQ.shieldActive ? this.meteorQ.shieldGranted : 0;
    this.meteorQ = null;
    return strip;
  }

  // --- Main Simulation Tick ---

  public update(
    dt: number,
    casterX: number,
    casterY: number,
    targets: TakiiroTargetView[],
    cooldownMult: number,
    cb: TakiiroUpdateCallbacks,
    render = true,
    clock = 0
  ): void {
    const targetMap = new Map<number, TakiiroTargetView>();
    for (const t of targets) {
      if (t.hp > 0 && t.state !== 'death') targetMap.set(t.id, t);
    }

    // 1. Passive marks & shred timers
    for (const [id, mark] of this.targetMarks) {
      const live = targetMap.get(id);
      if (live) {
        mark.x = live.x;
        mark.y = live.y;
      }
      if (mark.stacks > 0) {
        mark.decayTimer -= dt;
        if (mark.decayTimer <= 0) mark.stacks = 0;
      }
      if (mark.shredTimer > 0) mark.shredTimer = Math.max(0, mark.shredTimer - dt);
      if (mark.rootTimer > 0) mark.rootTimer = Math.max(0, mark.rootTimer - dt);
      if (mark.stacks <= 0 && mark.shredTimer <= 0 && mark.rootTimer <= 0) {
        this.targetMarks.delete(id);
      }
    }

    // 2. [R] Spatial Strike timer & post-buff 18s cooldown
    if (this.rBuffTimer > 0) {
      this.rBuffTimer = Math.max(0, this.rBuffTimer - dt);
      if (this.sphereIcd > 0) this.sphereIcd = Math.max(0, this.sphereIcd - dt);
      if (this.rBuffTimer <= 0) {
        const postCd = TAKIIRO_CONFIG.rCooldownAfterEnd * cooldownMult;
        this.rCooldown = postCd;
        cb.onRBuffExpired(postCd);
      }
    } else if (this.rCooldown > 0) {
      this.rCooldown = Math.max(0, this.rCooldown - dt);
    }

    // 3. Basic beam projectiles (15m max range)
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.prevX = b.x;
      b.prevY = b.y;
      const stepX = b.vx * dt;
      const stepY = b.vy * dt;
      b.x += stepX;
      b.y += stepY;
      b.traveled += Math.hypot(stepX, stepY);

      let hitTarget = false;
      for (const t of targetMap.values()) {
        if (b.hitIds.has(t.id)) continue;
        const dist = distPointToSegment(t.x, t.y - 48, b.prevX, b.prevY, b.x, b.y);
        if (dist <= 40) {
          b.hitIds.add(t.id);
          hitTarget = true;
          const res = this.registerBeamStack(t.id, t.x, t.y, t.isBoss, b.heroLevel);
          cb.onBeamHit(
            t.id,
            b.damage,
            b.isCrit,
            res.triggered,
            res.rootSec,
            res.bossSlowSec,
            res.shredPct,
            res.shredDuration,
            this.getBeamBonusEnergy(b.heroLevel),
            t.x,
            t.y - 48
          );
          this.shockwaves.push({
            x: t.x,
            y: t.y - 48,
            life: 0.22,
            maxLife: 0.22,
            maxRadius: res.triggered ? 78 : 34,
            color: 0x4ade80,
            accent: res.triggered ? 0xa855f7 : 0x22c55e,
          });
          break;
        }
      }

      if (hitTarget || b.traveled >= b.maxRange) {
        this.beams.splice(i, 1);
      }
    }

    for (let i = this.beamTrails.length - 1; i >= 0; i--) {
      this.beamTrails[i].life -= dt;
      if (this.beamTrails[i].life <= 0) this.beamTrails.splice(i, 1);
    }

    // 4. [E] Invisible Pull state machine (0.28s green warning -> pull/Boss crush -> guaranteed crit slam)
    if (this.pullE) {
      const pe = this.pullE;
      pe.casterX = casterX;
      pe.casterY = casterY;
      const live = targetMap.get(pe.targetId);
      if (!live) {
        this.pullE = null;
      } else {
        pe.timer += dt;
        if (pe.phase === 'warning') {
          pe.targetX = live.x;
          pe.targetY = live.y;
          pe.startX = live.x;
          pe.startY = live.y;
          if (pe.timer >= TAKIIRO_CONFIG.eWarningDuration) {
            if (pe.targetIsBoss) {
              // Boss PvE: no forced displacement -> instant localized gravity crush + 25% Slow
              const cdRefund = this.getECdRefund(pe.heroLevel, pe.targetHadShred);
              cb.onPullSlam(
                pe.targetId,
                true,
                live.x,
                live.y,
                true,
                TAKIIRO_CONFIG.eCritDmgBonus,
                this.getEPostureMult(pe.heroLevel),
                TAKIIRO_CONFIG.eBossSlowDuration,
                cdRefund
              );
              this.shockwaves.push({
                x: live.x,
                y: live.y - 36,
                life: 0.45,
                maxLife: 0.45,
                maxRadius: 130,
                color: 0x22c55e,
                accent: 0xa855f7,
              });
              this.pullE = null;
            } else {
              pe.phase = 'pulling';
              pe.timer = 0;
              pe.startX = live.x;
              pe.startY = live.y;
              pe.facing = live.x >= casterX ? 1 : -1;
              pe.destX = Math.max(
                pe.arenaLeft + 60,
                Math.min(pe.arenaRight - 60, casterX + pe.facing * TAKIIRO_CONFIG.ePullLandOffsetPx)
              );
              pe.destY = Math.min(pe.groundY, casterY);
            }
          }
        } else if (pe.phase === 'pulling') {
          const frac = Math.min(1, pe.timer / TAKIIRO_CONFIG.ePullDuration);
          const ease = 1 - Math.pow(1 - frac, 3);
          const nx = pe.startX + (pe.destX - pe.startX) * ease;
          const arcLift = Math.sin(frac * Math.PI) * 58;
          const ny = pe.startY + (pe.destY - pe.startY) * ease - arcLift;
          pe.targetX = nx;
          pe.targetY = ny;
          cb.onPullMoveTarget(pe.targetId, nx, ny);
          if (frac >= 1) {
            const cdRefund = this.getECdRefund(pe.heroLevel, pe.targetHadShred);
            cb.onPullMoveTarget(pe.targetId, pe.destX, pe.destY);
            cb.onPullSlam(
              pe.targetId,
              false,
              pe.destX,
              pe.destY,
              true,
              TAKIIRO_CONFIG.eCritDmgBonus,
              this.getEPostureMult(pe.heroLevel),
              0,
              cdRefund
            );
            this.shockwaves.push({
              x: pe.destX,
              y: pe.destY - 22,
              life: 0.46,
              maxLife: 0.46,
              maxRadius: 138,
              color: 0x4ade80,
              accent: 0xa855f7,
            });
            this.pullE = null;
          }
        }
      }
    }

    // 5. [R] Stone Sphere Slam sequence (~1.25s post-starter; Boss instant crush; Void-rock safe)
    if (this.sphereSeq) {
      const sq = this.sphereSeq;
      sq.timer += dt;
      sq.totalElapsed += dt;
      sq.spinAngle += dt * 13.5;
      const live = targetMap.get(sq.targetId);
      if (!live) {
        this.sphereSeq = null;
      } else if (sq.phase === 'boss_crush') {
        sq.targetX = live.x;
        sq.targetY = live.y;
        if (sq.timer >= TAKIIRO_CONFIG.rSphereBossCrushDuration && !sq.detonated) {
          sq.detonated = true;
          cb.onSphereDetonate(
            live.x,
            live.y,
            TAKIIRO_CONFIG.rSphereAoeRadius,
            sq.targetId,
            true,
            this.getSphereDamageMult(sq.heroLevel),
            0,
            TAKIIRO_CONFIG.rSphereBossSlowDuration
          );
          this.shockwaves.push({
            x: live.x,
            y: live.y - 30,
            life: 0.52,
            maxLife: 0.52,
            maxRadius: TAKIIRO_CONFIG.rSphereAoeRadius,
            color: 0x22c55e,
            accent: 0xa855f7,
          });
          this.sphereSeq = null;
        }
      } else if (sq.phase === 'starter') {
        sq.targetX = live.x;
        sq.targetY = live.y;
        // Yellow Parryable starter window
        if (live.isDeflecting) {
          sq.parried = true;
          cb.onSphereParried(sq.targetId, live.x, live.y - 48);
          this.sphereSeq = null;
        } else if (sq.timer >= TAKIIRO_CONFIG.rSphereStarterParryWindow) {
          sq.phase = 'float';
          sq.timer = 0;
          sq.anchorGroundY = live.y;
        }
      } else if (sq.phase === 'float') {
        const frac = Math.min(1, sq.timer / TAKIIRO_CONFIG.rSphereFloatDuration);
        const liftY = sq.anchorGroundY - 96 * Math.sin(frac * Math.PI * 0.5);
        sq.targetX = casterX + sq.facing * 92;
        sq.targetY = liftY;
        cb.onSphereMoveTarget(sq.targetId, sq.targetX, sq.targetY, true);
        if (frac >= 1) {
          sq.phase = 'spin';
          sq.timer = 0;
        }
      } else if (sq.phase === 'spin') {
        const frac = Math.min(1, sq.timer / TAKIIRO_CONFIG.rSphereSpinDuration);
        const orbitR = 26 * (1 - frac * 0.35);
        const cx = casterX + sq.facing * (96 + frac * 54);
        const cy = sq.anchorGroundY - 108 - Math.sin(frac * Math.PI) * 32;
        sq.targetX = cx + Math.cos(sq.spinAngle) * orbitR;
        sq.targetY = cy + Math.sin(sq.spinAngle) * orbitR * 0.6;
        cb.onSphereMoveTarget(sq.targetId, sq.targetX, sq.targetY, true);
        if (frac >= 1) {
          sq.phase = 'slam';
          sq.timer = 0;
        }
      } else if (sq.phase === 'slam') {
        const frac = Math.min(1, sq.timer / TAKIIRO_CONFIG.rSphereSlamDuration);
        const ease = frac * frac;
        const slamX = casterX + sq.facing * 150;
        const slamY = sq.anchorGroundY - (1 - ease) * 108;
        sq.targetX = slamX;
        sq.targetY = slamY;
        cb.onSphereMoveTarget(sq.targetId, slamX, slamY, frac < 0.85);
        if (frac >= 1 && !sq.detonated) {
          sq.detonated = true;
          cb.onSphereDetonate(
            slamX,
            sq.anchorGroundY,
            TAKIIRO_CONFIG.rSphereAoeRadius,
            sq.targetId,
            false,
            this.getSphereDamageMult(sq.heroLevel),
            TAKIIRO_CONFIG.rSphereStunDuration,
            0
          );
          this.shockwaves.push({
            x: slamX,
            y: sq.anchorGroundY - 18,
            life: 0.55,
            maxLife: 0.55,
            maxRadius: TAKIIRO_CONFIG.rSphereAoeRadius,
            color: 0x4ade80,
            accent: 0xa855f7,
          });
          this.sphereSeq = null;
        }
      }
    }

    // 6. [Q] Weightless Meteor & Zero-Gravity Zone
    if (this.meteorQ) {
      const mq = this.meteorQ;
      mq.timer += dt;
      const progress = Math.min(1, mq.timer / mq.duration);

      // Levitation profile: rise smoothly (0..0.28s), hold high (0.28..1.8s), descend cleanly (1.8..2.2s)
      if (mq.timer < 0.28) {
        const up = mq.timer / 0.28;
        mq.levitateY = mq.casterGroundY - TAKIIRO_CONFIG.qLevitateHeightPx * (1 - Math.pow(1 - up, 3));
      } else if (mq.timer < 1.8) {
        mq.levitateY = mq.casterGroundY - TAKIIRO_CONFIG.qLevitateHeightPx + Math.sin(clock * 6) * 5;
      } else {
        const down = Math.min(1, (mq.timer - 1.8) / Math.max(0.1, mq.duration - 1.8));
        mq.levitateY = mq.casterGroundY - TAKIIRO_CONFIG.qLevitateHeightPx * (1 - down * down);
      }

      // Zero-G Zone disruption tick while active before impact
      if (!mq.impacted) {
        cb.onZeroGZoneTick(mq.zoneX, mq.zoneY, mq.zoneRadius, dt, progress);
      }

      // Meteor descent (0.35s -> 1.55s)
      if (mq.timer >= 0.35 && !mq.impacted) {
        const fallFrac = Math.min(1, (mq.timer - 0.35) / (TAKIIRO_CONFIG.qMeteorImpactTime - 0.35));
        const accel = fallFrac * fallFrac * (0.4 + 0.6 * fallFrac);
        mq.meteorX = mq.meteorStartX + (mq.zoneX - mq.meteorStartX) * accel;
        mq.meteorY = mq.meteorStartY + (mq.zoneY - 26 - mq.meteorStartY) * accel;
      }

      if (mq.timer >= TAKIIRO_CONFIG.qMeteorImpactTime && !mq.impacted) {
        mq.impacted = true;
        mq.meteorX = mq.zoneX;
        mq.meteorY = mq.zoneY - 26;
        const lv5Shred = mq.heroLevel >= 5;
        cb.onMeteorImpact(
          mq.zoneX,
          mq.zoneY,
          mq.zoneRadius,
          this.getMeteorDamageMult(mq.heroLevel),
          lv5Shred,
          TAKIIRO_CONFIG.passiveShredLv2Pct,
          TAKIIRO_CONFIG.passiveShredDuration
        );
        this.shockwaves.push({
          x: mq.zoneX,
          y: mq.zoneY - 20,
          life: 0.72,
          maxLife: 0.72,
          maxRadius: mq.zoneRadius * 1.35,
          color: 0x22c55e,
          accent: 0xa855f7,
        });
      }

      if (mq.timer >= mq.duration) {
        const strip = mq.shieldActive ? mq.shieldGranted : 0;
        mq.shieldActive = false;
        this.meteorQ = null;
        cb.onQEnded(strip);
      }
    }

    // 7. Shockwaves & spatial fist cones decay
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.spatialFists.length - 1; i >= 0; i--) {
      this.spatialFists[i].life -= dt;
      if (this.spatialFists[i].life <= 0) this.spatialFists.splice(i, 1);
    }

    if (render) {
      this.renderVfx(casterX, casterY, clock);
    }
  }

  // --- Upgraded Multi-Layer Gravity VFX Renderer (Emerald Core + Cosmic Violet + Shaded Obsidian) ---

  private drawHexRing(
    g: Graphics,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    color: number,
    width: number,
    alpha: number
  ): void {
    for (let i = 0; i < 6; i++) {
      const a0 = rot + (i * Math.PI) / 3;
      const a1 = rot + ((i + 1) * Math.PI) / 3;
      g.moveTo(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry)
        .lineTo(cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry)
        .stroke({ width, color, alpha, cap: 'round' });
    }
  }

  public renderVfx(casterX: number, casterY: number, clock: number): void {
    const g = this.gfx;
    g.clear();

    // 1. [R] Spatial Strike active rotating hexagram gravity field under Takii-ro
    if (this.rBuffTimer > 0) {
      const pulse = 0.88 + 0.12 * Math.sin(clock * 11);
      g.ellipse(casterX, casterY - 4, 68 * pulse, 15.5 * pulse).fill({ color: 0x064e3b, alpha: 0.22 });
      g.ellipse(casterX, casterY - 4, 66 * pulse, 15 * pulse).stroke({
        width: 3.4,
        color: 0x065f46,
        alpha: 0.48,
      });
      this.drawHexRing(g, casterX, casterY - 4, 58 * pulse, 13 * pulse, clock * 1.9, 0x22c55e, 2.0, 0.86);
      this.drawHexRing(g, casterX, casterY - 4, 44 * pulse, 9.8 * pulse, -clock * 2.4, 0xa855f7, 1.5, 0.72);
      // Rotating emerald-violet orbiting obsidian sigil prisms + rising motes
      for (let k = 0; k < 6; k++) {
        const a = clock * 3.4 + (k * Math.PI) / 3;
        const sx = casterX + Math.cos(a) * 58;
        const sy = casterY - 4 + Math.sin(a) * 12;
        g.poly([sx, sy - 4, sx + 3.5, sy, sx, sy + 4, sx - 3.5, sy]).fill({
          color: k % 2 === 0 ? 0x4ade80 : 0xa855f7,
          alpha: 0.92,
        });
        const lift = ((clock * 1.6 + k * 0.27) % 1);
        g.circle(sx * 0.35 + casterX * 0.65, casterY - 8 - lift * 62, 1.8).fill({
          color: k % 2 === 0 ? 0xdcfce7 : 0xc084fc,
          alpha: Math.sin(lift * Math.PI) * 0.65,
        });
      }
    }

    // 2. Passive Gravity Shackles faceted obsidian-emerald prisms & gravity cage when rooted
    for (const m of this.targetMarks.values()) {
      if (m.stacks > 0) {
        const r = 36;
        for (let s = 0; s < m.stacks; s++) {
          const ang = clock * 3.8 + (s * Math.PI * 2) / TAKIIRO_CONFIG.passiveMaxStacks;
          const px = m.x + Math.cos(ang) * r;
          const py = m.y - 52 + Math.sin(ang) * (r * 0.46);
          g.circle(px, py, 6.2).fill({ color: 0x065f46, alpha: 0.35 });
          g.poly([px, py - 5.2, px + 4.4, py, px, py + 5.2, px - 4.4, py]).fill({
            color: 0x1f2937,
            alpha: 0.94,
          });
          g.poly([px, py - 4.4, px + 3.6, py, px, py + 4.4, px - 3.6, py]).stroke({
            width: 1.6,
            color: s % 2 === 0 ? 0x4ade80 : 0xa855f7,
            alpha: 0.95,
          });
          g.circle(px, py, 1.6).fill({ color: 0xdcfce7, alpha: 0.98 });
        }
      }
      if (m.shredTimer > 0) {
        const pulse = 0.86 + 0.14 * Math.sin(clock * 14);
        this.drawHexRing(g, m.x, m.y - 6, 38 * pulse, 9.5 * pulse, clock * 2.2, 0x22c55e, 2.2, 0.82);
        g.ellipse(m.x, m.y - 6, 44 * pulse, 11.5 * pulse).stroke({
          width: 1.5,
          color: 0xa855f7,
          alpha: 0.62,
        });
        const hy = m.y - 114;
        g.poly([m.x, hy + 7, m.x + 8, hy - 3, m.x + 3, hy - 8, m.x, hy - 4, m.x - 3, hy - 8, m.x - 8, hy - 3])
          .stroke({ width: 2.2, color: 0x4ade80, alpha: 0.95, join: 'round' });
      }
      if (m.rootTimer > 0) {
        // 3 vertical luminous gravity cage pillars + floor sigil locking target
        this.drawHexRing(g, m.x, m.y - 3, 30, 8, -clock * 1.4, 0x22c55e, 2.8, 0.92);
        g.ellipse(m.x, m.y - 30, 24, 6.5).stroke({ width: 2.2, color: 0xa855f7, alpha: 0.82 });
        for (let b = -1; b <= 1; b++) {
          const bx = m.x + b * 22;
          g.moveTo(bx, m.y - 2).lineTo(bx, m.y - 78).stroke({
            width: 3.4,
            color: 0x065f46,
            alpha: 0.45,
            cap: 'round',
          });
          g.moveTo(bx, m.y - 2).lineTo(bx, m.y - 78).stroke({
            width: 1.6,
            color: b === 0 ? 0xdcfce7 : 0x4ade80,
            alpha: 0.92,
            cap: 'round',
          });
        }
      }
    }

    // 3. Basic beam trails & active beams (dual helical emerald-violet plasma + hexagonal muzzle lens)
    for (const tr of this.beamTrails) {
      const a = Math.max(0, tr.life / tr.maxLife);
      g.moveTo(tr.x0, tr.y0).lineTo(tr.x1, tr.y1).stroke({ width: 14 * a, color: 0x065f46, alpha: 0.28 * a, cap: 'round' });
      g.moveTo(tr.x0, tr.y0).lineTo(tr.x1, tr.y1).stroke({ width: 6.5 * a, color: 0x22c55e, alpha: 0.65 * a, cap: 'round' });
      g.moveTo(tr.x0, tr.y0).lineTo(tr.x1, tr.y1).stroke({ width: 2.4 * a, color: 0xdcfce7, alpha: 0.94 * a, cap: 'round' });
      this.drawHexRing(g, tr.x0, tr.y0, 14 * a + 4, 14 * a + 4, clock * 5, 0x4ade80, 1.8 * a, 0.75 * a);
    }
    for (const b of this.beams) {
      const len = Math.hypot(b.vx, b.vy) || 1;
      const ux = b.vx / len;
      const uy = b.vy / len;
      const nx = -uy;
      const ny = ux;
      const tailLen = 84;
      const tailX = b.x - ux * tailLen;
      const tailY = b.y - uy * tailLen;
      g.moveTo(tailX, tailY).lineTo(b.x, b.y).stroke({ width: 17, color: 0x065f46, alpha: 0.34, cap: 'round' });
      g.moveTo(tailX + ux * 10, tailY + uy * 10).lineTo(b.x, b.y).stroke({ width: 8.5, color: 0x22c55e, alpha: 0.92, cap: 'round' });
      // Helical dual-strand plasma wave spiraling along beam shaft
      const segs = 7;
      for (let strand = -1; strand <= 1; strand += 2) {
        g.moveTo(tailX, tailY);
        for (let i = 1; i <= segs; i++) {
          const frac = i / segs;
          const wave = Math.sin(frac * Math.PI * 2.5 - clock * 26) * 7.5 * strand * Math.sin(frac * Math.PI);
          g.lineTo(tailX + ux * tailLen * frac + nx * wave, tailY + uy * tailLen * frac + ny * wave);
        }
        g.stroke({ width: 2.1, color: strand === 1 ? 0xa855f7 : 0x4ade80, alpha: 0.85, cap: 'round' });
      }
      g.moveTo(tailX + ux * 20, tailY + uy * 20).lineTo(b.x, b.y).stroke({ width: 3.4, color: 0xdcfce7, alpha: 0.99, cap: 'round' });
      // Arrowhead emerald-white kinetic spear tip
      g.poly([
        b.x + ux * 9, b.y + uy * 9,
        b.x - ux * 6 + nx * 6.5, b.y - uy * 6 + ny * 6.5,
        b.x - ux * 2, b.y - uy * 2,
        b.x - ux * 6 - nx * 6.5, b.y - uy * 6 - ny * 6.5,
      ]).fill({ color: 0xdcfce7, alpha: 0.98 });
      g.circle(b.x, b.y, 10).fill({ color: 0x4ade80, alpha: 0.35 });
    }

    // 3b. Bespoke Spatial Fist Impact Cones (replaces default sword slashes for Takii-ro [R] combo!)
    for (const sf of this.spatialFists) {
      const p = 1 - Math.max(0, sf.life / sf.maxLife);
      const a = Math.pow(1 - p, 1.15);
      const s = sf.scale * (sf.style === 'fist3' ? 1.38 : sf.style === 'air' ? 1.12 : 1.0);
      const push = p * (sf.style === 'fist3' ? 76 : 52) * s;
      const cx = sf.x + sf.facing * push;
      const cy = sf.y;
      const dir = sf.facing;
      // Outer spatial compression shock-cone
      const coneLen = (sf.style === 'fist3' ? 92 : 64) * s;
      const coneHalf = (22 + p * 34) * s;
      g.moveTo(cx - dir * coneLen * 0.4, cy - coneHalf * 0.65)
        .lineTo(cx + dir * coneLen * 0.55, cy)
        .lineTo(cx - dir * coneLen * 0.4, cy + coneHalf * 0.65)
        .stroke({ width: 8 * a * s, color: 0x065f46, alpha: 0.4 * a, cap: 'round', join: 'round' });
      g.moveTo(cx - dir * coneLen * 0.35, cy - coneHalf * 0.55)
        .lineTo(cx + dir * coneLen * 0.55, cy)
        .lineTo(cx - dir * coneLen * 0.35, cy + coneHalf * 0.55)
        .stroke({ width: 3.4 * a * s, color: sf.style === 'fist2' ? 0xa855f7 : 0x4ade80, alpha: 0.92 * a, cap: 'round', join: 'round' });
      // Vertical compression ellipses travelling forward
      for (let rIdx = 0; rIdx < (sf.style === 'fist3' ? 3 : 2); rIdx++) {
        const rx = (10 + rIdx * 6 + p * 16) * s;
        const ry = (24 + rIdx * 10 + p * 22) * s;
        const ox = cx - dir * rIdx * 24 * s;
        g.ellipse(ox, cy, rx, ry).stroke({
          width: (rIdx === 0 ? 3.2 : 1.9) * a,
          color: rIdx % 2 === 0 ? 0x4ade80 : 0xa855f7,
          alpha: (0.9 - rIdx * 0.2) * a,
        });
      }
      // Kinetic core lance + flying obsidian knuckle shards
      g.moveTo(cx - dir * 32 * s, cy).lineTo(cx + dir * 48 * s, cy)
        .stroke({ width: 4.2 * a * s, color: 0xdcfce7, alpha: 0.96 * a, cap: 'round' });
      const shards = sf.style === 'fist3' ? 6 : 3;
      for (let k = 0; k < shards; k++) {
        const ang = (k / shards - 0.5) * 1.4;
        const sx = cx + dir * Math.cos(ang) * (24 + p * 44) * s;
        const sy = cy + Math.sin(ang) * (22 + p * 34) * s;
        g.poly([sx, sy - 4 * s, sx + dir * 7 * s, sy, sx, sy + 4 * s, sx - dir * 3 * s, sy])
          .fill({ color: 0x1f2937, alpha: 0.92 * a });
        g.circle(sx, sy, 1.8 * s).fill({ color: 0x4ade80, alpha: 0.9 * a });
      }
    }

    // 4. [E] Invisible Pull mandala warning ring & braided telekinetic gravity tether
    if (this.pullE) {
      const pe = this.pullE;
      const ty = pe.targetY - 46;
      const cy = pe.casterY - 56;
      const handX = pe.casterX + pe.facing * 26;
      if (pe.phase === 'warning') {
        const frac = Math.min(1, pe.timer / TAKIIRO_CONFIG.eWarningDuration);
        const r = 68 - frac * 24;
        this.drawHexRing(g, pe.targetX, ty, r + 8, r + 8, clock * 3.5, 0x065f46, 6, 0.36);
        this.drawHexRing(g, pe.targetX, ty, r, r, -clock * 4.2, 0x4ade80, 3.2, 0.96);
        this.drawHexRing(g, pe.targetX, ty, r * 0.65, r * 0.65, clock * 6, 0xa855f7, 2.0, 0.85);
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + frac * 1.4;
          g.moveTo(pe.targetX + Math.cos(a) * (r - 10), ty + Math.sin(a) * (r - 10))
            .lineTo(pe.targetX + Math.cos(a) * (r + 12), ty + Math.sin(a) * (r + 12))
            .stroke({ width: 2.8, color: 0xdcfce7, alpha: 0.96, cap: 'round' });
        }
      }
      // Braided curved telekinetic tether (central beam + 2 oscillating sine tendrils + travelling rings)
      const dx = pe.targetX - handX;
      const dy = ty - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;
      g.moveTo(handX, cy).lineTo(pe.targetX, ty).stroke({ width: 15, color: 0x065f46, alpha: 0.32, cap: 'round' });
      g.moveTo(handX, cy).lineTo(pe.targetX, ty).stroke({ width: 4.8, color: 0x22c55e, alpha: 0.88, cap: 'round' });
      g.moveTo(handX, cy).lineTo(pe.targetX, ty).stroke({ width: 1.9, color: 0xdcfce7, alpha: 0.96, cap: 'round' });
      const steps = 12;
      for (let strand = -1; strand <= 1; strand += 2) {
        g.moveTo(handX, cy);
        for (let i = 1; i <= steps; i++) {
          const f = i / steps;
          const amp = Math.sin(f * Math.PI) * (pe.phase === 'pulling' ? 16 : 9) * strand;
          const wave = Math.sin(f * Math.PI * 3 + clock * 24) * amp;
          g.lineTo(handX + dx * f + nx * wave, cy + dy * f + ny * wave);
        }
        g.stroke({ width: 2.4, color: strand === 1 ? 0xa855f7 : 0x4ade80, alpha: 0.88, cap: 'round' });
      }
      if (pe.phase === 'pulling') {
        for (let r = 0; r < 3; r++) {
          const rf = 1 - ((clock * 5.2 + r * 0.33) % 1);
          const rx = handX + dx * rf;
          const ry = cy + dy * rf;
          g.circle(rx, ry, 10 + (1 - rf) * 14).stroke({
            width: 2.2,
            color: r % 2 === 0 ? 0x4ade80 : 0xdcfce7,
            alpha: 0.85 * rf,
          });
        }
      }
    }

    // 5. [R] Stone Sphere Slam multi-faceted shaded obsidian boulder & crisp Yellow Parry star
    if (this.sphereSeq) {
      const sq = this.sphereSeq;
      const cx = sq.targetX;
      const cy = sq.targetY - 46;
      if (sq.phase === 'starter') {
        const p = 1 - sq.timer / TAKIIRO_CONFIG.rSphereStarterParryWindow;
        const sr = 36 * (0.72 + 0.38 * p);
        g.circle(cx, cy, sr + 6).stroke({ width: 4, color: 0xca8a04, alpha: 0.45 });
        this.drawHexRing(g, cx, cy, sr, sr, clock * 7, 0xfacc15, 3.2, 0.96);
        g.moveTo(cx - 26, cy).lineTo(cx + 26, cy).stroke({ width: 3.4, color: 0xfef08a, alpha: 0.98 });
        g.moveTo(cx, cy - 26).lineTo(cx, cy + 26).stroke({ width: 3.4, color: 0xfef08a, alpha: 0.98 });
      } else {
        const sphereR = sq.phase === 'slam' || sq.phase === 'boss_crush' ? 56 : 42;
        g.circle(cx, cy, sphereR + 14).fill({ color: 0x065f46, alpha: 0.32 });
        g.circle(cx, cy, sphereR + 7).stroke({ width: 2.6, color: 0xa855f7, alpha: 0.65 });
        // Jagged outer obsidian rock mass
        const polyPts: number[] = [];
        const facets = 9;
        for (let i = 0; i < facets; i++) {
          const a = sq.spinAngle * 0.35 + (i * Math.PI * 2) / facets;
          const jag = sphereR * (i % 2 === 0 ? 1.04 : 0.88);
          polyPts.push(cx + Math.cos(a) * jag, cy + Math.sin(a) * jag);
        }
        g.poly(polyPts).fill({ color: 0x111827, alpha: 0.96 });
        g.poly(polyPts).stroke({ width: 3.2, color: 0x22c55e, alpha: 0.95, join: 'round' });
        // Shaded inner rock facets for 3D mass feel
        g.poly([cx - sphereR * 0.55, cy - sphereR * 0.32, cx + sphereR * 0.1, cy - sphereR * 0.62, cx + sphereR * 0.45, cy - sphereR * 0.1, cx - sphereR * 0.08, cy + sphereR * 0.05])
          .fill({ color: 0x374151, alpha: 0.72 });
        // Glowing branching emerald & cosmic violet core fissures
        g.moveTo(cx - sphereR * 0.65, cy - sphereR * 0.18).lineTo(cx - sphereR * 0.1, cy + sphereR * 0.05).lineTo(cx + sphereR * 0.62, cy - sphereR * 0.25)
          .stroke({ width: 3.6, color: 0x4ade80, alpha: 0.98, cap: 'round', join: 'round' });
        g.moveTo(cx - sphereR * 0.1, cy + sphereR * 0.05).lineTo(cx + sphereR * 0.24, cy + sphereR * 0.62)
          .moveTo(cx - sphereR * 0.1, cy + sphereR * 0.05).lineTo(cx - sphereR * 0.46, cy + sphereR * 0.5)
          .stroke({ width: 2.6, color: 0xa855f7, alpha: 0.94, cap: 'round' });
        g.circle(cx - sphereR * 0.1, cy + sphereR * 0.05, 5.5).fill({ color: 0xdcfce7, alpha: 0.95 });
        // Orbiting jagged obsidian fragments condensing inward
        for (let k = 0; k < 8; k++) {
          const a = sq.spinAngle + (k * Math.PI) / 4;
          const dist = sq.phase === 'slam' ? sphereR * 0.85 : sphereR * 1.38;
          const rx = cx + Math.cos(a) * dist;
          const ry = cy + Math.sin(a) * dist * 0.72;
          g.poly([rx - 10, ry - 5, rx + 3, ry - 11, rx + 11, ry + 3, rx - 4, ry + 9]).fill({
            color: 0x1f2937,
            alpha: 0.96,
          });
          g.moveTo(rx - 6, ry - 3)
            .lineTo(rx + 6, ry + 2)
            .stroke({ width: 2.2, color: k % 2 === 0 ? 0x4ade80 : 0xa855f7, alpha: 0.96 });
        }
      }
    }

    // 6. [Q] Runic Zero-Gravity Well, Crystalline Shield, and Atmospheric Re-entry Meteor
    if (this.meteorQ) {
      const mq = this.meteorQ;
      const pulse = 0.92 + 0.08 * Math.sin(clock * 12);

      // Crystalline hexagonal airborne shield (clearly breakable, NOT invulnerable)
      if (mq.shieldActive) {
        g.circle(casterX, casterY - 48, 50 * pulse).fill({ color: 0x10b981, alpha: 0.14 });
        this.drawHexRing(g, casterX, casterY - 48, 50 * pulse, 50 * pulse, clock * 1.8, 0x4ade80, 3.0, 0.88);
        this.drawHexRing(g, casterX, casterY - 48, 57 * pulse, 57 * pulse, -clock * 1.2, 0xa855f7, 1.6, 0.56);
      }

      // Multi-layered Zero-Gravity Well (4m radius) with lift shafts & floating boulders
      const zx = mq.zoneX;
      const zy = mq.zoneY;
      const zr = mq.zoneRadius;
      g.ellipse(zx, zy - 4, zr, zr * 0.24).fill({ color: 0x064e3b, alpha: 0.34 });
      this.drawHexRing(g, zx, zy - 4, zr, zr * 0.24, clock * 0.85, 0x22c55e, 4.0, 0.9);
      this.drawHexRing(g, zx, zy - 4, zr * 0.72, zr * 0.17, -clock * 1.4, 0xa855f7, 2.2, 0.78);
      // Translucent vertical anti-gravity updraft shafts
      for (let s = -2; s <= 2; s++) {
        const sx = zx + s * (zr * 0.34);
        const h = 150 + Math.sin(clock * 4 + s) * 24;
        g.moveTo(sx, zy - 8).lineTo(sx, zy - h).stroke({
          width: 14,
          color: s % 2 === 0 ? 0x22c55e : 0xa855f7,
          alpha: 0.08,
          cap: 'round',
        });
      }
      // Rising levitating obsidian pebbles & emerald/violet dust
      for (let k = 0; k < 14; k++) {
        const phase = (clock * 1.5 + k * 0.31) % 1;
        const px = zx + Math.sin(k * 2.13 + clock * 1.3) * (zr * 0.84);
        const py = zy - 10 - phase * 205;
        const pa = Math.sin(phase * Math.PI) * 0.9;
        if (k % 3 === 0) {
          g.poly([px - 5, py - 2, px + 1, py - 6, px + 6, py + 2, px - 2, py + 5]).fill({
            color: 0x1f2937,
            alpha: pa,
          });
          g.circle(px, py, 2.2).fill({ color: 0x4ade80, alpha: pa });
        } else {
          g.circle(px, py, 2.8).fill({ color: k % 2 === 0 ? 0x4ade80 : 0xa855f7, alpha: pa });
        }
      }

      // Red Unblockable Meteor warning reticle + atmospheric re-entry meteorite
      if (!mq.impacted) {
        const impFrac = Math.min(1, mq.timer / TAKIIRO_CONFIG.qMeteorImpactTime);
        const innerR = zr * Math.max(0.18, 1 - impFrac * 0.78);
        g.ellipse(zx, zy - 4, innerR, innerR * 0.24).stroke({ width: 4.0, color: 0xef4444, alpha: 0.95 });
        g.ellipse(zx, zy - 4, innerR * 0.65, innerR * 0.16).stroke({ width: 2.0, color: 0xfef08a, alpha: 0.68 });
        if (mq.timer >= 0.35) {
          const mx = mq.meteorX;
          const my = mq.meteorY;
          const tx = zx - mq.meteorStartX;
          // Broad flaming emerald-violet plasma re-entry cone
          g.moveTo(mx - tx * 0.34, my - 230).lineTo(mx, my)
            .stroke({ width: 96, color: 0x065f46, alpha: 0.36, cap: 'round' });
          g.moveTo(mx - tx * 0.24, my - 175).lineTo(mx, my)
            .stroke({ width: 58, color: 0x22c55e, alpha: 0.68, cap: 'round' });
          g.moveTo(mx - tx * 0.18, my - 140).lineTo(mx, my)
            .stroke({ width: 32, color: 0xa855f7, alpha: 0.56, cap: 'round' });
          g.moveTo(mx - tx * 0.1, my - 92).lineTo(mx, my)
            .stroke({ width: 16, color: 0xdcfce7, alpha: 0.94, cap: 'round' });
          // Multi-faceted shaded meteorite core
          g.circle(mx, my, 78).fill({ color: 0x065f46, alpha: 0.44 });
          g.poly([
            mx - 62, my - 18,
            mx - 32, my - 64,
            mx + 22, my - 60,
            mx + 66, my - 8,
            mx + 50, my + 48,
            mx - 6, my + 62,
            mx - 54, my + 42,
          ]).fill({ color: 0x111827, alpha: 0.99 });
          g.poly([
            mx - 32, my - 64,
            mx + 22, my - 60,
            mx + 34, my - 14,
            mx - 12, my - 22,
          ]).fill({ color: 0x374151, alpha: 0.78 });
          g.circle(mx, my, 60).stroke({ width: 4.5, color: 0xef4444, alpha: 0.92 });
          // Incandescent emerald + violet magma fracture network
          g.moveTo(mx - 38, my - 22).lineTo(mx + 4, my + 4).lineTo(mx + 42, my - 18)
            .stroke({ width: 4.8, color: 0x4ade80, alpha: 0.98, cap: 'round', join: 'round' });
          g.moveTo(mx - 18, my + 40).lineTo(mx + 4, my + 4).lineTo(mx + 26, my + 38)
            .stroke({ width: 3.4, color: 0xa855f7, alpha: 0.94, cap: 'round', join: 'round' });
          g.circle(mx + 4, my + 4, 8).fill({ color: 0xdcfce7, alpha: 0.98 });
        }
      }
    }

    // 7. Expanding emerald/violet multi-ring impact shockwaves
    for (const sw of this.shockwaves) {
      const frac = 1 - Math.max(0, sw.life / sw.maxLife);
      const alpha = Math.max(0, 1 - frac);
      const r = 18 + (sw.maxRadius - 18) * (1 - Math.pow(1 - frac, 3));
      g.circle(sw.x, sw.y, r).stroke({ width: 9 * alpha, color: 0x065f46, alpha: 0.36 * alpha });
      this.drawHexRing(g, sw.x, sw.y, r * 0.94, r * 0.94, frac * 0.8, sw.color, 3.6 * alpha, 0.94 * alpha);
      g.circle(sw.x, sw.y, r * 0.72).stroke({ width: 2.0 * alpha, color: sw.accent, alpha: 0.78 * alpha });
    }
  }
}

/** Subtle emerald & cosmic violet screen-edge framing during Takii-ro's +40% [Q] Weightless Meteor zoom. */
export function drawTakiiroUltHudOverlay(
  g: Graphics,
  w: number,
  h: number,
  visionAlpha: number,
  clock: number
): void {
  const a = Math.max(0, Math.min(1, visionAlpha));
  if (a <= 0.01) return;
  const pulse = 0.8 + 0.2 * Math.sin(clock * 8);
  const pad = 16;
  const arm = Math.min(54, w * 0.045);

  // Subtle top/bottom gravity-field vignette bars
  g.rect(0, 0, w, 12).fill({ color: 0x064e3b, alpha: 0.34 * a });
  g.rect(0, h - 12, w, 12).fill({ color: 0x064e3b, alpha: 0.34 * a });

  // Four glowing emerald + violet gravitational corner brackets
  const corners: Array<[number, number, number, number]> = [
    [pad, pad, 1, 1],
    [w - pad, pad, -1, 1],
    [pad, h - pad, 1, -1],
    [w - pad, h - pad, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    g.moveTo(cx + dx * arm, cy)
      .lineTo(cx, cy)
      .lineTo(cx, cy + dy * arm)
      .stroke({ width: 3, color: 0x4ade80, alpha: 0.85 * a * pulse, join: 'round', cap: 'round' });
    g.circle(cx + dx * 10, cy + dy * 10, 3).fill({ color: 0xa855f7, alpha: 0.8 * a * pulse });
  }
}

function distPointToSegment(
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
  if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}
