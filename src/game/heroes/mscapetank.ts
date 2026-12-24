import { Container, Graphics } from 'pixi.js';
import {
  DEFAULT_SUPPORT_SPEC_MODS,
  SUPPORT_BOSS_SLOW_PCT,
  computeCappedSupportShieldGrant,
  computeScaledAuraRadius,
  type SupportSpecMods,
} from './supportTeamBus';

export const MSCAPETANK_CONFIG = Object.freeze({
  wallDuration: 4.2,
  wallOffsetX: 64,
  wallHalfHeight: 74,
  wallAllyShieldPct: 0.14,
  tankDurationBase: 9.0,
  tankDurationLv5: 10.5,
  tankBonusArmor: 40,
  tankBonusMagicArmor: 35,
  tankOpeningShieldPct: 0.2,
  tankOpeningShieldLv5Pct: 0.24,
  tankGuardianRedirectRatio: 0.35,
  tankLv4ExtraMitigation: 0.1,
  tankGuardianRangePx: 420,
  tankShockwaveECd: 4.2,
  tankShockwaveRadiusPx: 270,
  tankShockwaveDamageScale: 1.35,
  tankShockwaveShieldPct: 0.1,
  cannonSpeed: 840,
  cannonRangePx: 600, // 12m
  cannonSplashRadiusPx: 120,
  cannonDamageScale: 1.45,
});

export interface MsCapetankShell {
  x: number;
  y: number;
  vx: number;
  startX: number;
  facing: 1 | -1;
  life: number;
  exploded: boolean;
}

export interface MsCapetankWallState {
  active: boolean;
  x: number;
  y: number;
  facing: 1 | -1;
  timer: number;
  maxTimer: number;
  blockedShots: number;
  hitFlash: number;
}

export interface MsCapetankEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  isBoss: boolean;
  isDummy?: boolean;
  state: string;
}

export interface MsCapetankAllyTarget {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
}

export interface MsCapetankCallbacks {
  ownerX: number;
  ownerY: number;
  ownerFacing: 1 | -1;
  heroLevel: number;
  baseAtk: number;
  damageMult: number;
  supportMods?: SupportSpecMods;
  enemies: MsCapetankEnemyTarget[];
  allies: MsCapetankAllyTarget[];
  dealExplosionDamage: (enemyId: number, rawDmg: number, heavy: boolean, kbX: number, postureMult: number) => void;
  shieldAlly: (allyId: string, nextShield: number, added: number) => void;
  addOwnerEnergy: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  addShake: (amount: number) => void;
  playExplosionSfx?: () => void;
}

export class MsCapetankController {
  readonly layer = new Container();
  private readonly gfx = new Graphics();

  tankModeTimer = 0;
  tankModeMaxTimer: number = MSCAPETANK_CONFIG.tankDurationBase;
  shieldChargeStacks = 0;
  wall: MsCapetankWallState = {
    active: false,
    x: 0,
    y: 0,
    facing: 1,
    timer: 0,
    maxTimer: MSCAPETANK_CONFIG.wallDuration,
    blockedShots: 0,
    hitFlash: 0,
  };
  shells: MsCapetankShell[] = [];
  private linkTargetPos: { x: number; y: number } | null = null;
  totalDamageAbsorbedForAllies = 0;

  constructor() {
    this.layer.addChild(this.gfx);
  }

  reset(): void {
    this.tankModeTimer = 0;
    this.tankModeMaxTimer = MSCAPETANK_CONFIG.tankDurationBase;
    this.shieldChargeStacks = 0;
    this.wall.active = false;
    this.wall.timer = 0;
    this.wall.blockedShots = 0;
    this.wall.hitFlash = 0;
    this.shells = [];
    this.linkTargetPos = null;
    this.totalDamageAbsorbedForAllies = 0;
    this.gfx.clear();
  }

  isTankModeActive(): boolean {
    return this.tankModeTimer > 0;
  }

  getTankBonusArmor(): number {
    return this.isTankModeActive() ? MSCAPETANK_CONFIG.tankBonusArmor : 0;
  }

  getTankBonusMagicArmor(): number {
    return this.isTankModeActive() ? MSCAPETANK_CONFIG.tankBonusMagicArmor : 0;
  }

  getMoveSpeedMult(): number {
    return this.isTankModeActive() ? 0.94 : 1.0;
  }

