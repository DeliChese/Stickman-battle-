import { CHARACTER_DEFINITIONS } from '../classes';
import { CharacterId, EnemyArchetype } from '../types';
import {
  GEAR_BY_ID,
  GEAR_CATALOG_LIST,
  RUNE_BY_ID,
  RUNE_CATALOG_LIST,
  RAINBOW_CARDS,
  cloneLoadout,
} from './gearCatalog';
import {
  GachaPityState,
  GachaPullResult,
  GearSlotType,
  GearStatModifiers,
  HeroLoadout,
  InventoryState,
  StandardItemRarity,
  isLimitedGearRarity,
  OpponentGearSnapshot,
  RuneSlotColor,
  ShopRotationState,
  StatDiffEntry,
} from './gearTypes';
import { getHeroLevelBonuses } from './heroProgression';
import {
  HeroCircuitState,
  computeCircuitModifiers,
} from './heroCircuitGrid';

// ==================== ECONOMY & GACHA CONSTANTS ====================
export const GACHA_SINGLE_COST = 220;
export const GACHA_TEN_COST = 1980; // 10% discount for x10 (hardened economy)
export const SHOP_REFRESH_COST = 135;
export const SALVAGE_REFUND_RATE = 0.3;
export const MAX_MYTHICS_PER_LOADOUT = 1;
export const RAINBOW_DROP_RATE = 0.0001;

export const EPIC_PITY_THRESHOLD = 10;
export const LEGENDARY_PITY_THRESHOLD = 30;

export const DEFAULT_GACHA_PITY: GachaPityState = {
  pullsSinceEpic: 0,
  pullsSinceLegendary: 0,
  totalPulls: 0,
};

export interface ComputedPlayerStats {
  maxHp: number;
  baseAtk: number;
  effectiveAtk: number;
  armor: number;
  magicArmor: number;
  critRate: number;
  critDamage: number;
  moveSpeed: number;
  damageMult: number;
  reachMult: number;
  attackSpeedMult: number;
  cooldownMult: number;
  cdrPct: number;
  bladeLengthMult: number;
  bladeCurvature: number;
  vfxScale: number;
  dodgeSpeedMult: number;
  energyGainMult: number;
  lifestealPct: number;
  armorPenPct: number;
  magicPenPct: number;
  // Special gear passives / trade-offs
  skillHpCostPct: number;
  killHealPct: number;
  openingShieldPct: number;
  onHitBurnDps: number;
  onHitSlowSec: number;
  onHitAttackSlowSec: number;
  lowHpDmgBonus: number;
  reflectPct: number;
  // Hero-specific 5-level passive progression multipliers
  heroLevel: number;
  skillDmgMult: number;
  guardBreakMult: number;
  passiveProcMult: number;
  energyOnHitBonus: number;
  // Universal Tri-Axis Circuit Grid bonuses
  deflectPostureBonusPct: number;
  deflectEnergyBonus: number;
  // Expanded defense, anti-burst, anti-crit, tenacity, true dmg & regen stats
  burstMitigationPct: number;
  critResistPct: number;
  stunResistPct: number;
  trueDamageChance: number;
  hpRegenPctPerSec: number;
  energyRegenPerSec: number;
  // Support Specialization bonuses
  allyHealPowerPct: number;
  allyShieldPowerPct: number;
  auraRadiusPct: number;
  energySharePct: number;
  guardianMitigationPct: number;
}

const GEAR_SLOTS: GearSlotType[] = ['weapon', 'armor', 'mobility', 'core'];
const RUNE_COLORS: RuneSlotColor[] = ['crimson', 'azure', 'amber'];

export function collectLoadoutModifiers(loadout: HeroLoadout): GearStatModifiers {
  const agg: Required<GearStatModifiers> = {
    flatHp: 0,
    hpPct: 0,
    atkPct: 0,
    armor: 0,
    magicArmor: 0,
    critRate: 0,
    critDamage: 0,
    moveSpeedFlat: 0,
    moveSpeedPct: 0,
    dodgeSpeedPct: 0,
    attackSpeedPct: 0,
    cdrPct: 0,
    energyGainPct: 0,
    lifestealPct: 0,
    armorPenPct: 0,
    magicPenPct: 0,
    skillHpCostPct: 0,
    killHealPct: 0,
    openingShieldPct: 0,
    onHitBurnDps: 0,
    onHitSlowSec: 0,
    onHitAttackSlowSec: 0,
    lowHpDmgBonus: 0,
    reflectPct: 0,
    burstMitigationPct: 0,
    critResistPct: 0,
    stunResistPct: 0,
    trueDamageChance: 0,
    hpRegenPctPerSec: 0,
    energyRegenPerSec: 0,
  };

  const add = (m?: GearStatModifiers) => {
    if (!m) return;
    if (m.flatHp) agg.flatHp += m.flatHp;
    if (m.hpPct) agg.hpPct += m.hpPct;
    if (m.atkPct) agg.atkPct += m.atkPct;
    if (m.armor) agg.armor += m.armor;
    if (m.magicArmor) agg.magicArmor += m.magicArmor;
    if (m.critRate) agg.critRate += m.critRate;
    if (m.critDamage) agg.critDamage += m.critDamage;
    if (m.moveSpeedFlat) agg.moveSpeedFlat += m.moveSpeedFlat;
    if (m.moveSpeedPct) agg.moveSpeedPct += m.moveSpeedPct;
    if (m.dodgeSpeedPct) agg.dodgeSpeedPct += m.dodgeSpeedPct;
    if (m.attackSpeedPct) agg.attackSpeedPct += m.attackSpeedPct;
    if (m.cdrPct) agg.cdrPct += m.cdrPct;
    if (m.energyGainPct) agg.energyGainPct += m.energyGainPct;
    if (m.lifestealPct) agg.lifestealPct += m.lifestealPct;
    if (m.armorPenPct) agg.armorPenPct += m.armorPenPct;
    if (m.magicPenPct) agg.magicPenPct += m.magicPenPct;
    if (m.skillHpCostPct) agg.skillHpCostPct += m.skillHpCostPct;
    if (m.killHealPct) agg.killHealPct += m.killHealPct;
    if (m.openingShieldPct) agg.openingShieldPct += m.openingShieldPct;
    if (m.onHitBurnDps) agg.onHitBurnDps = Math.max(agg.onHitBurnDps, m.onHitBurnDps);
    if (m.onHitSlowSec) agg.onHitSlowSec = Math.max(agg.onHitSlowSec, m.onHitSlowSec);
    if (m.onHitAttackSlowSec) agg.onHitAttackSlowSec = Math.max(agg.onHitAttackSlowSec, m.onHitAttackSlowSec);
    if (m.lowHpDmgBonus) agg.lowHpDmgBonus += m.lowHpDmgBonus;
    if (m.reflectPct) agg.reflectPct += m.reflectPct;
    if (m.burstMitigationPct) agg.burstMitigationPct += m.burstMitigationPct;
    if (m.critResistPct) agg.critResistPct += m.critResistPct;
    if (m.stunResistPct) agg.stunResistPct += m.stunResistPct;
    if (m.trueDamageChance) agg.trueDamageChance += m.trueDamageChance;
    if (m.hpRegenPctPerSec) agg.hpRegenPctPerSec += m.hpRegenPctPerSec;
    if (m.energyRegenPerSec) agg.energyRegenPerSec += m.energyRegenPerSec;
  };

  for (const slot of GEAR_SLOTS) {
    const id = loadout.slots[slot];
    const gear = id ? GEAR_BY_ID[id] : undefined;
    if (gear) {
      add(gear.stats);
      add(gear.hiddenStats);
    }
  }
  for (const color of RUNE_COLORS) {
    const id = loadout.runes[color];
    if (id && RUNE_BY_ID[id]) add(RUNE_BY_ID[id].stats);
  }

  return agg;
}

