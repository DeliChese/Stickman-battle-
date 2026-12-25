import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import { BALANCE_RULES } from '../../config/balanceRules';
import type {
  ActiveMapDebuffHudItem,
  DifficultyMode,
  ExpansionMapConfig,
  HazardAlertHudState,
  MapHazardConfig,
} from '../../types/mapExpansion';
import { computeEffectiveDebuffs } from '../../config/balanceRules';
import { resolvePlayerStunResist } from './combatDamageResolver';
import { battleRandom } from './duelRandom';

export interface HazardTargetEntity {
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
  stunTimer: number;
  currentAttack: unknown;
}

export interface HazardUpdateContext {
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    hp: number;
    maxHp: number;
    invincibleTimer: number;
    state: string;
    stunTimer: number;
    currentAttack: unknown;
    stunResistPct?: number;
  };
  enemies: HazardTargetEntity[];
  groundY: number;
  onDamagePlayer: (dmg: number, knockbackX: number, label: string) => void;
  onDamageEnemy: (enemy: HazardTargetEntity, dmg: number, knockbackX: number, label: string) => void;
  onCameraShake?: (intensity: number) => void;
  onFloatingText: (x: number, y: number, text: string, color: number, size?: number) => void;
  onHazardAlertChange?: (alert: HazardAlertHudState) => void;
}

type HazardPhase = 'idle' | 'telegraph' | 'active' | 'cooldown';

interface HazardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
  gravity: number;
}

interface HazardArcFlash {
  x1: number;
  x2: number;
  y: number;
  life: number;
  maxLife: number;
  seed: number;
}

interface HazardShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: number;
}

interface HazardInstance {
  key: string;
  config: MapHazardConfig;
  x: number;
  endX?: number;
  heightOffset: number;
  phase: HazardPhase;
  timer: number;
  hitsRemaining: number;
  maxHits: number;
  hp: number;
  maxHp: number;
  activeTickAcc: number;
  shakeProxy: { dx: number; tilt: number; glow: number };
  activeTween: gsap.core.Tween | null;
  view: Container;
  gfx: Graphics;
  cooldownLeft: number;
}

const MAX_PARTICLES = 120;

export function buildActiveMapDebuffHudItems(
  config: ExpansionMapConfig | null,
  mode: DifficultyMode,
  playerInToxicCloud: boolean,
  gameMode?: string
): ActiveMapDebuffHudItem[] {
  if (!config) {
    if (mode === 'HARDCORE' && (gameMode === 'campaign' || gameMode === 'survival' || gameMode === 'boss_rush')) {
      return [
        {
          id: 'classic_hardcore',
          labelVi: 'Hardcore',
          valueText: '+35% HP/ATK/DEF',
          source: 'HARDCORE',
        },
      ];
    }
    return [];
  }
  const effective = computeEffectiveDebuffs(config.normalDebuffs, config.hardcoreExtraDebuffs, mode);
  const items: ActiveMapDebuffHudItem[] = effective.badges.map((badge) => {
    let labelVi = 'Hiệu ứng sân';
    if (badge.stat === 'ATK') labelVi = 'Giảm công';
    else if (badge.stat === 'DEF') labelVi = 'Giảm thủ';
    else if (badge.stat === 'CD') labelVi = 'Tăng hồi chiêu';
    else if (badge.stat === 'HEAL') labelVi = 'Giảm hồi máu';
    return {
      id: badge.id,
      labelVi,
      valueText: badge.label,
      source: badge.source,
    };
  });

  if (playerInToxicCloud) {
    items.push({
      id: 'hazard_toxic_def',
      labelVi: 'Nhiễm độc (-DEF)',
      valueText: `-${Math.round(BALANCE_RULES.toxicTankDefPenalty * 100)}% DEF`,
      source: 'HAZARD',
    });
  }
  return items;
}

/**
 * Standalone PixiJS v8 + GSAP friendly-fire HazardManager for Maps 6–8.
 * All hazards follow hitMask: ['player', 'enemy'] and layered telegraph -> impact -> dissipate VFX.
 * Maps 1–5 never activate this manager.
 */
export class HazardManager {
  public readonly container = new Container();
  private readonly fxGfx = new Graphics();

