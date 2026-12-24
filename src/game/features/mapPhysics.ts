import { Container, Graphics } from 'pixi.js';

export type ActiveMapPhysicsKey =
  | 'crimson_moon'
  | 'sakura_ruins'
  | 'thunder_citadel'
  | 'obsidian_foundry'
  | 'astral_void_spire'
  | 'map6'
  | 'map7'
  | 'map8'
  | 'map9'
  | 'map10'
  | 'map11'
  | 'map12';

export const MAP_PHYSICS_CONFIG = Object.freeze({
  // Map 1: Đêm Trăng Đỏ — Blood Moon Frenzy (buffs BOTH normal mobs & Boss) + Hanging Oil Lanterns
  bloodMoonCycleSec: 22,
  bloodMoonWarningSec: 2,
  bloodMoonDurationSec: 8,
  bloodMoonEnemyDmgMult: 1.28,
  bloodMoonEnemyMoveMult: 1.2,
  bloodMoonEnemyAtkSpdMult: 1.22,
  bloodMoonPlayerHealMult: 0.85,
  bloodMoonDeflectPostureMult: 1.5,
  bloodMoonDeflectHealPct: 0.06,
  bloodMoonDeflectEnergyBonus: 12,
  lanternFireRadius: 130,
  lanternFireDurationSec: 4.5,
  lanternFireEnemyDpsRatio: 0.05,
  lanternFrenzySuppressSec: 4.0,
  lanternRespawnSec: 14.0,

  // Map 2: Rừng Anh Đào — Shifting Monsoon Wind + Elastic Bamboo
  windCycleSec: 12,
  windCalmSec: 4,
  windWarningSec: 2,
  windGroundPushPx: 115,
  windAirPushMult: 1.45,
  elasticBambooBounceVy: -660,

  // Map 3: Đỉnh Lôi Đài Cổ — Conductive Rain Puddles + Overload + Parryable Lightning
  puddleHalfWidth: 120,
  wetDurationSec: 3.0,
  wetFrictionDamping: 0.86,
  lightningCycleSec: 9.0,
  lightningWarningSec: 1.6,
  lightningHitHalfWidth: 135,
  lightningPlayerHpRatio: 0.1,
  overloadDurationSec: 4.5,
  overloadIncomingDmgMult: 1.25,
  overloadEnergyDrain: 14,
  lightningParryWindowSec: 0.28,
  lightningParryEnergyGain: 18,
  lightningParryEnemyHpRatio: 0.14,
  lightningParryBossHpRatio: 0.04,

  // Map 4: Hầm Lò Huyết Thiết — Lava Pits, Collapsing Steel Grates & Conveyor Belts
  lavaPitHalfWidth: 88,
  bridgeCollapseDelaySec: 1.8,
  bridgeBrokenDurationSec: 5.0,
  conveyorSpeedPx: 95,
  lavaPlayerHpRatio: 0.1,
  lavaBurnDurationSec: 3.0,
  lavaBurnDpsRatio: 0.025,
  lavaEnemyHpRatio: 0.22,
  lavaBossHpRatio: 0.07,
  lavaLaunchVy: -560,
  lavaBossLaunchVy: -220,

  // Map 6: Pháo Đài Băng Giá — Low-Friction Ice Slide + Chill Buildup
  iceFrictionDamping: 0.945,
  iceAccelRate: 6.5,
  iceKnockbackDamping: 0.982,
  chillIdleSpeedThreshold: 48,
  chillTriggerSec: 2.2,
  frostbiteDurationSec: 3.5,
  frostbiteMoveMult: 0.72,
  frostbiteAtkSpdMult: 0.85,

  // Map 7: Thung Lũng Hủy Diệt — Ash Geyser Cracks + Scorch Heal Cut
  geyserCycleSec: 8.5,
  geyserWarningSec: 1.5,
  geyserActiveSec: 2.2,
  geyserHalfWidth: 78,
  geyserPlayerHpRatio: 0.08,
  scorchDurationSec: 4.0,
  scorchHealMult: 0.65,
  scorchBurnDpsRatio: 0.02,
  geyserEnemyHpRatio: 0.14,
  geyserBossHpRatio: 0.04,
  geyserEnemyLaunchVy: -440,

  // Map 8: Điện Thờ Hư Vô — Alternating Heavy/Light Void Gravity + Rift Vortex
  gravityCycleSec: 16,
  heavyGravityMult: 1.45,
  heavyMoveMult: 0.88,
  lightGravityMult: 0.68,
  lightKnockbackMult: 1.35,
  vortexLeadSec: 3.5,
  vortexPullPx: 90,
  vortexRadius: 320,

  // Universal combat physics
  dominoMinSpeed: 180,
  dominoHitX: 54,
  dominoHitY: 76,
  dominoPairCooldownSec: 0.45,
  wallBounceMargin: 52,
  wallBounceMinSpeed: 220,
  wallBounceKeepRatio: 0.65,
  wallBounceVy: -260,
});

export interface MapPhysicsAlert {
  label: string;
  color: string;
  countdownSec?: number;
}

export interface PhysicsEnemyLike {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  killed: boolean;
  state: string;
  guardHp: number;
  electrifiedTimer?: number;
}

export interface DominoCollisionEvent {
  sourceId: number;
  victimId: number;
  damage: number;
  guardDamage: number;
  vx: number;
  vy: number;
  isBoss: boolean;
}

export interface WallBounceEvent {
  enemyId: number;
  x: number;
  y: number;
  bounceVx: number;
  bounceVy: number;
  bonusDamage: number;
}

export interface MapPhysicsPlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  maxHp: number;
  grounded: boolean;
  invincible: boolean;
  blocking: boolean;
  blockTime: number;
  facing: 1 | -1;
}

export interface MapPhysicsCallbacks {
  onDamagePlayer: (dmg: number, launchVy: number | null, label: string, color: number) => void;
  onDrainPlayerEnergy: (amount: number) => void;
  onGainPlayerEnergy: (amount: number, label: string) => void;
  onDamageEnemy: (
    enemyId: number,
    dmg: number,
    launchVy: number | null,
    guardDmg: number,
    label: string,
    color: number,
    electrifySec?: number
  ) => void;
  onFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void;
  onCameraShake?: (intensity: number) => void;
}

interface HangingLantern {
  id: number;
  x: number;
  y: number;
  intact: boolean;
  respawnTimer: number;
  fireTimer: number;
  fireTickAcc: number;
}

