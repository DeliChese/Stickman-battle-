import { Container, Graphics } from 'pixi.js';
import type { AttackSpec } from '../attacks';

export const CENTONE_CONFIG = {
  resonanceMinPx: 200, // 4m (1m = 50px)
  resonanceMaxPx: 400, // 8m
  resonanceBonusPct: 0.28, // +28% DMG in 4-8m or inside Pylon aura (Lv.2: +34%)
  lv2ResonanceBonusPct: 0.34,
  lv2CritDmgBonus: 0.1,
  harmonicMaxStacks: 3,
  harmonicStackDuration: 6.0,
  harmonicShatterDmgScale: 0.22, // bonus shatter damage ratio of baseAtk * damageMult
  harmonicShatterECdRefund: 1.0,
  eSlowDuration: 2.0,
  lv4ESlowBonus: 0.8,
  lv3EchoDmgMult: 1.25,
  lv3EnergyOnHit: 1.5,
  pylonDuration: 7.0,
  lv4PylonDuration: 8.5,
  pylonCooldown: 12.0,
  pylonCastMaxRange: 400, // 8m
  pylonAuraRadius: 180, // 3.6m
  pylonEchoRadius: 195,
  pylonEchoIcd: 0.6,
  pylonEchoDmgScale: 0.45,
  pylonEchoSlowSec: 1.2,
  pylonDetonateRadius: 220,
  pylonDetonateDmgScale: 1.35,
  pylonDetonateStunSec: 0.8,
  pylonDetonateBossSlowSec: 1.5,
  lv5SkillDmgMult: 1.22,
  lv5SuperOverdriveMult: 1.5,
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
  centoneAttack1: pulse('centoneAttack1', 580, { nextCombo: 'centoneAttack2', damage: 20 }),
  centoneAttack2: pulse('centoneAttack2', 580, { nextCombo: 'centoneAttack3', damage: 23 }),
  centoneAttack3: pulse('centoneAttack3', 600, {
    duration: 0.48, activeStart: 0.21, activeEnd: 0.29, cancelAfter: 0.41,
    damage: 32, knockbackX: 185, energyGain: 14, shake: 7.5, heavy: false,
  }),
  centoneAir: pulse('centoneAir', 580, { isAerial: true, damage: 25, lungeSpeed: -135 }),
  centoneSkillE: pulse('centoneSkillE', 540, {
    duration: 0.54, activeStart: 0.22, activeEnd: 0.32, cancelAfter: 0.45,
    damage: 40, lungeSpeed: -860, knockbackX: 420, energyGain: 15, shake: 10, heavy: true,
  }),
  centoneSkillQ: pulse('centoneSkillQ', 950, {
    duration: 0.86, activeStart: 0.45, activeEnd: 0.62, cancelAfter: 0.78,
    damage: 88, rangeY: 128, knockbackX: 365, energyGain: 0, hitstop: 0.068, shake: 17, heavy: true,
  }),
  centoneSkillR: pulse('centoneSkillR', 0, {
    duration: 0.3, activeStart: 99, activeEnd: 99, cancelAfter: 0.2,
    recoveryCooldown: 0.08, damage: 0, rangeX: 0, rangeY: 0, offsetX: 0,
    knockbackX: 0, knockbackY: 0, hitstop: 0.02, shake: 6, energyGain: 6,
  }),
};

