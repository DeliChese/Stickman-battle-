import { useEffect, useState } from 'react';
import { getCachedHeroPortraits, loadHeroPortraits } from '../game/render/heroPortraits';
import type { CharacterId } from '../game/types';

export function useHeroPortraits(heroIds: readonly CharacterId[]) {
  const [portraits, setPortraits] = useState(getCachedHeroPortraits);

  useEffect(() => {
    let active = true;
    void loadHeroPortraits(heroIds).then((images) => {
      if (active) setPortraits(images);
    });
    return () => { active = false; };
  }, [heroIds]);

  return portraits;
}
