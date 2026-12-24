import type { StickmanGameEngine } from '../../engine';
import type { CharacterId, Vec2 } from '../../types';
import { dispatchBasicAttackImpl } from './heroBasicActions';
import { dispatchSkillEImpl } from './heroSkillEActions';
import { cancelHuyiyangChargeQAction, dispatchSkillQImpl, releaseHuyiyangChargedQAction } from './heroSkillQActions';

export interface HeroActionEntry {
  basic: (eng: StickmanGameEngine, clickWorld?: Vec2) => void;
  skillE: (eng: StickmanGameEngine) => void;
  skillQ: (eng: StickmanGameEngine) => void;
}

/**
 * Declarative 27-hero action dispatch registry.
 * Covers 100% of playable heroes in CHARACTER_LIST (verified by architectureRefactor.test.mjs).
 */
export const HERO_ACTION_REGISTRY: Record<CharacterId, HeroActionEntry> = {
  ronin: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  alkone: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  denrai: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  chind: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  aether: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  kazetsu: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  gnyx: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  juraen: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  mujinkafu: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  takayo: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  oceanor: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  huyiyang: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  kensei: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  chronos: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  nagozae: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  zhiming: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  tfuneon: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  veldris: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  kohano: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  enader: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  centone: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  boeshoko: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  takiiro: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  aodawa: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  achiko: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  futugo: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  moutte: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  pilera: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  mscapetank: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  lortencha: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  ruanguang: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  onukatome: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  shurunji: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
  mogolle: { basic: dispatchBasicAttackImpl, skillE: dispatchSkillEImpl, skillQ: dispatchSkillQImpl },
};

export function dispatchHeroBasicAttack(eng: StickmanGameEngine, clickWorld?: Vec2): void {
  HERO_ACTION_REGISTRY[eng.characterId].basic(eng, clickWorld);
}

export function dispatchHeroSkillE(eng: StickmanGameEngine): void {
  HERO_ACTION_REGISTRY[eng.characterId].skillE(eng);
}

export function dispatchHeroSkillQ(eng: StickmanGameEngine): void {
  HERO_ACTION_REGISTRY[eng.characterId].skillQ(eng);
}

export { cancelHuyiyangChargeQAction, releaseHuyiyangChargedQAction };