export const ANTI_INFLATION_STAT_CAPS = Object.freeze({
  critRate: 0.80,
  critDamage: 2.80,
  attackSpeedMult: 1.65,
  cdrPct: 0.40,
  lifestealPct: 0.25,
  armorPenPct: 0.50,
  magicPenPct: 0.50,
  openingShieldPct: 0.45,
  reflectPct: 0.20,
  killHealPct: 0.35,
  skillHpCostPct: 0.15,
  burstMitigationPct: 0.45,
  critResistPct: 0.45,
  stunResistPct: 0.50,
  trueDamageChance: 0.35,
  hpRegenPctPerSec: 0.025,
  energyRegenPerSec: 8.0,
});

export type StatCapKey = keyof typeof ANTI_INFLATION_STAT_CAPS;

export interface StatCapAuditEntry {
  key: StatCapKey;
  label: string;
  shortLabel: string;
  unit: 'pct' | 'mult' | 'rate' | 'pctPerSec';
  raw: number;
  effective: number;
  cap: number;
  overcap: number;
  status: 'normal' | 'capped' | 'overcapped';
  effectiveText: string;
  capText: string;
  overcapText: string;
  fillRatio: number;
}

function formatCapMetric(val: number, unit: 'pct' | 'mult' | 'rate' | 'pctPerSec'): string {
  if (unit === 'mult') return `${val.toFixed(2)}×`;
  if (unit === 'rate') return `${Number(val.toFixed(1))}/s`;
  if (unit === 'pctPerSec') return `${Number((val * 100).toFixed(1))}%/s`;
  return `${Math.round(val * 100)}%`;
}

