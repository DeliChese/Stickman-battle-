import type { BonePose } from '../types';

export interface Keyframe {
  t: number;
  pose: BonePose;
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const smoothstep = (t: number): number => t * t * (3 - 2 * t);

export function createNeutralPose(): BonePose {
  return {
    hipY: 3,
    hipX: 0,
    torso: 0.18,
    head: -0.06,
    upperArmL: -0.45,
    lowerArmL: 0.95,
    upperArmR: 0.45,
    lowerArmR: 0.88,
    upperLegL: -0.3,
    lowerLegL: -0.24,
    upperLegR: 0.38,
    lowerLegR: -0.26,
    bladeLenR: 1.0,
    bladeAngleR: 0.35,
    bladeLenL: 0.96,
    bladeAngleL: -2.45, // Sleek reverse-grip katana on left hand in idle!
    scaleX: 1,
    scaleY: 1,
  };
}

export function lerpPose(a: BonePose, b: BonePose, t: number): BonePose {
  return {
    hipY: lerp(a.hipY, b.hipY, t),
    hipX: lerp(a.hipX, b.hipX, t),
    torso: lerp(a.torso, b.torso, t),
    head: lerp(a.head, b.head, t),
    upperArmL: lerp(a.upperArmL, b.upperArmL, t),
    lowerArmL: lerp(a.lowerArmL, b.lowerArmL, t),
    upperArmR: lerp(a.upperArmR, b.upperArmR, t),
    lowerArmR: lerp(a.lowerArmR, b.lowerArmR, t),
    upperLegL: lerp(a.upperLegL, b.upperLegL, t),
    lowerLegL: lerp(a.lowerLegL, b.lowerLegL, t),
    upperLegR: lerp(a.upperLegR, b.upperLegR, t),
    lowerLegR: lerp(a.lowerLegR, b.lowerLegR, t),
    bladeLenR: lerp(a.bladeLenR ?? 1, b.bladeLenR ?? 1, t),
    bladeAngleR: lerp(a.bladeAngleR ?? 0.2, b.bladeAngleR ?? 0.2, t),
    bladeLenL: lerp(a.bladeLenL ?? 1, b.bladeLenL ?? 1, t),
    bladeAngleL: lerp(a.bladeAngleL ?? -0.2, b.bladeAngleL ?? -0.2, t),
    scaleX: lerp(a.scaleX ?? 1, b.scaleX ?? 1, t),
    scaleY: lerp(a.scaleY ?? 1, b.scaleY ?? 1, t),
  };
}

export function sampleKeyframes(frames: Keyframe[], normTime: number): BonePose {
  const t = clamp(normTime, 0, 1);
  if (frames.length === 1) return frames[0].pose;
  for (let i = 0; i < frames.length - 1; i++) {
    const f0 = frames[i];
    const f1 = frames[i + 1];
    if (t >= f0.t && t <= f1.t) {
      const span = Math.max(0.0001, f1.t - f0.t);
      const localT = smoothstep((t - f0.t) / span);
      return lerpPose(f0.pose, f1.pose, localT);
    }
  }
  return frames[frames.length - 1].pose;
}