  getGuardianMitigationPct(heroLevel: number, supportMods: SupportSpecMods = DEFAULT_SUPPORT_SPEC_MODS): number {
    return (heroLevel >= 4 ? MSCAPETANK_CONFIG.tankLv4ExtraMitigation : 0) + (supportMods.guardianMitigationPct ?? 0);
  }

  onCapeBasicHit(cb: MsCapetankCallbacks): void {
    this.shieldChargeStacks = Math.min(3, this.shieldChargeStacks + 1);
    if (this.shieldChargeStacks >= 3) {
      this.shieldChargeStacks = 0;
      const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
      for (const ally of cb.allies) {
        if (!ally.alive || Math.abs(ally.x - cb.ownerX) > computeScaledAuraRadius(280, mods.auraRadiusPct)) continue;
        const grant = computeCappedSupportShieldGrant(
          ally.shield,
          ally.maxHp,
          ally.maxHp * 0.05,
          mods.allyShieldPowerPct
        );
        if (grant.added > 0) cb.shieldAlly(ally.id, grant.nextShield, grant.added);
      }
    }
  }

  activateHexWallE(cb: MsCapetankCallbacks): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
    if (this.isTankModeActive()) {
      // Tank Mode [E]: Fortress Shockwave Slam!
      const rad = computeScaledAuraRadius(MSCAPETANK_CONFIG.tankShockwaveRadiusPx, mods.auraRadiusPct);
      const rawDmg = Math.max(1, Math.round(cb.baseAtk * MSCAPETANK_CONFIG.tankShockwaveDamageScale * cb.damageMult));
      for (const en of cb.enemies) {
        if (en.hp <= 0 || en.state === 'death' || Math.abs(en.x - cb.ownerX) > rad) continue;
        const dir: 1 | -1 = en.x >= cb.ownerX ? 1 : -1;
        cb.dealExplosionDamage(en.id, rawDmg, true, en.isBoss ? dir * 120 : dir * 340, cb.heroLevel >= 3 ? 1.45 : 1.2);
        if (en.isBoss) {
          cb.spawnFloatingText(en.x, en.y - 118, `BOSS -${Math.round(SUPPORT_BOSS_SLOW_PCT * 100)}% TỐC`, 0xfbbf24, 14);
        }
      }
      for (const ally of cb.allies) {
        if (!ally.alive || Math.abs(ally.x - cb.ownerX) > rad + 100) continue;
        const grant = computeCappedSupportShieldGrant(
          ally.shield,
          ally.maxHp,
          ally.maxHp * MSCAPETANK_CONFIG.tankShockwaveShieldPct,
          mods.allyShieldPowerPct
        );
        if (grant.added > 0) cb.shieldAlly(ally.id, grant.nextShield, grant.added);
      }
      cb.spawnAuraRing(cb.ownerX, cb.ownerY - 40, 0xf59e0b, rad);
      cb.addShake(11);
      cb.playExplosionSfx?.();
      return;
    }

    // Cape Form [E]: Directional Hex-Barrier Wall
    const dur = MSCAPETANK_CONFIG.wallDuration * (cb.heroLevel >= 2 ? 1.15 : 1);
    this.wall = {
      active: true,
      x: cb.ownerX + cb.ownerFacing * MSCAPETANK_CONFIG.wallOffsetX,
      y: cb.ownerY,
      facing: cb.ownerFacing,
      timer: dur,
      maxTimer: dur,
      blockedShots: 0,
      hitFlash: 1,
    };

