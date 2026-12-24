import { CHARACTER_DEFINITIONS } from '../classes';
import type { CharacterId } from '../types';
import { GEAR_BY_ID } from './gearCatalog';
import { computeHeroStatsWithLoadout } from './gearEngine';
import type { GearSlotType, HeroLoadout, ItemRarity, RuneSlotColor } from './gearTypes';
import {
  type HeroCircuitState,
  CIRCUIT_NODE_BY_ID,
  getCircuitSpentPoints,
} from './heroCircuitGrid';
import { computeHeroPowerRating, getHeroLevel } from './heroProgression';
import { isHeroOwned } from './heroTierSystem';

export const PARTY_PRESET_COUNT = 4;
const MAX_PRESET_NAME_LEN = 24;

export interface SoloPartyPresetSlot {
  name: string;
  leader: CharacterId;
  reserve: CharacterId | null;
}

export interface HeroCombatPowerBreakdown {
  heroId: CharacterId;
  level: number;
  basePower: number;
  gearPower: number;
  circuitPower: number;
  totalPower: number;
  gearCount: number;
  runeCount: number;
  circuitPoints: number;
  hp: number;
  atk: number;
  critPct: number;
  speedPct: number;
  defenseIndex: number;
}

export interface TeamCombatPowerSummary {
  leader: HeroCombatPowerBreakdown;
  reserve: HeroCombatPowerBreakdown | null;
  totalPower: number;
  powerRankLabel: string;
  powerRankHex: string;
  synergyTags: string[];
}

const GEAR_SLOTS: readonly GearSlotType[] = ['weapon', 'armor', 'mobility', 'core'];
const RUNE_COLORS: readonly RuneSlotColor[] = ['crimson', 'azure', 'amber'];

const RARITY_PASSIVE_BONUS: Record<ItemRarity, number> = {
  common: 4,
  rare: 10,
  epic: 22,
  legendary: 38,
  mythic: 60,
  rainbow: 85,
};

function sanitizePresetName(raw: unknown, index: number): string {
  if (typeof raw !== 'string') return `Đội Hình ${index + 1}`;
  const trimmed = raw.trim().slice(0, MAX_PRESET_NAME_LEN);
  return trimmed || `Đội Hình ${index + 1}`;
}

export function createDefaultPartyPresets(
  leader: CharacterId,
  reserve: CharacterId | null
): SoloPartyPresetSlot[] {
  const safeReserve = reserve && reserve !== leader ? reserve : null;
  return Array.from({ length: PARTY_PRESET_COUNT }, (_, idx) => ({
    name: `Đội Hình ${idx + 1}`,
    leader,
    reserve: idx === 0 ? safeReserve : null,
  }));
}

export function sanitizePartyPresets(
  rawPresets: unknown,
  rawActiveIndex: unknown,
  fallbackLeader: CharacterId,
  fallbackReserve: CharacterId | null,
  heroLevels: Partial<Record<CharacterId, number>>,
  heroCopies: Partial<Record<CharacterId, number>>
): { presets: SoloPartyPresetSlot[]; activeIndex: number } {
  const isOwnedPlayable = (id: unknown): id is CharacterId => {
    if (typeof id !== 'string') return false;
    const def = CHARACTER_DEFINITIONS[id as CharacterId];
    if (!def?.playable) return false;
    return isHeroOwned(id as CharacterId, heroLevels, heroCopies, def.tier);
  };

  const validFallbackLeader = isOwnedPlayable(fallbackLeader) ? fallbackLeader : 'kazetsu';
  const validFallbackReserve =
    isOwnedPlayable(fallbackReserve) && fallbackReserve !== validFallbackLeader
      ? fallbackReserve
      : null;

  const hasValidRaw = Array.isArray(rawPresets) && rawPresets.length > 0;
  const activeIndex =
    typeof rawActiveIndex === 'number' &&
    Number.isInteger(rawActiveIndex) &&
    rawActiveIndex >= 0 &&
    rawActiveIndex < PARTY_PRESET_COUNT
      ? rawActiveIndex
      : 0;

  if (!hasValidRaw) {
    return {
      presets: createDefaultPartyPresets(validFallbackLeader, validFallbackReserve),
      activeIndex: 0,
    };
  }

  const presets: SoloPartyPresetSlot[] = Array.from({ length: PARTY_PRESET_COUNT }, (_, idx) => {
    const entry = rawPresets[idx];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return {
        name: `Đội Hình ${idx + 1}`,
        leader: validFallbackLeader,
        reserve: idx === activeIndex ? validFallbackReserve : null,
      };
    }
    const obj = entry as Partial<SoloPartyPresetSlot>;
    const leader = isOwnedPlayable(obj.leader) ? obj.leader : validFallbackLeader;
    const reserve =
      isOwnedPlayable(obj.reserve) && obj.reserve !== leader ? obj.reserve : null;
    return {
      name: sanitizePresetName(obj.name, idx),
      leader,
      reserve,
    };
  });

  // Preserve active leader/reserve authority when loading older saves without presets
  if (!presets[activeIndex]) {
    presets[activeIndex] = {
      name: `Đội Hình ${activeIndex + 1}`,
      leader: validFallbackLeader,
      reserve: validFallbackReserve,
    };
  }

  return { presets, activeIndex };
}

