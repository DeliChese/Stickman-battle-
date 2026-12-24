import { Container, Graphics } from 'pixi.js';
import {
  DEFAULT_SUPPORT_SPEC_MODS,
  SUPPORT_BOSS_SLOW_PCT,
  computeCappedSupportShieldGrant,
  computeScaledAuraRadius,
  type SupportSpecMods,
} from './supportTeamBus';

export const MSCAPETANK_CONFIG = Object.freeze({
  // Hex Shield [E] — Tall & Wide, 360° rotatable toward mouse cursor
  wallDuration: 4.5,
  wallOffsetDist: 82,
  wallHalfLength: 96, // 192px total height/span
  wallThickness: 28,
  wallAllyShieldPct: 0.14,

  // Tactical Sidearm Pistol (Normal mode basic attack)
  pistolSpeed: 1080,
  pistolRangePx: 430, // ~8.6m short-range tactical pistol
  pistolDamageScale: 0.82,
  pistol3DamageScale: 1.24,
  pistolLife: 0.48,

  // Siege Tank Mode [Q] — Grounded, +60% vision, 360° open-hatch turret, direct-fire cannon
  tankDurationBase: 10.0,
  tankDurationLv5: 10.0,
  tankCooldownBase: 11.0,
  tankCooldownExploded: 15.0,
  tankEarlyEjectCdFactor: 1.0,
  tankMinArmorToDeployPct: 0.25, // need >=25% armor to deploy Q cleanly
  tankArmorRegenPerSecPct: 0.085, // ~8.5%/sec in normal mode
  tankArmorRegenDelayAfterHit: 1.4,
  tankArmorRegenLockAfterExplode: 3.5,
  tankHeavyDamageThreshold: 0.35, // <=35% = Heavy Damage (degraded + HP bleed)
  tankExplosionCountdown: 2.5, // 2.5s countdown at 0% armor before catastrophic detonation
  tankExplosionSelfDamagePct: 0.28,
  tankExplosionEnemyDamageScale: 2.25,
  tankBonusArmor: 55,
  tankBonusMagicArmor: 35,
  tankVisionMult: 1.6, // +60% expanded vision!
  tankOpeningShieldPct: 0.18,
  tankOpeningShieldLv5Pct: 0.22,
  tankGuardianRedirectRatio: 0.3,
  tankLv4ExtraMitigation: 0.1,
  tankGuardianRangePx: 440,
  tankShockwaveECd: 4.5,
  tankShockwaveRadiusPx: 290,
  tankShockwaveDamageScale: 1.4,
  tankShockwaveShieldPct: 0.1,
  tankMoveSpeedNormal: 0.56,
  tankMoveSpeedDamaged: 0.44,
  tankMoveSpeedCritical: 0.34,
  tankCannonCdMultDamaged: 1.4,

  // Straight-Line Direct-Fire Heavy Cannon (muzzle-exact, reload cadence, aim stabilization)
  cannonSpeed: 1580,
  cannonMaxRangePx: 1080,
  cannonLife: 0.82,
  cannonSplashRadiusPx: 162,
  cannonDamageScale: 2.82, // +20% direct-fire damage (was 2.35)
  cannonPostureMultBase: 2.15, // Enhanced shield & guard break per shot
  cannonPostureMultLv3: 2.65,
  cannonReloadBase: 0.95,
  cannonBarrelLength: 128,
  turretPivotOffsetY: 62, // matches low-profile hull top + turret ring
  cannonSpreadMinDeg: 0.5,
  cannonSpreadMaxDeg: 8.5,
  cannonFocusTimeSec: 0.95,
  cannonMoveSpreadPenalty: 0.55,
  cannonShotKickSpread: 0.85,
});

export type MsCapetankIntegrityState = 'normal' | 'damaged' | 'critical';

export interface MsCapetankPistolBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  startX: number;
  startY: number;
  angle: number;
  isFinisher: boolean;
  life: number;
  hitIds: Set<number>;
}

export interface MsCapetankShell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  life: number;
  exploded: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface MsCapetankWallState {
  active: boolean;
  x: number;
  y: number;
  angle: number; // normal direction pointing away from commander toward cursor
  timer: number;
  maxTimer: number;
  blockedShots: number;
  hitFlash: number;
}

export interface MsCapetankSmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  isSpark: boolean;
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
  ownerMaxHp: number;
  ownerFacing: 1 | -1;
  groundY: number;
  getGroundYAt?: (x: number) => number;
  mouseWorld?: { x: number; y: number } | null;
  heroLevel: number;
  baseAtk: number;
  damageMult: number;
  supportMods?: SupportSpecMods;
  enemies: MsCapetankEnemyTarget[];
  allies: MsCapetankAllyTarget[];
  dealExplosionDamage: (enemyId: number, rawDmg: number, heavy: boolean, kbX: number, postureMult: number) => void;
  dealPistolDamage?: (enemyId: number, rawDmg: number, heavy: boolean, kbX: number) => void;
  damageOwnerSelf?: (amount: number, label: string) => void;
  shieldAlly: (allyId: string, nextShield: number, added: number) => void;
  addOwnerEnergy: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  addShake: (amount: number) => void;
  playExplosionSfx?: () => void;
  playPistolSfx?: () => void;
  playEjectSfx?: () => void;
  onTankEjected?: (reason: 'manual' | 'expired' | 'exploded') => void;
}

export interface TankDamageFilterResult {
  hpDamage: number;
  armorAbsorbed: number;
  blockedCrit: boolean;
  blockedStun: boolean;
  integrity: MsCapetankIntegrityState;
  enteredCritical: boolean;
}

export class MsCapetankController {
  readonly layer = new Container();
  private readonly gfx = new Graphics();

  tankModeTimer = 0;
  tankModeMaxTimer: number = MSCAPETANK_CONFIG.tankDurationBase;
  tankCooldown = 0;
  tankMaxCooldown: number = MSCAPETANK_CONFIG.tankCooldownBase;

  tankArmor = MSCAPETANK_CONFIG.tankDurationBase * 20; // synced to ownerMaxHp on first update/deploy
  tankMaxArmor = MSCAPETANK_CONFIG.tankDurationBase * 20;
  tankArmorRegenDelay = 0;
  overloadTimer = 0; // counts down from 2.5s to 0 -> catastrophic explosion!
  wasExplodedLock = false;

