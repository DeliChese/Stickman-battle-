import { EnemyArchetype, FighterPalette } from '../types';
import { DATA_BESTIARY_CATALOG, DATA_BESTIARY_LIST } from '../../data/dataRegistry';

export type BestiaryCategory = 'common' | 'advanced' | 'boss';

export interface EnemySkillEntry {
  name: string;
  tag: 'Cận Chiến' | 'Tầm Xa' | 'Địa Hình' | 'Khống Chế' | 'Hỗ Trợ' | 'Nội Tại' | 'Phase 2';
  description: string;
}

export interface BestiaryEntry {
  id: Exclude<EnemyArchetype, 'duelist'>;
  code: string;
  name: string;
  titleVi: string;
  category: BestiaryCategory;
  categoryLabelVi: string;
  threatStars: 1 | 2 | 3 | 4 | 5;
  firstSeenHint: string;
  weaponLabel: string;
  accentHex: string;
  palette: FighterPalette;
  baseStats: {
    hp: number;
    atk: number;
    armor: number;
    magicArmor: number;
    speed: number;
    dodgePct: number;
    blockPct: number;
    guardHp: number;
  };
  skills: EnemySkillEntry[];
  counterTip: string;
  lore: string;
}

export interface BestiaryDiscoveryRecord {
  discoveredAt: number;
  encounters: number;
  kills: number;
}

export type BestiaryProgressData = Partial<
  Record<Exclude<EnemyArchetype, 'duelist'>, BestiaryDiscoveryRecord>
>;

/**
 * Bestiary catalog loaded from modular JSON files:
 * `src/data/enemies/{commonEnemies,advancedEnemies,bosses,meta}.json`
 */
export const BESTIARY_CATALOG: Record<Exclude<EnemyArchetype, 'duelist'>, BestiaryEntry> =
  DATA_BESTIARY_CATALOG;

export const BESTIARY_LIST: BestiaryEntry[] = DATA_BESTIARY_LIST;

export const BERSERKER_ENEMY_PALETTE: FighterPalette = BESTIARY_CATALOG.berserker.palette;
export const CRYOMANCER_ENEMY_PALETTE: FighterPalette = BESTIARY_CATALOG.cryomancer.palette;
export const CHRONO_WARDEN_PALETTE: FighterPalette = BESTIARY_CATALOG.chrono_warden.palette;
export const NECRO_SUMMONER_PALETTE: FighterPalette = BESTIARY_CATALOG.necro_summoner.palette;
export const SKY_STALKER_PALETTE: FighterPalette = BESTIARY_CATALOG.sky_stalker.palette;
export const IGNIS_BOSS_PALETTE: FighterPalette = BESTIARY_CATALOG.boss_ignis.palette;

export function isTrackableBestiaryArchetype(
  archetype: EnemyArchetype
): archetype is Exclude<EnemyArchetype, 'duelist'> {
  return archetype !== 'duelist' && archetype in BESTIARY_CATALOG;
}

export function sanitizeBestiaryProgress(
  raw?: Partial<Record<string, Partial<BestiaryDiscoveryRecord>>> | null
): BestiaryProgressData {
  const clean: BestiaryProgressData = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const entry of BESTIARY_LIST) {
    const rec = raw[entry.id];
    if (!rec || typeof rec !== 'object') continue;
    const encounters = Math.max(1, Math.floor(Number(rec.encounters ?? 1)));
    const kills = Math.max(0, Math.floor(Number(rec.kills ?? 0)));
    const discoveredAt = Number(rec.discoveredAt ?? Date.now());
    clean[entry.id] = {
      discoveredAt: Number.isFinite(discoveredAt) ? discoveredAt : Date.now(),
      encounters,
      kills,
    };
  }
  return clean;
}
