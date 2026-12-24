import { Container, Graphics } from 'pixi.js';

export const PVE_WIDENED_CLASSIC_WIDTH = 6200; // 124m for Maps 1–4 in PvE combat
export const DEFAULT_CLASSIC_WIDTH = 5000;     // 100m for Lobby, Training, Duel, PvP, Map 5

export const EXPANSION_BATTLE_WIDTHS: Readonly<Record<string, number>> = Object.freeze({
  map6: 6600,
  map7: 7200,
  map8: 7800,
  map9: 8000,
  map10: 8200,
  map11: 8400,
  map12: 8800,
});

export type ArenaWeatherMode =
  | 'none'
  | 'blood_smoke'
  | 'storm_rain'
  | 'foundry_smoke'
  | 'blizzard_fog'
  | 'ash_smoke';

export const ARENA_ENV_CONFIG = Object.freeze({
  // Bùn Lầy (Mud / Frost-Bog) — Map 1 & Map 6
  mudPatchHalfWidth: 165,
  mudPlayerMoveMult: 0.68,       // -32% move speed while grounded in mud
  mudEnemyMoveMult: 0.72,        // -28% for non-boss enemies
  mudBossMoveMult: 0.90,         // Boss slightly slowed only

  // Lốc Xoáy Di Động (Roaming Tornado) — Map 2 & Map 8
  tornadoSpeedPx: 145,
  tornadoHalfWidth: 64,
  tornadoPullForcePx: 230,
  tornadoLiftVy: -460,
  tornadoPlayerHpRatio: 0.05,
  tornadoEnemyHpRatio: 0.08,
  tornadoBossHpRatio: 0.03,
  tornadoHitCooldownSec: 0.95,

  // Động Đất Sạt Lở (Seismic Earthquake) — Map 4 & Map 7
  quakeCycleSec: 14.0,
  quakeWarningSec: 1.8,
  quakePlayerHpRatio: 0.07,
  quakePlayerStaggerSec: 0.55,
  quakePlayerStunSec: 1.05,
  quakeEnemyHpRatio: 0.10,
  quakeEnemyStunSec: 1.25,
  quakeBossHpRatio: 0.03,
  quakeBossSlowSec: 1.8,
  quakeEnemyLaunchVy: -310,

  // Visibility Weather (Mưa Giảm Tầm Nhìn / Khói / Bão Tuyết)
  rainVignetteAlpha: 0.44,
  blizzardVignetteAlpha: 0.46,
  smokeHazeAlpha: 0.28,
});

export function getBattleWidthForMap(mapKey: string, isPvECombat: boolean): number {
  if (!isPvECombat) return DEFAULT_CLASSIC_WIDTH;
  if (mapKey in EXPANSION_BATTLE_WIDTHS) return EXPANSION_BATTLE_WIDTHS[mapKey];
  if (mapKey === 'astral_void_spire') return DEFAULT_CLASSIC_WIDTH;
  if (
    mapKey === 'crimson_moon' ||
    mapKey === 'sakura_ruins' ||
    mapKey === 'thunder_citadel' ||
    mapKey === 'obsidian_foundry'
  ) {
    return PVE_WIDENED_CLASSIC_WIDTH;
  }
  return DEFAULT_CLASSIC_WIDTH;
}

/**
 * Deterministic continuous walkable terrain elevation offset (px).
 * Negative = elevated hill/ridge (higher up on screen).
 * Positive = sunken basin/mud hollow (lower down on screen).
 * Strictly returns 0 on Map 5 (`astral_void_spire`), inactive combat, and tapers to 0 at edges.
 */
