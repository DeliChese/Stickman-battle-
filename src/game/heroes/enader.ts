import { Container, Graphics } from 'pixi.js';
import { PIXELS_PER_METER } from '../arena';
import { CHARACTER_DEFINITIONS } from '../classes';
import { FighterRenderer } from '../fighterRenderer';
import { buildHeroRenderOptions, buildHeroSkeletonOptions } from '../render/heroRenderOptions';
import { computeSkeleton, evaluateTargetPose } from '../rig';
import type { Vec2 } from '../types';

export const ENADER_CONFIG = {
  baseHp: 200,
  moveSpeed: 350,
  pistolMagSize: 8,
  pistolRangePx: 25 * PIXELS_PER_METER, // 25m = 1250px
  pistolFireInterval: 0.15,
  pistolReloadSeconds: 2.0,
  pistolBulletSpeed: 1750,
  npcCount: 10,
  npcMaxHp: 70, // 70 HP x 10 = 700 HP total meat-shield pool
  npcSpeed: 175,
  stealthDuration: 0, // No stealth (only Denrai can go invisible)
  stealthSpeedBonus: 0,
  cityCooldownAfterEnd: 10.0,
  cityVisionZoomDivisor: 1.4, // +40% map view range strictly while [E] City Illusion is active
  cityReloadMult: 0.7, // -30% reload time inside City Illusion (2.0s->1.4s, Lv.2 1.7s->1.19s)
  cityMoveSpeedBonus: 0.14, // +14% move speed inside City Illusion (350->399 px/s)
  sniperCooldown: 17.0,
  sniperFireInterval: 2.0,
  sniperLaserTelegraph: 0.28,
  sniperDamageMult: 2.655, // -10% damage per shot
  sniperVisionZoomMult: 1.0, // Inherits [E] +40% automatically; never double-stacks
  // Custom Lv.2–Lv.5 progression constants
  lv2FinalRoundsBonus: 0.2, // Pistol rounds 7 and 8 deal +20% damage
  lv2ReloadReductionSec: 0.3, // Reduce reload time by 0.3s (2.0s -> 1.7s)
  lv3CityPostureBreakBonus: 0.15, // +15% Posture Break during City Illusion
  lv3CityAttackSpeedBonus: 0.1, // +10% Attack Speed during City Illusion
  lv4FirstSniperCritDmgBonus: 0.15, // First [Q] sniper shot +15% bonus Crit DMG
  lv5SniperDmgBonus: 0.2, // [Q] gains +20% damage
  lv5NpcDeathEnergyGain: 3, // +3 Energy per destroyed City NPC
  lv5NpcDeathSpeedBonus: 0.12, // +12% Move Speed for 1.5s per destroyed City NPC
  lv5NpcDeathSpeedDuration: 1.5,
} as const;

export interface EnaderCityNpc {
  id: number;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  walkPhase: number;
  wanderTimer: number;
  flashTimer: number;
}

export interface EnaderBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  originX: number;
  originY: number;
  damage: number;
  isCrit: boolean;
  isFinalRound?: boolean;
  life: number;
  trail: Vec2[];
}

export interface EnaderSniperTrail {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface EnaderScanWave {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  collapsing: boolean;
}

interface EnaderNpcShatter {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  shards: Array<{ dx: number; dy: number; vx: number; vy: number; color: number }>;
}

interface EnaderMuzzleFlash {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

interface EnaderRailEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
}

export interface EnaderSnapshot {
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadTimer: number;
  cityActive: boolean;
  npcAlive: number;
  npcTotal: number;
  stealthTimer: number;
  sniperActive: boolean;
  sniperUnlocked: boolean;
  sniperFireCd: number;
  sniperCharging: boolean;
  cityVisionActive: boolean;
  npcKillSpeedTimer: number;
}

const NPC_SHIRTS = [0x38bdf8, 0x94a3b8, 0x64748b, 0x0ea5e9, 0x475569, 0x22d3ee, 0xe2e8f0, 0x0891b2];
const NPC_PANTS = [0x0f172a, 0x1e293b, 0x334155, 0x1e3a5f];

/**
 * Draws subtle translucent cyan/amber scouter corner brackets at viewport edges
 * strictly while Enader's +40% City Illusion vision is active.
 */
export function drawEnaderCityHudOverlay(
  g: Graphics,
  viewW: number,
  viewH: number,
  visionAlpha: number,
  clock: number
): void {
  const a = Math.max(0, Math.min(1, visionAlpha));
  if (a <= 0.01) return;
  const pad = 18;
  const arm = 36;
  const pulse = 0.8 + Math.sin(clock * 5.2) * 0.2;
  const cyanA = 0.36 * a * pulse;
  const amberA = 0.42 * a * pulse;

  const corners: Array<{ x: number; y: number; sx: number; sy: number }> = [
    { x: pad, y: pad, sx: 1, sy: 1 },
    { x: viewW - pad, y: pad, sx: -1, sy: 1 },
    { x: pad, y: viewH - pad, sx: 1, sy: -1 },
    { x: viewW - pad, y: viewH - pad, sx: -1, sy: -1 },
  ];

  for (const c of corners) {
    // Outer cyan bracket
    g.moveTo(c.x, c.y + c.sy * arm)
      .lineTo(c.x, c.y)
      .lineTo(c.x + c.sx * arm, c.y)
      .stroke({ color: 0x06b6d4, width: 2.2, alpha: cyanA, cap: 'square' });
    // Inner amber scouter calibration tick
    g.moveTo(c.x + c.sx * 7, c.y + c.sy * 18)
      .lineTo(c.x + c.sx * 7, c.y + c.sy * 7)
      .lineTo(c.x + c.sx * 18, c.y + c.sy * 7)
      .stroke({ color: 0xf59e0b, width: 1.5, alpha: amberA, cap: 'square' });
  }
}

/**
 * Modular controller for Enader (SS Tactical Recon Marksman, extra-rare gachaWeight 0.25):
 * - 200 HP, 350 Move Speed
 * - 8-bullet tactical pistol (25m, 0.15s interval, 2.0s reload; Lv.2 rounds 7-8 +20% DMG & -0.3s reload)
 * - E: City Illusion with 10 roaming NPCs (70 HP each) + strictly +40% map view range while active
 * - Q: Scouter Rail-Sniper (100 Energy, 17s CD, requires City Illusion; inherits +40% view range, never stacks)
 */
export class EnaderController {
  public readonly container = new Container();
  private readonly npcLayer = new Container();
  private readonly gfx = new Graphics();
  private readonly npcRenderers = new Map<number, FighterRenderer>();

