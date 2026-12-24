import {
  CharacterDefinition,
  CharacterId,
  EnemyArchetype,
  FighterPalette,
  GameMode,
  HeroRole,
} from '../game/types';
import type { AttackSpec } from '../game/attacks';
import type { BestiaryEntry } from '../game/features/bestiaryCatalog';

// --- Hero JSON groups (split by role for easy balancing) ---
import fightersJson from './heroes/fighters.json';
import assassinsJson from './heroes/assassins.json';
import marksmenJson from './heroes/marksmen.json';
import magesJson from './heroes/mages.json';
import summonersJson from './heroes/summoners.json';
import hybridsJson from './heroes/hybrids.json';
import supportsJson from './heroes/supports.json';
import heroesMetaJson from './heroes/meta.json';

// --- Attack JSON groups ---
import coreHeroAttacksJson from './attacks/coreHeroes.json';
import wave1HeroAttacksJson from './attacks/wave1Heroes.json';
import wave2HeroAttacksJson from './attacks/wave2Heroes.json';
import enemyAttacksJson from './attacks/enemyAttacks.json';

// --- Enemy & Boss JSON groups ---
import commonEnemiesJson from './enemies/commonEnemies.json';
import advancedEnemiesJson from './enemies/advancedEnemies.json';
import bossesJson from './enemies/bosses.json';
import enemiesMetaJson from './enemies/meta.json';

type JsonHexPalette = Partial<Record<keyof FighterPalette, string | number>>;

export interface RoleFilterMeta {
  id: 'all' | HeroRole;
  label: string;
  color: string;
}

export interface GameModeMeta {
  id: GameMode;
  name: string;
  subtitle: string;
  badge: string;
}

/** Converts "#rrggbb" or "0xrrggbb" or numeric hex into PixiJS integer color. */
export function parseHexColor(value: string | number | undefined, fallback = 0xffffff): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/^#/, '').replace(/^0x/i, '');
    const parsed = Number.parseInt(cleaned, 16);
    if (Number.isFinite(parsed)) return parsed >>> 0;
  }
  return fallback;
}

function hydratePalette(raw: JsonHexPalette): FighterPalette {
  const palette: FighterPalette = {
    core: parseHexColor(raw.core, 0x0b0e14),
    outline: parseHexColor(raw.outline, 0xffffff),
    glow: parseHexColor(raw.glow, 0x38bdf8),
    slashOuter: parseHexColor(raw.slashOuter, 0x0284c7),
    slashMid: parseHexColor(raw.slashMid, 0x38bdf8),
    slashCore: parseHexColor(raw.slashCore, 0xffffff),
    eye: parseHexColor(raw.eye, 0xffffff),
    aura: parseHexColor(raw.aura, 0x38bdf8),
    bladeEdge: parseHexColor(raw.bladeEdge, 0xe0f2fe),
    bladeHilt: parseHexColor(raw.bladeHilt, 0x334155),
  };
  if (raw.coreShadow !== undefined) palette.coreShadow = parseHexColor(raw.coreShadow, palette.core);
  if (raw.coreHighlight !== undefined) palette.coreHighlight = parseHexColor(raw.coreHighlight, palette.core);
  if (raw.scarfPrimary !== undefined) {
    palette.scarfPrimary = parseHexColor(raw.scarfPrimary);
  }
  if (raw.scarfTrim !== undefined) {
    palette.scarfTrim = parseHexColor(raw.scarfTrim);
  }
  return palette;
}

function loadHeroDefinitions(): Record<CharacterId, CharacterDefinition> {
  const merged = {
    ...fightersJson,
    ...assassinsJson,
    ...marksmenJson,
    ...magesJson,
    ...summonersJson,
    ...hybridsJson,
    ...supportsJson,
  } as unknown as Record<string, Omit<CharacterDefinition, 'palette'> & { palette: JsonHexPalette }>;

  const result = {} as Record<CharacterId, CharacterDefinition>;
  for (const [id, raw] of Object.entries(merged)) {
    result[id as CharacterId] = {
      ...raw,
      id: id as CharacterId,
      palette: hydratePalette(raw.palette),
    };
  }
  return result;
}

function loadBestiaryCatalog(): Record<Exclude<EnemyArchetype, 'duelist'>, BestiaryEntry> {
  const merged = {
    ...commonEnemiesJson,
    ...advancedEnemiesJson,
    ...bossesJson,
  } as unknown as Record<string, Omit<BestiaryEntry, 'palette'> & { palette: JsonHexPalette }>;

  const result = {} as Record<Exclude<EnemyArchetype, 'duelist'>, BestiaryEntry>;
  for (const [id, raw] of Object.entries(merged)) {
    result[id as Exclude<EnemyArchetype, 'duelist'>] = {
      ...raw,
      id: id as Exclude<EnemyArchetype, 'duelist'>,
      palette: hydratePalette(raw.palette),
    };
  }
  return result;
}

export const DATA_HERO_META = {
  maxDifficultyStars: heroesMetaJson.maxDifficultyStars,
  maxStatRating: heroesMetaJson.maxStatRating,
  rosterOrder: heroesMetaJson.rosterOrder as CharacterId[],
  roleFilters: heroesMetaJson.roleFilters as RoleFilterMeta[],
  gameModes: heroesMetaJson.gameModes as GameModeMeta[],
};

export const DATA_HERO_DEFINITIONS: Record<CharacterId, CharacterDefinition> = loadHeroDefinitions();

export const DATA_HERO_LIST: CharacterDefinition[] = DATA_HERO_META.rosterOrder
  .map((id) => DATA_HERO_DEFINITIONS[id])
  .filter((entry): entry is CharacterDefinition => Boolean(entry));

export const DATA_WAVE1_ATTACKS: Record<string, AttackSpec> =
  wave1HeroAttacksJson as unknown as Record<string, AttackSpec>;

export const DATA_WAVE2_ATTACKS: Record<string, AttackSpec> =
  wave2HeroAttacksJson as unknown as Record<string, AttackSpec>;

export const DATA_PLAYER_ATTACKS: Record<string, AttackSpec> = {
  ...(coreHeroAttacksJson as unknown as Record<string, AttackSpec>),
  ...DATA_WAVE1_ATTACKS,
  ...DATA_WAVE2_ATTACKS,
};

export const DATA_ENEMY_SKILL_ATTACKS: Record<string, AttackSpec> =
  enemyAttacksJson.skills as unknown as Record<string, AttackSpec>;

export const DATA_ENEMY_ATTACKS: Record<string, AttackSpec> = {
  ...(enemyAttacksJson.base as unknown as Record<string, AttackSpec>),
  ...DATA_ENEMY_SKILL_ATTACKS,
};

export const DATA_BESTIARY_CATALOG: Record<Exclude<EnemyArchetype, 'duelist'>, BestiaryEntry> =
  loadBestiaryCatalog();

export const DATA_BESTIARY_LIST: BestiaryEntry[] = (
  enemiesMetaJson.bestiaryOrder as Array<Exclude<EnemyArchetype, 'duelist'>>
)
  .map((id) => DATA_BESTIARY_CATALOG[id])
  .filter((entry): entry is BestiaryEntry => Boolean(entry));
