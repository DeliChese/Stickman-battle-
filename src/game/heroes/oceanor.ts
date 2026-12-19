import { battleRandom } from '../features/duelRandom';
import { Container, Graphics } from 'pixi.js';
import type { SkeletonJoints, Vec2 } from '../types';

export const OCEANOR_BASE_ATK = 30;
export const OCEANOR_SHARK_OUTBOUND_MULT = 2.5; // 250% baseAtk Guaranteed CRIT!
export const OCEANOR_SHARK_RETURN_MULT = 1.5; // 150% baseAtk on return bite!
export const OCEANOR_SHARK_DODGE_ESCAPE_CHANCE = 0.4;
export const OCEANOR_SKEWER_BASE_DMG = 100; // Giant Trident Skewer: 100 ATK + 15% Bonus CRIT Rate!
export const OCEANOR_SKEWER_BONUS_CRIT = 0.15;
export const OCEANOR_E_BEAM_RANGE = 850;
export const OCEANOR_E_STUN_SEC = 1.2;
const SHARK_SCALE = 1.45;
const SHARK_SPEED = 1480;
const SHARK_BITE_RADIUS = 116;

export function oceanorTridentTip({ handR, elbowR }: SkeletonJoints, scale: number): Vec2 {
  const dx = handR.x - elbowR.x;
  const dy = handR.y - elbowR.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: handR.x + dx * 82 * scale / length, y: handR.y + dy * 82 * scale / length };
}

export interface OceanorEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  invincibleTimer?: number;
  resistsCarry?: boolean;
  state: string;
}

export interface OceanorUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  tridentTip: Vec2;
  mouseWorld: Vec2;
  enemies: OceanorEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  critRate: number;
  critDamage: number;
  vfxScale: number;
  clock: number;
  dealOceanDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    forceCrit: boolean,
    tag?: string
  ) => void;
  moveEnemyTo: (
    enemyId: number, x: number, y: number, state?: 'impaled' | 'thrown' | 'stunned', caughtDuringDodge?: boolean,
  ) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playLightning: () => void;
  playSharkRoar: () => void;
  playSplash: () => void;
}

interface OceanBeamVfx {
  active: boolean;
  ox: number;
  oy: number;
  ex: number;
  ey: number;
  angle: number;
  life: number;
  maxLife: number;
  seed: number;
}

interface GreatWhiteSharkState {
  active: boolean;
  phase: 'outbound' | 'returning';
  x: number;
  y: number;
  facing: 1 | -1;
  huntTime: number;
  outboundMinTime: number;
  hitIdsOutbound: Set<number>;
  hitIdsReturn: Set<number>;
  escapedIds: Set<number>;
  draggedIds: number[];
  jawOpen: number;
  wake: Vec2[];
}

interface GiantTridentSkewerState {
  active: boolean;
  phase: 'impale' | 'fling';
  timer: number;
  duration: number;
  facing: 1 | -1;
  skeweredIds: number[];
  throwStartX: number;
  throwStartY: number;
  throwTargetX: number;
  impaleHitDone: boolean;
}

interface ShockArcVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface WaterWhirlpool {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
}

