import { Container, Graphics } from 'pixi.js';
import {
  DEFAULT_SUPPORT_SPEC_MODS,
  SUPPORT_BOSS_MARK_SCALE,
  SUPPORT_BOSS_SLOW_PCT,
  clampSupportWeakenMultipliers,
  computeScaledAuraRadius,
  computeScaledEnergyTransfer,
  computeScaledSupportHeal,
  type SupportSpecMods,
} from './supportTeamBus';

export const LORTENCHA_CONFIG = Object.freeze({
  markMaxStacks: 3,
  markDuration: 5.0,
  markBonusPerStack: 0.08,
  markLv2BonusPerStack: 0.12,
  tideSpeed: 680,
  tideRangePx: 475, // 9.5m
  tideDamageScale: 0.92,
  tideHasteDuration: 4.5,
  tideHasteAtkSpeedPct: 0.22,
  tideHasteMoveSpeedPct: 0.16,
  tideEnergyBase: 14,
  tideEnergyLv3: 20,
  tideWeakenDuration: 4.0,
  tideWeakenAtkPct: 0.2,
  tideWeakenDefPct: 0.18,
  lanternDuration: 4.8,
  lanternCount: 5,
  lanternCorridorHalfWidthPx: 260, // 10.4m total corridor
  lanternTickInterval: 0.8,
  lanternTickDamageScale: 0.42,
  lanternBurstDamageScale: 1.48,
  lanternBurstHealPct: 0.11,
  lanternBurstEnergyBase: 18,
  lanternBurstEnergyLv5: 24,
  lanternWeakenAtkPct: 0.22,
  lanternWeakenDefPct: 0.22,
});

export interface LortenchaMark {
  stacks: number;
  timer: number;
}

export interface LortenchaTideWave {
  x: number;
  y: number;
  vx: number;
  startX: number;
  facing: 1 | -1;
  life: number;
  hitEnemies: Set<number>;
  buffedAllies: Set<string>;
}

export interface LortenchaLanternNode {
  x: number;
  baseY: number;
  phase: number;
}

export interface LortenchaLanternField {
  active: boolean;
  centerX: number;
  groundY: number;
  halfWidthPx: number;
  timer: number;
  maxTimer: number;
  tickTimer: number;
  lanterns: LortenchaLanternNode[];
}

export interface LortenchaEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  isBoss: boolean;
  isDummy?: boolean;
  state: string;
}

export interface LortenchaAllyTarget {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  alive: boolean;
}

export interface LortenchaCallbacks {
  ownerX: number;
  ownerY: number;
  heroLevel: number;
  baseAtk: number;
  damageMult: number;
  mapHealMult: number;
  supportMods?: SupportSpecMods;
  enemies: LortenchaEnemyTarget[];
  allies: LortenchaAllyTarget[];
  dealMagicDamage: (enemyId: number, rawDmg: number, heavy: boolean, kbX: number, slowSec: number) => void;
  weakenEnemy: (enemyId: number, atkMult: number, defMult: number, durationSec: number) => void;
  grantAllyHaste: (allyId: string, durationSec: number, atkSpeedPct: number, moveSpeedPct: number) => void;
  grantAllyEnergy: (allyId: string, energyAmount: number) => void;
  healAlly: (allyId: string, amount: number) => void;
  addOwnerEnergy: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  playBellSfx?: () => void;
}

export class LortenchaController {
  readonly layer = new Container();
  private readonly gfx = new Graphics();

  marks = new Map<number, LortenchaMark>();
  waves: LortenchaTideWave[] = [];
  field: LortenchaLanternField = {
    active: false,
    centerX: 0,
    groundY: 0,
    halfWidthPx: LORTENCHA_CONFIG.lanternCorridorHalfWidthPx,
    timer: 0,
    maxTimer: LORTENCHA_CONFIG.lanternDuration,
    tickTimer: 0,
    lanterns: [],
  };
  totalEnergyShared = 0;