  turretAngle = 0; // full 360° (-PI..PI) independent of hull facing!
  aimAngle = 0; // normal mode pistol + E shield aim angle
  aimTargetWorld: { x: number; y: number } | null = null;
  hatchOpen = 0; // 0..1 smooth hatch reveal
  recoil = 0; // 0..1 barrel kickback
  treadPhase = 0;
  lastOwnerX = 0;
  hasLastOwnerX = false;
  lastOwnerVx = 0;
  hullPitch = 0;
  hullPitchVel = 0;
  damageHitFlash = 0;
  reloadTimer = 0;
  reloadMaxTimer: number = MSCAPETANK_CONFIG.cannonReloadBase;
  aimFocus = 1; // 0 = wide rushed spread, 1 = fully stabilized pinpoint
  lastTurretAngle = 0;

  shieldChargeStacks = 0;
  wall: MsCapetankWallState = {
    active: false,
    x: 0,
    y: 0,
    angle: 0,
    timer: 0,
    maxTimer: MSCAPETANK_CONFIG.wallDuration,
    blockedShots: 0,
    hitFlash: 0,
  };
  pistolBullets: MsCapetankPistolBullet[] = [];
  shells: MsCapetankShell[] = [];
  private smoke: MsCapetankSmokeParticle[] = [];
  private smokeAcc = 0;
  private linkTargetPos: { x: number; y: number } | null = null;
  totalDamageAbsorbedForAllies = 0;

  constructor() {
    this.layer.addChild(this.gfx);
  }

  reset(ownerMaxHp = 290): void {
    this.tankModeTimer = 0;
    this.tankModeMaxTimer = MSCAPETANK_CONFIG.tankDurationBase;
    this.tankCooldown = 0;
    this.tankMaxCooldown = MSCAPETANK_CONFIG.tankCooldownBase;
    this.tankMaxArmor = Math.max(220, Math.round(ownerMaxHp * 0.95));
    this.tankArmor = this.tankMaxArmor;
    this.tankArmorRegenDelay = 0;
    this.overloadTimer = 0;
    this.wasExplodedLock = false;
    this.turretAngle = 0;
    this.aimAngle = 0;
    this.aimTargetWorld = null;
    this.hatchOpen = 0;
    this.recoil = 0;
    this.treadPhase = 0;
    this.hasLastOwnerX = false;
    this.lastOwnerVx = 0;
    this.hullPitch = 0;
    this.hullPitchVel = 0;
    this.damageHitFlash = 0;
    this.reloadTimer = 0;
    this.reloadMaxTimer = MSCAPETANK_CONFIG.cannonReloadBase;
    this.aimFocus = 1;
    this.lastTurretAngle = 0;
    this.shieldChargeStacks = 0;
    this.wall.active = false;
    this.wall.timer = 0;
    this.wall.blockedShots = 0;
    this.wall.hitFlash = 0;
    this.pistolBullets = [];
    this.shells = [];
    this.smoke = [];
    this.smokeAcc = 0;
    this.linkTargetPos = null;
    this.totalDamageAbsorbedForAllies = 0;
    this.gfx.clear();
  }

  syncMaxArmor(ownerMaxHp: number): void {
    const nextMax = Math.max(220, Math.round(ownerMaxHp * 0.95));
    if (nextMax !== this.tankMaxArmor && this.tankMaxArmor > 0) {
      const ratio = Math.max(0, Math.min(1, this.tankArmor / this.tankMaxArmor));
      this.tankMaxArmor = nextMax;
      this.tankArmor = Math.min(nextMax, Math.round(nextMax * ratio));
    } else if (this.tankMaxArmor <= 0) {
      this.tankMaxArmor = nextMax;
      this.tankArmor = nextMax;
    }
  }

  isTankModeActive(): boolean {
    return this.tankModeTimer > 0;
  }

  getArmorRatio(): number {
    if (this.tankMaxArmor <= 0) return 0;
    return Math.max(0, Math.min(1, this.tankArmor / this.tankMaxArmor));
  }

  getIntegrityState(): MsCapetankIntegrityState {
    const ratio = this.getArmorRatio();
    if (ratio <= 0 || this.overloadTimer > 0) return 'critical';
    if (ratio <= MSCAPETANK_CONFIG.tankHeavyDamageThreshold) return 'damaged';
    return 'normal';
  }

  canActivateTankQ(): { ok: boolean; reason?: 'cooldown' | 'low_armor' | 'active' } {
    if (this.isTankModeActive()) return { ok: false, reason: 'active' };
    if (this.tankCooldown > 0) return { ok: false, reason: 'cooldown' };
    if (this.getArmorRatio() < MSCAPETANK_CONFIG.tankMinArmorToDeployPct) {
      return { ok: false, reason: 'low_armor' };
    }
    return { ok: true };
  }

  getTankBonusArmor(): number {
    if (!this.isTankModeActive()) return 0;
    const state = this.getIntegrityState();
    return state === 'normal'
      ? MSCAPETANK_CONFIG.tankBonusArmor
      : state === 'damaged'
      ? Math.round(MSCAPETANK_CONFIG.tankBonusArmor * 0.5)
      : 0;
  }

  getTankBonusMagicArmor(): number {
    if (!this.isTankModeActive()) return 0;
    return this.getIntegrityState() === 'critical'
      ? 0
      : MSCAPETANK_CONFIG.tankBonusMagicArmor;
  }

  getMoveSpeedMult(): number {
    if (!this.isTankModeActive()) return 1.0;
    const st = this.getIntegrityState();
    if (st === 'critical') return MSCAPETANK_CONFIG.tankMoveSpeedCritical;
    if (st === 'damaged') return MSCAPETANK_CONFIG.tankMoveSpeedDamaged;
    return MSCAPETANK_CONFIG.tankMoveSpeedNormal;
  }

  getCannonCooldownMult(): number {
    if (!this.isTankModeActive()) return 1.0;
    return this.getIntegrityState() === 'normal' ? 1.0 : MSCAPETANK_CONFIG.tankCannonCdMultDamaged;
  }

  getVisionMult(): number {
    return this.isTankModeActive() ? MSCAPETANK_CONFIG.tankVisionMult : 1.0;
  }

  getGuardianMitigationPct(heroLevel: number, supportMods: SupportSpecMods = DEFAULT_SUPPORT_SPEC_MODS): number {
    return (heroLevel >= 4 ? MSCAPETANK_CONFIG.tankLv4ExtraMitigation : 0) + (supportMods.guardianMitigationPct ?? 0);
  }