    const auraR = computeScaledAuraRadius(320, mods.auraRadiusPct);
    for (const ally of cb.allies) {
      if (!ally.alive || Math.abs(ally.x - cb.ownerX) > auraR) continue;
      const grant = computeCappedSupportShieldGrant(
        ally.shield,
        ally.maxHp,
        ally.maxHp * MSCAPETANK_CONFIG.wallAllyShieldPct,
        mods.allyShieldPowerPct
      );
      if (grant.added > 0) {
        cb.shieldAlly(ally.id, grant.nextShield, grant.added);
        cb.spawnFloatingText(ally.x, ally.y - 112, `KHIÊN LỤC GIÁC +${grant.added}`, 0x38bdf8, 15);
      }
    }
    cb.spawnAuraRing(this.wall.x, this.wall.y - 52, 0x38bdf8, 105);
  }

  activateTankModeQ(cb: MsCapetankCallbacks): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
    const dur = cb.heroLevel >= 5 ? MSCAPETANK_CONFIG.tankDurationLv5 : MSCAPETANK_CONFIG.tankDurationBase;
    this.tankModeTimer = dur;
    this.tankModeMaxTimer = dur;
    this.wall.active = false;

    const shieldPct =
      cb.heroLevel >= 5 ? MSCAPETANK_CONFIG.tankOpeningShieldLv5Pct : MSCAPETANK_CONFIG.tankOpeningShieldPct;
    const auraR = computeScaledAuraRadius(MSCAPETANK_CONFIG.tankGuardianRangePx, mods.auraRadiusPct);
    for (const ally of cb.allies) {
      if (!ally.alive || Math.abs(ally.x - cb.ownerX) > auraR + 120) continue;
      const grant = computeCappedSupportShieldGrant(
        ally.shield,
        ally.maxHp,
        ally.maxHp * shieldPct,
        mods.allyShieldPowerPct
      );
      if (grant.added > 0) {
        cb.shieldAlly(ally.id, grant.nextShield, grant.added);
      }
    }

    // Transformation radial knockback shock
    const slamDmg = Math.max(1, Math.round(cb.baseAtk * 1.25 * cb.damageMult));
    for (const en of cb.enemies) {
      if (en.hp <= 0 || en.state === 'death' || Math.abs(en.x - cb.ownerX) > 220) continue;
      const dir: 1 | -1 = en.x >= cb.ownerX ? 1 : -1;
      cb.dealExplosionDamage(en.id, slamDmg, true, en.isBoss ? dir * 100 : dir * 320, 1.35);
    }

    cb.spawnAuraRing(cb.ownerX, cb.ownerY - 48, 0xf59e0b, 210);
    cb.spawnAuraRing(cb.ownerX, cb.ownerY - 48, 0x38bdf8, 150);
    cb.addShake(16);
    cb.playExplosionSfx?.();
  }

  fireTankCannon(originX: number, originY: number, facing: 1 | -1): void {
    this.shells.push({
      x: originX + facing * 56,
      y: originY - 54,
      vx: facing * MSCAPETANK_CONFIG.cannonSpeed,
      startX: originX,
      facing,
      life: 0.85,
      exploded: false,
    });
  }

  tryBlockEnemyProjectile(projX: number, projY: number, heroLevel: number, addEnergy?: (n: number) => void): boolean {
    if (!this.wall.active) return false;
    const dx = Math.abs(projX - this.wall.x);
    const dy = Math.abs(projY - (this.wall.y - 54));
    if (dx <= 34 && dy <= MSCAPETANK_CONFIG.wallHalfHeight) {
      this.wall.blockedShots++;
      this.wall.hitFlash = 1;
      if (heroLevel >= 2 && addEnergy) addEnergy(2.0);
      return true;
    }
    return false;
  }

  update(dt: number, clock: number, cb: MsCapetankCallbacks, draw = true): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;

    if (this.tankModeTimer > 0) {
      this.tankModeTimer = Math.max(0, this.tankModeTimer - dt);
      const linkRange = computeScaledAuraRadius(MSCAPETANK_CONFIG.tankGuardianRangePx, mods.auraRadiusPct);
      const partner = cb.allies.find(
        (a) => a.alive && a.id !== 'owner' && Math.abs(a.x - cb.ownerX) <= linkRange
      );
      this.linkTargetPos = partner ? { x: partner.x, y: partner.y - 48 } : null;
    } else {
      this.linkTargetPos = null;
    }

    if (this.wall.active) {
      this.wall.timer = Math.max(0, this.wall.timer - dt);
      this.wall.hitFlash = Math.max(0, this.wall.hitFlash - dt * 3.5);
      // Keep Hex Wall anchored directly ahead of MS-Capetank
      this.wall.x = cb.ownerX + cb.ownerFacing * MSCAPETANK_CONFIG.wallOffsetX;
      this.wall.y = cb.ownerY;
      this.wall.facing = cb.ownerFacing;
      if (this.wall.timer <= 0) this.wall.active = false;
    }

    // Update Siege Tank artillery shells
    const lv3Posture = cb.heroLevel >= 3 ? 1.45 : 1.22;
    const lv5DmgMult = cb.heroLevel >= 5 ? 1.22 : 1;
    const splashR = MSCAPETANK_CONFIG.cannonSplashRadiusPx * (cb.heroLevel >= 3 ? 1.2 : 1);

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      s.x += s.vx * dt;
      let hitDirect = false;
      for (const en of cb.enemies) {
        if (en.hp <= 0 || en.state === 'death') continue;
        if (Math.abs(en.x - s.x) <= 38 && Math.abs((en.y - 48) - s.y) <= 62) {
          hitDirect = true;
          break;
        }
      }
      if (hitDirect || s.life <= 0 || Math.abs(s.x - s.startX) >= MSCAPETANK_CONFIG.cannonRangePx) {
        const rawDmg = Math.max(
          1,
          Math.round(cb.baseAtk * MSCAPETANK_CONFIG.cannonDamageScale * cb.damageMult * lv5DmgMult)
        );
        for (const en of cb.enemies) {
          if (en.hp <= 0 || en.state === 'death') continue;
          if (Math.abs(en.x - s.x) <= splashR) {
            cb.dealExplosionDamage(en.id, rawDmg, true, s.facing * (en.isBoss ? 110 : 280), lv3Posture);
          }
        }
        cb.spawnAuraRing(s.x, s.y, 0xf59e0b, splashR);
        cb.addShake(9.5);
        cb.playExplosionSfx?.();
        this.shells.splice(i, 1);
      }
    }

    if (draw) {
      this.renderVfx(cb.ownerX, cb.ownerY, clock);
    }
  }

  private renderVfx(ownerX: number, ownerY: number, clock: number): void {
    const g = this.gfx;
    g.clear();

    // Directional Hex-Barrier Wall [E]
    if (this.wall.active) {
      const w = this.wall;
      const fade = Math.min(1, w.timer * 1.5);
      const topY = w.y - 118;
      const botY = w.y - 6;
      const midY = (topY + botY) * 0.5;
      const bulge = w.facing * 14;

      g.poly([
        w.x - w.facing * 6,
        topY,
        w.x + bulge,
        topY + 18,
        w.x + bulge + w.facing * 4,
        midY,
        w.x + bulge,
        botY - 18,
        w.x - w.facing * 6,
        botY,
      ]);
      g.fill({ color: 0x38bdf8, alpha: (0.2 + w.hitFlash * 0.22) * fade });
      g.stroke({ width: 2.8, color: w.hitFlash > 0.2 ? 0xfef08a : 0x7dd3fc, alpha: 0.85 * fade });

      // Hexagonal cells drawn along the energy shield
      for (let k = -1; k <= 1; k++) {
        const hy = midY + k * 30;
        const hx = w.x + w.facing * 6;
        g.poly([
          hx, hy - 11,
          hx + 9, hy - 5,
          hx + 9, hy + 5,
          hx, hy + 11,
          hx - 9, hy + 5,
          hx - 9, hy - 5,
        ]);
        g.stroke({ width: 1.5, color: 0xf59e0b, alpha: 0.65 * fade });
      }
    }

    // Tank Mode Aura & Guardian Link Tether
    if (this.tankModeTimer > 0) {
      const pulse = 0.72 + Math.sin(clock * 6) * 0.18;
      g.ellipse(ownerX, ownerY - 4, 88, 16);
      g.fill({ color: 0xf59e0b, alpha: 0.12 * pulse });
      g.stroke({ width: 2.2, color: 0xfbbf24, alpha: 0.52 * pulse });

      if (this.linkTargetPos) {
        const ax = ownerX;
        const ay = ownerY - 56;
        const bx = this.linkTargetPos.x;
        const by = this.linkTargetPos.y;
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke({ width: 3.5, color: 0xf59e0b, alpha: 0.45 * pulse });
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke({ width: 1.4, color: 0xfef08a, alpha: 0.85 * pulse });
        g.circle(bx, by, 20 + Math.sin(clock * 8) * 2.5);
        g.stroke({ width: 2, color: 0xfbbf24, alpha: 0.55 * pulse });
      }
    }

    // Artillery Shells
    for (const s of this.shells) {
      g.ellipse(s.x - s.facing * 12, s.y, 18, 6);
      g.fill({ color: 0xf59e0b, alpha: 0.72 });
      g.circle(s.x, s.y, 8);
      g.fill({ color: 0xfef08a, alpha: 0.98 });
    }
  }
}
