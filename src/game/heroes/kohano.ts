import { Container, Graphics } from 'pixi.js';
import { PIXELS_PER_METER } from '../arena';
import { CHARACTER_DEFINITIONS } from '../classes';
import { FighterRenderer } from '../fighterRenderer';
import { buildHeroRenderOptions, buildHeroSkeletonOptions } from '../render/heroRenderOptions';
import { computeSkeleton, evaluateTargetPose } from '../rig';
import type { Vec2 } from '../types';

export const KOHANO_CONFIG = {
  comboRecoverySeconds: 0.7,
  finalHitMultiplier: 2.0,
  eCooldown: 10.0,
  eBackflipDuration: 0.24,
  eBackflipSpeed: 420,
  eLungeSpeed: 1080,
  eLungeMaxRange: 9.5 * PIXELS_PER_METER,
  eSilenceDuration: 2.8,
  eBleedDuration: 4.0,
  eBleedDpsFactor: 0.28,
  eEscapeWindow: 4.2,
  rEscapeSpeed: 760,
  rEscapeVy: -360,
  fBlinkCooldown: 12.0,
  fBlinkRange: 6.2 * PIXELS_PER_METER,
  qDuration: 10.0,
  qMoveSpeedBonus: 0.25,
  qDodgeBonus: 0.28,
  qCcResistBonus: 0.2,
  qDashSpeed: 1180,
  qDashMaxDuration: 1.45,
  qEngageContactRadius: 92,
  qVisualAfterimageCount: 2,
  qChokeMaxDuration: 3.4,
  qChokeResistStart: 100,
  qChokeResistDrainPerSec: 28,
  qChokeResistMashGain: 13.5,
  qChokeStunSeconds: 2.0,
  qChokeCritMult: 1.5,
  bossMarkScale: 0.7,
  bossSlowSeconds: 3.0,
  bossSlowFactor: 0.25,
  // Custom Lv.2–Lv.5 progression constants
  lv2Hit5AndEDmgBonus: 0.18,
  lv2PostureBreakBonus: 0.15,
  lv3ShadowCritWindow: 2.5,
  lv3ShadowCritDmgBonus: 0.18,
  lv4IsolatedLifesteal: 0.04,
  lv4IsolatedRadiusPx: 240,
  lv5SkillEQDmgBonus: 0.22,
  lv5EnergyRefundPct: 0.3,
} as const;

export interface KohanoAfterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  color: number;
  rgbSplit?: boolean;
}

export interface KohanoEyeTrailPoint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface KohanoFinisherBurst {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
}

export interface KohanoChokeSession {
  targetId: number;
  targetName: string;
  targetX: number;
  targetY: number;
  holdTime: number;
  maxDuration: number;
  chargeRatio: number; // 0..1 from holding LMB
  resistMeter: number; // 0..100, defender mashes E to keep > 0
  aiMashTimer: number;
  resolved: boolean;
}

export interface KohanoSnapshot {
  escapeReady: boolean;
  escapeWindowTimer: number;
  blinkCooldown: number;
  ultTimer: number;
  ultDashing: boolean;
  choking: boolean;
  chokeChargePct: number;
  chokeResistPct: number;
  silenceActive: boolean;
  silenceRemaining: number;
  shadowCritTimer: number;
}

/** Computes Kohano choke-hold slam damage with Boss mark scaling and Lv.5 Q bonus. */
export function computeKohanoChokeSlamDamage(
  baseAtk: number,
  chargeRatio: number,
  isBoss: boolean,
  brokeResist: boolean,
  heroLevel = 1
): number {
  const clampedCharge = Math.max(0, Math.min(1, chargeRatio));
  const rawMult = (2.15 + clampedCharge * 1.45) * (brokeResist ? KOHANO_CONFIG.qChokeCritMult : 1.0);
  const lv5Mult = heroLevel >= 5 ? 1 + KOHANO_CONFIG.lv5SkillEQDmgBonus : 1.0;
  const scaled = baseAtk * rawMult * lv5Mult * (isBoss ? KOHANO_CONFIG.bossMarkScale : 1.0);
  return Math.max(1, Math.round(scaled));
}

/** Computes Kohano's Boss PvE immediate afterimage blitz slam burst (1.5x CRIT * 0.7 bossMarkScale). */
export function computeKohanoBossBlitzDamage(baseAtk: number, heroLevel = 1): number {
  const lv5Mult = heroLevel >= 5 ? 1 + KOHANO_CONFIG.lv5SkillEQDmgBonus : 1.0;
  const scaled = baseAtk * 2.55 * KOHANO_CONFIG.qChokeCritMult * KOHANO_CONFIG.bossMarkScale * lv5Mult;
  return Math.max(1, Math.round(scaled));
}