export function computeHeroStatCapAudit(
  characterId: CharacterId,
  loadout?: HeroLoadout | null,
  heroLevel = 1,
  circuitState?: HeroCircuitState | null
): StatCapAuditEntry[] {
  const base = CHARACTER_DEFINITIONS[characterId].stats;
  const lvBonus = getHeroLevelBonuses(characterId, heroLevel);
  const cMods = computeCircuitModifiers(circuitState);
  const safeLoadout = loadout ?? {
    slots: { weapon: null, armor: null, mobility: null, core: null },
    runes: { crimson: null, azure: null, amber: null },
  };
  const m = collectLoadoutModifiers(safeLoadout);

  const rawValues: Record<StatCapKey, number> = {
    critRate: Math.max(0, base.critRate + lvBonus.critRate + (m.critRate ?? 0) + cMods.critRate),
    critDamage: Math.max(1.2, base.critDamage + lvBonus.critDamage + (m.critDamage ?? 0) + cMods.critDamage),
    attackSpeedMult: Math.max(
      0.55,
      Number((base.attackSpeedMult * (1 + lvBonus.attackSpeedPct + (m.attackSpeedPct ?? 0) + cMods.attackSpeedPct)).toFixed(3))
    ),
    cdrPct: Math.max(0, lvBonus.cdrPct + (m.cdrPct ?? 0) + cMods.cdrPct),
    lifestealPct: Math.max(0, lvBonus.lifestealBonus + (m.lifestealPct ?? 0) + cMods.lifestealPct),
    armorPenPct: Math.max(0, (base.armorPenPct ?? 0) + (m.armorPenPct ?? 0) + cMods.armorPenPct),
    magicPenPct: Math.max(0, (m.magicPenPct ?? 0) + cMods.magicPenPct),
    openingShieldPct: Math.max(0, (m.openingShieldPct ?? 0) + cMods.openingShieldPct),
    reflectPct: Math.max(0, (m.reflectPct ?? 0) + cMods.reflectPct),
    killHealPct: Math.max(0, (m.killHealPct ?? 0) + cMods.killHealPct),
    skillHpCostPct: Math.max(0, (m.skillHpCostPct ?? 0) + cMods.skillHpCostPct),
    burstMitigationPct: Math.max(0, (m.burstMitigationPct ?? 0) + cMods.burstMitigationPct),
    critResistPct: Math.max(0, (m.critResistPct ?? 0) + cMods.critResistPct),
    stunResistPct: Math.max(0, (m.stunResistPct ?? 0) + cMods.stunResistPct),
    trueDamageChance: Math.max(0, (base.trueDamageChance ?? 0) + (m.trueDamageChance ?? 0) + cMods.trueDamageChance),
    hpRegenPctPerSec: Math.max(0, (m.hpRegenPctPerSec ?? 0) + cMods.hpRegenPctPerSec),
    energyRegenPerSec: Math.max(0, (m.energyRegenPerSec ?? 0) + cMods.energyRegenPerSec),
  };

  const defs: Array<{ key: StatCapKey; label: string; shortLabel: string; unit: StatCapAuditEntry['unit'] }> = [
    { key: 'cdrPct', label: 'Giảm Hồi Chiêu', shortLabel: 'CDR', unit: 'pct' },
    { key: 'critRate', label: 'Tỉ Lệ Chí Mạng', shortLabel: 'CRIT', unit: 'pct' },
    { key: 'attackSpeedMult', label: 'Tốc Độ Đánh', shortLabel: 'Tốc Đánh', unit: 'mult' },
    { key: 'critDamage', label: 'ST Chí Mạng', shortLabel: 'ST CRIT', unit: 'pct' },
    { key: 'armorPenPct', label: 'Xuyên Giáp VL', shortLabel: 'Xuyên Giáp', unit: 'pct' },
    { key: 'magicPenPct', label: 'Xuyên Giáp Phép', shortLabel: 'Xuyên GP', unit: 'pct' },
    { key: 'lifestealPct', label: 'Hút Máu', shortLabel: 'Hút Máu', unit: 'pct' },
    { key: 'openingShieldPct', label: 'Khiên Khởi Trận', shortLabel: 'Khiên ĐT', unit: 'pct' },
    { key: 'reflectPct', label: 'Phản Sát Thương', shortLabel: 'Phản ST', unit: 'pct' },
    { key: 'killHealPct', label: 'Hồi Máu Khi Hạ', shortLabel: 'Hồi Khi Hạ', unit: 'pct' },
    { key: 'skillHpCostPct', label: 'HP Tiêu Hao Chiêu', shortLabel: 'HP Chiêu', unit: 'pct' },
    { key: 'burstMitigationPct', label: 'Chống Sốc ST', shortLabel: 'Chống Sốc', unit: 'pct' },
    { key: 'critResistPct', label: 'Chống CRIT', shortLabel: 'Chống CRIT', unit: 'pct' },
    { key: 'stunResistPct', label: 'Kháng Choáng', shortLabel: 'Kháng Choáng', unit: 'pct' },
    { key: 'trueDamageChance', label: 'Tỉ Lệ ST Chuẩn', shortLabel: 'ST Chuẩn', unit: 'pct' },
    { key: 'hpRegenPctPerSec', label: 'Hồi Máu/Giây', shortLabel: 'Hồi HP/s', unit: 'pctPerSec' },
    { key: 'energyRegenPerSec', label: 'Hồi NL/Mana/Giây', shortLabel: 'Hồi NL/s', unit: 'rate' },
  ];

  const eps = 0.0005;
  return defs.map(({ key, label, shortLabel, unit }) => {
    const cap = ANTI_INFLATION_STAT_CAPS[key];
    const raw = rawValues[key];
    const effective = Math.min(cap, raw);
    const overcap = Math.max(0, raw - cap);
    const isOver = overcap > eps;
    const isAtCap = !isOver && Math.abs(raw - cap) <= eps;
    const status: StatCapAuditEntry['status'] = isOver ? 'overcapped' : isAtCap ? 'capped' : 'normal';
    const overcapText = isOver
      ? unit === 'mult'
        ? `+${overcap.toFixed(2)}×`
        : unit === 'rate'
        ? `+${Number(overcap.toFixed(1))}/s`
        : unit === 'pctPerSec'
        ? `+${Number((overcap * 100).toFixed(1))}%/s`
        : `+${Math.round(overcap * 100)}%`
      : '';
    return {
      key,
      label,
      shortLabel,
      unit,
      raw,
      effective,
      cap,
      overcap: isOver ? Number(overcap.toFixed(4)) : 0,
      status,
      effectiveText: formatCapMetric(effective, unit),
      capText: formatCapMetric(cap, unit),
      overcapText,
      fillRatio: Math.max(0, Math.min(1, cap > 0 ? effective / cap : 0)),
    };
  });
}

