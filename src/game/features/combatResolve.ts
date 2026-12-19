import type { CharacterId } from '../types';

export const COMBAT_RESOLVE = {
  duration: 2,
  cooldown: 24,
  damageMultiplier: 0.5,
  flinchResistance: 0.5,
  color: 0xffd36a,
} as const;

export function hasCombatResolve(hero: CharacterId | undefined): boolean {
  return hero === 'kensei' || hero === 'tfuneon' || hero === 'chronos';
}