export interface KohanoTargetView {
  id: number;
  name: string;
  x: number;
  y: number;
  hp: number;
  isBoss: boolean;
  isDummy: boolean;
  isRemoteHuman: boolean;
}

export interface KohanoHitCallback {
  onDashMove?: (vx: number, facing: 1 | -1) => void;
  onBossBlitz: (targetId: number, damage: number, slowSeconds: number) => void;
  onChokeResolve: (
    targetId: number,
    damage: number,
    stunSeconds: number,
    brokeResist: boolean,
    isBoss: boolean
  ) => void;
  onSpawnText: (x: number, y: number, text: string, color: number, size: number) => void;
  onSpawnRing: (x: number, y: number, color: number, radius: number) => void;
  onShake: (amount: number) => void;
}

/**
 * Draws the glowing cracked-seal Ultimate [Q] lockout ring VFX around a silenced target.
 * Shared across local PvE, local PvP opponent, and silenced local player views.
 */
export function drawKohanoLockoutRing(
  g: Graphics,
  x: number,
  y: number,
  clock: number,
  remainingRatio: number
): void {
  const clamped = Math.max(0, Math.min(1, remainingRatio));
  if (clamped <= 0) return;
  const cy = y - 52;
  const pulse = 0.85 + Math.sin(clock * 14) * 0.15;
  const r = 34 + Math.sin(clock * 9) * 2.5;
  const rot = clock * 1.9;

  // Outer violet-magenta cracked seal halo
  g.circle(x, cy, r + 5).stroke({ color: 0xa855f7, width: 4.5, alpha: 0.24 * pulse });
  g.circle(x, cy, r).stroke({ color: 0x38bdf8, width: 2.2, alpha: 0.82 * pulse });

  // Segmented hexagonal cracked seal arcs
  for (let i = 0; i < 6; i++) {
    const a0 = rot + (i * Math.PI) / 3 + 0.12;
    const a1 = rot + ((i + 1) * Math.PI) / 3 - 0.18;
    const sx = x + Math.cos(a0) * (r + 2);
    const sy = cy + Math.sin(a0) * (r + 2);
    const ex = x + Math.cos(a1) * (r + 2);
    const ey = cy + Math.sin(a1) * (r + 2);
    g.moveTo(sx, sy).lineTo(ex, ey).stroke({
      color: i % 2 === 0 ? 0xf43f5e : 0x38bdf8,
      width: 2.6,
      alpha: 0.9 * pulse,
      cap: 'round',
    });
  }

  // Cracked X seal marker above head indicating [Q] Ult lockout
  const sx = x;
  const sy = y - 102;
  g.circle(sx, sy, 10.5).fill({ color: 0x0f172a, alpha: 0.88 });
  g.circle(sx, sy, 10.5).stroke({ color: 0xf43f5e, width: 2, alpha: 0.95 });
  g.moveTo(sx - 5, sy - 5).lineTo(sx + 5, sy + 5).stroke({ color: 0xf0f9ff, width: 2, cap: 'round' });
  g.moveTo(sx + 5, sy - 5).lineTo(sx - 5, sy + 5).stroke({ color: 0x38bdf8, width: 2, cap: 'round' });

  // Compact countdown bar under seal icon
  const bw = 28;
  g.roundRect(sx - bw * 0.5, sy + 13, bw, 3.5, 1.5).fill({ color: 0x0f172a, alpha: 0.85 });
  g.roundRect(sx - bw * 0.5 + 1, sy + 13.7, Math.max(0, (bw - 2) * clamped), 2.1, 1).fill({
    color: 0xf43f5e,
    alpha: 0.96,
  });
}

/**
 * Pure simulation + PixiJS advance-vfx controller for Kohano (S+ pure Street Assassin).
 * Zero autonomous clones: [Q] dashes directly into a 1v1 chokehold (or Boss blitz slam)
 * framed by 2 purely visual holographic multi-color hoodie afterimages.
 */
export class KohanoController {
  public readonly container = new Container();
  private readonly afterimageLayer = new Container();
  private readonly gfx = new Graphics();
  private visualAfterimageRenderers: [FighterRenderer, FighterRenderer] | null = null;

  public blinkCooldown = 0;
  public escapeWindowTimer = 0;
  public ultTimer = 0;
  public ultDashTimer = 0;
  public ultDashTargetId: number | null = null;
  public ultDashTargetX = 0;
  public eActiveTimer = 0;
  public eBackflipDone = false;
  public eLungeTarget: Vec2 | null = null;
  public eHitApplied = false;
  public eTickAcc = 0;
  public eSlashCount = 0;
  public lastSilencedTimer = 0;
  public silencedTargetId: number | null = null;
  public silencedTargetPos: Vec2 | null = null;