  private readonly instances: HazardInstance[] = [];
  private readonly particles: HazardParticle[] = [];
  private readonly shockwaves: HazardShockwave[] = [];
  private readonly arcFlashes: HazardArcFlash[] = [];

  private activeConfig: ExpansionMapConfig | null = null;
  private groundY = 580;
  private clock = 0;
  private lastAlertKey = '0::0';

  constructor() {
    this.container.addChild(this.fxGfx);
  }

  public isActive(): boolean {
    return this.instances.length > 0;
  }

  public setup(config: ExpansionMapConfig, groundY: number): void {
    this.dispose();
    this.activeConfig = config;
    this.groundY = groundY;

    for (const hCfg of config.hazards) {
      hCfg.placements.forEach((p, idx) => {
        const view = new Container();
        const gfx = new Graphics();
        view.addChild(gfx);
        this.container.addChildAt(view, 0);

        const maxHits = hCfg.hitsToTrigger ?? 3;
        const maxHp = hCfg.baseHp ?? 220;
        // Stagger initial timers so multiple structures don't fire simultaneously on frame 1
        const staggerOffset = idx * 3.8;

        this.instances.push({
          key: `${hCfg.id}_${idx}`,
          config: hCfg,
          x: p.x,
          endX: p.endX,
          heightOffset: p.heightOffset ?? 64,
          phase: 'idle',
          timer: Math.max(0, hCfg.intervalSec - 6.5 - staggerOffset),
          hitsRemaining: maxHits,
          maxHits,
          hp: maxHp,
          maxHp,
          activeTickAcc: 0,
          shakeProxy: { dx: 0, tilt: 0, glow: 0 },
          activeTween: null,
          view,
          gfx,
          cooldownLeft: 0,
        });
      });
    }
  }

  public isEntityInsideToxicCloud(x: number, y: number): boolean {
    for (const inst of this.instances) {
      if (inst.config.type !== 'TOXIC_TANK' || inst.phase !== 'active') continue;
      if (Math.abs(x - inst.x) <= inst.config.radius && Math.abs(y - this.groundY) <= 155) {
        return true;
      }
    }
    return false;
  }

  /**
   * Allows player attacks and VOLATILE_DEATH explosions to damage DESTRUCTIBLE / BOTH hazards
   * to trigger them early as a tactical friendly-fire trap.
   */
  public damageHazardsInRadius(
    x: number,
    y: number,
    radius: number,
    damage: number,
    onFloatingText?: (tx: number, ty: number, text: string, color: number, size?: number) => void
  ): number {
    let hitCount = 0;
    for (const inst of this.instances) {
      if (inst.config.destructibility === 'PERIODIC') continue;
      if (inst.phase !== 'idle') continue;
      const dist = Math.hypot(inst.x - x, this.groundY - 52 - y);
      if (dist > radius + 58) continue;

      hitCount++;
      this.spawnParticles(inst.x, this.groundY - 56, 6, inst.config.type === 'TOXIC_TANK' ? 0x4ade80 : 0xfb923c, 150, 260);
      this.pulseHitShake(inst);

      if (inst.config.type === 'TOXIC_TANK') {
        inst.hitsRemaining = Math.max(0, inst.hitsRemaining - 1);
        onFloatingText?.(
          inst.x,
          this.groundY - 128,
          inst.hitsRemaining > 0 ? `BỂ ĐỘC (${inst.maxHits - inst.hitsRemaining}/${inst.maxHits})` : 'KÍCH HOẠT BẪY ĐỘC!',
          0x4ade80,
          15
        );
        if (inst.hitsRemaining <= 0) {
          this.startTelegraph(inst);
        }
      } else if (inst.config.type === 'COLLAPSING_PILLAR') {
        inst.hp = Math.max(0, inst.hp - Math.max(18, Math.round(damage)));
        onFloatingText?.(
          inst.x,
          this.groundY - 152,
          inst.hp > 0 ? `-${Math.round(damage)} TRỤ` : 'TRỤ ĐÁ NỨT VỠ!',
          0xfb923c,
          15
        );
        if (inst.hp <= 0) {
          this.startTelegraph(inst);
        }
      }
    }
    return hitCount;
  }