  getCannonReloadRatio(): number {
    if (this.reloadMaxTimer <= 0 || this.reloadTimer <= 0) return 1;
    return Math.max(0, Math.min(1, 1 - this.reloadTimer / this.reloadMaxTimer));
  }

  getAimSpreadRad(): number {
    const deg =
      MSCAPETANK_CONFIG.cannonSpreadMinDeg +
      (1 - this.aimFocus) * (MSCAPETANK_CONFIG.cannonSpreadMaxDeg - MSCAPETANK_CONFIG.cannonSpreadMinDeg);
    return (deg * Math.PI) / 180;
  }

  getMuzzleWorldPos(ownerX: number, ownerY: number, angle = this.turretAngle): { x: number; y: number } {
    const pivotY = ownerY - MSCAPETANK_CONFIG.turretPivotOffsetY;
    return {
      x: ownerX + Math.cos(angle) * MSCAPETANK_CONFIG.cannonBarrelLength,
      y: pivotY + Math.sin(angle) * MSCAPETANK_CONFIG.cannonBarrelLength,
    };
  }

  updateAimFromCursor(ownerX: number, ownerY: number, ownerFacing: 1 | -1, mouseWorld?: { x: number; y: number } | null): void {
    const pivotY = this.isTankModeActive() ? ownerY - MSCAPETANK_CONFIG.turretPivotOffsetY : ownerY - 58;
    if (mouseWorld && Number.isFinite(mouseWorld.x) && Number.isFinite(mouseWorld.y)) {
      const dx = mouseWorld.x - ownerX;
      const dy = mouseWorld.y - pivotY;
      if (Math.hypot(dx, dy) > 8) {
        const rawAngle = Math.atan2(dy, dx);
        this.aimAngle = rawAngle;
        this.turretAngle = rawAngle; // Full 360° including backwards!
      }
      this.aimTargetWorld = { x: mouseWorld.x, y: mouseWorld.y };
    } else {
      const fallback = ownerFacing === 1 ? 0 : Math.PI;
      this.aimAngle = fallback;
      this.turretAngle = ownerFacing === 1 ? -0.06 : Math.PI + 0.06;
      this.aimTargetWorld = null;
    }
  }

  /**
   * Computes exact straight-line direct-fire cannon trajectory emitted from the
   * true rotated barrel tip, keeping barrel angle, sightline, and shell 1:1.
   */
  solveDirectShot(
    ownerX: number,
    ownerY: number,
    facing: 1 | -1,
    targetWorld: { x: number; y: number } | null,
    spreadRadOffset = 0
  ): {
    vx: number;
    vy: number;
    muzzleX: number;
    muzzleY: number;
    targetX: number;
    targetY: number;
    flightTime: number;
    launchAngle: number;
  } {
    const pivotY = ownerY - MSCAPETANK_CONFIG.turretPivotOffsetY;
    let aimAngle = facing === 1 ? -0.04 : Math.PI + 0.04;
    if (targetWorld && Number.isFinite(targetWorld.x) && Number.isFinite(targetWorld.y)) {
      const dx = targetWorld.x - ownerX;
      const dy = targetWorld.y - pivotY;
      if (Math.hypot(dx, dy) > 8) aimAngle = Math.atan2(dy, dx);
    }
    const launchAngle = aimAngle + spreadRadOffset;
    const muzzle = this.getMuzzleWorldPos(ownerX, ownerY, launchAngle);
    const speed = MSCAPETANK_CONFIG.cannonSpeed;
    const vx = Math.cos(launchAngle) * speed;
    const vy = Math.sin(launchAngle) * speed;
    const maxR = MSCAPETANK_CONFIG.cannonMaxRangePx;
    const dist = targetWorld
      ? Math.min(maxR, Math.max(120, Math.hypot(targetWorld.x - muzzle.x, targetWorld.y - muzzle.y)))
      : maxR * 0.65;
    return {
      vx,
      vy,
      muzzleX: muzzle.x,
      muzzleY: muzzle.y,
      targetX: muzzle.x + Math.cos(launchAngle) * dist,
      targetY: muzzle.y + Math.sin(launchAngle) * dist,
      flightTime: MSCAPETANK_CONFIG.cannonLife,
      launchAngle,
    };
  }

