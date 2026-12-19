import type { Graphics } from 'pixi.js';
import type { BonePose, FighterPalette, FighterState, SkeletonJoints } from '../types';
import { MOUTTE, type MoutteFx } from '../heroes/moutte';

const gold = 0xffbf42;
const white = 0xfff2b8;
const out = (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;

export function mouttePose(state: FighterState, time: number, clock: number, neutral: BonePose): BonePose | undefined {
  const basic = state === 'moutteStrike' || state === 'moutteStrikeL';
  const glide = state === 'run' || state === 'walk';
  if (state !== 'idle' && !glide && !basic && state !== 'moutteAimQ' && state !== 'moutteSkillQ' && state !== 'moutteSkillE') {
    return undefined;
  }
  const breath = Math.sin(clock * 3.5);
  const pose: BonePose = {
    ...neutral, hipY: -15 + breath * 3, torso: glide ? 0.19 : 0.04, head: -0.08,
    upperLegL: -0.27, lowerLegL: -0.52, upperLegR: 0.17, lowerLegR: -0.62,
    upperArmL: -0.27, lowerArmL: -0.36 + breath * 0.07,
    upperArmR: 0.48, lowerArmR: 0.91 - breath * 0.09,
  };
  if (basic) {
    const leadLeft = state === 'moutteStrikeL';
    const windup = out(time / 0.23) * (1 - out((time - 0.23) / 0.18));
    const snap = out((time - 0.23) / 0.15) * (1 - out((time - 0.48) / 0.52));
    pose.torso += snap * 0.22 - windup * 0.15;
    pose.hipX += snap * 7;
    if (leadLeft) {
      pose.upperArmL += snap * 2.12 - windup * 0.8;
      pose.lowerArmL += windup * 1.6 + snap * 0.2;
      pose.upperArmR -= snap * 0.95;
      pose.lowerArmR += snap * 0.54;
    } else {
      pose.upperArmR += snap * 1.4 - windup * 1.1;
      pose.lowerArmR += windup * 1.14 - snap * 0.7;
      pose.upperArmL -= snap * 0.55;
    }
  } else if (state === 'moutteAimQ' || state === 'moutteSkillQ') {
    const launch = MOUTTE.launchTime / MOUTTE.releaseTime;
    const push = state === 'moutteAimQ' ? 0 :
      out((time - 0.1) / (launch - 0.1)) * (1 - out((time - 0.62) / 0.38));
    pose.hipY += 4 - push * 7;
    pose.hipX = -4 + push * 17;
    pose.torso = -0.18 + push * 0.49;
    pose.head = 0.14 - push * 0.21;
    pose.upperArmL = -0.42 + push * 2.05;
    pose.lowerArmL = 2.7 - push * 2.45 + breath * 0.08;
    pose.upperArmR = 0.95 + push * 0.81;
    pose.lowerArmR = 0.24 - push * 0.16 - breath * 0.06;
    pose.upperLegL -= push * 0.32;
  } else if (state === 'moutteSkillE') {
    const sweep = Math.sin(Math.PI * time);
    pose.torso += sweep * 0.42;
    pose.upperArmL -= sweep * 1.35;
    pose.upperArmR -= sweep * 1.5;
    pose.lowerArmR -= sweep * 0.85;
    pose.upperLegL -= sweep * 0.48;
    pose.upperLegR -= sweep * 0.42;
  }
  return pose;
}

export function drawMoutteWings(
  g: Graphics, j: SkeletonJoints, facing: 1 | -1, s: number,
  p: FighterPalette, alpha: number, clock: number, state?: FighterState,
): void {
  const charge = state === 'moutteAimQ' || state === 'moutteSkillQ';
  const spread = state === 'moutteSkillE' ? 1.15 : charge ? 1.07 : 1;
  for (const side of [-1, 1]) {
    const forwardWing = side === facing;
    const width = (forwardWing ? 0.72 : 1) * s * spread;
    const lift = Math.sin(clock * 4.3 + side * 0.45) * 5 * s;
    const x = (offset: number) => j.chest.x - facing * 7 * s + side * offset * width;
    const y = (offset: number) => j.chest.y + offset * s;
    g.moveTo(x(4), y(6)).bezierCurveTo(x(13), y(-35), x(59), y(-59), x(94), y(-60) - lift)
      .quadraticCurveTo(x(75), y(-44) - lift, x(58), y(-24))
      .lineTo(x(86), y(-32) - lift).quadraticCurveTo(x(67), y(-11), x(46), y(-3))
      .lineTo(x(62), y(-5)).quadraticCurveTo(x(39), y(16), x(10), y(14)).closePath()
      .fill({ color: 0x211a22, alpha: alpha * (forwardWing ? 0.83 : 0.97) })
      .stroke({ color: 0xcb8130, width: 2 * s, alpha: alpha * 0.85 });
    for (let feather = 0; feather < 4; feather++) {
      const top = 12 + feather * 11;
      const tip = 88 - feather * 11;
      g.moveTo(x(8 + feather * 2), y(5 + feather * 2))
        .quadraticCurveTo(x(28 + feather * 5), y(-top), x(tip), y(-54 + feather * 16) - lift * 0.8)
        .stroke({ color: feather === 0 ? p.slashCore : gold, width: (feather === 0 ? 2 : 1.35) * s,
          alpha: alpha * (forwardWing ? 0.62 : 0.92) });
    }
  }
}

export function drawMoutteHands(
  g: Graphics, j: SkeletonJoints, facing: 1 | -1, s: number,
  p: FighterPalette, alpha: number, clock: number, state?: FighterState,
): void {
  if (state === 'moutteAimQ' || state === 'moutteSkillQ') {
    const x = (j.handL.x + j.handR.x) / 2 + facing * 7 * s;
    const y = (j.handL.y + j.handR.y) / 2;
    const size = (8 + Math.sin(clock * 12) * 1.4) * s;
    g.circle(x, y, size * 2.1).fill({ color: gold, alpha: 0.14 * alpha })
      .circle(x, y, size).fill({ color: p.slashCore, alpha: 0.87 * alpha });
    for (const hand of [j.handL, j.handR]) {
      bolt(g, hand.x, hand.y, x, y, clock, 4 * s, 1.7 * s, alpha);
    }
  } else {
    for (const hand of [j.handL, j.handR]) {
      g.circle(hand.x, hand.y, 4 * s).fill({ color: p.slashCore, alpha: alpha * 0.76 });
    }
  }
}

function bolt(g: Graphics, x: number, y: number, endX: number, endY: number,
  clock: number, amplitude: number, width: number, alpha: number): void {
  const dx = endX - x;
  const dy = endY - y;
  const length = Math.hypot(dx, dy) || 1;
  const steps = Math.max(3, Math.min(20, Math.ceil(length / 28)));
  for (const [color, thickness, opacity] of [[gold, width * 3.5, alpha * 0.27], [white, width, alpha]]) {
    g.moveTo(x, y);
    for (let i = 1; i < steps; i++) {
      const jitter = Math.sin(i * 4.12 + clock * 32) * amplitude;
      const t = i / steps;
      g.lineTo(x + dx * t - dy / length * jitter, y + dy * t + dx / length * jitter);
    }
    g.lineTo(endX, endY).stroke({ color, width: thickness, alpha: opacity, cap: 'round' });
  }
}

export function drawMoutteEffect(g: Graphics, fx: MoutteFx, clock: number): void {
  const { x, y, shape, fade } = fx;
  if (shape === 'moutteRelease') return;
  if (shape === 'moutteRing') {
    g.circle(x, y, MOUTTE.range).stroke({ color: gold, width: 10, alpha: 0.08 })
      .circle(x, y, MOUTTE.range).stroke({ color: gold, width: 2, alpha: 0.65 });
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8 + clock * 0.09;
      const cx = Math.cos(a);
      const cy = Math.sin(a);
      g.moveTo(x + cx * (MOUTTE.range - 11), y + cy * (MOUTTE.range - 11))
        .lineTo(x + cx * (MOUTTE.range + 5), y + cy * (MOUTTE.range + 5))
        .stroke({ color: white, width: 2, alpha: 0.77 });
    }
    return;
  }
  if (shape === 'moutteShield') {
    g.ellipse(x, y, 53, 65).fill({ color: gold, alpha: 0.045 });
    for (let i = 0; i < 3; i++) {
      const a = clock * 1.6 + i * Math.PI * 2 / 3;
      g.moveTo(x + Math.cos(a) * 53, y + Math.sin(a) * 53)
        .arc(x, y, 53, a, a + 0.94).stroke({ color: gold, width: 5, alpha: 0.21 })
        .moveTo(x + Math.cos(a) * 53, y + Math.sin(a) * 53)
        .arc(x, y, 53, a, a + 0.94).stroke({ color: white, width: 1.4, alpha: 0.92 });
    }
    return;
  }
  if (shape === 'moutteMark') {
    g.poly([x, y - 30, x + 9, y - 20, x, y - 10, x - 9, y - 20])
      .stroke({ color: white, width: 2, alpha: 0.94 });
    return;
  }
  if ('end' in fx) {
    const trail = shape === 'moutteTrail';
    if (trail) {
      g.moveTo(x, y).lineTo(fx.end.x, fx.end.y)
        .stroke({ color: gold, width: MOUTTE.trailRadius * 2, alpha: 0.07 * fade, cap: 'round' });
      bolt(g, x, y + 18, fx.end.x, fx.end.y + 18, clock + 2, 20, 2, fade * 0.54);
    }
    bolt(g, x, y, fx.end.x, fx.end.y, clock, trail ? 23 : 8, trail ? 3 : 2, fade);
    if (!trail) {
      bolt(g, fx.end.x, fx.end.y, fx.end.x + 15, fx.end.y - 21, clock, 4, 1.4, fade * 0.75);
      bolt(g, fx.end.x, fx.end.y, fx.end.x - 12, fx.end.y + 12, clock + 1, 3, 1, fade * 0.65);
    }
    return;
  }
  if (!('angle' in fx)) return;
  const c = Math.cos(fx.angle);
  const s = Math.sin(fx.angle);
  const at = (a: number, b: number): [number, number] => [x + a * c - b * s, y + a * s + b * c];
  if (shape === 'moutteContact') {
    const reach = 22 + (1 - fade) * 38;
    g.moveTo(...at(-reach * 0.65, -15)).lineTo(...at(reach, 13))
      .stroke({ color: gold, width: 12, alpha: fade * 0.22 })
      .moveTo(...at(-reach * 0.65, -15)).lineTo(...at(reach, 13))
      .stroke({ color: white, width: 2.8, alpha: fade, cap: 'round' });
    for (let i = -2; i <= 2; i++) {
      const [tx, ty] = at(reach * (0.6 + Math.abs(i) * 0.19), i * 15);
      bolt(g, x, y, tx, ty, clock + i, 4, 1.3, fade * 0.75);
    }
    return;
  }
  const flap = Math.sin(clock * 25) * 12;
  for (const side of [-1, 1]) {
    const wing = (a: number, b: number) => at(a, side * b);
    g.moveTo(...wing(19, 1)).bezierCurveTo(...wing(5, 18), ...wing(-18, 31 + flap), ...wing(-51, 52 + flap))
      .lineTo(...wing(-37, 26 + flap * 0.5)).lineTo(...wing(-61, 30)).lineTo(...wing(-29, 9))
      .lineTo(...wing(-55, 13)).lineTo(...wing(-12, 0)).closePath()
      .fill({ color: 0xde8628, alpha: 0.53 }).stroke({ color: gold, width: 2.2, alpha: 0.95 });
    g.moveTo(...wing(12, 3)).quadraticCurveTo(...wing(-18, 16), ...wing(-45, 44 + flap))
      .stroke({ color: white, width: 1.55, alpha: 0.91 });
    const [sx, sy] = wing(-19, 7);
    const [tx, ty] = wing(-120, 19 + flap);
    bolt(g, sx, sy, tx, ty, clock + side, 7, 1.8, 0.65);
  }
  g.poly([...at(33, 1), ...at(17, -11), ...at(-7, -9), ...at(-40, 0), ...at(-9, 8), ...at(19, 8)])
    .fill(white).stroke({ color: gold, width: 2, alpha: 0.9 });
  g.poly([...at(32, 1), ...at(22, 5), ...at(27, 9)]).fill(gold);
}