  public ammo: number = ENADER_CONFIG.pistolMagSize;
  public fireDelayTimer = 0;
  public reloadTimer = 0;

  public cityActive = false;
  public cityCooldownPending = false;
  public stealthTimer = 0;
  public sniperActive = false;
  public sniperUnlocked = false;
  public sniperFireCooldown = 0;
  public sniperTelegraphTimer = 0;
  public sniperShotsFiredThisUlt = 0;
  public sniperAimTarget: Vec2 = { x: 2800, y: 510 };
  public sniperLockedLine: { x1: number; y1: number; x2: number; y2: number } | null = null;

  // Lv.5 passive state: per-NPC-death +3 Energy & +12% Move Speed for 1.5s
  public npcKillSpeedTimer = 0;
  private pendingNpcDeathCount = 0;

  public npcs: EnaderCityNpc[] = [];
  public bullets: EnaderBullet[] = [];
  public sniperTrails: EnaderSniperTrail[] = [];

  private scanWaves: EnaderScanWave[] = [];
  private npcShatters: EnaderNpcShatter[] = [];
  private muzzleFlashes: EnaderMuzzleFlash[] = [];
  private railEmbers: EnaderRailEmber[] = [];

  private nextNpcId = 1;
  private clock = 0;
  private groundY = 560;
  private lastOwnerPos: Vec2 = { x: 2500, y: 560 };

  constructor() {
    this.container.addChild(this.npcLayer);
    this.container.addChild(this.gfx);
  }

  private clearNpcRenderers(): void {
    for (const r of this.npcRenderers.values()) {
      this.npcLayer.removeChild(r.container);
      r.container.destroy({ children: true });
    }
    this.npcRenderers.clear();
  }

  public reset(): void {
    this.ammo = ENADER_CONFIG.pistolMagSize;
    this.fireDelayTimer = 0;
    this.reloadTimer = 0;
    this.cityActive = false;
    this.cityCooldownPending = false;
    this.stealthTimer = 0;
    this.sniperActive = false;
    this.sniperUnlocked = false;
    this.sniperFireCooldown = 0;
    this.sniperTelegraphTimer = 0;
    this.sniperShotsFiredThisUlt = 0;
    this.sniperLockedLine = null;
    this.npcKillSpeedTimer = 0;
    this.pendingNpcDeathCount = 0;
    this.npcs = [];
    this.bullets = [];
    this.sniperTrails = [];
    this.scanWaves = [];
    this.npcShatters = [];
    this.muzzleFlashes = [];
    this.railEmbers = [];
    this.clearNpcRenderers();
    this.gfx.clear();
  }

  public getSnapshot(): EnaderSnapshot {
    return {
      ammo: this.ammo,
      maxAmmo: ENADER_CONFIG.pistolMagSize,
      reloading: this.reloadTimer > 0,
      reloadTimer: Math.max(0, this.reloadTimer),
      cityActive: this.cityActive,
      npcAlive: this.npcs.length,
      npcTotal: ENADER_CONFIG.npcCount,
      stealthTimer: Math.max(0, this.stealthTimer),
      sniperActive: this.sniperActive,
      sniperUnlocked: this.sniperUnlocked,
      sniperFireCd: Math.max(0, this.sniperFireCooldown),
      sniperCharging: this.sniperTelegraphTimer > 0,
      cityVisionActive: this.isCityVisionActive(),
      npcKillSpeedTimer: Math.max(0, this.npcKillSpeedTimer),
    };
  }