  /**
   * Filters incoming damage while inside Tank Mode:
   * - Normal (>35% armor): 100% physical HP immunity, stun immunity, CRIT immunity!
   * - Damaged (1..35% armor): heavy damage state, degraded performance, partial HP bleed.
   * - Critical (0% armor): overload countdown ticking, full HP bleed risk.
   */
  filterIncomingTankDamage(
    rawDmg: number,
    isPhysical: boolean,
    isCrit: boolean,
    cb?: Pick<MsCapetankCallbacks, 'ownerX' | 'ownerY' | 'spawnFloatingText' | 'addShake'>
  ): TankDamageFilterResult {
    if (!this.isTankModeActive() || rawDmg <= 0) {
      return {
        hpDamage: rawDmg,
        armorAbsorbed: 0,
        blockedCrit: false,
        blockedStun: false,
        integrity: this.getIntegrityState(),
        enteredCritical: false,
      };
    }

    const prevState = this.getIntegrityState();
    const blockedCrit = isCrit && prevState !== 'critical';
    const blockedStun = prevState !== 'critical';
    const effectiveDmg = blockedCrit ? Math.round(rawDmg * 0.72) : rawDmg;

    let armorAbsorbed = 0;
    let hpDamage: number;

    if (prevState === 'normal') {
      if (isPhysical) {
        // 100% physical damage blocked from HP while hull armor is intact!
        armorAbsorbed = Math.max(1, Math.round(effectiveDmg * 0.72));
        this.tankArmor = Math.max(0, this.tankArmor - armorAbsorbed);
        hpDamage = 0;
      } else {
        // Magic / Boss true-like hits drain armor and chip 35% through so SS remains fair
        armorAbsorbed = Math.max(1, Math.round(effectiveDmg * 0.65));
        this.tankArmor = Math.max(0, this.tankArmor - armorAbsorbed);
        hpDamage = Math.max(1, Math.round(effectiveDmg * 0.35));
      }
    } else if (prevState === 'damaged') {
      // Heavy damage state: armor failing, 35% physical / 60% magic leaks to HP!
      const bleedRatio = isPhysical ? 0.35 : 0.6;
      armorAbsorbed = Math.max(1, Math.round(effectiveDmg * (1 - bleedRatio)));
      this.tankArmor = Math.max(0, this.tankArmor - armorAbsorbed);
      hpDamage = Math.max(1, Math.round(effectiveDmg * bleedRatio));
    } else {
      // Critical (0% armor): countdown active, full damage hits HP
      hpDamage = effectiveDmg;
    }

    this.tankArmorRegenDelay = MSCAPETANK_CONFIG.tankArmorRegenDelayAfterHit;
    this.damageHitFlash = 1;

    let enteredCritical = false;
    if (this.tankArmor <= 0 && this.overloadTimer <= 0) {
      this.overloadTimer = MSCAPETANK_CONFIG.tankExplosionCountdown;
      enteredCritical = true;
      cb?.spawnFloatingText(cb.ownerX, cb.ownerY - 148, '⚠ GIÁP VỠ! [R] THOÁT XE NGAY!', 0xef4444, 18);
      cb?.addShake(11);
    } else if (blockedCrit) {
      cb?.spawnFloatingText(cb.ownerX, cb.ownerY - 134, 'MIỄN CRIT', 0x38bdf8, 13);
    } else if (hpDamage === 0 && armorAbsorbed > 0) {
      cb?.spawnFloatingText(cb.ownerX, cb.ownerY - 122, `GIÁP -${armorAbsorbed}`, 0x7dd3fc, 13);
    }

    return {
      hpDamage,
      armorAbsorbed,
      blockedCrit,
      blockedStun,
      integrity: this.getIntegrityState(),
      enteredCritical,
    };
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

  firePistolBasic(
    originX: number,
    originY: number,
    facing: 1 | -1,
    isFinisher: boolean,
    mouseWorld?: { x: number; y: number } | null
  ): void {
    const pivotY = originY - 58;
    let angle = facing === 1 ? 0 : Math.PI;
    if (mouseWorld && Number.isFinite(mouseWorld.x) && Number.isFinite(mouseWorld.y)) {
      const dx = mouseWorld.x - originX;
      const dy = mouseWorld.y - pivotY;
      if (Math.hypot(dx, dy) > 6) angle = Math.atan2(dy, dx);
    }
    this.aimAngle = angle;
    const muzzleDist = 38;
    const mx = originX + Math.cos(angle) * muzzleDist;
    const my = pivotY + Math.sin(angle) * muzzleDist;
    this.pistolBullets.push({
      x: mx,
      y: my,
      vx: Math.cos(angle) * MSCAPETANK_CONFIG.pistolSpeed,
      vy: Math.sin(angle) * MSCAPETANK_CONFIG.pistolSpeed,
      startX: mx,
      startY: my,
      angle,
      isFinisher,
      life: MSCAPETANK_CONFIG.pistolLife,
      hitIds: new Set<number>(),
    });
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

    // Commander Form [E]: Tall & Wide Hex-Barrier Wall rotating 360° toward cursor
    this.updateAimFromCursor(cb.ownerX, cb.ownerY, cb.ownerFacing, cb.mouseWorld);
    const dur = MSCAPETANK_CONFIG.wallDuration * (cb.heroLevel >= 2 ? 1.18 : 1);
    const angle = this.aimAngle;
    const pivotY = cb.ownerY - 62;
    this.wall = {
      active: true,
      x: cb.ownerX + Math.cos(angle) * MSCAPETANK_CONFIG.wallOffsetDist,
      y: pivotY + Math.sin(angle) * MSCAPETANK_CONFIG.wallOffsetDist,
      angle,
      timer: dur,
      maxTimer: dur,
      blockedShots: 0,
      hitFlash: 1,
    };

    const auraR = computeScaledAuraRadius(340, mods.auraRadiusPct);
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
    cb.spawnAuraRing(this.wall.x, this.wall.y, 0x38bdf8, 125);
  }

  activateTankModeQ(cb: MsCapetankCallbacks, cooldownMult = 1): boolean {
    this.syncMaxArmor(cb.ownerMaxHp);
    const gate = this.canActivateTankQ();
    if (!gate.ok) {
      if (gate.reason === 'low_armor') {
        cb.spawnFloatingText(cb.ownerX, cb.ownerY - 118, 'GIÁP XE < 25% — ĐANG HỒI!', 0xf59e0b, 15);
      } else if (gate.reason === 'cooldown') {
        cb.spawnFloatingText(cb.ownerX, cb.ownerY - 118, `XE TĂNG HỒI ${this.tankCooldown.toFixed(1)}s`, 0x94a3b8, 15);
      }
      return false;
    }

    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
    const dur = cb.heroLevel >= 5 ? MSCAPETANK_CONFIG.tankDurationLv5 : MSCAPETANK_CONFIG.tankDurationBase;
    this.tankModeTimer = dur;
    this.tankModeMaxTimer = dur;
    this.overloadTimer = 0;
    this.wasExplodedLock = false;
    this.hatchOpen = 0.2;
    this.wall.active = false;
    this.tankCooldown = 0;
    this.tankMaxCooldown = MSCAPETANK_CONFIG.tankCooldownBase * cooldownMult;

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
      if (grant.added > 0) cb.shieldAlly(ally.id, grant.nextShield, grant.added);
    }

    // Heavy deployment radial shockwave
    const slamDmg = Math.max(1, Math.round(cb.baseAtk * 1.25 * cb.damageMult));
    for (const en of cb.enemies) {
      if (en.hp <= 0 || en.state === 'death' || Math.abs(en.x - cb.ownerX) > 240) continue;
      const dir: 1 | -1 = en.x >= cb.ownerX ? 1 : -1;
      cb.dealExplosionDamage(en.id, slamDmg, true, en.isBoss ? dir * 100 : dir * 340, 1.35);
    }

    cb.spawnAuraRing(cb.ownerX, cb.ownerY - 56, 0xf59e0b, 240);
    cb.spawnAuraRing(cb.ownerX, cb.ownerY - 56, 0x38bdf8, 175);
    cb.addShake(16);
    cb.playExplosionSfx?.();
    return true;
  }

