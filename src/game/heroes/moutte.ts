import type { Vec2 } from '../types';
import { segmentDistance, segmentHitsHead, type HeadHurtbox } from '../features/hurtboxes';

export const MOUTTE = {
  range: 800, launchTime: 0.16, releaseTime: 0.42, birdSpeed: 1850, vision: 1.2,
  blink: 750, trailRadius: 60, trailTime: 2, trailTick: 0.4, shieldTime: 5, shieldRatio: 0.1,
  dashHitRadius: 26, trailTickPower: 0.12, trailRamp: 0.5, selfShockScale: 0.5,
  dashSlow: 1.6, birdSlow: 2.2,
  aimTime: 5, lockTime: 3, birdScale: 1.55, impactTime: 0.38,
  basicRange: 350, basicPower: 0.78, ePower: 2.9, qPower: 3.4,
} as const;

export type MoutteFx =
  | { shape: 'moutteRing' | 'moutteShield' | 'moutteRelease' | 'mouttePinCaster'; x: number; y: number; fade: number }
  | { shape: 'moutteArc' | 'moutteTrail' | 'moutteTether'; x: number; y: number; end: Vec2; fade: number }
  | { shape: 'moutteBird' | 'moutteContact'; x: number; y: number; angle: number; fade: number }
  | { shape: 'moutteDashImpact'; x: number; y: number; fade: number }
  | { shape: 'moutteMark'; x: number; y: number; fade: number };

interface Target extends Vec2 { id: number; head?: HeadHurtbox }

export class MoutteController {
  private _aiming = false;
  private aimLeft = 0;
  aim?: Vec2;

  get aiming(): boolean { return this._aiming; }
  set aiming(value: boolean) {
    this._aiming = value;
    this.aimLeft = value ? MOUTTE.aimTime : 0;
  }
  get aimRemaining(): number { return this._aiming ? Math.max(0, this.aimLeft) : 0; }

  get hasVision(): boolean { return this.aiming || Boolean(this.pin || this.cast); }
  get lockRemaining(): number { return this.pin?.left ?? 0; }
  get releaseProgress(): number | undefined {
    return this.releaseLeft > 0 ? 1 - this.releaseLeft / MOUTTE.releaseTime : undefined;
  }
  get active(): boolean {
    return Boolean(this.pin || this.cast || this.trail || this.arc || this.contact || this.dashImpacts.length ||
      this.shieldTime || this.releaseLeft);
  }
  shield = 0;
  shieldTime = 0;
  private leftNext = false;
  private releaseLeft = 0;
  private pin?: { target: Target; left: number };
  private cast?: { id: number; target: Vec2; launchIn: number; position?: Vec2; angle: number };
  private trail?: { from: Vec2; to: Vec2; left: number; dashPending: boolean; occupants: Map<number, number> };
  private arc?: { from: Vec2; to: Vec2; left: number };
  private contact?: { point: Vec2; angle: number; left: number };
  private dashImpacts: { point: Vec2; left: number }[] = [];

  nextUsesLeftHand(): boolean {
    const useLeft = this.leftNext;
    this.leftNext = !useLeft;
    return useLeft;
  }

  reset(): void {
    this._aiming = false;
    this.aimLeft = 0;
    this.aim = undefined;
    this.leftNext = false;
    this.releaseLeft = 0;
    this.shield = this.shieldTime = 0;
    this.pin = this.cast = this.trail = this.arc = this.contact = undefined;
    this.dashImpacts = [];
  }

  lock(origin: Vec2, target: Target): boolean {
    if (!this.aiming || this.cast || Math.hypot(target.x - origin.x, target.y - origin.y) > MOUTTE.range) return false;
    this.aiming = false;
    this.pin = { target, left: MOUTTE.lockTime };
    return true;
  }

  fire(): Target | undefined {
    const target = this.pin?.target;
    if (!target) return undefined;
    this.pin = undefined;
    this.releaseLeft = MOUTTE.releaseTime;
    this.cast = { id: target.id, target, launchIn: MOUTTE.launchTime, angle: 0 };
    return target;
  }