export interface CentonePylon {
  x: number;
  y: number;
  timer: number;
  maxDuration: number;
  radius: number;
  echoIcd: number;
  pulsePhase: number;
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
 * S+ Modular Controller for Centone (Xạ Thủ Âm Thoa):
 * - Upgraded Resonance Passive (+28% DMG at 4-8m OR inside Pylon aura; Lv.2 +34%)
 * - 3-Stack Hòa Âm -> Vỡ Âm burst + 1.0s [E] CD refund
 * - [R] Trụ Cộng Hưởng: plant floating crystal tuning pylon (7s / 8.5s Lv.4, 12s CD).
 *   Beams crossing the Pylon trigger Harmonic Echo AoE (Lv.5 Q triggers Siêu Dội Âm!).
 *   Press [R] again to manually detonate Pylon for AoE damage & stun (Boss: slow 25%).
 */
export class CentoneController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public harmonicStacks = 0;
  public harmonicTimer = 0;
  public pylon: CentonePylon | null = null;
  public pylonCooldown = 0;
  private waves: CentoneWaveRing[] = [];
  private clock = 0;

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.harmonicStacks = 0;
    this.harmonicTimer = 0;
    this.pylon = null;
    this.pylonCooldown = 0;
    this.waves = [];
    this.gfx.clear();
  }

  public getResonanceBonusPct(heroLevel: number): number {
    return heroLevel >= 2 ? CENTONE_CONFIG.lv2ResonanceBonusPct : CENTONE_CONFIG.resonanceBonusPct;
  }

  public getESlowDuration(heroLevel: number): number {
    return CENTONE_CONFIG.eSlowDuration + (heroLevel >= 4 ? CENTONE_CONFIG.lv4ESlowBonus : 0);
  }

  public getPylonDuration(heroLevel: number): number {
    return heroLevel >= 4 ? CENTONE_CONFIG.lv4PylonDuration : CENTONE_CONFIG.pylonDuration;
  }

  public getEchoDmgMult(heroLevel: number): number {
    return heroLevel >= 3 ? CENTONE_CONFIG.lv3EchoDmgMult : 1.0;
  }

  public getDetonateOrQMult(heroLevel: number): number {
    return heroLevel >= 5 ? CENTONE_CONFIG.lv5SkillDmgMult : 1.0;
  }

  /** True if target lies inside Centone's 4-8m sweet-spot OR within the active Pylon's aura. */
  public isInResonance(casterX: number, targetX: number): boolean {
    if (inResonance(targetX - casterX)) return true;
    if (this.pylon && Math.abs(targetX - this.pylon.x) <= this.pylon.radius) return true;
    return false;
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

  public canPlantPylon(): boolean {
    return this.pylon === null && this.pylonCooldown <= 0;
  }

  /**
   * [R] Trụ Cộng Hưởng:
   * - If no Pylon active and off cooldown: plants Pylon toward cursor (clamped to 8m).
   * - If Pylon is active: manually detonates it immediately and starts cooldown.
   */
  public plantOrDetonatePylon(
    casterX: number,
    groundY: number,
    facing: 1 | -1,
    cursorWorld: { x: number; y: number } | null,
    arenaLeft: number,
    arenaRight: number,
    cooldownMult: number,
    heroLevel = 1
  ): { action: 'planted' | 'detonated' | 'cooldown'; x: number; y: number } {
    if (this.pylon) {
      const px = this.pylon.x;
      const py = this.pylon.y;
      this.pylon = null;
      this.pylonCooldown = CENTONE_CONFIG.pylonCooldown * cooldownMult;
      this.waves.push({
        x: px,
        y: py - 46,
        life: 0.5,
        maxLife: 0.5,
        maxRadius: CENTONE_CONFIG.pylonDetonateRadius,
        color: 0xc084fc,
        accent: 0x78fff4,
      });
      return { action: 'detonated', x: px, y: py };
    }
    if (this.pylonCooldown > 0) {
      return { action: 'cooldown', x: casterX, y: groundY };
    }
    const desiredDx = cursorWorld
      ? cursorWorld.x - casterX
      : facing * 280;
    const clampedDx = Math.max(
      -CENTONE_CONFIG.pylonCastMaxRange,
      Math.min(CENTONE_CONFIG.pylonCastMaxRange, desiredDx)
    );
    const px = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, casterX + clampedDx));
    const dur = this.getPylonDuration(heroLevel);
    this.pylon = {
      x: px,
      y: groundY,
      timer: dur,
      maxDuration: dur,
      radius: CENTONE_CONFIG.pylonAuraRadius,
      echoIcd: 0,
      pulsePhase: 0,
    };
    this.waves.push({
      x: px,
      y: groundY - 40,
      life: 0.4,
      maxLife: 0.4,
      maxRadius: CENTONE_CONFIG.pylonAuraRadius,
      color: 0x78fff4,
      accent: 0xc084fc,
    });
    return { action: 'planted', x: px, y: groundY };
  }

  /** Checks whether a fired sonic beam passes through the active Pylon and triggers Harmonic Echo. */
  public triggerBeamEchoIfCrossed(
    beamStartX: number,
    beamEndX: number,
    isUltQ: boolean,
    heroLevel = 1
  ): { echoed: boolean; superOverdrive: boolean; x: number; y: number } {
    if (!this.pylon) return { echoed: false, superOverdrive: false, x: 0, y: 0 };
    const minX = Math.min(beamStartX, beamEndX) - 26;
    const maxX = Math.max(beamStartX, beamEndX) + 26;
    if (this.pylon.x < minX || this.pylon.x > maxX) {
      return { echoed: false, superOverdrive: false, x: 0, y: 0 };
    }
    // Lv.5 Q crossing Pylon triggers Siêu Dội Âm ignoring echo ICD without consuming Pylon!
    const superOverdrive = isUltQ && heroLevel >= 5;
    if (!superOverdrive && this.pylon.echoIcd > 0) {
      return { echoed: false, superOverdrive: false, x: 0, y: 0 };
    }
    this.pylon.echoIcd = CENTONE_CONFIG.pylonEchoIcd;
    this.pylon.pulsePhase = 1.0;
    this.waves.push({
      x: this.pylon.x,
      y: this.pylon.y - 52,
      life: superOverdrive ? 0.56 : 0.36,
      maxLife: superOverdrive ? 0.56 : 0.36,
      maxRadius: superOverdrive ? CENTONE_CONFIG.pylonDetonateRadius * 1.15 : CENTONE_CONFIG.pylonEchoRadius,
      color: superOverdrive ? 0xfdf4ff : 0x78fff4,
      accent: 0xc084fc,
    });
    return { echoed: true, superOverdrive, x: this.pylon.x, y: this.pylon.y };
  }

  public update(dt: number, cooldownMult: number, casterX: number, casterY: number, draw = true, clock = 0): void {
    this.clock = clock || this.clock + dt;
    if (this.harmonicTimer > 0) {
      this.harmonicTimer = Math.max(0, this.harmonicTimer - dt);
      if (this.harmonicTimer <= 0) this.harmonicStacks = 0;
    }
    if (this.pylonCooldown > 0) {
      this.pylonCooldown = Math.max(0, this.pylonCooldown - dt);
    }
    if (this.pylon) {
      this.pylon.timer -= dt;
      if (this.pylon.echoIcd > 0) this.pylon.echoIcd = Math.max(0, this.pylon.echoIcd - dt);
      if (this.pylon.pulsePhase > 0) this.pylon.pulsePhase = Math.max(0, this.pylon.pulsePhase - dt * 2.8);
      if (this.pylon.timer <= 0) {
        this.pylon = null;
        this.pylonCooldown = CENTONE_CONFIG.pylonCooldown * cooldownMult;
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

    if (this.pylon) {
      const p = this.pylon;
      const hover = Math.sin(this.clock * 4.6) * 6;
      const pulse = 0.9 + 0.1 * Math.sin(this.clock * 8) + p.pulsePhase * 0.16;
      const lifeRatio = Math.max(0, p.timer / p.maxDuration);

      // Resonance aura well on ground
      g.ellipse(p.x, p.y - 3, p.radius * pulse, p.radius * 0.17).fill({ color: 0x7c3aed, alpha: 0.14 });
      g.ellipse(p.x, p.y - 3, p.radius * pulse, p.radius * 0.17).stroke({ width: 2.8, color: 0xc084fc, alpha: 0.72 });
      g.ellipse(p.x, p.y - 3, p.radius * 0.65 * pulse, p.radius * 0.11).stroke({ width: 1.6, color: 0x78fff4, alpha: 0.65 });

      // Harmonic standing-wave tether when Centone is near
      if (Math.abs(casterX - p.x) <= 560) {
        const dx = p.x - casterX;
        const dy = p.y - 54 - (casterY - 52);
        g.moveTo(casterX, casterY - 52);
        for (let i = 1; i <= 8; i++) {
          const f = i / 8;
          const wave = Math.sin(f * Math.PI * 2 + this.clock * 14) * 5 * Math.sin(f * Math.PI);
          g.lineTo(casterX + dx * f, casterY - 52 + dy * f + wave);
        }
        g.stroke({ width: 1.8, color: 0x78fff4, alpha: 0.34, cap: 'round' });
      }

      // Floating Crystalline Tuning-Fork Pylon
      const cy = p.y - 56 + hover;
      g.circle(p.x, cy, 24 + p.pulsePhase * 10).fill({ color: 0xc084fc, alpha: 0.18 + p.pulsePhase * 0.18 });
      // Central crystal stem
      g.moveTo(p.x, p.y - 16 + hover * 0.4).lineTo(p.x, cy + 8)
        .stroke({ width: 5, color: 0x342249, alpha: 0.96, cap: 'round' });
      g.moveTo(p.x, p.y - 16 + hover * 0.4).lineTo(p.x, cy + 8)
        .stroke({ width: 2, color: 0xe2baff, alpha: 0.92, cap: 'round' });
      // Twin vibrating tuning prongs
      const spread = 11 + p.pulsePhase * 4;
      g.moveTo(p.x - spread, cy - 30).lineTo(p.x - spread, cy).quadraticCurveTo(p.x - spread, cy + 12, p.x, cy + 12)
        .quadraticCurveTo(p.x + spread, cy + 12, p.x + spread, cy).lineTo(p.x + spread, cy - 30)
        .stroke({ width: 4.5, color: 0xc084fc, alpha: 0.95, cap: 'round', join: 'round' });
      g.moveTo(p.x - spread, cy - 30).lineTo(p.x - spread, cy).quadraticCurveTo(p.x - spread, cy + 12, p.x, cy + 12)
        .quadraticCurveTo(p.x + spread, cy + 12, p.x + spread, cy).lineTo(p.x + spread, cy - 30)
        .stroke({ width: 1.8, color: 0xfdf4ff, alpha: 0.98, cap: 'round', join: 'round' });
      // Floating resonant core orb + remaining timer bar
      g.circle(p.x, cy - 14, 7 + p.pulsePhase * 4).fill({ color: 0x78fff4, alpha: 0.35 });
      g.circle(p.x, cy - 14, 3.8).fill({ color: 0xfdf4ff, alpha: 0.99 });
      g.roundRect(p.x - 18, cy - 44, 36, 4, 2).fill({ color: 0x140e26, alpha: 0.85 });
      g.roundRect(p.x - 17, cy - 43, 34 * lifeRatio, 2, 1).fill({ color: 0x78fff4, alpha: 0.95 });
    }

    // Harmonic Echo / Shatter / Detonation shockwaves
    for (const w of this.waves) {
      const f = 1 - Math.max(0, w.life / w.maxLife);
      const a = Math.max(0, 1 - f);
      const r = 16 + (w.maxRadius - 16) * (1 - Math.pow(1 - f, 3));
      g.circle(w.x, w.y, r).stroke({ width: 6.5 * a, color: w.color, alpha: 0.78 * a });
      g.circle(w.x, w.y, r * 0.78).stroke({ width: 2.5 * a, color: w.accent, alpha: 0.9 * a });
    }
  }
}