  private pulseHitShake(inst: HazardInstance): void {
    gsap.killTweensOf(inst.shakeProxy);
    inst.shakeProxy.dx = -6;
    inst.activeTween = gsap.to(inst.shakeProxy, {
      dx: 0,
      duration: 0.22,
      ease: 'elastic.out(1.2, 0.3)',
    });
  }

  private startTelegraph(inst: HazardInstance): void {
    if (inst.phase === 'telegraph' || inst.phase === 'active') return;
    inst.phase = 'telegraph';
    inst.timer = inst.config.telegraphSec;

    if (inst.activeTween) inst.activeTween.kill();
    gsap.killTweensOf(inst.shakeProxy);
    inst.shakeProxy.dx = -7;
    inst.shakeProxy.glow = 0.2;
    inst.activeTween = gsap.to(inst.shakeProxy, {
      dx: 7,
      tilt: inst.config.type === 'COLLAPSING_PILLAR' ? 0.14 : 0,
      glow: 1,
      duration: 0.11,
      repeat: Math.max(2, Math.floor(inst.config.telegraphSec / 0.11)),
      yoyo: true,
      ease: 'sine.inOut',
    });
  }

  public update(dt: number, ctx: HazardUpdateContext): void {
    if (!this.activeConfig || this.instances.length === 0) return;
    this.clock += dt;
    this.groundY = ctx.groundY;

    let urgentAlert: HazardAlertHudState = {
      active: false,
      label: null,
      type: null,
      countdownSec: 0,
    };

    for (const inst of this.instances) {
      if (inst.phase === 'idle') {
        inst.timer += dt;
        // Ambient map-signature VFX sparkles so structures feel alive before telegraphing
        if (Math.random() < dt * 2.2) {
          const ambientColor =
            inst.config.type === 'TOXIC_TANK'
              ? 0x4ade80
              : inst.config.type === 'COLLAPSING_PILLAR'
              ? 0xf97316
              : 0xc084fc;
          this.spawnParticles(inst.x + (Math.random() - 0.5) * 44, this.groundY - 40 - Math.random() * 60, 1, ambientColor, 26, -35);
        }
        if (inst.timer >= inst.config.intervalSec) {
          this.startTelegraph(inst);
        }
      } else if (inst.phase === 'telegraph') {
        inst.timer -= dt;
        if (
          !urgentAlert.active ||
          inst.timer < urgentAlert.countdownSec
        ) {
          urgentAlert = {
            active: true,
            label: inst.config.alertLabelVi,
            type: inst.config.type,
            countdownSec: Math.max(0.1, Number(inst.timer.toFixed(1))),
          };
        }
        if (inst.timer <= 0) {
          this.activateHazard(inst, ctx);
        }
      } else if (inst.phase === 'active') {
        inst.timer -= dt;
        inst.activeTickAcc += dt;
        if (inst.config.type === 'TOXIC_TANK' && inst.activeTickAcc >= 0.5) {
          inst.activeTickAcc -= 0.5;
          this.applyToxicTick(inst, 0.5, ctx);
        }
        if (inst.config.type === 'TOXIC_TANK' && Math.random() < dt * 16) {
          this.spawnParticles(
            inst.x + (Math.random() - 0.5) * inst.config.radius * 1.6,
            this.groundY - 12 - Math.random() * 55,
            1,
            battleRandom() < 0.5 ? 0x4ade80 : 0xa3e635,
            45,
            -55
          );
        }
        if (inst.timer <= 0) {
          this.resetHazardToCooldown(inst);
        }
      } else if (inst.phase === 'cooldown') {
        inst.cooldownLeft -= dt;
        if (inst.cooldownLeft <= 0) {
          inst.phase = 'idle';
          inst.timer = 0;
          inst.hitsRemaining = inst.maxHits;
          inst.hp = inst.maxHp;
          inst.shakeProxy.dx = 0;
          inst.shakeProxy.tilt = 0;
          inst.shakeProxy.glow = 0;
        }
      }

      this.renderInstance(inst);
    }

    this.updateFxPools(dt);
    this.renderFxPools();
    this.emitAlertIfChanged(urgentAlert, ctx.onHazardAlertChange);
  }