function scoreStatsIndex(
  stats: ReturnType<typeof computeHeroStatsWithLoadout>,
  baseMaxHp: number,
  baseAtk: number
): number {
  const safeBaseAtk = Math.max(1, baseAtk);
  const safeBaseHp = Math.max(1, baseMaxHp);

  // Effective DPS Index
  const critMult = 1 + stats.critRate * Math.max(0, stats.critDamage - 1);
  const penMult =
    1 + stats.armorPenPct * 0.28 + stats.magicPenPct * 0.24 + stats.trueDamageChance * 0.35;
  const skillFactor = 1 + (stats.skillDmgMult - 1) * 0.5 + stats.cdrPct * 0.42;
  const dpsIndex =
    (stats.effectiveAtk / safeBaseAtk) *
    stats.attackSpeedMult *
    critMult *
    penMult *
    skillFactor *
    185;

  // Effective HP (EHP) Index
  const avgArmor = (stats.armor + stats.magicArmor) * 0.5;
  const armorEhpFactor = 1 / (1 - Math.min(0.75, Math.max(0, avgArmor) / (Math.max(0, avgArmor) + 100)));
  const sustainFactor =
    1 +
    stats.lifestealPct * 1.1 +
    stats.burstMitigationPct * 0.38 +
    stats.critResistPct * 0.24 +
    stats.hpRegenPctPerSec * 12 +
    stats.killHealPct * 0.32 +
    stats.reflectPct * 0.22;
  const ehpIndex =
    ((stats.maxHp * (1 + stats.openingShieldPct * 0.75)) / safeBaseHp) *
    armorEhpFactor *
    sustainFactor *
    145;

  // Mobility, resource, and utility index
  const utilityIndex =
    (stats.moveSpeed / 330) * 42 +
    stats.energyGainMult * 28 +
    stats.energyRegenPerSec * 8 +
    stats.stunResistPct * 35 +
    (stats.guardBreakMult - 1) * 55;

  return dpsIndex + ehpIndex + utilityIndex;
}

export function computeHeroTotalCombatPower(
  heroId: CharacterId,
  loadout?: HeroLoadout | null,
  heroLevel = 1,
  circuitState?: HeroCircuitState | null
): HeroCombatPowerBreakdown {
  const def = CHARACTER_DEFINITIONS[heroId];
  const level = getHeroLevel(heroId, { [heroId]: heroLevel });
  const basePower = computeHeroPowerRating(heroId, level).current;

  const bare = computeHeroStatsWithLoadout(heroId, null, level, null);
  const withGear = computeHeroStatsWithLoadout(heroId, loadout ?? null, level, null);
  const full = computeHeroStatsWithLoadout(heroId, loadout ?? null, level, circuitState ?? null);

  const bareScore = scoreStatsIndex(bare, def.stats.maxHp, def.stats.baseAtk);
  const gearScore = scoreStatsIndex(withGear, def.stats.maxHp, def.stats.baseAtk);
  const fullScore = scoreStatsIndex(full, def.stats.maxHp, def.stats.baseAtk);

  let gearCount = 0;
  let runeCount = 0;
  let rarityPassiveBonus = 0;
  if (loadout) {
    for (const slot of GEAR_SLOTS) {
      const id = loadout.slots[slot];
      if (!id) continue;
      gearCount += 1;
      const item = GEAR_BY_ID[id];
      if (item?.passiveTitle) {
        rarityPassiveBonus += RARITY_PASSIVE_BONUS[item.rarity] ?? 10;
      }
    }
    for (const color of RUNE_COLORS) {
      if (loadout.runes[color]) runeCount += 1;
    }
  }

  const circuitPoints = getCircuitSpentPoints(circuitState);
  let tacticalPoints = 0;
  if (circuitState?.unlockedNodes?.length) {
    for (const id of circuitState.unlockedNodes) {
      const node = CIRCUIT_NODE_BY_ID[id];
      if (node?.tactical) tacticalPoints += node.pointCost;
    }
  }

  const gearPower = Math.max(0, Math.round(gearScore - bareScore)) + rarityPassiveBonus;
  const circuitPower = Math.max(0, Math.round(fullScore - gearScore)) + tacticalPoints * 18;
  const totalPower = basePower + gearPower + circuitPower;

  return {
    heroId,
    level,
    basePower,
    gearPower,
    circuitPower,
    totalPower,
    gearCount,
    runeCount,
    circuitPoints,
    hp: full.maxHp,
    atk: full.effectiveAtk,
    critPct: Math.round(full.critRate * 100),
    speedPct: Math.round(((full.attackSpeedMult * 0.62 + (full.moveSpeed / 330) * 0.38)) * 100),
    defenseIndex: Math.round(full.armor * 0.65 + full.magicArmor * 0.35),
  };
}

