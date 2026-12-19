import { Container, Graphics } from 'pixi.js';
import { PIXELS_PER_METER } from '../arena';
import { CHARACTER_DEFINITIONS } from '../classes';
import { FighterRenderer } from '../fighterRenderer';
import { buildHeroRenderOptions, buildHeroSkeletonOptions } from '../render/heroRenderOptions';
import { computeSkeleton, evaluateTargetPose } from '../rig';
import type { Vec2 } from '../types';

export const KOHANO_CONFIG = {
  comboRecoverySeconds: 0.7,
  finalHitMultiplier: 2.0,
  eCooldown: 10.0,
  eBackflipDuration: 0.24,
  eBackflipSpeed: 420,
  eLungeSpeed: 1080,
  eLungeMaxRange: 9.5 * PIXELS_PER_METER,
  eSilenceDuration: 5.0,
  eBleedDuration: 4.0,
  eBleedDpsFactor: 0.28,
  eEscapeWindow: 4.2,
  rEscapeSpeed: 760,
  rEscapeVy: -360,
  fBlinkCooldown: 12.0,
  fBlinkRange: 6.2 * PIXELS_PER_METER,
  qDuration: 10.0,
  qMoveSpeedBonus: 0.25,
  qDodgeBonus: 0.28,
  qCcResistBonus: 0.2,
  qCloneCountMin: 5,
  qCloneCountMax: 7,
  qCloneHp: 40,
  qCloneSpeed: 350,
  qCloneDamageFactor: 0.34,
  qChokeMaxDuration: 3.4,
  qChokeResistStart: 100,
  qChokeResistDrainPerSec: 28,
  qChokeResistMashGain: 13.5,
  qChokeStunSeconds: 2.0,
  qChokeCritMult: 1.5,
  bossMarkScale: 0.7,
  bossSlowSeconds: 2.5,
  bossSlowFactor: 0.25,
} as const;

export interface KohanoClone {
  id: number;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  speedMult: number;
  phase: number;
  attackCooldown: number;
  grabbing: boolean;
}

export interface KohanoAfterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  color: number;
}

export interface KohanoChokeSession {
  targetId: number;
  targetName: string;
  targetX: number;
  targetY: number;
  holdTime: number;
  maxDuration: number;
  chargeRatio: number; // 0..1 from holding LMB
  resistMeter: number; // 0..100, defender mashes E to keep > 0
  aiMashTimer: number;
  resolved: boolean;
}

export interface KohanoSnapshot {
  escapeReady: boolean;
  escapeWindowTimer: number;
  blinkCooldown: number;
  ultTimer: number;
  cloneCount: number;
  choking: boolean;
  chokeChargePct: number;
  chokeResistPct: number;
  silenceActive: boolean;
  silenceRemaining: number;
}

/** Pure deterministic helper for Kohano clone count (5..7 inclusive) */
export function rollKohanoCloneCount(rng: () => number = Math.random): number {
  const span = KOHANO_CONFIG.qCloneCountMax - KOHANO_CONFIG.qCloneCountMin + 1;
  return KOHANO_CONFIG.qCloneCountMin + Math.floor(Math.max(0, Math.min(0.9999, rng())) * span);
}

/** Computes Kohano choke-hold slam damage multiplier with Boss mark scaling */
export function computeKohanoChokeSlamDamage(
  baseAtk: number,
  chargeRatio: number,
  isBoss: boolean,
  brokeResist: boolean
): number {
  const clampedCharge = Math.max(0, Math.min(1, chargeRatio));
  const rawMult = (2.15 + clampedCharge * 1.45) * (brokeResist ? KOHANO_CONFIG.qChokeCritMult : 1.0);
  const scaled = baseAtk * rawMult * (isBoss ? KOHANO_CONFIG.bossMarkScale : 1.0);
  return Math.max(1, Math.round(scaled));
}

export interface KohanoTargetView {
  id: number;
  name: string;
  x: number;
  y: number;
  hp: number;
  isBoss: boolean;
  isDummy: boolean;
  isRemoteHuman: boolean;
}

export interface KohanoHitCallback {
  onCloneHit: (targetId: number, damage: number, isGrabTrigger: boolean) => void;
  onChokeResolve: (
    targetId: number,
    damage: number,
    stunSeconds: number,
    brokeResist: boolean,
    isBoss: boolean
  ) => void;
  onSpawnText: (x: number, y: number, text: string, color: number, size: number) => void;
  onSpawnRing: (x: number, y: number, color: number, radius: number) => void;
  onShake: (amount: number) => void;
}

