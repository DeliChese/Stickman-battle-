import { Container, Graphics } from 'pixi.js';
import { EnemyArchetype, FighterPalette } from '../types';

export interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  colorOuter: number;
  colorCore: number;
  kind: 'orb' | 'groundWave';
  life: number;
  hitPlayer: boolean;
}

export interface HazardTelegraph {
  kind: 'pillar' | 'laser' | 'lightning' | 'aerialLightning';
  x: number;
  y: number;
  width: number; // pillar radius OR laser span
  dir: 1 | -1;
  timer: number;
  warnDuration: number;
  activeDuration: number;
  damage: number;
  color: number;
  hitPlayer: boolean;
  pierceStormDome?: boolean; // Boss Phase 2 aerial thunder can challenge Aether's W/S flight!
}

export interface BossProfile {
  archetype: 'boss_kurogane' | 'boss_vexa' | 'boss_raiden';
  name: string;
  subtitle: string;
  palette: FighterPalette;
  hpMult: number;
  armor: number;
  magicArmor: number;
  dodgeChance: number;
  blockChance: number;
}

export const BOSS_PROFILES: BossProfile[] = [
  {
    archetype: 'boss_kurogane',
    name: 'KUROGANE — THIẾT GIÁP MA TƯỚNG',
    subtitle: 'Chấn Địa Sóng Lửa • Cột Lửa Phase 2',
    palette: {
      core: 0x18070c,
      outline: 0xff3b2f,
      glow: 0xdc2626,
      slashOuter: 0x991b1b,
      slashMid: 0xf97316,
      slashCore: 0xfef08a,
      eye: 0xfef08a,
      aura: 0xff3b2f,
      bladeEdge: 0xfef08a,
      bladeHilt: 0x450a0a,
    },
    hpMult: 1.15,
    armor: 22,
    magicArmor: 10,
    dodgeChance: 0.14,
    blockChance: 0.48,
  },
  {
    archetype: 'boss_vexa',
    name: 'VEXA — HUYẾT NGUYỆT MA SƯ',
    subtitle: 'Mưa Huyết Cầu • Tia Laser Quét Sàn',
    palette: {
      core: 0x15061c,
      outline: 0xe11d48,
      glow: 0xbe123c,
      slashOuter: 0x881337,
      slashMid: 0xf43f5e,
      slashCore: 0xffe4e6,
      eye: 0xfef08a,
      aura: 0xe11d48,
      bladeEdge: 0xfda4af,
      bladeHilt: 0x4c0519,
    },
    hpMult: 1.0,
    armor: 8,
    magicArmor: 24,
    dodgeChance: 0.28,
    blockChance: 0.25,
  },
  {
    archetype: 'boss_raiden',
    name: 'RAIDEN-X — LÔI THẦN DIỆT THẾ',
    subtitle: 'Tốc Biến Sấm Sét • Thiên Lôi Trận',
    palette: {
      core: 0x061224,
      outline: 0x38bdf8,
      glow: 0x0284c7,
      slashOuter: 0x1d4ed8,
      slashMid: 0x60a5fa,
      slashCore: 0xffffff,
      eye: 0xfef08a,
      aura: 0x38bdf8,
      bladeEdge: 0xe0f2fe,
      bladeHilt: 0x0c4a6e,
    },
    hpMult: 1.08,
    armor: 14,
    magicArmor: 18,
    dodgeChance: 0.36,
    blockChance: 0.34,
  },
];

export const SHIELD_ENEMY_PALETTE: FighterPalette = {
  core: 0x101820,
  outline: 0x38bdf8,
  glow: 0x0284c7,
  slashOuter: 0x1e3a8a,
  slashMid: 0x60a5fa,
  slashCore: 0xe0f2fe,
  eye: 0xbae6fd,
  aura: 0x38bdf8,
  bladeEdge: 0xe0f2fe,
  bladeHilt: 0x1e293b,
};

