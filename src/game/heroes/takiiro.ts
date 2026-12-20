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
  qVisionZoomDivisor: 1.4, // +40% camera view range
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
    };
    return this.pullE;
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
              pe.destX = casterX + pe.facing * TAKIIRO_CONFIG.ePullLandOffsetPx;
              pe.destY = casterY;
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

    // 7. Shockwaves decay
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }

    if (render) {
      this.renderVfx(casterX, casterY, clock);
    }
  }

  // --- Three-Layer advance-vfx Renderer (Emerald Core + Mid + Forest Outer + Obsidian/Violet Accents) ---

  public renderVfx(casterX: number, casterY: number, clock: number): void {
    const g = this.gfx;
    g.clear();

    // 1. [R] Spatial Strike active ground aura under Takii-ro
    if (this.rBuffTimer > 0) {
      const pulse = 0.8 + 0.2 * Math.sin(clock * 11);
      g.ellipse(casterX, casterY - 4, 62 * pulse, 14 * pulse).stroke({
        width: 3,
        color: 0x065f46,
        alpha: 0.45,
      });
      g.ellipse(casterX, casterY - 4, 52 * pulse, 11 * pulse).stroke({
        width: 1.8,
        color: 0x22c55e,
        alpha: 0.82,
      });
      // Rotating emerald-violet hex sigil points
      for (let k = 0; k < 6; k++) {
        const a = clock * 3.4 + (k * Math.PI) / 3;
        const sx = casterX + Math.cos(a) * 54;
        const sy = casterY - 4 + Math.sin(a) * 11;
        g.circle(sx, sy, 2.8).fill({ color: k % 2 === 0 ? 0x4ade80 : 0xa855f7, alpha: 0.88 });
      }
    }

    // 2. Passive Gravity Shackles pips & Armor Shred sigils on targets
    for (const m of this.targetMarks.values()) {
      if (m.stacks > 0) {
        const r = 34;
        for (let s = 0; s < m.stacks; s++) {
          const ang = clock * 3.8 + (s * Math.PI * 2) / TAKIIRO_CONFIG.passiveMaxStacks;
          const px = m.x + Math.cos(ang) * r;
          const py = m.y - 52 + Math.sin(ang) * (r * 0.48);
          g.circle(px, py, 5.2).fill({ color: 0x065f46, alpha: 0.42 });
          g.circle(px, py, 3.2).fill({ color: 0x4ade80, alpha: 0.96 });
          g.circle(px, py, 1.5).fill({ color: 0xdcfce7, alpha: 0.98 });
        }
      }
      if (m.shredTimer > 0) {
        const pulse = 0.85 + 0.15 * Math.sin(clock * 14);
        // Cracked emerald-violet armor shred halo above target
        g.ellipse(m.x, m.y - 6, 36 * pulse, 9 * pulse).stroke({
          width: 2.2,
          color: 0x22c55e,
          alpha: 0.78,
        });
        g.ellipse(m.x, m.y - 6, 42 * pulse, 11 * pulse).stroke({
          width: 1.4,
          color: 0xa855f7,
          alpha: 0.55,
        });
        // Broken shield chevron overhead
        const hy = m.y - 114;
        g.moveTo(m.x - 8, hy - 5)
          .lineTo(m.x, hy + 5)
          .lineTo(m.x + 8, hy - 5)
          .stroke({ width: 2.5, color: 0x4ade80, alpha: 0.95, cap: 'round', join: 'round' });
      }
      if (m.rootTimer > 0) {
        // Luminous green gravity chains anchoring target to floor
        g.ellipse(m.x, m.y - 3, 28, 7).stroke({ width: 3.2, color: 0x22c55e, alpha: 0.9 });
        g.ellipse(m.x, m.y - 26, 22, 6).stroke({ width: 2.2, color: 0xdcfce7, alpha: 0.86 });
      }
    }

    // 3. Basic beam trails & active beams (3-layer advance-vfx)
    for (const tr of this.beamTrails) {
      const a = Math.max(0, tr.life / tr.maxLife);
      g.moveTo(tr.x0, tr.y0).lineTo(tr.x1, tr.y1).stroke({ width: 13 * a, color: 0x065f46, alpha: 0.3 * a, cap: 'round' });
      g.moveTo(tr.x0, tr.y0).lineTo(tr.x1, tr.y1).stroke({ width: 6.5 * a, color: 0x22c55e, alpha: 0.68 * a, cap: 'round' });
      g.moveTo(tr.x0, tr.y0).lineTo(tr.x1, tr.y1).stroke({ width: 2.4 * a, color: 0xdcfce7, alpha: 0.92 * a, cap: 'round' });
    }
    for (const b of this.beams) {
      const len = Math.hypot(b.vx, b.vy) || 1;
      const ux = b.vx / len;
      const uy = b.vy / len;
      const tailX = b.x - ux * 68;
      const tailY = b.y - uy * 68;
      // Outer forest glow -> mid luminous emerald -> near-white core
      g.moveTo(tailX, tailY).lineTo(b.x, b.y).stroke({ width: 15, color: 0x065f46, alpha: 0.38, cap: 'round' });
      g.moveTo(tailX + ux * 8, tailY + uy * 8).lineTo(b.x, b.y).stroke({ width: 8, color: 0x22c55e, alpha: 0.92, cap: 'round' });
      g.moveTo(tailX + ux * 18, tailY + uy * 18).lineTo(b.x, b.y).stroke({ width: 3.2, color: 0xdcfce7, alpha: 0.99, cap: 'round' });
      g.circle(b.x, b.y, 7.5).fill({ color: 0x4ade80, alpha: 0.65 });
      g.circle(b.x, b.y, 3.6).fill({ color: 0xdcfce7, alpha: 0.99 });
    }

    // 4. [E] Invisible Pull crisp warning ring & telekinetic gravitational tether
    if (this.pullE) {
      const pe = this.pullE;
      const ty = pe.targetY - 46;
      const cy = pe.casterY - 56;
      if (pe.phase === 'warning') {
        const frac = Math.min(1, pe.timer / TAKIIRO_CONFIG.eWarningDuration);
        const r = 64 - frac * 22;
        g.circle(pe.targetX, ty, r + 6).stroke({ width: 6, color: 0x065f46, alpha: 0.42 });
        g.circle(pe.targetX, ty, r).stroke({ width: 3.2, color: 0x4ade80, alpha: 0.96 });
        g.circle(pe.targetX, ty, r * 0.68).stroke({ width: 1.8, color: 0xdcfce7, alpha: 0.88 });
        // Pin crosshair ticks
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + frac * 1.4;
          g.moveTo(pe.targetX + Math.cos(a) * (r - 8), ty + Math.sin(a) * (r - 8))
            .lineTo(pe.targetX + Math.cos(a) * (r + 10), ty + Math.sin(a) * (r + 10))
            .stroke({ width: 2.5, color: 0xdcfce7, alpha: 0.95 });
        }
      }
      // Gravitational distortion tether from Takii-ro's sigil hand to target
      const handX = pe.casterX + pe.facing * 26;
      g.moveTo(handX, cy).lineTo(pe.targetX, ty).stroke({ width: 12, color: 0x065f46, alpha: 0.34, cap: 'round' });
      g.moveTo(handX, cy).lineTo(pe.targetX, ty).stroke({ width: 4.6, color: 0x22c55e, alpha: 0.88, cap: 'round' });
      g.moveTo(handX, cy).lineTo(pe.targetX, ty).stroke({ width: 1.8, color: 0xdcfce7, alpha: 0.96, cap: 'round' });
    }

    // 5. [R] Stone Sphere Slam condensing obsidian boulders & Yellow Parry glint
    if (this.sphereSeq) {
      const sq = this.sphereSeq;
      const cx = sq.targetX;
      const cy = sq.targetY - 46;
      if (sq.phase === 'starter') {
        // Yellow Parryable starter glint
        const p = 1 - sq.timer / TAKIIRO_CONFIG.rSphereStarterParryWindow;
        g.circle(cx, cy, 34 * (0.7 + 0.4 * p)).stroke({ width: 3.4, color: 0xfacc15, alpha: 0.95 });
        g.moveTo(cx - 22, cy).lineTo(cx + 22, cy).stroke({ width: 3, color: 0xfef08a, alpha: 0.96 });
        g.moveTo(cx, cy - 22).lineTo(cx, cy + 22).stroke({ width: 3, color: 0xfef08a, alpha: 0.96 });
      } else {
        // Condensing obsidian rock sphere with emerald & cosmic violet veins
        const sphereR = sq.phase === 'slam' || sq.phase === 'boss_crush' ? 52 : 38;
        g.circle(cx, cy, sphereR + 10).fill({ color: 0x065f46, alpha: 0.3 });
        g.circle(cx, cy, sphereR).fill({ color: 0x1f2937, alpha: 0.86 });
        g.circle(cx, cy, sphereR).stroke({ width: 3.2, color: 0x22c55e, alpha: 0.94 });
        // Orbiting jagged obsidian fragments condensing inward
        for (let k = 0; k < 6; k++) {
          const a = sq.spinAngle + (k * Math.PI) / 3;
          const dist = sq.phase === 'slam' ? sphereR * 0.72 : sphereR * 1.32;
          const rx = cx + Math.cos(a) * dist;
          const ry = cy + Math.sin(a) * dist * 0.75;
          g.poly([rx - 9, ry - 5, rx + 2, ry - 10, rx + 10, ry + 2, rx - 3, ry + 8]).fill({
            color: 0x1f2937,
            alpha: 0.95,
          });
          g.moveTo(rx - 5, ry - 3)
            .lineTo(rx + 6, ry + 2)
            .stroke({ width: 2, color: k % 2 === 0 ? 0x4ade80 : 0xa855f7, alpha: 0.95 });
        }
      }
    }

    // 6. [Q] Zero-Gravity Zone, Vulnerable Airborne Shield, and Unblockable Obsidian-Emerald Meteor
    if (this.meteorQ) {
      const mq = this.meteorQ;
      const pulse = 0.9 + 0.1 * Math.sin(clock * 12);

      // Temporary airborne shield shell around Takii-ro (clearly vulnerable / breakable, NOT invulnerable!)
      if (mq.shieldActive) {
        g.circle(casterX, casterY - 48, 48 * pulse).fill({ color: 0x10b981, alpha: 0.14 });
        g.circle(casterX, casterY - 48, 48 * pulse).stroke({ width: 3, color: 0x4ade80, alpha: 0.84 });
        g.circle(casterX, casterY - 48, 54 * pulse).stroke({ width: 1.5, color: 0xa855f7, alpha: 0.52 });
      }

      // Zero-Gravity Zone (4m radius) with anti-gravity updraft particles & emerald-violet runes
      const zx = mq.zoneX;
      const zy = mq.zoneY;
      const zr = mq.zoneRadius;
      g.ellipse(zx, zy - 4, zr, zr * 0.24).fill({ color: 0x064e3b, alpha: 0.28 });
      g.ellipse(zx, zy - 4, zr, zr * 0.24).stroke({ width: 4.5, color: 0x22c55e, alpha: 0.88 });
      g.ellipse(zx, zy - 4, zr * 0.72, zr * 0.17).stroke({ width: 2, color: 0xa855f7, alpha: 0.72 });

      // Rising anti-gravity emerald dust & obsidian pebbles inside the zone
      for (let k = 0; k < 10; k++) {
        const phase = ((clock * 1.45 + k * 0.37) % 1);
        const px = zx + Math.sin(k * 2.13 + clock * 1.4) * (zr * 0.82);
        const py = zy - 12 - phase * 185;
        const pa = Math.sin(phase * Math.PI) * 0.88;
        g.circle(px, py, k % 3 === 0 ? 4.4 : 2.6).fill({
          color: k % 3 === 0 ? 0x1f2937 : k % 2 === 0 ? 0x4ade80 : 0xa855f7,
          alpha: pa,
        });
      }

      // Red Unblockable Meteor target warning reticle before impact
      if (!mq.impacted) {
        const impFrac = Math.min(1, mq.timer / TAKIIRO_CONFIG.qMeteorImpactTime);
        const innerR = zr * Math.max(0.18, 1 - impFrac * 0.78);
        g.ellipse(zx, zy - 4, innerR, innerR * 0.24).stroke({
          width: 3.5,
          color: 0xef4444,
          alpha: 0.92,
        });
        // Descending colossal obsidian-emerald meteor
        if (mq.timer >= 0.35) {
          const mx = mq.meteorX;
          const my = mq.meteorY;
          // Atmospheric blazing tail
          g.moveTo(mx - (zx - mq.meteorStartX) * 0.28, my - 190)
            .lineTo(mx, my)
            .stroke({ width: 78, color: 0x065f46, alpha: 0.38, cap: 'round' });
          g.moveTo(mx - (zx - mq.meteorStartX) * 0.18, my - 135)
            .lineTo(mx, my)
            .stroke({ width: 42, color: 0x22c55e, alpha: 0.74, cap: 'round' });
          g.moveTo(mx - (zx - mq.meteorStartX) * 0.1, my - 88)
            .lineTo(mx, my)
            .stroke({ width: 16, color: 0xdcfce7, alpha: 0.92, cap: 'round' });
          // Meteor rock core (obsidian jagged mass + emerald/violet fracture veins + Red Unblockable rim)
          g.circle(mx, my, 68).fill({ color: 0x065f46, alpha: 0.42 });
          g.poly([
            mx - 54, my - 18,
            mx - 22, my - 56,
            mx + 34, my - 46,
            mx + 58, my + 8,
            mx + 24, my + 54,
            mx - 36, my + 48,
          ]).fill({ color: 0x1f2937, alpha: 0.98 });
          g.circle(mx, my, 54).stroke({ width: 4, color: 0xef4444, alpha: 0.9 });
          // Luminous fracture veins across meteor face
          g.moveTo(mx - 30, my - 20)
            .lineTo(mx + 6, my + 4)
            .lineTo(mx + 34, my - 14)
            .stroke({ width: 4, color: 0x4ade80, alpha: 0.96, cap: 'round', join: 'round' });
          g.moveTo(mx - 12, my + 34)
            .lineTo(mx + 6, my + 4)
            .lineTo(mx + 22, my + 32)
            .stroke({ width: 3, color: 0xa855f7, alpha: 0.92, cap: 'round', join: 'round' });
        }
      }
    }

    // 7. Expanding emerald/violet impact shockwaves
    for (const sw of this.shockwaves) {
      const frac = 1 - Math.max(0, sw.life / sw.maxLife);
      const alpha = Math.max(0, 1 - frac);
      const r = 18 + (sw.maxRadius - 18) * (1 - Math.pow(1 - frac, 3));
      g.circle(sw.x, sw.y, r).stroke({ width: 8 * alpha, color: 0x065f46, alpha: 0.35 * alpha });
      g.circle(sw.x, sw.y, r * 0.92).stroke({ width: 3.6 * alpha, color: sw.color, alpha: 0.92 * alpha });
      g.circle(sw.x, sw.y, r * 0.72).stroke({ width: 1.8 * alpha, color: sw.accent, alpha: 0.72 * alpha });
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
