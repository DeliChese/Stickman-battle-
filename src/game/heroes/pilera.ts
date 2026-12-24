import { Container, Graphics } from 'pixi.js';
import {
  DEFAULT_SUPPORT_SPEC_MODS,
  SUPPORT_BOSS_SLOW_PCT,
  computeCappedSupportShieldGrant,
  computeScaledAuraRadius,
  computeScaledSupportHeal,
  type SupportSpecMods,
} from './supportTeamBus';

export const PILERA_CONFIG = Object.freeze({
  boltSpeed: 740,
  boltRangePx: 460, // ~9.2m
  boltDamageScale: 0.78,
  bolt3DamageScale: 1.08,
  bolt3AllyHealPct: 0.03,
  pylonBaseDuration: 8.5,
  pylonLv3BonusDuration: 1.5,
  pylonRadiusPx: 300, // 6m
  pylonPulseInterval: 1.4,
  pylonPulseHealPct: 0.055,
  pylonPulseShieldPct: 0.06,
  pylonPulseDamageScale: 0.58,
  pylonSlowSec: 1.5,
  obeliskDuration: 3.4,
  obeliskRadiusPx: 380, // 7.6m
  obeliskHealPct: 0.14,
  obeliskShieldPct: 0.22,
  obeliskLv5ShieldPct: 0.28,
  obeliskDamageScale: 1.65,
  passiveAuraRadiusPx: 275, // 5.5m
  passivePulseInterval: 4.0,
  passiveMicroShieldPct: 0.04,
});

export interface PileraBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  startX: number;
  facing: 1 | -1;
  isFinisher: boolean;
  life: number;
  hitIds: Set<number>;
}

export interface PileraPylonState {
  active: boolean;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  pulseTimer: number;
  radiusPx: number;
  pulseFlash: number;
}

export interface PileraObeliskState {
  active: boolean;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  radiusPx: number;
}

export interface PileraEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  isBoss: boolean;
  isDummy?: boolean;
  state: string;
}

export interface PileraAllyTarget {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
}

export interface PileraRuntimeCallbacks {
  ownerX: number;
  ownerY: number;
  heroLevel: number;
  baseAtk: number;
  damageMult: number;
  mapHealMult: number;
  supportMods?: SupportSpecMods;
  enemies: PileraEnemyTarget[];
  allies: PileraAllyTarget[];
  dealMagicDamage: (enemyId: number, rawDmg: number, heavy: boolean, kbX: number, slowSec: number) => void;
  healAlly: (allyId: string, amount: number) => void;
  shieldAlly: (allyId: string, nextShield: number, added: number) => void;
  cleanseAlly: (allyId: string) => void;
  addOwnerEnergy: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  playPulseSfx?: () => void;
}

export class PileraController {
  readonly layer = new Container();
  private readonly gfx = new Graphics();

  bolts: PileraBolt[] = [];
  pylon: PileraPylonState = {
    active: false,
    x: 0,
    y: 0,
    timer: 0,
    maxTimer: PILERA_CONFIG.pylonBaseDuration,
    pulseTimer: 0,
    radiusPx: PILERA_CONFIG.pylonRadiusPx,
    pulseFlash: 0,
  };
  obelisk: PileraObeliskState = {
    active: false,
    x: 0,
    y: 0,
    timer: 0,
    maxTimer: PILERA_CONFIG.obeliskDuration,
    radiusPx: PILERA_CONFIG.obeliskRadiusPx,
  };
  passivePulseTimer = 0;
  totalHealingDone = 0;
  totalShieldGranted = 0;

  constructor() {
    this.layer.addChild(this.gfx);
  }

  reset(): void {
    this.bolts = [];
    this.pylon.active = false;
    this.pylon.timer = 0;
    this.pylon.pulseTimer = 0;
    this.pylon.pulseFlash = 0;
    this.obelisk.active = false;
    this.obelisk.timer = 0;
    this.passivePulseTimer = 0;
    this.totalHealingDone = 0;
    this.totalShieldGranted = 0;
    this.gfx.clear();
  }