  // Lv.3 passive: guaranteed Crit (+18% Crit DMG) within 2.5s after [F] Blink or [R] Escape
  public shadowCritTimer = 0;

  // Visual-only VFX state (zero hitboxes, zero HP bars, zero AI pathing)
  public afterimages: KohanoAfterimage[] = [];
  public eyeTrail: KohanoEyeTrailPoint[] = [];
  public finisherBursts: KohanoFinisherBurst[] = [];
  public choke: KohanoChokeSession | null = null;
  private blitzVisualTimer = 0;
  private blitzVisualPos: Vec2 = { x: 0, y: 0 };

  private clock = 0;
  private groundY = 560;

  constructor() {
    this.container.addChild(this.afterimageLayer);
    this.container.addChild(this.gfx);
  }

  private ensureVisualAfterimages(): [FighterRenderer, FighterRenderer] {
    if (!this.visualAfterimageRenderers) {
      const a = new FighterRenderer();
      const b = new FighterRenderer();
      a.container.visible = false;
      b.container.visible = false;
      this.afterimageLayer.addChild(a.container);
      this.afterimageLayer.addChild(b.container);
      this.visualAfterimageRenderers = [a, b];
    }
    return this.visualAfterimageRenderers;
  }

  private hideVisualAfterimages(): void {
    if (!this.visualAfterimageRenderers) return;
    this.visualAfterimageRenderers[0].container.visible = false;
    this.visualAfterimageRenderers[1].container.visible = false;
  }

  public reset(): void {
    this.blinkCooldown = 0;
    this.escapeWindowTimer = 0;
    this.ultTimer = 0;
    this.ultDashTimer = 0;
    this.ultDashTargetId = null;
    this.ultDashTargetX = 0;
    this.eActiveTimer = 0;
    this.eBackflipDone = false;
    this.eLungeTarget = null;
    this.eHitApplied = false;
    this.eTickAcc = 0;
    this.eSlashCount = 0;
    this.lastSilencedTimer = 0;
    this.silencedTargetId = null;
    this.silencedTargetPos = null;
    this.shadowCritTimer = 0;
    this.afterimages = [];
    this.eyeTrail = [];
    this.finisherBursts = [];
    this.choke = null;
    this.blitzVisualTimer = 0;
    this.hideVisualAfterimages();
    this.gfx.clear();
  }

  public getSnapshot(): KohanoSnapshot {
    return {
      escapeReady: this.escapeWindowTimer > 0,
      escapeWindowTimer: Math.max(0, this.escapeWindowTimer),
      blinkCooldown: Math.max(0, this.blinkCooldown),
      ultTimer: Math.max(0, this.ultTimer),
      ultDashing: this.ultDashTimer > 0,
      choking: Boolean(this.choke && !this.choke.resolved),
      chokeChargePct: this.choke ? Math.round(this.choke.chargeRatio * 100) : 0,
      chokeResistPct: this.choke ? Math.round(this.choke.resistMeter) : 0,
      silenceActive: this.lastSilencedTimer > 0,
      silenceRemaining: Math.max(0, this.lastSilencedTimer),
      shadowCritTimer: Math.max(0, this.shadowCritTimer),
    };
  }

  public addAfterimage(x: number, y: number, facing: 1 | -1, color = 0x38bdf8, rgbSplit = true): void {
    this.afterimages.push({ x, y, facing, life: 0.32, maxLife: 0.32, color, rgbSplit });
    if (this.afterimages.length > 16) this.afterimages.shift();
  }

  public addFinisherBurst(x: number, y: number, radius = 148): void {
    this.finisherBursts.push({ x, y, life: 0.42, maxLife: 0.42, radius });
    if (this.finisherBursts.length > 6) this.finisherBursts.shift();
  }

  /** Lv.2: Hit 5 & [E] lunge deal +18% damage */
  public getHit5OrEDamageMult(heroLevel: number): number {
    return heroLevel >= 2 ? 1 + KOHANO_CONFIG.lv2Hit5AndEDmgBonus : 1.0;
  }

  /** Lv.2: Hit 5 & [E] lunge deal +15% Posture Break */
  public getHit5OrEPostureMult(heroLevel: number): number {
    return heroLevel >= 2 ? 1 + KOHANO_CONFIG.lv2PostureBreakBonus : 1.0;
  }

  /** Lv.3: Arm 2.5s guaranteed Crit window after [F] Blink or [R] Escape */
  public armShadowCrit(heroLevel: number): void {
    if (heroLevel >= 3) {
      this.shadowCritTimer = KOHANO_CONFIG.lv3ShadowCritWindow;
    }
  }