export function sampleMapTerrainElevation(
  mapKey: string | null,
  x: number,
  arenaLeft: number,
  arenaRight: number
): number {
  if (!mapKey || mapKey === 'astral_void_spire' || arenaRight <= arenaLeft) return 0;
  if (x <= arenaLeft || x >= arenaRight) return 0;

  const span = arenaRight - arenaLeft;
  const local = x - arenaLeft;
  const fadeDist = Math.min(280, span * 0.18);
  const edgeFade = Math.max(0, Math.min(1, local / fadeDist, (arenaRight - x) / fadeDist));
  const smoothFade = edgeFade * edgeFade * (3 - 2 * edgeFade);
  const t = local / span;

  let raw: number;
  switch (mapKey) {
    case 'crimson_moon':
      // Temple mounds (-18px) alternating with sunken mud basins (+14..+18px)
      raw = Math.sin(t * Math.PI * 6 - 0.5) * 14 + Math.cos(t * Math.PI * 3) * 5 + 2;
      break;
    case 'sakura_ruins':
      // Smooth rolling hillsides (-26..+14px)
      raw = Math.sin(t * Math.PI * 4.5) * 18 + Math.sin(t * Math.PI * 9 + 0.8) * 6 - 6;
      break;
    case 'thunder_citadel':
      // Terraced weathered ridges & ancient steps (-24..+12px)
      raw = Math.tanh(Math.sin(t * Math.PI * 5) * 2.2) * 15 + Math.cos(t * Math.PI * 10) * 4 - 6;
      break;
    case 'obsidian_foundry':
      // Sunken forge trenches & raised iron ridges (-20..+18px)
      raw = Math.sin(t * Math.PI * 7 + 0.3) * 15 + Math.cos(t * Math.PI * 3.5) * 5 - 1;
      break;
    case 'map6':
      // Glacial undulations & sunken frost-bog hollows (-28..+18px)
      raw = Math.sin(t * Math.PI * 6.5) * 19 + Math.cos(t * Math.PI * 13) * 5 - 4;
      break;
    case 'map7':
      // Jagged volcanic crags & ash depressions (-30..+20px)
      raw = Math.sin(t * Math.PI * 8) * 17 + Math.sin(t * Math.PI * 16 + 1.1) * 9 - 5;
      break;
    case 'map8':
      // Warped ancient rune swells (-26..+16px)
      raw = Math.sin(t * Math.PI * 5.5 + 0.4) * 17 + Math.cos(t * Math.PI * 11) * 6 - 5;
      break;
    default:
      return 0;
  }

  return Math.max(-30, Math.min(20, raw * smoothFade));
}

export interface ArenaEnvAlert {
  label: string;
  color: string;
  countdownSec?: number;
}

export interface ArenaEnvPlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  maxHp: number;
  grounded: boolean;
  invincible: boolean;
}

export interface ArenaEnvEnemyLike {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  killed: boolean;
  state: string;
}

export interface ArenaEnvCallbacks {
  onDamagePlayer: (
    dmg: number,
    launchVy: number | null,
    staggerSec: number,
    label: string,
    color: number,
    stunSec?: number
  ) => void;
  onDamageEnemy: (
    enemyId: number,
    dmg: number,
    launchVy: number | null,
    guardDmg: number,
    slowSec: number,
    label: string,
    color: number,
    stunSec?: number
  ) => void;
  onCameraShake?: (intensity: number) => void;
  onFloatingText?: (x: number, y: number, text: string, color: number, size?: number) => void;
}

interface MudPatch {
  x: number;
  halfWidth: number;
  isFrost: boolean;
}

interface RoamingTornado {
  x: number;
  minX: number;
  maxX: number;
  dir: 1 | -1;
  speed: number;
  color: number;
  accent: number;
  hitCooldowns: Map<string, number>;
}

interface SmokePuff {
  x: number;
  yOff: number;
  radius: number;
  speed: number;
  phase: number;
}

interface WeatherStreak {
  xNorm: number;
  yNorm: number;
  len: number;
  speed: number;
}

/**
 * Manages widened PvE uneven terrain elevation, surface/roaming hazards
 * (Mud/Frost-Bog, Roaming Tornadoes, Seismic Earthquakes), and readability-safe
 * atmospheric visibility weather overlays (Rain, Blizzard, Smoke) across Maps 1–8.
 */
export class ArenaEnvironmentController {
  public readonly worldContainer = new Container();
  public readonly screenOverlay = new Container();

  private readonly worldGfx = new Graphics();
  private readonly screenGfx = new Graphics();

