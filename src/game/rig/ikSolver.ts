import { BonePose, Vec2 } from '../types';
import { RIG_DIMS } from '../rig';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export interface TwoBoneIKResult {
  upperAngle: number;
  lowerAngle: number;
  elbowPos: Vec2;
  handPos: Vec2;
  aimWorldAngle: number;
}

/**
 * Analytic 2-Bone Inverse Kinematics solver aligned with Stickman Battle's rig conventions:
 *   angle = 0       -> straight down  (0, +1)
 *   angle = +PI/2   -> forward        (+facing, 0)
 *   angle = +PI     -> straight up    (0, -1)
 *
 * Returns exact upperArm & lowerArm angles plus world elbow/hand positions so
 * arms naturally track free-aim angles (Denrai revolver aim, Huyiyang Q charge/throw).
 */
export function solveTwoBoneArmIK(params: {
  shoulder: Vec2;
  target: Vec2;
  facing: 1 | -1;
  upperLen?: number;
  lowerLen?: number;
  scaleX?: number;
  scaleY?: number;
  bendDir?: 1 | -1; // +1 = elbow bends forward/downward naturally; -1 = elbow bends upward/back
  reachFraction?: number; // 0.35..0.995 (allows slight natural elbow bend instead of rigid full extension)
}): TwoBoneIKResult {
  const sx = Math.max(0.01, params.scaleX ?? 1);
  const sy = Math.max(0.01, params.scaleY ?? 1);
  const L1 = (params.upperLen ?? RIG_DIMS.upperArmLen) * sx;
  const L2 = (params.lowerLen ?? RIG_DIMS.lowerArmLen) * sx;
  const facing = params.facing;
  const bendDir = params.bendDir ?? 1;
  const reachFrac = clamp(params.reachFraction ?? 0.94, 0.35, 0.995);

  const rawDx = params.target.x - params.shoulder.x;
  const rawDy = params.target.y - params.shoulder.y;
  const aimWorldAngle = Math.atan2(rawDy, rawDx);

  // Convert into facing-normalized rig space where +x is forward, +y is down
  const localDx = rawDx * facing;
  const localDy = rawDy * (sx / sy);
  const rawDist = Math.hypot(localDx, localDy);
  const maxReach = (L1 + L2) * reachFrac;
  const minReach = Math.abs(L1 - L2) + 2;
  const d = clamp(rawDist > 0.001 ? Math.min(rawDist, maxReach) : maxReach, minReach, maxReach);

  // Target direction in rig angle convention (0 = down, +PI/2 = forward)
  const targetRigAngle = Math.atan2(localDx, localDy);

  const cosAlpha = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const cosInterior = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);

  const alpha = Math.acos(cosAlpha);
  const lowerBend = Math.PI - Math.acos(cosInterior);

  const upperAngle = targetRigAngle - bendDir * alpha;
  const lowerAngle = bendDir * lowerBend;

  const elbowPos: Vec2 = {
    x: params.shoulder.x + Math.sin(upperAngle) * facing * L1,
    y: params.shoulder.y + Math.cos(upperAngle) * (L1 * (sy / sx)),
  };
  const totalAngle = upperAngle + lowerAngle;
  const handPos: Vec2 = {
    x: elbowPos.x + Math.sin(totalAngle) * facing * L2,
    y: elbowPos.y + Math.cos(totalAngle) * (L2 * (sy / sx)),
  };

  return {
    upperAngle,
    lowerAngle,
    elbowPos,
    handPos,
    aimWorldAngle,
  };
}

/**
 * Applies smooth 2-Bone IK aiming onto a BonePose's right (and optionally left support) arm
 * using a world aim angle (radians, 0 = right, -PI/2 = up, PI = left).
 */
export function applyAimIKToPose(
  pose: BonePose,
  aimWorldAngle: number,
  facing: 1 | -1,
  options?: {
    arm?: 'right' | 'both';
    blend?: number; // 0..1
    reachFraction?: number;
    bendDir?: 1 | -1;
    headTrackWeight?: number;
    torsoTrackWeight?: number;
  }
): BonePose {
  const blend = clamp(options?.blend ?? 1, 0, 1);
  if (blend <= 0.001) return pose;

  const ux = Math.cos(aimWorldAngle);
  const uy = Math.sin(aimWorldAngle);
  const reachDist = (RIG_DIMS.upperArmLen + RIG_DIMS.lowerArmLen) * (options?.reachFraction ?? 0.93);

  const solvedR = solveTwoBoneArmIK({
    shoulder: { x: 0, y: 0 },
    target: { x: ux * reachDist, y: uy * reachDist },
    facing,
    bendDir: options?.bendDir ?? 1,
    reachFraction: options?.reachFraction ?? 0.93,
  });

  // Compute subtle head/torso pitch tracking toward the aim elevation
  const localPitch = Math.atan2(-uy, Math.max(0.15, ux * facing)); // positive = aiming upward
  const headTrack = clamp(localPitch * (options?.headTrackWeight ?? 0.35), -0.38, 0.42);
  const torsoTrack = clamp(localPitch * (options?.torsoTrackWeight ?? 0.14), -0.22, 0.24);

  const lerpAngle = (a: number, b: number, t: number) => a + (b - a) * t;

  let nextUpperArmL = pose.upperArmL;
  let nextLowerArmL = pose.lowerArmL;
  if (options?.arm === 'both') {
    const solvedL = solveTwoBoneArmIK({
      shoulder: { x: -facing * 4, y: 0 },
      target: { x: ux * reachDist * 0.82, y: uy * reachDist * 0.82 + 4 },
      facing,
      bendDir: options?.bendDir ?? 1,
      reachFraction: Math.min(0.86, options?.reachFraction ?? 0.86),
    });
    nextUpperArmL = lerpAngle(pose.upperArmL, solvedL.upperAngle, blend);
    nextLowerArmL = lerpAngle(pose.lowerArmL, solvedL.lowerAngle, blend);
  }

  return {
    ...pose,
    torso: lerpAngle(pose.torso, pose.torso - torsoTrack, blend),
    head: lerpAngle(pose.head, -headTrack, blend),
    upperArmR: lerpAngle(pose.upperArmR, solvedR.upperAngle, blend),
    lowerArmR: lerpAngle(pose.lowerArmR, solvedR.lowerAngle, blend),
    upperArmL: nextUpperArmL,
    lowerArmL: nextLowerArmL,
  };
}
