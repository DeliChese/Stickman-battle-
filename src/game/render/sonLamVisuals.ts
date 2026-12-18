import type { Graphics } from 'pixi.js';
import type { BonePose, FighterPalette, FighterState, SkeletonJoints } from '../types';
import { aodawaPose, drawAodawa } from './aodawaVisuals';
import { isSonLamAction, type SonLamId } from '../heroes/sonLamAttacks';

const stances: Record<SonLamId, Partial<BonePose>> = {
  futugo: { hipY: 2, torso: -0.09, upperArmR: -0.83, lowerArmR: 1.62, upperArmL: 0.39, lowerArmL: -0.45 },
  aodawa: { hipY: 10, torso: 0.25, upperLegL: -0.62, lowerLegL: 0.33, upperLegR: 0.54, lowerLegR: -0.3, upperArmR: 0.61, lowerArmR: 1.03, upperArmL: -0.43 },
  moutte: { hipY: 5, torso: -0.2, upperLegL: -0.4, upperArmL: -0.91, lowerArmL: 1.46, upperArmR: 0.95, lowerArmR: 1.12 },
  achiko: { hipY: 7, torso: 0.17, head: -0.13, upperLegL: -0.53, upperLegR: 0.5, upperArmR: 1.36, lowerArmR: 0.26, upperArmL: 0.85, lowerArmL: 1.92 },
};

export function sonLamPose(
  hero: SonLamId, state: FighterState, time: number, clock: number, neutral: BonePose, armLength: number
): BonePose | undefined {
  if (state !== 'idle' && !isSonLamAction(state)) return;
  const pose = { ...neutral, ...stances[hero] };
  const sway = Math.sin(clock * 3.1);
  if (state === 'idle') {
    pose.hipY += sway * 0.8;
    pose.lowerArmR += sway * 0.055;
    return pose;
  }
  const windup = Math.sin(Math.PI * Math.min(1, time / 0.42));
  const follow = Math.sin(Math.PI * time);
  switch (hero) {
    case 'futugo':
      pose.upperArmR += state === 'futugoSkillQ' ? -2.1 * follow : 2.25 * follow;
      pose.lowerArmL += 1.6 * follow;
      pose.torso -= 0.28 * windup;
      break;
    case 'aodawa':
      return aodawaPose(pose, state, time, armLength);
    case 'moutte':
      pose.upperArmL -= 1.7 * follow;
      pose.upperArmR += (state === 'moutteSkillE' ? -1.6 : 1.75) * follow;
      pose.torso += 0.36 * follow;
      break;
    case 'achiko':
      pose.upperArmR += follow * 0.55;
      pose.lowerArmL += state === 'achikoAimQ' ? 0.96 : windup * 0.8;
      pose.torso -= state === 'achikoAimQ' ? 0.25 : follow * 0.27;
      pose.hipX += state === 'achikoSkillE' ? -11 * follow : -4 * windup;
      break;
  }
  return pose;
}