export const RANGER_ENEMY_PALETTE: FighterPalette = {
  core: 0x0d1a14,
  outline: 0x34d399,
  glow: 0x059669,
  slashOuter: 0x065f46,
  slashMid: 0x6ee7b7,
  slashCore: 0xecfdf5,
  eye: 0xfef08a,
  aura: 0x34d399,
  bladeEdge: 0xa7f3d0,
  bladeHilt: 0x064e3b,
};

export interface BossHazardContext {
  playerX: number;
  playerY: number;
  playerInvincible: boolean;
  playerStormDomeActive?: boolean;
  playerDodging: boolean;
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  clock: number;
  damagePlayer: (rawDmg: number, knockbackDir: 1 | -1, label: string) => void;
  triggerPerfectDodge: (sourceX: number, sourceY: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  playBurst: () => void;
}

export class EnemyHazardsManager {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  public projectiles: EnemyProjectile[] = [];
  public hazards: HazardTelegraph[] = [];

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public clear(): void {
    this.projectiles = [];
    this.hazards = [];
    this.gfx.clear();
  }

  public spawnRangerOrb(x: number, y: number, targetX: number, targetY: number, damage: number, colorOuter = 0x10b981): void {
    const dx = targetX - x;
    const dy = targetY - y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 520;
    this.projectiles.push({
      x,
      y,
      vx: (dx / len) * speed,
      vy: Math.max(-180, Math.min(180, (dy / len) * speed)),
      radius: 13,
      damage,
      colorOuter,
      colorCore: 0xfef08a,
      kind: 'orb',
      life: 2.6,
      hitPlayer: false,
    });
  }

  public spawnGroundShockwave(x: number, groundY: number, dir: 1 | -1, damage: number, colorOuter = 0xf97316): void {
    this.projectiles.push({
      x: x + dir * 32,
      y: groundY - 14,
      vx: dir * 460,
      vy: 0,
      radius: 26,
      damage,
      colorOuter,
      colorCore: 0xfef08a,
      kind: 'groundWave',
      life: 1.9,
      hitPlayer: false,
    });
  }

  public spawnPillarHazard(
    x: number,
    groundY: number,
    damage: number,
    kind: 'pillar' | 'lightning',
    warnSec = 0.88,
    pierceStormDome = false
  ): void {
    this.hazards.push({
      kind,
      x,
      y: groundY,
      width: kind === 'lightning' ? 46 : 54,
      dir: 1,
      timer: 0,
      warnDuration: warnSec,
      activeDuration: 0.32,
      damage,
      color: kind === 'lightning' ? 0x38bdf8 : 0xf97316,
      hitPlayer: false,
      pierceStormDome,
    });
  }

  /** Boss Phase 2 high-altitude horizontal lightning arc aimed at flying player altitude — dodgeable via W/S! */
  public spawnAerialLightningArc(
    centerX: number,
    altitudeY: number,
    damage: number,
    warnSec = 0.92
  ): void {
    this.hazards.push({
      kind: 'aerialLightning',
      x: centerX,
      y: altitudeY,
      width: 520, // Half-span left & right
      dir: 1,
      timer: 0,
      warnDuration: warnSec,
      activeDuration: 0.34,
      damage,
      color: 0x38bdf8,
      hitPlayer: false,
      pierceStormDome: true,
    });
  }

  public spawnSweepLaser(x: number, y: number, dir: 1 | -1, damage: number): void {
    this.hazards.push({
      kind: 'laser',
      x,
      y,
      width: 680,
      dir,
      timer: 0,
      warnDuration: 0.85,
      activeDuration: 0.42,
      damage,
      color: 0xf43f5e,
      hitPlayer: false,
    });
  }

  public getBossProfileForWave(wave: number, bossRushIndex: number, isBossRush: boolean): BossProfile {
    const idx = isBossRush ? bossRushIndex : Math.max(0, Math.floor(wave / 3) - 1);
    return BOSS_PROFILES[idx % BOSS_PROFILES.length];
  }