export function computeHeroStatsWithLoadout(
  characterId: CharacterId,
  loadout?: HeroLoadout | null,
  heroLevel = 1,
  circuitState?: HeroCircuitState | null
): ComputedPlayerStats {
  const base = CHARACTER_DEFINITIONS[characterId].stats;
  const lvBonus = getHeroLevelBonuses(characterId, heroLevel);
  const cMods = computeCircuitModifiers(circuitState);
  const safeLoadout = loadout ?? {
    slots: { weapon: null, armor: null, mobility: null, core: null },
    runes: { crimson: null, azure: null, amber: null },
  };
  const m = collectLoadoutModifiers(safeLoadout);

  const rawMaxHp = (base.maxHp + (m.flatHp ?? 0)) * (1 + lvBonus.hpPct + (m.hpPct ?? 0) + cMods.hpPct);
  const maxHp = Math.max(85, Math.round(rawMaxHp));

  const atkFactor = Math.max(0.5, 1 + lvBonus.atkPct + (m.atkPct ?? 0) + cMods.atkPct);
  const damageMult = Number((base.damageMult * atkFactor).toFixed(4));
  const effectiveAtk = Math.max(1, Math.round(base.baseAtk * atkFactor));

  const armor = Math.max(0, Math.round(base.armor + lvBonus.armor + (m.armor ?? 0) + cMods.armor));
  const magicArmor = Math.max(0, Math.round(base.magicArmor + lvBonus.magicArmor + (m.magicArmor ?? 0) + cMods.magicArmor));

  // Anti-inflation hard caps across Hero Level + Gear/Runes + Circuit Grid
  const critRate = Math.max(
    0,
    Math.min(ANTI_INFLATION_STAT_CAPS.critRate, base.critRate + lvBonus.critRate + (m.critRate ?? 0) + cMods.critRate)
  );
  const critDamage = Math.max(
    1.2,
    Math.min(ANTI_INFLATION_STAT_CAPS.critDamage, base.critDamage + lvBonus.critDamage + (m.critDamage ?? 0) + cMods.critDamage)
  );

  const moveSpeed = Math.max(
    200,
    Math.round(
      (base.moveSpeed + lvBonus.moveSpeedFlat + (m.moveSpeedFlat ?? 0) + cMods.moveSpeedFlat) *
        (1 + (m.moveSpeedPct ?? 0) + cMods.moveSpeedPct)
    )
  );

  const attackSpeedMult = Math.max(
    0.55,
    Math.min(
      ANTI_INFLATION_STAT_CAPS.attackSpeedMult,
      Number((base.attackSpeedMult * (1 + lvBonus.attackSpeedPct + (m.attackSpeedPct ?? 0) + cMods.attackSpeedPct)).toFixed(3))
    )
  );

  const clampedCdr = Math.max(
    0,
    Math.min(ANTI_INFLATION_STAT_CAPS.cdrPct, lvBonus.cdrPct + (m.cdrPct ?? 0) + cMods.cdrPct)
  );
  const cooldownMult = Math.max(0.48, Number((base.cooldownMult * (1 - clampedCdr)).toFixed(3)));

  const energyGainMult = Math.max(
    0.5,
    Number((base.energyGainMult * (1 + lvBonus.energyGainPct + (m.energyGainPct ?? 0) + cMods.energyGainPct)).toFixed(3))
  );

  const dodgeSpeedMult = Number(
    (
      base.dodgeSpeedMult *
      (1 +
        Math.max(
          -0.12,
          ((lvBonus.moveSpeedFlat + (m.moveSpeedFlat ?? 0) + cMods.moveSpeedFlat) / 800) +
            ((m.moveSpeedPct ?? 0) + cMods.moveSpeedPct) * 0.4 +
            (m.dodgeSpeedPct ?? 0) +
            cMods.dodgeSpeedPct
        ))
    ).toFixed(3)
  );

  return {
    maxHp,
    baseAtk: base.baseAtk,
    effectiveAtk,
    armor,
    magicArmor,
    critRate,
    critDamage,
    moveSpeed,
    damageMult,
    reachMult: base.reachMult,
    attackSpeedMult,
    cooldownMult,
    cdrPct: clampedCdr,
    bladeLengthMult: base.bladeLengthMult,
    bladeCurvature: base.bladeCurvature,
    vfxScale: base.vfxScale,
    dodgeSpeedMult,
    energyGainMult,
    lifestealPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.lifestealPct, lvBonus.lifestealBonus + (m.lifestealPct ?? 0) + cMods.lifestealPct)),
    armorPenPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.armorPenPct, (base.armorPenPct ?? 0) + (m.armorPenPct ?? 0) + cMods.armorPenPct)),
    magicPenPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.magicPenPct, (m.magicPenPct ?? 0) + cMods.magicPenPct)),
    skillHpCostPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.skillHpCostPct, (m.skillHpCostPct ?? 0) + cMods.skillHpCostPct)),
    killHealPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.killHealPct, (m.killHealPct ?? 0) + cMods.killHealPct)),
    openingShieldPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.openingShieldPct, (m.openingShieldPct ?? 0) + cMods.openingShieldPct)),
    onHitBurnDps: Math.max(0, m.onHitBurnDps ?? 0),
    onHitSlowSec: Math.max(0, m.onHitSlowSec ?? 0),
    onHitAttackSlowSec: Math.min(1.2, Math.max(0, m.onHitAttackSlowSec ?? 0)),
    lowHpDmgBonus: Math.max(0, m.lowHpDmgBonus ?? 0),
    reflectPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.reflectPct, (m.reflectPct ?? 0) + cMods.reflectPct)),
    heroLevel: lvBonus.level,
    skillDmgMult: Number((lvBonus.skillDmgMult + cMods.skillDmgPct).toFixed(3)),
    guardBreakMult: Number((lvBonus.guardBreakMult + cMods.guardBreakPct).toFixed(3)),
    passiveProcMult: lvBonus.passiveProcMult,
    energyOnHitBonus: lvBonus.energyOnHitBonus,
    deflectPostureBonusPct: Math.max(0, cMods.deflectPostureBonusPct),
    deflectEnergyBonus: Math.max(0, cMods.deflectEnergyBonus),
    burstMitigationPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.burstMitigationPct, (m.burstMitigationPct ?? 0) + cMods.burstMitigationPct)),
    critResistPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.critResistPct, (m.critResistPct ?? 0) + cMods.critResistPct)),
    stunResistPct: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.stunResistPct, (m.stunResistPct ?? 0) + cMods.stunResistPct)),
    trueDamageChance: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.trueDamageChance, (base.trueDamageChance ?? 0) + (m.trueDamageChance ?? 0) + cMods.trueDamageChance)),
    hpRegenPctPerSec: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.hpRegenPctPerSec, (m.hpRegenPctPerSec ?? 0) + cMods.hpRegenPctPerSec)),
    energyRegenPerSec: Math.max(0, Math.min(ANTI_INFLATION_STAT_CAPS.energyRegenPerSec, (m.energyRegenPerSec ?? 0) + cMods.energyRegenPerSec)),
    allyHealPowerPct: Math.max(0, Math.min(0.45, cMods.allyHealPowerPct)),
    allyShieldPowerPct: Math.max(0, Math.min(0.45, cMods.allyShieldPowerPct)),
    auraRadiusPct: Math.max(0, Math.min(0.4, cMods.auraRadiusPct)),
    energySharePct: Math.max(0, Math.min(0.4, cMods.energySharePct)),
    guardianMitigationPct: Math.max(0, Math.min(0.25, cMods.guardianMitigationPct)),
  };
}

// ==================== MYTHIC LIMIT & VALIDATION ====================

export function countMythicGearInLoadout(loadout: HeroLoadout): number {
  let count = 0;
  for (const slot of GEAR_SLOTS) {
    const id = loadout.slots[slot];
    if (id && isLimitedGearRarity(GEAR_BY_ID[id]?.rarity)) count++;
  }
  return count;
}

export function canEquipGearInLoadout(
  loadout: HeroLoadout,
  itemId: string
): { allowed: boolean; reason?: string; conflictingSlot?: GearSlotType } {
  const item = GEAR_BY_ID[itemId];
  if (!item) return { allowed: false, reason: 'Trang bị không tồn tại.' };
  if (!isLimitedGearRarity(item.rarity)) return { allowed: true };

  // Allowed if replacing the same slot that already holds a mythic
  for (const slot of GEAR_SLOTS) {
    if (slot === item.slot) continue;
    const otherId = loadout.slots[slot];
    if (otherId && isLimitedGearRarity(GEAR_BY_ID[otherId]?.rarity)) {
      return {
        allowed: false,
        reason: `Mỗi bộ đồ chỉ được mang tối đa ${MAX_MYTHICS_PER_LOADOUT} món Thần Thoại hoặc Cầu Vồng (đang mang ${GEAR_BY_ID[otherId].name}).`,
        conflictingSlot: slot,
      };
    }
  }
  return { allowed: true };
}