  constructor() {
    this.layer.addChild(this.gfx);
  }

  reset(): void {
    this.marks.clear();
    this.waves = [];
    this.field.active = false;
    this.field.timer = 0;
    this.field.lanterns = [];
    this.totalEnergyShared = 0;
    this.gfx.clear();
  }

  applyResonanceMark(enemyId: number): number {
    const prev = this.marks.get(enemyId);
    const nextStacks = Math.min(LORTENCHA_CONFIG.markMaxStacks, (prev?.stacks ?? 0) + 1);
    this.marks.set(enemyId, { stacks: nextStacks, timer: LORTENCHA_CONFIG.markDuration });
    return nextStacks;
  }

  getResonanceBonusMult(enemyId: number, heroLevel: number, isBoss: boolean): number {
    const m = this.marks.get(enemyId);
    if (!m || m.stacks <= 0) return 1;
    const perStack = heroLevel >= 2 ? LORTENCHA_CONFIG.markLv2BonusPerStack : LORTENCHA_CONFIG.markBonusPerStack;
    const bonus = m.stacks * perStack * (isBoss ? SUPPORT_BOSS_MARK_SCALE : 1);
    return Number((1 + bonus).toFixed(3));
  }

  castCadenceTideE(
    originX: number,
    originY: number,
    facing: 1 | -1,
    cb: LortenchaCallbacks
  ): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
    this.waves.push({
      x: originX + facing * 24,
      y: originY - 50,
      vx: facing * LORTENCHA_CONFIG.tideSpeed,
      startX: originX,
      facing,
      life: 0.85,
      hitEnemies: new Set<number>(),
      buffedAllies: new Set<string>(),
    });