  ejectTank(
    cb: MsCapetankCallbacks,
    reason: 'manual' | 'expired' | 'exploded',
    cooldownMult = 1
  ): boolean {
    if (!this.isTankModeActive() && reason === 'manual') return false;

    const armorRatio = this.getArmorRatio();
    this.tankModeTimer = 0;
    this.overloadTimer = 0;
    this.hatchOpen = 0;
    this.linkTargetPos = null;

    if (reason === 'exploded') {
      this.tankArmor = 0;
      this.wasExplodedLock = true;
      this.tankArmorRegenDelay = MSCAPETANK_CONFIG.tankArmorRegenLockAfterExplode;
      const cd = MSCAPETANK_CONFIG.tankCooldownExploded * cooldownMult;
      this.tankCooldown = cd;
      this.tankMaxCooldown = cd;

      const blastDmg = Math.max(
        1,
        Math.round(cb.baseAtk * MSCAPETANK_CONFIG.tankExplosionEnemyDamageScale * cb.damageMult)
      );
      for (const en of cb.enemies) {
        if (en.hp <= 0 || en.state === 'death' || Math.abs(en.x - cb.ownerX) > 280) continue;
        const dir: 1 | -1 = en.x >= cb.ownerX ? 1 : -1;
        cb.dealExplosionDamage(en.id, blastDmg, true, en.isBoss ? dir * 140 : dir * 420, 1.6);
      }

      const selfDmg = Math.max(1, Math.round(cb.ownerMaxHp * MSCAPETANK_CONFIG.tankExplosionSelfDamagePct));
      cb.damageOwnerSelf?.(selfDmg, 'XE TĂNG PHÁT NỔ!');
      cb.spawnAuraRing(cb.ownerX, cb.ownerY - 54, 0xef4444, 300);
      cb.spawnAuraRing(cb.ownerX, cb.ownerY - 54, 0xfbbf24, 210);
      cb.spawnFloatingText(cb.ownerX, cb.ownerY - 140, `NỔ XE! -${selfDmg} HP`, 0xef4444, 22);
      cb.addShake(24);
      cb.playExplosionSfx?.();
    } else if (reason === 'manual') {
      // [R] eject preserves remaining armor; fixed 11s post-tank cooldown starts after tank disappears
      const cd = MSCAPETANK_CONFIG.tankCooldownBase * cooldownMult;
      this.tankCooldown = cd;
      this.tankMaxCooldown = cd;
      this.tankArmorRegenDelay = 1.0;
      cb.spawnAuraRing(cb.ownerX, cb.ownerY - 56, 0x38bdf8, 120);
      cb.spawnFloatingText(cb.ownerX, cb.ownerY - 122, `R: THOÁT XE (HỒI ${cd.toFixed(0)}s)`, 0x7dd3fc, 16);
      cb.playEjectSfx?.();
    } else {
      const cd = MSCAPETANK_CONFIG.tankCooldownBase * cooldownMult;
      this.tankCooldown = cd;
      this.tankMaxCooldown = cd;
      this.tankArmorRegenDelay = 0.8;
      cb.spawnAuraRing(cb.ownerX, cb.ownerY - 56, 0x38bdf8, 110);
      cb.playEjectSfx?.();
    }

    cb.onTankEjected?.(reason);
    return true;
  }

  fireTankCannon(
    originX: number,
    originY: number,
    facing: 1 | -1,
    _groundY: number,
    targetWorld: { x: number; y: number } | null,
    reloadDuration: number = MSCAPETANK_CONFIG.cannonReloadBase
  ): void {
    const maxSpread = this.getAimSpreadRad();
    const spreadOffset = (Math.random() * 2 - 1) * maxSpread;
    const cleanShot = this.solveDirectShot(originX, originY, facing, targetWorld, 0);
    const firedShot = this.solveDirectShot(originX, originY, facing, targetWorld, spreadOffset);
    this.turretAngle = cleanShot.launchAngle;
    this.recoil = 1.0;
    this.reloadMaxTimer = Math.max(0.25, reloadDuration);
    this.reloadTimer = this.reloadMaxTimer;
    // Hull rocks back realistically on main cannon fire!
    this.hullPitchVel -= Math.cos(cleanShot.launchAngle) * 2.15;
    // Firing disrupts stabilization until the crew steadies aim again
    this.aimFocus = Math.max(0, this.aimFocus - MSCAPETANK_CONFIG.cannonShotKickSpread);

    this.shells.push({
      x: cleanShot.muzzleX,
      y: cleanShot.muzzleY,
      vx: firedShot.vx,
      vy: firedShot.vy,
      startX: cleanShot.muzzleX,
      startY: cleanShot.muzzleY,
      targetX: firedShot.targetX,
      targetY: firedShot.targetY,
      facing: firedShot.vx >= 0 ? 1 : -1,
      life: firedShot.flightTime,
      exploded: false,
      trail: [{ x: cleanShot.muzzleX, y: cleanShot.muzzleY }],
    });
  }