  /** Strictly true ONLY while [E] City Illusion is active (never double-stacks with [Q]). */
  public isCityVisionActive(): boolean {
    return this.cityActive && this.npcs.length > 0;
  }

  /** Target camera zoom divisor: 1.4 (+40% view range) during City Illusion, 1.0 otherwise. */
  public getCameraVisionDivisor(): number {
    return this.isCityVisionActive() ? ENADER_CONFIG.cityVisionZoomDivisor : 1.0;
  }

  /** Reload duration (2.0s base, 1.7s at Lv.2+; -30% inside City Illusion). */
  public getReloadSeconds(heroLevel: number): number {
    const base = heroLevel >= 2
      ? Math.max(0.5, ENADER_CONFIG.pistolReloadSeconds - ENADER_CONFIG.lv2ReloadReductionSec)
      : ENADER_CONFIG.pistolReloadSeconds;
    if (!this.cityActive) return base;
    return Math.max(0.5, Number((base * ENADER_CONFIG.cityReloadMult).toFixed(2)));
  }

  /** Lv.3: +15% Posture Break while City Illusion is active */
  public getCityPostureBreakMult(heroLevel: number): number {
    return this.cityActive && heroLevel >= 3 ? 1 + ENADER_CONFIG.lv3CityPostureBreakBonus : 1.0;
  }

  /** Lv.3: +10% Attack Speed while City Illusion is active */
  public getCityAttackSpeedMult(heroLevel: number): number {
    return this.cityActive && heroLevel >= 3 ? 1 + ENADER_CONFIG.lv3CityAttackSpeedBonus : 1.0;
  }

  /** Lv.4: First [Q] sniper shot deals +15% bonus Crit DMG */
  public getFirstSniperCritDmgBonus(heroLevel: number): number {
    return heroLevel >= 4 && this.sniperShotsFiredThisUlt === 0
      ? ENADER_CONFIG.lv4FirstSniperCritDmgBonus
      : 0;
  }

  /** -10% DMG per shot decay (min 0.4x) + Lv.5: [Q] gains +20% damage */
  public getSniperDamageScale(heroLevel: number): number {
    const shotDecay = Math.max(0.4, 1 - this.sniperShotsFiredThisUlt * 0.1);
    const lv5Mult = heroLevel >= 5 ? 1 + ENADER_CONFIG.lv5SniperDmgBonus : 1.0;
    return shotDecay * lv5Mult;
  }

  /** +14% Move Speed inside City Illusion; Lv.5 adds +12% Move Speed for 1.5s after a City NPC is destroyed. */
  public getMoveSpeedMult(heroLevel: number): number {
    const cityMult = this.cityActive ? 1 + ENADER_CONFIG.cityMoveSpeedBonus : 1.0;
    const npcMult = heroLevel >= 5 && this.npcKillSpeedTimer > 0 ? 1 + ENADER_CONFIG.lv5NpcDeathSpeedBonus : 1.0;
    return cityMult * npcMult;
  }

  /** Consumes newly destroyed NPC count and returns Lv.5 Energy gain (and arms speed buff). */
  public consumeNpcDeathRewards(heroLevel: number): { destroyed: number; energyGain: number } {
    const destroyed = this.pendingNpcDeathCount;
    this.pendingNpcDeathCount = 0;
    if (destroyed <= 0) return { destroyed: 0, energyGain: 0 };
    if (heroLevel >= 5) {
      this.npcKillSpeedTimer = ENADER_CONFIG.lv5NpcDeathSpeedDuration;
      return { destroyed, energyGain: destroyed * ENADER_CONFIG.lv5NpcDeathEnergyGain };
    }
    return { destroyed, energyGain: 0 };
  }

  public canFirePistol(): boolean {
    return !this.sniperActive && this.reloadTimer <= 0 && this.fireDelayTimer <= 0 && this.ammo > 0;
  }

  public startReload(heroLevel = 1): void {
    if (this.reloadTimer > 0) return;
    this.reloadTimer = this.getReloadSeconds(heroLevel);
    this.ammo = 0;
  }

  public firePistol(
    originX: number,
    originY: number,
    aimX: number,
    aimY: number,
    damage: number,
    isCrit: boolean,
    heroLevel = 1
  ): boolean {
    if (!this.canFirePistol()) return false;
    const dx = aimX - originX;
    const dy = aimY - originY;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    // Rounds 7 & 8 are when ammo is 2 or 1 before decrementing
    const isFinalRound = this.ammo <= 2;
    const finalDamage =
      heroLevel >= 2 && isFinalRound
        ? Math.max(1, Math.round(damage * (1 + ENADER_CONFIG.lv2FinalRoundsBonus)))
        : damage;

    this.bullets.push({
      x: originX,
      y: originY,
      vx: ux * ENADER_CONFIG.pistolBulletSpeed,
      vy: uy * ENADER_CONFIG.pistolBulletSpeed,
      originX,
      originY,
      damage: finalDamage,
      isCrit,
      isFinalRound: heroLevel >= 2 && isFinalRound,
      life: 1.2,
      trail: [{ x: originX, y: originY }],
    });

    const asMult = this.getCityAttackSpeedMult(heroLevel);
    this.ammo = Math.max(0, this.ammo - 1);
    this.fireDelayTimer = ENADER_CONFIG.pistolFireInterval / asMult;
    if (this.ammo <= 0) {
      this.reloadTimer = this.getReloadSeconds(heroLevel);
    }
    return true;
  }

