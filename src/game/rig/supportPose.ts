import type { BonePose, FighterState } from '../types';

export type SupportHeroId = 'pilera' | 'mscapetank' | 'lortencha';

export function isSupportStance(id: string): id is SupportHeroId {
  return id === 'pilera' || id === 'mscapetank' || id === 'lortencha';
}

export function supportPose(
  hero: SupportHeroId,
  state: FighterState,
  progress: number,
  clock: number,
  pose: BonePose,
  tankMode = false
): BonePose | undefined {
  const moving = state === 'walk' || state === 'run';
  const isOwnAttack =
    state.startsWith('pilera') ||
    state.startsWith('mscapetank') ||
    state.startsWith('lortencha');

  if (!isOwnAttack && state !== 'idle' && !moving && state !== 'jump' && state !== 'fall') {
    return undefined;
  }

  const breath = Math.sin(clock * 3.1);
  const step = moving ? Math.sin(clock * (state === 'run' ? 14 : 9)) : 0;
  const strike = isOwnAttack ? Math.sin(Math.min(1, progress) * Math.PI) : 0;
  const wind = isOwnAttack && progress < 0.32 ? progress / 0.32 : 0;
  const air = state === 'jump' || state === 'fall' || state.includes('Air');

  pose.bladeLenL = 0;
  pose.bladeLenR = 0;
  pose.scaleX = 1;
  pose.scaleY = 1;

  if (hero === 'pilera') {
    const hover = Math.sin(clock * 2.8);
    pose.hipY = -3 + hover * 2.6 - Math.abs(step) * 2;
    pose.hipX = strike * 4 - wind * 3;
    pose.torso = 0.04 + hover * 0.02 + (moving ? 0.14 : 0) + strike * 0.12;
    pose.head = -pose.torso * 0.65;
    pose.upperLegL = air ? -0.42 : -0.18 - step * 0.45;
    pose.lowerLegL = air ? -0.35 : -0.16 - Math.max(0, step) * 0.48;
    pose.upperLegR = air ? 0.48 : 0.24 + step * 0.45;
    pose.lowerLegR = air ? -0.42 : -0.22 + Math.min(0, step) * 0.48;

    if (state === 'pileraObeliskQ') {
      pose.hipY = -10 - strike * 5;
      pose.torso = -0.1 - strike * 0.08;
      pose.upperArmL = -1.15 - strike * 0.35;
      pose.lowerArmL = 0.45;
      pose.upperArmR = 1.45 + strike * 0.3;
      pose.lowerArmR = 0.35;
    } else if (state === 'pileraPylonE') {
      pose.hipY = 2 + strike * 5;
      pose.torso = 0.22 * strike;
      pose.upperArmL = -0.35 + strike * 0.7;
      pose.lowerArmL = 0.85;
      pose.upperArmR = 0.95 - strike * 0.55;
      pose.lowerArmR = 0.65 + strike * 0.45;
    } else if (isOwnAttack) {
      const cast3 = state === 'pileraCast3';
      pose.upperArmL = -0.25 + strike * 0.8;
      pose.lowerArmL = 0.9 - strike * 0.3;
      pose.upperArmR = 0.48 + strike * (cast3 ? 1.15 : 0.82) - wind * 0.4;
      pose.lowerArmR = 0.82 - strike * 0.52;
    } else {
      pose.upperArmL = -0.24 + hover * 0.05;
      pose.lowerArmL = 0.78 - hover * 0.06;
      pose.upperArmR = 0.52 - hover * 0.04;
      pose.lowerArmR = 0.58 + hover * 0.05;
    }
    return pose;
  }

  if (hero === 'mscapetank') {
    const inTank = tankMode || state === 'mscapetankCannon' || state === 'mscapetankTransformQ';
    if (inTank) {
      // Relaxed, breathing seated pilot inside the open-hatch low-profile Siege Tank
      const pNorm = Math.min(1, progress);
      const kick = state === 'mscapetankCannon' ? Math.sin(pNorm * Math.PI) * (1 - pNorm * 0.45) : 0;
      pose.hipY = 14 + breath * 0.9 + kick * 1.4;
      pose.hipX = -kick * 5.2;
      pose.torso = 0.03 + breath * 0.018 - kick * 0.16;
      pose.head = -pose.torso * 0.6 + kick * 0.05;
      pose.upperLegL = -0.46;
      pose.lowerLegL = -0.42;
      pose.upperLegR = 0.46;
      pose.lowerLegR = -0.42;
      pose.upperArmL = 0.34 + breath * 0.025;
      pose.lowerArmL = 0.88;
      pose.upperArmR = 0.48 - kick * 0.18;
      pose.lowerArmR = 0.7 + kick * 0.14;
      pose.scaleX = 0.92;
      pose.scaleY = 0.92;
      return pose;
    }

    // Agile Armored Commander with fluid 60 FPS stride weight shift, counter-twist & crisp pistol recoil
    const phase = clock * (state === 'run' ? 11.8 : 8.2);
    const sSin = moving ? Math.sin(phase) : 0;
    const sCos = moving ? Math.cos(phase) : 0;
    const doubleBob = moving ? Math.abs(sSin) : 0;
    const snapRecoil = isOwnAttack
      ? Math.pow(Math.max(0, 1 - progress * 1.35), 2) * (state === 'mscapetankHit3' ? 1.35 : 1.0)
      : 0;
    const hipShift = moving ? sSin * 2.4 : 0;

    pose.hipY = 2.4 + breath * 1.25 - doubleBob * 3.8 + (air ? -2.0 : 0);
    pose.hipX = hipShift - snapRecoil * 3.2;
    pose.torso = 0.06 + breath * 0.018 + (moving ? 0.19 + sCos * 0.045 : 0) - snapRecoil * 0.085;
    // Subtle counter-stabilized head tracks horizon like a real sprinter/marksman
    pose.head = -pose.torso * 0.68 + (moving ? -sCos * 0.025 : breath * -0.01);

    // Asymmetric knee drive & ankle lift for human-like gait
    pose.upperLegL = air ? -0.56 : -0.18 - sSin * 0.64;
    pose.lowerLegL = air ? -0.44 : -0.14 - Math.max(0, -sCos) * 0.62 - Math.max(0, sSin) * 0.25;
    pose.upperLegR = air ? 0.66 : 0.22 + sSin * 0.64;
    pose.lowerLegR = air ? -0.64 : -0.18 - Math.max(0, sCos) * 0.62 - Math.max(0, -sSin) * 0.25;

    if (state === 'mscapetankWallE') {
      const deploy = Math.sin(Math.min(1, progress) * Math.PI);
      pose.hipY = 4.2 - deploy * 1.8;
      pose.torso = 0.04 + deploy * 0.09;
      pose.head = -pose.torso * 0.55;
      pose.upperArmL = 0.95 + deploy * 0.3;
      pose.lowerArmL = 0.45 - deploy * 0.16;
      pose.upperArmR = 0.85 + deploy * 0.2;
      pose.lowerArmR = 0.5 - deploy * 0.14;
    } else if (isOwnAttack) {
      const kick = state === 'mscapetankHit3' ? 0.3 : 0.17;
      // Off-hand braces forward smoothly while firing hand absorbs muzzle kick
      pose.upperArmL = -0.14 + snapRecoil * 0.18 + (moving ? sSin * 0.18 : 0);
      pose.lowerArmL = 0.88 - snapRecoil * 0.12;
      pose.upperArmR = 1.42 - snapRecoil * kick;
      pose.lowerArmR = 0.16 + snapRecoil * (kick * 0.85);
    } else {
      // Natural shoulder counter-swing while sprinting with tactical sidearm ready
      pose.upperArmL = -0.22 + breath * 0.04 + (moving ? sSin * 0.44 : 0);
      pose.lowerArmL = 0.78 - (moving ? Math.abs(sSin) * 0.14 : 0);
      pose.upperArmR = 1.06 - breath * 0.03 - (moving ? sSin * 0.22 : 0);
      pose.lowerArmR = 0.44 + (moving ? sCos * 0.08 : 0);
    }
    return pose;
  }

  // Lortencha: Soul-Lantern Tactician
  const sway = Math.sin(clock * 2.6);
  pose.hipY = 1 + sway * 1.4 - Math.abs(step) * 2.2;
  pose.hipX = strike * 6 - wind * 4;
  pose.torso = 0.06 + sway * 0.02 + (moving ? 0.16 : 0) + strike * 0.2;
  pose.head = -pose.torso * 0.7;
  pose.upperLegL = air ? -0.48 : -0.24 - step * 0.54;
  pose.lowerLegL = air ? -0.36 : -0.18 - Math.max(0, step) * 0.58;
  pose.upperLegR = air ? 0.65 : 0.34 + step * 0.54;
  pose.lowerLegR = air ? -0.54 : -0.24 + Math.min(0, step) * 0.58;

  if (state === 'lortenchaLanternQ') {
    pose.hipY = -5 - strike * 4;
    pose.torso = -0.12;
    pose.upperArmL = -0.95 - strike * 0.3;
    pose.lowerArmL = 0.62;
    pose.upperArmR = 1.42 + strike * 0.28;
    pose.lowerArmR = 0.36;
  } else if (state === 'lortenchaTideE') {
    pose.torso = 0.16 + strike * 0.12;
    pose.upperArmL = 0.65 + strike * 0.65;
    pose.lowerArmL = 0.45;
    pose.upperArmR = 0.82 + strike * 0.55;
    pose.lowerArmR = 0.42;
  } else if (isOwnAttack) {
    const heavySwing = state === 'lortenchaSwing3';
    pose.upperArmL = -0.38 + strike * 0.9;
    pose.lowerArmL = 0.92;
    pose.upperArmR = 0.32 + strike * (heavySwing ? 1.48 : 1.05) - wind * 0.78;
    pose.lowerArmR = 1.12 - strike * 0.78 + wind * 0.35;
  } else {
    pose.upperArmL = -0.28 + sway * 0.05;
    pose.lowerArmL = 0.84 - sway * 0.05;
    pose.upperArmR = 0.58 + sway * 0.06;
    pose.lowerArmR = 0.62 - sway * 0.04;
  }
  return pose;
}
