import { Container, Graphics } from 'pixi.js';
import { PIXELS_PER_METER } from '../arena';
import type { Vec2 } from '../types';

export const ENADER_CONFIG = {
  baseHp: 260,
  pistolMagSize: 8,
  pistolRangePx: 25 * PIXELS_PER_METER, // 25m = 1250px
  pistolFireInterval: 0.15,
  pistolReloadSeconds: 2.0,
  pistolBulletSpeed: 1750,
  npcCount: 10,
  npcMaxHp: 150, // User-confirmed sustainable 150 HP per NPC (1,500 total)
  npcSpeed: 175,
  stealthDuration: 5.0, // Vulnerable stealth: invisible + speed boost, still hittable!
  stealthSpeedBonus: 0.32,
  cityCooldownAfterEnd: 10.0,
  sniperCooldown: 15.0,
  sniperFireInterval: 2.0,
  sniperLaserTelegraph: 0.28,
  sniperDamageMult: 2.95,
  sniperVisionZoomMult: 1.55,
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
  sniperFireCd: number;
  sniperCharging: boolean;
}

const NPC_SHIRTS = [0x38bdf8, 0x94a3b8, 0x64748b, 0x0ea5e9, 0x475569, 0x22d3ee, 0xe2e8f0, 0x0891b2];
const NPC_PANTS = [0x0f172a, 0x1e293b, 0x334155, 0x1e3a5f];

/**
 * Modular controller for Enader (SS Marksman, extra-rare gachaWeight 0.25):
 * - 8-bullet pistol (25m, 0.15s interval, 2.0s reload)
 * - E: City Illusion backdrop takeover + 10 roaming civilian NPCs (150 HP each) that body-block
 *      projectiles & skills; Enader gains 5s stealth (invisible + speed boost, still hittable!).
 *      Ends only when all 10 NPCs are defeated.
 * - Q: Scouter Sniper mode (100 Energy, 15s CD, requires City Illusion active):
 *      sheds backpack, switches shades -> Scouter, pistol -> global un-dodgeable rail sniper
 *      with red laser telegraph, map-wide vision, 2.0s interval, and white vapor bullet trail.
 */
