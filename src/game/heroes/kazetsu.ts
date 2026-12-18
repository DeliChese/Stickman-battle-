import { battleRandom } from '../features/duelRandom';
import { Container, Graphics } from 'pixi.js';
import type { BonePose } from '../types';

export const KAZETSU_CC = Object.freeze({ gustStun: 0.2, vortexRefresh: 0.25, slashStun: 0.25, finalStun: 0.5 });
export const KAZETSU_Q_HIT_COOLDOWN = 0.15;
export const KAZETSU_Q_PULL_INTERVAL = 0.45;
const KAZETSU_Q_PULL_DURATION = 1.9;
const KAZETSU_Q_SLASH_COUNT = 8;
const KAZETSU_Q_RECOVERY = 0.14;
const STORM_TIME_EPSILON = 1e-6;

function stormSpinAngle(seconds: number): number {
  return seconds * Math.PI / KAZETSU_Q_HIT_COOLDOWN;
}

export function rotateKazetsuStormPose(pose: BonePose, seconds: number): BonePose {
  const angle = stormSpinAngle(seconds);
  return {
    ...pose,
    torso: pose.torso + angle,
    upperArmL: pose.upperArmL - angle,
    upperArmR: pose.upperArmR - angle,
    upperLegL: pose.upperLegL - angle,
    upperLegR: pose.upperLegR - angle,
  };
}

export interface KazetsuEnemyTarget {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isElite: boolean;
  isDummy: boolean;
  state: string;
  isAttackingActive: boolean;
  slowTimer: number;
  stunTimer: number;
  flashTimer: number;
}

export interface KazetsuPlayerRef {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: string;
  isAirborne: boolean;
  isMovingHorizontally: boolean;
}

export interface KazetsuUpdateContext {
  pvp?: boolean;
  player: KazetsuPlayerRef;
  enemies: KazetsuEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  skillEMaxCd: number;
  clock: number;
  dealDirectDamage: (
    enemyId: number,
    rawDmg: number,
    knockbackX: number,
    knockbackY: number,
    stunSec: number,
    heavy: boolean,
    source?: 'storm'
  ) => void;
  trapEnemyInVortex: (enemyId: number, x: number, y: number, facing: 1 | -1, stunSec: number) => void;
  moveStormSpinner: (x: number, y: number, spinTime: number) => void;
  spawnStormSlash: (x: number, y: number, isFinal: boolean) => void;
  endStormSlashPose: (x: number, groundY: number) => void;
  reduceSkillECooldown: (amountSec: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playSlash: (heavy: boolean) => void;
  playDash: () => void;
  playBurst: () => void;
}

interface WindCyclone {
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  traveled: number;
  maxDist: number;
  life: number;
  maxLife: number;
  hitIds: Set<number>;
}

interface WindStormState {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  phase: 'pull' | 'slash';
  elapsed: number;
  nextBeatAt: number;
  spinStartAt: number;
  slashIndex: number;
  trappedIds: Set<number>;
  nextHitAt: Map<number, number>;
  slashArcs: Array<{ x: number; y: number; angle: number; life: number }>;
}

export class KazetsuController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public wind = 0; // 0..100 Phong Lực
  public primedTimer = 0; // 0..6.0s Phong Khai (100 Gió)
  public postQSpeedTimer = 0; // 5.0s +15% move speed buff after finishing Q wind slashes!
  private idleTimer = 0;
  private tailwindTriggeredThisE = false;