  private mapKey: string | null = null;
  private active = false;
  private groundY = 560;
  private arenaLeft = 0;
  private arenaRight = DEFAULT_CLASSIC_WIDTH;
  private clock = 0;

  private weatherMode: ArenaWeatherMode = 'none';
  private mudPatches: MudPatch[] = [];
  private tornadoes: RoamingTornado[] = [];
  private quakeEnabled = false;
  private quakeTimer = 0;
  private quakeWarning = false;
  private quakeFlashTimer = 0;
  private smokePuffs: SmokePuff[] = [];
  private streaks: WeatherStreak[] = [];
  private lastPlayerInMud = false;

  constructor() {
    this.worldContainer.addChild(this.worldGfx);
    this.screenOverlay.addChild(this.screenGfx);
    // Avoid blocking UI clicks if placed on stage
    this.screenOverlay.eventMode = 'none';
    this.worldContainer.eventMode = 'none';
  }

  public setup(
    mapKey: string | null,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    isPvECombat: boolean
  ): void {
    this.clear();
    this.mapKey = mapKey;
    this.groundY = groundY;
    this.arenaLeft = arenaLeft;
    this.arenaRight = arenaRight;

    if (!mapKey || !isPvECombat) return;
    this.active = true;
    const span = Math.max(1000, arenaRight - arenaLeft);

    switch (mapKey) {
      case 'crimson_moon':
        this.weatherMode = 'blood_smoke';
        this.mudPatches = [0.24, 0.50, 0.76].map((f) => ({
          x: arenaLeft + span * f,
          halfWidth: ARENA_ENV_CONFIG.mudPatchHalfWidth,
          isFrost: false,
        }));
        break;
      case 'sakura_ruins':
        this.tornadoes = [
          {
            x: arenaLeft + Math.min(900, span * 0.25),
            minX: arenaLeft + 520,
            maxX: arenaRight - 520,
            dir: 1,
            speed: ARENA_ENV_CONFIG.tornadoSpeedPx,
            color: 0xf472b6,
            accent: 0xfde047,
            hitCooldowns: new Map(),
          },
        ];
        break;
      case 'thunder_citadel':
        this.weatherMode = 'storm_rain';
        break;
      case 'obsidian_foundry':
        this.quakeEnabled = true;
        this.weatherMode = 'foundry_smoke';
        break;
      case 'astral_void_spire':
        // Map 5 uses VoidFloatingRockField exclusively (no roaming tornadoes)
        break;
      case 'map6':
        this.weatherMode = 'blizzard_fog';
        this.mudPatches = [0.22, 0.50, 0.78].map((f) => ({
          x: arenaLeft + span * f,
          halfWidth: ARENA_ENV_CONFIG.mudPatchHalfWidth,
          isFrost: true,
        }));
        break;
      case 'map7':
        this.quakeEnabled = true;
        this.weatherMode = 'ash_smoke';
        break;
      case 'map8':
        this.tornadoes = [
          {
            x: arenaLeft + span * 0.30,
            minX: arenaLeft + 420,
            maxX: arenaLeft + span * 0.48,
            dir: 1,
            speed: ARENA_ENV_CONFIG.tornadoSpeedPx * 1.05,
            color: 0xc084fc,
            accent: 0xe879f9,
            hitCooldowns: new Map(),
          },
          {
            x: arenaLeft + span * 0.70,
            minX: arenaLeft + span * 0.52,
            maxX: arenaRight - 420,
            dir: -1,
            speed: ARENA_ENV_CONFIG.tornadoSpeedPx * 1.05,
            color: 0x818cf8,
            accent: 0x38bdf8,
            hitCooldowns: new Map(),
          },
        ];
        break;
    }

    if (
      this.weatherMode === 'blood_smoke' ||
      this.weatherMode === 'foundry_smoke' ||
      this.weatherMode === 'ash_smoke'
    ) {
      const count = Math.max(12, Math.round(span / 320));
      for (let i = 0; i < count; i++) {
        this.smokePuffs.push({
          x: arenaLeft + (i / count) * span,
          yOff: -12 - (i % 4) * 34,
          radius: 95 + (i % 5) * 32,
          speed: 22 + (i % 3) * 14,
          phase: i * 1.37,
        });
      }
    }

    if (this.weatherMode === 'storm_rain' || this.weatherMode === 'blizzard_fog') {
      const count = this.weatherMode === 'storm_rain' ? 78 : 64;
      for (let i = 0; i < count; i++) {
        this.streaks.push({
          xNorm: ((i * 73) % 1000) / 1000,
          yNorm: ((i * 197) % 1000) / 1000,
          len: this.weatherMode === 'storm_rain' ? 22 + (i % 4) * 7 : 3 + (i % 4) * 1.5,
          speed: this.weatherMode === 'storm_rain' ? 1.45 + (i % 5) * 0.16 : 0.42 + (i % 5) * 0.08,
        });
      }
    }
  }

