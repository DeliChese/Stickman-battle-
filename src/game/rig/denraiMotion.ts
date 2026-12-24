import type { FighterState, SkeletonJoints, Vec2 } from '../types';
import { DENRAI_Q } from '../heroes/denrai';
import { PLAYER_ATTACKS } from '../attacks';
import { solveTwoBoneArmIK } from './ikSolver';

export interface DenraiDrawState {
  fighterState?: FighterState;
  clock: number;
  attackProgress?: number;
  gunSpinning?: boolean;
  revolverWorldAimAngle?: number;
  highNoonAim?: Vec2;
  highNoonShots?: number;
  previewVariant?: number;
  reloadProgress?: number;
  hatGlint?: boolean;
}

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const pulse = (t: number) => t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 2 : 0;
const turn = Math.PI * 2;

// Draw-only joints. The simulation reads the original hands for projectile origins.
export function denraiMotion(base: SkeletonJoints, facing: 1 | -1, scale: number, o: DenraiDrawState) {
  const state = o.fighterState;
  const t = clamp(o.attackProgress ?? 0);
  const reloadTime = state === 'denraiReload' ? o.reloadProgress ?? t :
    state === 'idle' || state === 'walk' || state === 'run' ? o.reloadProgress : undefined;
  const idle = reloadTime === undefined && state === 'idle' && o.gunSpinning && o.revolverWorldAimAngle === undefined;
  const cycle = idle ? o.clock % 9 : 0;
  const spin = smooth(clamp((cycle - 2.6) / 1.55));
  const tip = pulse((cycle - 5.8) / 2.2);
  const reload = pulse(reloadTime ?? 0);
  const q = state === 'denraiHighNoon';
  const dual = q && t < DENRAI_Q.holster;
  const aiming = q && t < DENRAI_Q.recovery;
  const shotTime = (t - DENRAI_Q.fireStart) * DENRAI_Q.shots / DENRAI_Q.fireWindow;
  const count = o.highNoonShots ?? Math.min(DENRAI_Q.shots, Math.floor(shotTime) + 1);
  const impulse = aiming && count > 0 ? clamp(1 - (shotTime - count + 1) / 1.23) : 0;
  const shooting = state === 'denraiShoot' || state === 'denraiAirShoot';
  const basic = shooting ? PLAYER_ATTACKS[state] : undefined;
  const kick = basic ? pulse((t - basic.activeStart / basic.duration) / 0.5) : 0;
  const rightKick = aiming && count % 2 === 1 ? impulse : kick;
  const leftKick = count % 2 === 0 ? impulse : 0;
  const flourish = shooting && o.previewVariant === 1 ? smooth(clamp((t - 0.43) / 0.57)) : 0;
  const aim = (h: Vec2) => {
    const p = o.highNoonAim;
    if (!p) return 0;
    const dx = (p.x - h.x) * facing - 24;
    return Math.hypot(dx, p.y - h.y) < 0.001 ? 0 : Math.atan2(p.y - h.y, dx);
  };
  const rightAngle = aiming ? aim(base.handR) : o.revolverWorldAimAngle !== undefined
    ? Math.atan2(Math.sin(o.revolverWorldAimAngle), facing * Math.cos(o.revolverWorldAimAngle))
    : state === 'denraiAirShoot' ? 0.55 : idle ? 0.25 : 0;
  const leftAngle = aiming ? aim(base.handL) : 1.3;
  const lift = aiming ? smooth(clamp(t / DENRAI_Q.fireStart)) : 0;
  let joints = base;
  if (tip > 0 || rightKick > 0 || leftKick > 0 || aiming) {
    joints = { ...base };
    for (const right of [true, false]) {
      const impulse = right ? rightKick : leftKick;
      if (!aiming && !impulse && (right || !tip)) continue;
      const hand = right ? base.handR : base.handL;
      const angle = right ? rightAngle : leftAngle;
      // The off-hand draws from the belt and clears the active barrel on alternate shots.
      const draw = !right && aiming ? 1 - lift : 0;
      const rest = aiming && (right ? count % 2 === 0 : count % 2 === 1) ? 1 : 0;
      const target = tip ? {
        x: hand.x + (base.head.x - facing * 16 * scale - hand.x) * tip,
        y: hand.y + (base.head.y - 7 * scale - hand.y) * tip,
      } : {
        x: hand.x + facing * ((aiming ? 24 - Math.cos(angle) * 24 * scale : 0) - (impulse * 4 + draw * 25 + rest * 7) * scale),
        y: hand.y - ((aiming ? Math.sin(angle) * 24 - 2 : 0) + impulse * 4 - draw * 18 - rest * 8) * scale,
      };
      const ik = solveTwoBoneArmIK({ shoulder: right ? base.shoulderR : base.shoulderL,
        target, facing, scaleX: scale, scaleY: scale, reachFraction: 0.995, bendDir: 1 });
      if (right) { joints.elbowR = ik.elbowPos; joints.handR = ik.handPos; }
      else { joints.elbowL = ik.elbowPos; joints.handL = ik.handPos; }
    }
  }
  return {
    recovery: q ? clamp((t - DENRAI_Q.recovery) / (1 - DENRAI_Q.recovery)) : 0,
    joints, tip, reload, dual, glint: o.hatGlint || tip > 0.8,
    cylinderAngle: turn * smooth(reloadTime ?? 0),
    rightAngle: rightAngle + turn * (spin * 2 + flourish) - reload * 0.72 - rightKick * 0.17,
    leftAngle: leftAngle - leftKick * 0.17 + (aiming ? (1 - lift) * 1.25 : 0),
  };
}
