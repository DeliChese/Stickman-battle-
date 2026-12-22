import { BonePose, CharacterId, DodgeStyle, EnemyArchetype, FighterState, SkeletonJoints } from './types';
import { evaluateNewHeroActionPose, evaluateNewHeroIdlePose } from './rig/newHeroPoses';
import { evaluateEnemyActionPose, evaluateEnemyIdleOrMovePose } from './rig/enemyPoses';
import { signaturePose } from './rig/signaturePose';
import { isSonLam } from './heroes/sonLamAttacks';
import { sonLamPose } from './render/sonLamVisuals';

export const RIG_DIMS = {
  headRadius: 11.5,
  neckLen: 5,
  torsoLen: 34,
  upperArmLen: 20,
  lowerArmLen: 20,
  upperLegLen: 24,
  lowerLegLen: 24,
  baseHipHeight: 47,
  bladeBaseLen: 54,
  hiltLen: 12,
};

export interface Keyframe {
  t: number;
  pose: BonePose;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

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

// --- Dual-Katana Weighted Combat Keyframes ---

// HIT 1: Deliberate Right-Hand Diagonal Draw-Slash (Left blade poised low-back)
const ATTACK_1_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 6, hipX: -5, torso: 0.12, head: 0.02,
      upperArmL: -0.65, lowerArmL: 0.85,
      upperArmR: 2.35, lowerArmR: 0.55,
      upperLegL: -0.4, lowerLegL: -0.35,
      upperLegR: 0.5, lowerLegR: -0.44,
      bladeLenR: 1.05, bladeAngleR: 0.45,
      bladeLenL: 0.96, bladeAngleL: -2.2,
    },
  },
  {
    t: 0.38,
    pose: {
      hipY: 9, hipX: 13, torso: 0.48, head: -0.2,
      upperArmL: -0.95, lowerArmL: 0.6,
      upperArmR: 1.12, lowerArmR: 0.1,
      upperLegL: -0.72, lowerLegL: -0.18,
      upperLegR: 0.78, lowerLegR: -0.62,
      bladeLenR: 1.2, bladeAngleR: 0.12,
      bladeLenL: 0.98, bladeAngleL: -2.35,
      scaleX: 1.07, scaleY: 0.94,
    },
  },
  {
    t: 0.74,
    pose: {
      hipY: 7, hipX: 10, torso: 0.36, head: -0.14,
      upperArmL: -0.72, lowerArmL: 0.78,
      upperArmR: 0.72, lowerArmR: 0.25,
      upperLegL: -0.58, lowerLegL: -0.22,
      upperLegR: 0.64, lowerLegR: -0.5,
      bladeLenR: 1.08, bladeAngleR: 0.2,
      bladeLenL: 0.98, bladeAngleL: -2.2,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// HIT 2: Left-Hand Reverse Whip Cross-Slash (Right hand pulls back in counter-balance!)
const ATTACK_2_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 9, hipX: -3, torso: 0.32, head: -0.08,
      upperArmL: -0.95, lowerArmL: 0.45,
      upperArmR: -0.35, lowerArmR: 1.15,
      upperLegL: -0.48, lowerLegL: -0.32,
      upperLegR: 0.6, lowerLegR: -0.52,
      bladeLenR: 1.02, bladeAngleR: 0.35,
      bladeLenL: 1.1, bladeAngleL: 0.2,
    },
  },
  {
    t: 0.38,
    pose: {
      hipY: 7, hipX: 15, torso: 0.52, head: -0.24,
      upperArmL: 1.85, lowerArmL: 0.12,
      upperArmR: -0.95, lowerArmR: 0.55,
      upperLegL: -0.78, lowerLegL: -0.15,
      upperLegR: 0.84, lowerLegR: -0.66,
      bladeLenR: 1.04, bladeAngleR: -0.1,
      bladeLenL: 1.24, bladeAngleL: 0.08,
      scaleX: 1.08, scaleY: 0.93,
    },
  },
  {
    t: 0.76,
    pose: {
      hipY: 6, hipX: 10, torso: 0.34, head: -0.12,
      upperArmL: 2.25, lowerArmL: 0.28,
      upperArmR: -0.65, lowerArmR: 0.72,
      upperLegL: -0.55, lowerLegL: -0.24,
      upperLegR: 0.64, lowerLegR: -0.46,
      bladeLenR: 1.0, bladeAngleR: 0.18,
      bladeLenL: 1.08, bladeAngleL: 0.22,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// HIT 3 & BACK-SPIN: 360° Dual-Katana Whirlwind Spin (Arms extended front AND back!)
const SPIN_SLASH_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 11, hipX: -6, torso: 0.24, head: 0.05,
      upperArmL: 1.25, lowerArmL: 0.35,
      upperArmR: -1.15, lowerArmR: 0.35,
      upperLegL: -0.55, lowerLegL: -0.45,
      upperLegR: 0.68, lowerLegR: -0.56,
      bladeLenR: 1.12, bladeAngleR: 0.05,
      bladeLenL: 1.12, bladeAngleL: 0.05,
    },
  },
  {
    t: 0.36,
    pose: {
      hipY: 5, hipX: 4, torso: 0.12, head: -0.04,
      upperArmL: -1.62, lowerArmL: 0.06,
      upperArmR: 1.62, lowerArmR: 0.06,
      upperLegL: -0.78, lowerLegL: -0.22,
      upperLegR: 0.78, lowerLegR: -0.28,
      bladeLenR: 1.32, bladeAngleR: 0.02,
      bladeLenL: 1.32, bladeAngleL: 0.02,
      scaleX: 1.12, scaleY: 0.92,
    },
  },
  {
    t: 0.68,
    pose: {
      hipY: 8, hipX: -4, torso: -0.14, head: 0.08,
      upperArmL: 1.58, lowerArmL: 0.08,
      upperArmR: -1.52, lowerArmR: 0.1,
      upperLegL: -0.64, lowerLegL: -0.32,
      upperLegR: 0.66, lowerLegR: -0.38,
      bladeLenR: 1.24, bladeAngleR: 0.05,
      bladeLenL: 1.24, bladeAngleL: 0.05,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// HIT 4 & LUNGE SLASH: Low Aerodynamic Twin-Katana Forward Dash-Scissor Thrust!
const LUNGE_SLASH_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 16, hipX: -8, torso: 0.68, head: -0.32,
      upperArmL: -1.05, lowerArmL: 0.65,
      upperArmR: -0.85, lowerArmR: 0.85,
      upperLegL: -0.85, lowerLegL: -0.5,
      upperLegR: 0.96, lowerLegR: -0.98,
      bladeLenR: 1.1, bladeAngleR: 0.08,
      bladeLenL: 1.1, bladeAngleL: 0.08,
      scaleX: 1.08, scaleY: 0.9,
    },
  },
  {
    t: 0.34,
    pose: {
      hipY: 11, hipX: 20, torso: 0.88, head: -0.48,
      upperArmL: 1.48, lowerArmL: 0.06,
      upperArmR: 1.72, lowerArmR: 0.04,
      upperLegL: -1.12, lowerLegL: -0.14,
      upperLegR: 0.96, lowerLegR: -0.82,
      bladeLenR: 1.38, bladeAngleR: 0.04,
      bladeLenL: 1.34, bladeAngleL: -0.06,
      scaleX: 1.18, scaleY: 0.87,
    },
  },
  {
    t: 0.74,
    pose: {
      hipY: 9, hipX: 14, torso: 0.58, head: -0.26,
      upperArmL: 1.98, lowerArmL: 0.16,
      upperArmR: 1.15, lowerArmR: 0.18,
      upperLegL: -0.84, lowerLegL: -0.2,
      upperLegR: 0.84, lowerLegR: -0.68,
      bladeLenR: 1.2, bladeAngleR: 0.12,
      bladeLenL: 1.2, bladeAngleL: 0.08,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// HIT 5: Twin Katana Leaping X-Cross Finisher
const ATTACK_5_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: -12, hipX: -8, torso: -0.24, head: 0.1,
      upperArmL: 2.75, lowerArmL: 0.45,
      upperArmR: 2.95, lowerArmR: 0.48,
      upperLegL: -0.58, lowerLegL: -0.92,
      upperLegR: 1.02, lowerLegR: -1.18,
      bladeLenR: 1.32, bladeAngleR: 0.35,
      bladeLenL: 1.32, bladeAngleL: 0.25,
      scaleX: 0.92, scaleY: 1.12,
    },
  },
  {
    t: 0.34,
    pose: {
      hipY: 12, hipX: 22, torso: 0.76, head: -0.34,
      upperArmL: 1.05, lowerArmL: 0.08,
      upperArmR: 1.42, lowerArmR: 0.05,
      upperLegL: -0.98, lowerLegL: -0.12,
      upperLegR: 1.02, lowerLegR: -0.84,
      bladeLenR: 1.62, bladeAngleR: 0.14,
      bladeLenL: 1.58, bladeAngleL: -0.14,
      scaleX: 1.16, scaleY: 0.88,
    },
  },
  {
    t: 0.72,
    pose: {
      hipY: 13, hipX: 18, torso: 0.66, head: -0.24,
      upperArmL: -1.05, lowerArmL: 0.35,
      upperArmR: 0.86, lowerArmR: 0.14,
      upperLegL: -0.84, lowerLegL: -0.2,
      upperLegR: 0.92, lowerLegR: -0.74,
      bladeLenR: 1.32, bladeAngleR: 0.2,
      bladeLenL: 1.24, bladeAngleL: -0.25,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// AIR ATTACK 1: Stylish Mid-Air Twin Horizontal Cyclone Slash
const AIR_ATTACK_1_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: -4, hipX: -4, torso: 0.18, head: -0.05,
      upperArmL: 2.2, lowerArmL: 0.4,
      upperArmR: -0.9, lowerArmR: 0.6,
      upperLegL: -0.4, lowerLegL: -1.05,
      upperLegR: 1.05, lowerLegR: -1.25,
      bladeLenR: 1.2, bladeAngleR: 0.2,
      bladeLenL: 1.2, bladeAngleL: 0.15,
    },
  },
  {
    t: 0.4,
    pose: {
      hipY: -2, hipX: 12, torso: 0.36, head: -0.15,
      upperArmL: -1.4, lowerArmL: 0.1,
      upperArmR: 1.75, lowerArmR: 0.06,
      upperLegL: -0.58, lowerLegL: -0.95,
      upperLegR: 1.18, lowerLegR: -1.35,
      bladeLenR: 1.38, bladeAngleR: 0.06,
      bladeLenL: 1.35, bladeAngleL: 0.06,
      scaleX: 1.1, scaleY: 0.94,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: -2, hipX: 4, torso: 0.12, head: 0.05,
      upperArmL: -0.9, lowerArmL: 0.7,
      upperArmR: 1.45, lowerArmR: 0.4,
      upperLegL: -0.25, lowerLegL: -0.65,
      upperLegR: 0.78, lowerLegR: -0.78,
      bladeLenR: 1.08, bladeAngleR: 0.25,
      bladeLenL: 1.05, bladeAngleL: -2.2,
    },
  },
];

// AIR ATTACK 2: Falling Twin-Katana Helm-Breaker Plunge Slam!
const AIR_ATTACK_2_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: -8, hipX: -4, torso: -0.25, head: 0.12,
      upperArmL: 2.85, lowerArmL: 0.3,
      upperArmR: 3.0, lowerArmR: 0.3,
      upperLegL: -0.45, lowerLegL: -1.1,
      upperLegR: 1.15, lowerLegR: -1.3,
      bladeLenR: 1.4, bladeAngleR: 0.25,
      bladeLenL: 1.4, bladeAngleL: 0.2,
    },
  },
  {
    t: 0.45,
    pose: {
      hipY: 4, hipX: 14, torso: 0.82, head: -0.35,
      upperArmL: 0.85, lowerArmL: 0.08,
      upperArmR: 1.02, lowerArmR: 0.06,
      upperLegL: -0.95, lowerLegL: -0.45,
      upperLegR: 0.82, lowerLegR: -0.92,
      bladeLenR: 1.62, bladeAngleR: 0.12,
      bladeLenL: 1.62, bladeAngleL: -0.08,
      scaleX: 0.9, scaleY: 1.18,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: 16, hipX: 16, torso: 0.78, head: -0.32,
      upperArmL: 0.55, lowerArmL: 0.12,
      upperArmR: 0.72, lowerArmR: 0.1,
      upperLegL: -0.9, lowerLegL: -0.35,
      upperLegR: 1.05, lowerLegR: -1.05,
      bladeLenR: 1.45, bladeAngleR: 0.18,
      bladeLenL: 1.45, bladeAngleL: 0.05,
      scaleX: 1.18, scaleY: 0.84,
    },
  },
];