  public clear(): void {
    this.active = false;
    this.mapKey = null;
    this.weatherMode = 'none';
    this.mudPatches = [];
    this.tornadoes = [];
    this.quakeEnabled = false;
    this.quakeTimer = 0;
    this.quakeWarning = false;
    this.quakeFlashTimer = 0;
    this.smokePuffs = [];
    this.streaks = [];
    this.lastPlayerInMud = false;
    this.clock = 0;
    this.worldGfx.clear();
    this.screenGfx.clear();
  }

  public isActive(): boolean {
    return this.active;
  }

  public setGroundY(groundY: number): void {
    this.groundY = groundY;
  }

  public getElevationOffset(x: number): number {
    if (!this.active) return 0;
    return sampleMapTerrainElevation(this.mapKey, x, this.arenaLeft, this.arenaRight);
  }

  public getGroundYAt(x: number): number {
    return this.groundY + this.getElevationOffset(x);
  }

  public isPointInMud(x: number, grounded: boolean): boolean {
    if (!this.active || !grounded || !this.mudPatches.length) return false;
    return this.mudPatches.some((m) => Math.abs(x - m.x) <= m.halfWidth);
  }

  public getPlayerMoveSpeedMult(x: number, grounded: boolean): number {
    return this.isPointInMud(x, grounded) ? ARENA_ENV_CONFIG.mudPlayerMoveMult : 1;
  }

  public getEnemyMoveSpeedMult(x: number, grounded: boolean, isBoss: boolean): number {
    if (!this.isPointInMud(x, grounded)) return 1;
    return isBoss ? ARENA_ENV_CONFIG.mudBossMoveMult : ARENA_ENV_CONFIG.mudEnemyMoveMult;
  }

  public getTornadoPullForce(x: number, y: number, isBoss: boolean): number {
    // Boss strictly immune to pull/displacement CC
    if (!this.active || isBoss || !this.tornadoes.length) return 0;
    const pullRadius = ARENA_ENV_CONFIG.tornadoHalfWidth * 2.1;
    let total = 0;
    for (const t of this.tornadoes) {
      const dx = t.x - x;
      const dist = Math.abs(dx);
      const localGround = this.getGroundYAt(t.x);
      if (dist > 6 && dist <= pullRadius && y >= localGround - 280 && y <= localGround + 40) {
        const strength = 1 - dist / pullRadius;
        total += Math.sign(dx) * ARENA_ENV_CONFIG.tornadoPullForcePx * (0.45 + 0.55 * strength);
      }
    }
    return total;
  }

  public getWeatherMode(): ArenaWeatherMode {
    return this.weatherMode;
  }

  public isQuakeWarning(): boolean {
    return this.quakeWarning;
  }

  public getMudPatches(): ReadonlyArray<{ x: number; halfWidth: number; isFrost: boolean }> {
    return this.mudPatches;
  }

  public getTornadoes(): ReadonlyArray<{ x: number; dir: 1 | -1 }> {
    return this.tornadoes;
  }

  public getNearestTornadoX(x: number, radius: number): number | null {
    if (!this.active || !this.tornadoes.length) return null;
    let bestX: number | null = null;
    let bestDist = radius;
    for (const t of this.tornadoes) {
      const d = Math.abs(t.x - x);
      if (d <= bestDist) {
        bestDist = d;
        bestX = t.x;
      }
    }
    return bestX;
  }

