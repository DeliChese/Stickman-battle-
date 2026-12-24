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
      // Heavy low-slung Siege Tank hull posture
      const recoil = state === 'mscapetankCannon' ? strike * 0.35 : 0;
      pose.hipY = 12 + breath * 0.8;
      pose.hipX = -recoil * 16;
      pose.torso = 0.06 - recoil * 0.32;
      pose.head = -0.04;
      pose.upperLegL = -0.52;
      pose.lowerLegL = -0.45;
      pose.upperLegR = 0.58;
      pose.lowerLegR = -0.48;
      pose.upperArmL = 0.45 - recoil * 0.3;
      pose.lowerArmL = 0.95;
      pose.upperArmR = 0.78 - recoil * 0.45;
      pose.lowerArmR = 0.48 + recoil * 0.3;
      pose.scaleX = 1.12;
      pose.scaleY = 0.96;
      return pose;
    }

    // Upright Hex-Cape Vanguard posture
    pose.hipY = 3 + breath * 1.1 - Math.abs(step) * 2.5;
    pose.hipX = strike * 7 - wind * 4;
    pose.torso = 0.1 + (moving ? 0.18 : 0) + strike * 0.24 - wind * 0.18;
    pose.head = -pose.torso * 0.6;
    pose.upperLegL = air ? -0.55 : -0.34 - step * 0.58;
    pose.lowerLegL = air ? -0.4 : -0.22 - Math.max(0, step) * 0.62;
    pose.upperLegR = air ? 0.72 : 0.42 + step * 0.58;
    pose.lowerLegR = air ? -0.65 : -0.28 + Math.min(0, step) * 0.62;

    if (state === 'mscapetankWallE') {
      pose.hipY = 6;
      pose.torso = 0.06;
      pose.upperArmL = 1.05;
      pose.lowerArmL = 0.42;
      pose.upperArmR = 0.85;
      pose.lowerArmR = 0.65;
    } else if (isOwnAttack) {
      const slam = state === 'mscapetankHit3';
      pose.upperArmL = -0.45 + strike * 0.85;
      pose.lowerArmL = 0.95;
      pose.upperArmR = 0.35 + strike * (slam ? 1.55 : 1.12) - wind * 0.85;
      pose.lowerArmR = 1.18 - strike * 0.88 + wind * 0.4;
    } else {
      pose.upperArmL = -0.34 + breath * 0.04;
      pose.lowerArmL = 0.78;
      pose.upperArmR = 0.42 - breath * 0.04;
      pose.lowerArmR = 0.74;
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