export function sanitizeLoadoutForInventory(
  loadout: HeroLoadout,
  inventory: InventoryState
): HeroLoadout {
  const clean = cloneLoadout(loadout);
  let mythicFound = false;
  for (const slot of GEAR_SLOTS) {
    const id = clean.slots[slot];
    if (!id) continue;
    const item = GEAR_BY_ID[id];
    if (!item || (inventory.gear[id] ?? 0) <= 0 || item.slot !== slot) {
      clean.slots[slot] = null;
      continue;
    }
    if (isLimitedGearRarity(item.rarity)) {
      if (mythicFound) {
        clean.slots[slot] = null;
      } else {
        mythicFound = true;
      }
    }
  }
  for (const color of RUNE_COLORS) {
    const id = clean.runes[color];
    if (!id) continue;
    const rune = RUNE_BY_ID[id];
    if (!rune || (inventory.runes[id] ?? 0) <= 0 || rune.color !== color) {
      clean.runes[color] = null;
    }
  }
  return clean;
}

export function loadoutsEqual(a: HeroLoadout, b: HeroLoadout): boolean {
  return (
    a.slots.weapon === b.slots.weapon &&
    a.slots.armor === b.slots.armor &&
    a.slots.mobility === b.slots.mobility &&
    a.slots.core === b.slots.core &&
    a.runes.crimson === b.runes.crimson &&
    a.runes.azure === b.runes.azure &&
    a.runes.amber === b.runes.amber
  );
}

// ==================== PREVIEW STAT DIFFS ====================

export function computeLoadoutStatDiffs(
  characterId: CharacterId,
  currentLoadout: HeroLoadout,
  previewLoadout: HeroLoadout,
  currentLevel = 1,
  previewLevel = currentLevel,
  circuitState?: HeroCircuitState | null
): StatDiffEntry[] {
  const cur = computeHeroStatsWithLoadout(characterId, currentLoadout, currentLevel, circuitState);
  const next = computeHeroStatsWithLoadout(characterId, previewLoadout, previewLevel, circuitState);
  const baseDef = CHARACTER_DEFINITIONS[characterId].stats;

  const makeInt = (
    key: string,
    label: string,
    before: number,
    after: number,
    suffix = '',
    higherIsBetter = true
  ): StatDiffEntry => {
    const delta = after - before;
    const dir = delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';
    const sign = delta > 0 ? '+' : '';
    return {
      key,
      label,
      beforeText: `${before}${suffix}`,
      afterText: `${after}${suffix}`,
      deltaText: delta === 0 ? '0' : `${sign}${delta}${suffix}`,
      direction: dir,
      isBeneficial: delta === 0 ? true : higherIsBetter ? delta > 0 : delta < 0,
    };
  };

  const makePct = (
    key: string,
    label: string,
    beforeRatio: number,
    afterRatio: number,
    higherIsBetter = true
  ): StatDiffEntry => {
    const b = Math.round(beforeRatio * 100);
    const a = Math.round(afterRatio * 100);
    return makeInt(key, label, b, a, '%', higherIsBetter);
  };

  const makeFloat = (
    key: string,
    label: string,
    before: number,
    after: number,
    suffix = 'x',
    higherIsBetter = true
  ): StatDiffEntry => {
    const delta = Number((after - before).toFixed(2));
    const dir = delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';
    const sign = delta > 0 ? '+' : '';
    return {
      key,
      label,
      beforeText: `${before.toFixed(2)}${suffix}`,
      afterText: `${after.toFixed(2)}${suffix}`,
      deltaText: delta === 0 ? '0' : `${sign}${delta.toFixed(2)}${suffix}`,
      direction: dir,
      isBeneficial: delta === 0 ? true : higherIsBetter ? delta > 0 : delta < 0,
    };
  };

  const atkLabel =
    baseDef.damageType === 'magic'
      ? 'ATK Phép'
      : baseDef.damageType === 'hybrid'
      ? 'ATK Lai'
      : 'ATK V.Lý';

  const entries: StatDiffEntry[] = [
    makeInt('maxHp', 'Max HP', cur.maxHp, next.maxHp),
    makeInt('effectiveAtk', atkLabel, cur.effectiveAtk, next.effectiveAtk),
    makeInt('armor', 'Giáp (DEF)', cur.armor, next.armor),
    makeInt('magicArmor', 'Giáp Phép', cur.magicArmor, next.magicArmor),
    makePct('critRate', 'Tỉ Lệ CRIT', cur.critRate, next.critRate),
    makePct('critDamage', 'ST CRIT', cur.critDamage, next.critDamage),
    makeInt('moveSpeed', 'Tốc Chạy', cur.moveSpeed, next.moveSpeed),
    makeFloat('attackSpeedMult', 'Tốc Đánh', cur.attackSpeedMult, next.attackSpeedMult, 'x'),
    makePct('cdrPct', 'Giảm Hồi Chiêu', cur.cdrPct, next.cdrPct),
    makePct('lifestealPct', 'Hút Máu', cur.lifestealPct, next.lifestealPct),
    makePct('armorPenPct', 'Xuyên Giáp', cur.armorPenPct, next.armorPenPct),
    makePct('magicPenPct', 'Xuyên GP', cur.magicPenPct, next.magicPenPct),
    makePct('energyGainMult', 'Tích Năng Lượng', cur.energyGainMult, next.energyGainMult),
  ];
  if (cur.burstMitigationPct > 0 || next.burstMitigationPct > 0) {
    entries.push(makePct('burstMitigationPct', 'Chống Sốc ST', cur.burstMitigationPct, next.burstMitigationPct));
  }
  if (cur.critResistPct > 0 || next.critResistPct > 0) {
    entries.push(makePct('critResistPct', 'Chống CRIT', cur.critResistPct, next.critResistPct));
  }
  if (cur.stunResistPct > 0 || next.stunResistPct > 0) {
    entries.push(makePct('stunResistPct', 'Kháng Choáng', cur.stunResistPct, next.stunResistPct));
  }
  if (cur.trueDamageChance > 0 || next.trueDamageChance > 0) {
    entries.push(makePct('trueDamageChance', 'Tỉ Lệ ST Chuẩn', cur.trueDamageChance, next.trueDamageChance));
  }
  if (cur.hpRegenPctPerSec > 0 || next.hpRegenPctPerSec > 0) {
    entries.push(makeFloat('hpRegenPctPerSec', 'Hồi Máu/s', cur.hpRegenPctPerSec * 100, next.hpRegenPctPerSec * 100, '%/s'));
  }
  if (cur.energyRegenPerSec > 0 || next.energyRegenPerSec > 0) {
    entries.push(makeFloat('energyRegenPerSec', 'Hồi NL/Mana/s', cur.energyRegenPerSec, next.energyRegenPerSec, '/s'));
  }
  return entries;
}