  public getActiveAlert(): ArenaEnvAlert | null {
    if (!this.active) return null;
    if (this.quakeEnabled && this.quakeWarning) {
      return {
        label: 'ĐỘNG ĐẤT SẮP NỔ — NHẢY / NÉ TRÁNH CHOÁNG!',
        color: '#f97316',
        countdownSec: Math.max(0.1, ARENA_ENV_CONFIG.quakeCycleSec - this.quakeTimer),
      };
    }
    if (this.lastPlayerInMud) {
      return {
        label: this.mapKey === 'map6' ? 'BÙN BĂNG (-32% TỐC ĐỘ)' : 'BÙN LẦY (-32% TỐC ĐỘ)',
        color: this.mapKey === 'map6' ? '#67e8f9' : '#a16207',
      };
    }
    if (this.tornadoes.length > 0) {
      return { label: 'LỐC XOÁY DI ĐỘNG', color: '#e879f9' };
    }
    switch (this.weatherMode) {
      case 'storm_rain':
        return { label: 'MƯA BÃO GIẢM TẦM NHÌN', color: '#38bdf8' };
      case 'blizzard_fog':
        return { label: 'BÃO TUYẾT GIẢM TẦM NHÌN', color: '#bae6fd' };
      case 'foundry_smoke':
        return { label: 'KHÓI LÒ RÈN · ĐỘNG ĐẤT 14S', color: '#fb923c' };
      case 'ash_smoke':
        return { label: 'KHÓI TRO · ĐỘNG ĐẤT 14S', color: '#f87171' };
      case 'blood_smoke':
        return { label: 'BÙN LẦY & KHÓI HUYẾT NGUYỆT', color: '#f87171' };
      default:
        return null;
    }
  }

  public update(
    dt: number,
    player: ArenaEnvPlayerState,
    enemies: ReadonlyArray<ArenaEnvEnemyLike>,
    cb: ArenaEnvCallbacks,
    screenWidth: number,
    screenHeight: number,
    render = true
  ): void {
    if (!this.active) return;
    this.clock += dt;
    this.lastPlayerInMud = this.isPointInMud(player.x, player.grounded);

    this.updateTornadoes(dt, player, enemies, cb);
    this.updateEarthquake(dt, player, enemies, cb);
    this.updateSmokeAndWeather(dt);

    if (render) {
      this.renderWorld();
      this.renderScreenOverlay(screenWidth, screenHeight);
    }
  }

  private updateTornadoes(
    dt: number,
    player: ArenaEnvPlayerState,
    enemies: ReadonlyArray<ArenaEnvEnemyLike>,
    cb: ArenaEnvCallbacks
  ): void {
    const cfg = ARENA_ENV_CONFIG;
    for (const t of this.tornadoes) {
      t.x += t.dir * t.speed * dt;
      if (t.x <= t.minX) {
        t.x = t.minX;
        t.dir = 1;
      } else if (t.x >= t.maxX) {
        t.x = t.maxX;
        t.dir = -1;
      }

      for (const [k, cd] of t.hitCooldowns) {
        if (cd <= dt) t.hitCooldowns.delete(k);
        else t.hitCooldowns.set(k, cd - dt);
      }

      const localGround = this.getGroundYAt(t.x);
      if (
        !player.invincible &&
        Math.abs(player.x - t.x) <= cfg.tornadoHalfWidth &&
        player.y >= localGround - 250 &&
        player.y <= localGround + 35 &&
        !t.hitCooldowns.has('player')
      ) {
        t.hitCooldowns.set('player', cfg.tornadoHitCooldownSec);
        const dmg = Math.max(6, Math.round(player.maxHp * cfg.tornadoPlayerHpRatio));
        cb.onDamagePlayer(dmg, cfg.tornadoLiftVy, 0.25, 'LỐC XOÁY!', t.color);
      }

      for (const e of enemies) {
        if (e.killed || e.state === 'death' || e.isDummy) continue;
        const key = `e_${e.id}`;
        if (
          Math.abs(e.x - t.x) <= cfg.tornadoHalfWidth &&
          e.y >= localGround - 250 &&
          e.y <= localGround + 35 &&
          !t.hitCooldowns.has(key)
        ) {
          t.hitCooldowns.set(key, cfg.tornadoHitCooldownSec);
          const ratio = e.isBoss ? cfg.tornadoBossHpRatio : cfg.tornadoEnemyHpRatio;
          const dmg = Math.max(6, Math.round(e.maxHp * ratio));
          // STRICT Boss CC immunity: Boss takes damage + slow, NEVER launched!
          cb.onDamageEnemy(
            e.id,
            dmg,
            e.isBoss ? null : cfg.tornadoLiftVy,
            e.isBoss ? 14 : 20,
            e.isBoss ? 1.6 : 0.8,
            e.isBoss ? 'GIÓ XOÁY' : 'CUỐN LỐC!',
            t.color
          );
        }
      }
    }
  }

