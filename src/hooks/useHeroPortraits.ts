import { useEffect, useSyncExternalStore } from 'react';
import { getCachedHeroPortraits, requestHeroPortraits, subscribeToHeroPortraits } from '../game/render/heroPortraits';
import type { CharacterId } from '../game/types';

export function useHeroPortraits(heroIds: readonly CharacterId[]) {
  const portraits = useSyncExternalStore(
    subscribeToHeroPortraits,
    getCachedHeroPortraits,
    getCachedHeroPortraits
  );

  useEffect(() => {
    requestHeroPortraits(heroIds);
  }, [heroIds]);

  return portraits;
}
