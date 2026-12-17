import {
  DATA_HERO_DEFINITIONS,
  DATA_HERO_LIST,
  DATA_HERO_META,
  type GameModeMeta,
  type RoleFilterMeta,
} from '../data/dataRegistry';
import { CharacterDefinition, CharacterId } from './types';

export type { RoleFilterMeta, GameModeMeta };

export const HERO_ROLE_FILTERS: RoleFilterMeta[] = DATA_HERO_META.roleFilters;
export const MAX_DIFFICULTY_STARS = DATA_HERO_META.maxDifficultyStars;
export const MAX_STAT_RATING = DATA_HERO_META.maxStatRating;
export const GAME_MODES: GameModeMeta[] = DATA_HERO_META.gameModes;

/**
 * Hero roster definitions loaded from modular role JSON files:
 * `src/data/heroes/{fighters,assassins,marksmen,mages,summoners,hybrids}.json`
 */
export const CHARACTER_DEFINITIONS: Record<CharacterId, CharacterDefinition> = DATA_HERO_DEFINITIONS;

export const CHARACTER_LIST: CharacterDefinition[] = DATA_HERO_LIST;