  private updateEarthquake(
    dt: number,
    player: ArenaEnvPlayerState,
    enemies: ReadonlyArray<ArenaEnvEnemyLike>,
    cb: ArenaEnvCallbacks
  ): void {
    if (!this.quakeEnabled) return;
    const cfg = ARENA_ENV_CONFIG;
    if (this.quakeFlashTimer > 0) this.quakeFlashTimer = Math.max(0, this.quakeFlashTimer - dt);

    this.quakeTimer += dt;
    const warningStart = cfg.quakeCycleSec - cfg.quakeWarningSec;
    if (this.quakeTimer >= warningStart && this.quakeTimer < cfg.quakeCycleSec) {
      const progress = (this.quakeTimer - warningStart) / Math.max(0.01, cfg.quakeWarningSec);
      if (!this.quakeWarning) {
        this.quakeWarning = true;
        cb.onFloatingText?.(player.x, player.y - 148, 'ĐỘNG ĐẤT! NHẢY / NÉ TRÁNH CHOÁNG!', 0xf97316, 20);
      }
      cb.onCameraShake?.(2.0 + progress * 2.5);
    }

    if (this.quakeTimer >= cfg.quakeCycleSec) {
      this.quakeTimer = 0;
      this.quakeWarning = false;
      this.quakeFlashTimer = 0.65;
      cb.onCameraShake?.(13);

      if (player.grounded && !player.invincible) {
        const dmg = Math.max(8, Math.round(player.maxHp * cfg.quakePlayerHpRatio));
        cb.onDamagePlayer(dmg, -200, cfg.quakePlayerStaggerSec, 'ĐỘNG ĐẤT!', 0xf97316, cfg.quakePlayerStunSec);
      } else {
        cb.onFloatingText?.(player.x, player.y - 120, 'NÉ ĐỘNG ĐẤT!', 0x67e8f9, 17);
      }

      for (const e of enemies) {
        if (e.killed || e.state === 'death' || e.isDummy) continue;
        const groundAtE = this.getGroundYAt(e.x);
        if (Math.abs(e.y - groundAtE) <= 26) {
          const ratio = e.isBoss ? cfg.quakeBossHpRatio : cfg.quakeEnemyHpRatio;
          const dmg = Math.max(8, Math.round(e.maxHp * ratio));
          // STRICT Boss CC immunity: Boss takes damage + slow, NEVER stunned/launched!
          cb.onDamageEnemy(
            e.id,
            dmg,
            e.isBoss ? null : cfg.quakeEnemyLaunchVy,
            e.isBoss ? 18 : 24,
            e.isBoss ? cfg.quakeBossSlowSec : 0.7,
            'ĐỘNG ĐẤT!',
            0xfb923c,
            e.isBoss ? 0 : cfg.quakeEnemyStunSec
          );
        }
      }
    }
  }

