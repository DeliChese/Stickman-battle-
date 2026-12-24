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
  boltSpeed: 770,
  boltRangePx: 506, // +10% ranged reach (was 460)
  boltLife: 0.79,
  boltDamageScale: 0.858, // +10% ranged attack damage (was 0.78)
  bolt3DamageScale: 1.188, // +10% ranged finisher damage (was 1.08)
  bolt3AllyHealPct: 0.039, // +30% healing (was 0.03)
  pylonBaseDuration: 8.5,
  pylonLv3BonusDuration: 1.5,
  pylonRadiusPx: 300, // 6m
  pylonPulseInterval: 1.4,
  pylonPulseHealPct: 0.0715, // +30% healing (was 0.055)
  pylonPulseShieldPct: 0.06,
  pylonPulseDamageScale: 0.58,
  pylonSlowSec: 1.5,
  obeliskDuration: 3.4,
  obeliskRadiusPx: 380, // 7.6m
  obeliskHealPct: 0.182, // +30% healing (was 0.14)
  obeliskShieldPct: 0.22,
  obeliskLv5ShieldPct: 0.28,
  obeliskImmortalSec: 2.0, // 2s team & self immortality blocking all damage including Void Tower lightning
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
  grantAllyImmortal?: (allyId: string, durationSec: number) => void;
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
    aimYOffset = 0,
    targetWorld?: { x: number; y: number } | null
  ): void {
    let angle = facing === 1 ? 0 : Math.PI;
    if (targetWorld && Number.isFinite(targetWorld.x) && Number.isFinite(targetWorld.y)) {
      const dx = targetWorld.x - originX;
      const dy = targetWorld.y - (originY - 54);
      if (Math.hypot(dx, dy) > 10) angle = Math.atan2(dy, dx);
    }
    const baseVx = targetWorld ? Math.cos(angle) * PILERA_CONFIG.boltSpeed : facing * PILERA_CONFIG.boltSpeed;
    const baseVy = targetWorld
      ? Math.max(-420, Math.min(420, Math.sin(angle) * PILERA_CONFIG.boltSpeed))
      : Math.max(-180, Math.min(180, aimYOffset));
    this.bolts.push({
      x: originX + facing * 34,
      y: originY - 54,
      vx: baseVx,
      vy: baseVy,
      startX: originX,
      facing: baseVx >= 0 ? 1 : -1,
      isFinisher,
      life: PILERA_CONFIG.boltLife,
      hitIds: new Set<number>(),
    });
    if (isFinisher) {
      const spreadA = angle - 0.12 * facing;
      this.bolts.push({
        x: originX + facing * 26,
        y: originY - 68,
        vx: targetWorld ? Math.cos(spreadA) * PILERA_CONFIG.boltSpeed * 0.94 : facing * (PILERA_CONFIG.boltSpeed * 0.94),
        vy: targetWorld ? Math.sin(spreadA) * PILERA_CONFIG.boltSpeed * 0.94 : Math.max(-180, Math.min(180, aimYOffset - 36)),
        startX: originX,
        facing: baseVx >= 0 ? 1 : -1,
        isFinisher: false,
        life: PILERA_CONFIG.boltLife - 0.04,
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
      cb.grantAllyImmortal?.(ally.id, PILERA_CONFIG.obeliskImmortalSec);
      cb.spawnAuraRing(ally.x, ally.y - 46, 0xfef08a, 86);
      cb.spawnFloatingText(ally.x, ally.y - 118, `BẤT TỬ 2s · +${healAmt} HP`, 0xfef08a, 18);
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

    // Render Sanctuary Pylon [E] — faceted floating emerald-ivory obelisk with pedestal rune
    if (this.pylon.active) {
      const p = this.pylon;
      const bob = Math.sin(clock * 4.2) * 6;
      const fade = Math.min(1, p.timer * 1.4);

      // Soft translucent sanctuary ground zone (keeps Gold/Red enemy telegraphs razor-sharp!)
      g.ellipse(p.x, p.y - 3, p.radiusPx, 18);
      g.fill({ color: 0x10b981, alpha: (0.08 + p.pulseFlash * 0.1) * fade });
      g.stroke({ width: 2, color: 0x6ee7b7, alpha: (0.34 + p.pulseFlash * 0.35) * fade });

      // Inner gold rune ellipse + ground anchor base
      g.ellipse(p.x, p.y - 3, p.radiusPx * 0.45, 9);
      g.stroke({ width: 1.5, color: 0xfef08a, alpha: 0.34 * fade });
      g.poly([p.x - 24, p.y - 2, p.x - 16, p.y - 12, p.x + 16, p.y - 12, p.x + 24, p.y - 2])
        .fill({ color: 0x064e3b, alpha: 0.9 * fade })
        .stroke({ width: 1.6, color: 0xfde047, alpha: 0.8 * fade });

      // Floating emerald crystal obelisk body (multi-faceted shading)
      const cx = p.x;
      const cy = p.y - 68 + bob;
      g.poly([cx, cy - 40, cx + 18, cy - 6, cx, cy + 32, cx - 18, cy - 6])
        .fill({ color: 0x047857, alpha: 0.9 * fade })
        .stroke({ width: 2.2, color: 0xfef08a, alpha: 0.92 * fade });
      // Lit right facet
      g.poly([cx, cy - 40, cx + 18, cy - 6, cx, cy + 32, cx + 2, cy - 6])
        .fill({ color: 0x34d399, alpha: 0.52 * fade });
      // Inner ivory core diamond
      g.poly([cx, cy - 22, cx + 8, cy - 6, cx, cy + 14, cx - 8, cy - 6])
        .fill({ color: 0xfef3c7, alpha: 0.94 * fade });

      // Twin counter-rotating halo rings + orbiting shard specks
      const ringW = 28 + Math.sin(clock * 5.2) * 3;
      g.ellipse(cx, cy - 4, ringW, 8).stroke({ width: 1.8, color: 0xfde047, alpha: 0.78 * fade });
      for (let i = 0; i < 3; i++) {
        const a = clock * 2.6 + (i * Math.PI * 2) / 3;
        const sx = cx + Math.cos(a) * 30;
        const sy = cy - 4 + Math.sin(a) * 10;
        g.poly([sx, sy - 6, sx + 4, sy, sx, sy + 6, sx - 4, sy])
          .fill({ color: 0xa7f3d0, alpha: 0.9 * fade });
      }
    }

    // Render Grand Obelisk [Q] radiant sanctuary pillar
    if (this.obelisk.active) {
      const o = this.obelisk;
      const alpha = Math.min(1, o.timer / 0.8);
      g.rect(o.x - 36, o.y - 360, 72, 360).fill({ color: 0x10b981, alpha: 0.14 * alpha });
      g.rect(o.x - 16, o.y - 380, 32, 380).fill({ color: 0x6ee7b7, alpha: 0.24 * alpha });
      g.rect(o.x - 6, o.y - 390, 12, 390).fill({ color: 0xfef08a, alpha: 0.42 * alpha });
      g.ellipse(o.x, o.y - 4, o.radiusPx, 24).stroke({ width: 2.6, color: 0x6ee7b7, alpha: 0.48 * alpha });
      g.ellipse(o.x, o.y - 4, o.radiusPx * 0.58, 13).stroke({ width: 1.8, color: 0xfde047, alpha: 0.52 * alpha });
    }

    // Render crystal bolts aligned along velocity angle
    for (const b of this.bolts) {
      const ang = Math.atan2(b.vy, b.vx);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const nx = -sa;
      const ny = ca;
      const r = b.isFinisher ? 13 : 8.5;
      g.poly([
        b.x + ca * r * 1.8, b.y + sa * r * 1.8,
        b.x + nx * r * 0.65, b.y + ny * r * 0.65,
        b.x - ca * r * 1.5, b.y - sa * r * 1.5,
        b.x - nx * r * 0.65, b.y - ny * r * 0.65,
      ]).fill({ color: 0x34d399, alpha: 0.94 }).stroke({ width: 1.8, color: 0xfef08a, alpha: 0.96 });
      g.circle(b.x, b.y, r * 0.35).fill({ color: 0xffffff, alpha: 0.9 });
    }
  }
}