  fireCrystalBolt(
    originX: number,
    originY: number,
    facing: 1 | -1,
    isFinisher: boolean,
    aimYOffset = 0
  ): void {
    this.bolts.push({
      x: originX + facing * 34,
      y: originY - 54,
      vx: facing * PILERA_CONFIG.boltSpeed,
      vy: Math.max(-180, Math.min(180, aimYOffset)),
      startX: originX,
      facing,
      isFinisher,
      life: 0.72,
      hitIds: new Set<number>(),
    });
    if (isFinisher) {
      this.bolts.push({
        x: originX + facing * 26,
        y: originY - 68,
        vx: facing * (PILERA_CONFIG.boltSpeed * 0.94),
        vy: Math.max(-180, Math.min(180, aimYOffset - 36)),
        startX: originX,
        facing,
        isFinisher: false,
        life: 0.68,
        hitIds: new Set<number>(),
      });
    }
  }

  plantSanctuaryPylonE(
    x: number,
    groundY: number,
    heroLevel: number,
    supportMods: SupportSpecMods = DEFAULT_SUPPORT_SPEC_MODS
  ): PileraPylonState {
    const dur = PILERA_CONFIG.pylonBaseDuration + (heroLevel >= 3 ? PILERA_CONFIG.pylonLv3BonusDuration : 0);
    const radiusPx = computeScaledAuraRadius(PILERA_CONFIG.pylonRadiusPx, supportMods.auraRadiusPct);
    this.pylon = {
      active: true,
      x,
      y: groundY,
      timer: dur,
      maxTimer: dur,
      pulseTimer: 0.12, // immediate first pulse shortly after planting
      radiusPx,
      pulseFlash: 1,
    };
    return this.pylon;
  }

  summonGrandObeliskQ(
    x: number,
    groundY: number,
    cb: PileraRuntimeCallbacks
  ): { alliesBlessed: number; enemiesHit: number } {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
    const radiusPx = computeScaledAuraRadius(PILERA_CONFIG.obeliskRadiusPx, mods.auraRadiusPct);
    this.obelisk = {
      active: true,
      x,
      y: groundY,
      timer: PILERA_CONFIG.obeliskDuration,
      maxTimer: PILERA_CONFIG.obeliskDuration,
      radiusPx,
    };

    const lv5Mult = cb.heroLevel >= 5 ? 1.2 : 1;
    const shieldPct = cb.heroLevel >= 5 ? PILERA_CONFIG.obeliskLv5ShieldPct : PILERA_CONFIG.obeliskShieldPct;
    let alliesBlessed = 0;

    for (const ally of cb.allies) {
      if (!ally.alive) continue;
      if (Math.abs(ally.x - x) > radiusPx + 120) continue;
      alliesBlessed++;
      cb.cleanseAlly(ally.id);
      const healAmt = computeScaledSupportHeal(
        ally.maxHp * PILERA_CONFIG.obeliskHealPct,
        mods.allyHealPowerPct,
        cb.mapHealMult
      );
      cb.healAlly(ally.id, healAmt);
      this.totalHealingDone += healAmt;

      const shieldRes = computeCappedSupportShieldGrant(
        ally.shield,
        ally.maxHp,
        ally.maxHp * shieldPct,
        mods.allyShieldPowerPct
      );
      if (shieldRes.added > 0) {
        cb.shieldAlly(ally.id, shieldRes.nextShield, shieldRes.added);
        this.totalShieldGranted += shieldRes.added;
      }
      cb.spawnFloatingText(ally.x, ally.y - 118, `THANH TẨY +${healAmt} HP`, 0x34d399, 17);
    }

    let enemiesHit = 0;
    const rawDmg = Math.max(1, Math.round(cb.baseAtk * PILERA_CONFIG.obeliskDamageScale * cb.damageMult * lv5Mult));
    for (const en of cb.enemies) {
      if (en.hp <= 0 || en.state === 'death') continue;
      if (Math.abs(en.x - x) > radiusPx) continue;
      enemiesHit++;
      const dir: 1 | -1 = en.x >= x ? 1 : -1;
      const kbX = en.isBoss ? dir * 110 : dir * 340;
      const slowSec = en.isBoss ? 2.4 : 2.0;
      cb.dealMagicDamage(en.id, rawDmg, true, kbX, slowSec);
      if (en.isBoss) {
        cb.spawnFloatingText(en.x, en.y - 122, `BOSS -${Math.round(SUPPORT_BOSS_SLOW_PCT * 100)}% TỐC`, 0x6ee7b7, 14);
      }
    }

    cb.spawnAuraRing(x, groundY - 36, 0x10b981, radiusPx);
    cb.spawnAuraRing(x, groundY - 36, 0xfef08a, radiusPx * 0.62);
    return { alliesBlessed, enemiesHit };
  }