// SKILL E (Ground): Twin Blazing Pierce
const SKILL_E_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 15, hipX: -8, torso: 0.72, head: -0.35,
      upperArmL: -1.05, lowerArmL: 0.65,
      upperArmR: -0.75, lowerArmR: 1.25,
      upperLegL: -0.82, lowerLegL: -0.55,
      upperLegR: 0.96, lowerLegR: -1.0,
      bladeLenR: 1.25, bladeAngleR: 0.05,
      bladeLenL: 1.25, bladeAngleL: 0.05,
      scaleX: 1.1, scaleY: 0.88,
    },
  },
  {
    t: 0.24,
    pose: {
      hipY: 10, hipX: 18, torso: 0.96, head: -0.55,
      upperArmL: 1.45, lowerArmL: 0.04,
      upperArmR: 1.65, lowerArmR: 0.02,
      upperLegL: -1.18, lowerLegL: -0.1,
      upperLegR: 0.94, lowerLegR: -0.85,
      bladeLenR: 1.85, bladeAngleR: 0.02,
      bladeLenL: 1.8, bladeAngleL: -0.04,
      scaleX: 1.24, scaleY: 0.84,
    },
  },
  {
    t: 0.76,
    pose: {
      hipY: 10, hipX: 15, torso: 0.84, head: -0.45,
      upperArmL: -1.2, lowerArmL: 0.22,
      upperArmR: 1.52, lowerArmR: 0.06,
      upperLegL: -1.02, lowerLegL: -0.18,
      upperLegR: 0.88, lowerLegR: -0.76,
      bladeLenR: 1.5, bladeAngleR: 0.04,
      bladeLenL: 1.42, bladeAngleL: -0.08,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// AIR SKILL E: Diagonal Meteor Dive-Pierce from Mid-Air!
const AIR_SKILL_E_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: -8, hipX: -4, torso: 0.42, head: -0.15,
      upperArmL: -1.1, lowerArmL: 0.85,
      upperArmR: 2.3, lowerArmR: 0.5,
      upperLegL: -0.6, lowerLegL: -1.0,
      upperLegR: 1.0, lowerLegR: -1.2,
      bladeLenR: 1.35, bladeAngleR: 0.1,
      bladeLenL: 1.35, bladeAngleL: 0.1,
    },
  },
  {
    t: 0.26,
    pose: {
      hipY: 6, hipX: 16, torso: 1.15, head: -0.62,
      upperArmL: 0.92, lowerArmL: 0.04,
      upperArmR: 1.1, lowerArmR: 0.03,
      upperLegL: -1.35, lowerLegL: -0.12,
      upperLegR: -0.9, lowerLegR: -0.45,
      bladeLenR: 1.95, bladeAngleR: 0.0,
      bladeLenL: 1.9, bladeAngleL: -0.03,
      scaleX: 1.22, scaleY: 0.86,
    },
  },
  {
    t: 0.82,
    pose: {
      hipY: 16, hipX: 14, torso: 0.88, head: -0.4,
      upperArmL: 0.65, lowerArmL: 0.12,
      upperArmR: 0.85, lowerArmR: 0.1,
      upperLegL: -0.95, lowerLegL: -0.25,
      upperLegR: 1.02, lowerLegR: -0.95,
      bladeLenR: 1.5, bladeAngleR: 0.08,
      bladeLenL: 1.45, bladeAngleL: -0.05,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// RONIN SKILL Q (Reworked: Levitate, Summon 10 Swords -> Point Forward -> Ground Slam Stun!)
const SKILL_Q_FRAMES: Keyframe[] = [
  // Ascend & Levitate with arms open summoning halo of 10 swords
  {
    t: 0.0,
    pose: {
      hipY: -12, hipX: -4, torso: -0.18, head: 0.08,
      upperArmL: -1.35, lowerArmL: 0.45,
      upperArmR: 1.45, lowerArmR: 0.45,
      upperLegL: -0.35, lowerLegL: -0.65,
      upperLegR: 0.72, lowerLegR: -0.85,
      bladeLenR: 1.25, bladeAngleR: 0.25,
      bladeLenL: 1.25, bladeAngleL: -0.25,
    },
  },
  // Hover high & Point dramatically toward target -> 10 swords launch!
  {
    t: 0.34,
    pose: {
      hipY: -18, hipX: 8, torso: 0.22, head: -0.08,
      upperArmL: -0.85, lowerArmL: 0.75,
      upperArmR: 1.62, lowerArmR: 0.04,
      upperLegL: -0.25, lowerLegL: -0.5,
      upperLegR: 0.64, lowerLegR: -0.78,
      bladeLenR: 1.55, bladeAngleR: 0.02,
      bladeLenL: 1.2, bladeAngleL: -2.2,
      scaleX: 0.96, scaleY: 1.06,
    },
  },
  // Hold command pose as barrage fires
  {
    t: 0.64,
    pose: {
      hipY: -14, hipX: 10, torso: 0.28, head: -0.1,
      upperArmL: -0.9, lowerArmL: 0.65,
      upperArmR: 1.58, lowerArmR: 0.05,
      upperLegL: -0.3, lowerLegL: -0.45,
      upperLegR: 0.58, lowerLegR: -0.7,
      bladeLenR: 1.45, bladeAngleR: 0.04,
      bladeLenL: 1.2, bladeAngleL: -2.1,
    },
  },
  // Heroic superhero landing slam -> 5m 2s Stun + 20% Damage Resist!
  {
    t: 0.84,
    pose: {
      hipY: 18, hipX: 6, torso: 0.72, head: -0.32,
      upperArmL: -1.15, lowerArmL: 0.35,
      upperArmR: 0.72, lowerArmR: 0.12,
      upperLegL: -0.92, lowerLegL: -0.35,
      upperLegR: 1.08, lowerLegR: -1.12,
      bladeLenR: 1.3, bladeAngleR: 0.2,
      bladeLenL: 1.25, bladeAngleL: -0.25,
      scaleX: 1.18, scaleY: 0.84,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// --- ALKONE UNIQUE DAGGER COMBAT KEYFRAMES ---

const ALKONE_ATK_1: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 7, hipX: -4, torso: 0.26, head: -0.1,
      upperArmL: 0.35, lowerArmL: 1.4,
      upperArmR: -0.55, lowerArmR: 1.45,
      upperLegL: -0.42, lowerLegL: -0.35,
      upperLegR: 0.54, lowerLegR: -0.42,
      bladeLenR: 1.0, bladeAngleR: 0.05,
    },
  },
  {
    t: 0.34,
    pose: {
      hipY: 9, hipX: 16, torso: 0.66, head: -0.32,
      upperArmL: -0.92, lowerArmL: 0.65,
      upperArmR: 1.62, lowerArmR: 0.04,
      upperLegL: -0.82, lowerLegL: -0.15,
      upperLegR: 0.86, lowerLegR: -0.68,
      bladeLenR: 1.25, bladeAngleR: 0.0,
      scaleX: 1.12, scaleY: 0.91,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const ALKONE_ATK_2: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 10, hipX: 2, torso: 0.42, head: -0.16,
      upperArmL: -0.4, lowerArmL: 1.1,
      upperArmR: 0.55, lowerArmR: 0.25,
      upperLegL: -0.55, lowerLegL: -0.3,
      upperLegR: 0.68, lowerLegR: -0.55,
      bladeLenR: 1.08, bladeAngleR: -0.1,
    },
  },
  {
    t: 0.36,
    pose: {
      hipY: 4, hipX: 15, torso: 0.32, head: -0.12,
      upperArmL: -0.95, lowerArmL: 0.55,
      upperArmR: 2.35, lowerArmR: 0.14,
      upperLegL: -0.68, lowerLegL: -0.22,
      upperLegR: 0.84, lowerLegR: -0.58,
      bladeLenR: 1.28, bladeAngleR: 0.08,
      scaleX: 1.06, scaleY: 0.96,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const ALKONE_ATK_3: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 12, hipX: -6, torso: 0.62, head: -0.28,
      upperArmL: -0.95, lowerArmL: 0.75,
      upperArmR: -0.75, lowerArmR: 1.35,
      upperLegL: -0.78, lowerLegL: -0.45,
      upperLegR: 0.92, lowerLegR: -0.88,
      bladeLenR: 1.12, bladeAngleR: 0.0,
    },
  },
  {
    t: 0.32,
    pose: {
      hipY: 11, hipX: 22, torso: 0.88, head: -0.46,
      upperArmL: 1.35, lowerArmL: 0.12,
      upperArmR: 1.66, lowerArmR: 0.02,
      upperLegL: -1.15, lowerLegL: -0.12,
      upperLegR: 0.96, lowerLegR: -0.82,
      bladeLenR: 1.45, bladeAngleR: 0.0,
      scaleX: 1.2, scaleY: 0.86,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const ALKONE_THROW_E: Keyframe[] = [
  // Windup: swing throwing dagger hand far BACK!
  {
    t: 0.0,
    pose: {
      hipY: 8, hipX: -10, torso: -0.22, head: 0.14,
      upperArmL: 1.15, lowerArmL: 0.45,
      upperArmR: -1.48, lowerArmR: 0.28,
      upperLegL: -0.68, lowerLegL: -0.35,
      upperLegR: 0.72, lowerLegR: -0.45,
      bladeLenR: 1.25, bladeAngleR: 0.05,
      scaleX: 0.95, scaleY: 1.05,
    },
  },
  // Whip forward throwing dagger!
  {
    t: 0.42,
    pose: {
      hipY: 10, hipX: 16, torso: 0.64, head: -0.3,
      upperArmL: -1.05, lowerArmL: 0.55,
      upperArmR: 1.65, lowerArmR: 0.04,
      upperLegL: -0.92, lowerLegL: -0.18,
      upperLegR: 0.88, lowerLegR: -0.68,
      bladeLenR: 0.0, bladeAngleR: 0.0, // Dagger just left his hand!
      scaleX: 1.14, scaleY: 0.9,
    },
  },
  {
    t: 0.78,
    pose: {
      hipY: 8, hipX: 12, torso: 0.42, head: -0.18,
      upperArmL: -0.6, lowerArmL: 0.9,
      upperArmR: 1.42, lowerArmR: 0.25,
      upperLegL: -0.65, lowerLegL: -0.25,
      upperLegR: 0.68, lowerLegR: -0.5,
      bladeLenR: 0.9, bladeAngleR: 0.1,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const ALKONE_EMPOWERED_STAB: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 14, hipX: -8, torso: 0.72, head: -0.34,
      upperArmL: -1.0, lowerArmL: 0.6,
      upperArmR: -0.85, lowerArmR: 1.45,
      upperLegL: -0.88, lowerLegL: -0.45,
      upperLegR: 0.98, lowerLegR: -0.92,
      bladeLenR: 1.35, bladeAngleR: 0.0,
    },
  },
  {
    t: 0.3,
    pose: {
      hipY: 10, hipX: 24, torso: 0.95, head: -0.52,
      upperArmL: -1.35, lowerArmL: 0.2,
      upperArmR: 1.64, lowerArmR: 0.02,
      upperLegL: -1.2, lowerLegL: -0.1,
      upperLegR: 1.02, lowerLegR: -0.86,
      bladeLenR: 1.85, bladeAngleR: 0.0,
      scaleX: 1.24, scaleY: 0.84,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// --- DENRAI COWBOY GUNSLINGER KEYFRAMES ---

const DENRAI_SHOOT: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 5, hipX: -2, torso: 0.14, head: -0.05,
      upperArmL: -0.35, lowerArmL: 0.95,
      upperArmR: 1.56, lowerArmR: 0.04,
      upperLegL: -0.38, lowerLegL: -0.22,
      upperLegR: 0.48, lowerLegR: -0.32,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.28,
    pose: {
      hipY: 6, hipX: -6, torso: 0.04, head: -0.02,
      upperArmL: -0.55, lowerArmL: 0.85,
      upperArmR: 1.82, lowerArmR: 0.14, // Crisp cowboy gun recoil kick upward!
      upperLegL: -0.42, lowerLegL: -0.24,
      upperLegR: 0.52, lowerLegR: -0.34,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 0.96, scaleY: 1.04,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: 4, hipX: -2, torso: 0.12, head: -0.04,
      upperArmL: -0.35, lowerArmL: 0.95,
      upperArmR: 1.56, lowerArmR: 0.06,
      upperLegL: -0.34, lowerLegL: -0.2,
      upperLegR: 0.44, lowerLegR: -0.28,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
];

const DENRAI_AIR_SHOOT: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: -4, hipX: -2, torso: -0.1, head: 0.15,
      upperArmL: -1.1, lowerArmL: 0.5,
      upperArmR: 0.96, lowerArmR: 0.06, // Diagonal downward cowboy shot!
      upperLegL: -0.35, lowerLegL: -0.75,
      upperLegR: 0.95, lowerLegR: -1.05,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.35,
    pose: {
      hipY: -6, hipX: -8, torso: -0.26, head: 0.2,
      upperArmL: -1.25, lowerArmL: 0.4,
      upperArmR: 1.22, lowerArmR: 0.14,
      upperLegL: -0.42, lowerLegL: -0.78,
      upperLegR: 0.98, lowerLegR: -1.08,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: -2, hipX: -2, torso: -0.1, head: 0.14,
      upperArmL: -1.05, lowerArmL: 0.55,
      upperArmR: 1.02, lowerArmR: 0.1,
      upperLegL: -0.28, lowerLegL: -0.6,
      upperLegR: 0.72, lowerLegR: -0.72,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
];

const DENRAI_TOSS_COIN: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 7, hipX: -4, torso: 0.08, head: -0.12,
      upperArmL: 0.65, lowerArmL: 1.15,
      upperArmR: 0.3, lowerArmR: 0.85,
      upperLegL: -0.36, lowerLegL: -0.26,
      upperLegR: 0.46, lowerLegR: -0.34,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.36,
    pose: {
      hipY: 2, hipX: -8, torso: -0.14, head: -0.22,
      upperArmL: 2.38, lowerArmL: 0.25, // Left hand flicks golden coin high into the air!
      upperArmR: 0.55, lowerArmR: 1.05, // Right hand ready on revolver!
      upperLegL: -0.48, lowerLegL: -0.18,
      upperLegR: 0.58, lowerLegR: -0.36,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 0.96, scaleY: 1.05,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: 5, hipX: -4, torso: 0.1, head: -0.06,
      upperArmL: -0.2, lowerArmL: 1.0,
      upperArmR: 1.48, lowerArmR: 0.08,
      upperLegL: -0.38, lowerLegL: -0.22,
      upperLegR: 0.48, lowerLegR: -0.32,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
];

const DENRAI_HIGH_NOON: Keyframe[] = [
  // Classic western standoff crouch — hand hovering over holster, hat low over eyes!
  {
    t: 0.0,
    pose: {
      hipY: 12, hipX: -6, torso: 0.24, head: 0.16,
      upperArmL: -0.25, lowerArmL: 0.9,
      upperArmR: 0.18, lowerArmR: 0.72,
      upperLegL: -0.58, lowerLegL: -0.38,
      upperLegR: 0.64, lowerLegR: -0.46,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.62,
    pose: {
      hipY: 14, hipX: -8, torso: 0.28, head: 0.18,
      upperArmL: -0.35, lowerArmL: 0.95,
      upperArmR: 0.12, lowerArmR: 0.88,
      upperLegL: -0.62, lowerLegL: -0.42,
      upperLegR: 0.68, lowerLegR: -0.5,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  // LIGHTSPEED QUICKDRAW!
  {
    t: 0.72,
    pose: {
      hipY: 8, hipX: 10, torso: 0.34, head: -0.14,
      upperArmL: -0.95, lowerArmL: 0.55,
      upperArmR: 1.62, lowerArmR: 0.04,
      upperLegL: -0.78, lowerLegL: -0.18,
      upperLegR: 0.82, lowerLegR: -0.56,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 1.12, scaleY: 0.92,
    },
  },
  {
    t: 0.9,
    pose: {
      hipY: 6, hipX: 6, torso: 0.18, head: -0.06,
      upperArmL: -0.75, lowerArmL: 0.65,
      upperArmR: 1.74, lowerArmR: 0.12,
      upperLegL: -0.62, lowerLegL: -0.24,
      upperLegR: 0.68, lowerLegR: -0.44,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

// --- CHIND CHAIN-SPEAR & SAKURA SWORD KEYFRAMES ---

const CHIND_ATK_1: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 5, hipX: -6, torso: -0.06, head: 0.06,
      upperArmL: -0.24, lowerArmL: 0.65,
      upperArmR: -1.15, lowerArmR: 0.45,
      upperLegL: -0.45, lowerLegL: -0.25,
      upperLegR: 0.48, lowerLegR: -0.32,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.42,
    pose: {
      hipY: 8, hipX: 12, torso: 0.36, head: -0.14,
      upperArmL: -0.32, lowerArmL: 0.62,
      upperArmR: 1.62, lowerArmR: 0.08,
      upperLegL: -0.68, lowerLegL: -0.18,
      upperLegR: 0.72, lowerLegR: -0.52,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 1.06, scaleY: 0.96,
    },
  },
  {
    t: 0.82,
    pose: {
      hipY: 5, hipX: 4, torso: 0.16, head: -0.04,
      upperArmL: -0.24, lowerArmL: 0.65,
      upperArmR: 0.85, lowerArmR: 0.55,
      upperLegL: -0.42, lowerLegL: -0.22,
      upperLegR: 0.48, lowerLegR: -0.3,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const CHIND_ATK_2: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 12, hipX: -4, torso: 0.38, head: -0.12,
      upperArmL: -0.26, lowerArmL: 0.65,
      upperArmR: 0.35, lowerArmR: 0.25,
      upperLegL: -0.52, lowerLegL: -0.45,
      upperLegR: 0.65, lowerLegR: -0.62,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.44,
    pose: {
      hipY: 2, hipX: 10, torso: -0.05, head: -0.1,
      upperArmL: -0.35, lowerArmL: 0.6,
      upperArmR: 2.55, lowerArmR: 0.12,
      upperLegL: -0.55, lowerLegL: -0.22,
      upperLegR: 0.66, lowerLegR: -0.38,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 0.96, scaleY: 1.06,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const CHIND_ATK_3: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: -4, hipX: -6, torso: -0.2, head: 0.08,
      upperArmL: -0.3, lowerArmL: 0.65,
      upperArmR: 2.95, lowerArmR: 0.22,
      upperLegL: -0.48, lowerLegL: -0.35,
      upperLegR: 0.58, lowerLegR: -0.42,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.45,
    pose: {
      hipY: 14, hipX: 14, torso: 0.64, head: -0.25,
      upperArmL: -0.45, lowerArmL: 0.55,
      upperArmR: 1.05, lowerArmR: 0.08,
      upperLegL: -0.82, lowerLegL: -0.22,
      upperLegR: 0.88, lowerLegR: -0.74,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 1.12, scaleY: 0.9,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const CHIND_AIM_E: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 10, hipX: -10, torso: 0.3, head: -0.28,
      upperArmL: -0.55, lowerArmL: 0.85,
      upperArmR: -1.45, lowerArmR: 0.65,
      upperLegL: -0.68, lowerLegL: -0.38,
      upperLegR: 0.72, lowerLegR: -0.52,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.35,
    pose: {
      hipY: 12, hipX: -12, torso: 0.38, head: -0.34,
      upperArmL: 1.28, lowerArmL: 0.22,
      upperArmR: -1.25, lowerArmR: 0.55,
      upperLegL: -0.76, lowerLegL: -0.4,
      upperLegR: 0.8, lowerLegR: -0.6,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: 12, hipX: -12, torso: 0.38, head: -0.34,
      upperArmL: 1.32, lowerArmL: 0.2,
      upperArmR: -1.2, lowerArmR: 0.52,
      upperLegL: -0.76, lowerLegL: -0.4,
      upperLegR: 0.8, lowerLegR: -0.6,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
];

const CHIND_FIRE_E: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 10, hipX: 16, torso: 0.68, head: -0.32,
      upperArmL: -1.25, lowerArmL: 0.28,
      upperArmR: 1.62, lowerArmR: 0.03,
      upperLegL: -0.98, lowerLegL: -0.15,
      upperLegR: 0.96, lowerLegR: -0.74,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 1.18, scaleY: 0.88,
    },
  },
  {
    t: 0.65,
    pose: {
      hipY: 9, hipX: 14, torso: 0.58, head: -0.24,
      upperArmL: -1.1, lowerArmL: 0.35,
      upperArmR: 1.56, lowerArmR: 0.05,
      upperLegL: -0.88, lowerLegL: -0.18,
      upperLegR: 0.88, lowerLegR: -0.66,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const CHIND_PETAL_SLASH: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 8, hipX: -4, torso: 0.25, head: -0.08,
      upperArmL: -0.45, lowerArmL: 0.85,
      upperArmR: 2.55, lowerArmR: 0.35,
      upperLegL: -0.55, lowerLegL: -0.3,
      upperLegR: 0.68, lowerLegR: -0.5,
      bladeLenR: 1.28, bladeAngleR: 0.12, bladeLenL: 0,
    },
  },
  {
    t: 0.38,
    pose: {
      hipY: 10, hipX: 20, torso: 0.72, head: -0.34,
      upperArmL: -1.1, lowerArmL: 0.45,
      upperArmR: 1.38, lowerArmR: 0.05,
      upperLegL: -0.96, lowerLegL: -0.14,
      upperLegR: 0.96, lowerLegR: -0.76,
      bladeLenR: 1.48, bladeAngleR: 0.06, bladeLenL: 0,
      scaleX: 1.14, scaleY: 0.9,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const CHIND_GRAB_THROW: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 12, hipX: 6, torso: 0.45, head: -0.2,
      upperArmL: 1.55, lowerArmL: 0.25,
      upperArmR: 1.62, lowerArmR: 0.22,
      upperLegL: -0.65, lowerLegL: -0.35,
      upperLegR: 0.75, lowerLegR: -0.65,
      bladeLenR: 0, bladeLenL: 0,
    },
  },
  {
    t: 0.42,
    pose: {
      hipY: 2, hipX: -4, torso: -0.22, head: -0.1,
      upperArmL: 2.75, lowerArmL: 0.18,
      upperArmR: 2.85, lowerArmR: 0.18,
      upperLegL: -0.52, lowerLegL: -0.24,
      upperLegR: 0.62, lowerLegR: -0.32,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 0.94, scaleY: 1.08,
    },
  },
  {
    t: 0.74,
    pose: {
      hipY: 10, hipX: 18, torso: 0.66, head: -0.28,
      upperArmL: 1.52, lowerArmL: 0.06,
      upperArmR: 1.62, lowerArmR: 0.06,
      upperLegL: -0.92, lowerLegL: -0.16,
      upperLegR: 0.92, lowerLegR: -0.72,
      bladeLenR: 0, bladeLenL: 0,
      scaleX: 1.14, scaleY: 0.9,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const HIT_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 4, hipX: -10, torso: -0.45, head: -0.35,
      upperArmL: 0.65, lowerArmL: 0.55,
      upperArmR: 0.95, lowerArmR: 0.45,
      upperLegL: -0.38, lowerLegL: -0.35,
      upperLegR: 0.42, lowerLegR: -0.28,
      bladeLenR: 0.95, bladeAngleR: 0.4,
      bladeLenL: 0.95, bladeAngleL: -2.2,
      scaleX: 0.92, scaleY: 1.06,
    },
  },
  {
    t: 0.55,
    pose: {
      hipY: 6, hipX: -8, torso: -0.34, head: -0.22,
      upperArmL: 0.45, lowerArmL: 0.7,
      upperArmR: 0.75, lowerArmR: 0.65,
      upperLegL: -0.32, lowerLegL: -0.32,
      upperLegR: 0.36, lowerLegR: -0.3,
      bladeLenR: 0.95, bladeAngleR: 0.35,
      bladeLenL: 0.95, bladeAngleL: -2.3,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const GETUP_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 36, hipX: -4, torso: 1.38, head: -0.5,
      upperArmL: 0.25, lowerArmL: 0.3,
      upperArmR: 0.55, lowerArmR: 0.15,
      upperLegL: -1.2, lowerLegL: -0.2,
      upperLegR: -0.65, lowerLegR: -1.15,
      bladeLenR: 0.9, bladeAngleR: 0.3,
      bladeLenL: 0.9, bladeAngleL: -2.2,
    },
  },
  {
    t: 0.5,
    pose: {
      hipY: 22, hipX: 2, torso: 0.82, head: -0.3,
      upperArmL: -0.2, lowerArmL: 0.8,
      upperArmR: 0.45, lowerArmR: 0.65,
      upperLegL: -0.65, lowerLegL: -0.85,
      upperLegR: 0.95, lowerLegR: -1.25,
      bladeLenR: 0.95, bladeAngleR: 0.35,
      bladeLenL: 0.95, bladeAngleL: -2.35,
    },
  },
  { t: 1.0, pose: createNeutralPose() },
];

const DEATH_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 8, hipX: -12, torso: -0.78, head: -0.4,
      upperArmL: 0.9, lowerArmL: 0.4,
      upperArmR: 1.2, lowerArmR: 0.3,
      upperLegL: -0.45, lowerLegL: -0.4,
      upperLegR: 0.55, lowerLegR: -0.25,
      bladeLenR: 0.4, bladeAngleR: 0.5,
      bladeLenL: 0.4, bladeAngleL: -2.0,
    },
  },
  {
    t: 0.5,
    pose: {
      hipY: 35, hipX: -14, torso: -1.22, head: 0.16,
      upperArmL: 0.65, lowerArmL: 0.7,
      upperArmR: 1.35, lowerArmR: 0.25,
      upperLegL: 0.87, lowerLegL: -0.75,
      upperLegR: 1.19, lowerLegR: -0.48,
      bladeLenR: 0, bladeAngleR: 0,
      bladeLenL: 0, bladeAngleL: 0,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: 41, hipX: -13, torso: -1.55, head: 0.08,
      upperArmL: 0.46, lowerArmL: 0.32,
      upperArmR: 1.05, lowerArmR: 0.46,
      upperLegL: 1.44, lowerLegL: 0.12,
      upperLegR: 1.31, lowerLegR: 0.28,
      bladeLenR: 0, bladeAngleR: 0,
      bladeLenL: 0, bladeAngleL: 0,
    },
  },
];

export function evaluateTargetPose(
  state: FighterState,
  stateTime: number,
  stateDuration: number,
  animClock: number,
  vy: number,
  stance: CharacterId = 'ronin',
  chindSwordDrawn = false,
  juraenCannonForm = false,
  enemyArchetype?: EnemyArchetype,
  dodgeDir: 1 | -1 = 1,
  dodgeStyle: DodgeStyle = 'roll',
): BonePose {
  const norm = stateDuration > 0 ? clamp(stateTime / stateDuration, 0, 1) : 0;

  if (state === 'death') return sampleKeyframes(DEATH_FRAMES, norm);

  const newHeroAction = evaluateNewHeroActionPose(state, norm, animClock);
  if (newHeroAction) return newHeroAction;

  const enemyAction = evaluateEnemyActionPose(state, norm, animClock);
  if (enemyAction) return enemyAction;

  if (enemyArchetype && enemyArchetype !== 'duelist') {
    const enemyIdleOrMove = evaluateEnemyIdleOrMovePose(enemyArchetype, state, animClock);
    if (enemyIdleOrMove) return enemyIdleOrMove;
  }
  if (stance === 'centone' || stance === 'boeshoko') {
    const pose = signaturePose(stance, state, norm, animClock, createNeutralPose());
    if (pose) return pose;
  }
  if (isSonLam(stance)) {
    const forestPose = sonLamPose(stance, state, norm, animClock, createNeutralPose(), RIG_DIMS.upperArmLen);
    if (forestPose) return forestPose;
  }

  switch (state) {
    case 'idle': {
      const newHeroIdle = evaluateNewHeroIdlePose(stance, animClock);
      if (newHeroIdle) return newHeroIdle;
      if (stance === 'mujinkafu') {
        // Serene Void Swordmaster stance: upright stillness, left hand poised on hollow scabbard, right hand loose gripping invisible air!
        const breath = Math.sin(animClock * 2.2);
        return {
          hipY: 2 + breath * 0.9,
          hipX: 0,
          torso: 0.04 + breath * 0.012,
          head: -0.02,
          upperArmL: -0.18,
          lowerArmL: 0.62,
          upperArmR: 0.22,
          lowerArmR: 0.28 + breath * 0.04,
          upperLegL: -0.24,
          lowerLegL: -0.14,
          upperLegR: 0.28,
          lowerLegR: -0.18,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'juraen') {
        const breath = Math.sin(animClock * 2.8);
        if (juraenCannonForm) {
          // Heavy Two-Handed Rail-Cannon Stance: braced legs, left hand cradling barrel, right hand bracing stock!
          return {
            hipY: 5 + breath * 1.1,
            hipX: -4,
            torso: 0.1 + breath * 0.015,
            head: -0.05,
            upperArmL: 0.88,
            lowerArmL: 0.56,
            upperArmR: 0.48,
            lowerArmR: 1.05,
            upperLegL: -0.46,
            lowerLegL: -0.26,
            upperLegR: 0.52,
            lowerLegR: -0.34,
            bladeLenR: 0,
            bladeLenL: 0,
            scaleX: 1,
            scaleY: 1,
          };
        }
        // Knight Lance Stance: poised forward lean, lance angled forward ready to impale!
        return {
          hipY: 3 + breath * 1.2,
          hipX: 2,
          torso: 0.18 + breath * 0.018,
          head: -0.06,
          upperArmL: -0.38,
          lowerArmL: 0.85,
          upperArmR: 0.44,
          lowerArmR: 0.88,
          upperLegL: -0.36,
          lowerLegL: -0.22,
          upperLegR: 0.44,
          lowerLegR: -0.28,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'gnyx') {
        // Puppeteer idle: elevated graceful wrists pulling invisible marionette threads!
        const sway = Math.sin(animClock * 2.8);
        return {
          hipY: 1 + sway * 1.8,
          hipX: -2,
          torso: -0.05 + sway * 0.02,
          head: 0.08 - sway * 0.03,
          upperArmL: 0.72 + sway * 0.08,
          lowerArmL: 0.52 - sway * 0.1,
          upperArmR: 1.08 - sway * 0.08,
          lowerArmR: 0.44 + sway * 0.1,
          upperLegL: -0.24,
          lowerLegL: -0.18,
          upperLegR: 0.3,
          lowerLegR: -0.2,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'kazetsu') {
        // Agile wind-swordsman stance: light forward lean, single sleek katana low-angled, left hand near bamboo scabbard
        const breeze = Math.sin(animClock * 3.6);
        return {
          hipY: 2 + breeze * 1.4,
          hipX: 2,
          torso: 0.22 + breeze * 0.025,
          head: -0.08,
          upperArmL: -0.32,
          lowerArmL: 0.72 + breeze * 0.04,
          upperArmR: 0.36,
          lowerArmR: 0.62 - breeze * 0.04,
          upperLegL: -0.34,
          lowerLegL: -0.22,
          upperLegR: 0.42,
          lowerLegR: -0.28,
          bladeLenR: 1.0,
          bladeAngleR: 0.55 + breeze * 0.04,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'aether') {
        // Mystical levitating mage stance: gentle arcane hover, right hand gripping staff upright, left hand poised over spell pouch!
        const hover = Math.sin(animClock * 3.0);
        return {
          hipY: -2 + hover * 3.2,
          hipX: 0,
          torso: 0.05 + hover * 0.02,
          head: -0.04,
          upperArmL: -0.22,
          lowerArmL: 0.85 + hover * 0.06, // Left hand hovering over glowing magic pouch
          upperArmR: 0.56,
          lowerArmR: 0.42 - hover * 0.05, // Right hand holding Astral Staff upright
          upperLegL: -0.2,
          lowerLegL: -0.14,
          upperLegR: 0.24,
          lowerLegR: -0.16,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'takiiro') {
        // Gravity Lord hovering stance: calmly suspended slightly above ground, tattered cloak billowing, sigil hand poised!
        const hover = Math.sin(animClock * 2.8);
        return {
          hipY: -8 + hover * 3.6,
          hipX: 0,
          torso: -0.04 + hover * 0.02,
          head: 0.04 - hover * 0.015,
          upperArmL: -0.18 + hover * 0.04,
          lowerArmL: 0.52 - hover * 0.05,
          upperArmR: 0.62 - hover * 0.05,
          lowerArmR: 0.48 + hover * 0.04,
          upperLegL: -0.14,
          lowerLegL: -0.22 + hover * 0.04,
          upperLegR: 0.16,
          lowerLegR: -0.28 - hover * 0.04,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'chind') {
        // Calm upright aristocratic stance:
        // Left hand resting calmly on the diagonal sword scabbard at left hip,
        // Right hand tucked casually into pocket containing his chain (or holding straight sword in Q!)
        const breath = Math.sin(animClock * 2.5);
        return {
          hipY: 2 + breath * 1.1,
          hipX: 0,
          torso: 0.04 + breath * 0.015,
          head: 0.03 - breath * 0.015,
          upperArmL: -0.2,
          lowerArmL: 0.62, // Left hand resting on left-hip scabbard
          upperArmR: chindSwordDrawn ? 0.42 : -0.08,
          lowerArmR: chindSwordDrawn ? 0.78 : 0.24, // Right hand tucked calmly in pocket!
          upperLegL: -0.18,
          lowerLegL: -0.1,
          upperLegR: 0.22,
          lowerLegR: -0.12,
          bladeLenR: chindSwordDrawn ? 1.18 : 0,
          bladeAngleR: 0.16,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'denrai') {
        // Cool western cowboy gunslinger stance: wide boots, left hand on belt, right hand gun-spinning!
        const sway = Math.sin(animClock * 2.8);
        return {
          hipY: 4 + sway * 1.5,
          hipX: -2,
          torso: 0.08 + sway * 0.02,
          head: 0.06 - sway * 0.02,
          upperArmL: -0.22,
          lowerArmL: 0.95,
          upperArmR: 0.35 + sway * 0.05,
          lowerArmR: 1.05,
          upperLegL: -0.36,
          lowerLegL: -0.18,
          upperLegR: 0.44,
          lowerLegR: -0.22,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'alkone') {
        // Contrapposto cocky stance: weight shifted back, left arm folded across chest,
        // right hand rhythmically tossing & catching a dagger high above his head!
        const sway = Math.sin(animClock * 2.4);
        const jugglePhase = (animClock * 0.78) % 1;
        const tossFlick =
          jugglePhase < 0.14
            ? Math.sin((jugglePhase / 0.14) * Math.PI) * 0.58
            : jugglePhase > 0.86
            ? -Math.sin(((jugglePhase - 0.86) / 0.14) * Math.PI) * 0.34
            : 0;
        return {
          hipY: 2.5 + sway * 1.4,
          hipX: -4,
          torso: -0.1 + sway * 0.025,
          head: 0.12 - sway * 0.02,
          // Left arm folded smugly across torso
          upperArmL: 0.32,
          lowerArmL: 1.55,
          // Right arm extended slightly forward-upward tossing & catching dagger!
          upperArmR: 0.52 + tossFlick * 0.35,
          lowerArmR: 1.48 + tossFlick,
          // Contrapposto legs
          upperLegL: -0.14,
          lowerLegL: -0.08,
          upperLegR: 0.44,
          lowerLegR: -0.32,
          bladeLenR: jugglePhase > 0.1 && jugglePhase < 0.9 ? 0 : 1.0,
          bladeAngleR: 0.25,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }

      const b = Math.sin(animClock * 4.0);
      const b2 = Math.cos(animClock * 4.0);
      return {
        hipY: 3.5 + b * 2.1,
        hipX: 0,
        torso: 0.18 + b * 0.03,
        head: -0.06 - b * 0.03,
        upperArmL: -0.46 + b2 * 0.06,
        lowerArmL: 0.96 + b * 0.06,
        upperArmR: 0.44 + b * 0.07,
        lowerArmR: 0.88 - b2 * 0.06,
        upperLegL: -0.3 - b * 0.03,
        lowerLegL: -0.25 - b * 0.04,
        upperLegR: 0.38 + b * 0.03,
        lowerLegR: -0.27 - b * 0.04,
        bladeLenR: 1.0,
        bladeAngleR: 0.36 + b * 0.04,
        bladeLenL: 0.96,
        bladeAngleL: -2.42 - b * 0.04,
        scaleX: 1,
        scaleY: 1,
      };
    }

    case 'walk':
    case 'run': {
      if (stance === 'alkone') {
        // Deliberate, cool swaggering predator stride (slower base walk, fast blink on skills!)
        const c = animClock * 7.8;
        const s = Math.sin(c);
        const co = Math.cos(c);
        return {
          hipY: 3.5 + Math.abs(co) * 2.4,
          hipX: 3,
          torso: 0.14,
          head: -0.04,
          upperArmL: 0.18 - s * 0.22,
          lowerArmL: 1.15,
          upperArmR: -0.35 + s * 0.25,
          lowerArmR: 0.45,
          upperLegL: s * 0.68,
          lowerLegL: -0.2 - Math.max(0, -co) * 0.65,
          upperLegR: -s * 0.68,
          lowerLegR: -0.2 - Math.max(0, co) * 0.65,
          bladeLenR: 1.0,
          bladeAngleR: -0.3,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (state === 'walk') {
        const c = animClock * 8.2;
        const s = Math.sin(c);
        const co = Math.cos(c);
        return {
          hipY: 3 + Math.abs(co) * 2.5,
          hipX: 3,
          torso: 0.24,
          head: -0.08,
          upperArmL: -0.55 - s * 0.3,
          lowerArmL: 0.65,
          upperArmR: 0.25 + s * 0.3,
          lowerArmR: 0.72,
          upperLegL: s * 0.62,
          lowerLegL: -0.22 - Math.max(0, -co) * 0.65,
          upperLegR: -s * 0.62,
          lowerLegR: -0.22 - Math.max(0, co) * 0.65,
          bladeLenR: 1.0,
          bladeAngleR: 0.3,
          bladeLenL: 0.96,
          bladeAngleL: -2.4,
          scaleX: 1,
          scaleY: 1,
        };
      }
      const c = animClock * 12.6;
      const s = Math.sin(c);
      const sLag = Math.sin(c - 0.55); // Natural follow-through lag on forearms & calves!
      const co = Math.cos(c);
      const doubleBounce = Math.sin(c * 2 - 0.35);
      return {
        hipY: 6.5 + doubleBounce * 3.8,
        hipX: 7 + doubleBounce * 1.6,
        torso: 0.46 + doubleBounce * 0.055,
        head: -0.22 - doubleBounce * 0.04,
        upperArmL: -0.82 - s * 0.42,
        lowerArmL: 0.62 + Math.max(0, -sLag) * 0.48,
        upperArmR: -0.45 + s * 0.38,
        lowerArmR: 0.68 + Math.max(0, sLag) * 0.44,
        upperLegL: s * 0.88 + 0.08,
        lowerLegL: -0.18 - Math.max(0, -co) * 0.98 - Math.max(0, sLag) * 0.16,
        upperLegR: -s * 0.88 + 0.08,
        lowerLegR: -0.18 - Math.max(0, co) * 0.98 - Math.max(0, -sLag) * 0.16,
        bladeLenR: 1.02,
        bladeAngleR: -0.25 + sLag * 0.08,
        bladeLenL: 0.98,
        bladeAngleL: -0.45 - sLag * 0.08,
        scaleX: 1.02 - doubleBounce * 0.025,
        scaleY: 0.98 + doubleBounce * 0.025,
      };
    }

    case 'jump': {
      const rise = clamp(-vy / 720, 0, 1);
      return {
        hipY: -4,
        hipX: 2,
        torso: 0.24 - rise * 0.14,
        head: -0.08 + rise * 0.05,
        upperArmL: -0.78 - rise * 0.38,
        lowerArmL: 0.82 + rise * 0.2,
        upperArmR: 0.72 + rise * 0.35,
        lowerArmR: 0.82 + rise * 0.15,
        upperLegL: -0.42 - rise * 0.2,
        lowerLegL: -0.72 - rise * 0.35,
        upperLegR: 0.82 + rise * 0.28,
        lowerLegR: -0.96 - rise * 0.28,
        bladeLenR: 1.02,
        bladeAngleR: 0.28,
        bladeLenL: 0.98,
        bladeAngleL: -2.35,
        scaleX: 1 - rise * 0.07,
        scaleY: 1 + rise * 0.08,
      };
    }

    case 'fall': {
      const drop = clamp(vy / 820, 0, 1);
      const flutter = Math.sin(animClock * 9) * 0.07;
      return {
        hipY: -2,
        hipX: -2,
        torso: -0.06 + drop * 0.14,
        head: 0.12,
        upperArmL: -1.08 - drop * 0.22 + flutter,
        lowerArmL: 0.52,
        upperArmR: 1.25 + drop * 0.22 - flutter,
        lowerArmR: 0.48,
        upperLegL: -0.22 - drop * 0.12,
        lowerLegL: -0.48 - drop * 0.24,
        upperLegR: 0.48 + drop * 0.14,
        lowerLegR: -0.46 - drop * 0.22,
        bladeLenR: 1.02,
        bladeAngleR: 0.3,
        bladeLenL: 0.98,
        bladeAngleL: -2.25,
        scaleX: 1 - drop * 0.05,
        scaleY: 1 + drop * 0.06,
      };
    }

    case 'dash': {
      return {
        hipY: 11,
        hipX: 14,
        torso: 0.84,
        head: -0.45,
        upperArmL: -1.25,
        lowerArmL: 0.28,
        upperArmR: -1.05,
        lowerArmR: 0.45,
        upperLegL: -1.12,
        lowerLegL: -0.18,
        upperLegR: 0.98,
        lowerLegR: -0.95,
        bladeLenR: 1.05,
        bladeAngleR: -0.25,
        bladeLenL: 1.02,
        bladeAngleL: -0.35,
        scaleX: 1.18,
        scaleY: 0.88,
      };
    }

    case 'dodge': {
      const travel = Math.sin(norm * Math.PI);
      if (dodgeStyle === 'slide') {
        return {
          ...createNeutralPose(),
          hipY: 8 + travel * 23,
          hipX: dodgeDir * travel * 11,
          torso: -dodgeDir * (0.22 + travel * 0.5),
          head: dodgeDir * travel * 0.25,
          upperArmL: -dodgeDir * travel * 0.7,
          lowerArmL: 0.7 + travel * 0.56,
          upperArmR: dodgeDir * travel * 0.95,
          lowerArmR: 0.8 + travel * 0.36,
          upperLegL: -dodgeDir * (0.3 + travel * 1.06),
          lowerLegL: -0.4 - travel * 0.55,
          upperLegR: dodgeDir * (0.3 + travel * 0.45),
          lowerLegR: -0.38 - travel * 1.18,
          scaleY: 1 - travel * 0.12,
        };
      }
      if (dodgeStyle === 'hop') {
        const spring = Math.sin(smoothstep(clamp((norm - 0.10) / 0.80, 0, 1)) * Math.PI);
        return {
          ...createNeutralPose(),
          hipY: travel * 9 - spring * 20,
          hipX: dodgeDir * spring * 9,
          torso: dodgeDir * spring * 0.42,
          head: -dodgeDir * spring * 0.20,
          upperArmL: -dodgeDir * spring * 1.14,
          lowerArmL: 0.54 + spring * 0.32,
          upperArmR: dodgeDir * spring * 1.18,
          lowerArmR: 0.64 + spring * 0.4,
          upperLegL: -dodgeDir * (0.22 + spring * 0.86),
          lowerLegL: -0.3 - spring * 0.58,
          upperLegR: dodgeDir * (0.24 + spring * 0.78),
          lowerLegR: -0.34 - spring * 1.21,
        };
      }
      // Athletic 360° somersault:
      // dodgeDir === 1  -> Forward tucked somersault roll (clockwise spin +2π)
      // dodgeDir === -1 -> Backward acrobatic backflip / handspring retreat (spin -2π)
      const isBack = dodgeDir < 0;
      const TAU = Math.PI * 2;
      const spinStart = 0.1;
      const spinEnd = 0.88;
      const rollRaw = clamp((norm - spinStart) / (spinEnd - spinStart), 0, 1);
      const rollEase = smoothstep(rollRaw);
      const spin = (isBack ? -1 : 1) * rollEase * TAU;
      const airArc = Math.sin(rollRaw * Math.PI);
      // Tuck factor peaks smoothly mid-spin and opens cleanly at launch & landing
      const tuck = Math.sin(clamp(norm / 0.94, 0, 1) * Math.PI);

      if (isBack) {
        // Backward 360° flip: snappy crouch launch -> high acrobatic back-tuck arc -> springy landing
        const baseTorso = lerp(-0.34, 0.14, norm);
        const hipY = 12 - airArc * 34 + (norm > 0.86 ? (norm - 0.86) * 55 : 0);
        return {
          hipY,
          hipX: -4 - airArc * 6,
          torso: baseTorso + spin,
          head: -0.22 - tuck * 0.35,
          upperArmL: lerp(-0.55, 0.92, tuck) - spin,
          lowerArmL: lerp(0.75, 1.38, tuck),
          upperArmR: lerp(0.45, 1.05, tuck) - spin,
          lowerArmR: lerp(0.82, 1.42, tuck),
          upperLegL: lerp(-0.42, 1.18, tuck) - spin,
          lowerLegL: lerp(-0.38, -1.85, tuck),
          upperLegR: lerp(0.54, 1.38, tuck) - spin,
          lowerLegR: lerp(-0.46, -1.92, tuck),
          bladeLenR: 0.96,
          bladeAngleR: 0.42,
          bladeLenL: 0.92,
          bladeAngleL: -2.1,
          scaleX: 1.06 - airArc * 0.08,
          scaleY: 0.94 + airArc * 0.09,
        };
      }

      // Forward 360° somersault: low dive lead-in -> tight tucked forward roll -> athletic crouch landing
      const baseTorso = lerp(0.55, 0.24, norm);
      const hipY = 15 - airArc * 16 + (norm > 0.86 ? (norm - 0.86) * 42 : 0);
      return {
        hipY,
        hipX: 6 + airArc * 8,
        torso: baseTorso + spin,
        head: 0.35 + tuck * 0.25,
        upperArmL: lerp(-0.6, 1.08, tuck) - spin,
        lowerArmL: lerp(0.85, 1.52, tuck),
        upperArmR: lerp(0.62, 1.18, tuck) - spin,
        lowerArmR: lerp(0.92, 1.56, tuck),
        upperLegL: lerp(-0.45, 1.24, tuck) - spin,
        lowerLegL: lerp(-0.4, -1.92, tuck),
        upperLegR: lerp(0.58, 1.42, tuck) - spin,
        lowerLegR: lerp(-0.48, -1.98, tuck),
        bladeLenR: 0.96,
        bladeAngleR: 0.48,
        bladeLenL: 0.92,
        bladeAngleL: -2.15,
        scaleX: 1.1 - airArc * 0.07,
        scaleY: 0.91 + airArc * 0.07,
      };
    }

    case 'block': {
      // Braced defensive stance: leaning back slightly, arms & blades crossed in front!
      const recoil = Math.exp(-stateTime * 11) * 0.12;
      return {
        hipY: 9,
        hipX: -7 - recoil * 28,
        torso: -0.06 - recoil,
        head: 0.12,
        upperArmL: 0.72,
        lowerArmL: 1.48,
        upperArmR: 0.92,
        lowerArmR: 1.38,
        upperLegL: -0.58,
        lowerLegL: -0.36,
        upperLegR: 0.62,
        lowerLegR: -0.45,
        bladeLenR: 1.02,
        bladeAngleR: 0.85,
        bladeLenL: 1.0,
        bladeAngleL: -0.75,
        scaleX: 0.96,
        scaleY: 1.02,
      };
    }

    case 'attack1':
      return sampleKeyframes(ATTACK_1_FRAMES, norm);
    case 'attack2':
      return sampleKeyframes(ATTACK_2_FRAMES, norm);
    case 'attack3':
    case 'backSpin':
      return sampleKeyframes(SPIN_SLASH_FRAMES, norm);
    case 'attack4':
    case 'lungeSlash':
      return sampleKeyframes(LUNGE_SLASH_FRAMES, norm);
    case 'attack5':
      return sampleKeyframes(ATTACK_5_FRAMES, norm);
    case 'airAttack1':
      return sampleKeyframes(AIR_ATTACK_1_FRAMES, norm);
    case 'airAttack2':
      return sampleKeyframes(AIR_ATTACK_2_FRAMES, norm);
    case 'skillE':
      return sampleKeyframes(SKILL_E_FRAMES, norm);
    case 'airSkillE':
      return sampleKeyframes(AIR_SKILL_E_FRAMES, norm);
    case 'skillQ':
    case 'airSkillQ': {
      // Phase 1 (0..0.32): Leap high & spread arms summoning full 360° circular ring of 15 swords!
      if (norm < 0.32) {
        const rise = smoothstep(norm / 0.32);
        return {
          hipY: -8 - rise * 6,
          hipX: 0,
          torso: -0.14 * rise,
          head: -0.12,
          upperArmL: -0.6 - rise * 1.2,
          lowerArmL: 0.35,
          upperArmR: 0.5 + rise * 1.4,
          lowerArmR: 0.28,
          upperLegL: -0.45,
          lowerLegL: -0.58,
          upperLegR: 0.52,
          lowerLegR: -0.52,
          bladeLenR: 1.15,
          bladeAngleR: -0.6,
          bladeLenL: 0,
        };
      }
      // Phase 2 (0.32..0.68): Dramatic Hand-Flick pointing directly toward enemy as circular swords shoot out!
      if (norm < 0.68) {
        const flick = smoothstep(Math.min(1, (norm - 0.32) / 0.14));
        return {
          hipY: -12,
          hipX: flick * 8,
          torso: 0.18 * flick,
          head: 0.06,
          upperArmL: -0.75,
          lowerArmL: 0.55,
          upperArmR: 1.85 - flick * 0.55, // Crisp downward-forward hand flick directing all 15 swords!
          lowerArmR: 0.4 - flick * 0.32,
          upperLegL: -0.42,
          lowerLegL: -0.5,
          upperLegR: 0.48,
          lowerLegR: -0.44,
          bladeLenR: 1.12,
          bladeAngleR: 0.15,
          bladeLenL: 0,
        };
      }
      // Phase 3 (0.68..1.0): Meteor plunge down to ground shockwave slam!
      return sampleKeyframes(SKILL_Q_FRAMES, norm);
    }
    case 'kazetsuAttack1':
      return { ...sampleKeyframes(ATTACK_1_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAttack2':
      return { ...sampleKeyframes(ATTACK_2_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAttack3':
      return { ...sampleKeyframes(SPIN_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAttack4':
      return { ...sampleKeyframes(ATTACK_5_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuLunge':
      return { ...sampleKeyframes(LUNGE_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuBackSlash':
      return { ...sampleKeyframes(SPIN_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAir1':
      return { ...sampleKeyframes(AIR_ATTACK_1_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAir2':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuSkillE':
      return { ...sampleKeyframes(SKILL_E_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAirSkillE':
      return { ...sampleKeyframes(AIR_SKILL_E_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuSkillQ':
      return { ...sampleKeyframes(SPIN_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuStormSlash': {
      // Rapid alternating mid-air cross slashes inside Q Typhoon!
      const snap = Math.sin(norm * Math.PI);
      const sweep = -1.7 + norm * 3.4;
      return {
        hipY: -4,
        hipX: 12 * snap,
        torso: 0.42 + snap * 0.25,
        head: -0.14,
        upperArmL: -0.85,
        lowerArmL: 0.65,
        upperArmR: sweep,
        lowerArmR: 0.35 + snap * 0.45,
        upperLegL: -0.62,
        lowerLegL: -0.45,
        upperLegR: 0.58,
        lowerLegR: -0.52,
        bladeLenR: 1.22,
        bladeAngleR: 0.45 + norm * 1.1,
        bladeLenL: 0,
        scaleX: 1.06,
        scaleY: 0.96,
      };
    }
    case 'gnyxAttack1':
      return { ...sampleKeyframes(ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxAttack2':
      return { ...sampleKeyframes(ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxAttack3':
      return { ...sampleKeyframes(ATTACK_5_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxAirAttack':
      return { ...sampleKeyframes(AIR_ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxSkillE': {
      const yank = Math.sin(norm * Math.PI);
      return {
        hipY: 4,
        hipX: -12 * yank,
        torso: -0.18 * yank,
        head: 0.05,
        upperArmL: 0.9 - yank * 1.25,
        lowerArmL: 0.4 + yank * 0.8,
        upperArmR: 1.25 - yank * 1.35,
        lowerArmR: 0.35 + yank * 0.8,
        upperLegL: -0.45,
        lowerLegL: -0.25,
        upperLegR: 0.52,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'gnyxSkillQ': {
      const lift = Math.sin(clamp(norm * 1.3, 0, 1) * Math.PI);
      return {
        hipY: -8 * lift,
        hipX: 0,
        torso: -0.12 * lift,
        head: -0.15,
        upperArmL: -2.25,
        lowerArmL: -0.35,
        upperArmR: 2.25,
        lowerArmR: 0.35,
        upperLegL: -0.28,
        lowerLegL: -0.18,
        upperLegR: 0.3,
        lowerLegR: -0.2,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLance1': {
      // Crisp horizontal Knight Lance thrust (coil back -> snap straight forward!)
      const thrust = norm < 0.3 ? -norm / 0.3 : Math.sin(clamp((norm - 0.3) / 0.55, 0, 1) * Math.PI);
      return {
        hipY: 4 + Math.max(0, thrust) * 3,
        hipX: thrust * 14,
        torso: 0.22 + thrust * 0.28,
        head: -0.1,
        upperArmL: -0.55 - thrust * 0.35,
        lowerArmL: 0.85,
        upperArmR: 0.55 + thrust * 0.95,
        lowerArmR: 0.95 - thrust * 0.88,
        upperLegL: -0.45,
        lowerLegL: -0.26,
        upperLegR: 0.55 + Math.max(0, thrust) * 0.16,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLance2': {
      // Sweeping wide horizontal Gunlance cleave
      const arc = Math.sin(norm * Math.PI);
      const swing = -0.8 + norm * 2.55;
      return {
        hipY: 5,
        hipX: 8 * arc,
        torso: 0.28 + arc * 0.16,
        head: -0.08,
        upperArmL: -0.65,
        lowerArmL: 0.72,
        upperArmR: swing,
        lowerArmR: 0.35,
        upperLegL: -0.48,
        lowerLegL: -0.28,
        upperLegR: 0.56,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLance3': {
      // Heavy Armor-Piercing Spiral Thrust!
      const wind = norm < 0.32 ? norm / 0.32 : 1;
      const lunge = norm < 0.32 ? 0 : Math.sin(clamp((norm - 0.32) / 0.52, 0, 1) * Math.PI);
      return {
        hipY: 6 - wind * 2 + lunge * 5,
        hipX: -10 * wind + lunge * 24,
        torso: 0.12 + lunge * 0.48,
        head: -0.14,
        upperArmL: -0.85,
        lowerArmL: 0.9,
        upperArmR: -0.25 * wind + lunge * 1.72,
        lowerArmR: 1.2 * wind - lunge * 1.12,
        upperLegL: -0.58,
        lowerLegL: -0.34,
        upperLegR: 0.68,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1 + lunge * 0.08,
        scaleY: 1 - lunge * 0.05,
      };
    }
    case 'juraenAirLance': {
      const snap = Math.sin(norm * Math.PI);
      return {
        hipY: -4,
        hipX: 10 * snap,
        torso: 0.34 + snap * 0.22,
        head: -0.1,
        upperArmL: -0.7,
        lowerArmL: 0.65,
        upperArmR: 1.15 + snap * 0.45,
        lowerArmR: 0.18,
        upperLegL: -0.55,
        lowerLegL: -0.52,
        upperLegR: 0.42,
        lowerLegR: -0.48,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenAirPlunge':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'juraenCannonShot': {
      // Crisp heavy-cannon recoil kickback!
      const recoil = Math.exp(-norm * 6.5) * Math.sin(clamp(norm * 4.5, 0, 1) * Math.PI);
      return {
        hipY: 6 + recoil * 3,
        hipX: -6 - recoil * 10,
        torso: 0.08 - recoil * 0.24,
        head: -0.04 + recoil * 0.12,
        upperArmL: 0.92 + recoil * 0.32,
        lowerArmL: 0.55 - recoil * 0.18,
        upperArmR: 0.52 + recoil * 0.36,
        lowerArmR: 1.0 - recoil * 0.22,
        upperLegL: -0.52,
        lowerLegL: -0.3,
        upperLegR: 0.58,
        lowerLegR: -0.36,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenAirCannon': {
      const recoil = Math.exp(-norm * 5.5);
      return {
        hipY: -4,
        hipX: -8 * recoil,
        torso: -0.12 - recoil * 0.18,
        head: 0.18,
        upperArmL: 0.62,
        lowerArmL: 0.55,
        upperArmR: 0.56,
        lowerArmR: 0.68,
        upperLegL: -0.48,
        lowerLegL: -0.46,
        upperLegR: 0.34,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenDagger1': {
      // Crisp close-quarters tactical dagger slash!
      const s = clamp(norm * 2.2, 0, 1);
      return {
        hipY: 5,
        hipX: 6 * s,
        torso: 0.24 * s,
        head: -0.06,
        upperArmL: -0.65,
        lowerArmL: 0.85,
        upperArmR: lerp(-0.5, 1.45, s),
        lowerArmR: lerp(0.95, 0.15, s),
        upperLegL: -0.42,
        lowerLegL: -0.26,
        upperLegR: 0.52,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenDagger2': {
      // Rising reverse-grip dagger cut!
      const s = clamp(norm * 2.1, 0, 1);
      return {
        hipY: 3 - s * 3,
        hipX: 8 * s,
        torso: lerp(0.32, -0.08, s),
        head: -0.08,
        upperArmL: -0.82,
        lowerArmL: 0.72,
        upperArmR: lerp(1.55, -0.85, s),
        lowerArmR: lerp(0.25, 0.55, s),
        upperLegL: -0.48,
        lowerLegL: -0.32,
        upperLegR: 0.56,
        lowerLegR: -0.26,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenAirDagger': {
      const s = clamp(norm * 2.2, 0, 1);
      return {
        hipY: -4,
        hipX: 4,
        torso: 0.22,
        head: 0.08,
        upperArmL: -0.95,
        lowerArmL: 0.65,
        upperArmR: lerp(-0.7, 1.55, s),
        lowerArmR: 0.22,
        upperLegL: -0.42,
        lowerLegL: -0.58,
        upperLegR: 0.36,
        lowerLegR: -0.52,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLeapAim': {
      // Coiled crouched launch stance aiming the ground pin with spear raised back!
      const breathe = Math.sin(animClock * 6) * 0.05;
      return {
        hipY: 13 + breathe * 6,
        hipX: -6,
        torso: 0.42,
        head: -0.24,
        upperArmL: 0.85,
        lowerArmL: 0.55,
        upperArmR: -1.15 + breathe,
        lowerArmR: 0.72,
        upperLegL: -0.68,
        lowerLegL: -0.58,
        upperLegR: 0.72,
        lowerLegR: -0.62,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLeapDive': {
      const wind = smoothstep(clamp(norm / 0.39, 0, 1));
      const sweep = smoothstep(clamp((norm - 0.39) / 0.46, 0, 1));
      return {
        hipY: -10 * wind + 18 * sweep,
        hipX: -6 * wind + 17 * sweep,
        torso: 0.12 - 0.52 * wind + 1.03 * sweep,
        head: -0.14 + 0.26 * sweep,
        upperArmL: 0.93 + 0.64 * wind - 0.96 * sweep,
        lowerArmL: 0.82 - 0.42 * sweep,
        upperArmR: 2.67 + 0.82 * wind - 3.00 * sweep,
        lowerArmR: 0.28 + 0.22 * wind - 0.46 * sweep,
        upperLegL: -0.48 - 0.25 * sweep,
        lowerLegL: -0.75 + 0.40 * sweep,
        upperLegR: 0.60 + 0.24 * wind - 0.18 * sweep,
        lowerLegR: -0.74 + 0.43 * sweep,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLeapLand': {
      const recover = smoothstep(norm);
      return {
        ...createNeutralPose(),
        hipY: lerp(11, 4, recover), hipX: lerp(12, 0, recover), torso: lerp(0.65, 0.18, recover),
        upperArmL: lerp(0.81, -0.42, recover), lowerArmL: 0.47,
        upperArmR: lerp(0.47, 0.92, recover), lowerArmR: lerp(0.04, 0.72, recover),
        upperLegL: -0.65, lowerLegL: -0.35, upperLegR: 0.65, lowerLegR: -0.40,
        bladeLenR: 0, bladeLenL: 0,
      };
    }
    case 'juraenAimQ': {
      // Olympic javelin-thrower precision stance — rear arm cocked far back, front arm sighting along radar!
      return {
        hipY: 9,
        hipX: -10,
        torso: -0.22,
        head: 0.14,
        upperArmL: 1.38,
        lowerArmL: 0.15,
        upperArmR: -1.42,
        lowerArmR: 0.85,
        upperLegL: -0.66,
        lowerLegL: -0.34,
        upperLegR: 0.68,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenThrowQ': {
      // Explosive full-body javelin hurl follow-through!
      const s = clamp(norm * 2.4, 0, 1);
      return {
        hipY: 7,
        hipX: lerp(-10, 18, s),
        torso: lerp(-0.22, 0.48, s),
        head: -0.1,
        upperArmL: lerp(1.38, -0.95, s),
        lowerArmL: 0.42,
        upperArmR: lerp(-1.42, 1.52, s),
        lowerArmR: lerp(0.85, 0.06, s),
        upperLegL: -0.68,
        lowerLegL: -0.32,
        upperLegR: 0.74,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenTransform': {
      // Mechanical wrist-snap transform spin (Lance <-> Cannon)!
      const snap = Math.sin(norm * Math.PI);
      return {
        hipY: 4 - snap * 3,
        hipX: 0,
        torso: 0.14 - snap * 0.12,
        head: -0.06,
        upperArmL: 0.55 + snap * 0.65,
        lowerArmL: 0.95 - snap * 0.35,
        upperArmR: 0.65 + snap * 0.72,
        lowerArmR: 1.15 - snap * 0.5,
        upperLegL: -0.4,
        lowerLegL: -0.24,
        upperLegR: 0.46,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillEBlast': {
      // Point-blank muzzle blast launching Juraen backward!
      const blast = Math.sin(clamp(norm * 1.4, 0, 1) * Math.PI);
      return {
        hipY: 2 - blast * 8,
        hipX: -14 * blast,
        torso: -0.28 * blast,
        head: 0.12,
        upperArmL: 1.08,
        lowerArmL: 0.42,
        upperArmR: 0.95,
        lowerArmR: 0.58,
        upperLegL: -0.62,
        lowerLegL: -0.48,
        upperLegR: 0.52,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillEHook': {
      // Lean sharply forward bracing hook-chain pull -> piercing thrust!
      const charge = clamp(norm * 1.5, 0, 1);
      return {
        hipY: 5,
        hipX: 16 * charge,
        torso: 0.48 * charge,
        head: -0.16,
        upperArmL: -0.78,
        lowerArmL: 0.62,
        upperArmR: 1.42,
        lowerArmR: 0.12,
        upperLegL: -0.64,
        lowerLegL: -0.38,
        upperLegR: 0.62,
        lowerLegR: -0.4,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillQ': {
      // Heavy planted siege stance firing Twin Cones & charging Light Lance!
      const recoil = Math.abs(Math.sin(norm * Math.PI * 3)) * 0.16;
      return {
        hipY: 9,
        hipX: -8 - recoil * 20,
        torso: 0.16 - recoil,
        head: -0.06,
        upperArmL: 1.05,
        lowerArmL: 0.45,
        upperArmR: 0.72,
        lowerArmR: 0.82,
        upperLegL: -0.64,
        lowerLegL: -0.36,
        upperLegR: 0.68,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillQDash': {
      // Horizontal meteor-spear dash posture slicing 12m!
      return {
        hipY: 10,
        hipX: 24,
        torso: 0.72,
        head: -0.26,
        upperArmL: -1.15,
        lowerArmL: 0.42,
        upperArmR: 1.55,
        lowerArmR: 0.05,
        upperLegL: -0.82,
        lowerLegL: -0.35,
        upperLegR: 0.56,
        lowerLegR: -0.58,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.14,
        scaleY: 0.9,
      };
    }
    case 'mujinkafuAtk1':
      return { ...sampleKeyframes(ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuAtk2':
      return { ...sampleKeyframes(ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuAtk3':
      return { ...sampleKeyframes(LUNGE_SLASH_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuDashSlash':
      return {
        hipY: 9,
        hipX: 22,
        torso: 0.66,
        head: -0.2,
        upperArmL: -0.95,
        lowerArmL: 0.65,
        upperArmR: -1.15 + norm * 2.8,
        lowerArmR: 0.25,
        upperLegL: -0.78,
        lowerLegL: -0.34,
        upperLegR: 0.58,
        lowerLegR: -0.52,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    case 'mujinkafuAirSlash':
      return { ...sampleKeyframes(AIR_ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuAirPlunge':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuSheathe':
    case 'mujinkafuUltSheathe': {
      // Iconic Iaido "CLICK" sheathe: right thumb slides invisible blade cleanly back into left-hip hollow scabbard!
      const click = Math.sin(clamp(norm * 1.4, 0, 1) * Math.PI);
      return {
        hipY: 6 + click * 2,
        hipX: -4,
        torso: 0.14 + click * 0.08,
        head: 0.12,
        upperArmL: -0.15,
        lowerArmL: 0.78,
        upperArmR: -0.35 + click * 0.18,
        lowerArmR: 1.18 - click * 0.22,
        upperLegL: -0.42,
        lowerLegL: -0.24,
        upperLegR: 0.48,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'mujinkafuVoidStep':
    case 'mujinkafuVoidReturn': {
      return {
        hipY: 8,
        hipX: 18,
        torso: 0.58,
        head: -0.18,
        upperArmL: -0.65,
        lowerArmL: 0.85,
        upperArmR: 1.35,
        lowerArmR: 0.15,
        upperLegL: -0.72,
        lowerLegL: -0.36,
        upperLegR: 0.56,
        lowerLegR: -0.48,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'mujinkafuUltDraw': {
      // Motionless Iaido draw stance during 2.2s Monochrome Freehand Drawing!
      return {
        hipY: 8,
        hipX: -6,
        torso: 0.26,
        head: 0.14,
        upperArmL: -0.1,
        lowerArmL: 0.82,
        upperArmR: -0.52,
        lowerArmR: 1.32,
        upperLegL: -0.52,
        lowerLegL: -0.3,
        upperLegR: 0.56,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'alkoneAttack1':
    case 'alkoneAirStab':
      return sampleKeyframes(ALKONE_ATK_1, norm);
    case 'alkoneAirPlunge':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenL: 0 };
    case 'alkoneAttack2':
      return sampleKeyframes(ALKONE_ATK_2, norm);
    case 'alkoneAttack3':
    case 'alkoneAttack4':
    case 'alkoneBlinkStrike':
    case 'alkoneUltDash':
      return sampleKeyframes(ALKONE_ATK_3, norm);
    case 'alkoneThrowE':
      return sampleKeyframes(ALKONE_THROW_E, norm);
    case 'alkoneEmpoweredStab':
      return sampleKeyframes(ALKONE_EMPOWERED_STAB, norm);
    case 'denraiShoot':
      return sampleKeyframes(DENRAI_SHOOT, norm);
    case 'denraiAirShoot':
      return sampleKeyframes(DENRAI_AIR_SHOOT, norm);
    case 'denraiTossCoin':
      return sampleKeyframes(DENRAI_TOSS_COIN, norm);
    case 'denraiHighNoon': {
      // Phase 1 (0..0.72): Farther backward gunslinger leap firing Dual Revolvers alternating Left & Right!
      if (norm < 0.72) {
        const alt = Math.sin(animClock * 42) * 0.16;
        return {
          hipY: -4,
          hipX: -6,
          torso: -0.26,
          head: 0.14,
          upperArmL: 1.28 + alt, // Left gun aimed forward!
          lowerArmL: 0.12,
          upperArmR: 1.38 - alt, // Right gun aimed forward!
          lowerArmR: 0.12,
          upperLegL: -0.52,
          lowerLegL: -0.72,
          upperLegR: 0.62,
          lowerLegR: -0.58,
          bladeLenR: 0,
          bladeLenL: 0,
        };
      }
      // Phase 2 (0.72..1.0): Stylish Backward Somersault (Lộn Ngược Về Sau) while holstering 1 gun!
      const flipT = clamp((norm - 0.72) / 0.28, 0, 1);
      const flipAngle = -flipT * Math.PI * 2; // Full clean 360° backward flip!
      const tuck = Math.sin(flipT * Math.PI);
      return {
        hipY: -6 * tuck,
        hipX: -4,
        torso: flipAngle,
        head: -0.15 * tuck,
        upperArmL: -0.25 - tuck * 0.4, // Left hand tucks 2nd revolver smoothly back into hip holster!
        lowerArmL: 1.1 + tuck * 0.4,
        upperArmR: 0.85,
        lowerArmR: 0.65,
        upperLegL: -0.45 - tuck * 0.65,
        lowerLegL: -0.45 - tuck * 0.85,
        upperLegR: 0.45 + tuck * 0.55,
        lowerLegR: -0.45 - tuck * 0.85,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'denraiReload': {
      const spin = Math.sin(norm * Math.PI * 2);
      return {
        hipY: 5, hipX: -3, torso: 0.12, head: 0.08,
        upperArmL: 0.55, lowerArmL: 1.25,
        upperArmR: 0.65 + spin * 0.18, lowerArmR: 1.35,
        upperLegL: -0.35, lowerLegL: -0.22,
        upperLegR: 0.45, lowerLegR: -0.28,
        bladeLenR: 0, bladeLenL: 0,
      };
    }
    case 'chindAttack1':
    case 'chindAirAttack':
      return sampleKeyframes(CHIND_ATK_1, norm);
    case 'chindAttack2':
      return sampleKeyframes(CHIND_ATK_2, norm);
    case 'chindAttack3':
      return sampleKeyframes(CHIND_ATK_3, norm);
    case 'chindAimE':
      return sampleKeyframes(CHIND_AIM_E, norm);
    case 'chindFireE':
      return sampleKeyframes(CHIND_FIRE_E, norm);
    case 'chindPetalSlash':
      return sampleKeyframes(CHIND_PETAL_SLASH, norm);
    case 'chindGrabThrow':
      return sampleKeyframes(CHIND_GRAB_THROW, norm);
    case 'aetherThrow':
    case 'aetherAirThrow': {
      const snap = Math.sin(clamp(norm * 1.4, 0, 1) * Math.PI);
      return {
        hipY: 2,
        hipX: snap * 8,
        torso: 0.14 + snap * 0.24,
        head: -0.06,
        upperArmL: -0.45 + snap * 1.85,
        lowerArmL: 0.45 - snap * 0.25,
        upperArmR: 0.35 - snap * 0.25,
        lowerArmR: 0.55,
        upperLegL: -0.35,
        lowerLegL: -0.22,
        upperLegR: 0.48,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'aetherBeamE': {
      const hum = Math.sin(animClock * 24) * 0.04;
      return {
        hipY: 4,
        hipX: -4,
        torso: 0.16 + hum,
        head: -0.08,
        upperArmL: 0.95,
        lowerArmL: 0.35,
        upperArmR: 1.28 + hum,
        lowerArmR: 0.14,
        upperLegL: -0.46,
        lowerLegL: -0.28,
        upperLegR: 0.56,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'aetherStormQ': {
      // Phase 1 (0..0.38): Raise staff overhead; Phase 2 (0.38..1.0): SLAM staff straight into ground!
      if (norm < 0.36) {
        const lift = smoothstep(norm / 0.36);
        return {
          hipY: 2 - lift * 6,
          hipX: 0,
          torso: -0.1 * lift,
          head: -0.22 * lift,
          upperArmL: 0.6 + lift * 1.7,
          lowerArmL: 0.35,
          upperArmR: 0.7 + lift * 1.9,
          lowerArmR: 0.2,
          upperLegL: -0.32,
          lowerLegL: -0.2,
          upperLegR: 0.38,
          lowerLegR: -0.22,
          bladeLenR: 0,
          bladeLenL: 0,
        };
      }
      return {
        hipY: 9,
        hipX: 4,
        torso: 0.24,
        head: -0.1,
        upperArmL: 0.45,
        lowerArmL: 0.6,
        upperArmR: 0.68,
        lowerArmR: 0.15,
        upperLegL: -0.5,
        lowerLegL: -0.3,
        upperLegR: 0.54,
        lowerLegR: -0.36,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'impaled': {
      // Dramatic skewered-through-chest pose from ChinD 20m Fire Chain-Spear!
      const shudder = Math.sin(animClock * 38) * 0.08;
      return {
        hipY: -8,
        hipX: -14,
        torso: -0.68 + shudder,
        head: -0.45,
        upperArmL: 1.15,
        lowerArmL: 0.25,
        upperArmR: 1.35,
        lowerArmR: 0.2,
        upperLegL: -0.15,
        lowerLegL: -0.65,
        upperLegR: 0.45,
        lowerLegR: -0.55,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 0.94,
        scaleY: 1.08,
      };
    }
    case 'grabbed':
    case 'thrown': {
      const spin = Math.sin(animClock * 16) * 0.4;
      return {
        hipY: 0,
        hipX: 0,
        torso: -1.15 + spin,
        head: -0.2,
        upperArmL: 1.4,
        lowerArmL: 0.4,
        upperArmR: 1.7,
        lowerArmR: 0.35,
        upperLegL: 0.45,
        lowerLegL: -0.75,
        upperLegR: 0.85,
        lowerLegR: -0.65,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'stunned': {
      const wobble = Math.sin(animClock * 9.5);
      return {
        hipY: 12,
        hipX: -4 + wobble * 3,
        torso: 0.38 + wobble * 0.08,
        head: 0.36 + wobble * 0.14,
        upperArmL: 0.15 + wobble * 0.1,
        lowerArmL: 0.22,
        upperArmR: 0.28 - wobble * 0.1,
        lowerArmR: 0.22,
        upperLegL: -0.36,
        lowerLegL: -0.42,
        upperLegR: 0.4,
        lowerLegR: -0.46,
        bladeLenR: 0.5,
        bladeAngleR: 0.6,
        bladeLenL: 0,
        scaleX: 1,
        scaleY: 0.98,
      };
    }
    case 'hit':
      return sampleKeyframes(HIT_FRAMES, norm);
    case 'knockback': {
      const spin = clamp(stateTime * 2.4, 0, 1);
      return {
        hipY: 4,
        hipX: -12,
        torso: -0.85 - spin * 0.55,
        head: -0.35,
        upperArmL: 1.1,
        lowerArmL: 0.35,
        upperArmR: 1.5,
        lowerArmR: 0.4,
        upperLegL: 0.55,
        lowerLegL: -0.55,
        upperLegR: 1.05,
        lowerLegR: -0.45,
        bladeLenR: 0.9,
        bladeAngleR: 0.4,
        bladeLenL: 0.9,
        bladeAngleL: -2.1,
        scaleX: 1.06,
        scaleY: 0.95,
      };
    }
    case 'getup':
      return sampleKeyframes(GETUP_FRAMES, norm);
    default:
      return createNeutralPose();
  }
}

/** Adds organic secondary motion (velocity lean, counter-head balance, landing squash & stretch) so stickmen move fluidly instead of robotically! */
export function applyOrganicMotion(
  pose: BonePose,
  vx: number,
  vy: number,
  landSquash: number,
  facing: 1 | -1
): BonePose {
  const forwardVel = clamp((vx * facing) / 520, -1, 1);
  const sq = clamp(landSquash, 0, 1);
  const airStretch = clamp(Math.abs(vy) / 1450, 0, 0.08);
  return {
    ...pose,
    hipY: pose.hipY + sq * 9.5,
    torso: pose.torso + forwardVel * 0.1 + sq * 0.08,
    head: pose.head - forwardVel * 0.06 - sq * 0.06,
    upperLegL: pose.upperLegL - sq * 0.22,
    lowerLegL: pose.lowerLegL - sq * 0.36,
    upperLegR: pose.upperLegR + sq * 0.22,
    lowerLegR: pose.lowerLegR - sq * 0.36,
    scaleX: (pose.scaleX ?? 1) * (1 + sq * 0.14 - airStretch * 0.55),
    scaleY: (pose.scaleY ?? 1) * (1 - sq * 0.13 + airStretch * 0.75),
  };
}

export function computeSkeleton(
  x: number,
  y: number,
  facing: 1 | -1,
  pose: BonePose,
  scale = 1,
  options?: {
    hasDualKatanas?: boolean;
    hasSingleDagger?: boolean;
    hasLongsword?: boolean;
    hasSingleKatana?: boolean;
    bladeLengthMult?: number;
    bladeCurvature?: number;
  }
): SkeletonJoints {
  const sx = (pose.scaleX ?? 1) * scale;
  const sy = (pose.scaleY ?? 1) * scale;
  const dual = options?.hasDualKatanas ?? false;
  const singleDagger = options?.hasSingleDagger ?? false;
  const longsword = options?.hasLongsword ?? false;
  const singleKatana = options?.hasSingleKatana ?? false;
  const lenMult = options?.bladeLengthMult ?? 1;
  const curve = (options?.bladeCurvature ?? 7.5) * scale;

  const hip = {
    x: x + pose.hipX * facing * sx,
    y: y - RIG_DIMS.baseHipHeight * sy + pose.hipY * sy,
  };

  const torsoDx = Math.sin(pose.torso) * facing;
  const torsoDy = -Math.cos(pose.torso);

  const chest = {
    x: hip.x + torsoDx * RIG_DIMS.torsoLen * 0.82 * sx,
    y: hip.y + torsoDy * RIG_DIMS.torsoLen * 0.82 * sy,
  };
  const neck = {
    x: hip.x + torsoDx * RIG_DIMS.torsoLen * sx,
    y: hip.y + torsoDy * RIG_DIMS.torsoLen * sy,
  };

  const headAngle = pose.torso + pose.head;
  const head = {
    x: neck.x + Math.sin(headAngle) * facing * (RIG_DIMS.neckLen + RIG_DIMS.headRadius * 0.85) * sx,
    y: neck.y - Math.cos(headAngle) * (RIG_DIMS.neckLen + RIG_DIMS.headRadius * 0.85) * sy,
  };

  const shoulderL = { x: chest.x - 2.6 * facing * sx, y: chest.y + 1 * sy };
  const shoulderR = { x: chest.x + 2.6 * facing * sx, y: chest.y + 1 * sy };

  const limbEnd = (origin: { x: number; y: number }, angle: number, len: number) => ({
    x: origin.x + Math.sin(angle) * facing * len * sx,
    y: origin.y + Math.cos(angle) * len * sy,
  });

  const elbowL = limbEnd(shoulderL, pose.upperArmL, RIG_DIMS.upperArmLen);
  const handL = limbEnd(elbowL, pose.upperArmL + pose.lowerArmL, RIG_DIMS.lowerArmLen);

  const elbowR = limbEnd(shoulderR, pose.upperArmR, RIG_DIMS.upperArmLen);
  const handR = limbEnd(elbowR, pose.upperArmR + pose.lowerArmR, RIG_DIMS.lowerArmLen);

  const kneeL = limbEnd(hip, pose.upperLegL, RIG_DIMS.upperLegLen);
  const footL = limbEnd(kneeL, pose.upperLegL + pose.lowerLegL, RIG_DIMS.lowerLegLen);

  const kneeR = limbEnd(hip, pose.upperLegR, RIG_DIMS.upperLegLen);
  const footR = limbEnd(kneeR, pose.upperLegR + pose.lowerLegR, RIG_DIMS.lowerLegLen);

  // Compute curved katana geometry for a hand
  const buildKatana = (
    hand: { x: number; y: number },
    dirAngle: number,
    poseLen: number,
    bendDir: number
  ) => {
    const visible = poseLen > 0.1;
    const totalLen = RIG_DIMS.bladeBaseLen * poseLen * lenMult;
    const dx = Math.sin(dirAngle) * facing;
    const dy = Math.cos(dirAngle);
    const tip = {
      x: hand.x + dx * totalLen * scale,
      y: hand.y + dy * totalLen * scale,
    };
    const hilt = {
      x: hand.x - dx * RIG_DIMS.hiltLen * scale,
      y: hand.y - dy * RIG_DIMS.hiltLen * scale,
    };
    // Perpendicular vector for katana curvature (sori)
    const nx = -dy * bendDir * facing;
    const ny = dx * bendDir * facing;
    const mid = {
      x: (hand.x + tip.x) * 0.5 + nx * curve,
      y: (hand.y + tip.y) * 0.5 + ny * curve,
    };
    return { tip, mid, hilt, visible };
  };

  const hasRightBlade = dual || singleDagger || longsword || singleKatana;
  const rawLenR = hasRightBlade ? pose.bladeLenR ?? 1 : 0;
  const rawLenL = dual ? pose.bladeLenL ?? 0.96 : 0;

  const katanaR = buildKatana(
    handR,
    pose.upperArmR + pose.lowerArmR + (pose.bladeAngleR ?? 0.25),
    rawLenR,
    1
  );
  const katanaL = buildKatana(
    handL,
    pose.upperArmL + pose.lowerArmL + (pose.bladeAngleL ?? -2.3),
    rawLenL,
    -1
  );

  return {
    hip,
    chest,
    neck,
    head,
    shoulderL,
    elbowL,
    handL,
    shoulderR,
    elbowR,
    handR,
    kneeL,
    footL,
    kneeR,
    footR,
    bladeTipR: katanaR.tip,
    bladeMidR: katanaR.mid,
    bladeHiltR: katanaR.hilt,
    bladeVisibleR: katanaR.visible,
    bladeTipL: katanaL.tip,
    bladeMidL: katanaL.mid,
    bladeHiltL: katanaL.hilt,
    bladeVisibleL: katanaL.visible,
  };
}
