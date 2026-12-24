import { isLegendaryRescueHeroId } from './features/rescueMode';
import { BonePose, CharacterId, DeathStyle, DodgeStyle, EnemyArchetype, FighterState, SkeletonJoints } from './types';
import { evaluateNewHeroActionPose } from './rig/newHeroPoses';
import { evaluateEnemyActionPose, evaluateEnemyIdleOrMovePose } from './rig/enemyPoses';
import { signaturePose } from './rig/signaturePose';
import { isSupportStance, supportPose } from './rig/supportPose';
import { isSonLam } from './heroes/sonLamAttacks';
import { sonLamPose } from './render/sonLamVisuals';
import { DEATH_FRAMES, DEATH_KNEEL_FRAMES } from './rig/keyframes';
import { clamp, createNeutralPose, lerpPose, sampleKeyframes, type Keyframe } from './rig/poseMath';
import { evaluateStanceBasePose } from './rig/stanceBasePoses';
import { evaluateClassicHeroPose } from './rig/classicHeroPoses';
import { evaluateJuraenMujinkafuPose } from './rig/juraenMujinkafuPoses';

export type { Keyframe };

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


export { createNeutralPose, lerpPose, sampleKeyframes };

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
  deathStyle: DeathStyle = 'classic',
  mutantForm?: 'cocoon' | 'predator',
): BonePose {
  const norm = stateDuration > 0 ? clamp(stateTime / stateDuration, 0, 1) : 0;

  if (state === 'death') {
    return sampleKeyframes(deathStyle === 'kneel_collapse' ? DEATH_KNEEL_FRAMES : DEATH_FRAMES, norm);
  }

  const rangedShot = state === 'attack1' && (stance === 'onukatome' || stance === 'mogolle');
  if ((state === 'idle' || state === 'skillE' || state === 'skillQ' || rangedShot) && isLegendaryRescueHeroId(stance)) {
    const breathe = Math.sin(animClock * 3.2);
    const cast = state === 'idle' ? 0 : Math.sin(Math.PI * norm);
    const ult = state === 'skillQ' ? cast : 0;
    const pose = createNeutralPose();
    pose.hipY += breathe * 1.3;
    pose.bladeLenL = pose.bladeLenR = 0;
    switch (stance) {
      case 'ruanguang':
        return { ...pose, torso: 0.04 + cast * 0.18, upperLegL: -0.45, upperLegR: 0.62,
          upperArmR: 0.34 + 1.6*ult, lowerArmR: 2.04 + breathe * 0.04 - cast * 1.2, upperArmL: -0.7 - 0.9*ult };
      case 'onukatome':
        return { ...pose, torso: -0.02, upperArmR: 1.12 + cast * 0.26 + ult*0.9, lowerArmR: 0.54,
          upperArmL: -0.12 - cast * 0.94, lowerArmL: 2.65 + cast * 0.38 };
      case 'shurunji':
        return { ...pose, torso: 0.45 - cast * 0.27, head: -0.32, hipY: 8 + breathe,
          upperLegL: -0.55, upperLegR: 0.92, lowerLegR: -0.91,
          upperArmL: -1.5 - ult*0.8, lowerArmL: -0.22, upperArmR: 0.35 + cast + ult*0.47, lowerArmR: 0.56 };
      case 'mogolle':
        return { ...pose, hipY: -4 + breathe * 2 - ult*8, torso: -0.08, lowerLegL: -0.65, upperLegR: 0.58,
          lowerLegR: -0.88, upperArmL: -1.04 - ult*0.7, lowerArmL: -1.3 + ult*0.6,
          upperArmR: 0.85 + cast * 0.5 + ult*0.65, lowerArmR: 1.22 + breathe * 0.06 };
    }
  }

  const newHeroAction = evaluateNewHeroActionPose(state, norm, animClock);
  if (newHeroAction) return newHeroAction;

  const enemyAction = evaluateEnemyActionPose(state, norm, animClock);
  if (enemyAction) return enemyAction;

  if (enemyArchetype && enemyArchetype !== 'duelist') {
    const enemyIdleOrMove = evaluateEnemyIdleOrMovePose(enemyArchetype, state, animClock, mutantForm);
    if (enemyIdleOrMove) return enemyIdleOrMove;
  }
  if (stance === 'centone' || stance === 'boeshoko') {
    const pose = signaturePose(stance, state, norm, animClock, createNeutralPose());
    if (pose) return pose;
  }
  if (isSupportStance(stance)) {
    const pose = supportPose(stance, state, norm, animClock, createNeutralPose(), juraenCannonForm);
    if (pose) return pose;
  }
  if (isSonLam(stance)) {
    const forestPose = sonLamPose(stance, state, norm, animClock, createNeutralPose(), RIG_DIMS.upperArmLen);
    if (forestPose) return forestPose;
  }

  const basePose = evaluateStanceBasePose(state, stateTime, norm, animClock, vy, stance, chindSwordDrawn, juraenCannonForm, dodgeDir, dodgeStyle);
  if (basePose) return basePose;

  const classicPose = evaluateClassicHeroPose(state, norm, animClock);
  if (classicPose) return classicPose;

  const jmPose = evaluateJuraenMujinkafuPose(state, norm, animClock);
  if (jmPose) return jmPose;

  return createNeutralPose();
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
