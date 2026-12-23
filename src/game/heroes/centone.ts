import { Container, Graphics } from 'pixi.js';
import type { AttackSpec } from '../attacks';

export const CENTONE_CONFIG = {
  resonanceMinPx: 200, // 4m (1m = 50px)
  resonanceMaxPx: 400, // 8m
  resonanceBonusPct: 0.28, // +28% DMG in 4-8m or during Overdrive (Lv.2: +34%)
  lv2ResonanceBonusPct: 0.34,
  lv2CritDmgBonus: 0.1,
  harmonicMaxStacks: 3,
  harmonicStackDuration: 6.0,
  harmonicShatterDmgScale: 0.22, // bonus shatter damage ratio of baseAtk * damageMult
  harmonicShatterECdRefund: 1.0,
  eSlowDuration: 2.0,
  lv4ESlowBonus: 0.8,
  lv3VolleyDmgMult: 1.25,
  lv3EnergyOnHit: 1.5,
  rCooldown: 11.0,
  rWindupSec: 0.18,
  rShotIntervalSec: 0.09,
  rShotCount: 3,
  rFanAnglesRad: [-0.122, 0, 0.122] as readonly number[], // ~-7°, 0°, +7°
  rBeamReachPx: 750, // 15m base (x reachMult 1.1 = 16.5m)
  rBeamHalfWidthPx: 46,
  rShotDmgScale: 0.82, // per beam; 3 beams total = 2.46x baseAtk
  rBonusArmorPenPct: 0.2, // stacked with innate 0.15 up to 0.50 cap
  rTrueDamageChance: 0.35,
  rShatterBonusDmgScale: 0.55, // triggered on 2+ volley hits (Boss x0.7)
  rStunSec: 0.7,
  rBossSlowSec: 1.5,
  rSlowSec: 2.0,
  rOverdriveDuration: 4.5,
  lv4OverdriveDuration: 5.5,
  rOverdriveAtkSpeedMult: 1.18,
  lv5SkillDmgMult: 1.22,
  lv5OverdriveQBonusMult: 1.25,
  lv5OverdriveQExtendSec: 1.5,
  bossMarkScale: 0.7,
} as const;

export function inResonance(dx: number): boolean {
  const distance = Math.abs(dx);
  return distance >= CENTONE_CONFIG.resonanceMinPx && distance <= CENTONE_CONFIG.resonanceMaxPx;
}

// Combat boxes use 65% of rangeX as their half-width. Keep the rear edge at the muzzle side.
function pulse(state: AttackSpec['state'], reach: number, spec: Partial<AttackSpec>): AttackSpec {
  return {
    state, duration: 0.4, activeStart: 0.13, activeEnd: 0.2, cancelAfter: 0.29,
    recoveryCooldown: 0.2, damage: 20, offsetX: reach / 2, rangeX: reach / 1.3, rangeY: 68,
    lungeSpeed: 0, knockbackX: 70, knockbackY: -15, hitstop: 0.024, shake: 4.5,
    energyGain: 10, heavy: false, slashStyle: 'pierce', slashRadius: reach,
    slashStartAngle: 0, slashEndAngle: 0, ...spec,
  };
}

export const CENTONE_ATTACKS = {
  centoneAttack1: pulse('centoneAttack1', 610, { nextCombo: 'centoneAttack2', damage: 20 }),
  centoneAttack2: pulse('centoneAttack2', 610, { nextCombo: 'centoneAttack3', damage: 23 }),
  centoneAttack3: pulse('centoneAttack3', 630, {
    duration: 0.48, activeStart: 0.21, activeEnd: 0.29, cancelAfter: 0.41,
    damage: 32, knockbackX: 185, energyGain: 14, shake: 7.5, heavy: false,
  }),
  centoneAir: pulse('centoneAir', 610, { isAerial: true, damage: 25, lungeSpeed: -135 }),
  centoneSkillE: pulse('centoneSkillE', 570, {
    duration: 0.54, activeStart: 0.22, activeEnd: 0.32, cancelAfter: 0.45,
    damage: 40, lungeSpeed: -860, knockbackX: 420, energyGain: 15, shake: 10, heavy: true,
  }),
  centoneSkillQ: pulse('centoneSkillQ', 1000, {
    duration: 0.86, activeStart: 0.45, activeEnd: 0.62, cancelAfter: 0.78,
    damage: 88, rangeY: 128, knockbackX: 365, energyGain: 0, hitstop: 0.068, shake: 17, heavy: true,
  }),
  centoneSkillR: pulse('centoneSkillR', 0, {
    duration: 0.48, activeStart: 99, activeEnd: 99, cancelAfter: 0.42,
    recoveryCooldown: 0.12, damage: 0, rangeX: 0, rangeY: 0, offsetX: 0,
    knockbackX: 0, knockbackY: 0, hitstop: 0.025, shake: 7, energyGain: 10,
  }),
};