  /** Trigger archetype-specific ranged / Boss Phase 1 & Phase 2 signature attacks! */
  public tryExecuteSpecialAI(
    archetype: EnemyArchetype,
    ex: number,
    ey: number,
    eFacing: 1 | -1,
    hpRatio: number,
    playerX: number,
    playerY: number,
    groundY: number,
    wave: number,
    announce: (text: string, color: number) => void
  ): boolean {
    const phase2 = hpRatio <= 0.5;
    const baseDmg = 14 + wave * 1.4;

    if (archetype === 'ranger') {
      this.spawnRangerOrb(ex + eFacing * 24, ey - 52, playerX, playerY - 48, Math.round(baseDmg), 0x10b981);
      return true;
    }

    if (archetype === 'boss_kurogane') {
      // Kurogane: Ground Fire Shockwave (both sides in Phase 2 + Fire Pillars!)
      this.spawnGroundShockwave(ex, groundY, eFacing, Math.round(baseDmg * 1.35), 0xf97316);
      if (phase2) {
        this.spawnGroundShockwave(ex, groundY, (eFacing * -1) as 1 | -1, Math.round(baseDmg * 1.35), 0xf97316);
        this.spawnPillarHazard(playerX, groundY, Math.round(baseDmg * 1.4), 'pillar', 0.82);
        this.spawnPillarHazard(playerX + eFacing * 150, groundY, Math.round(baseDmg * 1.4), 'pillar', 0.96);
        announce('KUROGANE: CHẤN ĐỊA HỎA TRỤ!', 0xf97316);
      } else {
        announce('KUROGANE: SÓNG LỬA CHẤN ĐỊA!', 0xfb923c);
      }
      return true;
    }

    if (archetype === 'boss_vexa') {
      // Vexa: Blood Orb Volley OR Floor Sweeping Laser!
      if (Math.random() < (phase2 ? 0.55 : 0.4)) {
        this.spawnSweepLaser(ex + eFacing * 22, groundY - 44, eFacing, Math.round(baseDmg * 1.55));
        announce('VEXA: TIA HUYẾT LASER — NHẢY / NÉ!', 0xf43f5e);
      } else {
        const count = phase2 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) * 0.5) * 34;
          this.spawnRangerOrb(ex + eFacing * 26, ey - 54 + offset * 0.3, playerX, playerY - 48 + offset, Math.round(baseDmg * 1.05), 0xe11d48);
        }
        announce('VEXA: MƯA HUYẾT CẦU!', 0xfb7185);
      }
      return true;
    }

    if (archetype === 'boss_raiden') {
      // Raiden-X: Multi-pillar Thunder Storm array targeting player zone!
      const bolts = phase2 ? 4 : 3;
      const playerAirborneHigh = groundY - playerY > 75;
      for (let i = 0; i < bolts; i++) {
        const offsetX = (i - (bolts - 1) * 0.5) * 125;
        this.spawnPillarHazard(
          playerX + offsetX,
          groundY,
          Math.round(baseDmg * 1.35),
          'lightning',
          0.78 + i * 0.12,
          phase2
        );
      }
      if (phase2 && playerAirborneHigh) {
        // Horizontal Sky-Bolt at player's flying altitude -> dodgeable with W/S!
        const altY = Math.max(85, Math.min(groundY - 75, playerY - 42));
        this.spawnAerialLightningArc(playerX, altY, Math.round(baseDmg * 1.25), 0.92);
        announce('RAIDEN-X PHASE 2: SÉT TRỜI XUYÊN KHÔNG — NÉ [W/S]!', 0xfef08a);
      } else {
        announce(phase2 ? 'RAIDEN-X PHASE 2: THIÊN LÔI DIỆT THẾ!' : 'RAIDEN-X: THIÊN LÔI TRẬN!', 0x38bdf8);
      }
      return true;
    }

    return false;
  }

  public update(dt: number, ctx: BossHazardContext): void {
    // 1. Update Enemy Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (!p.hitPlayer) {
        const py = p.kind === 'groundWave' ? ctx.playerY - 18 : ctx.playerY - 48;
        const hitX = Math.abs(p.x - ctx.playerX) <= p.radius + 18;
        const hitY = p.kind === 'groundWave' ? ctx.groundY - ctx.playerY < 46 : Math.abs(p.y - py) <= p.radius + 36;
        if (hitX && hitY) {
          p.hitPlayer = true;
          if (ctx.playerDodging || ctx.playerInvincible) {
            if (ctx.playerDodging) {
              ctx.triggerPerfectDodge(p.x, p.y);
            }
          } else {
            ctx.damagePlayer(p.damage, Math.sign(p.vx) >= 0 ? 1 : -1, p.kind === 'groundWave' ? 'SÓNG LỬA!' : 'ĐẠN PHÉP!');
          }
          if (p.kind === 'orb') p.life = 0;
        }
      }

      if (p.life <= 0 || p.x < ctx.arenaLeft - 80 || p.x > ctx.arenaRight + 80) {
        this.projectiles.splice(i, 1);
      }
    }

    // 2. Update Telegraphed Pillars, Lasers & Thunderbolts
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      const prevTimer = h.timer;
      h.timer += dt;

      if (prevTimer < h.warnDuration && h.timer >= h.warnDuration) {
        ctx.playBurst();
        ctx.addShake(h.kind === 'laser' ? 14 : 11);
        ctx.spawnAuraRing(h.x, h.y - 16, h.color, h.kind === 'laser' ? 88 : h.width * 1.4);
      }

      if (h.timer >= h.warnDuration && h.timer <= h.warnDuration + h.activeDuration && !h.hitPlayer) {
        let hit = false;
        if (h.kind === 'laser') {
          const dx = (ctx.playerX - h.x) * h.dir;
          hit = dx >= 0 && dx <= h.width && Math.abs(ctx.playerY - 44 - h.y) <= 44;
        } else if (h.kind === 'aerialLightning') {
          // Horizontal sky-arc at flying altitude: dodge by flying UP (W) or DOWN (S) out of ±44px band!
          hit = Math.abs(ctx.playerX - h.x) <= h.width && Math.abs(ctx.playerY - 44 - h.y) <= 44;
        } else if (h.kind === 'lightning' && h.pierceStormDome) {
          // Raiden-X Phase 2 vertical lightning strikes full sky height!
          hit = Math.abs(ctx.playerX - h.x) <= h.width && ctx.groundY - ctx.playerY < 420;
        } else {
          hit = Math.abs(ctx.playerX - h.x) <= h.width && ctx.groundY - ctx.playerY < 165;
        }

        if (hit) {
          h.hitPlayer = true;
          const domeBlocked = Boolean(ctx.playerStormDomeActive) && !h.pierceStormDome;
          if (ctx.playerDodging || ctx.playerInvincible || domeBlocked) {
            if (ctx.playerDodging) ctx.triggerPerfectDodge(ctx.playerX, ctx.playerY - 48);
          } else {
            ctx.damagePlayer(
              h.damage,
              h.kind === 'laser' ? h.dir : ctx.playerX >= h.x ? 1 : -1,
              h.kind === 'laser'
                ? 'HUYẾT LASER!'
                : h.kind === 'aerialLightning'
                ? 'SÉT TRỜI [NÉ W/S]!'
                : h.kind === 'lightning'
                ? 'THIÊN LÔI!'
                : 'HỎA TRỤ!'
            );
          }
        }
      }

      if (h.timer >= h.warnDuration + h.activeDuration) {
        this.hazards.splice(i, 1);
      }
    }

    this.render(ctx.clock);
  }

  private render(clock: number): void {
    const g = this.gfx;
    g.clear();

    // Render Projectiles
    for (const p of this.projectiles) {
      if (p.kind === 'groundWave') {
        const pulse = 0.9 + Math.sin(clock * 26) * 0.14;
        const dir = Math.sign(p.vx) || 1;
        g.poly([
          p.x - dir * 32, p.y + 14,
          p.x + dir * 18, p.y - 36 * pulse,
          p.x + dir * 30, p.y + 14,
        ]).fill({ color: p.colorOuter, alpha: 0.72 });
        g.poly([
          p.x - dir * 16, p.y + 14,
          p.x + dir * 12, p.y - 24 * pulse,
          p.x + dir * 20, p.y + 14,
        ]).fill({ color: p.colorCore, alpha: 0.95 });
      } else {
        g.circle(p.x, p.y, p.radius * 1.7).fill({ color: p.colorOuter, alpha: 0.32 });
        g.circle(p.x, p.y, p.radius).fill({ color: p.colorOuter, alpha: 0.85 });
        g.circle(p.x, p.y, p.radius * 0.5).fill({ color: p.colorCore, alpha: 0.98 });
      }
    }

    // Render Telegraphs & Active Pillars/Lasers
    for (const h of this.hazards) {
      const isActive = h.timer >= h.warnDuration;
      if (!isActive) {
        const frac = Math.min(1, h.timer / Math.max(0.01, h.warnDuration));
        const blink = 0.45 + Math.sin(clock * 32) * 0.35;
        if (h.kind === 'laser') {
          const ex = h.x + h.dir * h.width;
          g.moveTo(h.x, h.y).lineTo(ex, h.y).stroke({ width: 4, color: h.color, alpha: blink });
          g.moveTo(h.x, h.y).lineTo(ex, h.y).stroke({ width: 14 * frac, color: h.color, alpha: 0.18 });
        } else if (h.kind === 'aerialLightning') {
          const x1 = h.x - h.width;
          const x2 = h.x + h.width;
          g.moveTo(x1, h.y).lineTo(x2, h.y).stroke({ width: 4, color: 0xfef08a, alpha: blink });
          g.rect(x1, h.y - 36 * frac, h.width * 2, 72 * frac).fill({ color: 0x38bdf8, alpha: 0.14 });
        } else {
          g.ellipse(h.x, h.y - 3, h.width, 14).stroke({ width: 2.5, color: h.color, alpha: 0.8 });
          g.ellipse(h.x, h.y - 3, h.width * frac, 14 * frac).fill({ color: h.color, alpha: 0.25 });
        }
      } else {
        const a = Math.max(0, 1 - (h.timer - h.warnDuration) / Math.max(0.01, h.activeDuration));
        if (h.kind === 'laser') {
          const ex = h.x + h.dir * h.width;
          g.moveTo(h.x, h.y).lineTo(ex, h.y).stroke({ width: 42 * a, color: h.color, alpha: 0.45 * a, cap: 'round' });
          g.moveTo(h.x, h.y).lineTo(ex, h.y).stroke({ width: 16 * a, color: 0xffffff, alpha: 0.96 * a, cap: 'round' });
        } else if (h.kind === 'aerialLightning') {
          const x1 = h.x - h.width;
          const x2 = h.x + h.width;
          g.moveTo(x1, h.y).lineTo(x2, h.y).stroke({ width: 34 * a, color: 0x38bdf8, alpha: 0.48 * a, cap: 'round' });
          const segs = 16;
          g.moveTo(x1, h.y);
          for (let s = 1; s < segs; s++) {
            const t = s / segs;
            const jy = Math.sin(clock * 65 + s * 3.1) * 18;
            g.lineTo(x1 + (x2 - x1) * t, h.y + jy);
          }
          g.lineTo(x2, h.y).stroke({ width: 10 * a, color: 0xfef08a, alpha: 0.96 * a, cap: 'round', join: 'round' });
        } else {
          g.rect(h.x - h.width * 0.85, h.y - 420, h.width * 1.7, 420).fill({ color: h.color, alpha: 0.34 * a });
          g.rect(h.x - h.width * 0.35, h.y - 420, h.width * 0.7, 420).fill({ color: 0xffffff, alpha: 0.9 * a });
        }
      }
    }
  }
}