// ==================== SHOP ROTATION ====================

function pickRandomDistinct<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (copy.length > 0 && out.length < count) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export function generateShopRotation(refreshCount = 0): ShopRotationState {
  // 3 rotating Gear (high chance of Trade-off, Epic, Legendary) + 1 rotating high-tier Rune (total 4 offers)
  const rareOrEpicTradeoff = GEAR_CATALOG_LIST.filter(
    (g) => g.rarity === 'rare' || g.rarity === 'epic'
  );
  const epicOrLegendGear = GEAR_CATALOG_LIST.filter(
    (g) => g.rarity === 'epic' || g.rarity === 'legendary'
  );
  const highRunes = RUNE_CATALOG_LIST.filter(
    (r) => r.rarity === 'rare' || r.rarity === 'epic' || r.rarity === 'legendary'
  );

  const legendPick = pickRandomDistinct(epicOrLegendGear, 2);
  const remainingPool = rareOrEpicTradeoff.filter(
    (g) => !legendPick.some((picked) => picked.id === g.id)
  );
  const extraPick = pickRandomDistinct(remainingPool, 1);
  const runePick = pickRandomDistinct(highRunes, 1);

  return {
    gearIds: [...legendPick, ...extraPick].map((g) => g.id),
    runeIds: runePick.map((r) => r.id),
    refreshCount,
  };
}

// ==================== GACHA WITH PITY ====================

function rollRarityWithPity(pity: GachaPityState): {
  rarity: StandardItemRarity;
  pityTriggered: 'none' | 'epic' | 'legendary';
} {
  const nextSinceEpic = pity.pullsSinceEpic + 1;
  const nextSinceLeg = pity.pullsSinceLegendary + 1;

  // Hard pity 30 -> guaranteed Legendary (80%) or Mythic (20%)
  if (nextSinceLeg >= LEGENDARY_PITY_THRESHOLD) {
    return {
      rarity: Math.random() < 0.2 ? 'mythic' : 'legendary',
      pityTriggered: 'legendary',
    };
  }

  // Hard pity 10 -> guaranteed Epic+ (84% Epic, 13% Legendary, 3% Mythic)
  if (nextSinceEpic >= EPIC_PITY_THRESHOLD) {
    const r = Math.random();
    if (r < 0.03) return { rarity: 'mythic', pityTriggered: 'epic' };
    if (r < 0.16) return { rarity: 'legendary', pityTriggered: 'epic' };
    return { rarity: 'epic', pityTriggered: 'epic' };
  }

  // Standard drop rates:
  // Mythic 2.5%, Legendary 8.5%, Epic 21%, Rare 36%, Common 32%
  const roll = Math.random();
  if (roll < 0.025) return { rarity: 'mythic', pityTriggered: 'none' };
  if (roll < 0.11) return { rarity: 'legendary', pityTriggered: 'none' };
  if (roll < 0.32) return { rarity: 'epic', pityTriggered: 'none' };
  if (roll < 0.68) return { rarity: 'rare', pityTriggered: 'none' };
  return { rarity: 'common', pityTriggered: 'none' };
}

export function performGachaPulls(
  count: 1 | 10,
  currentPity: GachaPityState,
  currentInventory: InventoryState
): {
  results: GachaPullResult[];
  nextPity: GachaPityState;
  nextInventory: InventoryState;
} {
  const pity: GachaPityState = { ...currentPity };
  const inv: InventoryState = {
    gear: { ...currentInventory.gear },
    runes: { ...currentInventory.runes },
  };
  const results: GachaPullResult[] = [];

  for (let i = 0; i < count; i++) {
    pity.totalPulls += 1;
    const missingRainbow = RAINBOW_CARDS.filter((card) => !(inv.gear[card.id] > 0));
    if (missingRainbow.length && Math.random() < RAINBOW_DROP_RATE) {
      const card = missingRainbow[Math.floor(Math.random() * missingRainbow.length)];
      inv.gear[card.id] = 1;
      pity.pullsSinceEpic = Math.min(EPIC_PITY_THRESHOLD, pity.pullsSinceEpic + 1);
      pity.pullsSinceLegendary = Math.min(LEGENDARY_PITY_THRESHOLD, pity.pullsSinceLegendary + 1);
      results.push({ kind: 'gear', id: card.id, rarity: 'rainbow', isNew: true, pityTriggered: 'none' });
      continue;
    }
    const { rarity, pityTriggered } = rollRarityWithPity(pity);

    if (rarity === 'legendary' || rarity === 'mythic') {
      pity.pullsSinceLegendary = 0;
      pity.pullsSinceEpic = 0;
    } else if (rarity === 'epic') {
      pity.pullsSinceEpic = 0;
      pity.pullsSinceLegendary += 1;
    } else {
      pity.pullsSinceEpic += 1;
      pity.pullsSinceLegendary += 1;
    }

    // 72% chance Gear, 28% chance Rune
    const isRune = Math.random() < 0.28;
    if (isRune) {
      const pool = RUNE_CATALOG_LIST.filter((r) => r.rarity === rarity);
      const picked = pool[Math.floor(Math.random() * pool.length)] ?? RUNE_CATALOG_LIST[0];
      const prevCount = inv.runes[picked.id] ?? 0;
      inv.runes[picked.id] = prevCount + 1;
      results.push({
        kind: 'rune',
        id: picked.id,
        rarity: picked.rarity,
        isNew: prevCount === 0,
        pityTriggered,
      });
    } else {
      const pool = GEAR_CATALOG_LIST.filter((g) => g.rarity === rarity);
      const picked = pool[Math.floor(Math.random() * pool.length)] ?? GEAR_CATALOG_LIST[0];
      const prevCount = inv.gear[picked.id] ?? 0;
      inv.gear[picked.id] = prevCount + 1;
      results.push({
        kind: 'gear',
        id: picked.id,
        rarity: picked.rarity,
        isNew: prevCount === 0,
        pityTriggered,
      });
    }
  }

  return { results, nextPity: pity, nextInventory: inv };
}

