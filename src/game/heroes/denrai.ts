import type { Vec2 } from '../types';

export const DENRAI_REVOLVER = {
  speed: 1620,
  lifetime: 0.85,
  shotDamage: 22,
  lastShotMultiplier: 1.2,
};

const HIGH_NOON_RANGE_MULTIPLIER = 1.25;

export const DENRAI_Q = {
  range: DENRAI_REVOLVER.speed * DENRAI_REVOLVER.lifetime * HIGH_NOON_RANGE_MULTIPLIER,
  vision: HIGH_NOON_RANGE_MULTIPLIER,
  bodyRadius: 55,
  headRadius: 12,
  shots: 12,
  botShotDamage: 13,
};

export const DENRAI_E = {
  stealthSeconds: 2.4,
  vision: 1.2,
  moveMultiplier: 1.5,
  coinLaunchSpeed: 460,
  coinGravity: 290,
  coinLifetime: 3.4,
};

export function denraiHighNoonPath(from: Vec2, aim: Vec2, facing: 1 | -1) {
  const dx = aim.x - from.x;
  const dy = aim.y - from.y;
  const length = Math.hypot(dx, dy);
  const dirX = length > 0 ? dx / length : facing;
  const dirY = length > 0 ? dy / length : 0;
  return {
    from,
    to: { x: from.x + dirX * DENRAI_Q.range, y: from.y + dirY * DENRAI_Q.range },
  };
}