export function drawSonLamWeapon(
  g: Graphics, j: SkeletonJoints, hero: SonLamId, facing: 1 | -1,
  s: number, p: FighterPalette, alpha: number, clock: number, aimAngle?: number, state?: FighterState
): void {
  const stroke = (width: number, color = p.outline) => ({ width: width * s, color, alpha, cap: 'round' as const });
  const { x, y } = j.handR;
  const head = j.head;
  const dx = (value: number) => x + value * s * facing;
  const dy = (value: number) => y + value * s;
  switch (hero) {
    case 'futugo':
      g.moveTo(dx(-12), dy(53)).bezierCurveTo(dx(-21), dy(28), dx(23), dy(-20), dx(9), dy(-46)).stroke(stroke(7, 0x392d24))
        .moveTo(dx(-12), dy(53)).bezierCurveTo(dx(-21), dy(28), dx(23), dy(-20), dx(9), dy(-46)).stroke(stroke(1.8, 0xbabb71));
      g.moveTo(dx(9), dy(-46)).bezierCurveTo(dx(-13), dy(-69), dx(17), dy(-78), dx(32), dy(-71))
        .quadraticCurveTo(dx(34), dy(-47), dx(9), dy(-46)).closePath()
        .fill({ color: 0x4b783e, alpha }).stroke(stroke(1.9))
        .moveTo(dx(9), dy(-46)).quadraticCurveTo(dx(17), dy(-63), dx(28), dy(-69)).stroke(stroke(1, p.bladeEdge));
      g.moveTo(head.x - 23 * s, head.y + s)
        .quadraticCurveTo(head.x - 9 * s, head.y - 14 * s, head.x, head.y - 26 * s)
        .quadraticCurveTo(head.x + 8 * s, head.y - 16 * s, head.x + 25 * s, head.y)
        .quadraticCurveTo(head.x, head.y + 7 * s, head.x - 23 * s, head.y + s)
        .closePath().fill({ color: 0x3c4224, alpha }).stroke(stroke(1.8));
      for (let i = -3; i <= 3; i++) {
        g.moveTo(head.x, head.y - 21 * s).quadraticCurveTo(head.x + i * 3 * s, head.y - 9 * s, head.x + i * 6 * s, head.y)
          .stroke({ ...stroke(0.8, 0xd9c782), alpha: alpha * 0.7 });
      }
      break;
    case 'aodawa':
      drawAodawa(g, j, facing, s, p, alpha, state);
      break;
    case 'moutte':
      for (const [hand, sign] of [[j.handL, -1], [j.handR, 1]] as const) {
        const bob = Math.sin(clock * 4 + sign) * 3 * s;
        const topX = hand.x + sign * 8 * s;
        const topY = hand.y - 31 * s + bob;
        g.moveTo(hand.x, hand.y + 9 * s).lineTo(topX, topY).stroke(stroke(2));
        g.moveTo(topX - 10 * s, topY - 10 * s).quadraticCurveTo(topX, topY - 17 * s, topX + 10 * s, topY - 10 * s)
          .quadraticCurveTo(topX + 12 * s, topY + 4 * s, topX, topY + 13 * s)
          .quadraticCurveTo(topX - 12 * s, topY + 9 * s, topX - 10 * s, topY - 10 * s)
          .fill({ color: 0x463149, alpha }).stroke(stroke(1.6));
        for (const eye of [-1, 1]) {
          g.ellipse(topX + eye * 4.5 * s, topY - 3 * s, 2.4 * s, 1.5 * s)
            .fill({ color: sign < 0 ? 0xd8c6fe : 0xe1ffd8, alpha });
        }
        g.moveTo(topX - 3 * s, topY + 4 * s).quadraticCurveTo(topX, topY + 1 * s, topX + 3 * s, topY + 4 * s)
          .lineTo(topX, topY + 8 * s).closePath().fill({ color: p.bladeEdge, alpha: alpha * 0.77 });
      }
      for (const sign of [-1, 1]) {
        g.moveTo(head.x + sign * 9 * s, head.y - 8 * s)
          .bezierCurveTo(head.x + sign * 18 * s, head.y - 10 * s, head.x + sign * 11 * s, head.y - 25 * s, head.x + sign * 24 * s, head.y - 32 * s)
          .quadraticCurveTo(head.x + sign * 20 * s, head.y - 21 * s, head.x + sign * 21 * s, head.y - 15 * s)
          .quadraticCurveTo(head.x + sign * 14 * s, head.y - 8 * s, head.x + sign * 9 * s, head.y - 8 * s)
          .fill({ color: 0xb2a2c1, alpha }).stroke(stroke(1.25, p.bladeEdge));
      }
      break;
    case 'achiko': {
      const angle = aimAngle ?? (facing === 1 ? 0 : Math.PI);
      const cos = Math.cos(angle) * s;
      const sin = Math.sin(angle) * s;
      const aiming = state === 'achikoAimQ';
      const bow = (a: number, b: number): [number, number] => [x + a * cos - b * sin, y + a * sin + b * cos];
      for (const side of [-1, 1]) {
        const b = (a: number, v: number) => bow(a, v * side);
        g.moveTo(...b(0, 0)).bezierCurveTo(...b(12, 15), ...b(9, 29), ...b(-10, 39))
          .quadraticCurveTo(...b(-16, 43), ...b(-7, 49))
          .quadraticCurveTo(...b(-24, 47), ...b(-16, 36))
          .bezierCurveTo(...b(0, 25), ...b(4, 17), ...b(-5, 0))
          .closePath().fill({ color: 0x50302d, alpha }).stroke(stroke(1.9, 0xf1ae56));
        g.moveTo(...b(-1, 3)).quadraticCurveTo(...b(12, 22), ...b(-13, 38)).stroke(stroke(1.2, p.bladeEdge));
        for (let i = 0; i < 3; i++) {
          g.moveTo(...b(2 - i * 2, 20 + i * 6)).lineTo(...b(-4 - i * 3, 23 + i * 6)).stroke(stroke(1.35));
        }
      }
      const nock = bow(aiming ? -36 : -17, 0);
      g.moveTo(...bow(-9, -46)).lineTo(...nock).lineTo(...bow(-9, 46)).stroke(stroke(1.1, p.bladeEdge));
      if (aiming || state === 'achikoShot') {
        g.moveTo(...nock).lineTo(...bow(25, 0)).stroke(stroke(1.7, p.bladeEdge))
          .moveTo(...bow(20, -3)).lineTo(...bow(28, 0)).lineTo(...bow(20, 3)).fill({ color: p.outline, alpha });
      }
      const qx = j.chest.x - 8 * s * facing;
      const qy = j.chest.y - 2 * s;
      g.moveTo(qx + 3 * s * facing, qy)
        .quadraticCurveTo(qx - 9 * s * facing, qy + 23 * s, qx - 25 * s * facing, qy + 37 * s)
        .quadraticCurveTo(qx - 36 * s * facing, qy + 32 * s, qx - 32 * s * facing, qy + 28 * s)
        .lineTo(qx - 6 * s * facing, qy - 4 * s).closePath().fill({ color: 0x53332a, alpha }).stroke(stroke(1.35));
      for (let i = 0; i < 3; i++) {
        g.moveTo(qx - (7 + i * 4) * s * facing, qy - 4 * s)
          .lineTo(qx - (13 + i * 5) * s * facing, qy - (17 + i * 2) * s).stroke(stroke(1.4, i === 1 ? p.bladeEdge : p.outline));
      }
      const hx = head.x - facing * 5 * s;
      const hy = head.y - 10 * s;
      const tipX = head.x - facing * (27 + Math.sin(clock * 5) * 1.6) * s;
      g.moveTo(hx, hy).bezierCurveTo(hx - facing * 6 * s, hy - 22 * s, tipX + facing * 6 * s, hy - 25 * s, tipX, hy - 28 * s)
        .quadraticCurveTo(tipX + facing * 4 * s, hy - 9 * s, hx, hy)
        .fill({ color: 0xa66b40, alpha }).stroke(stroke(1.35, p.bladeEdge))
        .moveTo(hx, hy).quadraticCurveTo(hx - 15 * s * facing, hy - 13 * s, tipX, hy - 28 * s)
        .stroke(stroke(1, 0xffdda0));
      break;
    }
  }
}