// ==================== SALVAGE ====================

export function getGearSalvageValue(itemId: string): number {
  const item = GEAR_BY_ID[itemId];
  return item && item.rarity !== 'rainbow' ? Math.max(15, Math.round(item.buyCost * SALVAGE_REFUND_RATE)) : 0;
}

export function getRuneSalvageValue(runeId: string): number {
  const rune = RUNE_BY_ID[runeId];
  return rune ? Math.max(15, Math.round(rune.buyCost * SALVAGE_REFUND_RATE)) : 0;
}

export function getEquippedCountsAcrossLoadouts(
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>,
  exceptHero?: CharacterId,
): { gear: Map<string, number>; runes: Map<string, number> } {
  const gear = new Map<string, number>();
  const runes = new Map<string, number>();
  for (const [heroId, loadout] of Object.entries(heroLoadouts)) {
    if (!loadout || heroId === exceptHero) continue;
    for (const slot of GEAR_SLOTS) {
      const id = loadout.slots[slot];
      if (id) gear.set(id, (gear.get(id) ?? 0) + 1);
    }
    for (const color of RUNE_COLORS) {
      const id = loadout.runes[color];
      if (id) runes.set(id, (runes.get(id) ?? 0) + 1);
    }
  }
  return { gear, runes };
}

export function getInventoryForHero(
  inventory: InventoryState,
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>,
  heroId: CharacterId,
): InventoryState {
  const equipped = getEquippedCountsAcrossLoadouts(heroLoadouts, heroId);
  const available: InventoryState = { gear: { ...inventory.gear }, runes: { ...inventory.runes } };
  for (const kind of ['gear', 'runes'] as const) {
    for (const [id, count] of equipped[kind]) {
      const remaining = (available[kind][id] ?? 0) - count;
      if (remaining > 0) available[kind][id] = remaining;
      else delete available[kind][id];
    }
  }
  return available;
}

/**
 * Returns every heroId (excluding `excludeHeroId`) currently equipping `itemId`.
 * Used by Armory to keep shared owned items visible, locked for apply, and quick-jumpable.
 */
export function getEquippedHoldersForItem(
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>,
  itemId: string,
  kind: 'gear' | 'rune',
  excludeHeroId?: CharacterId
): CharacterId[] {
  const holders: CharacterId[] = [];
  for (const [heroId, loadout] of Object.entries(heroLoadouts) as [CharacterId, HeroLoadout | undefined][]) {
    if (!loadout || heroId === excludeHeroId) continue;
    const bag = kind === 'gear' ? Object.values(loadout.slots) : Object.values(loadout.runes);
    if (bag.includes(itemId)) holders.push(heroId);
  }
  return holders;
}

export function bulkSalvageExtraLowRarity(
  inventory: InventoryState,
  heroLoadouts: Partial<Record<CharacterId, HeroLoadout>>
): { nextInventory: InventoryState; soulsGained: number; itemsSalvaged: number } {
  const equipped = getEquippedCountsAcrossLoadouts(heroLoadouts);
  const nextInventory: InventoryState = {
    gear: { ...inventory.gear },
    runes: { ...inventory.runes },
  };
  let soulsGained = 0;
  let itemsSalvaged = 0;

  for (const [id, count] of Object.entries(nextInventory.gear)) {
    const def = GEAR_BY_ID[id];
    if (!def || count <= 0) continue;
    const isLow = def.rarity === 'common' || def.rarity === 'rare';
    if (!isLow) continue;
    const minKeep = equipped.gear.get(id) ?? 0;
    const salvageable = Math.max(0, count - minKeep);
    if (salvageable > 0) {
      nextInventory.gear[id] = count - salvageable;
      if (nextInventory.gear[id] <= 0) delete nextInventory.gear[id];
      soulsGained += salvageable * getGearSalvageValue(id);
      itemsSalvaged += salvageable;
    }
  }

  for (const [id, count] of Object.entries(nextInventory.runes)) {
    const def = RUNE_BY_ID[id];
    if (!def || count <= 0) continue;
    const isLow = def.rarity === 'common' || def.rarity === 'rare';
    if (!isLow) continue;
    const minKeep = equipped.runes.get(id) ?? 0;
    const salvageable = Math.max(0, count - minKeep);
    if (salvageable > 0) {
      nextInventory.runes[id] = count - salvageable;
      if (nextInventory.runes[id] <= 0) delete nextInventory.runes[id];
      soulsGained += salvageable * getRuneSalvageValue(id);
      itemsSalvaged += salvageable;
    }
  }

  return { nextInventory, soulsGained, itemsSalvaged };
}

// ==================== AI DUELIST & BOSS LOADOUT GENERATOR ====================

export function generateDuelAiLoadout(opponentId: CharacterId): OpponentGearSnapshot {
  const def = CHARACTER_DEFINITIONS[opponentId];
  let gearIds: string[];
  let runeIds: string[];

  switch (def.role) {
    case 'fighter':
      gearIds = ['wpn_siege_cleaver', 'arm_citadel_fortress', 'mob_thunder_striders', 'cor_solar_reactor'];
      runeIds = ['rune_crimson_epic', 'rune_azure_epic', 'rune_amber_rare'];
      break;
    case 'assassin':
      gearIds = ['wpn_crimson_reaper', 'arm_silver_mail', 'mob_void_pact_boots', 'cor_eclipse_sigil'];
      runeIds = ['rune_crimson_legendary', 'rune_azure_rare', 'rune_amber_epic'];
      break;
    case 'marksman':
      gearIds = ['wpn_obsidian_sunder', 'arm_silver_mail', 'mob_zephyr_wings', 'cor_eclipse_sigil'];
      runeIds = ['rune_crimson_epic', 'rune_azure_rare', 'rune_amber_epic'];
      break;
    case 'mage':
      gearIds = ['wpn_astral_saber', 'arm_sanctum_plate', 'mob_void_pact_boots', 'cor_void_overdrive'];
      runeIds = ['rune_crimson_epic', 'rune_azure_epic', 'rune_amber_legendary'];
      break;
    case 'summoner':
      gearIds = ['wpn_siege_cleaver', 'arm_sanctum_plate', 'mob_thunder_striders', 'cor_frost_heart'];
      runeIds = ['rune_crimson_rare', 'rune_azure_epic', 'rune_amber_epic'];
      break;
    case 'hybrid':
    default:
      gearIds = ['wpn_astral_saber', 'arm_sanctum_plate', 'mob_thunder_striders', 'cor_frost_heart'];
      runeIds = ['rune_crimson_epic', 'rune_azure_epic', 'rune_amber_epic'];
      break;
  }

  return {
    sourceKind: 'duel',
    name: `${def.name} [AI]`,
    subtitle: `${def.roleLabelVi} • Bộ Đồ AI Chuẩn`,
    characterId: opponentId,
    gearIds,
    runeIds,
  };
}