  public activateCityIllusion(ownerX: number, groundY: number, arenaWidth: number): void {
    this.groundY = groundY;
    this.lastOwnerPos = { x: ownerX, y: groundY };
    this.cityActive = true;
    this.cityCooldownPending = false;
    this.stealthTimer = 0;
    this.sniperShotsFiredThisUlt = 0;
    this.npcs = [];
    // Expanding hexagonal holographic scanwave synced to GSAP +40% zoom-out
    this.scanWaves.push({ x: ownerX, y: groundY - 46, life: 0.65, maxLife: 0.65, collapsing: false });

    const span = Math.min(1800, arenaWidth - 260);
    const startX = Math.max(130, Math.min(arenaWidth - 130 - span, ownerX - span * 0.5));
    for (let i = 0; i < ENADER_CONFIG.npcCount; i++) {
      const slotX = startX + (span / (ENADER_CONFIG.npcCount - 1)) * i;
      this.npcs.push({
        id: this.nextNpcId++,
        x: Math.max(100, Math.min(arenaWidth - 100, slotX)),
        y: groundY,
        vx: (i % 2 === 0 ? 1 : -1) * (ENADER_CONFIG.npcSpeed * (0.65 + (i % 3) * 0.16)),
        facing: i % 2 === 0 ? 1 : -1,
        hp: ENADER_CONFIG.npcMaxHp,
        maxHp: ENADER_CONFIG.npcMaxHp,
        shirtColor: NPC_SHIRTS[i % NPC_SHIRTS.length],
        pantsColor: NPC_PANTS[i % NPC_PANTS.length],
        skinColor: 0xe2e8f0,
        walkPhase: i * 1.13,
        wanderTimer: 1.2 + (i % 4) * 0.55,
        flashTimer: 0,
      });
    }
  }

  public canActivateSniper(): boolean {
    return this.cityActive && this.npcs.length > 0 && !this.sniperUnlocked;
  }

  public activateSniper(): boolean {
    if (!this.canActivateSniper()) return false;
    this.sniperActive = true;
    this.sniperUnlocked = true;
    this.sniperFireCooldown = 0;
    this.sniperTelegraphTimer = 0;
    this.sniperShotsFiredThisUlt = 0;
    return true;
  }

  /** Toggles between Scouter Rail-Sniper and Tactical Pistol inside City Illusion after [Q] is unlocked. */
  public toggleWeaponMode(): 'pistol' | 'sniper' | null {
    if (!this.cityActive || this.npcs.length === 0 || !this.sniperUnlocked) return null;
    this.sniperActive = !this.sniperActive;
    if (!this.sniperActive) {
      // Cancel pending laser telegraph cleanly, while preserving cooldown & shot decay (no exploit).
      this.sniperTelegraphTimer = 0;
      this.sniperLockedLine = null;
    }
    return this.sniperActive ? 'sniper' : 'pistol';
  }

  public beginSniperShot(
    originX: number,
    originY: number,
    aimX: number,
    aimY: number,
    arenaWidth: number,
    heroLevel = 1
  ): boolean {
    if (!this.sniperActive || this.sniperFireCooldown > 0 || this.sniperTelegraphTimer > 0) return false;
    const dx = aimX - originX;
    const dy = aimY - originY;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const maxLen = Math.max(arenaWidth, 5400);
    this.sniperLockedLine = {
      x1: originX,
      y1: originY,
      x2: originX + ux * maxLen,
      y2: originY + uy * maxLen,
    };
    const asMult = this.getCityAttackSpeedMult(heroLevel);
    this.sniperTelegraphTimer = ENADER_CONFIG.sniperLaserTelegraph;
    this.sniperFireCooldown = ENADER_CONFIG.sniperFireInterval / asMult;
    return true;
  }

  private spawnNpcShatter(x: number, y: number): void {
    const shards: EnaderNpcShatter['shards'] = [];
    const colors = [0x06b6d4, 0x22d3ee, 0xf59e0b, 0xe2e8f0, 0x312e81];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.3;
      const spd = 85 + (i % 3) * 45;
      shards.push({
        dx: Math.cos(ang) * 8,
        dy: -42 + Math.sin(ang) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        color: colors[i % colors.length],
      });
    }
    this.npcShatters.push({ x, y, life: 0.44, maxLife: 0.44, shards });
    if (this.npcShatters.length > 14) this.npcShatters.shift();
  }

  private onNpcDestroyed(npcX: number, npcY: number): boolean {
    this.pendingNpcDeathCount++;
    this.spawnNpcShatter(npcX, npcY);
    if (this.npcs.length === 0) {
      return this.endCityIllusion();
    }
    return false;
  }