export class OceanorController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();

  private soakedEnemies = new Map<number, number>(); // enemyId -> seconds
  private beam: OceanBeamVfx = {
    active: false,
    ox: 0,
    oy: 0,
    ex: 0,
    ey: 0,
    angle: 0,
    life: 0,
    maxLife: 0.36,
    seed: 1,
  };
  private shark: GreatWhiteSharkState = {
    active: false,
    phase: 'outbound',
    x: 0,
    y: 0,
    facing: 1,
    huntTime: 0,
    outboundMinTime: 0,
    hitIdsOutbound: new Set(),
    hitIdsReturn: new Set(),
    escapedIds: new Set(),
    draggedIds: [],
    jawOpen: 0,
    wake: [],
  };
  private skewer: GiantTridentSkewerState = {
    active: false,
    phase: 'impale',
    timer: 0,
    duration: 0.44,
    facing: 1,
    skeweredIds: [],
    throwStartX: 0,
    throwStartY: 0,
    throwTargetX: 0,
    impaleHitDone: false,
  };
  private shockArcs: ShockArcVfx[] = [];
  private whirlpools: WaterWhirlpool[] = [];

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public reset(): void {
    this.soakedEnemies.clear();
    this.beam.active = false;
    this.shark.active = false;
    this.shark.hitIdsOutbound.clear();
    this.shark.hitIdsReturn.clear();
    this.shark.escapedIds.clear();
    this.shark.draggedIds = [];
    this.shark.wake = [];
    this.skewer.active = false;
    this.skewer.skeweredIds = [];
    this.shockArcs = [];
    this.whirlpools = [];
    this.gfx.clear();
  }

  public isSharkActive(): boolean {
    return this.shark.active || this.skewer.active;
  }

  public getPvpFxState(): {
    shark: { active: boolean; x: number; y: number; facing: 1 | -1 };
    beam: { active: boolean; ox: number; oy: number; ex: number; ey: number };
  } {
    return {
      shark: {
        active: this.shark.active,
        x: this.shark.x,
        y: this.shark.y,
        facing: this.shark.facing,
      },
      beam: {
        active: this.beam.active && this.beam.life > 0,
        ox: this.beam.ox,
        oy: this.beam.oy,
        ex: this.beam.ex,
        ey: this.beam.ey,
      },
    };
  }

  public isGiantTridentActive(): boolean {
    return this.skewer.active;
  }

  public getSharkPhase(): 'none' | 'outbound' | 'returning' {
    if (this.skewer.active) return 'returning';
    if (!this.shark.active) return 'none';
    return this.shark.phase === 'returning' ? 'returning' : 'outbound';
  }

  public getSoakedCount(): number {
    return this.soakedEnemies.size;
  }

  /** Passive: Trident hits apply Soaked (Thủy Ấn 5s); Hit 3 erupts a Tidal Whirlpool! */
  public onTridentHit(
    enemyId: number,
    enemyX: number,
    groundY: number,
    comboStep: number,
    ctx: Pick<OceanorUpdateContext, 'enemies' | 'damageMult' | 'dealOceanDamage' | 'addEnergy' | 'spawnAuraRing' | 'playSplash'>
  ): void {
    this.soakedEnemies.set(enemyId, 5.0);
    if (comboStep >= 3) {
      this.whirlpools.push({ x: enemyX, y: groundY - 8, life: 0.45, maxLife: 0.45, radius: 118 });
      ctx.spawnAuraRing(enemyX, groundY - 12, 0x22d3ee, 118);
      ctx.playSplash();
      const splashDmg = Math.round(15 * ctx.damageMult);
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - enemyX) <= 118) {
          this.soakedEnemies.set(e.id, 5.0);
          ctx.dealOceanDamage(e.id, splashDmg, 0, -90, 0, false, false, 'XOÁY TRIỀU');
        }
      }
      ctx.addEnergy(5);
    }
  }

  /** E: Trident Ocean Lightning — Extreme voltage ocean beam causing Stun (1.2s) & heavy Knockback! */
  public fireOceanLightningE(ctx: OceanorUpdateContext): void {
    const ox = ctx.tridentTip.x;
    const oy = ctx.tridentTip.y;
    const dx = ctx.mouseWorld.x - ox;
    const dy = ctx.mouseWorld.y - oy;
    let angle = Math.atan2(dy, dx);
    if (Math.abs(ctx.mouseWorld.x - ctx.playerX) < 48) angle = ctx.playerFacing === 1 ? 0 : Math.PI;
    const maxPitch = 0.48;
    if (Math.cos(angle) >= 0) {
      angle = Math.max(-maxPitch, Math.min(maxPitch, angle));
    } else {
      const rel = angle > 0 ? angle - Math.PI : angle + Math.PI;
      const clamped = Math.max(-maxPitch, Math.min(maxPitch, rel));
      angle = Math.PI + clamped;
    }

    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const ex = Math.max(ctx.arenaLeft + 24, Math.min(ctx.arenaRight - 24, ox + dirX * OCEANOR_E_BEAM_RANGE));
    const ey = Math.min(ctx.groundY - 6, Math.max(80, oy + dirY * OCEANOR_E_BEAM_RANGE));

    this.beam = {
      active: true,
      ox,
      oy,
      ex,
      ey,
      angle,
      life: 0.4,
      maxLife: 0.4,
      seed: battleRandom() * 100,
    };

    ctx.playLightning();
    ctx.addShake(17);
    ctx.spawnAuraRing(ox, oy, 0x67e8f9, 105);

    const pushDir = dirX >= 0 ? 1 : -1;
    let hitAny = false;
    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      const dist = pointToSegDist(e.x, e.y - 48, ctx.playerX, oy, ex, ey);
      if (dist <= 68) {
        hitAny = true;
        const isSoaked = (this.soakedEnemies.get(e.id) ?? 0) > 0;
        const base = isSoaked ? 54 : 47;
        const dmg = Math.round(base * ctx.damageMult);
        const stunSec = e.isBoss ? 0 : OCEANOR_E_STUN_SEC;
        ctx.dealOceanDamage(
          e.id,
          dmg,
          pushDir * (e.isBoss ? 240 : 480),
          e.isBoss ? -60 : -155,
          stunSec,
          true,
          false,
          isSoaked ? 'LÔI HẢI +15%!' : 'LÔI HẢI!'
        );
        this.soakedEnemies.set(e.id, 5.0);
        ctx.spawnAuraRing(e.x, e.y - 48, 0x22d3ee, 95);
      }
    }
    if (hitAny) {
      ctx.addEnergy(14);
      ctx.pushEvent('ĐINH BA LÔI HẢI — CHOÁNG & ĐẨY LÙI!');
    }
  }

  /**
   * Q: CÁ MẬP TRẮNG ĐẠI DƯƠNG & ĐINH BA PHÓNG ĐẠI!
   * - Lượt đi: Cá mập lao cắn CHÍ MẠNG 250% baseAtk!
   * - Lượt về: Cắn 150% baseAtk & KÉO 1–3 kẻ địch về trước mặt Oceanor!
   * - Kết liễu: Phóng đại Đinh Ba đâm xiên qua (100 ATK + 15% CRIT) rồi gỡ ném vào đám địch gây ngã + sét giật nhẹ AoE!
   */
  public summonGreatWhiteSharkQ(ctx: OceanorUpdateContext): void {
    const facing: 1 | -1 = ctx.mouseWorld.x >= ctx.playerX ? 1 : -1;
    this.skewer.active = false;
    this.shark = {
      active: true,
      phase: 'outbound',
      x: ctx.playerX + facing * 36,
      y: ctx.groundY - 48,
      facing,
      huntTime: Math.max(6, (ctx.arenaRight - ctx.arenaLeft) * 3 / SHARK_SPEED),
      outboundMinTime: 1.2,
      hitIdsOutbound: new Set(),
      hitIdsReturn: new Set(),
      escapedIds: new Set(),
      draggedIds: [],
      jawOpen: 1,
      wake: [{ x: ctx.playerX, y: ctx.groundY - 24 }],
    };
    this.whirlpools.push({ x: ctx.playerX + facing * 36, y: ctx.groundY - 8, life: 0.55, maxLife: 0.55, radius: 165 });
    ctx.spawnAuraRing(ctx.playerX + facing * 45, ctx.groundY - 40, 0xecfeff, 185);
    ctx.addShake(20);
    ctx.playSharkRoar();
    ctx.pushEvent('Q · CÁ MẬP TRẮNG SĂN MỒI!');
  }

  private startGiantTridentSkewer(ctx: OceanorUpdateContext, facing: 1 | -1, pulledIds: number[]): void {
    // Also include up to 3 nearby enemies right in front of Oceanor (e.g. Boss immune to drag!)
    const targets = [...pulledIds];
    if (targets.length < 3) {
      for (const e of ctx.enemies) {
        if (e.state === 'death' || targets.includes(e.id) || this.shark.escapedIds.has(e.id) ||
          (e.invincibleTimer ?? 0) > 0) continue;
        if (Math.abs(e.x - (ctx.playerX + facing * 110)) <= 170) {
          targets.push(e.id);
          if (targets.length >= 3) break;
        }
      }
    }
    if (targets.length === 0) return;

    // Pick throw destination: into the largest cluster of OTHER enemies, else hurl far ahead!
    const otherEnemies = ctx.enemies.filter((e) => e.state !== 'death' && !targets.includes(e.id));
    let destX = Math.max(ctx.arenaLeft + 90, Math.min(ctx.arenaRight - 90, ctx.playerX + facing * 420));
    if (otherEnemies.length > 0) {
      let bestTarget = otherEnemies[0];
      let bestNeighbors = -1;
      for (const cand of otherEnemies) {
        const neighbors = otherEnemies.filter((o) => Math.abs(o.x - cand.x) <= 180).length;
        if (neighbors > bestNeighbors) {
          bestNeighbors = neighbors;
          bestTarget = cand;
        }
      }
      destX = bestTarget.x;
    }

    this.skewer = {
      active: true,
      phase: 'impale',
      timer: 0,
      duration: 0.44,
      facing,
      skeweredIds: targets,
      throwStartX: ctx.playerX + facing * 138,
      throwStartY: ctx.groundY - 64,
      throwTargetX: destX,
      impaleHitDone: false,
    };
    ctx.spawnAuraRing(ctx.playerX + facing * 120, ctx.groundY - 60, 0xfef08a, 155);
    ctx.playLightning();
    ctx.addShake(20);
  }

  public update(dt: number, ctx: OceanorUpdateContext): void {
    for (const [id, rem] of this.soakedEnemies) {
      const next = rem - dt;
      if (next <= 0) this.soakedEnemies.delete(id);
      else this.soakedEnemies.set(id, next);
    }

    if (this.beam.active) {
      this.beam.life -= dt;
      if (this.beam.life <= 0) this.beam.active = false;
    }

    // Great White Shark Update!
    if (this.shark.active) {
      const s = this.shark;
      s.jawOpen = 0.45 + 0.55 * Math.abs(Math.sin(ctx.clock * 18));
      s.wake.push({ x: s.x, y: s.y + 18 });
      if (s.wake.length > 14) s.wake.shift();

      s.huntTime -= dt;
      s.outboundMinTime -= dt;
      const alive = ctx.enemies.filter((enemy) => enemy.hp > 0 && enemy.state !== 'death');
      if (s.phase === 'outbound' && (s.huntTime <= 0 ||
        (s.outboundMinTime <= 0 && alive.length > 0 && alive.every((enemy) => s.hitIdsOutbound.has(enemy.id))))) {
        s.phase = 'returning';
        ctx.playSharkRoar();
      }

      const returning = s.phase === 'returning';
      const hitIds = returning ? s.hitIdsReturn : s.hitIdsOutbound;
      let prey: OceanorEnemyTarget | undefined;
      let nearest = Infinity;
      if (s.huntTime > 0) {
        for (const enemy of alive) {
          if (hitIds.has(enemy.id)) continue;
          const dist = Math.hypot(enemy.x - s.x, enemy.y - 46 - s.y);
          if (dist < nearest) {
            nearest = dist;
            prey = enemy;
          }
        }
      }
      const edge = s.facing === 1 ? ctx.arenaRight - 55 : ctx.arenaLeft + 55;
      const destinationX = prey?.x ?? (returning ? ctx.playerX : edge);
      const destinationY = prey ? prey.y - 46 : returning ? ctx.playerY - 46 : ctx.groundY - 52;
      const prevX = s.x;
      const prevY = s.y;
      const dx = destinationX - s.x;
      const dy = destinationY - s.y;
      const distance = Math.hypot(dx, dy);
      const advance = Math.min(1, SHARK_SPEED * dt / Math.max(1, distance));
      s.x += dx * advance;
      s.y += dy * advance;
      if (Math.abs(dx) > 1) s.facing = dx > 0 ? 1 : -1;

      const multiplier = returning ? OCEANOR_SHARK_RETURN_MULT : OCEANOR_SHARK_OUTBOUND_MULT;
      const damage = Math.round(OCEANOR_BASE_ATK * multiplier * ctx.damageMult);
      let catchesDuringDodge: Set<number> | undefined;
      for (const enemy of alive) {
        if (hitIds.has(enemy.id)) continue;
        const canCarry = returning && !enemy.isBoss && !enemy.resistsCarry;
        const dodging = canCarry && enemy.state === 'dodge';
        const invincible = (enemy.invincibleTimer ?? 0) > 0;
        if (invincible && !dodging) continue;
        if (pointToSegDist(enemy.x, enemy.y - 46, prevX, prevY, s.x, s.y) > SHARK_BITE_RADIUS) continue;
        hitIds.add(enemy.id);
        if (dodging && battleRandom() < OCEANOR_SHARK_DODGE_ESCAPE_CHANCE) {
          s.escapedIds.add(enemy.id);
          ctx.spawnFloatingText(enemy.x, enemy.y - 106, 'THOÁT CÁ MẬP!', 0x67e8f9, 17);
          continue;
        }
        if (!invincible) {
          this.soakedEnemies.set(enemy.id, 5);
          ctx.dealOceanDamage(enemy.id, damage, s.facing * (returning ? 120 : 240), returning ? -60 : -145,
            enemy.isBoss ? 0 : returning ? 0.6 : 0.45, true, !returning);
        }
        if (canCarry) {
          s.draggedIds.push(enemy.id);
          if (dodging) (catchesDuringDodge ??= new Set()).add(enemy.id);
        }
        ctx.addShake(returning ? 12 : 16);
        ctx.playSplash();
      }

      for (const [index, id] of s.draggedIds.entries()) {
        const offset = Math.min(index * 12, 60);
        ctx.moveEnemyTo(id, s.x + s.facing * (32 - offset), s.y + 35, 'impaled', catchesDuringDodge?.has(id));
      }

      if (!returning && !prey && s.outboundMinTime <= 0 && Math.abs(s.x - edge) < 1) s.phase = 'returning';
      if (returning && !prey && (distance <= 64 || s.huntTime < -5)) {
        s.active = false;
        ctx.spawnAuraRing(ctx.playerX, ctx.playerY - 26, 0x22d3ee, 150);
        ctx.playSplash();
        this.startGiantTridentSkewer(ctx, s.facing, s.draggedIds);
      }
    }

    // Phase 3: Giant Magnified Trident Skewer (100 ATK + 15% CRIT) -> Flick/Throw into Crowd + Shock AoE!
    if (this.skewer.active) {
      const sk = this.skewer;
      sk.timer += dt;

      if (sk.phase === 'impale') {
        const tipX = ctx.playerX + sk.facing * 145;
        const tipY = ctx.groundY - 62;
        if (!sk.impaleHitDone && sk.timer >= 0.1) {
          sk.impaleHitDone = true;
          const effCrit = Math.min(0.95, ctx.critRate + OCEANOR_SKEWER_BONUS_CRIT);
          for (const id of sk.skeweredIds) {
            const en = ctx.enemies.find((e) => e.id === id && e.state !== 'death');
            if (!en) continue;
            const isCrit = battleRandom() < effCrit;
            const raw = Math.round(OCEANOR_SKEWER_BASE_DMG * ctx.damageMult * (isCrit ? ctx.critDamage : 1));
            ctx.dealOceanDamage(
              en.id,
              raw,
              0,
              0,
              en.isBoss ? 0 : 0.75,
              true,
              isCrit,
              isCrit ? 'CRIT ĐÂM XIÊN!' : 'ĐÂM XIÊN 100 ATK!'
            );
            ctx.spawnAuraRing(en.x, en.y - 48, isCrit ? 0xfef08a : 0x22d3ee, 130);
          }
          ctx.playLightning();
          ctx.addShake(22);
          ctx.pushEvent('ĐINH BA KHỔNG LỒ ĐÂM XIÊN (100 ATK • +15% CRIT)!');
        }

        // Hold non-boss enemies visibly skewered onto the giant trident tip!
        for (let k = 0; k < sk.skeweredIds.length; k++) {
          const en = ctx.enemies.find((e) => e.id === sk.skeweredIds[k] && e.state !== 'death');
          if (en && !en.isBoss) {
            ctx.moveEnemyTo(en.id, tipX + sk.facing * (k * 24 - 16), tipY + 46, 'impaled');
          }
        }

        if (sk.timer >= sk.duration) {
          sk.phase = 'fling';
          sk.timer = 0;
          sk.duration = 0.34;
          sk.throwStartX = tipX;
          sk.throwStartY = tipY;
          ctx.playSplash();
          ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 138, 'GỠ ĐINH BA NÉM SÉT!', 0x67e8f9, 20);
        }
      } else {
        // Phase 3B: Hurl skewered enemies off the trident into enemy crowd -> AoE Knockdown + Light Ocean Lightning Shock!
        const t = Math.min(1, sk.timer / sk.duration);
        const curX = sk.throwStartX + (sk.throwTargetX - sk.throwStartX) * t;
        const arcY = ctx.groundY - Math.sin(t * Math.PI) * 145;
        for (let k = 0; k < sk.skeweredIds.length; k++) {
          const en = ctx.enemies.find((e) => e.id === sk.skeweredIds[k] && e.state !== 'death');
          if (en && !en.isBoss && t < 1) {
            ctx.moveEnemyTo(en.id, curX + (k - 1) * 26, arcY, 'thrown');
          }
        }

        if (t >= 1) {
          sk.active = false;
          const impactX = sk.throwTargetX;
          const shockRadius = 170 * Math.max(1, ctx.vfxScale * 0.9);
          const shockDmg = Math.round(24 * ctx.damageMult); // Light AoE Ocean Shock!
          this.whirlpools.push({ x: impactX, y: ctx.groundY - 8, life: 0.5, maxLife: 0.5, radius: shockRadius });
          ctx.spawnAuraRing(impactX, ctx.groundY - 36, 0x38bdf8, shockRadius);
          ctx.playLightning();
          ctx.addShake(18);

          const shocked: OceanorEnemyTarget[] = [];
          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            if ((sk.skeweredIds.includes(e.id) && !e.isBoss) || Math.abs(e.x - impactX) <= shockRadius) {
              shocked.push(e);
              const dir = e.x >= impactX ? 1 : -1;
              ctx.dealOceanDamage(
                e.id,
                shockDmg,
                dir * 260,
                -150,
                e.isBoss ? 0 : 1.0,
                true,
                false,
                'SÉT GIẬT NGÃ!'
              );
              this.soakedEnemies.set(e.id, 5.0);
            }
          }
          // Crackling visual lightning arcs linking knocked-down enemies!
          for (let a = 0; a < shocked.length; a++) {
            const p1 = shocked[a];
            const p2 = shocked[(a + 1) % shocked.length];
            this.shockArcs.push({
              x1: p1.x,
              y1: p1.y - 48,
              x2: shocked.length > 1 ? p2.x : impactX,
              y2: shocked.length > 1 ? p2.y - 48 : ctx.groundY - 90,
              life: 0.36,
              maxLife: 0.36,
            });
          }

          // Boss Phase-3 Impact Guarantee: Since Bosses are immune to drag/fling, erupt Sóng Thủy Lôi Xung Kích directly on Boss!
          const skeweredBosses = sk.skeweredIds
            .map((id) => ctx.enemies.find((e) => e.id === id && e.state !== 'death' && e.isBoss))
            .filter((e): e is OceanorEnemyTarget => Boolean(e));
          if (skeweredBosses.length > 0) {
            const bossPulseDmg = Math.round(44 * ctx.damageMult);
            const bossPulseRadius = 215 * Math.max(1, ctx.vfxScale * 0.95);
            for (const boss of skeweredBosses) {
              this.whirlpools.push({
                x: boss.x,
                y: ctx.groundY - 8,
                life: 0.56,
                maxLife: 0.56,
                radius: bossPulseRadius,
              });
              ctx.spawnAuraRing(boss.x, boss.y - 52, 0xfef08a, bossPulseRadius);
              ctx.spawnAuraRing(boss.x, boss.y - 52, 0x22d3ee, bossPulseRadius * 0.72);
              ctx.spawnFloatingText(boss.x, boss.y - 134, 'SÓNG THỦY LÔI XUNG KÍCH!', 0xfef08a, 22);
              ctx.addShake(24);
              // Radial lightning bolts bursting out of the Boss!
              for (let b = 0; b < 6; b++) {
                const ang = (b / 6) * Math.PI * 2 + 0.25;
                this.shockArcs.push({
                  x1: boss.x,
                  y1: boss.y - 54,
                  x2: boss.x + Math.cos(ang) * 165,
                  y2: Math.min(ctx.groundY - 10, boss.y - 54 + Math.sin(ang) * 115),
                  life: 0.44,
                  maxLife: 0.44,
                });
              }
              for (const near of ctx.enemies) {
                if (near.state === 'death') continue;
                if (Math.abs(near.x - boss.x) <= bossPulseRadius) {
                  const dir = near.x >= boss.x ? 1 : -1;
                  ctx.dealOceanDamage(
                    near.id,
                    near.id === boss.id ? bossPulseDmg : Math.round(bossPulseDmg * 0.65),
                    dir * (near.isBoss ? 120 : 300),
                    near.isBoss ? -40 : -140,
                    near.isBoss ? 0 : 0.9,
                    true,
                    near.id === boss.id,
                    'THỦY LÔI XUNG KÍCH!'
                  );
                  this.soakedEnemies.set(near.id, 5.0);
                }
              }
            }
            ctx.pushEvent('SÓNG THỦY LÔI XUNG KÍCH — SÉT NỔ DIỆN RỘNG TRÊN BOSS!');
          } else {
            ctx.pushEvent('NÉM VA ĐÁM ĐỊCH — NGÃ & SÉT GIẬT DIỆN RỘNG!');
          }
        }
      }
    }

    for (let i = this.shockArcs.length - 1; i >= 0; i--) {
      this.shockArcs[i].life -= dt;
      if (this.shockArcs[i].life <= 0) this.shockArcs.splice(i, 1);
    }
    for (let i = this.whirlpools.length - 1; i >= 0; i--) {
      this.whirlpools[i].life -= dt;
      if (this.whirlpools[i].life <= 0) this.whirlpools.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: OceanorUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // 1. Whirlpools / Ocean Splash Rings
    for (const w of this.whirlpools) {
      const p = 1 - w.life / w.maxLife;
      const a = 1 - p;
      const r = w.radius * (0.35 + 0.65 * p);
      g.ellipse(w.x, w.y, r, r * 0.24).stroke({ width: 7 * a, color: 0x22d3ee, alpha: 0.85 * a });
      g.ellipse(w.x, w.y - 6, r * 0.68, r * 0.16).stroke({ width: 3.5 * a, color: 0xecfeff, alpha: 0.9 * a });
    }

    // 2. E — Ocean Lightning Beam
    if (this.beam.active) {
      const b = this.beam;
      const alpha = Math.max(0, b.life / b.maxLife);
      const dx = b.ex - b.ox;
      const dy = b.ey - b.oy;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;

      g.moveTo(b.ox, b.oy)
        .lineTo(b.ex, b.ey)
        .stroke({ width: 46 * alpha, color: 0x0891b2, alpha: 0.42 * alpha, cap: 'round' });
      g.moveTo(b.ox, b.oy)
        .lineTo(b.ex, b.ey)
        .stroke({ width: 22 * alpha, color: 0x67e8f9, alpha: 0.78 * alpha, cap: 'round' });

      const segs = 14;
      for (let arc = 0; arc < 2; arc++) {
        g.moveTo(b.ox, b.oy);
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          const jitter = Math.sin(ctx.clock * 55 + i * 2.7 + b.seed + arc * 4) * (arc === 0 ? 18 : 28);
          g.lineTo(b.ox + dx * t + nx * jitter, b.oy + dy * t + ny * jitter);
        }
        g.lineTo(b.ex, b.ey).stroke({
          width: (arc === 0 ? 8 : 3.5) * alpha,
          color: arc === 0 ? 0xecfeff : 0xfef08a,
          alpha: 0.95 * alpha,
          cap: 'round',
          join: 'round',
        });
      }
      g.circle(b.ox, b.oy, 24 * alpha).fill({ color: 0xecfeff, alpha: 0.85 * alpha });
    }

    // 3. Q Phase 3 — Magnified Giant Leviathan Trident Visual!
    if (this.skewer.active) {
      const sk = this.skewer;
      const d = sk.facing;
      const ox = ctx.playerX;
      const oy = ctx.playerY - 56;
      const ext = sk.phase === 'impale' ? 195 : 140;
      const swingY = sk.phase === 'fling' ? -55 * Math.sin((sk.timer / sk.duration) * Math.PI) : 0;
      const tipX = ox + d * ext;
      const tipY = oy + swingY;

      // Glowing oversized shaft + 3 giant prongs!
      g.moveTo(ox - d * 52, oy - swingY * 0.25)
        .lineTo(tipX, tipY)
        .stroke({ width: 16, color: 0x06b6d4, alpha: 0.55, cap: 'round' });
      g.moveTo(ox - d * 52, oy - swingY * 0.25)
        .lineTo(tipX + d * 48, tipY)
        .stroke({ width: 6, color: 0xecfeff, alpha: 0.98, cap: 'round' });
      // Giant side prongs
      g.moveTo(tipX - d * 12, tipY - 30)
        .lineTo(tipX + d * 36, tipY - 26)
        .moveTo(tipX - d * 12, tipY + 30)
        .lineTo(tipX + d * 36, tipY + 26)
        .moveTo(tipX - d * 12, tipY - 30)
        .lineTo(tipX - d * 12, tipY + 30)
        .stroke({ width: 7, color: 0xfef08a, alpha: 0.96, cap: 'round' });
    }

    // 4. Crackling AoE Shock Arcs from Trident Throw!
    for (const arc of this.shockArcs) {
      const a = arc.life / arc.maxLife;
      const mx = (arc.x1 + arc.x2) * 0.5 + (battleRandom() - 0.5) * 28;
      const my = (arc.y1 + arc.y2) * 0.5 - 18 + (battleRandom() - 0.5) * 24;
      g.moveTo(arc.x1, arc.y1)
        .lineTo(mx, my)
        .lineTo(arc.x2, arc.y2)
        .stroke({ width: 6 * a, color: 0x22d3ee, alpha: 0.78 * a, cap: 'round', join: 'round' });
      g.moveTo(arc.x1, arc.y1)
        .lineTo(mx, my)
        .lineTo(arc.x2, arc.y2)
        .stroke({ width: 2.5 * a, color: 0xfef08a, alpha: 0.96 * a, cap: 'round', join: 'round' });
    }

    // 5. Q — Giant Great White Shark!
    if (this.shark.active) {
      const s = this.shark;
      const dir = s.facing;
      const isCritPass = s.phase !== 'returning';

      if (s.wake.length >= 2) {
        for (let i = 1; i < s.wake.length; i++) {
          const frac = i / s.wake.length;
          g.moveTo(s.wake[i - 1].x, s.wake[i - 1].y)
            .lineTo(s.wake[i].x, s.wake[i].y)
            .stroke({ width: 28 * frac, color: isCritPass ? 0x22d3ee : 0x38bdf8, alpha: 0.38 * frac, cap: 'round' });
        }
      }

      const sx = s.x;
      const sy = s.y;
      const jaw = s.jawOpen * 16;

      g.ellipse(sx, sy, 102 * SHARK_SCALE, 46 * SHARK_SCALE).fill({ color: isCritPass ? 0x06b6d4 : 0x0284c7, alpha: 0.28 });
      g.poly([
        sx - dir * 106, sy - 28,
        sx - dir * 76, sy - 4,
        sx - dir * 98, sy + 26,
        sx - dir * 66, sy + 12,
        sx - dir * 18, sy + 28,
        sx + dir * 48, sy + 18 + jaw * 0.7,
        sx + dir * 78, sy + 8 + jaw,
        sx + dir * 42, sy + 4,
        sx + dir * 98, sy - 6 - jaw * 0.3,
        sx + dir * 36, sy - 30,
        sx + dir * 4, sy - 70,
        sx - dir * 24, sy - 24,
      ].map((value, index) => {
        const center = index % 2 === 0 ? sx : sy;
        return center + (value - center) * SHARK_SCALE;
      }))
        .fill({ color: 0xe2f8ff, alpha: 0.9 })
        .stroke({ width: 3.8, color: isCritPass ? 0xfef08a : 0x67e8f9, alpha: 0.98 });

      for (let t = 0; t < 4; t++) {
        const tx = sx + dir * (48 + t * 9) * SHARK_SCALE;
        g.moveTo(tx, sy - 2)
          .lineTo(tx + dir * 3, sy + 7)
          .lineTo(tx + dir * 6, sy - 2)
          .stroke({ width: 2, color: 0xffffff, alpha: 0.95 });
      }
      g.circle(sx + dir * 56 * SHARK_SCALE, sy - 14 * SHARK_SCALE, 5.5 * SHARK_SCALE).fill({ color: isCritPass ? 0xfef08a : 0x22d3ee, alpha: 1 });
    }
  }
}

function pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-4) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}