  /** Lv.3: Consume active guaranteed Crit (+18% Crit DMG) on the next attack */
  public consumeShadowCrit(heroLevel: number): { guaranteedCrit: boolean; critDmgBonus: number } {
    if (heroLevel >= 3 && this.shadowCritTimer > 0) {
      this.shadowCritTimer = 0;
      return { guaranteedCrit: true, critDmgBonus: KOHANO_CONFIG.lv3ShadowCritDmgBonus };
    }
    return { guaranteedCrit: false, critDmgBonus: 0 };
  }

  /** Lv.4: +4% Lifesteal against isolated targets */
  public getIsolatedLifesteal(heroLevel: number, isIsolated: boolean): number {
    return heroLevel >= 4 && isIsolated ? KOHANO_CONFIG.lv4IsolatedLifesteal : 0;
  }

  /** Lv.5: [E]/[Q] +22% damage */
  public getSkillEQDamageMult(heroLevel: number): number {
    return heroLevel >= 5 ? 1 + KOHANO_CONFIG.lv5SkillEQDmgBonus : 1.0;
  }

  public beginE(ownerX: number, ownerY: number, facing: 1 | -1, aimWorld: Vec2): void {
    this.eActiveTimer = 0.78;
    this.eBackflipDone = false;
    this.eHitApplied = false;
    this.eTickAcc = 0;
    this.eSlashCount = 0;
    const dx = aimWorld.x - ownerX;
    const clampedDx = Math.max(
      -KOHANO_CONFIG.eLungeMaxRange,
      Math.min(KOHANO_CONFIG.eLungeMaxRange, dx)
    );
    const targetX = Math.max(80, Math.min(4920, ownerX + (Math.abs(clampedDx) > 30 ? clampedDx : facing * 340)));
    this.eLungeTarget = { x: targetX, y: ownerY };
    this.addAfterimage(ownerX, ownerY, facing, 0x38bdf8, true);
  }

  public markEHit(
    silencedDuration = KOHANO_CONFIG.eSilenceDuration,
    targetId: number | null = null,
    targetPos: Vec2 | null = null
  ): void {
    this.eHitApplied = true;
    this.escapeWindowTimer = KOHANO_CONFIG.eEscapeWindow;
    this.lastSilencedTimer = Math.max(this.lastSilencedTimer, silencedDuration);
    if (targetId !== null) this.silencedTargetId = targetId;
    if (targetPos) this.silencedTargetPos = { x: targetPos.x, y: targetPos.y };
  }

  public consumeEscapeWindow(heroLevel = 1): boolean {
    if (this.escapeWindowTimer <= 0) return false;
    this.escapeWindowTimer = 0;
    this.armShadowCrit(heroLevel);
    return true;
  }

  public triggerBlink(
    ownerX: number,
    ownerY: number,
    facing: 1 | -1,
    aimWorld: Vec2,
    arenaWidth: number,
    cooldownMult = 1.0,
    heroLevel = 1
  ): { x: number; y: number; facing: 1 | -1 } | null {
    if (this.blinkCooldown > 0) return null;
    this.blinkCooldown = KOHANO_CONFIG.fBlinkCooldown * Math.max(0.4, cooldownMult);
    this.armShadowCrit(heroLevel);
    const dx = aimWorld.x - ownerX;
    const dist = Math.hypot(dx, aimWorld.y - ownerY);
    const dir: 1 | -1 = Math.abs(dx) > 8 ? (dx >= 0 ? 1 : -1) : facing;
    const step = dist > 20 ? Math.min(KOHANO_CONFIG.fBlinkRange, dist) : KOHANO_CONFIG.fBlinkRange;
    const nextX = Math.max(70, Math.min(arenaWidth - 70, ownerX + dir * step));
    const midX = (ownerX + nextX) * 0.5;
    this.addAfterimage(ownerX, ownerY, dir, 0x38bdf8, true);
    this.addAfterimage(midX, ownerY, dir, 0xa855f7, true);
    return { x: nextX, y: ownerY, facing: dir };
  }