  /**
   * Attempts to intercept damage targeting Enader via the nearest living civilian NPC in front of/near him.
   */
  public interceptDamageNear(
    x: number,
    y: number,
    damage: number,
    radiusPx = 110
  ): { intercepted: boolean; npcKilled: boolean; cityEnded: boolean; npcX: number; npcY: number } {
    if (!this.cityActive || this.npcs.length === 0) {
      return { intercepted: false, npcKilled: false, cityEnded: false, npcX: x, npcY: y };
    }
    let bestIdx = -1;
    let bestDist = radiusPx;
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const d = Math.hypot(npc.x - x, npc.y - 44 - y);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) {
      return { intercepted: false, npcKilled: false, cityEnded: false, npcX: x, npcY: y };
    }
    const npc = this.npcs[bestIdx];
    npc.hp -= damage;
    npc.flashTimer = 0.14;
    let npcKilled = false;
    let cityEnded = false;
    if (npc.hp <= 0) {
      this.npcs.splice(bestIdx, 1);
      npcKilled = true;
      cityEnded = this.onNpcDestroyed(npc.x, npc.y);
    }
    return { intercepted: true, npcKilled, cityEnded, npcX: npc.x, npcY: npc.y };
  }

  /** Damages any NPC inside an AoE / attack hurtbox. Returns number killed and whether city ended. */
  public damageNpcsInBox(
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    damage: number
  ): { hit: number; killed: number; cityEnded: boolean } {
    let hit = 0;
    let killed = 0;
    let cityEnded = false;
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      if (Math.abs(npc.x - cx) <= halfW && Math.abs(npc.y - 44 - cy) <= halfH) {
        hit++;
        npc.hp -= damage;
        npc.flashTimer = 0.14;
        if (npc.hp <= 0) {
          this.npcs.splice(i, 1);
          killed++;
          if (this.onNpcDestroyed(npc.x, npc.y)) {
            cityEnded = true;
          }
        }
      }
    }
    return { hit, killed, cityEnded };
  }

  /** Damages a specific NPC by id (used in PvP). */
  public damageNpcById(
    npcId: number,
    damage: number
  ): { hit: boolean; killed: boolean; cityEnded: boolean; npcX: number; npcY: number } {
    const idx = this.npcs.findIndex((n) => n.id === npcId);
    if (idx < 0) return { hit: false, killed: false, cityEnded: false, npcX: 0, npcY: 0 };
    const npc = this.npcs[idx];
    npc.hp -= damage;
    npc.flashTimer = 0.14;
    let killed = false;
    let cityEnded = false;
    if (npc.hp <= 0) {
      this.npcs.splice(idx, 1);
      killed = true;
      cityEnded = this.onNpcDestroyed(npc.x, npc.y);
    }
    return { hit: true, killed, cityEnded, npcX: npc.x, npcY: npc.y };
  }

  public endCityIllusion(): boolean {
    if (!this.cityActive) return false;
    this.cityActive = false;
    this.sniperActive = false;
    this.sniperUnlocked = false;
    this.sniperTelegraphTimer = 0;
    this.sniperLockedLine = null;
    this.stealthTimer = 0;
    this.sniperShotsFiredThisUlt = 0;
    this.cityCooldownPending = true;
    // Digital desync collapse wave synced with camera zoom-in
    this.scanWaves.push({
      x: this.lastOwnerPos.x,
      y: this.lastOwnerPos.y - 46,
      life: 0.52,
      maxLife: 0.52,
      collapsing: true,
    });
    return true;
  }

  public update(
    dt: number,
    ownerX: number,
    ownerY: number,
    groundY: number,
    arenaWidth: number,
    aimWorld: Vec2,
    threatX: number | null,
    onSniperDischarge: (line: { x1: number; y1: number; x2: number; y2: number }) => void,
    draw = true
  ): void {
    this.clock += dt;
    this.groundY = groundY;
    this.lastOwnerPos = { x: ownerX, y: ownerY };
    this.sniperAimTarget = aimWorld;

    if (this.fireDelayTimer > 0) this.fireDelayTimer = Math.max(0, this.fireDelayTimer - dt);
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloadTimer = 0;
        this.ammo = ENADER_CONFIG.pistolMagSize;
      }
    }
    if (this.stealthTimer > 0) this.stealthTimer = Math.max(0, this.stealthTimer - dt);
    if (this.sniperFireCooldown > 0) {
      this.sniperFireCooldown = Math.max(0, this.sniperFireCooldown - dt);
    }
    if (this.npcKillSpeedTimer > 0) {
      this.npcKillSpeedTimer = Math.max(0, this.npcKillSpeedTimer - dt);
    }

    // Sniper crimson-amber laser telegraph -> instant un-dodgeable white-cyan rail wake + ionized muzzle flash + embers
    if (this.sniperTelegraphTimer > 0 && this.sniperLockedLine) {
      this.sniperTelegraphTimer -= dt;
      if (this.sniperTelegraphTimer <= 0) {
        const line = this.sniperLockedLine;
        this.sniperLockedLine = null;
        this.sniperTelegraphTimer = 0;
        this.sniperTrails.push({ ...line, life: 0.92, maxLife: 0.92 });
        const angle = Math.atan2(line.y2 - line.y1, line.x2 - line.x1);
        this.muzzleFlashes.push({ x: line.x1, y: line.y1, angle, life: 0.28, maxLife: 0.28 });
        // Dissipating chromatic rail embers along the beam
        const dx = line.x2 - line.x1;
        const dy = line.y2 - line.y1;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const emberColors = [0x06b6d4, 0xf59e0b, 0xf8fafc, 0x22d3ee];
        for (let i = 0; i < 16; i++) {
          const dist = 42 + i * 74;
          const side = i % 2 === 0 ? 1 : -1;
          this.railEmbers.push({
            x: line.x1 + ux * dist,
            y: line.y1 + uy * dist,
            vx: -uy * side * (40 + (i % 4) * 18) + ux * 24,
            vy: ux * side * (40 + (i % 4) * 18) - 22,
            life: 0.48 + (i % 3) * 0.1,
            maxLife: 0.58,
            color: emberColors[i % emberColors.length],
          });
        }
        onSniperDischarge(line);
        this.sniperShotsFiredThisUlt++;
      }
    }

    for (let i = this.sniperTrails.length - 1; i >= 0; i--) {
      this.sniperTrails[i].life -= dt;
      if (this.sniperTrails[i].life <= 0) this.sniperTrails.splice(i, 1);
    }
    for (let i = this.scanWaves.length - 1; i >= 0; i--) {
      this.scanWaves[i].life -= dt;
      if (this.scanWaves[i].life <= 0) this.scanWaves.splice(i, 1);
    }
    for (let i = this.npcShatters.length - 1; i >= 0; i--) {
      const sh = this.npcShatters[i];
      sh.life -= dt;
      for (const p of sh.shards) {
        p.dx += p.vx * dt;
        p.dy += p.vy * dt;
        p.vy += 260 * dt;
      }
      if (sh.life <= 0) this.npcShatters.splice(i, 1);
    }
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      this.muzzleFlashes[i].life -= dt;
      if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
    }
    for (let i = this.railEmbers.length - 1; i >= 0; i--) {
      const e = this.railEmbers[i];
      e.life -= dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= 0.94;
      e.vy *= 0.94;
      if (e.life <= 0) this.railEmbers.splice(i, 1);
    }

    // Roaming civilian NPCs (gently intercepting between Enader and nearest threat)
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.flashTimer > 0) npc.flashTimer = Math.max(0, npc.flashTimer - dt);
      npc.wanderTimer -= dt;
      if (npc.wanderTimer <= 0) {
        npc.wanderTimer = 1.1 + ((i * 37) % 10) * 0.14;
        if (threatX !== null) {
          const midX = ownerX + (threatX - ownerX) * (0.25 + (i % 5) * 0.14);
          npc.vx = Math.sign(midX - npc.x || 1) * ENADER_CONFIG.npcSpeed * (0.72 + (i % 3) * 0.12);
        } else {
          npc.vx = (npc.facing === 1 ? -1 : 1) * ENADER_CONFIG.npcSpeed * 0.7;
        }
      }
      npc.x += npc.vx * dt;
      if (npc.x < 90) {
        npc.x = 90;
        npc.vx = Math.abs(npc.vx);
      } else if (npc.x > arenaWidth - 90) {
        npc.x = arenaWidth - 90;
        npc.vx = -Math.abs(npc.vx);
      }
      npc.facing = npc.vx >= 0 ? 1 : -1;
      npc.walkPhase += Math.abs(npc.vx) * dt * 0.06;
    }

    if (draw) this.render(ownerX, ownerY);
  }

  private drawHexWave(g: Graphics, cx: number, cy: number, radius: number, color: number, width: number, alpha: number): void {
    for (let i = 0; i < 6; i++) {
      const a0 = (i * Math.PI) / 3;
      const a1 = ((i + 1) * Math.PI) / 3;
      const x0 = cx + Math.cos(a0) * radius;
      const y0 = cy + Math.sin(a0) * radius * 0.62;
      const x1 = cx + Math.cos(a1) * radius;
      const y1 = cy + Math.sin(a1) * radius * 0.62;
      g.moveTo(x0, y0).lineTo(x1, y1).stroke({ color, width, alpha, cap: 'round' });
    }
  }

  private render(ownerX: number, ownerY: number): void {
    const g = this.gfx;
    g.clear();

    // 1. Expanding / collapsing hexagonal holographic scanwave synced to City Illusion
    for (const w of this.scanWaves) {
      const t = 1 - w.life / w.maxLife;
      const a = Math.max(0, w.life / w.maxLife);
      const r = w.collapsing ? Math.max(24, 520 * (1 - t)) : 36 + 680 * t;
      this.drawHexWave(g, w.x, w.y, r, w.collapsing ? 0xf59e0b : 0x06b6d4, 6 * a + 1.2, a * 0.48);
      this.drawHexWave(g, w.x, w.y, r * 0.82, 0x22d3ee, 2.6 * a + 0.8, a * 0.85);
      this.drawHexWave(g, w.x, w.y, r * 0.64, 0xf8fafc, 1.4 * a + 0.4, a * 0.72);
    }

    // 2. 10 full-scale articulated Enader decoy NPCs (70 HP each) with holographic scanline rims
    const activeIds = new Set<number>();
    const enaderDef = CHARACTER_DEFINITIONS.enader;
    const skelOpts = buildHeroSkeletonOptions('enader');
    for (const npc of this.npcs) {
      activeIds.add(npc.id);
      let fr = this.npcRenderers.get(npc.id);
      if (!fr) {
        fr = new FighterRenderer();
        this.npcRenderers.set(npc.id, fr);
        this.npcLayer.addChild(fr.container);
      }
      const moving = Math.abs(npc.vx) > 15;
      const st = moving ? 'run' : 'idle';
      const stDur = 0.72;
      const stTime = (this.clock + npc.walkPhase * 0.14) % stDur;
      const pose = evaluateTargetPose(st, stTime, stDur, this.clock + npc.walkPhase * 0.12, 0, 'enader', false, false);
      const joints = computeSkeleton(npc.x, npc.y, npc.facing, pose, 1.0, skelOpts);
      fr.container.alpha = 0.94;
      fr.render(
        joints,
        npc.x,
        this.groundY,
        npc.y,
        npc.facing,
        enaderDef.palette,
        1.0,
        {
          ...buildHeroRenderOptions('enader', {
            state: st,
            clock: this.clock + npc.walkPhase * 0.12,
            facing: npc.facing,
            flashWhite: npc.flashTimer > 0,
            energyAura: npc.flashTimer > 0 ? 0.55 : 0.14,
          }),
          enaderAimAngle: npc.facing === 1 ? 0 : Math.PI,
        }
      );

      // Holographic cyan scanline rim + ground node around 70 HP NPC
      const scanOffset = ((this.clock * 48 + npc.id * 17) % 72);
      g.ellipse(npc.x, npc.y - 2, 20, 5.5).stroke({ color: 0x06b6d4, width: 1.5, alpha: 0.48 });
      g.moveTo(npc.x - 16, npc.y - 12 - scanOffset)
        .lineTo(npc.x + 16, npc.y - 12 - scanOffset)
        .stroke({ color: 0x22d3ee, width: 1.4, alpha: 0.45 });

      // Crisp 70 HP bar above decoy head
      const hpRatio = Math.max(0, npc.hp / npc.maxHp);
      g.roundRect(npc.x - 24, npc.y - 108, 48, 5, 2).fill({ color: 0x0f172a, alpha: 0.86 });
      g.roundRect(npc.x - 24, npc.y - 108, 48, 5, 2).stroke({ color: 0x06b6d4, width: 0.9, alpha: 0.55 });
      g.roundRect(npc.x - 23, npc.y - 107, 46 * hpRatio, 3, 1.5).fill({
        color: hpRatio > 0.45 ? 0x06b6d4 : 0xf59e0b,
        alpha: 0.96,
      });
    }
    for (const [id, fr] of this.npcRenderers.entries()) {
      if (!activeIds.has(id)) {
        this.npcLayer.removeChild(fr.container);
        fr.container.destroy({ children: true });
        this.npcRenderers.delete(id);
      }
    }

    // 3. Digital shatter / desync collapse shards when NPCs are destroyed
    for (const sh of this.npcShatters) {
      const a = Math.max(0, sh.life / sh.maxLife);
      g.circle(sh.x, sh.y - 44, 18 + (1 - a) * 32).stroke({ color: 0x06b6d4, width: 2.2 * a, alpha: a * 0.72 });
      for (const p of sh.shards) {
        g.rect(sh.x + p.dx - 3, sh.y + p.dy - 2, 6, 4).fill({ color: p.color, alpha: a * 0.92 });
      }
    }

    // 4. Layered pistol bullet cyan/amber tracers (outer glow + bright mid + white core!)
    for (const b of this.bullets) {
      const col = b.isCrit ? 0xfacc15 : b.isFinalRound ? 0xf59e0b : 0x06b6d4;
      if (b.trail.length >= 2) {
        for (let i = 1; i < b.trail.length; i++) {
          const a = i / b.trail.length;
          g.moveTo(b.trail[i - 1].x, b.trail[i - 1].y)
            .lineTo(b.trail[i].x, b.trail[i].y)
            .stroke({ color: col, width: 7.4 * a + 1.2, alpha: a * 0.32, cap: 'round' });
          g.moveTo(b.trail[i - 1].x, b.trail[i - 1].y)
            .lineTo(b.trail[i].x, b.trail[i].y)
            .stroke({ color: col, width: 3.1 * a + 0.8, alpha: a * 0.88, cap: 'round' });
          g.moveTo(b.trail[i - 1].x, b.trail[i - 1].y)
            .lineTo(b.trail[i].x, b.trail[i].y)
            .stroke({ color: 0xf8fafc, width: 1.3 * a + 0.4, alpha: a * 0.96, cap: 'round' });
        }
      }
      g.circle(b.x, b.y, b.isCrit || b.isFinalRound ? 8.5 : 6.2).fill({ color: col, alpha: 0.36 });
      g.circle(b.x, b.y, b.isCrit || b.isFinalRound ? 4.4 : 3.2).fill({ color: 0xf8fafc, alpha: 0.99 });
    }

    // 5. Live crimson-amber targeting laser with micro-pulse flicker while Scouter Sniper is active
    if (this.sniperActive) {
      const originX = ownerX;
      const originY = ownerY - 50;
      const flicker = 0.78 + Math.sin(this.clock * 62) * 0.14 + Math.cos(this.clock * 37) * 0.08;
      if (this.sniperLockedLine && this.sniperTelegraphTimer > 0) {
        const pulse = 0.68 + Math.sin(this.clock * 54) * 0.32;
        g.moveTo(this.sniperLockedLine.x1, this.sniperLockedLine.y1)
          .lineTo(this.sniperLockedLine.x2, this.sniperLockedLine.y2)
          .stroke({ color: 0xdc2626, width: 10.5, alpha: 0.32 * pulse });
        g.moveTo(this.sniperLockedLine.x1, this.sniperLockedLine.y1)
          .lineTo(this.sniperLockedLine.x2, this.sniperLockedLine.y2)
          .stroke({ color: 0xf59e0b, width: 4.2, alpha: 0.86 * pulse });
        g.moveTo(this.sniperLockedLine.x1, this.sniperLockedLine.y1)
          .lineTo(this.sniperLockedLine.x2, this.sniperLockedLine.y2)
          .stroke({ color: 0xfef2f2, width: 1.6, alpha: 0.98 });
      } else {
        const dx = this.sniperAimTarget.x - originX;
        const dy = this.sniperAimTarget.y - originY;
        const len = Math.hypot(dx, dy) || 1;
        const ex = originX + (dx / len) * 5200;
        const ey = originY + (dy / len) * 5200;
        const baseA = (this.sniperFireCooldown > 0 ? 0.25 : 0.72) * flicker;
        g.moveTo(originX, originY).lineTo(ex, ey).stroke({
          color: 0xdc2626,
          width: 4.8,
          alpha: baseA * 0.32,
        });
        g.moveTo(originX, originY).lineTo(ex, ey).stroke({
          color: 0xf59e0b,
          width: 1.9,
          alpha: baseA * 0.88,
        });
        g.moveTo(originX, originY).lineTo(ex, ey).stroke({
          color: 0xfef2f2,
          width: 0.85,
          alpha: baseA * 0.92,
        });
      }
    }

    // 6. Multi-ring ionized muzzle flash on [Q] sniper discharge
    for (const mf of this.muzzleFlashes) {
      const t = 1 - mf.life / mf.maxLife;
      const a = Math.max(0, mf.life / mf.maxLife);
      const ux = Math.cos(mf.angle);
      const uy = Math.sin(mf.angle);
      for (let ring = 0; ring < 3; ring++) {
        const dist = 12 + ring * 18 + t * 24;
        const rx = mf.x + ux * dist;
        const ry = mf.y + uy * dist;
        const r = (18 - ring * 3.5) * (0.65 + t * 0.65);
        g.circle(rx, ry, r).stroke({
          color: ring === 1 ? 0xf59e0b : 0x06b6d4,
          width: (3.2 - ring * 0.7) * a,
          alpha: a * 0.85,
        });
      }
      g.circle(mf.x + ux * 8, mf.y + uy * 8, 12 * a).fill({ color: 0xf8fafc, alpha: a * 0.92 });
    }

    // 7. Layered white-cyan supersonic undodgeable rail wake
    for (const tr of this.sniperTrails) {
      const a = Math.max(0, tr.life / tr.maxLife);
      g.moveTo(tr.x1, tr.y1).lineTo(tr.x2, tr.y2).stroke({
        color: 0x06b6d4,
        width: 24 * a + 4,
        alpha: a * 0.28,
        cap: 'round',
      });
      g.moveTo(tr.x1, tr.y1).lineTo(tr.x2, tr.y2).stroke({
        color: 0x22d3ee,
        width: 12 * a + 2,
        alpha: a * 0.6,
        cap: 'round',
      });
      g.moveTo(tr.x1, tr.y1).lineTo(tr.x2, tr.y2).stroke({
        color: 0xf8fafc,
        width: 5.8 * a + 1.2,
        alpha: a * 0.98,
        cap: 'round',
      });
    }

    // 8. Dissipating chromatic embers along rail wake
    for (const e of this.railEmbers) {
      const a = Math.max(0, e.life / e.maxLife);
      g.circle(e.x, e.y, 2.8 * a + 0.8).fill({ color: e.color, alpha: a * 0.9 });
    }
  }
}
