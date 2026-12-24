import { segmentHitsHead, type HeadHurtbox } from './hurtboxes';
import { Container, Graphics } from 'pixi.js';
import { EnemyArchetype, FighterPalette, Vec2 } from '../types';
import { IGNIS_BOSS_PALETTE } from './bestiaryCatalog';

export interface EnemyProjectile {
  sourceId?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  colorOuter: number;
  colorCore: number;
  kind: 'orb' | 'groundWave' | 'homingWraith' | 'voidWave' | 'voidArrow' | 'sniperCritBolt' | 'frostShard';
  life: number;
  hitPlayer: boolean;
  homingStrength?: number;
  isCrit?: boolean;
  appliesFrostMark?: boolean;
}

export interface HazardTelegraph {
  sourceId?: number;
  kind:
    | 'pillar'
    | 'laser'
    | 'lightning'
    | 'aerialLightning'
    | 'iceSpike'
    | 'gravityWell'
    | 'lavaPool'
    | 'cursedSigil'
    | 'frostNova'
    | 'slowTrap';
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
  tickAcc?: number;
  hp?: number;
  healTriggered?: boolean;
  pierceStormDome?: boolean; // Boss Phase 2 aerial thunder can challenge Aether's W/S flight!
}

export interface BossProfile {
  archetype: 'boss_kurogane' | 'boss_vexa' | 'boss_raiden' | 'boss_ignis' | 'boss_eclipse' | 'boss_daritod';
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
    subtitle: 'Chấn Địa Sóng Lửa • Nhảy Bổ Thiên Thạch • Hỏa Trụ Phase 2',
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
    subtitle: 'Mưa Huyết Cầu • Tia Laser Quét Sàn • Huyết Ấn Hấp Huyết',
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
    hpMult: 1.04,
    armor: 8,
    magicArmor: 24,
    dodgeChance: 0.28,
    blockChance: 0.25,
  },
  {
    archetype: 'boss_raiden',
    name: 'RAIDEN-X — LÔI THẦN DIỆT THẾ',
    subtitle: 'Tốc Biến Sấm Sét • Thiên Lôi Trận • Sét Trời Phase 2',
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
    hpMult: 1.12,
    armor: 14,
    magicArmor: 18,
    dodgeChance: 0.36,
    blockChance: 0.34,
  },
  {
    archetype: 'boss_ignis',
    name: 'IGNIS TITAN — LÒ RÈN HUYẾT THIẾT',
    subtitle: 'Búa Dung Nham • Bể Nhiệt Mặt Sàn • Quá Nhiệt Lò Hạch',
    palette: IGNIS_BOSS_PALETTE,
    hpMult: 1.28,
    armor: 26,
    magicArmor: 14,
    dodgeChance: 0.12,
    blockChance: 0.5,
  },
];

export const ECLIPSE_BOSS_PROFILE: BossProfile = {
  archetype: 'boss_eclipse',
  name: 'ECLIPSE SOVEREIGN — NHẬT THỰC CHI CHỦ',
  subtitle: 'Hố Đen Trọng Lực · Huyết Tia Laser · Thiên Lôi Tinh Tú',
  palette: {
    core: 0x090514,
    outline: 0xfacc15,
    glow: 0xa855f7,
    slashOuter: 0x7e22ce,
    slashMid: 0xf43f5e,
    slashCore: 0xfef08a,
    eye: 0xfde047,
    aura: 0xc084fc,
    bladeEdge: 0xfef08a,
    bladeHilt: 0x3b0764,
  },
  hpMult: 1.38,
  armor: 22,
  magicArmor: 24,
  dodgeChance: 0.34,
  blockChance: 0.44,
};

