import type { AttackSpec } from '../attacks';
import type { BonePose, FighterState } from '../types';

const strokes: Partial<Record<FighterState, [number, number, number, number]>> = {
  // Hip travel, compression, leading shoulder, off-hand follow-through.
  attack1: [5, 2, 0.24, -0.32],
  attack2: [3, -2, -0.23, 0.55],
  attack3: [4, 5, -0.18, -0.52],
  attack4: [9, 3, 0.12, -0.42],
  attack5: [7, 6, 0.38, 0.46],
  backSpin: [3, 4, -0.21, -0.45],
  lungeSlash: [8, 4, 0.16, -0.36],
};

export function roninStroke(state: FighterState) {
  return strokes[state];
}

// Existing sword arcs reach extension at these keyframes. Retiming preserves
// spin direction and aligns the planted pose with the scaled active window.
export function roninArcTime(spec: AttackSpec, t: number): number {
  const start = spec.activeStart / spec.duration;
  const end = spec.activeEnd / spec.duration;
  const peak = spec.state === 'attack1' || spec.state === 'attack2' ? 0.38
    : spec.state === 'attack3' || spec.state === 'backSpin' ? 0.36 : 0.34;
  if (t < start) return peak * (t / start) ** 2;
  if (t < end) return peak + (0.72 - peak) * (t - start) / (end - start);
  return 0.72 + 0.28 * (t - end) / (1 - end);
}

export type RoninEntry = 'ready' | 'stride' | 'riposte' | 'turn' | 'chain';

export function roninMotion(pose: BonePose, state: FighterState, t: number, spec: AttackSpec | null,
  entry: RoninEntry, landing: number, counter: boolean): BonePose {
  const p = { ...pose };
  const stroke = strokes[state];
  if (spec && (stroke || state === 'skillE')) {
    const [reach, sink, shoulder, sweep] = stroke ?? [7, 6, 0.28, -0.6];
    const start = spec.activeStart / spec.duration;
    const end = spec.activeEnd / spec.duration;
    const load = Math.max(0, 1 - t / start);
    const drive = t < start ? (t / start) ** 2 : Math.max(0, 1 - (t - start) / (end - start));
    const release = Math.max(0, (t - end) / (1 - end));
    const flick = Math.sin(Math.PI * release);
    p.hipX += reach * drive + (entry === 'stride' ? 6 : -3) * load - 3 * flick;
    p.hipY += sink * drive + (entry === 'chain' ? 7 : 3) * load;
    p.upperLegR += 0.16 * drive;
    p.lowerLegR -= 0.23 * drive;
    p.upperLegL -= 0.16 * drive;
    p.upperArmR += shoulder * drive;
    p.upperArmL += sweep * drive;
    p.torso += 0.1 * drive - 0.1 * flick;
    p.head -= 0.12 * drive;
    p.bladeAngleR = (p.bladeAngleR ?? 0) + (state === 'attack5' ? 0.85 : 0.24) * flick;
    if (entry === 'riposte') {
      p.upperArmR += (0.8 - p.upperArmR) * load;
      p.lowerArmR += (1.55 - p.lowerArmR) * load;
      p.torso -= 0.25 * load;
      p.hipX += 5 * drive;
    } else if (entry === 'turn') {
      p.upperArmL -= 0.65 * load;
      p.torso += 0.26 * load;
      p.hipY += 6 * load;
    }
  } else if (state === 'block') {
    const brace = counter ? Math.min(1, t * 5) : Math.sin(Math.PI * t);
    p.hipY += 5 * brace;
    p.torso -= 0.18 * brace;
    p.upperArmR -= 0.43 * brace;
    p.lowerArmL += 0.4 * brace;
    p.bladeAngleR = (p.bladeAngleR ?? 0) + 0.55 * brace;
  } else if (state === 'idle' || state === 'run') {
    p.upperLegR += landing * 0.29;
    p.lowerLegR -= landing * 0.56;
    p.lowerLegL -= landing * 0.34;
    p.torso += landing * 0.25;
    p.upperArmL -= landing * 0.48;
    p.upperArmR += landing * 0.32;
  } else if (state === 'dodge') {
    const prepare = Math.max(0, (t - 0.65) / 0.35);
    p.lowerArmR += 0.64 * prepare;
    p.upperLegR += 0.24 * prepare;
    p.lowerLegR -= 0.4 * prepare;
  }
  return p;
}