  blink(from: Vec2, to: Vec2, maxHp: number): void {
    this.trail = { from, to, left: MOUTTE.trailTime, dashPending: from.x !== to.x || from.y !== to.y, occupants: new Map() };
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
    const target = targets.filter((t) => segmentDistance(t, origin, end) <= 36 || segmentHitsHead(t.head, origin, end, 6))
      .sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y))[0];
    if (target && hit(target.id)) Object.assign(end, { x: target.x, y: target.y });
    this.arc = { from: origin, to: end, left: 0.19 };
  }

  update(
    dt: number, launchOrigin: Vec2, targets: Target[],
    hit: (id: number, kind: 'e' | 'eTick' | 'q', power: number) => boolean,
    caster?: Target,
    shockCaster?: (power: number) => void,
  ): boolean {
    this.shieldTime = Math.max(0, this.shieldTime - dt);
    this.releaseLeft = Math.max(0, this.releaseLeft - dt);
    if (!this.shieldTime) this.shield = 0;
    if (this.arc && (this.arc.left -= dt) <= 0) this.arc = undefined;
    if (this.contact && (this.contact.left -= dt) <= 0) this.contact = undefined;
    if (this.dashImpacts.length) {
      for (const impact of this.dashImpacts) impact.left -= dt;
      this.dashImpacts = this.dashImpacts.filter((impact) => impact.left > 0);
    }
    const trail = this.trail;
    if (trail) {
      const step = Math.min(dt, trail.left);
      const inside = new Set<number>();
      for (const t of caster ? [...targets, caster] : targets) {
        const self = t === caster;
        if (!self && trail.dashPending &&
            (segmentDistance(t, trail.from, trail.to) <= MOUTTE.dashHitRadius ||
             segmentHitsHead(t.head, trail.from, trail.to, MOUTTE.dashHitRadius)) &&
            hit(t.id, 'e', MOUTTE.ePower)) {
          if (this.dashImpacts.length < 8) this.dashImpacts.push({ point: t, left: MOUTTE.impactTime });
        }
        if (segmentDistance(t, trail.from, trail.to) > MOUTTE.trailRadius &&
            !segmentHitsHead(t.head, trail.from, trail.to, MOUTTE.trailRadius)) continue;
        inside.add(t.id);
        const previous = trail.occupants.get(t.id) ?? 0;
        const elapsed = previous + step;
        const beforeTick = Math.floor((previous + 1e-8) / MOUTTE.trailTick);
        const nextTick = Math.floor((elapsed + 1e-8) / MOUTTE.trailTick);
        for (let tick = beforeTick + 1; tick <= nextTick; tick++) {
          const power = MOUTTE.trailTickPower * (1 + (tick - 1) * MOUTTE.trailRamp);
          if (self) shockCaster?.(power * MOUTTE.selfShockScale);
          else hit(t.id, 'eTick', power);
        }
        trail.occupants.set(t.id, elapsed);
      }
      trail.dashPending = false;
      for (const id of trail.occupants.keys()) {
        if (!inside.has(id)) trail.occupants.delete(id);
      }
      if ((trail.left -= dt) <= 0) this.trail = undefined;
    }
    if (this._aiming) {
      this.aimLeft -= dt;
      if (this.aimLeft <= 0) {
        this._aiming = false;
        this.aimLeft = 0;
        return true;
      }
    }
    if (this.pin) {
      const target = targets.find((candidate) => candidate.id === this.pin!.target.id);
      this.pin.left -= dt;
      if (!target || this.pin.left <= 0) {
        this.pin = undefined;
        return true;
      }
      this.pin.target = target;
    }
    const cast = this.cast;
    if (!cast) return false;
    const target = targets.find((candidate) => candidate.id === cast.id);
    if (target) cast.target = target;
    const flightTime = Math.max(0, dt - cast.launchIn);
    cast.launchIn = Math.max(0, cast.launchIn - dt);
    if (cast.launchIn > 0) return false;
    const position = cast.position ??= { ...launchOrigin };
    const dx = cast.target.x - position.x;
    const dy = cast.target.y - position.y;
    const remaining = Math.hypot(dx, dy);
    if (remaining > 0) cast.angle = Math.atan2(dy, dx);
    const travel = MOUTTE.birdSpeed * flightTime;
    if (remaining > travel) {
      position.x += dx * travel / remaining;
      position.y += dy * travel / remaining;
      return false;
    }
    this.cast = undefined;
    if (target && hit(target.id, 'q', MOUTTE.qPower)) {
      this.contact = { point: cast.target, angle: cast.angle, left: MOUTTE.impactTime };
    }
    return false;
  }

  visuals(origin: Vec2): MoutteFx[] {
    const effects: MoutteFx[] = [];
    if (this.aiming) effects.push({ ...origin, shape: 'moutteRing', fade: 1 });
    if (this.pin) {
      const fade = Math.max(0.25, this.pin.left / MOUTTE.lockTime);
      effects.push({ ...origin, shape: 'mouttePinCaster', fade });
      effects.push({ ...origin, shape: 'moutteTether', end: this.pin.target, fade });
      effects.push({ ...this.pin.target, shape: 'moutteMark', fade });
    }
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
      ...this.contact.point, shape: 'moutteContact', angle: this.contact.angle, fade: this.contact.left / MOUTTE.impactTime,
    });
    for (const impact of this.dashImpacts) {
      effects.push({ ...impact.point, shape: 'moutteDashImpact', fade: impact.left / MOUTTE.impactTime });
    }
    return effects;
  }
}