export interface CentoneVolleyState {
  timer: number;
  shotsFired: number;
  baseAngle: number;
  heroLevel: number;
  hitCounts: Map<number, number>;
}

export interface CentoneVolleyShot {
  shotIndex: number;
  isFinal: boolean;
  angle: number;
  heroLevel: number;
  hitCounts: Map<number, number>;
}

export interface CentoneUpdateCallbacks {
  onVolleyBeam?: (shot: CentoneVolleyShot) => void;
}

interface CentoneWaveRing {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  maxRadius: number;
  color: number;
  accent: number;
}

/**
 * S+ Modular Controller for Centone (Đại Tông Sư Âm Thoa):
 * - 360° mouse-aimed sonic beams (Tam Âm, Air, [E], [Q], [R])
 * - Resonance Passive (+28% DMG at 4-8m OR anywhere during Overdrive; Lv.2 +34%)
 * - 3-Stack Hòa Âm -> Vỡ Âm burst + 1.0s [E] CD refund
 * - [R] Đại Hòa Tấu Phá Giáp (11s CD): 0.18s telegraph then 3 converging sonic beams
 *   (-7°/0°/+7°, 15m base reach, +20% bonus Armor Pen, 35% True DMG chance, 2+ hits
 *   trigger Vỡ Âm Phá Giáp burst + 0.7s Stun / Boss 25% Slow 1.5s) and activates
 *   Quá Tải Âm Tần (4.5s / Lv.4: 5.5s, +18% Atk Spd, unconditional Resonance).
 */