/**
 * Pure simulation + PixiJS overlay controller for Kohano (S+ fighter/summoner).
 */
export class KohanoController {
  public readonly container = new Container();
  private readonly cloneLayer = new Container();
  private readonly gfx = new Graphics();
  private readonly cloneRenderers = new Map<number, FighterRenderer>();

  public blinkCooldown = 0;
  public escapeWindowTimer = 0;
  public ultTimer = 0;
  public eActiveTimer = 0;
  public eBackflipDone = false;
  public eLungeTarget: Vec2 | null = null;
  public eHitApplied = false;
  public eTickAcc = 0;
  public eSlashCount = 0;
  public lastSilencedTimer = 0;

  public clones: KohanoClone[] = [];
  public afterimages: KohanoAfterimage[] = [];
  public choke: KohanoChokeSession | null = null;

  private nextCloneId = 1;
  private clock = 0;
  private groundY = 560;

  constructor() {
    this.container.addChild(this.cloneLayer);
    this.container.addChild(this.gfx);
  }

  private clearCloneRenderers(): void {
    for (const r of this.cloneRenderers.values()) {
      this.cloneLayer.removeChild(r.container);
      r.container.destroy({ children: true });
    }
    this.cloneRenderers.clear();
  }

  public reset(): void {
    this.blinkCooldown = 0;
    this.escapeWindowTimer = 0;
    this.ultTimer = 0;
    this.eActiveTimer = 0;
    this.eBackflipDone = false;
    this.eLungeTarget = null;
    this.eHitApplied = false;
    this.eTickAcc = 0;
    this.eSlashCount = 0;
    this.lastSilencedTimer = 0;
    this.clones = [];
    this.afterimages = [];
    this.choke = null;
    this.clearCloneRenderers();
    this.gfx.clear();
  }

  public getSnapshot(): KohanoSnapshot {
    return {
      escapeReady: this.escapeWindowTimer > 0,
      escapeWindowTimer: Math.max(0, this.escapeWindowTimer),
      blinkCooldown: Math.max(0, this.blinkCooldown),
      ultTimer: Math.max(0, this.ultTimer),
      cloneCount: this.clones.length,
      choking: Boolean(this.choke && !this.choke.resolved),
      chokeChargePct: this.choke ? Math.round(this.choke.chargeRatio * 100) : 0,
      chokeResistPct: this.choke ? Math.round(this.choke.resistMeter) : 0,
      silenceActive: this.lastSilencedTimer > 0,
      silenceRemaining: Math.max(0, this.lastSilencedTimer),
    };
  }

  public addAfterimage(x: number, y: number, facing: 1 | -1, color = 0x1d4ed8): void {
    this.afterimages.push({ x, y, facing, life: 0.3, maxLife: 0.3, color });
    if (this.afterimages.length > 14) this.afterimages.shift();
  }

  public beginE(ownerX: number, ownerY: number, facing: 1 | -1, aimWorld: Vec2): void {
    this.eActiveTimer = 0.78;
    this.eBackflipDone = false;
    this.eHitApplied = false;
    this.eTickAcc = 0;
    this.eSlashCount = 0;
    const dx = aimWorld.x - ownerX;
    const clampedDx = Math.max(
      -KOHANO_CONFIG.eLungeMaxRange,
      Math.min(KOHANO_CONFIG.eLungeMaxRange, dx)
    );
    const targetX = Math.max(80, Math.min(4920, ownerX + (Math.abs(clampedDx) > 30 ? clampedDx : facing * 340)));
    this.eLungeTarget = { x: targetX, y: ownerY };
    this.addAfterimage(ownerX, ownerY, facing, 0x3b82f6);
  }

  public markEHit(silencedDuration = KOHANO_CONFIG.eSilenceDuration): void {
    this.eHitApplied = true;
    this.escapeWindowTimer = KOHANO_CONFIG.eEscapeWindow;
    this.lastSilencedTimer = Math.max(this.lastSilencedTimer, silencedDuration);
  }

  public consumeEscapeWindow(): boolean {
    if (this.escapeWindowTimer <= 0) return false;
    this.escapeWindowTimer = 0;
    return true;
  }