interface CollapsingBridge {
  id: number;
  x: number;
  halfWidth: number;
  state: 'intact' | 'cracked' | 'broken';
  strain: number;
  brokenTimer: number;
}

interface ConveyorBelt {
  x: number;
  halfWidth: number;
  pullDir: -1 | 1;
}

interface AshGeyser {
  x: number;
  phase: 'warning' | 'active';
  timer: number;
  hitPlayer: boolean;
  hitEnemyIds: Set<number>;
}

/**
 * Pure universal Domino / Bowling Knockback collision resolver.
 * Bosses obey hard-CC immunity (receive damage + guard break, never launched/stunned).
 */
export function resolveDominoCollisions(
  enemies: ReadonlyArray<PhysicsEnemyLike>,
  nowSec: number,
  pairCooldowns: Map<string, number>,
  baseDamage: number
): DominoCollisionEvent[] {
  const events: DominoCollisionEvent[] = [];
  for (const src of enemies) {
    if (src.killed || src.state === 'death' || src.isDummy) continue;
    const isThrown = src.state === 'knockback' || src.state === 'thrown';
    if (!isThrown || Math.abs(src.vx) < MAP_PHYSICS_CONFIG.dominoMinSpeed) continue;

    for (const victim of enemies) {
      if (victim.id === src.id || victim.killed || victim.state === 'death' || victim.isDummy) continue;
      const dx = Math.abs(src.x - victim.x);
      const dy = Math.abs(src.y - victim.y);
      if (dx > MAP_PHYSICS_CONFIG.dominoHitX || dy > MAP_PHYSICS_CONFIG.dominoHitY) continue;

      const key = src.id < victim.id ? `${src.id}:${victim.id}` : `${victim.id}:${src.id}`;
      const lastHit = pairCooldowns.get(key) ?? -999;
      if (nowSec - lastHit < MAP_PHYSICS_CONFIG.dominoPairCooldownSec) continue;
      pairCooldowns.set(key, nowSec);

      const dir = src.vx >= 0 ? 1 : -1;
      const impactScale = Math.min(1.6, Math.abs(src.vx) / 360);
      events.push({
        sourceId: src.id,
        victimId: victim.id,
        damage: Math.max(8, Math.round(baseDamage * (victim.isBoss ? 0.65 : 1.0) * impactScale)),
        guardDamage: victim.isBoss ? 22 : 30,
        vx: victim.isBoss ? dir * 80 : dir * Math.max(240, Math.abs(src.vx) * 0.72),
        vy: victim.isBoss ? 0 : -190,
        isBoss: victim.isBoss,
      });
    }
  }
  return events;
}

/**
 * Pure universal Arena Wall Bounce resolver for non-boss enemies slammed into either arena edge.
 */
export function resolveWallBounce(
  enemy: PhysicsEnemyLike,
  arenaLeft: number,
  arenaRight: number
): WallBounceEvent | null {
  if (enemy.isBoss || enemy.killed || enemy.isDummy) return null;
  if (enemy.state !== 'knockback' && enemy.state !== 'thrown') return null;

  const leftWall = arenaLeft + MAP_PHYSICS_CONFIG.wallBounceMargin;
  const rightWall = arenaRight - MAP_PHYSICS_CONFIG.wallBounceMargin;
  if (enemy.x <= leftWall && enemy.vx <= -MAP_PHYSICS_CONFIG.wallBounceMinSpeed) {
    return {
      enemyId: enemy.id,
      x: leftWall,
      y: enemy.y,
      bounceVx: Math.abs(enemy.vx) * MAP_PHYSICS_CONFIG.wallBounceKeepRatio,
      bounceVy: MAP_PHYSICS_CONFIG.wallBounceVy,
      bonusDamage: Math.max(14, Math.round(Math.abs(enemy.vx) * 0.08)),
    };
  }
  if (enemy.x >= rightWall && enemy.vx >= MAP_PHYSICS_CONFIG.wallBounceMinSpeed) {
    return {
      enemyId: enemy.id,
      x: rightWall,
      y: enemy.y,
      bounceVx: -Math.abs(enemy.vx) * MAP_PHYSICS_CONFIG.wallBounceKeepRatio,
      bounceVy: MAP_PHYSICS_CONFIG.wallBounceVy,
      bonusDamage: Math.max(14, Math.round(Math.abs(enemy.vx) * 0.08)),
    };
  }
  return null;
}

/**
 * Manages signature physics, player disadvantages, and counterplay props across Maps 1–8
 * (Map 5 astral_void_spire remains owned by VoidFloatingRockField + voidTowerHazard).
 */