  private activateHazard(inst: HazardInstance, ctx: HazardUpdateContext): void {
    if (inst.activeTween) {
      inst.activeTween.kill();
      inst.activeTween = null;
    }
    gsap.killTweensOf(inst.shakeProxy);
    inst.shakeProxy.dx = 0;
    inst.shakeProxy.glow = 0;

    const type = inst.config.type;
    if (type === 'TOXIC_TANK') {
      inst.phase = 'active';
      inst.timer = inst.config.durationSec ?? BALANCE_RULES.toxicTankCloudDurationSec;
      inst.activeTickAcc = 0;
      this.shockwaves.push({
        x: inst.x,
        y: this.groundY - 26,
        radius: 28,
        maxRadius: inst.config.radius,
        life: 0,
        maxLife: 0.42,
        color: 0x4ade80,
      });
      this.spawnParticles(inst.x, this.groundY - 40, 18, 0x84cc16, 200, 180);
      ctx.onCameraShake?.(9);
      ctx.onFloatingText(inst.x, this.groundY - 128, 'VỠ BỂ ĐỘC! -20% DEF', 0x4ade80, 18);
      this.applyToxicTick(inst, 0.5, ctx);
    } else if (type === 'COLLAPSING_PILLAR') {
      inst.phase = 'cooldown';
      inst.cooldownLeft = 4.0;
      inst.shakeProxy.tilt = 1.45;
      this.shockwaves.push({
        x: inst.x,
        y: this.groundY - 10,
        radius: 34,
        maxRadius: inst.config.radius,
        life: 0,
        maxLife: 0.38,
        color: 0xf97316,
      });
      this.spawnParticles(inst.x, this.groundY - 24, 24, 0xfb923c, 280, 520);
      this.spawnParticles(inst.x, this.groundY - 30, 14, 0x64748b, 220, 480);
      ctx.onCameraShake?.(16);
      ctx.onFloatingText(inst.x, this.groundY - 140, 'TRỤ ĐÁ SẬP ĐÈ!', 0xef4444, 20);
      this.applyPillarCrush(inst, ctx);
    } else if (type === 'LIGHTNING_PYLON') {
      inst.phase = 'cooldown';
      inst.cooldownLeft = 2.6;
      const endX = inst.endX ?? inst.x + 860;
      const arcY = this.groundY - inst.heightOffset;
      this.arcFlashes.push({
        x1: inst.x,
        x2: endX,
        y: arcY,
        life: 0,
        maxLife: 0.42,
        seed: battleRandom() * 1000,
      });
      const midX = (inst.x + endX) * 0.5;
      this.spawnParticles(midX, arcY, 16, 0x38bdf8, 240, 260);
      this.spawnParticles(inst.x, arcY, 8, 0xe0f2fe, 190, 200);
      this.spawnParticles(endX, arcY, 8, 0xe0f2fe, 190, 200);
      ctx.onCameraShake?.(12);
      ctx.onFloatingText(midX, arcY - 68, 'HỒ QUANG LÔI ĐIỆN!', 0x38bdf8, 19);
      this.applyLightningArc(inst, endX, arcY, ctx);
    }
  }

  private applyToxicTick(inst: HazardInstance, fractionSec: number, ctx: HazardUpdateContext): void {
    const pcts = BALANCE_RULES.hazardDamagePercent.TOXIC_TANK;
    const hitMask = inst.config.hitMask;

    if (hitMask.includes('player') && this.isInsideZone(ctx.player.x, ctx.player.y, inst.x, inst.config.radius, 155)) {
      const dmg = Math.max(1, Math.round(ctx.player.maxHp * pcts.player * fractionSec));
      ctx.onDamagePlayer(dmg, 0, 'KHÍ ĐỘC');
    }
    if (hitMask.includes('enemy')) {
      for (const e of ctx.enemies) {
        if (e.killed || e.state === 'death' || e.isDummy) continue;
        if (!this.isInsideZone(e.x, e.y, inst.x, inst.config.radius, 155)) continue;
        const rate = e.isBoss ? pcts.boss : pcts.enemy;
        const dmg = Math.max(1, Math.round(e.maxHp * rate * fractionSec));
        ctx.onDamageEnemy(e, dmg, 0, 'ĐỘC');
      }
    }
  }