  update(dt: number, clock: number, cb: PileraRuntimeCallbacks, draw = true): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;

    // 1. Update emerald crystal bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0 || Math.abs(b.x - b.startX) > PILERA_CONFIG.boltRangePx) {
        this.bolts.splice(i, 1);
        continue;
      }
      for (const en of cb.enemies) {
        if (en.hp <= 0 || en.state === 'death' || b.hitIds.has(en.id)) continue;
        if (Math.abs(en.x - b.x) <= 34 && Math.abs((en.y - 48) - b.y) <= 58) {
          b.hitIds.add(en.id);
          const scale = b.isFinisher ? PILERA_CONFIG.bolt3DamageScale : PILERA_CONFIG.boltDamageScale;
          const rawDmg = Math.max(1, Math.round(cb.baseAtk * scale * cb.damageMult));
          cb.dealMagicDamage(en.id, rawDmg, b.isFinisher, b.facing * (b.isFinisher ? 130 : 60), b.isFinisher ? 1.1 : 0);
          if (cb.heroLevel >= 4) cb.addOwnerEnergy(2.0);
          if (b.isFinisher) {
            const injured = cb.allies
              .filter((a) => a.alive && Math.abs(a.x - cb.ownerX) <= computeScaledAuraRadius(320, mods.auraRadiusPct))
              .sort((a, c) => a.hp / Math.max(1, a.maxHp) - c.hp / Math.max(1, c.maxHp))[0];
            if (injured) {
              const healAmt = computeScaledSupportHeal(
                injured.maxHp * PILERA_CONFIG.bolt3AllyHealPct,
                mods.allyHealPowerPct,
                cb.mapHealMult
              );
              cb.healAlly(injured.id, healAmt);
              this.totalHealingDone += healAmt;
            }
          }
          b.life = 0;
          break;
        }
      }
    }

    // 2. Update Sanctuary Pylon [E] (persists even after Pilera swaps to reserve!)
    if (this.pylon.active) {
      this.pylon.timer = Math.max(0, this.pylon.timer - dt);
      this.pylon.pulseFlash = Math.max(0, this.pylon.pulseFlash - dt * 2.2);
      this.pylon.pulseTimer -= dt;
      if (this.pylon.pulseTimer <= 0) {
        this.pylon.pulseTimer = PILERA_CONFIG.pylonPulseInterval;
        this.pylon.pulseFlash = 1;
        this.triggerPylonPulse(cb, mods);
      }
      if (this.pylon.timer <= 0) {
        this.pylon.active = false;
      }
    }

    // 3. Update Grand Obelisk visual presence
    if (this.obelisk.active) {
      this.obelisk.timer = Math.max(0, this.obelisk.timer - dt);
      if (this.obelisk.timer <= 0) {
        this.obelisk.active = false;
      }
    }

    // 4. Passive Resonance micro-shield pulse when Pilera stands near an ally
    this.passivePulseTimer += dt;
    if (this.passivePulseTimer >= PILERA_CONFIG.passivePulseInterval) {
      this.passivePulseTimer = 0;
      const auraR = computeScaledAuraRadius(PILERA_CONFIG.passiveAuraRadiusPx, mods.auraRadiusPct);
      for (const ally of cb.allies) {
        if (!ally.alive || Math.abs(ally.x - cb.ownerX) > auraR) continue;
        const grant = computeCappedSupportShieldGrant(
          ally.shield,
          ally.maxHp,
          ally.maxHp * PILERA_CONFIG.passiveMicroShieldPct,
          mods.allyShieldPowerPct
        );
        if (grant.added > 0) {
          cb.shieldAlly(ally.id, grant.nextShield, grant.added);
          this.totalShieldGranted += grant.added;
        }
      }
    }

    if (draw) {
      this.renderVfx(clock);
    }
  }

  private triggerPylonPulse(cb: PileraRuntimeCallbacks, mods: SupportSpecMods): void {
    const p = this.pylon;
    const lv2HealBonus = cb.heroLevel >= 2 ? 0.18 : 0;
    for (const ally of cb.allies) {
      if (!ally.alive || Math.abs(ally.x - p.x) > p.radiusPx) continue;
      const healAmt = computeScaledSupportHeal(
        ally.maxHp * PILERA_CONFIG.pylonPulseHealPct,
        mods.allyHealPowerPct + lv2HealBonus,
        cb.mapHealMult
      );
      cb.healAlly(ally.id, healAmt);
      this.totalHealingDone += healAmt;

      const shieldRes = computeCappedSupportShieldGrant(
        ally.shield,
        ally.maxHp,
        ally.maxHp * PILERA_CONFIG.pylonPulseShieldPct,
        mods.allyShieldPowerPct + lv2HealBonus
      );
      if (shieldRes.added > 0) {
        cb.shieldAlly(ally.id, shieldRes.nextShield, shieldRes.added);
        this.totalShieldGranted += shieldRes.added;
      }
    }

    const pulseDmg = Math.max(1, Math.round(cb.baseAtk * PILERA_CONFIG.pylonPulseDamageScale * cb.damageMult));
    for (const en of cb.enemies) {
      if (en.hp <= 0 || en.state === 'death' || Math.abs(en.x - p.x) > p.radiusPx) continue;
      const dir: 1 | -1 = en.x >= p.x ? 1 : -1;
      cb.dealMagicDamage(en.id, pulseDmg, false, dir * 45, PILERA_CONFIG.pylonSlowSec);
    }
    cb.spawnAuraRing(p.x, p.y - 36, 0x34d399, p.radiusPx * 0.85);
    cb.playPulseSfx?.();
  }

  private renderVfx(clock: number): void {
    const g = this.gfx;
    g.clear();

    // Render Sanctuary Pylon [E]
    if (this.pylon.active) {
      const p = this.pylon;
      const bob = Math.sin(clock * 4.2) * 6;
      const fade = Math.min(1, p.timer * 1.4);

      // Translucent sanctuary ground zone (kept soft so Gold/Red enemy telegraphs stay razor-sharp!)
      g.ellipse(p.x, p.y - 3, p.radiusPx, 18);
      g.fill({ color: 0x10b981, alpha: (0.09 + p.pulseFlash * 0.1) * fade });
      g.stroke({ width: 2, color: 0x6ee7b7, alpha: (0.36 + p.pulseFlash * 0.35) * fade });

      // Inner gold rune ellipse
      g.ellipse(p.x, p.y - 3, p.radiusPx * 0.45, 9);
      g.stroke({ width: 1.5, color: 0xfef08a, alpha: 0.34 * fade });

      // Floating emerald crystal obelisk body
      const cx = p.x;
      const cy = p.y - 64 + bob;
      g.poly([cx, cy - 34, cx + 15, cy - 4, cx, cy + 28, cx - 15, cy - 4]);
      g.fill({ color: 0x059669, alpha: 0.85 * fade });
      g.stroke({ width: 2.2, color: 0xfef08a, alpha: 0.9 * fade });

      g.poly([cx, cy - 22, cx + 8, cy - 4, cx, cy + 16, cx - 8, cy - 4]);
      g.fill({ color: 0xa7f3d0, alpha: 0.9 * fade });

      // Orbiting golden ring around pylon
      const ringW = 24 + Math.sin(clock * 5.2) * 3;
      g.ellipse(cx, cy, ringW, 7);
      g.stroke({ width: 1.8, color: 0xfde047, alpha: 0.72 * fade });
    }

    // Render Grand Obelisk [Q] radiant sanctuary pillar
    if (this.obelisk.active) {
      const o = this.obelisk;
      const alpha = Math.min(1, o.timer / 0.8);
      g.rect(o.x - 28, o.y - 340, 56, 340);
      g.fill({ color: 0x34d399, alpha: 0.16 * alpha });
      g.rect(o.x - 10, o.y - 360, 20, 360);
      g.fill({ color: 0xfef08a, alpha: 0.32 * alpha });
      g.ellipse(o.x, o.y - 4, o.radiusPx, 22);
      g.stroke({ width: 2.5, color: 0x6ee7b7, alpha: 0.48 * alpha });
    }

    // Render crystal bolts
    for (const b of this.bolts) {
      const r = b.isFinisher ? 11 : 7;
      g.poly([b.x + b.facing * r * 1.6, b.y, b.x, b.y - r * 0.7, b.x - b.facing * r * 1.4, b.y, b.x, b.y + r * 0.7]);
      g.fill({ color: 0x34d399, alpha: 0.92 });
      g.stroke({ width: 1.8, color: 0xfef08a, alpha: 0.95 });
    }
  }
}
