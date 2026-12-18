import type { Vec2 } from '../types';

export const ACHIKO_Q = {
  aimSeconds: 2.4,
  widerView: 1.4,
  range: 6000,
  speed: 4200,
  radius: 54,
  power: 4.8,
  stun: 2,
  buffSeconds: 5,
  shotSpeedMultiplier: 1.45,
  lifesteal: 0.10,
} as const;

export const ACHIKO_E = {
  range: 650,
  speed: 1140,
  radius: 58,
  power: 1.9,
  bleedSeconds: 3,
  bleedPowerPerSecond: 0.14,
} as const;

export function achikoAim(origin: Vec2, aim: Vec2, facing: 1 | -1): number {
  return Math.hypot(aim.x - origin.x, aim.y - origin.y) < 2
    ? facing === 1 ? 0 : Math.PI
    : Math.atan2(aim.y - origin.y, aim.x - origin.x);
}