  private applyPillarCrush(inst: HazardInstance, ctx: HazardUpdateContext): void {
    const pcts = BALANCE_RULES.hazardDamagePercent.COLLAPSING_PILLAR;
    const hitMask = inst.config.hitMask;

    if (hitMask.includes('player') && this.isInsideZone(ctx.player.x, ctx.player.y, inst.x, inst.config.radius, 180)) {
      const dmg = Math.max(1, Math.round(ctx.player.maxHp * pcts.player));
      ctx.onDamagePlayer(dmg, (ctx.player.x >= inst.x ? 1 : -1) * 220, 'TRỤ SẬP');
      if (ctx.player.invincibleTimer <= 0) {
        const stunRes = resolvePlayerStunResist(
          BALANCE_RULES.pillarStunNormalSec,
          ctx.player.stunResistPct ?? 0,
          battleRandom
        );
        if (stunRes.resisted || stunRes.stunSec <= 0) {
          ctx.onFloatingText(ctx.player.x, ctx.player.y - 118, 'KHÁNG CHOÁNG!', 0x34d399, 16);
        } else {
          ctx.player.stunTimer = Math.max(ctx.player.stunTimer, stunRes.stunSec);
          ctx.player.currentAttack = null;
        }
      }
    }
    if (hitMask.includes('enemy')) {
      for (const e of ctx.enemies) {
        if (e.killed || e.state === 'death' || e.isDummy) continue;
        if (!this.isInsideZone(e.x, e.y, inst.x, inst.config.radius, 180)) continue;
        const rate = e.isBoss ? pcts.boss : pcts.enemy;
        const dmg = Math.max(1, Math.round(e.maxHp * rate));
        const stunSec = e.isBoss ? BALANCE_RULES.pillarStunBossSec : BALANCE_RULES.pillarStunNormalSec;
        e.stunTimer = Math.max(e.stunTimer, stunSec);
        e.currentAttack = null;
        ctx.onDamageEnemy(e, dmg, (e.x >= inst.x ? 1 : -1) * 200, e.isBoss ? 'NGẮT TRỤ SẬP' : 'CHOÁNG TRỤ SẬP');
      }
    }
  }

  private applyLightningArc(inst: HazardInstance, endX: number, arcY: number, ctx: HazardUpdateContext): void {
    const pcts = BALANCE_RULES.hazardDamagePercent.LIGHTNING_PYLON;
    const hitMask = inst.config.hitMask;
    const minX = Math.min(inst.x, endX) - 18;
    const maxX = Math.max(inst.x, endX) + 18;
    const bandY = inst.config.radius;

    if (hitMask.includes('player')) {
      const pMidY = ctx.player.y - 48;
      if (ctx.player.x >= minX && ctx.player.x <= maxX && Math.abs(pMidY - arcY) <= bandY) {
        const dmg = Math.max(1, Math.round(ctx.player.maxHp * pcts.player));
        const dir = ctx.player.x >= (minX + maxX) * 0.5 ? 1 : -1;
        ctx.onDamagePlayer(dmg, dir * 340, 'SÉT NGANG');
        if (ctx.player.invincibleTimer <= 0) ctx.player.currentAttack = null;
      }
    }
    if (hitMask.includes('enemy')) {
      for (const e of ctx.enemies) {
        if (e.killed || e.state === 'death' || e.isDummy) continue;
        const eMidY = e.y - 48;
        if (e.x >= minX && e.x <= maxX && Math.abs(eMidY - arcY) <= bandY) {
          const rate = e.isBoss ? pcts.boss : pcts.enemy;
          const dmg = Math.max(1, Math.round(e.maxHp * rate));
          const dir = e.x >= (minX + maxX) * 0.5 ? 1 : -1;
          e.currentAttack = null;
          ctx.onDamageEnemy(e, dmg, dir * 320, 'GIẬT SÉT');
        }
      }
    }
  }

  private isInsideZone(tx: number, ty: number, cx: number, rx: number, ry: number): boolean {
    return Math.abs(tx - cx) <= rx && Math.abs(ty - this.groundY) <= ry;
  }

  private resetHazardToCooldown(inst: HazardInstance): void {
    inst.phase = 'cooldown';
    inst.cooldownLeft = 2.0;
    inst.shakeProxy.glow = 0;
  }

