import { battleRandom } from '../features/duelRandom';
import { Container, Graphics } from 'pixi.js';

export const KAZETSU_CC = Object.freeze({ gustStun: 0.2, vortexRefresh: 0.25, slashStun: 0.25, finalStun: 0.5 });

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
    heavy: boolean
  ) => void;
  trapEnemyInVortex: (enemyId: number, x: number, y: number, facing: 1 | -1, stunSec: number) => void;
  performStormSlashPose: (x: number, y: number, facing: 1 | -1, slashIndex: number) => void;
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
  timer: number;
  tickAcc: number;
  slashesRemaining: number;
  slashIndex: number;
  slashTimer: number;
  trappedIds: Set<number>;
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
    timer: 0,
    tickAcc: 0,
    slashesRemaining: 0,
    slashIndex: 0,
    slashTimer: 0,
    trappedIds: new Set(),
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

  /** Q — Cuồng Phong Cửu Thiên: cast at ANY cursor X position (no range limit), bigger tornado, spins caught enemies dizzy, then 6 slashes + 15% speed boost! */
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
      timer: 1.9,
      tickAcc: 0,
      slashesRemaining: 8,
      slashIndex: 0,
      slashTimer: 0,
      trappedIds: new Set(),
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
      this.storm.elapsed += dt;
      const liftProgress = Math.min(1, this.storm.elapsed / 0.25);

      // Immediately catch & spin ANY enemy inside the tornado dizzy and immobile in mid-air!
      for (const e of ctx.enemies) {
        if (e.state === 'death') {
          this.storm.trappedIds.delete(e.id);
          continue;
        }
        const inStorm = this.storm.trappedIds.has(e.id) || Math.abs(e.x - this.storm.x) <= this.storm.radius;
        if (inStorm) {
          const newlyCaught = !this.storm.trappedIds.has(e.id);
          this.storm.trappedIds.add(e.id);
          const spinPhase = this.storm.elapsed * 11.5 + e.id * 1.9;
          const orbitR = Math.min(72, this.storm.radius * 0.3) * (0.65 + 0.35 * Math.sin(spinPhase * 0.5));
          const targetX = Math.max(
            ctx.arenaLeft + 56,
            Math.min(ctx.arenaRight - 56, this.storm.x + Math.cos(spinPhase) * orbitR)
          );
          const baseLift = 86 + (e.id % 3) * 20;
          const targetY = ctx.groundY - liftProgress * baseLift - Math.sin(spinPhase * 0.85) * 18;
          const spinFacing: 1 | -1 = Math.cos(spinPhase) >= 0 ? 1 : -1;
          ctx.trapEnemyInVortex(e.id, targetX, targetY, spinFacing, KAZETSU_CC.vortexRefresh);
          if (newlyCaught) {
            ctx.spawnFloatingText(targetX, targetY - 88, 'CHÓNG MẶT!', 0xfef08a, 16);
          }
        }
      }

      if (this.storm.phase === 'pull') {
        this.storm.timer -= dt;
        this.storm.tickAcc += dt;

        // Tick 6 DMG every 0.45s while spinning dizzy
        if (this.storm.tickAcc >= 0.45) {
          this.storm.tickAcc -= 0.45;
          const tickDmg = Math.max(1, Math.round(6 * ctx.damageMult));
          for (const id of this.storm.trappedIds) {
            ctx.dealDirectDamage(id, tickDmg, 0, 0, KAZETSU_CC.vortexRefresh, false);
          }
          ctx.addShake(4.5);
        }

        // Transition to 6-slash aerial frenzy!
        if (this.storm.timer <= 0) {
          this.storm.phase = 'slash';
          this.storm.slashesRemaining = 8;
          this.storm.slashIndex = 0;
          this.storm.slashTimer = 0;
          ctx.spawnAuraRing(this.storm.x, ctx.groundY - 96, 0xbef264, this.storm.radius * 0.9);
          ctx.playDash();
        }
      } else {
        // Slash phase: Kazetsu rapidly dashes side-to-side through the vortex executing 6 visible slashes!
        this.storm.slashTimer -= dt;
        if (this.storm.slashTimer <= 0 && this.storm.slashesRemaining > 0) {
          const isFinal = this.storm.slashesRemaining === 1;
          const idx = this.storm.slashIndex;
          this.storm.slashIndex++;
          this.storm.slashesRemaining--;
          this.storm.slashTimer = 0.15;

          // Position Kazetsu alternating left/right around the eye of the storm, slashing inward!
          const side: 1 | -1 = idx % 2 === 0 ? -1 : 1;
          const slashX = Math.max(
            ctx.arenaLeft + 70,
            Math.min(ctx.arenaRight - 70, this.storm.x + side * (isFinal ? 18 : 78))
          );
          const slashY = ctx.groundY - (isFinal ? 68 : 94 + (idx % 3) * 14);
          const slashFacing: 1 | -1 = side < 0 ? 1 : -1;

          ctx.performStormSlashPose(slashX, slashY, slashFacing, idx);

          const angle = -2.1 + idx * 0.92 + (battleRandom() - 0.5) * 0.25;
          this.storm.slashArcs.push({
            x: this.storm.x + (battleRandom() - 0.5) * 56,
            y: ctx.groundY - 96 + (battleRandom() - 0.5) * 34,
            angle,
            life: 0.26,
          });

          const slashDmg = Math.round(22 * ctx.damageMult);
          const caught = Array.from(this.storm.trappedIds);
          if (isFinal) {
            // Release vortex trap right before final blow so enemies fly outward dizzy!
            this.storm.trappedIds.clear();
          }

          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            if (caught.includes(e.id) || Math.abs(e.x - this.storm.x) <= this.storm.radius * 1.06) {
              const pushDir = e.x >= this.storm.x ? 1 : -1;
              const kbX = isFinal ? pushDir * 600 : 0;
              const kbY = isFinal ? -280 : 0;
              const stun = isFinal ? KAZETSU_CC.finalStun : KAZETSU_CC.slashStun;
              ctx.dealDirectDamage(e.id, slashDmg, kbX, kbY, stun, isFinal);
            }
          }

          ctx.playSlash(isFinal);
          if (isFinal) {
            ctx.playBurst();
            ctx.spawnAuraRing(this.storm.x, ctx.groundY - 76, 0xf7fee7, this.storm.radius * 1.2);
            ctx.addShake(22);
          } else {
            ctx.addShake(9);
          }
        }

        if (this.storm.slashesRemaining <= 0 && this.storm.slashTimer <= -0.14) {
          this.storm.active = false;
          this.storm.trappedIds.clear();
          this.postQSpeedTimer = 5.0; // +15% Move Speed for 5s after finishing Q slashes!
          ctx.endStormSlashPose(this.storm.x, ctx.groundY);
          ctx.spawnFloatingText(this.storm.x, ctx.groundY - 115, '+15% TỐC CHẠY (5s)!', 0xbef264, 18);
          ctx.pushEvent('HẬU PHONG — TĂNG 15% TỐC CHẠY TRONG 5 GIÂY!');
        }
      }
    }

    for (let i = this.storm.slashArcs.length - 1; i >= 0; i--) {
      this.storm.slashArcs[i].life -= dt;
      if (this.storm.slashArcs[i].life <= 0) {
        this.storm.slashArcs.splice(i, 1);
      }
    }

    this.render(ctx.clock);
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
