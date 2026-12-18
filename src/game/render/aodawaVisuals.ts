import type { Graphics } from 'pixi.js';
import type { BonePose, FighterPalette, FighterState, SkeletonJoints, Vec2 } from '../types';
import { AODAWA_E } from '../heroes/aodawa';

export function aodawaPose(pose: BonePose, state: FighterState, time: number, armLength: number): BonePose {
  if (state === 'aodawaAimQ') {
    pose.hipY += 4;
    pose.torso += 0.18;
    pose.upperArmL = 1.47;
    pose.lowerArmL = 0.18;
    pose.upperArmR = 2.21;
    pose.lowerArmR = 0.45;
    return pose;
  }
  if (state !== 'aodawaSkillE' && state !== 'aodawaSkillQ') {
    const swing = Math.sin(Math.PI * time);
    const windup = Math.sin(Math.PI * Math.min(1, time / 0.44));
    if (state === 'aodawaCleave') {
      pose.hipX += 12 * swing;
      pose.torso += 0.42 * swing;
      pose.upperArmR = 1.52 - 0.9 * windup;
      pose.lowerArmR = 0.06 + 0.18 * windup;
    } else {
      const reverse = state === 'aodawaCross' ? -1 : 1;
      pose.torso += reverse * (0.44 * swing - 0.27 * windup);
      pose.upperArmR += reverse * (2.05 * swing - 2.3 * windup);
      pose.lowerArmR += 0.77 * swing;
    }
    pose.lowerArmL += 0.82 * swing;
    return pose;
  }

  const leap = state === 'aodawaSkillE';
  const contact = leap ? AODAWA_E.impactTime / 0.86 : 0.36 / 0.8;
  const liftEnd = leap ? 0.42 : 0.27;
  const phase = (a: number, b: number) => {
    const t = Math.min(1, Math.max(0, (time - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const lift = phase(0, liftEnd);
  const drive = phase(liftEnd, contact);
  const recover = phase(contact + 0.07, 1);
  const angle = -0.38 - 1.93 * lift + 3.83 * drive - 1.17 * recover;
  const gripX = 18 - 10 * lift + 18 * drive - 9 * recover;
  const gripY = 13 - 37 * lift + 48 * drive - 12 * recover;
  pose.torso = 0.21 - 0.52 * lift + 0.83 * drive - 0.34 * recover;
  pose.hipY += (leap ? 7 : 3) * drive * (1 - recover);
  pose.upperLegL -= (leap ? 0.58 : 0.16) * lift * (1 - drive);
  pose.lowerLegL += (leap ? 0.78 : 0.25) * lift * (1 - drive);
  pose.upperLegR += 0.46 * (lift - drive);
  pose.lowerLegR -= 0.54 * (lift - drive);
  const grip = (side: number) => {
    const x = gripX + side * 8 * Math.cos(angle) - side * 2.6;
    const y = gripY + side * 8 * Math.sin(angle);
    const bend = Math.acos(Math.min(0.997, Math.hypot(x, y) / (2 * armLength)));
    return { upper: Math.atan2(x, y) - side * bend, lower: side * 2 * bend };
  };
  const left = grip(-1);
  const right = grip(1);
  pose.upperArmL = left.upper;
  pose.lowerArmL = left.lower;
  pose.upperArmR = right.upper;
  pose.lowerArmR = right.lower;
  return pose;
}

export function drawAodawa(
  g: Graphics, j: SkeletonJoints, facing: 1 | -1, s: number, p: FighterPalette, alpha: number, state?: FighterState,
): void {
  const stroke = (width: number, color = p.outline, opacity = 1) => ({ width: width * s, color, alpha: alpha * opacity });
  const panel = (points: number[], color: number, rim = p.outline) => {
    g.poly(points).fill({ color, alpha }).stroke(stroke(1.25, rim));
  };
  const plate = (a: Vec2, b: Vec2, half: number, color: number) => {
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = (b.x - a.x) / length;
    const v = (b.y - a.y) / length;
    const q = (t: number, w: number): [number, number] => [a.x + u * t * length - v * w * s, a.y + v * t * length + u * w * s];
    panel([...q(0.02, -half * 0.7), ...q(0.3, -half), ...q(0.89, -half * 0.57),
      ...q(1, 0), ...q(0.86, half * 0.8), ...q(0.18, half)], color);
    g.moveTo(...q(0.08, 0)).lineTo(...q(0.35, -half * 0.54)).lineTo(...q(0.88, 0))
      .stroke(stroke(1, p.bladeEdge, 0.58));
  };
  plate(j.hip, j.kneeL, 7, 0x37323a);
  plate(j.kneeL, j.footL, 8, 0x3f333a);
  plate(j.hip, j.kneeR, 8, 0x4a393a);
  plate(j.kneeR, j.footR, 9, 0x51403c);
  plate(j.neck, j.hip, 16, 0x4a3736);
  for (const shoulder of [j.shoulderL, j.shoulderR]) {
    const x = shoulder.x;
    const y = shoulder.y;
    panel([x - 16 * s, y + 2 * s, x - 12 * s, y - 8 * s, x + 7 * s, y - 11 * s,
      x + 17 * s, y - 2 * s, x + 14 * s, y + 7 * s, x - 9 * s, y + 9 * s], 0x57413a);
  }
  const hx = (x: number) => j.head.x + x * facing * s;
  const hy = (y: number) => j.head.y + y * s;
  panel([hx(-16), hy(2), hx(-16), hy(-8), hx(-9), hy(-15), hx(5), hy(-17), hx(15), hy(-10),
    hx(19), hy(-3), hx(14), hy(11), hx(7), hy(16), hx(5), hy(7), hx(-4), hy(7), hx(-8), hy(13)], 0x4b3936);
  panel([hx(-10), hy(-9), hx(5), hy(-14), hx(13), hy(-9), hx(15), hy(-5), hx(1), hy(-7)], 0x755745);
  g.moveTo(hx(2), hy(-2)).lineTo(hx(15), hy(-3)).stroke(stroke(2.4, p.bladeEdge))
    .moveTo(hx(5), hy(4)).lineTo(hx(13), hy(1)).stroke(stroke(1, p.outline, 0.72));

  const twoHanded = state === 'aodawaSkillE' || state === 'aodawaSkillQ';
  const offhand = twoHanded ? j.handL : j.elbowR;
  const x = j.handR.x;
  const y = j.handR.y;
  const angle = Math.atan2(y - offhand.y, x - offhand.x);
  const ux = Math.cos(angle) * s;
  const uy = Math.sin(angle) * s;
  const point = (a: number, b: number): [number, number] => [x + ux * a - uy * b, y + uy * a + ux * b];
  const edge = state === 'aodawaSkillE' ? p.slashCore : p.outline;
  const tip = twoHanded ? 63 : 81;
  g.moveTo(...point(-25, 0)).lineTo(...point(12, 0)).stroke(stroke(7, 0x342623))
    .moveTo(...point(-25, 0)).lineTo(...point(12, 0)).stroke(stroke(2.2));
  if (state === 'aodawaSkillE') {
    g.moveTo(...point(10, -10)).quadraticCurveTo(...point(tip * 0.7, -21), ...point(tip, -10))
      .quadraticCurveTo(...point(tip * 0.87, 16), ...point(tip * 0.66, 20)).stroke(stroke(10, p.glow, 0.34));
  }
  g.moveTo(...point(8, -10)).quadraticCurveTo(...point(tip * 0.57, -19), ...point(tip, -10))
    .quadraticCurveTo(...point(tip * 0.95, 6), ...point(tip * 0.66, 19))
    .quadraticCurveTo(...point(28, 17), ...point(8, 10)).closePath()
    .fill({ color: state === 'aodawaSkillE' ? 0x613d32 : 0x362629, alpha }).stroke(stroke(2.5, edge));
  for (const a of [13, 27, 41]) {
    g.moveTo(...point(a, -11)).lineTo(...point(a + 9, -3)).lineTo(...point(a + 6, 3))
      .lineTo(...point(a + 17, 11)).stroke(stroke(state === 'aodawaSkillE' ? 2.1 : 1.1, edge));
  }
  if (twoHanded) {
    for (const hand of [j.handL, j.handR]) {
      g.circle(hand.x, hand.y, 4.5 * s).fill({ color: 0x493331, alpha }).stroke(stroke(1.5));
    }
  }
}