  /**
   * Oriented line-segment collision against the giant rotated Hex Shield [E].
   * Blocks straight, angled, and overhead falling projectiles!
   */
  tryBlockEnemyProjectile(projX: number, projY: number, heroLevel: number, addEnergy?: (n: number) => void): boolean {
    if (!this.wall.active) return false;
    const tx = -Math.sin(this.wall.angle);
    const ty = Math.cos(this.wall.angle);
    const halfLen = MSCAPETANK_CONFIG.wallHalfLength;
    const ax = this.wall.x - tx * halfLen;
    const ay = this.wall.y - ty * halfLen;
    const bx = this.wall.x + tx * halfLen;
    const by = this.wall.y + ty * halfLen;
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((projX - ax) * abx + (projY - ay) * aby) / abLenSq));
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    const dist = Math.hypot(projX - cx, projY - cy);
    if (dist <= MSCAPETANK_CONFIG.wallThickness) {
      this.wall.blockedShots++;
      this.wall.hitFlash = 1;
      if (heroLevel >= 2 && addEnergy) addEnergy(2.0);
      return true;
    }
    return false;
  }

  update(dt: number, clock: number, cb: MsCapetankCallbacks, draw = true): void {
    const mods = cb.supportMods ?? DEFAULT_SUPPORT_SPEC_MODS;
    this.syncMaxArmor(cb.ownerMaxHp);

    // Track horizontal motion for animated treads & spring-damped hull suspension pitch
    const safeDt = Math.max(0.001, dt);
    const vxEst = this.hasLastOwnerX ? (cb.ownerX - this.lastOwnerX) / safeDt : 0;
    const axEst = (vxEst - this.lastOwnerVx) / safeDt;
    if (this.hasLastOwnerX) {
      this.treadPhase += (cb.ownerX - this.lastOwnerX) * 0.14;
      // Gentle nose-up on acceleration, nose-down on braking
      this.hullPitchVel += Math.max(-2.2, Math.min(2.2, axEst * -0.00055));
    }
    this.lastOwnerX = cb.ownerX;
    this.lastOwnerVx = vxEst;
    this.hasLastOwnerX = true;

    // Critically damped suspension spring for weighty 60 FPS tank pitch
    const springK = 52;
    const dampC = 11.5;
    this.hullPitchVel += (-springK * this.hullPitch - dampC * this.hullPitchVel) * dt;
    this.hullPitch = Math.max(-0.085, Math.min(0.085, this.hullPitch + this.hullPitchVel * dt));

    this.recoil = Math.max(0, this.recoil - dt * 4.2);
    if (this.reloadTimer > 0) this.reloadTimer = Math.max(0, this.reloadTimer - dt);
    this.damageHitFlash = Math.max(0, this.damageHitFlash - dt * 4.0);
    if (this.tankCooldown > 0) this.tankCooldown = Math.max(0, this.tankCooldown - dt);

    // Continuously aim turret / pistol / shield toward live mouse cursor
    this.updateAimFromCursor(cb.ownerX, cb.ownerY, cb.ownerFacing, cb.mouseWorld);

    // Aim stabilization timer: steady aiming tightens spread, moving or swinging turret widens it
    const turretDelta = Math.abs(Math.atan2(
      Math.sin(this.turretAngle - this.lastTurretAngle),
      Math.cos(this.turretAngle - this.lastTurretAngle)
    ));
    this.lastTurretAngle = this.turretAngle;
    const movingFast = Math.abs(vxEst) > 30;
    const turningFast = turretDelta / safeDt > 2.4;
    if (movingFast || turningFast) {
      this.aimFocus = Math.max(
        0,
        this.aimFocus - dt * (movingFast ? MSCAPETANK_CONFIG.cannonMoveSpreadPenalty : 0.35)
      );
    } else {
      this.aimFocus = Math.min(1, this.aimFocus + dt / MSCAPETANK_CONFIG.cannonFocusTimeSec);
    }

    if (this.tankModeTimer > 0) {
      this.tankModeTimer = Math.max(0, this.tankModeTimer - dt);
      this.hatchOpen = Math.min(1, this.hatchOpen + dt * 3.8);

      const linkRange = computeScaledAuraRadius(MSCAPETANK_CONFIG.tankGuardianRangePx, mods.auraRadiusPct);
      const partner = cb.allies.find(
        (a) => a.alive && a.id !== 'owner' && Math.abs(a.x - cb.ownerX) <= linkRange
      );
      this.linkTargetPos = partner ? { x: partner.x, y: partner.y - 48 } : null;

      // Spawn smoke & sparks when heavily damaged or critical
      const integrity = this.getIntegrityState();
      if (integrity !== 'normal') {
        this.smokeAcc += dt * (integrity === 'critical' ? 22 : 10);
        while (this.smokeAcc >= 1) {
          this.smokeAcc -= 1;
          const isSpark = Math.random() < (integrity === 'critical' ? 0.52 : 0.25);
          this.smoke.push({
            x: cb.ownerX + (Math.random() - 0.5) * 68,
            y: cb.ownerY - 46 - Math.random() * 24,
            vx: (Math.random() - 0.5) * (isSpark ? 170 : 40),
            vy: isSpark ? -90 - Math.random() * 140 : -55 - Math.random() * 50,
            life: isSpark ? 0.35 : 0.85,
            maxLife: isSpark ? 0.35 : 0.85,
            radius: isSpark ? 2.8 : 7 + Math.random() * 8,
            isSpark,
          });
        }
      }

      // Critical overload countdown -> catastrophic detonation!
      if (this.overloadTimer > 0) {
        this.overloadTimer = Math.max(0, this.overloadTimer - dt);
        if (this.overloadTimer <= 0) {
          this.ejectTank(cb, 'exploded');
        }
      } else if (this.tankModeTimer <= 0) {
        this.ejectTank(cb, 'expired');
      }
    } else {
      this.hatchOpen = Math.max(0, this.hatchOpen - dt * 4.5);
      this.linkTargetPos = null;
      // Passive Tank Armor Regeneration visible while fighting in normal mode!
      if (this.tankArmorRegenDelay > 0) {
        this.tankArmorRegenDelay = Math.max(0, this.tankArmorRegenDelay - dt);
      } else if (this.tankArmor < this.tankMaxArmor) {
        this.tankArmor = Math.min(
          this.tankMaxArmor,
          this.tankArmor + this.tankMaxArmor * MSCAPETANK_CONFIG.tankArmorRegenPerSecPct * dt
        );
        if (this.getArmorRatio() >= MSCAPETANK_CONFIG.tankMinArmorToDeployPct) {
          this.wasExplodedLock = false;
        }
      }
    }

    // Update smoke/spark particles
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const p = this.smoke[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.isSpark) p.vy += 420 * dt;
      if (p.life <= 0) this.smoke.splice(i, 1);
    }

    // Update tall & wide rotatable Hex Shield [E]
    if (this.wall.active) {
      this.wall.timer = Math.max(0, this.wall.timer - dt);
      this.wall.hitFlash = Math.max(0, this.wall.hitFlash - dt * 3.5);
      const angle = this.aimAngle;
      const pivotY = cb.ownerY - 62;
      this.wall.angle = angle;
      this.wall.x = cb.ownerX + Math.cos(angle) * MSCAPETANK_CONFIG.wallOffsetDist;
      this.wall.y = pivotY + Math.sin(angle) * MSCAPETANK_CONFIG.wallOffsetDist;
      if (this.wall.timer <= 0) this.wall.active = false;
    }

    // Update Commander short-range pistol bullets
    for (let i = this.pistolBullets.length - 1; i >= 0; i--) {
      const b = this.pistolBullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const dist = Math.hypot(b.x - b.startX, b.y - b.startY);
      if (b.life <= 0 || dist >= MSCAPETANK_CONFIG.pistolRangePx) {
        this.pistolBullets.splice(i, 1);
        continue;
      }
      for (const en of cb.enemies) {
        if (en.hp <= 0 || en.state === 'death' || b.hitIds.has(en.id)) continue;
        if (Math.abs(en.x - b.x) <= 32 && Math.abs((en.y - 48) - b.y) <= 56) {
          b.hitIds.add(en.id);
          const scale = b.isFinisher ? MSCAPETANK_CONFIG.pistol3DamageScale : MSCAPETANK_CONFIG.pistolDamageScale;
          const rawDmg = Math.max(1, Math.round(cb.baseAtk * scale * cb.damageMult));
          const dir: 1 | -1 = b.vx >= 0 ? 1 : -1;
          if (cb.dealPistolDamage) {
            cb.dealPistolDamage(en.id, rawDmg, b.isFinisher, dir * (b.isFinisher ? 140 : 65));
          } else {
            cb.dealExplosionDamage(en.id, rawDmg, b.isFinisher, dir * (b.isFinisher ? 140 : 65), b.isFinisher ? 1.15 : 0.7);
          }
          if (b.isFinisher) this.onCapeBasicHit(cb);
          cb.addOwnerEnergy(b.isFinisher ? 10 : 7);
          b.life = 0;
          break;
        }
      }
    }

    // Update Straight-Line High-Velocity Explosive Siege Shells (zero gravity drop!)
    const lv3Posture = cb.heroLevel >= 3 ? MSCAPETANK_CONFIG.cannonPostureMultLv3 : MSCAPETANK_CONFIG.cannonPostureMultBase;
    const lv5DmgMult = cb.heroLevel >= 5 ? 1.22 : 1;
    const splashR = MSCAPETANK_CONFIG.cannonSplashRadiusPx * (cb.heroLevel >= 3 ? 1.18 : 1);

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 10) s.trail.shift();

      let hit = false;
      for (const en of cb.enemies) {
        if (en.hp <= 0 || en.state === 'death') continue;
        if (Math.abs(en.x - s.x) <= 44 && Math.abs((en.y - 48) - s.y) <= 66) {
          hit = true;
          break;
        }
      }
      const gy = cb.getGroundYAt ? cb.getGroundYAt(s.x) : cb.groundY;
      const dist = Math.hypot(s.x - s.startX, s.y - s.startY);
      if (hit || s.y >= gy - 4 || dist >= MSCAPETANK_CONFIG.cannonMaxRangePx || s.life <= 0) {
        const expY = Math.min(s.y, gy - 8);
        const rawDmg = Math.max(
          1,
          Math.round(cb.baseAtk * MSCAPETANK_CONFIG.cannonDamageScale * cb.damageMult * lv5DmgMult)
        );
        for (const en of cb.enemies) {
          if (en.hp <= 0 || en.state === 'death') continue;
          if (Math.hypot(en.x - s.x, (en.y - 48) - expY) <= splashR + 30) {
            cb.dealExplosionDamage(en.id, rawDmg, true, s.facing * (en.isBoss ? 140 : 340), lv3Posture);
          }
        }
        cb.spawnAuraRing(s.x, expY, 0xf59e0b, splashR);
        cb.spawnAuraRing(s.x, expY, 0xfef08a, splashR * 0.58);
        cb.addShake(14);
        cb.playExplosionSfx?.();
        this.shells.splice(i, 1);
      }
    }

    if (draw) {
      this.renderVfx(cb.ownerX, cb.ownerY, cb.ownerFacing, cb.groundY, clock);
    }
  }

  private renderVfx(ownerX: number, ownerY: number, ownerFacing: 1 | -1, groundY: number, clock: number): void {
    const g = this.gfx;
    g.clear();

    // 1. Tall & Wide 360° Rotatable Hex-Barrier Wall [E]
    if (this.wall.active) {
      const w = this.wall;
      const fade = Math.min(1, w.timer * 1.4);
      const nx = Math.cos(w.angle);
      const ny = Math.sin(w.angle);
      const tx = -ny;
      const ty = nx;
      const hl = MSCAPETANK_CONFIG.wallHalfLength;
      const bulge = 18;

      const pts = [
        w.x - tx * hl - nx * 6, w.y - ty * hl - ny * 6,
        w.x - tx * hl * 0.65 + nx * bulge, w.y - ty * hl * 0.65 + ny * bulge,
        w.x + nx * (bulge + 6), w.y + ny * (bulge + 6),
        w.x + tx * hl * 0.65 + nx * bulge, w.y + ty * hl * 0.65 + ny * bulge,
        w.x + tx * hl - nx * 6, w.y + ty * hl - ny * 6,
        w.x + tx * hl * 0.85 - nx * 12, w.y + ty * hl * 0.85 - ny * 12,
        w.x - tx * hl * 0.85 - nx * 12, w.y - ty * hl * 0.85 - ny * 12,
      ];
      g.poly(pts).fill({ color: 0x0ea5e9, alpha: (0.18 + w.hitFlash * 0.24) * fade });
      g.poly(pts).stroke({
        width: 3.2,
        color: w.hitFlash > 0.2 ? 0xfef08a : 0x7dd3fc,
        alpha: 0.9 * fade,
      });

      // Outer energy framing rails
      g.moveTo(w.x - tx * hl, w.y - ty * hl)
        .lineTo(w.x + tx * hl, w.y + ty * hl)
        .stroke({ width: 2.2, color: 0xf59e0b, alpha: 0.62 * fade });

      // 5 Hexagonal honeycomb cells along shield span
      for (let k = -2; k <= 2; k++) {
        const cx = w.x + tx * (k * 34) + nx * 6;
        const cy = w.y + ty * (k * 34) + ny * 6;
        const hexPts: number[] = [];
        for (let s = 0; s < 6; s++) {
          const ha = w.angle + (s * Math.PI) / 3;
          hexPts.push(cx + Math.cos(ha) * 14, cy + Math.sin(ha) * 14);
        }
        g.poly(hexPts).stroke({
          width: 1.6,
          color: w.hitFlash > 0.18 ? 0xfef08a : 0xf59e0b,
          alpha: (0.62 + w.hitFlash * 0.28) * fade,
        });
      }

      // Shield emitter tether beam from commander to shield center
      g.moveTo(ownerX, ownerY - 62)
        .lineTo(w.x - nx * 8, w.y - ny * 8)
        .stroke({ width: 1.8, color: 0x38bdf8, alpha: 0.34 * fade });
    }

    // 2. Tank Mode Straight-Line Muzzle Sightline, Aim-Dispersion Cone, Guardian Link & Critical Ring
    if (this.tankModeTimer > 0) {
      const pulse = 0.72 + Math.sin(clock * 6) * 0.18;
      const integrity = this.getIntegrityState();
      const ringCol = integrity === 'critical' ? 0xef4444 : integrity === 'damaged' ? 0xf59e0b : 0x38bdf8;

      g.ellipse(ownerX, ownerY - 4, 110, 16);
      g.fill({ color: ringCol, alpha: 0.1 * pulse });
      g.stroke({ width: 2.4, color: ringCol, alpha: 0.55 * pulse });

      // Exact straight-line laser sightline & converging aim-dispersion cone from true muzzle tip
      const shot = this.solveDirectShot(ownerX, ownerY, ownerFacing, this.aimTargetWorld, 0);
      const spread = this.getAimSpreadRad();
      const guideLen = Math.min(340, Math.hypot(shot.targetX - shot.muzzleX, shot.targetY - shot.muzzleY));
      const mx = shot.muzzleX;
      const my = shot.muzzleY;
      const endX = mx + Math.cos(shot.launchAngle) * guideLen;
      const endY = my + Math.sin(shot.launchAngle) * guideLen;
      const reloadReady = this.getCannonReloadRatio() >= 0.99;

      g.moveTo(mx, my).lineTo(endX, endY).stroke({
        width: reloadReady ? 1.8 : 1.2,
        color: this.aimFocus > 0.85 ? 0x7dd3fc : 0xfbbf24,
        alpha: reloadReady ? 0.36 : 0.18,
        cap: 'round',
      });
      // Outer converging dispersion rays showing current scatter width
      for (const side of [-1, 1]) {
        const ra = shot.launchAngle + side * spread;
        g.moveTo(mx, my)
          .lineTo(mx + Math.cos(ra) * guideLen, my + Math.sin(ra) * guideLen)
          .stroke({
            width: 1.2,
            color: this.aimFocus > 0.85 ? 0x38bdf8 : 0xf59e0b,
            alpha: 0.28,
            cap: 'round',
          });
      }
      // Subtle reload progress arc right around the muzzle tip when chambering next shell
      if (this.reloadTimer > 0) {
        const frac = this.getCannonReloadRatio();
        g.moveTo(mx, my - 12)
          .arc(mx, my, 12, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac)
          .stroke({ width: 2.6, color: 0xfef08a, alpha: 0.82 });
      }
      // Small crosshair dot at aimed point
      g.circle(shot.targetX, Math.min(groundY - 4, shot.targetY), 4 + (1 - this.aimFocus) * 14)
        .stroke({ width: 1.4, color: this.aimFocus > 0.85 ? 0x7dd3fc : 0xf59e0b, alpha: 0.42 });

      // Critical overload explosion warning ring!
      if (this.overloadTimer > 0) {
        const frac = this.overloadTimer / MSCAPETANK_CONFIG.tankExplosionCountdown;
        const warnPulse = 0.5 + 0.5 * Math.sin(clock * 22);
        g.circle(ownerX, ownerY - 62, 118 + warnPulse * 14)
          .stroke({ width: 4, color: 0xef4444, alpha: 0.65 + warnPulse * 0.3 });
        // Arc countdown shrinking toward 0
        const startA = -Math.PI * 0.5;
        g.moveTo(ownerX, ownerY - 62 - 108)
          .arc(ownerX, ownerY - 62, 108, startA, startA + Math.PI * 2 * frac)
          .stroke({ width: 5, color: 0xfef08a, alpha: 0.92 });
      }

      if (this.linkTargetPos) {
        const ax = ownerX;
        const ay = ownerY - 64;
        const bx = this.linkTargetPos.x;
        const by = this.linkTargetPos.y;
        g.moveTo(ax, ay).lineTo(bx, by).stroke({ width: 3.5, color: 0xf59e0b, alpha: 0.38 * pulse });
        g.moveTo(ax, ay).lineTo(bx, by).stroke({ width: 1.4, color: 0xfef08a, alpha: 0.8 * pulse });
        g.circle(bx, by, 20 + Math.sin(clock * 8) * 2.5).stroke({ width: 2, color: 0xfbbf24, alpha: 0.5 * pulse });
      }
    }

    // 3. Damage smoke & sparks
    for (const p of this.smoke) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.isSpark) {
        g.circle(p.x, p.y, p.radius).fill({ color: 0xfef08a, alpha: a });
      } else {
        g.circle(p.x, p.y, p.radius * (1.2 - a * 0.4)).fill({ color: 0x334155, alpha: a * 0.55 });
      }
    }

    // 4. Short-range Tactical Pistol tracers
    for (const b of this.pistolBullets) {
      const tx = b.x - Math.cos(b.angle) * (b.isFinisher ? 26 : 18);
      const ty = b.y - Math.sin(b.angle) * (b.isFinisher ? 26 : 18);
      g.moveTo(tx, ty).lineTo(b.x, b.y).stroke({
        width: b.isFinisher ? 5.2 : 3.6,
        color: b.isFinisher ? 0xf59e0b : 0x38bdf8,
        alpha: 0.82,
        cap: 'round',
      });
      g.circle(b.x, b.y, b.isFinisher ? 4.4 : 3.0).fill({ color: 0xfef08a, alpha: 0.98 });
    }

    // 5. Parabolic ("Rainbow") Artillery Shells + blazing trail
    for (const s of this.shells) {
      if (s.trail.length > 1) {
        for (let i = 1; i < s.trail.length; i++) {
          const prev = s.trail[i - 1];
          const cur = s.trail[i];
          const frac = i / s.trail.length;
          g.moveTo(prev.x, prev.y).lineTo(cur.x, cur.y).stroke({
            width: 3 + frac * 7,
            color: frac > 0.65 ? 0xfef08a : 0xf59e0b,
            alpha: frac * 0.68,
            cap: 'round',
          });
        }
      }
      const ang = Math.atan2(s.vy, s.vx);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const nx = -sa;
      const ny = ca;
      g.poly([
        s.x + ca * 14, s.y + sa * 14,
        s.x + nx * 6.5 - ca * 4, s.y + ny * 6.5 - sa * 4,
        s.x - ca * 10, s.y - sa * 10,
        s.x - nx * 6.5 - ca * 4, s.y - ny * 6.5 - sa * 4,
      ]).fill({ color: 0x1e293b, alpha: 0.98 }).stroke({ width: 2, color: 0xfbbf24, alpha: 0.96 });
      g.circle(s.x - ca * 10, s.y - sa * 10, 6).fill({ color: 0xfef08a, alpha: 0.92 });
    }
  }
}
