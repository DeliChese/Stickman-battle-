import { createNeutralPose, type Keyframe } from './poseMath';
export type { Keyframe };

// --- Dual-Katana Weighted Combat Keyframes ---

// HIT 1: Deliberate Right-Hand Diagonal Draw-Slash (Left blade poised low-back)
export const ATTACK_1_FRAMES: Keyframe[] = [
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
export const ATTACK_2_FRAMES: Keyframe[] = [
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
export const SPIN_SLASH_FRAMES: Keyframe[] = [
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
export const LUNGE_SLASH_FRAMES: Keyframe[] = [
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
export const ATTACK_5_FRAMES: Keyframe[] = [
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
export const AIR_ATTACK_1_FRAMES: Keyframe[] = [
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
export const AIR_ATTACK_2_FRAMES: Keyframe[] = [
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
export const SKILL_E_FRAMES: Keyframe[] = [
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
export const AIR_SKILL_E_FRAMES: Keyframe[] = [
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
export const SKILL_Q_FRAMES: Keyframe[] = [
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

export const ALKONE_ATK_1: Keyframe[] = [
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

export const ALKONE_ATK_2: Keyframe[] = [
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

export const ALKONE_ATK_3: Keyframe[] = [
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

export const ALKONE_THROW_E: Keyframe[] = [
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

export const ALKONE_EMPOWERED_STAB: Keyframe[] = [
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

export const DENRAI_SHOOT: Keyframe[] = [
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

export const DENRAI_AIR_SHOOT: Keyframe[] = [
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

export const DENRAI_TOSS_COIN: Keyframe[] = [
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

export const DENRAI_HIGH_NOON: Keyframe[] = [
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

export const CHIND_ATK_1: Keyframe[] = [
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

export const CHIND_ATK_2: Keyframe[] = [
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

export const CHIND_ATK_3: Keyframe[] = [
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

export const CHIND_AIM_E: Keyframe[] = [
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

export const CHIND_FIRE_E: Keyframe[] = [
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

export const CHIND_PETAL_SLASH: Keyframe[] = [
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

export const CHIND_GRAB_THROW: Keyframe[] = [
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

export const HIT_FRAMES: Keyframe[] = [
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

export const GETUP_FRAMES: Keyframe[] = [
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

export const DEATH_FRAMES: Keyframe[] = [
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

// Cinematic 5-beat Samurai kneel-and-forward-collapse defeat animation
export const DEATH_KNEEL_FRAMES: Keyframe[] = [
  {
    t: 0.0,
    pose: {
      hipY: 6, hipX: -8, torso: -0.28, head: -0.35,
      upperArmL: -0.65, lowerArmL: 0.55,
      upperArmR: 0.45, lowerArmR: 1.55,
      upperLegL: -0.42, lowerLegL: -0.32,
      upperLegR: 0.48, lowerLegR: -0.36,
      bladeLenR: 0.85, bladeAngleR: 0.4,
      bladeLenL: 0.5, bladeAngleL: -1.8,
    },
  },
  {
    t: 0.26,
    pose: {
      hipY: 22, hipX: -4, torso: 0.46, head: 0.42,
      upperArmL: 0.58, lowerArmL: 1.48,
      upperArmR: 0.32, lowerArmR: 0.22,
      upperLegL: -0.35, lowerLegL: -1.45,
      upperLegR: 0.88, lowerLegR: -1.42,
      bladeLenR: 0.55, bladeAngleR: 0.15,
      bladeLenL: 0, bladeAngleL: 0,
      scaleX: 1.05, scaleY: 0.95,
    },
  },
  {
    t: 0.52,
    pose: {
      hipY: 25, hipX: -2, torso: 0.68, head: 0.58,
      upperArmL: 0.48, lowerArmL: 1.28,
      upperArmR: 0.45, lowerArmR: 0.32,
      upperLegL: -0.45, lowerLegL: -1.42,
      upperLegR: 0.78, lowerLegR: -1.38,
      bladeLenR: 0.2, bladeAngleR: 0.1,
      bladeLenL: 0, bladeAngleL: 0,
    },
  },
  {
    t: 0.78,
    pose: {
      hipY: 36, hipX: 6, torso: 1.24, head: 0.25,
      upperArmL: 0.85, lowerArmL: 0.45,
      upperArmR: 1.15, lowerArmR: 0.35,
      upperLegL: -1.15, lowerLegL: -0.55,
      upperLegR: -0.92, lowerLegR: -0.68,
      bladeLenR: 0, bladeAngleR: 0,
      bladeLenL: 0, bladeAngleL: 0,
    },
  },
  {
    t: 1.0,
    pose: {
      hipY: 42, hipX: 12, torso: 1.54, head: 0.08,
      upperArmL: 1.32, lowerArmL: 0.32,
      upperArmR: 1.62, lowerArmR: 0.24,
      upperLegL: -1.46, lowerLegL: -0.14,
      upperLegR: -1.34, lowerLegR: -0.22,
      bladeLenR: 0, bladeAngleR: 0,
      bladeLenL: 0, bladeAngleL: 0,
    },
  },
];