  private updateSmokeAndWeather(dt: number): void {
    const span = Math.max(1000, this.arenaRight - this.arenaLeft);
    for (const s of this.smokePuffs) {
      s.x += s.speed * dt;
      if (s.x > this.arenaRight + s.radius) s.x = this.arenaLeft - s.radius;
    }
    for (const st of this.streaks) {
      st.yNorm += st.speed * dt;
      st.xNorm -= st.speed * 0.28 * dt;
      if (st.yNorm > 1.05) {
        st.yNorm = -0.05;
        st.xNorm = (st.xNorm + 0.37 + Math.sin(this.clock * 3.1 + st.len) * 0.15 + 1) % 1;
      }
      if (st.xNorm < -0.05) st.xNorm += 1.1;
    }
    void span;
  }

  private renderWorld(): void {
    const g = this.worldGfx;
    g.clear();

    // 1. Mud / Frost-Bog patches hugging uneven terrain contour
    for (const m of this.mudPatches) {
      const steps = 10;
      const fill = m.isFrost ? 0x164e63 : 0x3f2a1d;
      const rim = m.isFrost ? 0x38bdf8 : 0x78350f;
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const px = m.x - m.halfWidth + (i / steps) * m.halfWidth * 2;
        const py = this.getGroundYAt(px) - 2;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      for (let i = steps; i >= 0; i--) {
        const px = m.x - m.halfWidth + (i / steps) * m.halfWidth * 2;
        const edgeRatio = 1 - Math.abs(px - m.x) / m.halfWidth;
        const py = this.getGroundYAt(px) + 12 + edgeRatio * 10;
        g.lineTo(px, py);
      }
      g.closePath();
      g.fill({ color: fill, alpha: 0.88 });
      g.stroke({ color: rim, width: 2.2, alpha: 0.72 });

      // Bubbling mud / slush ripples
      for (let b = -2; b <= 2; b++) {
        const bx = m.x + b * 54 + Math.sin(this.clock * 2.1 + b) * 6;
        const by = this.getGroundYAt(bx) + 6;
        const br = 3 + ((Math.sin(this.clock * 3.4 + b * 1.9) + 1) * 2.2);
        g.circle(bx, by, br);
        g.fill({ color: rim, alpha: 0.42 });
      }
    }

    // 2. Drifting Smoke / Mist clouds (low alpha so silhouettes stay crisp!)
    if (this.smokePuffs.length > 0) {
      const smokeCol =
        this.weatherMode === 'blood_smoke'
          ? 0x7f1d1d
          : this.weatherMode === 'foundry_smoke'
          ? 0x44403c
          : 0x334155;
      for (const s of this.smokePuffs) {
        const sy = this.getGroundYAt(s.x) + s.yOff + Math.sin(this.clock * 0.9 + s.phase) * 14;
        g.circle(s.x, sy, s.radius);
        g.fill({ color: smokeCol, alpha: 0.14 });
      }
    }

    // 3. Seismic Earthquake fissure telegraph & eruption glow
    if (this.quakeEnabled && (this.quakeWarning || this.quakeFlashTimer > 0)) {
      const intensity = this.quakeFlashTimer > 0 ? 0.95 : 0.48 + 0.36 * Math.abs(Math.sin(this.clock * 18));
      const step = 190;
      for (let x = this.arenaLeft + 140; x < this.arenaRight - 140; x += step) {
        const gy = this.getGroundYAt(x);
        g.moveTo(x - 42, gy + 2);
        g.lineTo(x - 14, gy + 18);
        g.lineTo(x + 8, gy + 6);
        g.lineTo(x + 28, gy + 24);
        g.lineTo(x + 48, gy + 12);
        g.stroke({ color: 0xf97316, width: this.quakeFlashTimer > 0 ? 5 : 2.8, alpha: intensity });
        // Rising seismic warning pebbles during warning
        if (this.quakeWarning) {
          const hop = Math.abs(Math.sin(this.clock * 14 + x * 0.03)) * 18;
          g.rect(x - 4, gy - 6 - hop, 5, 5).fill({ color: 0xfbbf24, alpha: intensity * 0.9 });
          g.rect(x + 22, gy - 4 - hop * 0.7, 4, 4).fill({ color: 0xf97316, alpha: intensity * 0.85 });
        }
        if (this.quakeFlashTimer > 0) {
          g.moveTo(x, gy);
          g.lineTo(x + Math.sin(x) * 14, gy - 84);
          g.stroke({ color: 0xfde047, width: 3.4, alpha: this.quakeFlashTimer * 0.95 });
        }
      }
    }

    // 4. Roaming Tornado layered funnels
    for (const t of this.tornadoes) {
      const baseY = this.getGroundYAt(t.x);
      const layers = 11;
      for (let i = 0; i < layers; i++) {
        const frac = i / (layers - 1);
        const ly = baseY - 12 - frac * 240;
        const rx = 20 + frac * 54;
        const sway = Math.sin(this.clock * 8.5 + i * 0.9) * (6 + frac * 14);
        g.ellipse(t.x + sway, ly, rx, 9 + frac * 6);
        g.stroke({ color: i % 2 === 0 ? t.color : t.accent, width: 3.2 - frac * 1.1, alpha: 0.48 - frac * 0.16 });
      }
      // Ground swirl indicator ring
      g.ellipse(t.x, baseY + 2, ARENA_ENV_CONFIG.tornadoHalfWidth, 12);
      g.fill({ color: t.color, alpha: 0.22 });
      g.stroke({ color: t.accent, width: 1.8, alpha: 0.65 });
    }
  }