export class MapPhysicsController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public mapKey: ActiveMapPhysicsKey | null = null;
  private groundY = 560;
  private arenaLeft = 0;
  private arenaRight = 5000;
  private centerX = 2500;
  private clock = 0;
  private burnTickAcc = 0;
  private secondary: MapPhysicsController | null = null;

  // Map 1: Blood Moon Frenzy + Oil Lanterns
  private bloodMoonCycleTimer = 0;
  private bloodMoonActive = false;
  private bloodMoonWarning = false;
  private bloodMoonLeft = 0;
  private lanterns: HangingLantern[] = [];
  private frenzySuppressedUntil = new Map<number, number>();

  // Map 2: Monsoon Wind
  private windCycleTimer = 0;
  private windDir: -1 | 0 | 1 = 0;
  private windNextDir: -1 | 1 = 1;
  private windWarning = false;

  // Map 3: Rain Puddles + Conductive Overload + Parryable Lightning
  private puddleXs: number[] = [];
  private wetTimer = 0;
  private overloadTimer = 0;
  private lightningTimer = 0;
  private lightningTargetIdx = 1;
  private lightningWarning = false;
  private lightningFlashTimer = 0;
  private lightningFlashX = 2500;

  // Map 4: Lava Pits + Collapsing Bridges + Conveyor Belts
  private bridges: CollapsingBridge[] = [];
  private conveyors: ConveyorBelt[] = [];
  private lavaCooldowns = new Map<string, number>();

  // Map 6: Ice Slide + Chill Buildup
  private chillAccum = 0;
  private frostbiteTimer = 0;

  // Map 7: Ash Geyser Cracks + Scorch Heal Reduction
  private geyserTimer = 0;
  private geysers: AshGeyser[] = [];
  private scorchTimer = 0;

  // Map 8: Alternating Void Gravity + Rift Vortex
  private gravityTimer = 0;
  private gravityPhase: 'heavy' | 'light' = 'heavy';
  private vortexX = 2500;

  // Shared player burn timer (Map 4 lava / Map 7 scorch)
  private playerBurnTimer = 0;
  private playerBurnDpsRatio = 0;

  // Universal Domino pair cooldowns
  public readonly dominoCooldowns = new Map<string, number>();

  constructor() {
    this.container.addChild(this.gfx);
  }

  public setup(
    mapKey: ActiveMapPhysicsKey | null,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    centerX: number
  ): void {
    this.clear();
    this.mapKey = mapKey;
    this.groundY = groundY;
    this.arenaLeft = arenaLeft;
    this.arenaRight = arenaRight;
    this.centerX = centerX;

    if (mapKey === 'crimson_moon') {
      this.bloodMoonCycleTimer = MAP_PHYSICS_CONFIG.bloodMoonCycleSec - 10; // First frenzy arrives promptly at 10s
      this.lanterns = [centerX - 480, centerX, centerX + 480].map((x, idx) => ({
        id: idx + 1,
        x,
        y: groundY - 175,
        intact: true,
        respawnTimer: 0,
        fireTimer: 0,
        fireTickAcc: 0,
      }));
    } else if (mapKey === 'sakura_ruins') {
      this.windCycleTimer = 0;
      this.windDir = 0;
      this.windNextDir = 1;
    } else if (mapKey === 'thunder_citadel') {
      this.puddleXs = [centerX - 680, centerX, centerX + 680];
      this.lightningTimer = MAP_PHYSICS_CONFIG.lightningCycleSec - 4;
    } else if (mapKey === 'obsidian_foundry') {
      this.bridges = [
        { id: 1, x: centerX - 420, halfWidth: MAP_PHYSICS_CONFIG.lavaPitHalfWidth, state: 'intact', strain: 0, brokenTimer: 0 },
        { id: 2, x: centerX + 420, halfWidth: MAP_PHYSICS_CONFIG.lavaPitHalfWidth, state: 'intact', strain: 0, brokenTimer: 0 },
      ];
      this.conveyors = [
        { x: centerX - 690, halfWidth: 175, pullDir: 1 },
        { x: centerX - 150, halfWidth: 130, pullDir: -1 },
        { x: centerX + 150, halfWidth: 130, pullDir: 1 },
        { x: centerX + 690, halfWidth: 175, pullDir: -1 },
      ];
    } else if (mapKey === 'map7' || mapKey === 'map9') {
      this.geyserTimer = 3.5;
    } else if (mapKey === 'map8' || mapKey === 'map11' || mapKey === 'map12') {
      this.gravityTimer = 0;
      this.gravityPhase = 'heavy';
      this.vortexX = centerX;
    }
  }

  public setupDual(
    primaryKey: ActiveMapPhysicsKey,
    secondaryKey: ActiveMapPhysicsKey | null,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    centerX: number
  ): void {
    this.setup(primaryKey, groundY, arenaLeft, arenaRight, centerX);
    if (secondaryKey && secondaryKey !== primaryKey) {
      const sec = new MapPhysicsController();
      sec.setup(secondaryKey, groundY, arenaLeft, arenaRight, centerX);
      this.secondary = sec;
      this.container.addChild(sec.container);
    }
  }

  public clear(): void {
    if (this.secondary) {
      this.secondary.clear();
      this.container.removeChild(this.secondary.container);
      this.secondary = null;
    }
    this.mapKey = null;
    this.clock = 0;
    this.burnTickAcc = 0;
    this.bloodMoonCycleTimer = 0;
    this.bloodMoonActive = false;
    this.bloodMoonWarning = false;
    this.bloodMoonLeft = 0;
    this.lanterns = [];
    this.frenzySuppressedUntil.clear();
    this.windCycleTimer = 0;
    this.windDir = 0;
    this.windWarning = false;
    this.puddleXs = [];
    this.wetTimer = 0;
    this.overloadTimer = 0;
    this.lightningTimer = 0;
    this.lightningWarning = false;
    this.lightningFlashTimer = 0;
    this.bridges = [];
    this.conveyors = [];
    this.lavaCooldowns.clear();
    this.chillAccum = 0;
    this.frostbiteTimer = 0;
    this.geyserTimer = 0;
    this.geysers = [];
    this.scorchTimer = 0;
    this.gravityTimer = 0;
    this.gravityPhase = 'heavy';
    this.playerBurnTimer = 0;
    this.playerBurnDpsRatio = 0;
    this.dominoCooldowns.clear();
    this.gfx.clear();
  }

  public getClock(): number {
    return this.clock;
  }

  // ── Public Gameplay Modifiers ──

  public isBloodMoonActive(): boolean {
    return (this.mapKey === 'crimson_moon' && this.bloodMoonActive) || Boolean(this.secondary?.isBloodMoonActive());
  }

  public isEnemyFrenzied(enemyId: number, isBoss: boolean): boolean {
    if (this.mapKey === 'crimson_moon' && this.bloodMoonActive) {
      if (isBoss) return true;
      const suppressedUntil = this.frenzySuppressedUntil.get(enemyId) ?? -1;
      if (this.clock >= suppressedUntil) return true;
    }
    return Boolean(this.secondary?.isEnemyFrenzied(enemyId, isBoss));
  }

  public getEnemyDamageMult(enemyId: number, isBoss: boolean): number {
    const base = this.isEnemyFrenzied(enemyId, isBoss) ? MAP_PHYSICS_CONFIG.bloodMoonEnemyDmgMult : 1;
    const sec = this.secondary ? this.secondary.getEnemyDamageMult(enemyId, isBoss) : 1;
    return Math.min(1.45, base * sec);
  }

  public getEnemyMoveMult(enemyId: number, isBoss: boolean): number {
    const base = this.isEnemyFrenzied(enemyId, isBoss) ? MAP_PHYSICS_CONFIG.bloodMoonEnemyMoveMult : 1;
    const sec = this.secondary ? this.secondary.getEnemyMoveMult(enemyId, isBoss) : 1;
    return Math.min(1.32, base * sec);
  }

  public getEnemyAttackSpeedMult(enemyId: number, isBoss: boolean): number {
    const base = this.isEnemyFrenzied(enemyId, isBoss) ? MAP_PHYSICS_CONFIG.bloodMoonEnemyAtkSpdMult : 1;
    const sec = this.secondary ? this.secondary.getEnemyAttackSpeedMult(enemyId, isBoss) : 1;
    return Math.min(1.32, base * sec);
  }

  public getGravityMult(): number {
    if (this.mapKey === 'map8') {
      return this.gravityPhase === 'heavy'
        ? MAP_PHYSICS_CONFIG.heavyGravityMult
        : MAP_PHYSICS_CONFIG.lightGravityMult;
    }
    return this.secondary ? this.secondary.getGravityMult() : 1;
  }

  public getPlayerKnockbackScale(): number {
    const base =
      this.mapKey === 'map8' && this.gravityPhase === 'light'
        ? MAP_PHYSICS_CONFIG.lightKnockbackMult
        : 1;
    return base * (this.secondary ? this.secondary.getPlayerKnockbackScale() : 1);
  }

  public getPlayerMoveMult(): number {
    let mult = 1;
    if (this.mapKey === 'map6' && this.frostbiteTimer > 0) mult *= MAP_PHYSICS_CONFIG.frostbiteMoveMult;
    if (this.mapKey === 'map8' && this.gravityPhase === 'heavy') mult *= MAP_PHYSICS_CONFIG.heavyMoveMult;
    if (this.secondary) mult *= this.secondary.getPlayerMoveMult();
    return Math.max(0.62, mult);
  }

  public getPlayerAttackSpeedMult(): number {
    const base =
      this.mapKey === 'map6' && this.frostbiteTimer > 0
        ? MAP_PHYSICS_CONFIG.frostbiteAtkSpdMult
        : 1;
    return Math.max(0.7, base * (this.secondary ? this.secondary.getPlayerAttackSpeedMult() : 1));
  }

  public getPlayerHealMult(): number {
    let mult = 1;
    if (this.mapKey === 'crimson_moon' && this.bloodMoonActive) {
      mult *= MAP_PHYSICS_CONFIG.bloodMoonPlayerHealMult;
    }
    if (this.mapKey === 'map7' && this.scorchTimer > 0) {
      mult *= MAP_PHYSICS_CONFIG.scorchHealMult;
    }
    if (this.secondary) mult *= this.secondary.getPlayerHealMult();
    return Math.max(0.45, mult);
  }

  public getPlayerIncomingDamageMult(): number {
    const base =
      this.mapKey === 'thunder_citadel' && this.overloadTimer > 0
        ? MAP_PHYSICS_CONFIG.overloadIncomingDmgMult
        : 1;
    return Math.min(1.4, base * (this.secondary ? this.secondary.getPlayerIncomingDamageMult() : 1));
  }

  public getGroundAccelRate(): number {
    const base = this.mapKey === 'map6' ? MAP_PHYSICS_CONFIG.iceAccelRate : 18;
    return this.secondary ? Math.min(base, this.secondary.getGroundAccelRate()) : base;
  }

  public getGroundFrictionDamping(): number {
    const base =
      this.mapKey === 'map6'
        ? MAP_PHYSICS_CONFIG.iceFrictionDamping
        : this.mapKey === 'thunder_citadel' && this.wetTimer > 0
        ? MAP_PHYSICS_CONFIG.wetFrictionDamping
        : 0.76;
    return this.secondary ? Math.max(base, this.secondary.getGroundFrictionDamping()) : base;
  }

  public getKnockbackDamping(): number {
    const base = this.mapKey === 'map6' ? MAP_PHYSICS_CONFIG.iceKnockbackDamping : 0.96;
    return this.secondary ? Math.max(base, this.secondary.getKnockbackDamping()) : base;
  }

  public getExternalHorizontalForce(x: number, grounded: boolean): number {
    let force = 0;
    if (this.mapKey === 'sakura_ruins' && this.windDir !== 0) {
      force += this.windDir * MAP_PHYSICS_CONFIG.windGroundPushPx * (grounded ? 1 : MAP_PHYSICS_CONFIG.windAirPushMult);
    }
    if (this.mapKey === 'obsidian_foundry' && grounded) {
      for (const conv of this.conveyors) {
        if (Math.abs(x - conv.x) <= conv.halfWidth) {
          force += conv.pullDir * MAP_PHYSICS_CONFIG.conveyorSpeedPx;
          break;
        }
      }
    }
    if (this.mapKey === 'map8') {
      const cyclePos = this.gravityTimer % MAP_PHYSICS_CONFIG.gravityCycleSec;
      const half = MAP_PHYSICS_CONFIG.gravityCycleSec * 0.5;
      const toNextFlip = cyclePos < half ? half - cyclePos : MAP_PHYSICS_CONFIG.gravityCycleSec - cyclePos;
      if (toNextFlip <= MAP_PHYSICS_CONFIG.vortexLeadSec) {
        const dx = this.vortexX - x;
        if (Math.abs(dx) > 24 && Math.abs(dx) <= MAP_PHYSICS_CONFIG.vortexRadius) {
          force += Math.sign(dx) * MAP_PHYSICS_CONFIG.vortexPullPx;
        }
      }
    }
    if (this.secondary) force += this.secondary.getExternalHorizontalForce(x, grounded);
    return force;
  }

  /** Allows player attacks/projectiles on Map 1 to cut down Hanging Oil Lanterns onto frenzied mobs. */
  public tryHitHangingLantern(
    x: number,
    y: number,
    radius: number,
    onFloatingText?: (tx: number, ty: number, text: string, color: number, size?: number) => void
  ): boolean {
    if (this.mapKey !== 'crimson_moon') return false;
    let hit = false;
    for (const l of this.lanterns) {
      if (!l.intact) continue;
      if (Math.hypot(x - l.x, y - l.y) <= radius + 44) {
        l.intact = false;
        l.fireTimer = MAP_PHYSICS_CONFIG.lanternFireDurationSec;
        l.fireTickAcc = 0;
        l.respawnTimer = MAP_PHYSICS_CONFIG.lanternRespawnSec;
        hit = true;
        onFloatingText?.(l.x, this.groundY - 125, 'VỠ ĐÈN DẦU! ÁP CHẾ CUỒNG NỘ', 0xfb923c, 18);
      }
    }
    return hit;
  }

  public getHudAlert(): MapPhysicsAlert | null {
    const primaryAlert = this.getSelfHudAlert();
    const secAlert = this.secondary?.getSelfHudAlert() ?? null;
    if (primaryAlert && secAlert) {
      return {
        label: `${primaryAlert.label} + ${secAlert.label}`,
        color: primaryAlert.color,
        countdownSec: primaryAlert.countdownSec ?? secAlert.countdownSec,
      };
    }
    return primaryAlert ?? secAlert;
  }

  private getSelfHudAlert(): MapPhysicsAlert | null {
    if (!this.mapKey || this.mapKey === 'astral_void_spire') return null;
    if (this.mapKey === 'crimson_moon') {
      if (this.bloodMoonActive) {
        return {
          label: 'TRĂNG ĐỎ CUỒNG NỘ · Quái & Boss tăng mạnh',
          color: '#ef4444',
          countdownSec: Number(this.bloodMoonLeft.toFixed(1)),
        };
      }
      if (this.bloodMoonWarning) {
        return { label: 'SẮP NỔI TRĂNG ĐỎ! Chuẩn bị phản đòn', color: '#f97316' };
      }
      return null;
    }
    if (this.mapKey === 'sakura_ruins') {
      if (this.windDir !== 0) {
        return {
          label: this.windDir > 0 ? 'GIÓ MÙA THỔI PHẢI ⟶' : '⟵ GIÓ MÙA THỔI TRÁI',
          color: '#f472b6',
        };
      }
      if (this.windWarning) {
        return {
          label: this.windNextDir > 0 ? 'CẢNH BÁO GIÓ PHẢI' : 'CẢNH BÁO GIÓ TRÁI',
          color: '#fbcfe8',
        };
      }
      return null;
    }
    if (this.mapKey === 'thunder_citadel') {
      if (this.overloadTimer > 0) {
        return {
          label: 'QUÁ TẢI +25% ST nhận vào',
          color: '#38bdf8',
          countdownSec: Number(this.overloadTimer.toFixed(1)),
        };
      }
      if (this.lightningWarning) {
        return { label: 'SÉT SẮP ĐÁNH VŨNG MƯA · Bấm Đỡ để Phản!', color: '#facc15' };
      }
      if (this.wetTimer > 0) {
        return { label: 'ƯỚT NƯỚC · Dễ dẫn sét', color: '#7dd3fc' };
      }
      return null;
    }
    if (this.mapKey === 'obsidian_foundry') {
      if (this.playerBurnTimer > 0) {
        return {
          label: 'THIÊU ĐỐT DUNG NHAM',
          color: '#ef4444',
          countdownSec: Number(this.playerBurnTimer.toFixed(1)),
        };
      }
      if (this.bridges.some((b) => b.state === 'cracked')) {
        return { label: 'SÀN THÉP SẮP SẬP!', color: '#f97316' };
      }
      return null;
    }
    if (this.mapKey === 'map6') {
      if (this.frostbiteTimer > 0) {
        return {
          label: 'HÀN KHÍ TÍCH TỤ · -28% Tốc chạy',
          color: '#38bdf8',
          countdownSec: Number(this.frostbiteTimer.toFixed(1)),
        };
      }
      if (this.chillAccum >= 0.7) {
        return {
          label: 'ĐỨNG YÊN BỊ NHIỄM LẠNH · Di chuyển ngay!',
          color: '#7dd3fc',
          countdownSec: Number(Math.max(0.1, MAP_PHYSICS_CONFIG.chillTriggerSec - this.chillAccum).toFixed(1)),
        };
      }
      return { label: 'SÀN BĂNG TRƠN · Trượt đà', color: '#bae6fd' };
    }
    if (this.mapKey === 'map7') {
      if (this.scorchTimer > 0) {
        return {
          label: 'THIÊU RỤI · -35% Hồi máu',
          color: '#f97316',
          countdownSec: Number(this.scorchTimer.toFixed(1)),
        };
      }
      if (this.geysers.some((g) => g.phase === 'warning')) {
        return { label: 'KHE TRO SẮP PHUN!', color: '#ef4444' };
      }
      return null;
    }
    if (this.mapKey === 'map8') {
      return {
        label: this.gravityPhase === 'heavy' ? 'TRỌNG LỰC NẶNG ×1.45' : 'TRỌNG LỰC NHẸ ×0.68',
        color: this.gravityPhase === 'heavy' ? '#a855f7' : '#38bdf8',
      };
    }
    return null;
  }

  public update(
    dt: number,
    player: MapPhysicsPlayerState,
    enemies: ReadonlyArray<PhysicsEnemyLike>,
    cb: MapPhysicsCallbacks,
    render = true
  ): void {
    if (!this.mapKey || this.mapKey === 'astral_void_spire') return;
    this.clock += dt;

    // Shared burn DoT tick (Map 4 lava / Map 7 scorch)
    if (this.playerBurnTimer > 0) {
      this.playerBurnTimer = Math.max(0, this.playerBurnTimer - dt);
      this.burnTickAcc += dt;
      if (this.burnTickAcc >= 0.5) {
        this.burnTickAcc -= 0.5;
        const dmg = Math.max(1, Math.round(player.maxHp * this.playerBurnDpsRatio * 0.5));
        cb.onDamagePlayer(dmg, null, 'BỎNG', 0xf97316);
      }
    } else {
      this.burnTickAcc = 0;
    }

    switch (this.mapKey) {
      case 'crimson_moon':
        this.updateBloodMoon(dt, enemies, cb);
        break;
      case 'sakura_ruins':
        this.updateMonsoonWind(dt);
        break;
      case 'thunder_citadel':
        this.updateThunderPuddles(dt, player, enemies, cb);
        break;
      case 'obsidian_foundry':
        this.updateFoundryPits(dt, player, enemies, cb);
        break;
      case 'map6':
        this.updateIceFrost(dt, player);
        break;
      case 'map7':
        this.updateAshGeysers(dt, player, enemies, cb);
        break;
      case 'map8':
        this.updateVoidGravity(dt, player);
        break;
    }

    if (render) this.render(player);
    this.secondary?.update(dt, player, enemies, cb, render);
  }

  private updateBloodMoon(dt: number, enemies: ReadonlyArray<PhysicsEnemyLike>, cb: MapPhysicsCallbacks): void {
    const cfg = MAP_PHYSICS_CONFIG;
    if (this.bloodMoonActive) {
      this.bloodMoonLeft -= dt;
      if (this.bloodMoonLeft <= 0) {
        this.bloodMoonActive = false;
        this.bloodMoonCycleTimer = 0;
      }
    } else {
      this.bloodMoonCycleTimer += dt;
      this.bloodMoonWarning =
        this.bloodMoonCycleTimer >= cfg.bloodMoonCycleSec - cfg.bloodMoonWarningSec;
      if (this.bloodMoonCycleTimer >= cfg.bloodMoonCycleSec) {
        this.bloodMoonActive = true;
        this.bloodMoonWarning = false;
        this.bloodMoonLeft = cfg.bloodMoonDurationSec;
        cb.onCameraShake?.(10);
        cb.onFloatingText(this.centerX, this.groundY - 190, 'TRĂNG ĐỎ NỔI LÊN · QUÁI & BOSS CUỒNG NỘ!', 0xef4444, 22);
      }
    }

    for (const l of this.lanterns) {
      if (!l.intact) {
        l.respawnTimer -= dt;
        if (l.respawnTimer <= 0) l.intact = true;
      }
      if (l.fireTimer > 0) {
        l.fireTimer -= dt;
        l.fireTickAcc += dt;
        if (l.fireTickAcc >= 0.5) {
          l.fireTickAcc -= 0.5;
          for (const e of enemies) {
            if (e.killed || e.state === 'death' || e.isDummy) continue;
            if (Math.abs(e.x - l.x) <= cfg.lanternFireRadius && Math.abs(e.y - this.groundY) <= 120) {
              const dmg = Math.max(4, Math.round(e.maxHp * (e.isBoss ? 0.015 : cfg.lanternFireEnemyDpsRatio) * 0.5));
              if (!e.isBoss) {
                this.frenzySuppressedUntil.set(e.id, this.clock + cfg.lanternFrenzySuppressSec);
              }
              cb.onDamageEnemy(e.id, dmg, null, 0, e.isBoss ? 'BỎNG DẦU' : 'ÁP CHẾ', 0xfb923c);
            }
          }
        }
      }
    }
  }

  private updateMonsoonWind(dt: number): void {
    const cfg = MAP_PHYSICS_CONFIG;
    this.windCycleTimer += dt;
    if (this.windCycleTimer >= cfg.windCycleSec) {
      this.windCycleTimer -= cfg.windCycleSec;
      this.windNextDir = this.windNextDir === 1 ? -1 : 1;
    }
    if (this.windCycleTimer < cfg.windCalmSec - cfg.windWarningSec) {
      this.windDir = 0;
      this.windWarning = false;
    } else if (this.windCycleTimer < cfg.windCalmSec) {
      this.windDir = 0;
      this.windWarning = true;
    } else {
      this.windDir = this.windNextDir;
      this.windWarning = false;
    }
  }

  private updateThunderPuddles(
    dt: number,
    player: MapPhysicsPlayerState,
    enemies: ReadonlyArray<PhysicsEnemyLike>,
    cb: MapPhysicsCallbacks
  ): void {
    const cfg = MAP_PHYSICS_CONFIG;
    if (this.wetTimer > 0) this.wetTimer = Math.max(0, this.wetTimer - dt);
    if (this.overloadTimer > 0) this.overloadTimer = Math.max(0, this.overloadTimer - dt);
    if (this.lightningFlashTimer > 0) this.lightningFlashTimer = Math.max(0, this.lightningFlashTimer - dt);

    if (player.grounded && this.puddleXs.some((px) => Math.abs(player.x - px) <= cfg.puddleHalfWidth)) {
      this.wetTimer = cfg.wetDurationSec;
    }

    this.lightningTimer += dt;
    if (!this.lightningWarning && this.lightningTimer >= cfg.lightningCycleSec - cfg.lightningWarningSec) {
      this.lightningWarning = true;
      let bestIdx = 0;
      let bestDist = Infinity;
      this.puddleXs.forEach((px, idx) => {
        const d = Math.abs(px - player.x);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      this.lightningTargetIdx = bestIdx;
    }

    if (this.lightningTimer >= cfg.lightningCycleSec) {
      this.lightningTimer = 0;
      this.lightningWarning = false;
      const strikeX = this.puddleXs[this.lightningTargetIdx] ?? this.centerX;
      this.lightningFlashX = strikeX;
      this.lightningFlashTimer = 0.35;
      cb.onCameraShake?.(12);

      const playerInStrike = Math.abs(player.x - strikeX) <= cfg.lightningHitHalfWidth && Math.abs(player.y - this.groundY) <= 135;
      if (playerInStrike && !player.invincible) {
        if (player.blocking && player.blockTime <= cfg.lightningParryWindowSec) {
          cb.onGainPlayerEnergy(cfg.lightningParryEnergyGain, 'PHẢN SÉT! +18 NL');
          // Reflect lightning onto the nearest living enemy
          let nearest: PhysicsEnemyLike | null = null;
          let minD = Infinity;
          for (const e of enemies) {
            if (e.killed || e.state === 'death' || e.isDummy) continue;
            const d = Math.abs(e.x - player.x);
            if (d < minD) {
              minD = d;
              nearest = e;
            }
          }
          if (nearest) {
            const ratio = nearest.isBoss ? cfg.lightningParryBossHpRatio : cfg.lightningParryEnemyHpRatio;
            cb.onDamageEnemy(nearest.id, Math.max(12, Math.round(nearest.maxHp * ratio)), null, 35, 'PHẢN SÉT!', 0xfacc15, 2.5);
          }
        } else {
          const dmg = Math.max(8, Math.round(player.maxHp * cfg.lightningPlayerHpRatio));
          cb.onDamagePlayer(dmg, null, this.wetTimer > 0 ? 'QUÁ TẢI!' : 'SÉT ĐÁNH!', 0x38bdf8);
          if (this.wetTimer > 0) {
            this.overloadTimer = cfg.overloadDurationSec;
            cb.onDrainPlayerEnergy(cfg.overloadEnergyDrain);
          }
        }
      }

      for (const e of enemies) {
        if (e.killed || e.state === 'death' || e.isDummy) continue;
        if (Math.abs(e.x - strikeX) <= cfg.lightningHitHalfWidth && Math.abs(e.y - this.groundY) <= 135) {
          const ratio = e.isBoss ? 0.03 : 0.1;
          cb.onDamageEnemy(e.id, Math.max(8, Math.round(e.maxHp * ratio)), null, 20, 'TÊ LÔI', 0x38bdf8, 2.0);
        }
      }
    }
  }

  private updateFoundryPits(
    dt: number,
    player: MapPhysicsPlayerState,
    enemies: ReadonlyArray<PhysicsEnemyLike>,
    cb: MapPhysicsCallbacks
  ): void {
    const cfg = MAP_PHYSICS_CONFIG;
    for (const [k, t] of this.lavaCooldowns) {
      if (t <= dt) this.lavaCooldowns.delete(k);
      else this.lavaCooldowns.set(k, t - dt);
    }

    for (const b of this.bridges) {
      if (b.state === 'broken') {
        b.brokenTimer -= dt;
        if (b.brokenTimer <= 0) {
          b.state = 'intact';
          b.strain = 0;
        }
        // Check grounded player falling into open lava pit
        if (player.grounded && Math.abs(player.x - b.x) <= b.halfWidth && !this.lavaCooldowns.has('player')) {
          this.lavaCooldowns.set('player', 0.9);
          if (!player.invincible) {
            const dmg = Math.max(10, Math.round(player.maxHp * cfg.lavaPlayerHpRatio));
            this.playerBurnTimer = cfg.lavaBurnDurationSec;
            this.playerBurnDpsRatio = cfg.lavaBurnDpsRatio;
            cb.onDamagePlayer(dmg, cfg.lavaLaunchVy, 'DUNG NHAM!', 0xef4444);
          }
        }
        for (const e of enemies) {
          if (e.killed || e.state === 'death' || e.isDummy) continue;
          const key = `e_${e.id}`;
          if (Math.abs(e.x - b.x) <= b.halfWidth && Math.abs(e.y - this.groundY) <= 18 && !this.lavaCooldowns.has(key)) {
            this.lavaCooldowns.set(key, 1.0);
            const ratio = e.isBoss ? cfg.lavaBossHpRatio : cfg.lavaEnemyHpRatio;
            const dmg = Math.max(12, Math.round(e.maxHp * ratio));
            cb.onDamageEnemy(
              e.id,
              dmg,
              e.isBoss ? cfg.lavaBossLaunchVy : cfg.lavaLaunchVy,
              e.isBoss ? 40 : 50,
              'DUNG NHAM!',
              0xf97316
            );
          }
        }
      } else {
        const someoneStanding =
          (player.grounded && Math.abs(player.x - b.x) <= b.halfWidth) ||
          enemies.some((e) => !e.killed && e.state !== 'death' && Math.abs(e.x - b.x) <= b.halfWidth && Math.abs(e.y - this.groundY) <= 18);
        if (someoneStanding) {
          b.strain += dt;
          if (b.strain >= cfg.bridgeCollapseDelaySec * 0.45) b.state = 'cracked';
          if (b.strain >= cfg.bridgeCollapseDelaySec) {
            b.state = 'broken';
            b.brokenTimer = cfg.bridgeBrokenDurationSec;
            cb.onCameraShake?.(9);
            cb.onFloatingText(b.x, this.groundY - 70, 'SẬP CẦU THÉP!', 0xf97316, 18);
          }
        } else {
          b.strain = Math.max(0, b.strain - dt * 0.8);
          if (b.strain < cfg.bridgeCollapseDelaySec * 0.45) b.state = 'intact';
        }
      }
    }
  }

  private updateIceFrost(dt: number, player: MapPhysicsPlayerState): void {
    const cfg = MAP_PHYSICS_CONFIG;
    if (this.frostbiteTimer > 0) this.frostbiteTimer = Math.max(0, this.frostbiteTimer - dt);

    if (player.grounded && Math.abs(player.vx) < cfg.chillIdleSpeedThreshold) {
      this.chillAccum += dt;
      if (this.chillAccum >= cfg.chillTriggerSec) {
        this.frostbiteTimer = cfg.frostbiteDurationSec;
        this.chillAccum = 0;
      }
    } else {
      this.chillAccum = Math.max(0, this.chillAccum - dt * 1.8);
    }
  }

  private updateAshGeysers(
    dt: number,
    player: MapPhysicsPlayerState,
    enemies: ReadonlyArray<PhysicsEnemyLike>,
    cb: MapPhysicsCallbacks
  ): void {
    const cfg = MAP_PHYSICS_CONFIG;
    if (this.scorchTimer > 0) this.scorchTimer = Math.max(0, this.scorchTimer - dt);

    this.geyserTimer += dt;
    if (this.geyserTimer >= cfg.geyserCycleSec) {
      this.geyserTimer = 0;
      const offset = 220;
      this.geysers.push(
        { x: Math.max(this.arenaLeft + 120, Math.min(this.arenaRight - 120, player.x)), phase: 'warning', timer: cfg.geyserWarningSec, hitPlayer: false, hitEnemyIds: new Set() },
        { x: Math.max(this.arenaLeft + 120, Math.min(this.arenaRight - 120, player.x + (player.facing * offset))), phase: 'warning', timer: cfg.geyserWarningSec, hitPlayer: false, hitEnemyIds: new Set() }
      );
    }

    for (let i = this.geysers.length - 1; i >= 0; i--) {
      const g = this.geysers[i];
      g.timer -= dt;
      if (g.phase === 'warning' && g.timer <= 0) {
        g.phase = 'active';
        g.timer = cfg.geyserActiveSec;
        cb.onCameraShake?.(8);
      } else if (g.phase === 'active') {
        if (!g.hitPlayer && !player.invincible && Math.abs(player.x - g.x) <= cfg.geyserHalfWidth && Math.abs(player.y - this.groundY) <= 165) {
          g.hitPlayer = true;
          this.scorchTimer = cfg.scorchDurationSec;
          this.playerBurnTimer = Math.max(this.playerBurnTimer, 2.5);
          this.playerBurnDpsRatio = cfg.scorchBurnDpsRatio;
          cb.onDamagePlayer(Math.max(8, Math.round(player.maxHp * cfg.geyserPlayerHpRatio)), -340, 'THIÊU RỤI!', 0xf97316);
        }
        for (const e of enemies) {
          if (e.killed || e.state === 'death' || e.isDummy || g.hitEnemyIds.has(e.id)) continue;
          if (Math.abs(e.x - g.x) <= cfg.geyserHalfWidth && Math.abs(e.y - this.groundY) <= 165) {
            g.hitEnemyIds.add(e.id);
            const ratio = e.isBoss ? cfg.geyserBossHpRatio : cfg.geyserEnemyHpRatio;
            cb.onDamageEnemy(
              e.id,
              Math.max(10, Math.round(e.maxHp * ratio)),
              e.isBoss ? null : cfg.geyserEnemyLaunchVy,
              e.isBoss ? 35 : 30,
              'TRO PHUN!',
              0xf97316
            );
          }
        }
        if (g.timer <= 0) this.geysers.splice(i, 1);
      }
    }
  }

  private updateVoidGravity(dt: number, player: MapPhysicsPlayerState): void {
    const cfg = MAP_PHYSICS_CONFIG;
    this.gravityTimer += dt;
    const cyclePos = this.gravityTimer % cfg.gravityCycleSec;
    const nextPhase: 'heavy' | 'light' = cyclePos < cfg.gravityCycleSec * 0.5 ? 'heavy' : 'light';
    if (nextPhase !== this.gravityPhase) {
      this.gravityPhase = nextPhase;
      this.vortexX = Math.max(this.arenaLeft + 260, Math.min(this.arenaRight - 260, player.x));
    }
  }

  private render(player: MapPhysicsPlayerState): void {
    const g = this.gfx;
    g.clear();
    const gy = this.groundY;

    if (this.mapKey === 'crimson_moon') {
      if (this.bloodMoonActive) {
        g.circle(this.centerX, gy - 260, 140).fill({ color: 0xdc2626, alpha: 0.16 });
        g.circle(this.centerX, gy - 260, 96).stroke({ color: 0xf87171, width: 3, alpha: 0.38 });
      }
      for (const l of this.lanterns) {
        if (l.intact) {
          g.moveTo(l.x, gy - 320).lineTo(l.x, l.y - 16).stroke({ color: 0x94a3b8, width: 2, alpha: 0.65 });
          g.circle(l.x, l.y, 16).fill({ color: 0xf97316, alpha: 0.92 }).stroke({ color: 0xfef08a, width: 2 });
        }
        if (l.fireTimer > 0) {
          g.ellipse(l.x, gy - 4, MAP_PHYSICS_CONFIG.lanternFireRadius, 12).fill({ color: 0xf97316, alpha: 0.34 });
          g.ellipse(l.x, gy - 6, MAP_PHYSICS_CONFIG.lanternFireRadius * 0.7, 7).fill({ color: 0xfef08a, alpha: 0.42 });
        }
      }
    } else if (this.mapKey === 'sakura_ruins' && this.windDir !== 0) {
      const shift = (this.clock * 460 * this.windDir) % 900;
      for (let i = -3; i <= 3; i++) {
        const sx = player.x + i * 210 + (shift % 210);
        const sy = gy - 80 - ((i * 53 + 200) % 210);
        g.moveTo(sx, sy).lineTo(sx + this.windDir * 78, sy - 6).stroke({ color: 0xf9a8d4, width: 2, alpha: 0.55 });
      }
    } else if (this.mapKey === 'thunder_citadel') {
      this.puddleXs.forEach((px, idx) => {
        const isWarn = this.lightningWarning && idx === this.lightningTargetIdx;
        g.ellipse(px, gy - 2, MAP_PHYSICS_CONFIG.puddleHalfWidth, 8).fill({ color: isWarn ? 0xfacc15 : 0x38bdf8, alpha: isWarn ? 0.48 : 0.32 });
        if (isWarn) {
          g.rect(px - 22, gy - 420, 44, 420).fill({ color: 0xfacc15, alpha: 0.14 + Math.sin(this.clock * 28) * 0.08 });
        }
      });
      if (this.lightningFlashTimer > 0) {
        g.rect(this.lightningFlashX - 18, gy - 460, 36, 460).fill({ color: 0xe0f2fe, alpha: 0.78 });
      }
    } else if (this.mapKey === 'obsidian_foundry') {
      for (const conv of this.conveyors) {
        g.rect(conv.x - conv.halfWidth, gy - 6, conv.halfWidth * 2, 10).fill({ color: 0x334155, alpha: 0.85 });
        const step = 42;
        const offset = ((this.clock * MAP_PHYSICS_CONFIG.conveyorSpeedPx * conv.pullDir) % step + step) % step;
        for (let ax = conv.x - conv.halfWidth + offset; ax < conv.x + conv.halfWidth - 8; ax += step) {
          g.moveTo(ax, gy - 1).lineTo(ax + conv.pullDir * 12, gy - 1).stroke({ color: 0xfbbf24, width: 2, alpha: 0.75 });
        }
      }
      for (const b of this.bridges) {
        if (b.state === 'broken') {
          g.rect(b.x - b.halfWidth, gy - 8, b.halfWidth * 2, 22).fill({ color: 0xef4444, alpha: 0.72 });
          g.rect(b.x - b.halfWidth + 8, gy - 4, b.halfWidth * 2 - 16, 10).fill({ color: 0xfbbf24, alpha: 0.65 });
        } else {
          g.rect(b.x - b.halfWidth, gy - 4, b.halfWidth * 2, 8).fill({ color: b.state === 'cracked' ? 0xf97316 : 0x64748b, alpha: 0.95 });
        }
      }
    } else if (this.mapKey === 'map6') {
      if (this.chillAccum > 0.3 || this.frostbiteTimer > 0) {
        const ratio = this.frostbiteTimer > 0 ? 1 : Math.min(1, this.chillAccum / MAP_PHYSICS_CONFIG.chillTriggerSec);
        g.circle(player.x, player.y - 42, 34 + ratio * 12).stroke({ color: 0x38bdf8, width: 2.5, alpha: 0.35 + ratio * 0.45 });
      }
    } else if (this.mapKey === 'map7') {
      for (const gyz of this.geysers) {
        if (gyz.phase === 'warning') {
          g.ellipse(gyz.x, gy - 2, MAP_PHYSICS_CONFIG.geyserHalfWidth, 10).fill({ color: 0xef4444, alpha: 0.35 + Math.sin(this.clock * 22) * 0.15 });
        } else {
          g.rect(gyz.x - MAP_PHYSICS_CONFIG.geyserHalfWidth * 0.7, gy - 210, MAP_PHYSICS_CONFIG.geyserHalfWidth * 1.4, 210).fill({ color: 0xf97316, alpha: 0.45 });
          g.rect(gyz.x - MAP_PHYSICS_CONFIG.geyserHalfWidth * 0.35, gy - 240, MAP_PHYSICS_CONFIG.geyserHalfWidth * 0.7, 240).fill({ color: 0xfef08a, alpha: 0.55 });
        }
      }
    } else if (this.mapKey === 'map8') {
      const cyclePos = this.gravityTimer % MAP_PHYSICS_CONFIG.gravityCycleSec;
      const half = MAP_PHYSICS_CONFIG.gravityCycleSec * 0.5;
      const toNextFlip = cyclePos < half ? half - cyclePos : MAP_PHYSICS_CONFIG.gravityCycleSec - cyclePos;
      if (toNextFlip <= MAP_PHYSICS_CONFIG.vortexLeadSec) {
        const pulse = 1 + Math.sin(this.clock * 12) * 0.15;
        g.circle(this.vortexX, gy - 75, 48 * pulse).stroke({ color: 0xc084fc, width: 3, alpha: 0.65 });
        g.circle(this.vortexX, gy - 75, 92 * pulse).stroke({ color: 0x38bdf8, width: 1.8, alpha: 0.38 });
      }
    }
  }
}