export function generateBossLoadout(
  bossArchetype: EnemyArchetype,
  bossName: string,
  stageNum: number
): OpponentGearSnapshot {
  const highTier = stageNum >= 2;
  if (bossArchetype === 'boss_kurogane') {
    return {
      sourceKind: 'boss',
      name: bossName,
      subtitle: highTier ? 'Boss Thiết Giáp • Trang Bị Thần Thoại' : 'Boss Thiết Giáp • Bộ Đồ Giáp Lửa',
      bossArchetype,
      gearIds: highTier
        ? ['wpn_siege_cleaver', 'arm_mythic_aegis', 'mob_crimson_greaves', 'cor_solar_reactor']
        : ['wpn_siege_cleaver', 'arm_citadel_fortress', 'mob_iron_breeze_fallback' in GEAR_BY_ID ? 'mob_iron_breeze_fallback' : 'mob_crimson_greaves', 'cor_solar_reactor'],
      runeIds: ['rune_crimson_epic', 'rune_azure_legendary', 'rune_amber_rare'],
    };
  }
  if (bossArchetype === 'boss_vexa') {
    return {
      sourceKind: 'boss',
      name: bossName,
      subtitle: highTier ? 'Boss Huyết Pháp • Trang Bị Thần Thoại' : 'Boss Huyết Pháp • Bộ Đồ Hút Máu',
      bossArchetype,
      gearIds: highTier
        ? ['wpn_crimson_reaper', 'arm_sanctum_plate', 'mob_void_pact_boots', 'cor_mythic_elder_heart']
        : ['wpn_crimson_reaper', 'arm_sanctum_plate', 'mob_void_pact_boots', 'cor_void_overdrive'],
      runeIds: ['rune_crimson_legendary', 'rune_azure_epic', 'rune_amber_epic'],
    };
  }
  if (bossArchetype === 'boss_ignis') {
    return {
      sourceKind: 'boss',
      name: bossName,
      subtitle: highTier ? 'Boss Lò Rèn • Dung Nham Thần Thoại' : 'Boss Lò Rèn • Bộ Đồ Huyết Thiết',
      bossArchetype,
      gearIds: highTier
        ? ['wpn_obsidian_sunder', 'arm_mythic_aegis', 'mob_crimson_greaves', 'cor_solar_reactor']
        : ['wpn_siege_cleaver', 'arm_citadel_fortress', 'mob_crimson_greaves', 'cor_solar_reactor'],
      runeIds: ['rune_crimson_legendary', 'rune_azure_legendary', 'rune_amber_epic'],
    };
  }
  if (bossArchetype === 'boss_daritod') {
    return {
      sourceKind: 'boss',
      name: bossName,
      subtitle: 'Daritod — Vô Sắc Chúa Tể Hư Vô • Giáp Thế Tuyệt Đối',
      bossArchetype,
      gearIds: ['wpn_mythic_godslayer', 'arm_mythic_aegis', 'mob_void_pact_boots', 'cor_mythic_elder_heart'],
      runeIds: ['rune_crimson_legendary', 'rune_azure_legendary', 'rune_amber_legendary'],
    };
  }
  if (bossArchetype === 'boss_eclipse') {
    return {
      sourceKind: 'boss',
      name: bossName,
      subtitle: 'Hắc Đế Nhật Thực • Trang Bị Hư Không Thần Thoại',
      bossArchetype,
      gearIds: ['wpn_mythic_godslayer', 'arm_mythic_aegis', 'mob_void_pact_boots', 'cor_mythic_elder_heart'],
      runeIds: ['rune_crimson_legendary', 'rune_azure_legendary', 'rune_amber_legendary'],
    };
  }
  // boss_raiden or fallback
  return {
    sourceKind: 'boss',
    name: bossName,
    subtitle: highTier ? 'Boss Lôi Đế • Trang Bị Thần Thoại' : 'Boss Lôi Đế • Bộ Đồ Tốc Sét',
    bossArchetype,
    gearIds: highTier
      ? ['wpn_mythic_godslayer', 'arm_dragon_scale', 'mob_zephyr_wings', 'cor_void_overdrive']
      : ['wpn_astral_saber', 'arm_dragon_scale', 'mob_zephyr_wings', 'cor_eclipse_sigil'],
    runeIds: ['rune_crimson_legendary', 'rune_azure_epic', 'rune_amber_legendary'],
  };
}

/**
 * Computes a fair, moderate stat reflection for Duel AI based on its equipped gear
 * so inspecting Duel AI gear actually correlates with its durability & damage.
 */
export function computeOpponentGearBonus(snapshot: OpponentGearSnapshot | null): {
  bonusArmor: number;
  bonusMagicArmor: number;
  damageScale: number;
  hpScale: number;
} {
  if (!snapshot) {
    return { bonusArmor: 0, bonusMagicArmor: 0, damageScale: 1, hpScale: 1 };
  }
  let armor = 0;
  let magicArmor = 0;
  let atkPct = 0;
  let hpPct = 0;
  for (const id of snapshot.gearIds) {
    const g = GEAR_BY_ID[id];
    if (!g) continue;
    armor += g.stats.armor ?? 0;
    magicArmor += g.stats.magicArmor ?? 0;
    atkPct += g.stats.atkPct ?? 0;
    hpPct += g.stats.hpPct ?? 0;
  }
  // Dampen slightly so AI stays balanced & fun to beat with smart player builds
  return {
    bonusArmor: Math.round(armor * 0.45),
    bonusMagicArmor: Math.round(magicArmor * 0.45),
    damageScale: Math.max(0.85, Math.min(1.28, 1 + atkPct * 0.35)),
    hpScale: Math.max(0.82, Math.min(1.25, 1 + hpPct * 0.4)),
  };
}