export class CentoneController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public aimAngle = 0;
  public harmonicStacks = 0;
  public harmonicTimer = 0;
  public overdriveTimer = 0;
  public overdriveMaxDuration: number = CENTONE_CONFIG.rOverdriveDuration;
  public rCooldown = 0;
  public volley: CentoneVolleyState | null = null;
  private waves: CentoneWaveRing[] = [];
  private clock = 0;

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.aimAngle = 0;
    this.harmonicStacks = 0;
    this.harmonicTimer = 0;
    this.overdriveTimer = 0;
    this.overdriveMaxDuration = CENTONE_CONFIG.rOverdriveDuration;
    this.rCooldown = 0;
    this.volley = null;
    this.waves = [];
    this.gfx.clear();
  }

  public setAimFromTarget(
    originX: number,
    originY: number,
    targetX: number,
    targetY: number,
    fallbackFacing: 1 | -1
  ): number {
    const dx = targetX - originX;
    const dy = targetY - originY;
    if (Math.hypot(dx, dy) < 6) {
      this.aimAngle = fallbackFacing === 1 ? 0 : Math.PI;
    } else {
      this.aimAngle = Math.atan2(dy, dx);
    }
    return this.aimAngle;
  }

  public isOverdriveActive(): boolean {
    return this.overdriveTimer > 0;
  }

  public getResonanceBonusPct(heroLevel: number): number {
    return heroLevel >= 2 ? CENTONE_CONFIG.lv2ResonanceBonusPct : CENTONE_CONFIG.resonanceBonusPct;
  }

  public getESlowDuration(heroLevel: number): number {
    return CENTONE_CONFIG.eSlowDuration + (heroLevel >= 4 ? CENTONE_CONFIG.lv4ESlowBonus : 0);
  }

  public getOverdriveDuration(heroLevel: number): number {
    return heroLevel >= 4 ? CENTONE_CONFIG.lv4OverdriveDuration : CENTONE_CONFIG.rOverdriveDuration;
  }

  public getOverdriveAttackSpeedMult(): number {
    return this.overdriveTimer > 0 ? CENTONE_CONFIG.rOverdriveAtkSpeedMult : 1.0;
  }

  public extendOverdrive(sec: number, heroLevel: number): void {
    const maxCap = this.getOverdriveDuration(heroLevel) + CENTONE_CONFIG.lv5OverdriveQExtendSec;
    this.overdriveTimer = Math.min(maxCap, this.overdriveTimer + sec);
    this.overdriveMaxDuration = Math.max(this.overdriveMaxDuration, this.overdriveTimer);
  }

  public getVolleyDmgMult(heroLevel: number): number {
    return heroLevel >= 3 ? CENTONE_CONFIG.lv3VolleyDmgMult : 1.0;
  }

  public getSkillQOrRMult(heroLevel: number): number {
    return heroLevel >= 5 ? CENTONE_CONFIG.lv5SkillDmgMult : 1.0;
  }

  /** True if target lies inside Centone's 4-8m sweet-spot OR anywhere while Overdrive [R] is active. */
  public isInResonance(casterX: number, targetX: number): boolean {
    if (this.overdriveTimer > 0) return true;
    return inResonance(targetX - casterX);
  }

  /** Adds 1 Hòa Âm stack when landing a Resonance hit; 3 stacks shatter into Vỡ Âm + refund [E] CD. */
  public addHarmonicStack(
    heroLevel: number,
    effectX?: number,
    effectY?: number
  ): { stacks: number; shattered: boolean; shatterDmgScale: number; cdRefund: number } {
    this.harmonicTimer = CENTONE_CONFIG.harmonicStackDuration;
    this.harmonicStacks += 1;
    if (this.harmonicStacks >= CENTONE_CONFIG.harmonicMaxStacks) {
      this.harmonicStacks = 0;
      this.harmonicTimer = 0;
      if (effectX !== undefined && effectY !== undefined) {
        this.waves.push({
          x: effectX,
          y: effectY,
          life: 0.42,
          maxLife: 0.42,
          maxRadius: 128,
          color: 0x78fff4,
          accent: 0xc084fc,
        });
      }
      const lvMult = heroLevel >= 5 ? CENTONE_CONFIG.lv5SkillDmgMult : 1.0;
      return {
        stacks: 0,
        shattered: true,
        shatterDmgScale: Number((CENTONE_CONFIG.harmonicShatterDmgScale * lvMult).toFixed(3)),
        cdRefund: CENTONE_CONFIG.harmonicShatterECdRefund,
      };
    }
    return {
      stacks: this.harmonicStacks,
      shattered: false,
      shatterDmgScale: 0,
      cdRefund: 0,
    };
  }

  public canCastR(): boolean {
    return this.rCooldown <= 0 && this.volley === null;
  }

  /** Starts [R] Đại Hòa Tấu Phá Giáp: telegraph + 3 converging sonic beams + Quá Tải Âm Tần buff. */
  public castOverdriveR(aimAngle: number, cooldownMult: number, heroLevel = 1): boolean {
    if (!this.canCastR()) return false;
    this.aimAngle = aimAngle;
    this.rCooldown = CENTONE_CONFIG.rCooldown * cooldownMult;
    const dur = this.getOverdriveDuration(heroLevel);
    this.overdriveTimer = dur;
    this.overdriveMaxDuration = dur;
    this.volley = {
      timer: 0,
      shotsFired: 0,
      baseAngle: aimAngle,
      heroLevel,
      hitCounts: new Map(),
    };
    return true;
  }

  public spawnBurstRing(x: number, y: number, maxRadius = 148, color = 0x78fff4, accent = 0xc084fc): void {
    this.waves.push({
      x,
      y,
      life: 0.44,
      maxLife: 0.44,
      maxRadius,
      color,
      accent,
    });
  }

  public update(
    dt: number,
    casterX: number,
    casterY: number,
    callbacks?: CentoneUpdateCallbacks,
    draw = true,
    clock = 0
  ): void {
    this.clock = clock || this.clock + dt;
    if (this.harmonicTimer > 0) {
      this.harmonicTimer = Math.max(0, this.harmonicTimer - dt);
      if (this.harmonicTimer <= 0) this.harmonicStacks = 0;
    }
    if (this.rCooldown > 0) {
      this.rCooldown = Math.max(0, this.rCooldown - dt);
    }
    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    }
    if (this.volley) {
      this.volley.timer += dt;
      while (
        this.volley &&
        this.volley.shotsFired < CENTONE_CONFIG.rShotCount &&
        this.volley.timer >= CENTONE_CONFIG.rWindupSec + this.volley.shotsFired * CENTONE_CONFIG.rShotIntervalSec
      ) {
        const idx = this.volley.shotsFired;
        this.volley.shotsFired += 1;
        const fan = CENTONE_CONFIG.rFanAnglesRad[idx] ?? 0;
        const isFinal = idx === CENTONE_CONFIG.rShotCount - 1;
        callbacks?.onVolleyBeam?.({
          shotIndex: idx,
          isFinal,
          angle: this.volley.baseAngle + fan,
          heroLevel: this.volley.heroLevel,
          hitCounts: this.volley.hitCounts,
        });
        if (isFinal) {
          this.volley = null;
        }
      }
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].life -= dt;
      if (this.waves[i].life <= 0) this.waves.splice(i, 1);
    }
    if (draw) this.render(casterX, casterY);
  }

  private render(casterX: number, casterY: number): void {
    const g = this.gfx;
    g.clear();

    // Quá Tải Âm Tần resonant floor & orbit halo
    if (this.overdriveTimer > 0) {
      const ratio = Math.max(0, Math.min(1, this.overdriveTimer / Math.max(0.1, this.overdriveMaxDuration)));
      const pulse = 0.94 + 0.08 * Math.sin(this.clock * 12);
      g.ellipse(casterX, casterY - 3, 76 * pulse, 15 * pulse).fill({ color: 0x7c3aed, alpha: 0.14 });
      g.ellipse(casterX, casterY - 3, 76 * pulse, 15 * pulse).stroke({ width: 2.6, color: 0x78fff4, alpha: 0.65 * (0.45 + ratio * 0.55) });
      g.circle(casterX, casterY - 48, 54 * pulse).stroke({ width: 1.8, color: 0xc084fc, alpha: 0.34 });
    }

    // Converging telegraph lines during [R] Đại Hòa Tấu Phá Giáp windup
    if (this.volley && this.volley.timer < CENTONE_CONFIG.rWindupSec) {
      const f = this.volley.timer / CENTONE_CONFIG.rWindupSec;
      const mx = casterX + Math.cos(this.volley.baseAngle) * 44;
      const my = casterY - 48 + Math.sin(this.volley.baseAngle) * 24;
      g.circle(mx, my, 36 * (1 - f * 0.55)).stroke({ width: 3.2, color: 0x78fff4, alpha: 0.85 * f });
      for (const fan of CENTONE_CONFIG.rFanAnglesRad) {
        const ang = this.volley.baseAngle + fan;
        const len = 180 + f * 120;
        g.moveTo(mx, my)
          .lineTo(mx + Math.cos(ang) * len, my + Math.sin(ang) * len)
          .stroke({ width: 1.8, color: fan === 0 ? 0xfdf4ff : 0xc084fc, alpha: 0.42 + f * 0.3, cap: 'round' });
      }
    }

    // Harmonic Shatter / Volley Burst shockwaves
    for (const w of this.waves) {
      const f = 1 - Math.max(0, w.life / w.maxLife);
      const a = Math.max(0, 1 - f);
      const r = 16 + (w.maxRadius - 16) * (1 - Math.pow(1 - f, 3));
      g.circle(w.x, w.y, r).stroke({ width: 6.5 * a, color: w.color, alpha: 0.78 * a });
      g.circle(w.x, w.y, r * 0.78).stroke({ width: 2.5 * a, color: w.accent, alpha: 0.9 * a });
    }
  }
}