  public triggerBlink(
    ownerX: number,
    ownerY: number,
    facing: 1 | -1,
    aimWorld: Vec2,
    arenaWidth: number
  ): { x: number; y: number; facing: 1 | -1 } | null {
    if (this.blinkCooldown > 0) return null;
    this.blinkCooldown = KOHANO_CONFIG.fBlinkCooldown;
    const dx = aimWorld.x - ownerX;
    const dist = Math.hypot(dx, aimWorld.y - ownerY);
    const dir: 1 | -1 = Math.abs(dx) > 8 ? (dx >= 0 ? 1 : -1) : facing;
    const step = dist > 20 ? Math.min(KOHANO_CONFIG.fBlinkRange, dist) : KOHANO_CONFIG.fBlinkRange;
    const nextX = Math.max(70, Math.min(arenaWidth - 70, ownerX + dir * step));
    const midX = (ownerX + nextX) * 0.5;
    this.addAfterimage(ownerX, ownerY, dir, 0x1d4ed8);
    this.addAfterimage(midX, ownerY, dir, 0x2563eb);
    return { x: nextX, y: ownerY, facing: dir };
  }

  public beginUlt(ownerX: number, groundY: number, facing: 1 | -1, rng: () => number = Math.random): number {
    this.groundY = groundY;
    this.ultTimer = KOHANO_CONFIG.qDuration;
    this.choke = null;
    this.clones = [];
    const count = rollKohanoCloneCount(rng);
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * 78 + (rng() - 0.5) * 26;
      const cx = Math.max(90, Math.min(4910, ownerX + spread));
      this.clones.push({
        id: this.nextCloneId++,
        x: cx,
        y: groundY,
        vx: 0,
        facing,
        hp: KOHANO_CONFIG.qCloneHp,
        maxHp: KOHANO_CONFIG.qCloneHp,
        life: KOHANO_CONFIG.qDuration,
        maxLife: KOHANO_CONFIG.qDuration,
        speedMult: 0.85 + rng() * 0.35,
        phase: rng() * Math.PI * 2,
        attackCooldown: 0.15 + rng() * 0.25,
        grabbing: false,
      });
    }
    return count;
  }

  public startChoke(target: KohanoTargetView): boolean {
    if (this.choke && !this.choke.resolved) return false;
    this.choke = {
      targetId: target.id,
      targetName: target.name,
      targetX: target.x,
      targetY: target.y,
      holdTime: 0,
      maxDuration: KOHANO_CONFIG.qChokeMaxDuration,
      chargeRatio: 0,
      resistMeter: KOHANO_CONFIG.qChokeResistStart,
      aiMashTimer: 0.26,
      resolved: false,
    };
    return true;
  }

  public mashResist(): void {
    if (!this.choke || this.choke.resolved) return;
    this.choke.resistMeter = Math.min(100, this.choke.resistMeter + KOHANO_CONFIG.qChokeResistMashGain);
  }

  public damageClonesAt(x: number, y: number, radiusX: number, radiusY: number, damage: number): number {
    let killed = 0;
    for (let i = this.clones.length - 1; i >= 0; i--) {
      const c = this.clones[i];
      if (Math.abs(c.x - x) <= radiusX && Math.abs(c.y - 44 - y) <= radiusY) {
        c.hp -= damage;
        if (c.hp <= 0) {
          this.clones.splice(i, 1);
          killed++;
        }
      }
    }
    return killed;
  }

  /** Damages a specific clone by id (used by rival clones/summons in PvP). */
  public damageCloneById(cloneId: number, damage: number): { hit: boolean; killed: boolean; x: number; y: number } {
    const idx = this.clones.findIndex((c) => c.id === cloneId);
    if (idx < 0) return { hit: false, killed: false, x: 0, y: 0 };
    const c = this.clones[idx];
    c.hp -= damage;
    let killed = false;
    if (c.hp <= 0) {
      this.clones.splice(idx, 1);
      killed = true;
    }
    return { hit: true, killed, x: c.x, y: c.y };
  }

  public update(
    dt: number,
    ownerX: number,
    ownerY: number,
    groundY: number,
    baseAtk: number,
    holdingAttack: boolean,
    targets: KohanoTargetView[],
    callbacks: KohanoHitCallback,
    draw = true
  ): void {
    this.clock += dt;
    this.groundY = groundY;
    if (this.blinkCooldown > 0) this.blinkCooldown = Math.max(0, this.blinkCooldown - dt);
    if (this.escapeWindowTimer > 0) this.escapeWindowTimer = Math.max(0, this.escapeWindowTimer - dt);
    if (this.ultTimer > 0) this.ultTimer = Math.max(0, this.ultTimer - dt);
    if (this.eActiveTimer > 0) this.eActiveTimer = Math.max(0, this.eActiveTimer - dt);
    if (this.lastSilencedTimer > 0) this.lastSilencedTimer = Math.max(0, this.lastSilencedTimer - dt);

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    // Update active choke-hold minigame
    if (this.choke && !this.choke.resolved) {
      const target = targets.find((t) => t.id === this.choke?.targetId && t.hp > 0);
      if (!target) {
        this.choke = null;
      } else {
        this.choke.targetX = target.x;
        this.choke.targetY = target.y;
        this.choke.holdTime += dt;
        const chargeSpeed = holdingAttack ? 0.65 : 0.22;
        this.choke.chargeRatio = Math.min(1, this.choke.chargeRatio + chargeSpeed * dt);
        this.choke.resistMeter = Math.max(
          0,
          this.choke.resistMeter - (KOHANO_CONFIG.qChokeResistDrainPerSec + this.choke.chargeRatio * 14) * dt
        );

        // PvE / AI enemies automatically try to mash E so the minigame resolves fairly
        if (!target.isRemoteHuman && !target.isDummy) {
          this.choke.aiMashTimer -= dt;
          if (this.choke.aiMashTimer <= 0) {
            this.choke.aiMashTimer = target.isBoss ? 0.16 : 0.34;
            this.choke.resistMeter = Math.min(100, this.choke.resistMeter + 7.5);
          }
        }

        const brokeResist = this.choke.resistMeter <= 0;
        const timedOut = this.choke.holdTime >= this.choke.maxDuration;
        if (brokeResist || timedOut) {
          const dmg = computeKohanoChokeSlamDamage(
            baseAtk,
            this.choke.chargeRatio,
            target.isBoss,
            brokeResist
          );
          const stun = brokeResist && !target.isBoss ? KOHANO_CONFIG.qChokeStunSeconds : 0;
          this.choke.resolved = true;
          callbacks.onChokeResolve(target.id, dmg, stun, brokeResist, target.isBoss);
          callbacks.onSpawnRing(target.x, target.y - 36, brokeResist ? 0x60a5fa : 0x1d4ed8, brokeResist ? 120 : 80);
          callbacks.onShake(brokeResist ? 18 : 10);
          callbacks.onSpawnText(
            target.x,
            target.y - 115,
            brokeResist ? (target.isBoss ? 'CRIT BURST!' : 'SLAM! CHOÁNG 2s') : 'THOÁT KHỐNG!',
            brokeResist ? 0x60a5fa : 0xfacc15,
            20
          );
          this.choke = null;
          // Consume remaining clones after choke resolves
          this.clones = [];
        }
      }
    }

    // Update 5–7 autonomous clones during Q
    const liveTargets = targets.filter((t) => t.hp > 0);
    for (let i = this.clones.length - 1; i >= 0; i--) {
      const c = this.clones[i];
      c.life -= dt;
      c.attackCooldown = Math.max(0, c.attackCooldown - dt);
      if (c.life <= 0 || c.hp <= 0) {
        this.clones.splice(i, 1);
        continue;
      }
      if (liveTargets.length === 0) {
        c.vx = Math.sin(this.clock * 2.2 + c.phase) * 90;
        c.x = Math.max(80, Math.min(4920, c.x + c.vx * dt));
        continue;
      }
      // Pick closest target (or the choked target to circle ominously)
      let target = liveTargets[0];
      let bestDist = Math.abs(target.x - c.x);
      for (let j = 1; j < liveTargets.length; j++) {
        const d = Math.abs(liveTargets[j].x - c.x);
        if (d < bestDist) {
          bestDist = d;
          target = liveTargets[j];
        }
      }
      const dx = target.x - c.x;
      c.facing = dx >= 0 ? 1 : -1;
      const desiredOffset = this.choke ? Math.sin(this.clock * 5 + c.phase) * 95 : 0;
      const moveDx = dx + desiredOffset;
      if (Math.abs(moveDx) > 48) {
        c.vx = Math.sign(moveDx) * KOHANO_CONFIG.qCloneSpeed * c.speedMult;
        c.x = Math.max(80, Math.min(4920, c.x + c.vx * dt));
      } else {
        c.vx = 0;
        if (!this.choke && c.attackCooldown <= 0) {
          c.attackCooldown = 0.65;
          const cloneDmg = Math.max(6, Math.round(baseAtk * KOHANO_CONFIG.qCloneDamageFactor));
          if (target.isBoss || target.id < 0) {
            callbacks.onCloneHit(target.id, cloneDmg, true);
          } else {
            callbacks.onCloneHit(target.id, cloneDmg, true);
            this.startChoke(target);
            callbacks.onSpawnText(target.x, target.y - 108, 'SIẾT CỔ! [E] KHÁNG CỰ', 0x60a5fa, 18);
          }
        }
      }
    }

    if (draw) this.render(ownerX, ownerY);
  }

  private render(_ownerX: number, _ownerY: number): void {
    const g = this.gfx;
    g.clear();

    // Blink / Backflip afterimages
    for (const img of this.afterimages) {
      const a = Math.max(0, img.life / img.maxLife) * 0.48;
      g.circle(img.x, img.y - 54, 10).fill({ color: img.color, alpha: a });
      g.moveTo(img.x, img.y - 44).lineTo(img.x, img.y - 18).stroke({ color: img.color, width: 6, alpha: a });
      g.moveTo(img.x, img.y - 18).lineTo(img.x - 10, img.y).stroke({ color: img.color, width: 5, alpha: a });
      g.moveTo(img.x, img.y - 18).lineTo(img.x + 10, img.y).stroke({ color: img.color, width: 5, alpha: a });
    }

    // Sync 5–7 full-scale articulated Kohano clones (identical outfit, mask, glasses, headphones & steel bat!)
    const activeIds = new Set<number>();
    const kohanoDef = CHARACTER_DEFINITIONS.kohano;
    const skelOpts = buildHeroSkeletonOptions('kohano');
    for (const c of this.clones) {
      activeIds.add(c.id);
      let fr = this.cloneRenderers.get(c.id);
      if (!fr) {
        fr = new FighterRenderer();
        this.cloneRenderers.set(c.id, fr);
        this.cloneLayer.addChild(fr.container);
      }
      const moving = Math.abs(c.vx) > 22;
      const st = c.attackCooldown > 0.35 ? 'kohanoAttack1' : moving ? 'run' : 'idle';
      const stDur = st === 'kohanoAttack1' ? 0.32 : 0.72;
      const stTime = (this.clock + c.phase) % stDur;
      const pose = evaluateTargetPose(st, stTime, stDur, this.clock + c.phase, 0, 'kohano', false, false);
      const joints = computeSkeleton(c.x, c.y, c.facing, pose, 1.0, skelOpts);
      fr.container.alpha = Math.min(0.92, 0.56 + (c.life / c.maxLife) * 0.36);
      fr.render(
        joints,
        c.x,
        this.groundY,
        c.y,
        c.facing,
        kohanoDef.palette,
        1.0,
        buildHeroRenderOptions('kohano', {
          state: st,
          clock: this.clock + c.phase,
          facing: c.facing,
          energyAura: 0.42,
        })
      );

      // Subtle cobalt clone HP bar above head (clear silhouette readability!)
      const ratio = Math.max(0, c.hp / c.maxHp);
      g.roundRect(c.x - 24, c.y - 108, 48, 5, 2).fill({ color: 0x020617, alpha: 0.82 });
      g.roundRect(c.x - 23, c.y - 107, 46 * ratio, 3, 1.5).fill({ color: 0x3b82f6, alpha: 0.96 });
    }
    for (const [id, fr] of this.cloneRenderers.entries()) {
      if (!activeIds.has(id)) {
        this.cloneLayer.removeChild(fr.container);
        fr.container.destroy({ children: true });
        this.cloneRenderers.delete(id);
      }
    }

    // Choke-hold tug-of-war gauge above target
    if (this.choke && !this.choke.resolved) {
      const cx = this.choke.targetX;
      const cy = this.choke.targetY - 122;
      const w = 136;
      // Tension aura ring
      g.circle(cx, this.choke.targetY - 46, 38 + Math.sin(this.clock * 22) * 5).stroke({
        color: 0x3b82f6,
        width: 3,
        alpha: 0.85,
      });
      // Resist bar (opponent mashes E)
      g.roundRect(cx - w / 2, cy, w, 12, 4).fill({ color: 0x020617, alpha: 0.86 });
      g.roundRect(cx - w / 2, cy, w, 12, 4).stroke({ color: 0x60a5fa, width: 1.5, alpha: 0.95 });
      const resW = Math.max(0, (this.choke.resistMeter / 100) * (w - 4));
      const resColor = this.choke.resistMeter > 40 ? 0xfacc15 : 0xef4444;
      g.roundRect(cx - w / 2 + 2, cy + 2, resW, 8, 2.5).fill({ color: resColor, alpha: 0.95 });
      // Charge bar (Kohano holds LMB)
      const chgW = Math.max(0, this.choke.chargeRatio * (w - 4));
      g.roundRect(cx - w / 2, cy + 16, w, 7, 3).fill({ color: 0x0f172a, alpha: 0.84 });
      g.roundRect(cx - w / 2 + 2, cy + 17.5, chgW, 4, 2).fill({ color: 0x38bdf8, alpha: 0.95 });
    }
  }
}
