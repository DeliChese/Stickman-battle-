import type { Vec2 } from '../types';
import { segmentDistance } from '../features/hurtboxes';

export const MOUTTE = {
  range: 800, launchTime: 0.16, releaseTime: 0.42, birdSpeed: 1850, vision: 1.2,
  blink: 600, trailRadius: 60, trailTime: 2, shieldTime: 5, shieldRatio: 0.1,
  basicRange: 350, basicPower: 0.78, ePower: 2.2 * 1.5, qPower: 3.2,
} as const;

export type MoutteFx =
  | { shape: 'moutteRing' | 'moutteShield' | 'moutteRelease'; x: number; y: number; fade: number }
  | { shape: 'moutteArc' | 'moutteTrail'; x: number; y: number; end: Vec2; fade: number }
  | { shape: 'moutteBird' | 'moutteContact'; x: number; y: number; angle: number; fade: number }
  | { shape: 'moutteMark'; x: number; y: number; fade: number };

interface Target extends Vec2 { id: number }

export class MoutteController {
  aiming = false;
  aim?: Vec2;

  get hasVision(): boolean { return this.aiming || Boolean(this.cast); }
  get releaseProgress(): number | undefined {
    return this.releaseLeft > 0 ? 1 - this.releaseLeft / MOUTTE.releaseTime : undefined;
  }
  get active(): boolean {
    return Boolean(this.cast || this.trail || this.arc || this.contact || this.shieldTime || this.releaseLeft);
  }
  shield = 0;
  shieldTime = 0;
  private leftNext = false;
  private releaseLeft = 0;
  private cast?: { id: number; target: Vec2; launchIn: number; position?: Vec2; angle: number };
  private trail?: { from: Vec2; to: Vec2; left: number; hit: Set<number> };
  private arc?: { from: Vec2; to: Vec2; left: number };
  private contact?: { point: Vec2; angle: number; left: number };

  nextUsesLeftHand(): boolean {
    const useLeft = this.leftNext;
    this.leftNext = !useLeft;
    return useLeft;
  }

  reset(): void {
    this.aiming = false;
    this.aim = undefined;
    this.leftNext = false;
    this.releaseLeft = 0;
    this.shield = this.shieldTime = 0;
    this.cast = this.trail = this.arc = this.contact = undefined;
  }

  lock(origin: Vec2, target: Target): boolean {
    if (!this.aiming || this.cast || Math.hypot(target.x - origin.x, target.y - origin.y) > MOUTTE.range) return false;
    this.aiming = false;
    this.releaseLeft = MOUTTE.releaseTime;
    this.cast = { id: target.id, target: { x: target.x, y: target.y }, launchIn: MOUTTE.launchTime, angle: 0 };
    return true;
  }

  blink(from: Vec2, to: Vec2, maxHp: number): void {
    this.trail = { from, to, left: MOUTTE.trailTime, hit: new Set() };
    this.shield = Math.ceil(maxHp * MOUTTE.shieldRatio);
    this.shieldTime = MOUTTE.shieldTime;
  }

  absorb(damage: number): number {
    const absorbed = Math.min(this.shield, damage);
    this.shield -= absorbed;
    return damage - absorbed;
  }

  strike(origin: Vec2, aim: Vec2, targets: Target[], hit: (id: number) => boolean): void {
    const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x);
    const end = { x: origin.x + Math.cos(angle) * MOUTTE.basicRange, y: origin.y + Math.sin(angle) * MOUTTE.basicRange };
    const target = targets.filter((t) => segmentDistance(t, origin, end) <= 36)
      .sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y))[0];
    if (target && hit(target.id)) Object.assign(end, { x: target.x, y: target.y });
    this.arc = { from: origin, to: end, left: 0.19 };
  }

  update(dt: number, launchOrigin: Vec2, targets: Target[], hit: (id: number, kind: 'e' | 'q') => boolean): void {
    this.shieldTime = Math.max(0, this.shieldTime - dt);
    this.releaseLeft = Math.max(0, this.releaseLeft - dt);
    if (!this.shieldTime) this.shield = 0;
    if (this.arc && (this.arc.left -= dt) <= 0) this.arc = undefined;
    if (this.contact && (this.contact.left -= dt) <= 0) this.contact = undefined;
    const trail = this.trail;
    if (trail) {
      for (const t of targets) {
        if (!trail.hit.has(t.id) && segmentDistance(t, trail.from, trail.to) <= MOUTTE.trailRadius && hit(t.id, 'e')) {
          trail.hit.add(t.id);
        }
      }
      if ((trail.left -= dt) <= 0) this.trail = undefined;
    }
    const cast = this.cast;
    if (!cast) return;
    const target = targets.find((candidate) => candidate.id === cast.id);
    if (target) cast.target = target;
    const flightTime = Math.max(0, dt - cast.launchIn);
    cast.launchIn = Math.max(0, cast.launchIn - dt);
    if (cast.launchIn > 0) return;
    const position = cast.position ??= { ...launchOrigin };
    const dx = cast.target.x - position.x;
    const dy = cast.target.y - position.y;
    const remaining = Math.hypot(dx, dy);
    if (remaining > 0) cast.angle = Math.atan2(dy, dx);
    const travel = MOUTTE.birdSpeed * flightTime;
    if (remaining > travel) {
      position.x += dx * travel / remaining;
      position.y += dy * travel / remaining;
      return;
    }
    this.cast = undefined;
    if (target && hit(target.id, 'q')) {
      this.contact = { point: cast.target, angle: cast.angle, left: 0.24 };
    }
  }

  visuals(origin: Vec2): MoutteFx[] {
    const effects: MoutteFx[] = [];
    if (this.aiming) effects.push({ ...origin, shape: 'moutteRing', fade: 1 });
    if (this.releaseProgress !== undefined) effects.push({ ...origin, shape: 'moutteRelease', fade: this.releaseProgress });
    if (this.shield > 0) effects.push({ ...origin, shape: 'moutteShield', fade: 1 });
    const trail = this.trail;
    if (trail) effects.push({ ...trail.from, shape: 'moutteTrail', end: trail.to, fade: Math.min(1, trail.left * 2) });
    const cast = this.cast;
    if (cast) {
      effects.push({ ...cast.target, shape: 'moutteMark', fade: 1 });
      if (cast.position) effects.push({ ...cast.position, shape: 'moutteBird', angle: cast.angle, fade: 1 });
    }
    if (this.arc) effects.push({ ...this.arc.from, shape: 'moutteArc', end: this.arc.to, fade: this.arc.left / 0.19 });
    if (this.contact) effects.push({
      ...this.contact.point, shape: 'moutteContact', angle: this.contact.angle, fade: this.contact.left / 0.24,
    });
    return effects;
  }
}