  private renderInstance(inst: HazardInstance): void {
    const g = inst.gfx;
    g.clear();
    const ox = inst.x + inst.shakeProxy.dx;
    const gy = this.groundY;
    const isTelegraph = inst.phase === 'telegraph';

    if (inst.config.type === 'TOXIC_TANK') {
      // Ground danger zone (red telegraph before detonation)
      if (isTelegraph) {
        const pulse = 0.55 + 0.45 * Math.sin(this.clock * 16);
        g.ellipse(inst.x, gy - 4, inst.config.radius, 22).fill({ color: 0xef4444, alpha: 0.16 * pulse });
        g.ellipse(inst.x, gy - 4, inst.config.radius, 22).stroke({ color: 0xef4444, width: 3, alpha: 0.92 * pulse });
      }
      // Poison cloud VFX when active (5s)
      if (inst.phase === 'active') {
        const fade = Math.min(1, inst.timer / 0.8);
        g.ellipse(inst.x, gy - 44, inst.config.radius, 64).fill({ color: 0x22c55e, alpha: 0.22 * fade });
        g.ellipse(inst.x, gy - 32, inst.config.radius * 0.78, 44).fill({ color: 0xa3e635, alpha: 0.18 * fade });
        g.ellipse(inst.x, gy - 4, inst.config.radius, 18).stroke({ color: 0x4ade80, width: 3, alpha: 0.82 * fade });
      } else if (inst.phase !== 'cooldown') {
        // Cryo-toxic tank silhouette
        g.roundRect(ox - 26, gy - 112, 52, 108, 12).fill({ color: 0x0f172a, alpha: 0.92 });
        g.roundRect(ox - 22, gy - 104, 44, 88, 9).fill({
          color: isTelegraph ? 0xef4444 : 0x22c55e,
          alpha: 0.35 + inst.shakeProxy.glow * 0.38,
        });
        g.roundRect(ox - 26, gy - 112, 52, 108, 12).stroke({
          color: isTelegraph ? 0xf87171 : 0x38bdf8,
          width: 3,
        });
        // Hit pips (shows remaining hits before early trap detonation)
        for (let i = 0; i < inst.maxHits; i++) {
          const filled = i < inst.hitsRemaining;
          g.circle(ox - 12 + i * 12, gy - 124, 4).fill({ color: filled ? 0x4ade80 : 0x334155 });
        }
      }
      return;
    }

    if (inst.config.type === 'COLLAPSING_PILLAR') {
      if (isTelegraph) {
        const pulse = 0.55 + 0.45 * Math.sin(this.clock * 15);
        g.rect(inst.x - inst.config.radius, gy - 20, inst.config.radius * 2, 22).fill({
          color: 0xef4444,
          alpha: 0.2 * pulse,
        });
        g.rect(inst.x - inst.config.radius, gy - 20, inst.config.radius * 2, 22).stroke({
          color: 0xef4444,
          width: 3,
          alpha: 0.95 * pulse,
        });
      }
      if (inst.phase !== 'cooldown') {
        const lean = inst.shakeProxy.tilt * 26;
        g.moveTo(ox - 28, gy)
          .lineTo(ox + 28, gy)
          .lineTo(ox + 22 + lean, gy - 188)
          .lineTo(ox - 22 + lean, gy - 188)
          .closePath()
          .fill({ color: 0x1e293b, alpha: 0.96 });
        g.moveTo(ox - 28, gy)
          .lineTo(ox + 28, gy)
          .lineTo(ox + 22 + lean, gy - 188)
          .lineTo(ox - 22 + lean, gy - 188)
          .closePath()
          .stroke({ color: isTelegraph ? 0xef4444 : 0xf97316, width: 3 });
        // Destructible base HP bar inside PixiJS (never React)
        const ratio = Math.max(0, inst.hp / Math.max(1, inst.maxHp));
        g.roundRect(ox - 28, gy - 206, 56, 7, 3).fill({ color: 0x0f172a, alpha: 0.85 });
        g.roundRect(ox - 27, gy - 205, 54 * ratio, 5, 2).fill({ color: ratio < 0.35 ? 0xef4444 : 0xfb923c });
      }
      return;
    }

    if (inst.config.type === 'LIGHTNING_PYLON') {
      const endX = inst.endX ?? inst.x + 860;
      const arcY = gy - inst.heightOffset;
      const drawPylon = (px: number) => {
        g.roundRect(px - 16, gy - 126, 32, 126, 6).fill({ color: 0x1e1b4b, alpha: 0.95 });
        g.roundRect(px - 16, gy - 126, 32, 126, 6).stroke({
          color: isTelegraph ? 0xf43f5e : 0xa855f7,
          width: 2.5,
        });
        g.circle(px, arcY, 10 + inst.shakeProxy.glow * 6).fill({
          color: isTelegraph ? 0xf43f5e : 0x38bdf8,
          alpha: 0.95,
        });
      };
      drawPylon(inst.x);
      drawPylon(endX);

      if (isTelegraph) {
        const pulse = 0.5 + 0.5 * Math.sin(this.clock * 20);
        g.rect(inst.x, arcY - 22, endX - inst.x, 44).fill({ color: 0xef4444, alpha: 0.14 * pulse });
        g.moveTo(inst.x, arcY).lineTo(endX, arcY).stroke({ color: 0xef4444, width: 4, alpha: 0.92 * pulse });
      }
    }
  }