  /**
   * Pure 1v1 Street Assassin Ultimate [Q] — Chokehold Takedown:
   * Zero clones spawned. Grants +25% move speed, boosted dodge, +20% CC immunity,
   * and dashes directly toward the living enemy closest to the cursor to engage 1v1.
   */
  public beginUlt(
    ownerX: number,
    groundY: number,
    facing: 1 | -1,
    aimWorld?: Vec2,
    targets: KohanoTargetView[] = []
  ): { dashTargetId: number | null; dashTargetX: number; dashFacing: 1 | -1 } {
    this.groundY = groundY;
    this.ultTimer = KOHANO_CONFIG.qDuration;
    this.ultDashTimer = KOHANO_CONFIG.qDashMaxDuration;
    this.choke = null;

    const liveTargets = targets.filter((t) => t.hp > 0);
    const refX = aimWorld ? aimWorld.x : ownerX + facing * 260;
    const refY = aimWorld ? aimWorld.y : groundY - 48;
    let chosen: KohanoTargetView | null = null;
    let bestDist = Infinity;
    for (const t of liveTargets) {
      const d = Math.hypot(t.x - refX, (t.y - 48) - refY);
      if (d < bestDist) {
        bestDist = d;
        chosen = t;
      }
    }

    this.ultDashTargetId = chosen ? chosen.id : null;
    this.ultDashTargetX = chosen
      ? chosen.x
      : Math.max(80, Math.min(4920, ownerX + (aimWorld ? Math.sign(aimWorld.x - ownerX || facing) : facing) * 440));
    const dashFacing: 1 | -1 = this.ultDashTargetX >= ownerX ? 1 : -1;
    this.addAfterimage(ownerX, groundY, dashFacing, 0x38bdf8, true);
    return {
      dashTargetId: this.ultDashTargetId,
      dashTargetX: this.ultDashTargetX,
      dashFacing,
    };
  }

  public startChoke(target: KohanoTargetView): boolean {
    if (this.choke && !this.choke.resolved) return false;
    this.choke = {
      targetId: target.id,
      targetName: target.name,
      targetX: target.x,
      targetY: target.y,
      holdTime: 0,
      maxDuration: KOHANO_CONFIG.qChokeMaxDuration,
      chargeRatio: 0,
      resistMeter: KOHANO_CONFIG.qChokeResistStart,
      aiMashTimer: 0.26,
      resolved: false,
    };
    return true;
  }

  public mashResist(): void {
    if (!this.choke || this.choke.resolved) return;
    this.choke.resistMeter = Math.min(100, this.choke.resistMeter + KOHANO_CONFIG.qChokeResistMashGain);
  }

