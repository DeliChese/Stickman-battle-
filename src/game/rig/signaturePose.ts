import type { BonePose, FighterState } from '../types';
import type { AttackSpec } from '../attacks';
import { CENTONE_ATTACKS } from '../heroes/centone';
import { BOESHOKO_ATTACKS } from '../heroes/boeshoko';

const attacks: Record<string, AttackSpec> = { ...CENTONE_ATTACKS, ...BOESHOKO_ATTACKS };

export function signatureTiming(state: FighterState, progress: number) {
  const spec = attacks[state];
  if (!spec) return;
  const time = progress * spec.duration;
  const wind = Math.min(1, time / spec.activeStart);
  const release = Math.min(1, Math.max(0, (time - spec.activeEnd) / (spec.duration - spec.activeEnd)));
  const strike = Math.sin(Math.max(0, wind - 0.62) / 0.38 * Math.PI / 2) * (1 - release ** 2);
  return { spec, wind, strike, release, active: wind >= 1 };
}

export function signaturePose(
  hero: 'centone' | 'boeshoko', state: FighterState, progress: number, clock: number, pose: BonePose
): BonePose | undefined {
  const motion = signatureTiming(state, progress);
  const moving = state === 'walk' || state === 'run';
  if (!motion && state !== 'idle' && !moving) return;
  const breath = Math.sin(clock * 3.3);
  const strike = motion?.strike ?? 0;
  const wind = (motion?.wind ?? 0) * (1 - strike) * (1 - (motion?.release ?? 0));
  const air = motion?.spec.isAerial;
  const ult = state.endsWith('Q');
  const rush = state.endsWith('E');
  const step = moving ? Math.sin(clock * (state === 'run' ? 15 : 10)) : 0;
  pose.bladeLenL = pose.bladeLenR = 0;
  pose.hipY = 4 + breath + wind * 6 - Math.abs(step) * 3;
  pose.hipX = strike * (rush ? 9 : 5) - wind * 4;
  pose.upperLegL = air ? -0.86 : -0.28 - step * 0.65 - strike * 0.22;
  pose.lowerLegL = -0.32 - Math.max(0, step) * 0.72;
  pose.upperLegR = air ? 1.42 : 0.57 + step * 0.65 + strike * 0.25;
  pose.lowerLegR = air ? -1.58 : -0.43 + Math.min(0, step) * 0.72;
  if (hero === 'centone') {
    const recoil = strike * (ult ? 0.38 : rush ? 0.29 : 0.14);
    pose.torso = 0.07 + wind * 0.23 - recoil + Math.abs(step) * 0.18;
    pose.upperArmR = 0.46 + breath * 0.05 + strike * 0.98 - wind * 0.56;
    pose.lowerArmR = 1.32 + wind * 0.93 - strike * 1.09;
    pose.upperArmL = -0.56 + (state.endsWith('2') ? 1.8 : 1.25) * strike - wind * 0.62;
    pose.lowerArmL = 1.8 - strike * 0.63 + breath * 0.12;
    pose.hipY -= 2;
  } else {
    const left = state.endsWith('1') || ult;
    pose.hipY += 3 + strike * 2;
    pose.torso = 0.27 - wind * 0.46 + strike * (ult ? -0.31 : 0.31);
    pose.upperArmL = -0.88 + breath * 0.08 + (left ? 2.32 : -0.46) * strike - wind * 0.48;
    pose.lowerArmL = 1.47 + wind * 0.7 - (left ? 1.29 : 0.35) * strike;
    pose.upperArmR = 0.63 + (ult ? -2.2 : left ? -0.61 : 0.88) * strike - wind * 0.8;
    pose.lowerArmR = 1.63 + breath * 0.08 + wind * 0.94 - (air ? 2.08 : 1.56) * strike;
  }
  pose.head = -pose.torso * 0.75;
  return pose;
}