  private updateFxPools(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life += dt;
      const t = Math.min(1, s.life / s.maxLife);
      s.radius = s.maxRadius * (0.2 + 0.8 * t);
      if (s.life >= s.maxLife) this.shockwaves.splice(i, 1);
    }
    for (let i = this.arcFlashes.length - 1; i >= 0; i--) {
      const a = this.arcFlashes[i];
      a.life += dt;
      if (a.life >= a.maxLife) this.arcFlashes.splice(i, 1);
    }
  }

  private renderFxPools(): void {
    const g = this.fxGfx;
    g.clear();

    for (const s of this.shockwaves) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      g.ellipse(s.x, s.y, s.radius, Math.max(12, s.radius * 0.2)).stroke({
        color: s.color,
        width: 5 * alpha + 1,
        alpha: 0.9 * alpha,
      });
    }

    for (const arc of this.arcFlashes) {
      const alpha = Math.max(0, 1 - arc.life / arc.maxLife);
      const segs = 16;
      const span = arc.x2 - arc.x1;
      const trace = (width: number, color: number, a: number, jitter: number) => {
        g.moveTo(arc.x1, arc.y);
        for (let i = 1; i < segs; i++) {
          const px = arc.x1 + (span * i) / segs;
          const py = arc.y + Math.sin(arc.seed + i * 2.1 + this.clock * 40) * jitter;
          g.lineTo(px, py);
        }
        g.lineTo(arc.x2, arc.y);
        g.stroke({ color, width, alpha: a * alpha });
      };
      trace(14, 0xa855f7, 0.45, 18);
      trace(7, 0x38bdf8, 0.85, 12);
      trace(2.5, 0xffffff, 1.0, 6);
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      g.circle(p.x, p.y, p.radius).fill({ color: p.color, alpha });
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: number,
    speed: number,
    gravity: number
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp - 80,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.35,
        radius: 3 + Math.random() * 4,
        color,
        gravity,
      });
    }
  }

  private emitAlertIfChanged(alert: HazardAlertHudState, cb?: (a: HazardAlertHudState) => void): void {
    if (!cb) return;
    const key = alert.active ? `1:${alert.type}:${Math.ceil(alert.countdownSec)}` : '0::0';
    if (key !== this.lastAlertKey) {
      this.lastAlertKey = key;
      cb(alert);
    }
  }

  public dispose(): void {
    for (const inst of this.instances) {
      if (inst.activeTween) inst.activeTween.kill();
      gsap.killTweensOf(inst.shakeProxy);
      gsap.killTweensOf(inst.view);
      this.container.removeChild(inst.view);
      inst.gfx.destroy();
      inst.view.destroy();
    }
    this.instances.length = 0;
    this.particles.length = 0;
    this.shockwaves.length = 0;
    this.arcFlashes.length = 0;
    this.fxGfx.clear();
    this.activeConfig = null;
    this.lastAlertKey = '0::0';
  }
}