  private cyclones: WindCyclone[] = [];
  private storm: WindStormState = {
    active: false,
    x: 0,
    y: 0,
    radius: 220,
    phase: 'pull',
    elapsed: 0,
    nextBeatAt: 0,
    spinStartAt: 0,
    slashIndex: 0,
    trappedIds: new Set(),
    nextHitAt: new Map(),
    slashArcs: [],
  };

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.wind = 0;
    this.primedTimer = 0;
    this.postQSpeedTimer = 0;
    this.idleTimer = 0;
    this.tailwindTriggeredThisE = false;
    this.cyclones = [];
    this.storm.active = false;
    this.storm.trappedIds.clear();
    this.storm.nextHitAt.clear();
    this.storm.slashArcs = [];
    this.gfx.clear();
  }

  public addWind(amount: number): void {
    if (amount <= 0) return;
    const prev = this.wind;
    this.wind = Math.min(100, this.wind + amount);
    this.idleTimer = 0;
    if (this.wind >= 100 && (prev < 100 || this.primedTimer <= 0)) {
      this.primedTimer = 6.0;
    }
  }

  public getMoveSpeedMult(): number {
    let mult = 1.0;
    if (this.wind >= 50 || this.primedTimer > 0) mult *= 1.08;
    if (this.postQSpeedTimer > 0) mult *= 1.15;
    return mult;
  }

  public isWindPrimed(): boolean {
    return this.primedTimer > 0 && this.wind >= 100;
  }

  public isStormActive(): boolean {
    return this.storm.active;
  }

  public getPvpFxState(): {
    storm: { active: boolean; x: number; y: number; radius: number; phase: string };
    cyclones: Array<{ x: number; y: number; facing: 1 | -1; radius: number }>;
  } {
    return {
      storm: {
        active: this.storm.active,
        x: this.storm.x,
        y: this.storm.y,
        radius: this.storm.radius,
        phase: this.storm.phase,
      },
      cyclones: this.cyclones.map((c) => ({
        x: c.x,
        y: c.y,
        facing: c.facing,
        radius: 38,
      })),
    };
  }

  public isStormDamageReduced(): boolean {
    return this.storm.active && this.storm.phase === 'slash';
  }

  public isEnemyTrappedInStorm(enemyId: number): boolean {
    return this.storm.active && this.storm.trappedIds.has(enemyId);
  }

  public onDodge(): void {
    this.addWind(15);
  }

  public onBasicHit(): void {
    this.addWind(6);
  }

  public onSkillEStart(): void {
    this.tailwindTriggeredThisE = false;
    this.addWind(25);
  }

  /** If Phong Khai (100 Gió) is active, consume it on next basic attack to fire a piercing Lốc Xoáy! */
  public tryTriggerPrimedCyclone(
    x: number,
    y: number,
    facing: 1 | -1,
    spawnFloatingText?: (x: number, y: number, text: string, color: number, size: number) => void
  ): boolean {
    if (!this.isWindPrimed()) return false;
    this.wind = 0;
    this.primedTimer = 0;
    this.cyclones.push({
      x: x + facing * 42,
      y,
      vx: facing * 640,
      facing,
      traveled: 0,
      maxDist: 300,
      life: 0.56,
      maxLife: 0.56,
      hitIds: new Set(),
    });
    spawnFloatingText?.(x, y - 108, 'PHONG KHAI — LỐC XOÁY!', 0xbef264, 18);
    return true;
  }

  /** Cuồng Phong Cửu Thiên forms at the cursor, then Kazetsu spins through eight slashes. */
  public startStormQ(
    targetX: number,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    vfxScale: number
  ): { stormX: number; radius: number; bonusPct: number } {
    const bonusSteps = Math.floor(this.wind / 10);
    const bonusPct = Math.min(30, bonusSteps * 3);
    this.wind = 0;
    this.primedTimer = 0;

    const stormX = Math.max(arenaLeft + 140, Math.min(arenaRight - 140, targetX));
    const radius = Math.round(285 * (1 + bonusPct / 100) * Math.min(1.25, 0.94 + vfxScale * 0.08));

    this.storm = {
      active: true,
      x: stormX,
      y: groundY,
      radius,
      phase: 'pull',
      elapsed: 0,
      nextBeatAt: KAZETSU_Q_PULL_INTERVAL,
      spinStartAt: 0,
      slashIndex: 0,
      trappedIds: new Set(),
      nextHitAt: new Map(),
      slashArcs: [],
    };
    return { stormX, radius, bonusPct };
  }

  public update(dt: number, ctx: KazetsuUpdateContext): void {
    const p = ctx.player;

    // 1. Passive Phong Lực generation & decay
    if (p.isAirborne) {
      this.addWind(14 * dt);
    } else if (p.isMovingHorizontally) {
      this.addWind(10 * dt);
    } else if (p.state === 'idle') {
      this.idleTimer += dt;
      if (this.idleTimer >= 1.5 && this.primedTimer <= 0) {
        this.wind = Math.max(0, this.wind - 12 * dt);
      }
    } else {
      this.idleTimer = 0;
    }

    if (this.primedTimer > 0) {
      this.primedTimer = Math.max(0, this.primedTimer - dt);
      if (this.primedTimer <= 0 && this.wind >= 100) {
        this.wind = 92;
      }
    }
    if (this.postQSpeedTimer > 0) {
      this.postQSpeedTimer = Math.max(0, this.postQSpeedTimer - dt);
    }

    // 2. Skill E Thuận Phong check (dashing through an active enemy attack refunds 40% E CD + 20 Gió!)
    if (
      !this.tailwindTriggeredThisE &&
      (p.state === 'kazetsuSkillE' || p.state === 'kazetsuAirSkillE')
    ) {
      for (const e of ctx.enemies) {
        if (e.state === 'death' || !e.isAttackingActive) continue;
        if (Math.abs(e.x - p.x) <= 130 && Math.abs(e.y - p.y) <= 110) {
          this.tailwindTriggeredThisE = true;
          ctx.reduceSkillECooldown(ctx.skillEMaxCd * 0.4);
          this.addWind(20);
          ctx.spawnAuraRing(p.x, p.y - 46, 0xbef264, 118);
          ctx.spawnFloatingText(p.x, p.y - 112, 'THUẬN PHONG! -40% CD E', 0xd9f99d, 19);
          ctx.pushEvent('THUẬN PHONG — HOÀN 40% HỒI CHIÊU E & +20 GIÓ!');
          ctx.playDash();
          break;
        }
      }
    }

    // 3. Update Phong Khai Cyclones (26 DMG, pierces all enemies, launches 0.4s)
    for (let i = this.cyclones.length - 1; i >= 0; i--) {
      const c = this.cyclones[i];
      const stepX = c.vx * dt;
      c.x += stepX;
      c.traveled += Math.abs(stepX);
      c.life -= dt;

      for (const e of ctx.enemies) {
        if (e.state === 'death' || c.hitIds.has(e.id)) continue;
        if (Math.abs(e.x - c.x) <= 64 && Math.abs(e.y - c.y) <= 115) {
          c.hitIds.add(e.id);
          const dmg = Math.round(26 * ctx.damageMult);
          const launchY = e.isBoss ? -60 : -340;
          const stun = e.isBoss ? 0 : KAZETSU_CC.gustStun;
          ctx.dealDirectDamage(e.id, dmg, c.facing * 240, launchY, stun, false);
          ctx.spawnAuraRing(e.x, e.y - 44, 0xa3e635, 68);
        }
      }

      if (c.life <= 0 || c.traveled >= c.maxDist) {
        this.cyclones.splice(i, 1);
      }
    }

    // 4. Update Q — Cuồng Phong Cửu Thiên
    if (this.storm.active) {
      this.updateStorm(dt, ctx);
    }

    for (let i = this.storm.slashArcs.length - 1; i >= 0; i--) {
      this.storm.slashArcs[i].life -= dt;
      if (this.storm.slashArcs[i].life <= 0) {
        this.storm.slashArcs.splice(i, 1);
      }
    }

    this.render(ctx.clock);
  }

  private updateStorm(dt: number, ctx: KazetsuUpdateContext): void {
    const storm = this.storm;
    storm.elapsed += dt;
    const now = storm.elapsed + STORM_TIME_EPSILON;
    const liveTargets = ctx.enemies.filter((enemy) => {
      if (enemy.hp > 0 && enemy.state !== 'death') return true;
      storm.trappedIds.delete(enemy.id);
      return false;
    });
    // PvP opponents are controlled by their own simulation and only react on a confirmed hit.
    if (ctx.pvp !== true && storm.slashIndex < KAZETSU_Q_SLASH_COUNT) {
      const liftProgress = Math.min(1, storm.elapsed / 0.25);
      for (const enemy of liveTargets) {
        const caught = storm.trappedIds.has(enemy.id);
        if (!caught && Math.abs(enemy.x - storm.x) > storm.radius) continue;
        storm.trappedIds.add(enemy.id);
        const angle = storm.elapsed * 11.5 + enemy.id * 1.9;
        const orbit = Math.min(72, storm.radius * 0.3) * (0.65 + 0.35 * Math.sin(angle * 0.5));
        const x = Math.max(ctx.arenaLeft + 56, Math.min(ctx.arenaRight - 56, storm.x + Math.cos(angle) * orbit));
        const y = ctx.groundY - liftProgress * (86 + (enemy.id % 3) * 20) - Math.sin(angle * 0.85) * 18;
        ctx.trapEnemyInVortex(enemy.id, x, y, Math.cos(angle) >= 0 ? 1 : -1, KAZETSU_CC.vortexRefresh);
        if (!caught) ctx.spawnFloatingText(x, y - 88, 'CHÓNG MẶT!', 0xfef08a, 16);
      }
    }

    if (storm.phase === 'pull') {
      if (now >= storm.nextBeatAt && storm.nextBeatAt <= KAZETSU_Q_PULL_DURATION) {
        this.damageStormTargets(ctx, liveTargets, 6, storm.radius, KAZETSU_CC.vortexRefresh, false);
        storm.nextBeatAt = storm.elapsed + KAZETSU_Q_PULL_INTERVAL;
        ctx.addShake(4.5);
      }
      if (now >= KAZETSU_Q_PULL_DURATION) {
        storm.phase = 'slash';
        const lastPulseAt = storm.nextBeatAt - KAZETSU_Q_PULL_INTERVAL;
        storm.spinStartAt = Math.max(storm.elapsed, lastPulseAt + KAZETSU_Q_HIT_COOLDOWN);
        storm.nextBeatAt = storm.spinStartAt;
        ctx.spawnAuraRing(storm.x, ctx.groundY - 96, 0xbef264, storm.radius * 0.9);
        ctx.playDash();
      }
      return;
    }

    if (now < storm.spinStartAt) return;
    if (storm.slashIndex === KAZETSU_Q_SLASH_COUNT) {
      if (now < storm.nextBeatAt) return;
      storm.active = false;
      storm.trappedIds.clear();
      storm.nextHitAt.clear();
      this.postQSpeedTimer = 5;
      ctx.endStormSlashPose(storm.x, ctx.groundY);
      ctx.spawnFloatingText(storm.x, ctx.groundY - 115, '+15% TỐC CHẠY (5s)!', 0xbef264, 18);
      ctx.pushEvent('HẬU PHONG — TĂNG 15% TỐC CHẠY TRONG 5 GIÂY!');
      return;
    }

    const spinTime = Math.max(0, storm.elapsed - storm.spinStartAt);
    const angle = stormSpinAngle(spinTime);
    const x = Math.max(ctx.arenaLeft + 70, Math.min(ctx.arenaRight - 70, storm.x - 78 * Math.cos(angle)));
    const y = ctx.groundY - 110 + 28 * Math.sin(angle);
    ctx.moveStormSpinner(x, y, spinTime);
    if (now < storm.nextBeatAt) return;

    storm.slashIndex++;
    const isFinal = storm.slashIndex === KAZETSU_Q_SLASH_COUNT;
    storm.nextBeatAt = storm.elapsed + KAZETSU_Q_HIT_COOLDOWN + (isFinal ? KAZETSU_Q_RECOVERY : 0);
    ctx.spawnStormSlash(x, y, isFinal);
    storm.slashArcs.push({
      x: x + (battleRandom() - 0.5) * 32,
      y: y - 48 + (battleRandom() - 0.5) * 20,
      angle: angle + Math.PI / 3,
      life: 0.26,
    });
    this.damageStormTargets(ctx, liveTargets, 22, storm.radius * 1.06,
      isFinal ? KAZETSU_CC.finalStun : KAZETSU_CC.slashStun, isFinal);
    ctx.playSlash(isFinal);
    if (isFinal) {
      storm.trappedIds.clear();
      ctx.playBurst();
      ctx.spawnAuraRing(storm.x, ctx.groundY - 76, 0xf7fee7, storm.radius * 1.2);
    }
    ctx.addShake(isFinal ? 22 : 9);
  }

  private damageStormTargets(
    ctx: KazetsuUpdateContext, targets: KazetsuEnemyTarget[], baseDamage: number,
    radius: number, stun: number, isFinal: boolean,
  ): void {
    const storm = this.storm;
    const damage = Math.max(1, Math.round(baseDamage * ctx.damageMult));
    for (const enemy of targets) {
      if (!storm.trappedIds.has(enemy.id) && Math.abs(enemy.x - storm.x) > radius) continue;
      if (storm.elapsed + STORM_TIME_EPSILON < (storm.nextHitAt.get(enemy.id) ?? 0)) continue;
      storm.nextHitAt.set(enemy.id, storm.elapsed + KAZETSU_Q_HIT_COOLDOWN);
      const push = enemy.x >= storm.x ? 600 : -600;
      ctx.dealDirectDamage(enemy.id, damage, isFinal ? push : 0, isFinal ? -280 : 0, stun, isFinal, 'storm');
    }
  }

  private render(clock: number): void {
    const g = this.gfx;
    g.clear();

    // Render Phong Khai Cyclones
    for (const c of this.cyclones) {
      const alpha = Math.min(1, c.life / 0.18);
      for (let tier = 0; tier < 5; tier++) {
        const ty = c.y - 12 - tier * 24;
        const rx = (22 + tier * 9) * (0.9 + Math.sin(clock * 26 + tier) * 0.14);
        const ry = 8 + tier * 2;
        const wobble = Math.sin(clock * 22 + tier * 1.4) * 8;
        g.ellipse(c.x + wobble, ty, rx, ry).stroke({
          width: tier === 2 ? 4.5 : 3.0,
          color: tier % 2 === 0 ? 0xbef264 : 0xecfccb,
          alpha: alpha * (0.78 - tier * 0.08),
        });
      }
      g.moveTo(c.x, c.y - 6)
        .lineTo(c.x + Math.sin(clock * 20) * 10, c.y - 124)
        .stroke({ width: 6, color: 0x84cc16, alpha: alpha * 0.45, cap: 'round' });
    }

    // Render Q Storm Vortex
    if (this.storm.active) {
      const s = this.storm;
      const pulse = 0.92 + Math.sin(clock * 18) * 0.08;
      g.ellipse(s.x, s.y - 4, s.radius * pulse, 28).stroke({
        width: 5,
        color: 0xa3e635,
        alpha: 0.72,
      });
      g.ellipse(s.x, s.y - 4, s.radius * 0.65, 18).stroke({
        width: 3,
        color: 0xf7fee7,
        alpha: 0.55,
      });

      for (let i = 0; i < 9; i++) {
        const frac = i / 8;
        const yPos = s.y - 18 - frac * 275;
        const radX = s.radius * (0.34 + frac * 0.72) * (0.94 + Math.sin(clock * 18 + i) * 0.07);
        const shiftX = Math.sin(clock * 15 + i * 1.1) * (14 + frac * 18);
        g.ellipse(s.x + shiftX, yPos, radX, 17 + frac * 12).stroke({
          width: s.phase === 'slash' ? 4.8 : 3.8,
          color: i % 2 === 0 ? 0xbef264 : 0x4ade80,
          alpha: s.phase === 'slash' ? 0.86 : 0.54,
        });
      }
    }

    // Render Q Finisher wind slash lines
    for (const arc of this.storm.slashArcs) {
      const a = Math.max(0, arc.life / 0.26);
      const len = 155;
      const dx = Math.cos(arc.angle) * len;
      const dy = Math.sin(arc.angle) * len;
      g.moveTo(arc.x - dx, arc.y - dy)
        .lineTo(arc.x + dx, arc.y + dy)
        .stroke({ width: 15 * a, color: 0x84cc16, alpha: a * 0.55, cap: 'round' });
      g.moveTo(arc.x - dx, arc.y - dy)
        .lineTo(arc.x + dx, arc.y + dy)
        .stroke({ width: 5 * a, color: 0xf7fee7, alpha: a * 0.96, cap: 'round' });
    }
  }
}