export const DARITOD_BOSS_PROFILE: BossProfile = {
  archetype: 'boss_daritod',
  name: 'DARITOD — VÔ SẮC CHÚA TỂ HƯ VÔ',
  subtitle: 'Hư Không Phi Hành · Liên Kích 5 Nhịp · Ulti 1 Hắc Nhật · Ulti 2 Vô Sắc Diệt Giới',
  palette: {
    core: 0x000000,
    coreShadow: 0x000000,
    coreHighlight: 0x000000,
    outline: 0xf8fafc,
    glow: 0x000000,
    slashOuter: 0x000000,
    slashMid: 0xf8fafc,
    slashCore: 0xffffff,
    eye: 0xffffff,
    aura: 0x000000,
    bladeEdge: 0xf8fafc,
    bladeHilt: 0x000000,
  },
  hpMult: 1.95,
  armor: 36,
  magicArmor: 36,
  dodgeChance: 0.34,
  blockChance: 0.58,
};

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
  playerHead?: HeadHurtbox;
  interceptProjectile?: (from: Vec2, to: Vec2, damage: number, blockable: boolean) => boolean;
  playerX: number;
  playerY: number;
  playerInvincible: boolean;
  playerIntangible?: boolean;
  playerStormDomeActive?: boolean;
  playerDodging: boolean;
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  clock: number;
  damagePlayer: (rawDmg: number, knockbackDir: 1 | -1, label: string, sourceId?: number, isCrit?: boolean) => void;
  applyFrostMarkToPlayer?: (sourceX: number) => void;
  pullPlayer?: (dx: number) => void;
  slowPlayer?: (duration: number) => void;
  healEnemiesNear?: (x: number, radius: number, healPct: number) => void;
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

  public spawnRangerOrb(
    x: number,
    y: number,
    targetX: number,
    targetY: number,
    damage: number,
    colorOuter = 0x10b981,
    speed = 520
  ): void {
    const dx = targetX - x;
    const dy = targetY - y;
    const len = Math.hypot(dx, dy) || 1;
    this.projectiles.push({
      x,
      y,
      vx: (dx / len) * speed,
      vy: Math.max(-210, Math.min(210, (dy / len) * speed)),
      radius: 13,
      damage,
      colorOuter,
      colorCore: 0xfef08a,
      kind: 'orb',
      life: 2.6,
      hitPlayer: false,
    });
  }

  public spawnVoidArrow(sourceId: number, from: Vec2, target: Vec2, damage: number): void {
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    this.projectiles.push({
      sourceId, ...from, vx: dx / length * 930, vy: dy / length * 930,
      radius: 8, damage, colorOuter: 0xa78bfa, colorCore: 0xf5eaff,
      kind: 'voidArrow', life: 1.35, hitPlayer: false,
    });
  }

  public spawnSniperCritBolt(sourceId: number, from: Vec2, target: Vec2, damage: number): void {
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    this.projectiles.push({
      sourceId, ...from, vx: (dx / length) * 1120, vy: (dy / length) * 1120,
      radius: 9, damage, colorOuter: 0xf59e0b, colorCore: 0xfef08a,
      kind: 'sniperCritBolt', life: 1.4, hitPlayer: false, isCrit: true,
    });
  }

  public spawnFrostShard(sourceId: number, from: Vec2, target: Vec2, damage: number): void {
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    this.projectiles.push({
      sourceId, ...from, vx: (dx / length) * 640, vy: (dy / length) * 640,
      radius: 10, damage, colorOuter: 0x38bdf8, colorCore: 0xe0f2fe,
      kind: 'frostShard', life: 1.9, hitPlayer: false, appliesFrostMark: true,
    });
  }

  public spawnSlowTrap(sourceId: number, x: number, groundY: number, damage: number, duration = 9.0): void {
    const existing = this.hazards.filter((h) => h.kind === 'slowTrap' && h.sourceId === sourceId);
    if (existing.length >= 2) {
      const oldestIdx = this.hazards.indexOf(existing[0]);
      if (oldestIdx >= 0) this.hazards.splice(oldestIdx, 1);
    }
    this.hazards.push({
      sourceId,
      kind: 'slowTrap',
      x,
      y: groundY,
      width: 78,
      dir: 1,
      timer: 0,
      warnDuration: 0.55,
      activeDuration: duration,
      damage,
      color: 0xa3e635,
      hitPlayer: false,
      tickAcc: 0.9,
      hp: 1,
    });
  }

  public damageSlowTrapsInRadius(
    x: number,
    y: number,
    radius: number,
    onDestroyed?: (tx: number, ty: number) => void
  ): number {
    let broken = 0;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.kind !== 'slowTrap') continue;
      if (Math.abs(h.x - x) <= radius + h.width * 0.65 && Math.abs(h.y - y) <= 130) {
        this.hazards.splice(i, 1);
        broken++;
        onDestroyed?.(h.x, h.y);
      }
    }
    return broken;
  }

  public spawnHomingWraith(
    x: number,
    y: number,
    targetX: number,
    targetY: number,
    damage: number,
    colorOuter = 0x4ade80
  ): void {
    const dx = targetX - x;
    const dy = targetY - y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 340;
    this.projectiles.push({
      x,
      y,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed - 45,
      radius: 15,
      damage,
      colorOuter,
      colorCore: 0xf0fdf4,
      kind: 'homingWraith',
      life: 3.1,
      hitPlayer: false,
      homingStrength: 4.4,
    });
  }

  public spawnGroundShockwave(
    x: number,
    groundY: number,
    dir: 1 | -1,
    damage: number,
    colorOuter = 0xf97316,
    speed = 460
  ): void {
    this.projectiles.push({
      x: x + dir * 32,
      y: groundY - 14,
      vx: dir * speed,
      vy: 0,
      radius: 26,
      damage,
      colorOuter,
      colorCore: 0xfef08a,
      kind: 'groundWave',
      life: 2.0,
      hitPlayer: false,
    });
  }

  public spawnVoidWave(x: number, y: number, dir: 1 | -1, damage: number): void {
    this.projectiles.push({
      x: x + dir * 28,
      y: y - 48,
      vx: dir * 560,
      vy: 0,
      radius: 24,
      damage,
      colorOuter: 0xc084fc,
      colorCore: 0xfef08a,
      kind: 'voidWave',
      life: 1.85,
      hitPlayer: false,
    });
  }

  public spawnPillarHazard(
    x: number,
    groundY: number,
    damage: number,
    kind: 'pillar' | 'lightning' | 'iceSpike',
    warnSec = 0.88,
    pierceStormDome = false
  ): void {
    this.hazards.push({
      kind,
      x,
      y: groundY,
      width: kind === 'lightning' ? 46 : kind === 'iceSpike' ? 44 : 54,
      dir: 1,
      timer: 0,
      warnDuration: warnSec,
      activeDuration: kind === 'iceSpike' ? 0.42 : 0.32,
      damage,
      color: kind === 'lightning' ? 0x38bdf8 : kind === 'iceSpike' ? 0x22d3ee : 0xf97316,
      hitPlayer: false,
      pierceStormDome,
    });
  }

  public spawnGravityWell(x: number, groundY: number, damage: number, warnSec = 1.05): void {
    this.hazards.push({
      kind: 'gravityWell',
      x,
      y: groundY - 46,
      width: 118,
      dir: 1,
      timer: 0,
      warnDuration: warnSec,
      activeDuration: 0.34,
      damage,
      color: 0xc084fc,
      hitPlayer: false,
    });
  }

  public spawnLavaPool(x: number, groundY: number, damagePerTick: number, duration = 4.4): void {
    this.hazards.push({
      kind: 'lavaPool',
      x,
      y: groundY,
      width: 125,
      dir: 1,
      timer: 0,
      warnDuration: 0.45,
      activeDuration: duration,
      damage: damagePerTick,
      color: 0xf97316,
      hitPlayer: false,
      tickAcc: 0,
    });
  }

  public spawnCursedSigil(x: number, groundY: number, damage: number, warnSec = 0.92): void {
    this.hazards.push({
      kind: 'cursedSigil',
      x,
      y: groundY,
      width: 94,
      dir: 1,
      timer: 0,
      warnDuration: warnSec,
      activeDuration: 0.42,
      damage,
      color: 0x4ade80,
      hitPlayer: false,
      healTriggered: false,
    });
  }

  public spawnFrostNova(x: number, y: number, damage: number): void {
    this.hazards.push({
      kind: 'frostNova',
      x,
      y: y - 44,
      width: 122,
      dir: 1,
      timer: 0,
      warnDuration: 0.56,
      activeDuration: 0.28,
      damage,
      color: 0x22d3ee,
      hitPlayer: false,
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

  public spawnSweepLaser(x: number, y: number, dir: 1 | -1, damage: number, color = 0xf43f5e): void {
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
      color,
      hitPlayer: false,
    });
  }

  public getBossProfileForWave(wave: number, bossRushIndex: number, isBossRush: boolean): BossProfile {
    const allBosses: BossProfile[] = [...BOSS_PROFILES, ECLIPSE_BOSS_PROFILE, DARITOD_BOSS_PROFILE];
    const idx = isBossRush ? bossRushIndex : Math.max(0, Math.floor(wave / 3) - 1);
    return allBosses[idx % allBosses.length];
  }

  /** Trigger archetype-specific ranged / advanced / Boss Phase 1 & Phase 2 signature attacks! */
  public tryExecuteSpecialAI(
    sourceId: number,
    ...args: Parameters<EnemyHazardsManager['executeSpecialAI']>
  ): boolean {
    const projectileCount = this.projectiles.length;
    const hazardCount = this.hazards.length;
    const fired = this.executeSpecialAI(...args);
    for (let i = projectileCount; i < this.projectiles.length; i++) this.projectiles[i].sourceId = sourceId;
    for (let i = hazardCount; i < this.hazards.length; i++) this.hazards[i].sourceId = sourceId;
    return fired;
  }

  private executeSpecialAI(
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
    const baseDmg = 14 + wave * 1.45;
    const lateStage = wave >= 5;

    if (archetype === 'ranger') {
      if (lateStage && Math.random() < 0.55) {
        // Upgraded Late-Stage Tri-Volley fan!
        for (let i = -1; i <= 1; i++) {
          this.spawnRangerOrb(
            ex + eFacing * 24,
            ey - 52,
            playerX,
            playerY - 48 + i * 52,
            Math.round(baseDmg * 0.92),
            0x10b981,
            550
          );
        }
        announce('QUẠT 3 TIA TINH THỂ!', 0x34d399);
      } else {
        this.spawnRangerOrb(ex + eFacing * 24, ey - 52, playerX, playerY - 48, Math.round(baseDmg), 0x10b981);
      }
      return true;
    }

    if (archetype === 'cryomancer') {
      const distX = Math.abs(playerX - ex);
      if (distX < 140) {
        this.spawnFrostNova(ex, ey, Math.round(baseDmg * 1.15));
        announce('BĂNG SƯ: VÒNG BĂNG ĐẨY LÙI!', 0x22d3ee);
      } else {
        // 3 sequential ice spikes chasing player's position!
        const spikes = lateStage ? 4 : 3;
        const stepDir = playerX >= ex ? 1 : -1;
        for (let i = 0; i < spikes; i++) {
          this.spawnPillarHazard(
            playerX + (i - 1) * 92 * stepDir,
            groundY,
            Math.round(baseDmg * 1.1),
            'iceSpike',
            0.66 + i * 0.16
          );
        }
        announce('BĂNG SƯ: LIÊN HOÀN BĂNG TRỤ!', 0x67e8f9);
      }
      return true;
    }

    if (archetype === 'chrono_warden') {
      if (Math.random() < 0.62) {
        this.spawnGravityWell(playerX, groundY, Math.round(baseDmg * 1.3), lateStage ? 0.92 : 1.08);
        announce('THỦ VỆ: GIẾNG TRỌNG LỰC!', 0xc084fc);
      } else {
        this.spawnVoidWave(ex, ey, eFacing, Math.round(baseDmg * 1.15));
        if (lateStage) {
          this.spawnVoidWave(ex, ey - 42, eFacing, Math.round(baseDmg * 1.0));
        }
        announce('THỦ VỆ: SÓNG ĐẢO CHIỀU!', 0xd8b4fe);
      }
      return true;
    }

    if (archetype === 'necro_summoner') {
      if (Math.random() < 0.52) {
        const wraiths = lateStage ? 3 : 2;
        for (let i = 0; i < wraiths; i++) {
          this.spawnHomingWraith(
            ex + eFacing * 20,
            ey - 64 - i * 18,
            playerX,
            playerY - 48,
            Math.round(baseDmg * 0.95)
          );
        }
        announce('TỬ LINH: OAN HỒN TRUY ĐUỔI!', 0x4ade80);
      } else {
        this.spawnCursedSigil(playerX, groundY, Math.round(baseDmg * 1.15), 0.92);
        announce('TỬ LINH: ẤN TẾ HÚT HỒN!', 0x86efac);
      }
      return true;
    }

    if (archetype === 'boss_kurogane') {
      this.spawnGroundShockwave(ex, groundY, eFacing, Math.round(baseDmg * 1.35), 0xf97316, phase2 ? 520 : 460);
      if (phase2) {
        this.spawnGroundShockwave(ex, groundY, (eFacing * -1) as 1 | -1, Math.round(baseDmg * 1.35), 0xf97316, 520);
        this.spawnPillarHazard(playerX, groundY, Math.round(baseDmg * 1.4), 'pillar', 0.78);
        this.spawnPillarHazard(playerX + eFacing * 145, groundY, Math.round(baseDmg * 1.4), 'pillar', 0.92);
        announce('KUROGANE: CHẤN ĐỊA HỎA TRỤ!', 0xf97316);
      } else {
        announce('KUROGANE: SÓNG LỬA CHẤN ĐỊA!', 0xfb923c);
      }
      return true;
    }

    if (archetype === 'boss_vexa') {
      const roll = Math.random();
      if (roll < (phase2 ? 0.45 : 0.42)) {
        this.spawnSweepLaser(ex + eFacing * 22, groundY - 44, eFacing, Math.round(baseDmg * 1.55), 0xf43f5e);
        if (phase2) {
          this.spawnPillarHazard(playerX, groundY, Math.round(baseDmg * 1.2), 'pillar', 0.95);
        }
        announce('VEXA: TIA HUYẾT LASER — LÊN TẦNG NÉ!', 0xf43f5e);
      } else if (phase2 && roll < 0.72) {
        this.spawnCursedSigil(playerX, groundY, Math.round(baseDmg * 1.35), 0.84);
        this.spawnHomingWraith(ex + eFacing * 22, ey - 58, playerX, playerY - 48, Math.round(baseDmg * 1.1), 0xe11d48);
        this.spawnHomingWraith(ex + eFacing * 22, ey - 84, playerX, playerY - 48, Math.round(baseDmg * 1.1), 0xe11d48);
        announce('VEXA PHASE 2: HUYẾT ẤN HẤP HUYẾT!', 0xfb7185);
      } else {
        const count = phase2 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) * 0.5) * 34;
          this.spawnRangerOrb(
            ex + eFacing * 26,
            ey - 54 + offset * 0.3,
            playerX,
            playerY - 48 + offset,
            Math.round(baseDmg * 1.05),
            0xe11d48,
            560
          );
        }
        announce('VEXA: MƯA HUYẾT CẦU!', 0xfb7185);
      }
      return true;
    }

    if (archetype === 'boss_raiden') {
      const bolts = phase2 ? 5 : 3;
      const playerAirborneHigh = groundY - playerY > 75;
      for (let i = 0; i < bolts; i++) {
        const offsetX = (i - (bolts - 1) * 0.5) * 118;
        this.spawnPillarHazard(
          playerX + offsetX,
          groundY,
          Math.round(baseDmg * 1.35),
          'lightning',
          0.74 + i * 0.1,
          phase2
        );
      }
      if (phase2 && playerAirborneHigh) {
        const altY = Math.max(85, Math.min(groundY - 75, playerY - 42));
        this.spawnAerialLightningArc(playerX, altY, Math.round(baseDmg * 1.25), 0.88);
        announce('RAIDEN-X PHASE 2: SÉT TRỜI XUYÊN KHÔNG — NÉ [W/S]!', 0xfef08a);
      } else {
        announce(phase2 ? 'RAIDEN-X PHASE 2: THIÊN LÔI DIỆT THẾ!' : 'RAIDEN-X: THIÊN LÔI TRẬN!', 0x38bdf8);
      }
      return true;
    }

    if (archetype === 'boss_ignis') {
      const roll = Math.random();
      if (roll < 0.48) {
        // Molten Lava Pool under player + twin shockwaves!
        this.spawnLavaPool(playerX, groundY, Math.round(baseDmg * 0.65), phase2 ? 5.2 : 4.2);
        this.spawnGroundShockwave(ex, groundY, eFacing, Math.round(baseDmg * 1.4), 0xf97316, 480);
        if (phase2) {
          this.spawnGroundShockwave(ex, groundY, (eFacing * -1) as 1 | -1, Math.round(baseDmg * 1.4), 0xf97316, 520);
        }
        announce('IGNIS TITAN: BỂ DUNG NHAM — NHẢY LÊN BỆ!', 0xf97316);
      } else if (phase2 && roll < 0.78) {
        // Thermal Gravity Pull + Lava Pillars
        this.spawnGravityWell(ex + eFacing * 90, groundY, Math.round(baseDmg * 1.5), 0.95);
        this.spawnPillarHazard(playerX - 110, groundY, Math.round(baseDmg * 1.35), 'pillar', 0.82);
        this.spawnPillarHazard(playerX + 110, groundY, Math.round(baseDmg * 1.35), 'pillar', 0.92);
        announce('IGNIS PHASE 2: QUÁ NHIỆT LÒ HẠCH!', 0xfef08a);
      } else {
        const count = phase2 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const offsetX = (i - (count - 1) * 0.5) * 145;
          this.spawnPillarHazard(playerX + offsetX, groundY, Math.round(baseDmg * 1.4), 'pillar', 0.78 + i * 0.12);
        }
        announce('IGNIS TITAN: MƯA XỈ LỬA LÒ RÈN!', 0xfb923c);
      }
      return true;
    }

    if (archetype === 'boss_eclipse') {
      const roll = Math.random();
      if (roll < 0.34) {
        this.spawnGroundShockwave(ex, groundY, eFacing, Math.round(baseDmg * 1.45), 0xc084fc, 530);
        if (phase2) {
          this.spawnGroundShockwave(ex, groundY, (eFacing * -1) as 1 | -1, Math.round(baseDmg * 1.45), 0xfacc15, 530);
        }
        this.spawnPillarHazard(playerX, groundY, Math.round(baseDmg * 1.45), 'lightning', 0.76, phase2);
        this.spawnPillarHazard(playerX + eFacing * 130, groundY, Math.round(baseDmg * 1.4), 'iceSpike', 0.88);
        announce('ECLIPSE SOVEREIGN: NHẬT THỰC LÔI CHẤN!', 0xfacc15);
      } else if (roll < 0.68) {
        this.spawnGravityWell(playerX, groundY, Math.round(baseDmg * 1.45), 0.96);
        this.spawnSweepLaser(ex + eFacing * 24, groundY - 46, eFacing, Math.round(baseDmg * 1.65), 0xf43f5e);
        announce('ECLIPSE SOVEREIGN: HỐ ĐEN & HUYẾT QUANG!', 0xf43f5e);
      } else {
        const bolts = phase2 ? 5 : 3;
        for (let i = 0; i < bolts; i++) {
          const offsetX = (i - (bolts - 1) * 0.5) * 116;
          this.spawnPillarHazard(
            playerX + offsetX,
            groundY,
            Math.round(baseDmg * 1.4),
            'lightning',
            0.74 + i * 0.08,
            phase2
          );
        }
        if (phase2) {
          this.spawnHomingWraith(ex, ey - 72, playerX, playerY - 48, Math.round(baseDmg * 1.15), 0xfacc15);
        }
        announce('ECLIPSE SOVEREIGN: TINH TÚ TRỪNG PHẠT!', 0xc084fc);
      }
      return true;
    }

    if (archetype === 'aegis_tactician') {
      // Tactical Barrier Command: ground support sigil + 2 tactical light bolts cutting off escape!
      this.spawnCursedSigil(ex, groundY, Math.round(baseDmg * 1.15), 0.78);
      for (const offset of [-38, 38]) {
        this.spawnRangerOrb(
          ex + eFacing * 24,
          ey - 54,
          playerX + offset * 1.8,
          playerY - 46 + offset * 0.4,
          Math.round(baseDmg * 1.05),
          0xfbbf24,
          620
        );
      }
      announce('QUÂN SƯ: TRẬN PHÁP HỘ THỂ!', 0xfbbf24);
      return true;
    }

    if (archetype === 'mirage_weaver') {
      const roll = Math.random();
      if (roll < 0.56) {
        this.spawnSweepLaser(ex + eFacing * 20, groundY - 44, eFacing, Math.round(baseDmg * 1.38), 0xe879f9);
        this.spawnPillarHazard(playerX + eFacing * 115, groundY, Math.round(baseDmg * 1.25), 'lightning', 0.84);
        announce('ẢO ẢNH SƯ: LƯỚI LASER GIAO THOA!', 0xf0abfc);
      } else {
        this.spawnGravityWell(playerX, groundY, Math.round(baseDmg * 1.3), 0.9);
        this.spawnVoidWave(ex, ey - 24, eFacing, Math.round(baseDmg * 1.18));
        announce('ẢO ẢNH SƯ: KÍNH ẢNH TRỌNG LỰC!', 0xe879f9);
      }
      return true;
    }

    if (archetype === 'rift_stalker') {
      // 3-feather aerial void spread before swooping!
      for (let i = -1; i <= 1; i++) {
        this.spawnRangerOrb(
          ex + eFacing * 22,
          ey - 44,
          playerX + i * 75,
          playerY - 46 + i * 28,
          Math.round(baseDmg * 1.05),
          0xf43f5e,
          660
        );
      }
      announce('MA ƯNG: MƯA LÔNG KIẾM!', 0xfb7185);
      return true;
    }

    if (archetype === 'boss_daritod') {
      const roll = Math.random();
      if (phase2 && roll < 0.36) {
        // ULTI 2 — VÔ SẮC DIỆT GIỚI: Gravity Well + Dual-Elevation Sweep Lasers + Aerial Thunder!
        this.spawnGravityWell(playerX, groundY, Math.round(baseDmg * 1.75), 0.92);
        this.spawnSweepLaser(ex + eFacing * 20, groundY - 44, eFacing, Math.round(baseDmg * 1.85), 0xef4444);
        this.spawnAerialLightningArc(playerX, Math.max(110, groundY - 145), Math.round(baseDmg * 1.65), 0.92);
        for (let i = -1; i <= 1; i++) {
          this.spawnPillarHazard(playerX + i * 140, groundY, Math.round(baseDmg * 1.55), 'lightning', 0.84 + Math.abs(i) * 0.14, true);
        }
        announce('⚠ DARITOD ULTI 2 — VÔ SẮC DIỆT GIỚI!', 0xef4444);
      } else if (roll < 0.68) {
        // ULTI 1 — HẮC NHẬT TRẢM VỰC: Twin opposing shockwaves + 3 staggered void slashes + lightning!
        this.spawnGroundShockwave(ex, groundY, eFacing, Math.round(baseDmg * 1.6), 0xf8fafc, 590);
        this.spawnGroundShockwave(ex, groundY, (eFacing * -1) as 1 | -1, Math.round(baseDmg * 1.6), 0xf8fafc, 590);
        this.spawnVoidWave(ex, ey - 18, eFacing, Math.round(baseDmg * 1.45));
        this.spawnPillarHazard(playerX, groundY, Math.round(baseDmg * 1.55), 'lightning', 0.78, phase2);
        this.spawnPillarHazard(playerX + eFacing * 155, groundY, Math.round(baseDmg * 1.5), 'pillar', 0.92, phase2);
        announce('⚠ DARITOD ULTI 1 — HẮC NHẬT TRẢM VỰC!', 0xfacc15);
      } else {
        // Ranged Pitch-Black Blade Volley from mid-air (3 high-speed void orbs + homing void wraith)
        const count = phase2 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) * 0.5) * 42;
          this.spawnRangerOrb(
            ex + eFacing * 26,
            ey - 48 + offset * 0.25,
            playerX,
            playerY - 48 + offset,
            Math.round(baseDmg * 1.25),
            0xf8fafc,
            690
          );
        }
        this.spawnHomingWraith(ex, ey - 68, playerX, playerY - 48, Math.round(baseDmg * 1.3), 0xef4444);
        announce('DARITOD: HẮC KIẾM XUYÊN KHÔNG!', 0xf8fafc);
      }
      return true;
    }

    return false;
  }

  public update(dt: number, ctx: BossHazardContext): void {
    // 1. Update Enemy Projectiles (Orbs, Ground Waves, Void Waves & Homing Wraiths)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const from = { x: p.x, y: p.y };
      if (p.kind === 'homingWraith' && p.homingStrength && !ctx.playerIntangible) {
        const dx = ctx.playerX - p.x;
        const dy = ctx.playerY - 48 - p.y;
        const len = Math.hypot(dx, dy) || 1;
        const desiredVx = (dx / len) * 355;
        const desiredVy = (dy / len) * 355;
        p.vx += (desiredVx - p.vx) * Math.min(1, dt * p.homingStrength);
        p.vy += (desiredVy - p.vy) * Math.min(1, dt * p.homingStrength);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (!p.hitPlayer && ctx.interceptProjectile?.(from, p, p.damage, p.kind === 'orb')) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (!p.hitPlayer && !ctx.playerIntangible) {
        const py = p.kind === 'groundWave' ? ctx.playerY - 18 : ctx.playerY - 48;
        const hitX = Math.abs(p.x - ctx.playerX) <= p.radius + 18;
        const hitY =
          p.kind === 'groundWave'
            ? ctx.groundY - ctx.playerY < 46
            : Math.abs(p.y - py) <= p.radius + 36;
        if ((hitX && hitY) || (p.kind !== 'groundWave' && segmentHitsHead(ctx.playerHead, from, p, p.radius))) {
          p.hitPlayer = true;
          if (ctx.playerDodging || ctx.playerInvincible) {
            if (ctx.playerDodging) {
              ctx.triggerPerfectDodge(p.x, p.y);
            }
          } else {
            const lbl =
              p.kind === 'groundWave'
                ? 'SÓNG LỬA!'
                : p.kind === 'homingWraith'
                ? 'OAN HỒN!'
                : p.kind === 'voidWave'
                ? 'SÓNG HƯ KHÔNG!'
                : p.kind === 'voidArrow'
                ? 'TIỄN HƯ KHÔNG!'
                : p.kind === 'sniperCritBolt'
                ? 'CHÍ MẠNG ĐIỂM HUYỆT!'
                : p.kind === 'frostShard'
                ? 'MẢNH BĂNG!'
                : 'ĐẠN PHÉP!';
            ctx.damagePlayer(p.damage, Math.sign(p.vx) >= 0 ? 1 : -1, lbl, p.sourceId, Boolean(p.isCrit));
            if (p.kind === 'frostShard' || p.appliesFrostMark) {
              ctx.applyFrostMarkToPlayer?.(p.x);
            }
          }
          if (p.kind === 'orb' || p.kind === 'homingWraith' || p.kind === 'voidArrow' || p.kind === 'sniperCritBolt' || p.kind === 'frostShard') {
            p.life = 0;
          }
        }
      }

      if (p.life <= 0 || p.x < ctx.arenaLeft - 80 || p.x > ctx.arenaRight + 80) {
        this.projectiles.splice(i, 1);
      }
    }

    // 2. Update Telegraphed Pillars, Ice Spikes, Gravity Wells, Lava Pools, Cursed Sigils, Lasers & Thunderbolts
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      const prevTimer = h.timer;
      h.timer += dt;

      // Gravity Well pulls player smoothly during its warning phase!
      if (h.kind === 'gravityWell' && h.timer < h.warnDuration && ctx.pullPlayer && !ctx.playerDodging) {
        const dx = h.x - ctx.playerX;
        const dist = Math.abs(dx);
        if (dist > 14 && dist < h.width * 2.1) {
          const pullStrength = 235 * (1 - dist / (h.width * 2.3));
          ctx.pullPlayer(Math.sign(dx) * pullStrength * dt);
        }
      }

      if (prevTimer < h.warnDuration && h.timer >= h.warnDuration) {
        ctx.playBurst();
        ctx.addShake(h.kind === 'laser' || h.kind === 'gravityWell' ? 14 : 11);
        ctx.spawnAuraRing(h.x, h.y - 16, h.color, h.kind === 'laser' ? 88 : h.width * 1.2);
        if (h.kind === 'cursedSigil' && !h.healTriggered && ctx.healEnemiesNear) {
          h.healTriggered = true;
          ctx.healEnemiesNear(h.x, h.width * 1.9, 0.12);
        }
      }

      // Continuous ground snare & periodic chip damage for Slow Trap!
      if (h.kind === 'slowTrap' && h.timer >= h.warnDuration && h.timer <= h.warnDuration + h.activeDuration) {
        const onFloor = ctx.groundY - ctx.playerY < 32;
        if (onFloor && Math.abs(ctx.playerX - h.x) <= h.width) {
          if (!ctx.playerIntangible && !ctx.playerDodging && !ctx.playerInvincible) {
            ctx.slowPlayer?.(0.85);
            h.tickAcc = (h.tickAcc ?? 0) + dt;
            if (h.tickAcc >= 0.9) {
              h.tickAcc -= 0.9;
              ctx.damagePlayer(h.damage, ctx.playerX >= h.x ? 1 : -1, 'BẪY LÀM CHẬM!', h.sourceId);
            }
          }
        } else {
          h.tickAcc = Math.min(0.9, (h.tickAcc ?? 0) + dt * 0.5);
        }
      } else if (h.kind === 'lavaPool' && h.timer >= h.warnDuration && h.timer <= h.warnDuration + h.activeDuration) {
        h.tickAcc = (h.tickAcc ?? 0) + dt;
        if (h.tickAcc >= 0.55) {
          h.tickAcc -= 0.55;
          const onFloor = ctx.groundY - ctx.playerY < 32;
          if (onFloor && Math.abs(ctx.playerX - h.x) <= h.width) {
            if (!ctx.playerIntangible && !ctx.playerDodging && !ctx.playerInvincible) {
              ctx.damagePlayer(h.damage, ctx.playerX >= h.x ? 1 : -1, 'DUNG NHAM!', h.sourceId);
            }
          }
        }
      } else if (
        h.kind !== 'lavaPool' &&
        h.timer >= h.warnDuration &&
        h.timer <= h.warnDuration + h.activeDuration &&
        !h.hitPlayer && !ctx.playerIntangible
      ) {
        let hit: boolean;
        if (h.kind === 'laser') {
          const dx = (ctx.playerX - h.x) * h.dir;
          hit = dx >= 0 && dx <= h.width && Math.abs(ctx.playerY - 44 - h.y) <= 44;
        } else if (h.kind === 'aerialLightning') {
          hit = Math.abs(ctx.playerX - h.x) <= h.width && Math.abs(ctx.playerY - 44 - h.y) <= 44;
        } else if (h.kind === 'gravityWell' || h.kind === 'frostNova') {
          hit = Math.hypot(ctx.playerX - h.x, ctx.playerY - 44 - h.y) <= h.width;
        } else if (h.kind === 'cursedSigil') {
          hit = Math.abs(ctx.playerX - h.x) <= h.width && ctx.groundY - ctx.playerY < 95;
        } else if (h.kind === 'lightning' && h.pierceStormDome) {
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
            if ((h.kind === 'iceSpike' || h.kind === 'frostNova') && ctx.slowPlayer) {
              ctx.slowPlayer(2.1);
            }
            const label =
              h.kind === 'laser'
                ? 'HUYẾT LASER!'
                : h.kind === 'aerialLightning'
                ? 'SÉT TRỜI [NÉ W/S]!'
                : h.kind === 'lightning'
                ? 'THIÊN LÔI!'
                : h.kind === 'iceSpike'
                ? 'BĂNG TRỤ — CHẬM!'
                : h.kind === 'frostNova'
                ? 'VÒNG BĂNG — CHẬM!'
                : h.kind === 'gravityWell'
                ? 'HỐ ĐEN NỔ!'
                : h.kind === 'cursedSigil'
                ? 'ẤN HÚT HỒN!'
                : 'HỎA TRỤ!';
            ctx.damagePlayer(h.damage, h.kind === 'laser' ? h.dir : ctx.playerX >= h.x ? 1 : -1, label, h.sourceId);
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
      if (p.kind === 'sniperCritBolt') {
        const speed = Math.hypot(p.vx, p.vy) || 1;
        const ux = p.vx / speed;
        const uy = p.vy / speed;
        g.moveTo(p.x - ux * 74, p.y - uy * 74).lineTo(p.x + ux * 8, p.y + uy * 8)
          .stroke({ color: 0xef4444, width: 10, alpha: 0.45, cap: 'round' });
        g.moveTo(p.x - ux * 58, p.y - uy * 58).lineTo(p.x + ux * 10, p.y + uy * 10)
          .stroke({ color: p.colorOuter, width: 5.5, alpha: 0.9, cap: 'round' });
        g.moveTo(p.x - ux * 32, p.y - uy * 32).lineTo(p.x + ux * 12, p.y + uy * 12)
          .stroke({ color: p.colorCore, width: 2.6, alpha: 1, cap: 'round' });
        continue;
      }
      if (p.kind === 'frostShard') {
        const speed = Math.hypot(p.vx, p.vy) || 1;
        const ux = p.vx / speed;
        const uy = p.vy / speed;
        const nx = -uy;
        const ny = ux;
        g.poly([
          p.x + ux * 16, p.y + uy * 16,
          p.x + nx * 7, p.y + ny * 7,
          p.x - ux * 18, p.y - uy * 18,
          p.x - nx * 7, p.y - ny * 7,
        ]).fill({ color: p.colorOuter, alpha: 0.85 });
        g.poly([
          p.x + ux * 11, p.y + uy * 11,
          p.x + nx * 3.5, p.y + ny * 3.5,
          p.x - ux * 10, p.y - uy * 10,
          p.x - nx * 3.5, p.y - ny * 3.5,
        ]).fill({ color: p.colorCore, alpha: 0.98 });
        continue;
      }
      if (p.kind === 'voidArrow') {
        const speed = Math.hypot(p.vx, p.vy) || 1;
        const ux = p.vx / speed, uy = p.vy / speed;
        const tailX = p.x - ux * 52, tailY = p.y - uy * 52;
        g.moveTo(tailX, tailY).lineTo(p.x, p.y)
          .stroke({ color: p.colorOuter, width: 8, alpha: 0.5, cap: 'round' });
        g.moveTo(p.x - ux * 23, p.y - uy * 23).lineTo(p.x + ux * 6, p.y + uy * 6)
          .stroke({ color: p.colorCore, width: 2.5, alpha: 0.98, cap: 'round' });
        continue;
      }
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
      } else if (p.kind === 'voidWave') {
        const dir = Math.sign(p.vx) || 1;
        g.moveTo(p.x - dir * 10, p.y - 36)
          .quadraticCurveTo(p.x + dir * 22, p.y, p.x - dir * 10, p.y + 36)
          .stroke({ width: 10, color: p.colorOuter, alpha: 0.55, cap: 'round' });
        g.moveTo(p.x - dir * 6, p.y - 30)
          .quadraticCurveTo(p.x + dir * 18, p.y, p.x - dir * 6, p.y + 30)
          .stroke({ width: 4, color: p.colorCore, alpha: 0.96, cap: 'round' });
      } else if (p.kind === 'homingWraith') {
        const tailX = p.x - p.vx * 0.08;
        const tailY = p.y - p.vy * 0.08;
        g.moveTo(tailX, tailY).lineTo(p.x, p.y).stroke({ width: 12, color: p.colorOuter, alpha: 0.35, cap: 'round' });
        g.circle(p.x, p.y, p.radius * 1.45).fill({ color: p.colorOuter, alpha: 0.28 });
        g.circle(p.x, p.y, p.radius * 0.85).fill({ color: p.colorOuter, alpha: 0.86 });
        g.circle(p.x, p.y, p.radius * 0.4).fill({ color: p.colorCore, alpha: 0.98 });
      } else {
        g.circle(p.x, p.y, p.radius * 1.7).fill({ color: p.colorOuter, alpha: 0.32 });
        g.circle(p.x, p.y, p.radius).fill({ color: p.colorOuter, alpha: 0.85 });
        g.circle(p.x, p.y, p.radius * 0.5).fill({ color: p.colorCore, alpha: 0.98 });
      }
    }

    // Render Telegraphs & Active Hazards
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
        } else if (h.kind === 'gravityWell') {
          // Swirling violet black-hole suction telegraph
          g.circle(h.x, h.y, h.width).stroke({ width: 2.5, color: h.color, alpha: 0.65 });
          g.circle(h.x, h.y, h.width * (1 - frac * 0.65)).stroke({ width: 3.5, color: 0xfef08a, alpha: 0.78 });
          g.circle(h.x, h.y, 18 + frac * 14).fill({ color: 0x581c87, alpha: 0.55 });
        } else if (h.kind === 'frostNova') {
          g.circle(h.x, h.y, h.width).stroke({ width: 2.5, color: h.color, alpha: blink });
          g.circle(h.x, h.y, h.width * frac).fill({ color: h.color, alpha: 0.22 });
        } else if (h.kind === 'slowTrap') {
          g.ellipse(h.x, h.y - 3, h.width, 13).stroke({ width: 2.5, color: 0xa3e635, alpha: blink });
          g.ellipse(h.x, h.y - 3, h.width * frac, 13 * frac).fill({ color: 0x65a30d, alpha: 0.22 });
        } else if (h.kind === 'lavaPool') {
          g.ellipse(h.x, h.y - 2, h.width, 16).stroke({ width: 3, color: 0xf97316, alpha: blink });
          g.ellipse(h.x, h.y - 2, h.width * frac, 16 * frac).fill({ color: 0xdc2626, alpha: 0.25 });
        } else {
          g.ellipse(h.x, h.y - 3, h.width, 14).stroke({ width: 2.5, color: h.color, alpha: 0.85 });
          g.ellipse(h.x, h.y - 3, h.width * frac, 14 * frac).fill({ color: h.color, alpha: 0.28 });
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
        } else if (h.kind === 'iceSpike') {
          // Sharp crystalline triple-fang ice spike erupting from floor!
          const hgt = 168 * Math.min(1, a * 2.2);
          g.poly([
            h.x - h.width * 0.75, h.y,
            h.x, h.y - hgt,
            h.x + h.width * 0.75, h.y,
          ]).fill({ color: 0x06b6d4, alpha: 0.6 * a });
          g.poly([
            h.x - h.width * 0.38, h.y,
            h.x, h.y - hgt * 0.92,
            h.x + h.width * 0.38, h.y,
          ]).fill({ color: 0xecfeff, alpha: 0.94 * a });
        } else if (h.kind === 'gravityWell' || h.kind === 'frostNova') {
          g.circle(h.x, h.y, h.width * (1.15 - a * 0.15)).fill({ color: h.color, alpha: 0.34 * a });
          g.circle(h.x, h.y, h.width).stroke({ width: 6 * a, color: 0xffffff, alpha: 0.92 * a });
        } else if (h.kind === 'slowTrap') {
          const fade = Math.min(1, a * 4);
          g.ellipse(h.x, h.y - 3, h.width, 14).fill({ color: 0x365314, alpha: 0.34 * fade });
          g.ellipse(h.x, h.y - 3, h.width, 14).stroke({ width: 2.8, color: 0xa3e635, alpha: 0.92 * fade });
          g.ellipse(h.x, h.y - 3, h.width * 0.56, 8).stroke({ width: 1.8, color: 0xfde047, alpha: 0.72 * fade });
          for (let t = -3; t <= 3; t++) {
            const tx = h.x + t * (h.width * 0.26);
            g.poly([tx - 4, h.y - 2, tx, h.y - 14, tx + 4, h.y - 2])
              .fill({ color: 0xd9f99d, alpha: 0.88 * fade });
          }
        } else if (h.kind === 'lavaPool') {
          const boil = 0.86 + Math.sin(clock * 14) * 0.14;
          const fade = Math.min(1, a * 4);
          g.ellipse(h.x, h.y - 2, h.width, 16).fill({ color: 0xdc2626, alpha: 0.55 * fade });
          g.ellipse(h.x, h.y - 3, h.width * 0.82 * boil, 10).fill({ color: 0xf97316, alpha: 0.8 * fade });
          g.ellipse(h.x, h.y - 4, h.width * 0.45, 5).fill({ color: 0xfef08a, alpha: 0.85 * fade });
        } else if (h.kind === 'cursedSigil') {
          g.ellipse(h.x, h.y - 3, h.width, 18).fill({ color: 0x22c55e, alpha: 0.38 * a });
          g.rect(h.x - h.width * 0.55, h.y - 220, h.width * 1.1, 220).fill({ color: 0x4ade80, alpha: 0.25 * a });
        } else {
          g.rect(h.x - h.width * 0.85, h.y - 420, h.width * 1.7, 420).fill({ color: h.color, alpha: 0.34 * a });
          g.rect(h.x - h.width * 0.35, h.y - 420, h.width * 0.7, 420).fill({ color: 0xffffff, alpha: 0.9 * a });
        }
      }
    }
  }
}