export class EnaderController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public ammo: number = ENADER_CONFIG.pistolMagSize;
  public fireDelayTimer = 0;
  public reloadTimer = 0;

  public cityActive = false;
  public cityCooldownPending = false;
  public stealthTimer = 0;
  public sniperActive = false;
  public sniperFireCooldown = 0;
  public sniperTelegraphTimer = 0;
  public sniperAimTarget: Vec2 = { x: 2800, y: 510 };
  public sniperLockedLine: { x1: number; y1: number; x2: number; y2: number } | null = null;

  public npcs: EnaderCityNpc[] = [];
  public bullets: EnaderBullet[] = [];
  public sniperTrails: EnaderSniperTrail[] = [];

  private nextNpcId = 1;
  private clock = 0;
  private groundY = 560;

  constructor() {
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.ammo = ENADER_CONFIG.pistolMagSize;
    this.fireDelayTimer = 0;
    this.reloadTimer = 0;
    this.cityActive = false;
    this.cityCooldownPending = false;
    this.stealthTimer = 0;
    this.sniperActive = false;
    this.sniperFireCooldown = 0;
    this.sniperTelegraphTimer = 0;
    this.sniperLockedLine = null;
    this.npcs = [];
    this.bullets = [];
    this.sniperTrails = [];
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
      sniperFireCd: Math.max(0, this.sniperFireCooldown),
      sniperCharging: this.sniperTelegraphTimer > 0,
    };
  }

  public canFirePistol(): boolean {
    return !this.sniperActive && this.reloadTimer <= 0 && this.fireDelayTimer <= 0 && this.ammo > 0;
  }

  public startReload(): void {
    if (this.reloadTimer > 0) return;
    this.reloadTimer = ENADER_CONFIG.pistolReloadSeconds;
    this.ammo = 0;
  }

  public firePistol(
    originX: number,
    originY: number,
    aimX: number,
    aimY: number,
    damage: number,
    isCrit: boolean
  ): boolean {
    if (!this.canFirePistol()) return false;
    const dx = aimX - originX;
    const dy = aimY - originY;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    this.bullets.push({
      x: originX,
      y: originY,
      vx: ux * ENADER_CONFIG.pistolBulletSpeed,
      vy: uy * ENADER_CONFIG.pistolBulletSpeed,
      originX,
      originY,
      damage,
      isCrit,
      life: 1.2,
      trail: [{ x: originX, y: originY }],
    });
    this.ammo = Math.max(0, this.ammo - 1);
    this.fireDelayTimer = ENADER_CONFIG.pistolFireInterval;
    if (this.ammo <= 0) {
      this.reloadTimer = ENADER_CONFIG.pistolReloadSeconds;
    }
    return true;
  }

  public activateCityIllusion(ownerX: number, groundY: number, arenaWidth: number): void {
    this.groundY = groundY;
    this.cityActive = true;
    this.cityCooldownPending = false;
    this.stealthTimer = ENADER_CONFIG.stealthDuration;
    this.npcs = [];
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
    return this.cityActive && this.npcs.length > 0 && !this.sniperActive;
  }

  public activateSniper(): boolean {
    if (!this.canActivateSniper()) return false;
    this.sniperActive = true;
    this.sniperFireCooldown = 0;
    this.sniperTelegraphTimer = 0;
    return true;
  }

  public beginSniperShot(originX: number, originY: number, aimX: number, aimY: number, arenaWidth: number): boolean {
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
    this.sniperTelegraphTimer = ENADER_CONFIG.sniperLaserTelegraph;
    this.sniperFireCooldown = ENADER_CONFIG.sniperFireInterval;
    return true;
  }

  /**
   * Attempts to intercept damage targeting Enader via the nearest living civilian NPC in front of/near him.
   * Returns true if an NPC absorbed the hit (and damages that NPC).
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
      if (this.npcs.length === 0) {
        cityEnded = this.endCityIllusion();
      }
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
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      if (Math.abs(npc.x - cx) <= halfW && Math.abs(npc.y - 44 - cy) <= halfH) {
        hit++;
        npc.hp -= damage;
        npc.flashTimer = 0.14;
        if (npc.hp <= 0) {
          this.npcs.splice(i, 1);
          killed++;
        }
      }
    }
    const cityEnded = killed > 0 && this.npcs.length === 0 ? this.endCityIllusion() : false;
    return { hit, killed, cityEnded };
  }

  public endCityIllusion(): boolean {
    if (!this.cityActive) return false;
    this.cityActive = false;
    this.sniperActive = false;
    this.sniperTelegraphTimer = 0;
    this.sniperLockedLine = null;
    this.stealthTimer = 0;
    this.cityCooldownPending = true;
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

    // Sniper red laser telegraph -> instant un-dodgeable white vapor beam
    if (this.sniperTelegraphTimer > 0 && this.sniperLockedLine) {
      this.sniperTelegraphTimer -= dt;
      if (this.sniperTelegraphTimer <= 0) {
        const line = this.sniperLockedLine;
        this.sniperLockedLine = null;
        this.sniperTelegraphTimer = 0;
        this.sniperTrails.push({ ...line, life: 0.9, maxLife: 0.9 });
        onSniperDischarge(line);
      }
    }

    for (let i = this.sniperTrails.length - 1; i >= 0; i--) {
      this.sniperTrails[i].life -= dt;
      if (this.sniperTrails[i].life <= 0) this.sniperTrails.splice(i, 1);
    }

    // Roaming civilian NPCs (gently intercepting between Enader and nearest threat)
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.flashTimer > 0) npc.flashTimer = Math.max(0, npc.flashTimer - dt);
      npc.wanderTimer -= dt;
      if (npc.wanderTimer <= 0) {
        npc.wanderTimer = 1.1 + ((i * 37) % 10) * 0.14;
        if (threatX !== null) {
          // Body-block loosely along the line between Enader and the enemy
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

  private render(ownerX: number, ownerY: number): void {
    const g = this.gfx;
    g.clear();

    // 10 ordinary-clothed city NPCs
    for (const npc of this.npcs) {
      const stride = Math.sin(npc.walkPhase) * 9;
      const flash = npc.flashTimer > 0;
      const shirt = flash ? 0xffffff : npc.shirtColor;
      const pants = flash ? 0xffffff : npc.pantsColor;

      g.ellipse(npc.x, this.groundY + 2, 14, 4).fill({ color: 0x020617, alpha: 0.42 });
      // Legs
      g.moveTo(npc.x, npc.y - 22).lineTo(npc.x - stride, npc.y).stroke({ color: pants, width: 4.5 });
      g.moveTo(npc.x, npc.y - 22).lineTo(npc.x + stride, npc.y).stroke({ color: pants, width: 4.5 });
      // Torso jacket
      g.roundRect(npc.x - 7, npc.y - 46, 14, 25, 4).fill({ color: shirt, alpha: 0.96 });
      // Arms
      g.moveTo(npc.x - 6, npc.y - 43).lineTo(npc.x - 9 + stride * 0.5, npc.y - 25).stroke({ color: shirt, width: 3.5 });
      g.moveTo(npc.x + 6, npc.y - 43).lineTo(npc.x + 9 - stride * 0.5, npc.y - 25).stroke({ color: shirt, width: 3.5 });
      // Head
      g.circle(npc.x, npc.y - 54, 7.5).fill({ color: flash ? 0xffffff : npc.skinColor });
      g.circle(npc.x, npc.y - 54, 7.5).stroke({ color: 0x0f172a, width: 1.5 });
      // HP bar (150 HP each)
      const hpRatio = Math.max(0, npc.hp / npc.maxHp);
      g.rect(npc.x - 18, npc.y - 72, 36, 4.5).fill({ color: 0x020617, alpha: 0.78 });
      g.rect(npc.x - 17, npc.y - 71, 34 * hpRatio, 2.5).fill({
        color: hpRatio > 0.45 ? 0x22d3ee : 0xf43f5e,
      });
    }

    // Pistol bullet cyan trails
    for (const b of this.bullets) {
      if (b.trail.length >= 2) {
        for (let i = 1; i < b.trail.length; i++) {
          const a = i / b.trail.length;
          g.moveTo(b.trail[i - 1].x, b.trail[i - 1].y)
            .lineTo(b.trail[i].x, b.trail[i].y)
            .stroke({ color: b.isCrit ? 0xfef08a : 0x22d3ee, width: 2.5 * a + 0.8, alpha: a * 0.9 });
        }
      }
      g.circle(b.x, b.y, b.isCrit ? 4.5 : 3.2).fill({ color: 0xecfeff });
    }

    // Live red laser sight while Scouter Sniper is active
    if (this.sniperActive) {
      const originX = ownerX;
      const originY = ownerY - 50;
      if (this.sniperLockedLine && this.sniperTelegraphTimer > 0) {
        const pulse = 0.65 + Math.sin(this.clock * 45) * 0.35;
        g.moveTo(this.sniperLockedLine.x1, this.sniperLockedLine.y1)
          .lineTo(this.sniperLockedLine.x2, this.sniperLockedLine.y2)
          .stroke({ color: 0xef4444, width: 3.5, alpha: pulse });
        g.moveTo(this.sniperLockedLine.x1, this.sniperLockedLine.y1)
          .lineTo(this.sniperLockedLine.x2, this.sniperLockedLine.y2)
          .stroke({ color: 0xfecaca, width: 1.2, alpha: 0.95 });
      } else {
        const dx = this.sniperAimTarget.x - originX;
        const dy = this.sniperAimTarget.y - originY;
        const len = Math.hypot(dx, dy) || 1;
        const ex = originX + (dx / len) * 5200;
        const ey = originY + (dy / len) * 5200;
        g.moveTo(originX, originY).lineTo(ex, ey).stroke({
          color: 0xef4444,
          width: 1.6,
          alpha: this.sniperFireCooldown > 0 ? 0.25 : 0.65,
        });
      }
    }

    // White vapor trails left by fired sniper rounds
    for (const tr of this.sniperTrails) {
      const a = Math.max(0, tr.life / tr.maxLife);
      g.moveTo(tr.x1, tr.y1).lineTo(tr.x2, tr.y2).stroke({
        color: 0x67e8f9,
        width: 14 * a + 2,
        alpha: a * 0.38,
      });
      g.moveTo(tr.x1, tr.y1).lineTo(tr.x2, tr.y2).stroke({
        color: 0xffffff,
        width: 6 * a + 1,
        alpha: a * 0.92,
      });
    }
  }
}