    // Immediate self/nearby ally cadence pulse so Lortencha & stacked teammate always feel snappy
    const energyAmt = computeScaledEnergyTransfer(
      cb.heroLevel >= 3 ? LORTENCHA_CONFIG.tideEnergyLv3 : LORTENCHA_CONFIG.tideEnergyBase,
      mods.energySharePct
    );
    const nearbyR = computeScaledAuraRadius(170, mods.auraRadiusPct);
    const wave = this.waves[this.waves.length - 1];
    for (const ally of cb.allies) {
      if (!ally.alive || Math.abs(ally.x - originX) > nearbyR) continue;
      wave.buffedAllies.add(ally.id);
      cb.grantAllyHaste(
        ally.id,
        LORTENCHA_CONFIG.tideHasteDuration,
        LORTENCHA_CONFIG.tideHasteAtkSpeedPct + (cb.heroLevel >= 4 ? 0.1 : 0),
        LORTENCHA_CONFIG.tideHasteMoveSpeedPct
      );
      cb.grantAllyEnergy(ally.id, energyAmt);
      this.totalEnergyShared += energyAmt;
      cb.spawnFloatingText(ally.x, ally.y - 116, `+${energyAmt} NL · TĂNG TỐC!`, 0x22d3ee, 16);
    }
    cb.spawnAuraRing(originX, originY - 48, 0x8b5cf6, 130);
    cb.playBellSfx?.();
  }

  castLanternInversionQ(
    centerX: number,
    groundY: number,
    cb: LortenchaCallbacks
  ): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
    const halfWidthPx = computeScaledAuraRadius(LORTENCHA_CONFIG.lanternCorridorHalfWidthPx, mods.auraRadiusPct);
    const lanterns: LortenchaLanternNode[] = [];
    for (let i = 0; i < LORTENCHA_CONFIG.lanternCount; i++) {
      const t = i / (LORTENCHA_CONFIG.lanternCount - 1); // 0..1
      const lx = centerX - halfWidthPx * 0.85 + t * halfWidthPx * 1.7;
      const ly = groundY - 96 - (i % 2 === 0 ? 18 : 42);
      lanterns.push({ x: lx, baseY: ly, phase: i * 1.15 });
    }
    this.field = {
      active: true,
      centerX,
      groundY,
      halfWidthPx,
      timer: LORTENCHA_CONFIG.lanternDuration,
      maxTimer: LORTENCHA_CONFIG.lanternDuration,
      tickTimer: 0.15,
      lanterns,
    };
    cb.spawnAuraRing(centerX, groundY - 42, 0x8b5cf6, halfWidthPx);
    cb.spawnAuraRing(centerX, groundY - 42, 0x22d3ee, halfWidthPx * 0.65);
    cb.playBellSfx?.();
  }

  update(dt: number, clock: number, cb: LortenchaCallbacks, draw = true): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;

    // 1. Decay Resonance Marks
    for (const [id, mark] of this.marks.entries()) {
      mark.timer -= dt;
      if (mark.timer <= 0) this.marks.delete(id);
    }

    // 2. Step Cadence Tide waves [E]
    const weaken = clampSupportWeakenMultipliers(
      LORTENCHA_CONFIG.tideWeakenAtkPct,
      LORTENCHA_CONFIG.tideWeakenDefPct
    );
    const weakenDur = LORTENCHA_CONFIG.tideWeakenDuration + (cb.heroLevel >= 3 ? 1.0 : 0);
    const energyAmt = computeScaledEnergyTransfer(
      cb.heroLevel >= 3 ? LORTENCHA_CONFIG.tideEnergyLv3 : LORTENCHA_CONFIG.tideEnergyBase,
      mods.energySharePct
    );

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      w.x += w.vx * dt;
      if (w.life <= 0 || Math.abs(w.x - w.startX) > LORTENCHA_CONFIG.tideRangePx) {
        this.waves.splice(i, 1);
        continue;
      }

      // Buff allies crossed by wave
      for (const ally of cb.allies) {
        if (!ally.alive || w.buffedAllies.has(ally.id)) continue;
        if (Math.abs(ally.x - w.x) <= 52) {
          w.buffedAllies.add(ally.id);
          cb.grantAllyHaste(
            ally.id,
            LORTENCHA_CONFIG.tideHasteDuration,
            LORTENCHA_CONFIG.tideHasteAtkSpeedPct + (cb.heroLevel >= 4 ? 0.1 : 0),
            LORTENCHA_CONFIG.tideHasteMoveSpeedPct
          );
          cb.grantAllyEnergy(ally.id, energyAmt);
          this.totalEnergyShared += energyAmt;
          cb.spawnFloatingText(ally.x, ally.y - 118, `+${energyAmt} NL · TĂNG TỐC!`, 0x22d3ee, 16);
        }
      }

      // Weaken & damage enemies crossed by wave
      for (const en of cb.enemies) {
        if (en.hp <= 0 || en.state === 'death' || w.hitEnemies.has(en.id)) continue;
        if (Math.abs(en.x - w.x) <= 46) {
          w.hitEnemies.add(en.id);
          const stacks = this.applyResonanceMark(en.id);
          const rawDmg = Math.max(
            1,
            Math.round(cb.baseAtk * LORTENCHA_CONFIG.tideDamageScale * cb.damageMult * (1 + stacks * 0.06))
          );
          cb.dealMagicDamage(en.id, rawDmg, false, w.facing * 95, 1.4);
          cb.weakenEnemy(en.id, weaken.atkMult, weaken.defMult, weakenDur);
          if (cb.heroLevel >= 2) cb.addOwnerEnergy(1.6);
        }
      }
    }

    // 3. Step Lantern Inversion [Q] corridor
    if (this.field.active) {
      this.field.timer = Math.max(0, this.field.timer - dt);
      this.field.tickTimer -= dt;
      if (this.field.tickTimer <= 0) {
        this.field.tickTimer = LORTENCHA_CONFIG.lanternTickInterval;
        const fieldWeaken = clampSupportWeakenMultipliers(
          LORTENCHA_CONFIG.lanternWeakenAtkPct,
          LORTENCHA_CONFIG.lanternWeakenDefPct
        );
        const tickDmg = Math.max(1, Math.round(cb.baseAtk * LORTENCHA_CONFIG.lanternTickDamageScale * cb.damageMult));
        for (const en of cb.enemies) {
          if (en.hp <= 0 || en.state === 'death') continue;
          if (Math.abs(en.x - this.field.centerX) > this.field.halfWidthPx) continue;
          this.applyResonanceMark(en.id);
          cb.dealMagicDamage(en.id, tickDmg, false, 0, en.isBoss ? 1.5 : 1.2);
          cb.weakenEnemy(en.id, fieldWeaken.atkMult, fieldWeaken.defMult, 2.2);
        }
      }

      if (this.field.timer <= 0) {
        this.detonateLanternInversion(cb, mods);
        this.field.active = false;
      }
    }

    if (draw) {
      this.renderVfx(cb.enemies, clock);
    }
  }

  private detonateLanternInversion(cb: LortenchaCallbacks, mods: SupportSpecMods): void {
    const f = this.field;
    const lv5Mult = cb.heroLevel >= 5 ? 1.2 : 1;
    const burstBase = Math.max(1, Math.round(cb.baseAtk * LORTENCHA_CONFIG.lanternBurstDamageScale * cb.damageMult * lv5Mult));

    for (const en of cb.enemies) {
      if (en.hp <= 0 || en.state === 'death') continue;
      if (Math.abs(en.x - f.centerX) > f.halfWidthPx + 40) continue;
      const markMult = this.getResonanceBonusMult(en.id, cb.heroLevel, en.isBoss);
      const dmg = Math.max(1, Math.round(burstBase * markMult));
      const dir: 1 | -1 = en.x >= f.centerX ? 1 : -1;
      cb.dealMagicDamage(en.id, dmg, true, en.isBoss ? dir * 90 : dir * 240, en.isBoss ? 2.2 : 1.8);
      if (en.isBoss) {
        cb.spawnFloatingText(en.x, en.y - 122, `BOSS -${Math.round(SUPPORT_BOSS_SLOW_PCT * 100)}% TỐC`, 0xc4b5fd, 14);
      }
    }

    const burstEnergy = computeScaledEnergyTransfer(
      cb.heroLevel >= 5 ? LORTENCHA_CONFIG.lanternBurstEnergyLv5 : LORTENCHA_CONFIG.lanternBurstEnergyBase,
      mods.energySharePct
    );
    for (const ally of cb.allies) {
      if (!ally.alive || Math.abs(ally.x - f.centerX) > f.halfWidthPx + 140) continue;
      const healAmt = computeScaledSupportHeal(
        ally.maxHp * LORTENCHA_CONFIG.lanternBurstHealPct,
        mods.allyHealPowerPct,
        cb.mapHealMult
      );
      cb.healAlly(ally.id, healAmt);
      cb.grantAllyEnergy(ally.id, burstEnergy);
      this.totalEnergyShared += burstEnergy;
      cb.spawnFloatingText(ally.x, ally.y - 120, `ĐẢO ĐÈN +${healAmt} HP · +${burstEnergy} NL`, 0xa78bfa, 17);
    }

    cb.spawnAuraRing(f.centerX, f.groundY - 46, 0x22d3ee, f.halfWidthPx);
    cb.playBellSfx?.();
  }

  private renderVfx(enemies: LortenchaEnemyTarget[], clock: number): void {
    const g = this.gfx;
    g.clear();

    // Render Resonance Marks above tagged enemies
    for (const en of enemies) {
      if (en.hp <= 0 || en.state === 'death') continue;
      const m = this.marks.get(en.id);
      if (!m || m.stacks <= 0) continue;
      const baseY = en.y - 108;
      for (let i = 0; i < m.stacks; i++) {
        const ox = (i - (m.stacks - 1) * 0.5) * 14;
        g.circle(en.x + ox, baseY, 4.5);
        g.fill({ color: 0x22d3ee, alpha: 0.9 });
        g.stroke({ width: 1.4, color: 0xa78bfa, alpha: 0.95 });
      }
    }

    // Render Cadence Tide waves [E] — layered crescent harmonic ribbons
    for (const w of this.waves) {
      const baseA = w.facing > 0 ? 0 : Math.PI;
      g.arc(w.x - w.facing * 8, w.y, 48, baseA - 1.05, baseA + 1.05)
        .stroke({ width: 7, color: 0x7e22ce, alpha: 0.5 });
      g.arc(w.x, w.y, 46, baseA - 0.96, baseA + 0.96)
        .stroke({ width: 4.5, color: 0xc084fc, alpha: 0.8 });
      g.arc(w.x + w.facing * 6, w.y, 42, baseA - 0.82, baseA + 0.82)
        .stroke({ width: 2.4, color: 0x67e8f9, alpha: 0.96 });
      g.circle(w.x + w.facing * 44, w.y, 4.2).fill({ color: 0xf9a8d4, alpha: 0.92 });
    }

    // Render Lantern Inversion [Q] corridor & 5 ornate floating spirit lanterns
    if (this.field.active) {
      const f = this.field;
      const fade = Math.min(1, f.timer * 1.4);

      // Soft ground spirit corridor
      g.ellipse(f.centerX, f.groundY - 4, f.halfWidthPx, 17);
      g.fill({ color: 0x581c87, alpha: 0.09 * fade });
      g.stroke({ width: 2, color: 0x22d3ee, alpha: 0.34 * fade });

      // Luminous twin spirit tether connecting lanterns
      for (let i = 0; i < f.lanterns.length - 1; i++) {
        const a = f.lanterns[i];
        const b = f.lanterns[i + 1];
        const ay = a.baseY + Math.sin(clock * 4.5 + a.phase) * 7;
        const by = b.baseY + Math.sin(clock * 4.5 + b.phase) * 7;
        g.moveTo(a.x, ay).lineTo(b.x, by).stroke({ width: 3.4, color: 0x9333ea, alpha: 0.32 * fade });
        g.moveTo(a.x, ay).lineTo(b.x, by).stroke({ width: 1.5, color: 0x67e8f9, alpha: 0.68 * fade });
      }

      // Draw each hanging hexagonal spirit lantern with top cap & swaying tassel
      for (const l of f.lanterns) {
        const ly = l.baseY + Math.sin(clock * 4.5 + l.phase) * 7;
        const sway = Math.sin(clock * 5.4 + l.phase) * 4;
        g.circle(l.x, ly, 24).fill({ color: 0x9333ea, alpha: 0.16 * fade });
        // Hexagonal body
        g.poly([
          l.x, ly - 17,
          l.x + 12, ly - 7,
          l.x + 10, ly + 11,
          l.x, ly + 17,
          l.x - 10, ly + 11,
          l.x - 12, ly - 7,
        ]).fill({ color: 0x2e1065, alpha: 0.92 * fade }).stroke({ width: 2, color: 0xc4b5fd, alpha: 0.95 * fade });
        // Inner flame diamond
        g.poly([l.x, ly - 7, l.x + 6, ly, l.x, ly + 8, l.x - 6, ly])
          .fill({ color: 0x67e8f9, alpha: 0.96 * fade });
        g.circle(l.x, ly, 2.8).fill({ color: 0xf9a8d4, alpha: 0.98 * fade });
        // Swaying silk tassel underneath
        g.moveTo(l.x, ly + 17).lineTo(l.x + sway, ly + 31)
          .stroke({ width: 2.2, color: 0xf472b6, alpha: 0.85 * fade, cap: 'round' });
      }
    }
  }
}
