import type { Graphics } from 'pixi.js';
import type { SkeletonJoints, Vec2 } from '../types';

export function drawTakayoRobot(
  body: Graphics, glow: Graphics, j: SkeletonJoints, facing: 1 | -1, s: number,
  alpha: number, clock: number, progress?: number,
): void {
  const pulse = 0.6 + Math.sin(clock * 5) * 0.15;
  glow.ellipse(j.chest.x, j.chest.y + 9 * s, 52 * s, 72 * s)
    .fill({ color: 0xffbe42, alpha: alpha * pulse * 0.15 });
  for (let i = 0; i < 3; i++) {
    const angle = clock * 1.5 + i * Math.PI * 2 / 3;
    glow.arc(j.chest.x, j.chest.y, 60 * s, angle, angle + 0.83)
      .stroke({ color: 0xffd55a, width: 2.2 * s, alpha: alpha * pulse });
  }
  const panel = (points: number[], color: number, rim = 0x82bed6) => {
    body.poly(points).fill({ color, alpha }).stroke({ color: rim, width: 1.5 * s, alpha });
  };
  const plate = (a: Vec2, b: Vec2, width: number, color: number) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = (b.x - a.x) / len;
    const v = (b.y - a.y) / len;
    const q = (t: number, offset: number): [number, number] =>
      [a.x + u * t * len - v * offset * s, a.y + v * t * len + u * offset * s];
    panel([...q(-0.12, -width * 0.7), ...q(0.16, -width), ...q(1.16, -width * 0.72),
      ...q(1.2, width * 0.64), ...q(0.2, width), ...q(-0.1, width * 0.72)], color);
    body.moveTo(...q(0.18, -width * 0.72)).lineTo(...q(0.83, -width * 0.55))
      .stroke({ color: 0xd5f4ff, width: 1.9 * s, alpha: alpha * 0.64 });
  };
  for (const [knee, foot] of [[j.kneeL, j.footL], [j.kneeR, j.footR]] as const) {
    plate(j.hip, knee, 10, 0x242f49);
    plate(knee, foot, 11, 0x415979);
    body.roundRect(foot.x - 12 * s, foot.y - 6 * s, 25 * s, 9 * s, 2 * s).fill({ color: 0x12182b, alpha });
  }
  const x = (u: number) => j.chest.x + u * facing * s;
  const y = (v: number) => j.chest.y + v * s;
  panel([x(-29), y(-8), x(-18), y(-17), x(19), y(-16), x(30), y(-5),
    x(17), j.hip.y + 1 * s, x(9), j.hip.y + 7 * s, x(-10), j.hip.y + 6 * s, x(-19), y(11)], 0x29394f);
  panel([x(-23), y(-9), x(-16), y(-14), x(-6), y(-7), x(-10), y(7), x(-18), y(6)], 0x576f91);
  panel([x(23), y(-9), x(16), y(-14), x(6), y(-7), x(10), y(7), x(18), y(6)], 0x576f91);
  panel([x(-8), y(-5), x(0), y(-10), x(8), y(-5), x(8), y(7), x(0), y(12), x(-8), y(7)], 0x101d35);
  glow.circle(x(0), y(1), 4.9 * s).fill({ color: 0x73e7ff, alpha: alpha * (0.85 + 0.14 * Math.sin(clock * 9)) });
  for (const [shoulder, elbow, hand] of [[j.shoulderL, j.elbowL, j.handL], [j.shoulderR, j.elbowR, j.handR]] as const) {
    plate(shoulder, elbow, 9, 0x26344c);
    body.roundRect(shoulder.x - 15 * s, shoulder.y - 12 * s, 30 * s, 16 * s, 4 * s)
      .fill({ color: 0x586e93, alpha }).stroke({ width: 1.5 * s, color: 0x8ebbd1, alpha });
    plate(elbow, hand, 12, 0x3c5478);
    plate({ x: hand.x * 0.8 + elbow.x * 0.2, y: hand.y * 0.8 + elbow.y * 0.2 }, hand, 11, 0x647f9e);
    body.circle(elbow.x, elbow.y, 4.5 * s).fill({ color: 0x192234, alpha })
      .stroke({ width: 1.7 * s, color: 0xffa054, alpha });
  }
  const hx = (u: number) => j.head.x + u * facing * s;
  const hy = (v: number) => j.head.y + v * s;
  panel([hx(-15), hy(5), hx(-16), hy(-11), hx(-9), hy(-17), hx(8), hy(-17),
    hx(16), hy(-10), hx(19), hy(1), hx(12), hy(11), hx(4), hy(15), hx(-10), hy(13)], 0x455877);
  body.moveTo(hx(-8), hy(-12)).lineTo(hx(-13), hy(-24)).lineTo(hx(-7), hy(-21))
    .lineTo(hx(3), hy(-13)).fill({ color: 0xd0a36e, alpha });
  body.moveTo(hx(-6), hy(-3)).lineTo(hx(6), hy(-5)).lineTo(hx(17), hy(-1))
    .lineTo(hx(9), hy(5)).lineTo(hx(-5), hy(4)).closePath().fill({ color: 0x121c32, alpha });
  glow.moveTo(hx(0), hy(-1)).lineTo(hx(13), hy(0)).stroke({ width: 2.4 * s, color: 0xffa065, alpha });

  // Unstoppable Golden Aura (ánh vàng) indicating full stun/CC & hitstun immunity in Robot Form!
  const auraCx = j.chest.x;
  const auraCy = (j.chest.y + j.hip.y) * 0.5 - 6 * s;
  const auraPulse = 0.88 + Math.sin(clock * 8.5) * 0.12;
  glow.ellipse(auraCx, auraCy, 54 * s * auraPulse, 66 * s * auraPulse)
    .fill({ color: 0xfacc15, alpha: alpha * 0.085 })
    .stroke({ color: 0xf59e0b, width: 6 * s, alpha: alpha * 0.22 });
  glow.ellipse(auraCx, auraCy, 48 * s, 60 * s)
    .stroke({ color: 0xfef08a, width: 1.8 * s, alpha: alpha * 0.65 });
  for (let i = 0; i < 4; i++) {
    const startA = clock * 2.1 + (i * Math.PI) / 2;
    const rx = 56 * s;
    const ry = 67 * s;
    glow.moveTo(auraCx + Math.cos(startA) * rx, auraCy + Math.sin(startA) * ry);
    for (let k = 1; k <= 6; k++) {
      const a = startA + k * 0.14;
      glow.lineTo(auraCx + Math.cos(a) * rx, auraCy + Math.sin(a) * ry);
    }
    glow.stroke({ color: i % 2 === 0 ? 0xfef08a : 0xfbbf24, width: 2.4 * s, alpha: alpha * 0.78, cap: 'round' });
  }
  // Golden edge rims on shoulders and head crest
  for (const sh of [j.shoulderL, j.shoulderR]) {
    glow.roundRect(sh.x - 15 * s, sh.y - 12 * s, 30 * s, 16 * s, 4 * s)
      .stroke({ width: 1.9 * s, color: 0xfde047, alpha: alpha * 0.6 });
  }
  glow.circle(j.head.x, j.head.y, 17 * s).stroke({ width: 1.6 * s, color: 0xfef08a, alpha: alpha * 0.42 });

  if (progress === undefined || progress < 0.13 || progress >= 0.86) return;
  const elbow = j.elbowR;
  const hand = j.handR;
  const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
  const ux = (hand.x - elbow.x) / length;
  const uy = (hand.y - elbow.y) / length;
  const p = (a: number, n: number): [number, number] => [elbow.x + (ux * a - uy * n) * s, elbow.y + (uy * a + ux * n) * s];
  const thrust = Math.max(0, Math.min(1, (progress - 0.26) / 0.10, (0.84 - progress) / 0.22));
  const jet = (20 + 54 * thrust + Math.sin(clock * 62) * 6) * thrust;
  for (const side of [-1, 1]) {
    const port = 6 * side;
    glow.circle(...p(-5, port), (2 + thrust * 2) * s).fill({ color: 0xffe7ac, alpha });
    if (jet <= 0) continue;
    glow.poly([...p(-3, port - 5), ...p(-jet * 0.64, port - 7), ...p(-jet, port - 2 * side),
      ...p(-jet * 0.45, port + 6), ...p(-3, port + 4)]).fill({ color: 0xff672b, alpha: alpha * thrust * 0.68 });
    glow.poly([...p(-3, port - 2), ...p(-jet * 0.70, port), ...p(-3, port + 3)])
      .fill({ color: 0xfff1be, alpha: alpha * thrust });
    glow.moveTo(...p(34 + thrust * 4, side * 10)).quadraticCurveTo(...p(48, side * 19), ...p(-27, side * 27))
      .stroke({ color: 0xc6efff, width: 2.3 * s, alpha: alpha * thrust * 0.64 });
    glow.moveTo(...p(25, side * 16)).quadraticCurveTo(...p(31, side * 29), ...p(-22, side * 35))
      .stroke({ color: 0x82c9e7, width: 1.15 * s, alpha: alpha * thrust * 0.45 });
  }
}
