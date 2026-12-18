import { getItemsByRarity } from './gearCatalog';
import type { PvpMatchStartPayload } from './localPvpTypes';

export const PVP_WIN_SOULS = { 1: 300, 3: 1000, 5: 1500 } as const;

export interface PvpMatchReward {
  souls: number;
  emeralds: number;
  gearId: string;
}

export function rollPvpWinReward(bestOf: PvpMatchStartPayload['bestOf'], random = Math.random): PvpMatchReward {
  const rarityRoll = random();
  const rarity = rarityRoll < 0.65 ? 'common' : rarityRoll < 0.9 ? 'rare' : 'epic';
  const pool = getItemsByRarity(rarity).gear;
  const gear = pool[Math.floor(random() * pool.length)];

  return {
    souls: PVP_WIN_SOULS[bestOf],
    emeralds: 3 + Math.floor(random() * 8),
    gearId: gear.id,
  };
}