  public update(
    dt: number,
    ownerX: number,
    ownerY: number,
    groundY: number,
    baseAtk: number,
    holdingAttack: boolean,
    targets: KohanoTargetView[],
    callbacks: KohanoHitCallback,
    draw = true,
    heroLevel = 1
  ): void {
    this.clock += dt;
    this.groundY = groundY;
    if (this.blinkCooldown > 0) this.blinkCooldown = Math.max(0, this.blinkCooldown - dt);
    if (this.escapeWindowTimer > 0) this.escapeWindowTimer = Math.max(0, this.escapeWindowTimer - dt);
    if (this.ultTimer > 0) this.ultTimer = Math.max(0, this.ultTimer - dt);
    if (this.eActiveTimer > 0) this.eActiveTimer = Math.max(0, this.eActiveTimer - dt);
    if (this.lastSilencedTimer > 0) {
      this.lastSilencedTimer = Math.max(0, this.lastSilencedTimer - dt);
      if (this.lastSilencedTimer <= 0) {
        this.silencedTargetId = null;
        this.silencedTargetPos = null;
      } else if (this.silencedTargetId !== null) {
        const sTarget = targets.find((t) => t.id === this.silencedTargetId && t.hp > 0);
        if (sTarget) this.silencedTargetPos = { x: sTarget.x, y: sTarget.y };
      }
    }
    if (this.shadowCritTimer > 0) this.shadowCritTimer = Math.max(0, this.shadowCritTimer - dt);
    if (this.blitzVisualTimer > 0) this.blitzVisualTimer = Math.max(0, this.blitzVisualTimer - dt);

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    for (let i = this.eyeTrail.length - 1; i >= 0; i--) {
      this.eyeTrail[i].life -= dt;
      if (this.eyeTrail[i].life <= 0) this.eyeTrail.splice(i, 1);
    }
    for (let i = this.finisherBursts.length - 1; i >= 0; i--) {
      this.finisherBursts[i].life -= dt;
      if (this.finisherBursts[i].life <= 0) this.finisherBursts.splice(i, 1);
    }

    // 1v1 [Q] Engage Dash toward target closest to cursor
    if (this.ultDashTimer > 0 && !this.choke) {
      this.ultDashTimer = Math.max(0, this.ultDashTimer - dt);
      // Persistent neon glasses eye-trail during Q dash
      this.eyeTrail.push({ x: ownerX, y: ownerY - 62, life: 0.28, maxLife: 0.28 });
      if (this.eyeTrail.length > 18) this.eyeTrail.shift();

      const liveTargets = targets.filter((t) => t.hp > 0);
      let target =
        this.ultDashTargetId !== null
          ? liveTargets.find((t) => t.id === this.ultDashTargetId) ?? null
          : null;
      if (!target && liveTargets.length > 0) {
        target = liveTargets.reduce((best, cur) =>
          Math.abs(cur.x - ownerX) < Math.abs(best.x - ownerX) ? cur : best
        );
        this.ultDashTargetId = target.id;
      }

      const goalX = target ? target.x : this.ultDashTargetX;
      const dx = goalX - ownerX;
      const dir: 1 | -1 = dx >= 0 ? 1 : -1;
      callbacks.onDashMove?.(dir * KOHANO_CONFIG.qDashSpeed, dir);
      if (Math.floor(this.clock * 22) !== Math.floor((this.clock - dt) * 22)) {
        this.addAfterimage(ownerX, ownerY, dir, 0x38bdf8, true);
      }

      if (target && Math.abs(target.x - ownerX) <= KOHANO_CONFIG.qEngageContactRadius && Math.abs(target.y - ownerY) <= 130) {
        this.ultDashTimer = 0;
        if (target.isBoss) {
          // Boss PvE rule: cannot hard-grab or stun; immediate afterimage blitz slam!
          const blitzDmg = computeKohanoBossBlitzDamage(baseAtk, heroLevel);
          this.blitzVisualTimer = 0.7;
          this.blitzVisualPos = { x: target.x, y: target.y };
          this.addFinisherBurst(target.x, target.y - 44, 158);
          callbacks.onBossBlitz(target.id, blitzDmg, KOHANO_CONFIG.bossSlowSeconds);
          callbacks.onSpawnRing(target.x, target.y - 40, 0xa855f7, 145);
          callbacks.onSpawnRing(target.x, target.y - 40, 0x38bdf8, 108);
          callbacks.onShake(18);
          callbacks.onSpawnText(target.x, target.y - 122, 'DƯ ẢNH ĐỘT KÍCH · CHẬM 25%!', 0x38bdf8, 21);
        } else {
          this.startChoke(target);
          callbacks.onSpawnRing(target.x, target.y - 44, 0x38bdf8, 106);
          callbacks.onShake(10);
          callbacks.onSpawnText(target.x, target.y - 110, 'SIẾT CỔ 1v1! [E] KHÁNG CỰ', 0x60a5fa, 19);
        }
      } else if (!target && Math.abs(dx) <= 44) {
        this.ultDashTimer = 0;
      }
    }

    // Active 1v1 chokehold struggle & finisher
    if (this.choke && !this.choke.resolved) {
      const target = targets.find((t) => t.id === this.choke?.targetId && t.hp > 0);
      if (!target) {
        this.choke = null;
      } else {
        this.choke.targetX = target.x;
        this.choke.targetY = target.y;
        this.choke.holdTime += dt;
        const chargeSpeed = holdingAttack ? 0.68 : 0.22;
        this.choke.chargeRatio = Math.min(1, this.choke.chargeRatio + chargeSpeed * dt);
        this.choke.resistMeter = Math.max(
          0,
          this.choke.resistMeter - (KOHANO_CONFIG.qChokeResistDrainPerSec + this.choke.chargeRatio * 14) * dt
        );

        // PvE / AI enemies resist fairly via periodic E-mash
        if (!target.isRemoteHuman && !target.isDummy) {
          this.choke.aiMashTimer -= dt;
          if (this.choke.aiMashTimer <= 0) {
            this.choke.aiMashTimer = target.isBoss ? 0.16 : 0.34;
            this.choke.resistMeter = Math.min(100, this.choke.resistMeter + 7.5);
          }
        }

        const brokeResist = this.choke.resistMeter <= 0;
        const timedOut = this.choke.holdTime >= this.choke.maxDuration;
        if (brokeResist || timedOut) {
          const dmg = computeKohanoChokeSlamDamage(
            baseAtk,
            this.choke.chargeRatio,
            target.isBoss,
            brokeResist,
            heroLevel
          );
          const stun = brokeResist && !target.isBoss ? KOHANO_CONFIG.qChokeStunSeconds : 0;
          this.choke.resolved = true;
          this.addFinisherBurst(target.x, target.y - 44, brokeResist ? 168 : 108);
          callbacks.onChokeResolve(target.id, dmg, stun, brokeResist, target.isBoss);
          callbacks.onSpawnRing(target.x, target.y - 36, brokeResist ? 0x38bdf8 : 0x1d4ed8, brokeResist ? 142 : 84);
          if (brokeResist) {
            callbacks.onSpawnRing(target.x, target.y - 36, 0xa855f7, 108);
          }
          callbacks.onShake(brokeResist ? 20 : 10);
          callbacks.onSpawnText(
            target.x,
            target.y - 118,
            brokeResist ? (target.isBoss ? 'CRIT BURST!' : 'SLAM ×1.5 CRIT · CHOÁNG 2s!') : 'THOÁT KHỐNG!',
            brokeResist ? 0x38bdf8 : 0xfacc15,
            21
          );
          this.choke = null;
        }
      }
    }

    if (draw) this.render(ownerX, ownerY);
  }