function getTeamPowerRank(totalPower: number, hasReserve: boolean): { label: string; hex: string } {
  if (!hasReserve) {
    if (totalPower >= 1450) return { label: 'S+', hex: '#f43f5e' };
    if (totalPower >= 1250) return { label: 'S', hex: '#f59e0b' };
    if (totalPower >= 1000) return { label: 'A+', hex: '#38bdf8' };
    if (totalPower >= 780) return { label: 'A', hex: '#34d399' };
    return { label: 'B', hex: '#94a3b8' };
  }
  if (totalPower >= 2900) return { label: 'SS', hex: '#facc15' };
  if (totalPower >= 2500) return { label: 'S+', hex: '#f43f5e' };
  if (totalPower >= 2100) return { label: 'S', hex: '#f59e0b' };
  if (totalPower >= 1750) return { label: 'A+', hex: '#38bdf8' };
  if (totalPower >= 1400) return { label: 'A', hex: '#34d399' };
  return { label: 'B', hex: '#94a3b8' };
}

export function computeTeamCombatPower(
  leaderId: CharacterId,
  reserveId: CharacterId | null,
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>,
  heroLevels: Partial<Record<CharacterId, number>>,
  heroCircuits: Partial<Record<CharacterId, HeroCircuitState>>
): TeamCombatPowerSummary {
  const leader = computeHeroTotalCombatPower(
    leaderId,
    heroLoadouts[leaderId] ?? null,
    getHeroLevel(leaderId, heroLevels),
    heroCircuits[leaderId] ?? null
  );

  const validReserveId = reserveId && reserveId !== leaderId ? reserveId : null;
  const reserve = validReserveId
    ? computeHeroTotalCombatPower(
        validReserveId,
        heroLoadouts[validReserveId] ?? null,
        getHeroLevel(validReserveId, heroLevels),
        heroCircuits[validReserveId] ?? null
      )
    : null;

  const totalPower = leader.totalPower + (reserve?.totalPower ?? 0);
  const rank = getTeamPowerRank(totalPower, Boolean(reserve));

  const synergyTags: string[] = [];
  if (!reserve) {
    synergyTags.push('Đơn Đấu');
  } else {
    synergyTags.push('Đội 2 Tướng');
    const lDef = CHARACTER_DEFINITIONS[leaderId];
    const rDef = CHARACTER_DEFINITIONS[reserve.heroId];
    if (lDef && rDef) {
      const lSup = lDef.role === 'support' || Boolean(lDef.secondaryRoles?.includes('support'));
      const rSup = rDef.role === 'support' || Boolean(rDef.secondaryRoles?.includes('support'));
      if ((lSup || rSup) && lDef.role !== rDef.role) {
        synergyTags.push('Trợ Thủ + Chủ Lực');
      }
      if (leaderId === 'mscapetank' || reserve.heroId === 'mscapetank') {
        synergyTags.push('Hộ Vệ Xe Tăng');
      }
      if (leaderId === 'lortencha' || reserve.heroId === 'lortencha') {
        synergyTags.push('Tăng Nhịp Q');
      }
      if (leaderId === 'pilera' || reserve.heroId === 'pilera') {
        synergyTags.push('Trụ Hồi Phục');
      }
      if (lDef.stats.damageType !== rDef.stats.damageType) {
        synergyTags.push('Song Hệ VL + Phép');
      }
      const roles = new Set([lDef.role, rDef.role]);
      const isTanky = (d: typeof lDef) =>
        d.stats.maxHp >= 255 || d.stats.armor >= 18 || d.role === 'fighter';
      const isBurst = (d: typeof lDef) =>
        d.role === 'assassin' || d.role === 'marksman' || d.role === 'mage';
      if ((isTanky(lDef) && isBurst(rDef)) || (isTanky(rDef) && isBurst(lDef))) {
        synergyTags.push('Công + Thủ');
      }
      const isRanged = (d: typeof lDef) =>
        d.role === 'marksman' || d.role === 'mage' || d.role === 'summoner' || d.role === 'support';
      const isMelee = (d: typeof lDef) =>
        d.role === 'assassin' || d.role === 'fighter' || d.role === 'hybrid';
      if ((isMelee(lDef) && isRanged(rDef)) || (isMelee(rDef) && isRanged(lDef))) {
        synergyTags.push('Áp Sát + Tầm Xa');
      } else if (roles.size === 1) {
        synergyTags.push(`Song ${lDef.roleLabelVi}`);
      }
    }
  }

  return {
    leader,
    reserve,
    totalPower,
    powerRankLabel: rank.label,
    powerRankHex: rank.hex,
    synergyTags,
  };
}