  private renderScreenOverlay(width: number, height: number): void {
    const g = this.screenGfx;
    g.clear();
    if (this.weatherMode === 'none' || width <= 0 || height <= 0) return;

    const cfg = ARENA_ENV_CONFIG;
    if (this.weatherMode === 'storm_rain') {
      // Subtle outer-edge storm vignette keeping center combat zone clear!
      const sideW = width * 0.18;
      const topH = height * 0.14;
      g.rect(0, 0, sideW, height).fill({ color: 0x0f172a, alpha: cfg.rainVignetteAlpha });
      g.rect(width - sideW, 0, sideW, height).fill({ color: 0x0f172a, alpha: cfg.rainVignetteAlpha });
      g.rect(0, 0, width, topH).fill({ color: 0x0f172a, alpha: cfg.rainVignetteAlpha * 0.72 });

      for (const st of this.streaks) {
        const sx = st.xNorm * width;
        const sy = st.yNorm * height;
        g.moveTo(sx, sy);
        g.lineTo(sx - st.len * 0.34, sy + st.len);
        g.stroke({ color: 0xbae6fd, width: 1.4, alpha: 0.42 });
      }
    } else if (this.weatherMode === 'blizzard_fog') {
      const sideW = width * 0.22;
      const topH = height * 0.16;
      for (let i = 0; i < 18; i++) {
        const depth = 1 - i / 18;
        const alpha = cfg.blizzardVignetteAlpha * depth * depth;
        const w = sideW / 18;
        g.rect(i * w, 0, w + 0.5, height).rect(width - (i+1)*w, 0, w + 0.5, height)
          .fill({ color: 0xe0f2fe, alpha: alpha * 0.48 });
        g.rect(0, i * topH / 18, width, topH / 18 + 0.5).fill({ color: 0xcbd5e1, alpha: alpha * 0.32 });
      }

      for (const st of this.streaks) {
        const sx = st.xNorm * width;
        const sy = st.yNorm * height;
        g.circle(sx, sy, st.len * 0.52);
        g.fill({ color: 0xf8fafc, alpha: 0.65 });
      }
    } else {
      // Subtle peripheral atmospheric smoke tint for blood_smoke / foundry_smoke / ash_smoke
      const edgeCol =
        this.weatherMode === 'blood_smoke'
          ? 0x450a0a
          : this.weatherMode === 'foundry_smoke'
          ? 0x1c1917
          : 0x27272a;
      const sideW = width * 0.14;
      for (let i = 0; i < 12; i++) {
        const w = sideW / 12;
        const h = height * 0.09 / 12;
        const alpha = cfg.smokeHazeAlpha * (1 - i / 12);
        g.rect(i*w, 0, w+0.5, height).rect(width - (i+1)*w, 0, w+0.5, height).fill({ color: edgeCol, alpha });
        g.rect(0, height - (i+1)*h, width, h+0.5).fill({ color: edgeCol, alpha: alpha * 0.65 });
      }
    }
  }
}