  private render(_ownerX: number, _ownerY: number): void {
    const g = this.gfx;
    g.clear();

    // 1. Chromatic RGB-split motion smears on [E] backflip, [F] blink, [R] escape & [Q] dash
    for (const img of this.afterimages) {
      const a = Math.max(0, img.life / img.maxLife) * 0.52;
      if (img.rgbSplit) {
        const split = (1 - img.life / img.maxLife) * 8 + 4;
        // Cyan offset layer
        g.circle(img.x - split, img.y - 54, 10.5).fill({ color: 0x38bdf8, alpha: a * 0.72 });
        g.moveTo(img.x - split, img.y - 44).lineTo(img.x - split, img.y - 16).stroke({ color: 0x38bdf8, width: 7, alpha: a * 0.7 });
        // Magenta offset layer
        g.circle(img.x + split, img.y - 54, 10.5).fill({ color: 0xf43f5e, alpha: a * 0.62 });
        g.moveTo(img.x + split, img.y - 44).lineTo(img.x + split, img.y - 16).stroke({ color: 0xa855f7, width: 7, alpha: a * 0.62 });
      }
      g.circle(img.x, img.y - 54, 10).fill({ color: img.color, alpha: a });
      g.moveTo(img.x, img.y - 44).lineTo(img.x, img.y - 18).stroke({ color: img.color, width: 6, alpha: a });
      g.moveTo(img.x, img.y - 18).lineTo(img.x - 10, img.y).stroke({ color: img.color, width: 5, alpha: a });
      g.moveTo(img.x, img.y - 18).lineTo(img.x + 10, img.y).stroke({ color: img.color, width: 5, alpha: a });
    }

    // 2. Persistent neon glasses eye-trail on [Q] dash
    if (this.eyeTrail.length >= 2) {
      for (let i = 1; i < this.eyeTrail.length; i++) {
        const prev = this.eyeTrail[i - 1];
        const cur = this.eyeTrail[i];
        const a = Math.max(0, cur.life / cur.maxLife);
        g.moveTo(prev.x, prev.y - 2).lineTo(cur.x, cur.y - 2).stroke({
          color: 0xf43f5e,
          width: 4.5 * a + 1,
          alpha: a * 0.42,
          cap: 'round',
        });
        g.moveTo(prev.x, prev.y).lineTo(cur.x, cur.y).stroke({
          color: 0x60a5fa,
          width: 5.5 * a + 1.2,
          alpha: a * 0.72,
          cap: 'round',
        });
        g.moveTo(prev.x, prev.y).lineTo(cur.x, cur.y).stroke({
          color: 0xf0f9ff,
          width: 2.0 * a + 0.5,
          alpha: a * 0.96,
          cap: 'round',
        });
      }
    }

    // 3. Cracked-seal Ult lockout ring VFX around silenced target (2.8s)
    if (this.lastSilencedTimer > 0 && this.silencedTargetPos) {
      drawKohanoLockoutRing(
        g,
        this.silencedTargetPos.x,
        this.silencedTargetPos.y,
        this.clock,
        this.lastSilencedTimer / KOHANO_CONFIG.eSilenceDuration
      );
    }

    // 4. Strictly visual 2 holographic multi-color hoodie afterimages during [Q] chokehold or Boss blitz
    const showHolograms = Boolean((this.choke && !this.choke.resolved) || this.blitzVisualTimer > 0);
    if (showHolograms) {
      const center = this.choke
        ? { x: this.choke.targetX, y: this.choke.targetY }
        : this.blitzVisualPos;
      const charge = this.choke ? this.choke.chargeRatio : 1;
      const [frA, frB] = this.ensureVisualAfterimages();
      const kohanoDef = CHARACTER_DEFINITIONS.kohano;
      const skelOpts = buildHeroSkeletonOptions('kohano');
      const cycleColors = [0x38bdf8, 0x2563eb, 0xa855f7];

      const pair = [
        { fr: frA, side: -1 as -1 | 1, phaseOffset: 0, state: 'kohanoAttack2' as const },
        { fr: frB, side: 1 as -1 | 1, phaseOffset: Math.PI, state: 'kohanoAttack4' as const },
      ];
      for (let i = 0; i < pair.length; i++) {
        const item = pair[i];
        const orbit = Math.sin(this.clock * 11 + item.phaseOffset);
        const ax = center.x + item.side * (62 + orbit * 22);
        const ay = center.y;
        const facing: 1 | -1 = ax <= center.x ? 1 : -1;
        const stDur = 0.28;
        const stTime = (this.clock * 1.45 + i * 0.14) % stDur;
        const pose = evaluateTargetPose(item.state, stTime, stDur, this.clock + i, 0, 'kohano', false, false);
        const joints = computeSkeleton(ax, ay, facing, pose, 1.0, skelOpts);
        item.fr.container.visible = true;
        item.fr.container.alpha = 0.56 + Math.abs(orbit) * 0.24;
        const holoTint = cycleColors[(Math.floor(this.clock * 8) + i) % cycleColors.length];
        item.fr.render(
          joints,
          ax,
          this.groundY,
          ay,
          facing,
          {
            ...kohanoDef.palette,
            outline: holoTint,
            glow: i === 0 ? 0x38bdf8 : 0xa855f7,
          },
          1.0,
          buildHeroRenderOptions('kohano', {
            state: item.state,
            clock: this.clock + i * 0.7,
            facing,
            energyAura: 0.72,
          })
        );

        // Additive-style cross-strike chromatic ribbons weaving around the target
        const slashY = center.y - 46 + (i === 0 ? -12 : 10);
        const slashCol = i === 0 ? 0x38bdf8 : 0xa855f7;
        g.moveTo(ax, slashY - 14)
          .quadraticCurveTo(center.x, slashY - 34 + orbit * 14, center.x + facing * 48, slashY + 12)
          .stroke({ color: 0x1d4ed8, width: 11, alpha: 0.22, cap: 'round' });
        g.moveTo(ax, slashY - 14)
          .quadraticCurveTo(center.x, slashY - 34 + orbit * 14, center.x + facing * 48, slashY + 12)
          .stroke({ color: slashCol, width: 5, alpha: 0.76, cap: 'round' });
        g.moveTo(ax, slashY - 14)
          .quadraticCurveTo(center.x, slashY - 34 + orbit * 14, center.x + facing * 48, slashY + 12)
          .stroke({ color: 0xf0f9ff, width: 1.8, alpha: 0.94, cap: 'round' });
      }

      // Pulsing ground impact rings scaling with choke charge
      const ringRadius = 46 + charge * 52 + Math.sin(this.clock * 18) * 6;
      g.ellipse(center.x, center.y - 3, ringRadius, ringRadius * 0.24).stroke({
        color: 0xa855f7,
        width: 4,
        alpha: 0.38 + charge * 0.34,
      });
      g.ellipse(center.x, center.y - 3, ringRadius * 0.72, ringRadius * 0.17).stroke({
        color: 0x38bdf8,
        width: 2.2,
        alpha: 0.75,
      });
    } else {
      this.hideVisualAfterimages();
    }

    // 5. High-contrast chromatic burst on finisher slam / Boss blitz
    for (const b of this.finisherBursts) {
      const p = 1 - b.life / b.maxLife;
      const a = Math.max(0, b.life / b.maxLife);
      const r = 24 + b.radius * p;
      g.circle(b.x, b.y, r).stroke({ color: 0x1d4ed8, width: 12 * a, alpha: a * 0.4 });
      g.circle(b.x, b.y, r * 0.86).stroke({ color: 0xa855f7, width: 6 * a, alpha: a * 0.78 });
      g.circle(b.x, b.y, r * 0.72).stroke({ color: 0x38bdf8, width: 3.5 * a, alpha: a * 0.92 });
      g.circle(b.x, b.y, r * 0.38).fill({ color: 0xf0f9ff, alpha: a * 0.55 });
    }

    // 6. Choke-hold tug-of-war gauge above target
    if (this.choke && !this.choke.resolved) {
      const cx = this.choke.targetX;
      const cy = this.choke.targetY - 124;
      const w = 138;
      // Tension aura ring
      g.circle(cx, this.choke.targetY - 46, 38 + Math.sin(this.clock * 22) * 5).stroke({
        color: 0x38bdf8,
        width: 3,
        alpha: 0.85,
      });
      // Resist bar (opponent mashes E)
      g.roundRect(cx - w / 2, cy, w, 12, 4).fill({ color: 0x0f172a, alpha: 0.88 });
      g.roundRect(cx - w / 2, cy, w, 12, 4).stroke({ color: 0x38bdf8, width: 1.5, alpha: 0.95 });
      const resW = Math.max(0, (this.choke.resistMeter / 100) * (w - 4));
      const resColor = this.choke.resistMeter > 40 ? 0xfacc15 : 0xf43f5e;
      g.roundRect(cx - w / 2 + 2, cy + 2, resW, 8, 2.5).fill({ color: resColor, alpha: 0.96 });
      // Charge bar (Kohano holds LMB)
      const chgW = Math.max(0, this.choke.chargeRatio * (w - 4));
      g.roundRect(cx - w / 2, cy + 16, w, 7, 3).fill({ color: 0x0f172a, alpha: 0.84 });
      g.roundRect(cx - w / 2 + 2, cy + 17.5, chgW, 4, 2).fill({ color: 0xa855f7, alpha: 0.96 });
    }
  }
}
