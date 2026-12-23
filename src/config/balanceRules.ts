import type {
  DebuffBadge,
  DifficultyMode,
  DuplicateHeroConversion,
  DuplicateHeroTier,
  EffectiveDebuffMultipliers,
  ExpansionMapConfig,
  ExpansionMapId,
  ExpansionMapNumber,
  ExpansionMapScalingResult,
  ExpansionProgressState,
  ExpansionStageProgressKey,
  FullHeroSubWeights,
  HardcoreMilestoneShardDrop,
  HazardDamagePercents,
  HazardType,
  MapDebuffConfig,
  RewardRange,
} from '../types/mapExpansion';
import type { CampaignProgressData, HeroTier } from '../game/types';

/**
 * Shared balance constants for Phase 4 friendly-fire hazards (all use hitMask: ['player', 'enemy']).
 */
export const BALANCE_RULES = Object.freeze({
  hazardDamagePercent: Object.freeze<Record<HazardType, HazardDamagePercents>>({
    TOXIC_TANK: Object.freeze({ player: 0.04, enemy: 0.06, boss: 0.02 }),
    COLLAPSING_PILLAR: Object.freeze({ player: 0.18, enemy: 0.30, boss: 0.08 }),
    LIGHTNING_PYLON: Object.freeze({ player: 0.14, enemy: 0.22, boss: 0.06 }),
  }),
  toxicTankDefPenalty: 0.20,
  toxicTankCloudDurationSec: 5.0,
  pillarStunNormalSec: 1.0,
  pillarStunBossSec: 0.4,
  heroUnlockBaselineShards: 40,
  hardcoreMilestoneStages: Object.freeze([5, 10, 15, 20] as const),
  hardcoreMilestoneWeights: Object.freeze({
    SOULS: 0.40,
    SHARDS: 0.30,
    EMERALDS: 0.22,
    FULL_HERO: 0.08,
  }),
  hardcoreMilestoneSouls: Object.freeze<Record<ExpansionMapNumber, RewardRange>>({
    6: Object.freeze({ min: 1500, max: 3000 }),
    7: Object.freeze({ min: 2500, max: 5000 }),
    8: Object.freeze({ min: 4000, max: 8000 }),
  }),
  hardcoreMilestoneShards: Object.freeze<Record<ExpansionMapNumber, HardcoreMilestoneShardDrop>>({
    6: Object.freeze({ min: 5, max: 8 }),
    7: Object.freeze({ min: 8, max: 12 }),
    8: Object.freeze({ min: 12, max: 16 }),
  }),
  hardcoreMilestoneEmeralds: Object.freeze<Record<ExpansionMapNumber, RewardRange>>({
    6: Object.freeze({ min: 50, max: 80 }),
    7: Object.freeze({ min: 80, max: 120 }),
    8: Object.freeze({ min: 120, max: 180 }),
  }),
  hardcoreMilestoneFullHeroSubWeights: Object.freeze<Record<ExpansionMapNumber, FullHeroSubWeights>>({
    6: Object.freeze({ A: 0.06, S: 0.015, 'S+': 0.005 }),
    7: Object.freeze({ A: 0.055, S: 0.018, 'S+': 0.007 }),
    8: Object.freeze({ A: 0.05, S: 0.02, 'S+': 0.01 }),
  }),
  duplicateHeroConversion: Object.freeze<Record<DuplicateHeroTier, DuplicateHeroConversion>>({
    A: Object.freeze({ shards: 15, souls: 500 }),
    S: Object.freeze({ shards: 20, souls: 1200 }),
    'S+': Object.freeze({ shards: 25, souls: 2500 }),
  }),
});

/**
 * Asymptotic damage mitigation constant.
 * Formula: FinalDamage = RawDamage * (K / (K + TargetDEF))
 */
export const DAMAGE_FORMULA_K = 200;

export function computeAsymptoticDamage(
  rawDamage: number,
  targetDef: number,
  k: number = DAMAGE_FORMULA_K
): number {
  const safeRaw = Math.max(0, rawDamage);
  const safeDef = Math.max(0, targetDef);
  return safeRaw * (k / (k + safeDef));
}

/**
 * Hardcore Mode rules for Maps 6–8.
 * enemyStatMultiplier applies ONLY to HP, ATK, and DEF — NEVER movement or attack speed.
 */
export const HARDCORE_RULES = Object.freeze({
  enemyStatMultiplier: 1.35,
  resourceMultiplier: 1.75,
  appliesTo: ['hp', 'atk', 'def'] as const,
  affectsMovementSpeed: false as const,
  affectsAttackSpeed: false as const,
  labelNormalVi: 'Chế độ thường',
  labelHardcoreVi: 'Chế độ Hardcore (+35% chỉ số quái · ×1.75 tài nguyên & đồ Boss xịn hơn)',
});

/**
 * Hard caps for additive debuff stacking.
 */
export const DEBUFF_CAPS = Object.freeze({
  minAtkMult: 0.70,
  minDefMult: 0.70,
  maxCooldownMult: 1.35,
  minHealLifestealMult: 0.50,
});

/**
 * Stage scaling rules for Maps 6–8 (20 stages each).
 *
 * NOTE: Map 5 (astral_void_spire) already reaches hpMult ≈ 2.36 at Stage 1 and ≈ 5.17 at Stage 15.
 * To ensure Maps 6–8 feel genuinely stronger than Map 5, active base multipliers and per-stage
 * growth are scaled above Map 5 while preserving the original baseline values for reference.
 */
export const EXPANSION_STAGE_SCALING = Object.freeze({
  stagesPerMap: 20 as const,
  hpPerStage: 0.095,
  atkPerStage: 0.06,
  defPerStage: 0.045,
  baseMapMultipliers: Object.freeze<Record<ExpansionMapNumber, number>>({
    6: 2.25,
    7: 2.80,
    8: 3.50,
  }),
  promptBaselineReference: Object.freeze({
    hpPerStage: 0.09,
    atkPerStage: 0.055,
    defPerStage: 0.04,
    baseMapMultipliers: Object.freeze<Record<ExpansionMapNumber, number>>({
      6: 1.25,
      7: 1.75,
      8: 2.50,
    }),
  }),
});

/** Baseline shard count required to unlock a hero. */
export const HERO_UNLOCK_BASELINE_SHARDS = BALANCE_RULES.heroUnlockBaselineShards;

/**
 * Hardcore milestone shard drops for Maps 6–8 (alias of BALANCE_RULES.hardcoreMilestoneShards).
 */
export const HARDCORE_MILESTONE_SHARD_DROPS: Record<ExpansionMapNumber, HardcoreMilestoneShardDrop> =
  BALANCE_RULES.hardcoreMilestoneShards;

/**
 * Duplicate complete hero conversion (when dropping a full hero already owned, not shards).
 * Alias of BALANCE_RULES.duplicateHeroConversion (A: 15+500, S: 20+1200, S+: 25+2500).
 */
export const DUPLICATE_HERO_CONVERSION: Record<DuplicateHeroTier, DuplicateHeroConversion> =
  BALANCE_RULES.duplicateHeroConversion;

export function getDuplicateHeroConversion(tier: HeroTier): DuplicateHeroConversion | null {
  if (tier === 'A' || tier === 'S' || tier === 'S+') {
    return DUPLICATE_HERO_CONVERSION[tier];
  }
  return null;
}

function formatPct(delta: number): string {
  const pct = Math.round(delta * 100);
  return pct > 0 ? `+${pct}%` : `${pct}%`;
}

function buildBadgesFromDebuff(
  debuff: MapDebuffConfig,
  source: 'NORMAL' | 'HARDCORE'
): DebuffBadge[] {
  const badges: DebuffBadge[] = [];
  if (debuff.atkDelta !== 0) {
    badges.push({
      id: `${source.toLowerCase()}_atk`,
      label: `${formatPct(debuff.atkDelta)} ATK`,
      stat: 'ATK',
      source,
    });
  }
  if (debuff.defDelta !== 0) {
    badges.push({
      id: `${source.toLowerCase()}_def`,
      label: `${formatPct(debuff.defDelta)} DEF`,
      stat: 'DEF',
      source,
    });
  }
  if (debuff.cooldownDelta !== 0) {
    badges.push({
      id: `${source.toLowerCase()}_cd`,
      label: `${formatPct(debuff.cooldownDelta)} Cooldown`,
      stat: 'CD',
      source,
    });
  }
  if (debuff.healLifestealDelta !== 0) {
    badges.push({
      id: `${source.toLowerCase()}_heal`,
      label: `${formatPct(debuff.healLifestealDelta)} Heal/Lifesteal`,
      stat: 'HEAL',
      source,
    });
  }
  return badges;
}

/**
 * Additive debuff stacking with hard caps enforced from DEBUFF_CAPS.
 */
export function computeEffectiveDebuffs(
  normalDebuffs: MapDebuffConfig,
  hardcoreExtraDebuffs: MapDebuffConfig,
  mode: DifficultyMode
): EffectiveDebuffMultipliers {
  const isHardcore = mode === 'HARDCORE';
  const totalAtkDelta = normalDebuffs.atkDelta + (isHardcore ? hardcoreExtraDebuffs.atkDelta : 0);
  const totalDefDelta = normalDebuffs.defDelta + (isHardcore ? hardcoreExtraDebuffs.defDelta : 0);
  const totalCdDelta =
    normalDebuffs.cooldownDelta + (isHardcore ? hardcoreExtraDebuffs.cooldownDelta : 0);
  const totalHealDelta =
    normalDebuffs.healLifestealDelta + (isHardcore ? hardcoreExtraDebuffs.healLifestealDelta : 0);

  const badges: DebuffBadge[] = [
    ...buildBadgesFromDebuff(normalDebuffs, 'NORMAL'),
    ...(isHardcore ? buildBadgesFromDebuff(hardcoreExtraDebuffs, 'HARDCORE') : []),
  ];

  return {
    atkMult: Math.max(DEBUFF_CAPS.minAtkMult, Number((1 + totalAtkDelta).toFixed(4))),
    defMult: Math.max(DEBUFF_CAPS.minDefMult, Number((1 + totalDefDelta).toFixed(4))),
    cooldownMult: Math.min(DEBUFF_CAPS.maxCooldownMult, Number((1 + totalCdDelta).toFixed(4))),
    healLifestealMult: Math.max(
      DEBUFF_CAPS.minHealLifestealMult,
      Number((1 + totalHealDelta).toFixed(4))
    ),
    badges,
  };
}

/**
 * Computes enemy stat multipliers for Maps 6–8 (20 stages each).
 * Applies Hardcore x1.35 strictly to HP, ATK, and DEF — never movement or attack speed.
 */
export function computeExpansionEnemyMultipliers(
  mapNumber: ExpansionMapNumber,
  stage: number,
  mode: DifficultyMode
): ExpansionMapScalingResult {
  const clampedStage = Math.max(1, Math.min(EXPANSION_STAGE_SCALING.stagesPerMap, Math.floor(stage)));
  const base = EXPANSION_STAGE_SCALING.baseMapMultipliers[mapNumber];
  const hcMult = mode === 'HARDCORE' ? HARDCORE_RULES.enemyStatMultiplier : 1;
  const stageSteps = clampedStage - 1;

  return {
    mapNumber,
    stage: clampedStage,
    mode,
    hpMult: Number((base * (1 + stageSteps * EXPANSION_STAGE_SCALING.hpPerStage) * hcMult).toFixed(3)),
    atkMult: Number((base * (1 + stageSteps * EXPANSION_STAGE_SCALING.atkPerStage) * hcMult).toFixed(3)),
    defMult: Number((base * (1 + stageSteps * EXPANSION_STAGE_SCALING.defPerStage) * hcMult).toFixed(3)),
    moveSpeedMult: 1,
    attackSpeedMult: 1,
  };
}

/**
 * Config skeletons for Maps 6–8 (20 stages each).
 * worldWidth is aligned to the game's 50px/m scale (Maps 1–5 standard floor = 5000px = 100m):
 *   Map 6 = 6600px (132m), Map 7 = 7200px (144m), Map 8 = 7800px (156m).
 * All three maps are playable through the unified campaign launch flow.
 */
export const EXPANSION_MAP_CONFIGS: readonly ExpansionMapConfig[] = Object.freeze([
  Object.freeze({
    id: 'map6',
    mapNumber: 6,
    name: 'PHÁO ĐÀI BĂNG GIÁ',
    subtitle: 'Pháo đài băng vĩnh cửu',
    difficultyLabel: 'Map 6 · Cực Hàn',
    accentHex: '#38bdf8',
    stageCount: 20,
    worldWidth: 6600,
    worldWidthMeters: 132,
    aiPacing: 'TACTICAL_SLOW',
    maxSimultaneousAttackers: 2,
    isExpansionMap: true,
    combatEnabled: true,
    requiresPreviousMapCleared: 'astral_void_spire',
    normalDebuffs: Object.freeze({
      atkDelta: -0.15,
      defDelta: 0,
      cooldownDelta: 0,
      healLifestealDelta: 0,
    }),
    hardcoreExtraDebuffs: Object.freeze({
      atkDelta: 0,
      defDelta: 0,
      cooldownDelta: 0,
      healLifestealDelta: -0.10,
    }),
    hardcoreMilestoneShardDrop: HARDCORE_MILESTONE_SHARD_DROPS[6],
    hazards: Object.freeze([
      Object.freeze({
        id: 'map6_toxic_tanks',
        type: 'TOXIC_TANK' as const,
        labelVi: 'Bể Độc Băng Ngầm',
        alertLabelVi: 'Cảnh báo bể độc sắp vỡ!',
        intervalSec: 16,
        telegraphSec: 1.35,
        destructibility: 'BOTH' as const,
        hitMask: ['player', 'enemy'] as const,
        hitsToTrigger: 3,
        durationSec: 5,
        radius: 175,
        placements: Object.freeze([
          Object.freeze({ x: 1180 }),
          Object.freeze({ x: 2580 }),
          Object.freeze({ x: 3980 }),
        ]),
      }),
    ]),
    hazardSummary: 'Sàn băng trơn gồ ghề + Hàn Khí 2.2s (-28% tốc) · 3 hố bùn băng (-32% tốc) · Bão tuyết giảm tầm nhìn · Bể Độc (16s / 3 đòn)',
    terrainSummary: '132m (6600px) · Sàn mở không bệ vướng, trượt đà quán tính băng gồ ghề',
    tierSummary: 'Sàn phẳng mở rộng · Bể Độc chiến thuật hai chiều',
    pillarEffectSummary: 'Trụ băng vỡ tỏa sương lạnh làm chậm kẻ địch',
    jumpPadSummary: 'Mạch Khí Băng phóng lên tường thành cao',
    signatureTerrainTitle: 'DỐC BĂNG TRƠN & BỂ ĐỘC',
    signatureTerrainSummary: 'Mặt băng giảm ma sát trượt đà · Bể Độc vỡ (3 đòn / 16s) tỏa mây độc 5s & -20% DEF',
    explosivePropSummary: 'Tinh Thể Hàn Băng nổ 220px & làm chậm 2.5s',
  }),
  Object.freeze({
    id: 'map7',
    mapNumber: 7,
    name: 'THUNG LŨNG HỦY DIỆT',
    subtitle: 'Thung lũng tro tàn rực lửa',
    difficultyLabel: 'Map 7 · Tro Tàn',
    accentHex: '#f97316',
    stageCount: 20,
    worldWidth: 7200,
    worldWidthMeters: 144,
    aiPacing: 'TACTICAL_SLOW',
    maxSimultaneousAttackers: 2,
    isExpansionMap: true,
    combatEnabled: true,
    requiresPreviousMapCleared: 'map6',
    normalDebuffs: Object.freeze({
      atkDelta: 0,
      defDelta: -0.15,
      cooldownDelta: 0,
      healLifestealDelta: 0,
    }),
    hardcoreExtraDebuffs: Object.freeze({
      atkDelta: -0.10,
      defDelta: 0,
      cooldownDelta: 0,
      healLifestealDelta: 0,
    }),
    hardcoreMilestoneShardDrop: HARDCORE_MILESTONE_SHARD_DROPS[7],
    hazards: Object.freeze([
      Object.freeze({
        id: 'map7_collapsing_pillars',
        type: 'COLLAPSING_PILLAR' as const,
        labelVi: 'Trụ Đá Hắc Diện',
        alertLabelVi: 'Cảnh báo công trình sắp sập!',
        intervalSec: 15,
        telegraphSec: 1.4,
        destructibility: 'BOTH' as const,
        hitMask: ['player', 'enemy'] as const,
        baseHp: 220,
        radius: 195,
        placements: Object.freeze([
          Object.freeze({ x: 1320 }),
          Object.freeze({ x: 2920 }),
          Object.freeze({ x: 4520 }),
        ]),
      }),
    ]),
    hazardSummary: 'Khe Tro Phun 8.5s (Thiêu Rụi -35% hồi máu) · Động Đất 14s (nhảy né choáng!) & Khói tro · Trụ Đá sập đè (15s / phá đế)',
    terrainSummary: '144m (7200px) · Sàn mở gồ ghề nhiều tuyến né khe lửa & đá sập',
    tierSummary: 'Sàn phẳng mở rộng · Khe tro & trụ sập hai chiều',
    pillarEffectSummary: 'Cột đá nứt sập đè cả địch lẫn người chơi, ngắt chiêu Boss 0.4s',
    jumpPadSummary: 'Luồng Dung Nham phóng vượt khe nứt lửa',
    signatureTerrainTitle: 'KHE NỨT TRO TÀN & TRỤ SẬP',
    signatureTerrainSummary: 'Khe lửa hất tàn tro · Trụ Đá (15s / phá đế) sập đè diện rộng, choáng 1.0s (Boss 0.4s)',
    explosivePropSummary: 'Hạch Tro Tàn nổ diện rộng & phá giáp nhẹ',
  }),
  Object.freeze({
    id: 'map8',
    mapNumber: 8,
    name: 'ĐIỆN THỜ HƯ VÔ',
    subtitle: 'Đền thờ không gian hư vô',
    difficultyLabel: 'Map 8 · Hư Vô',
    accentHex: '#c084fc',
    stageCount: 20,
    worldWidth: 7800,
    worldWidthMeters: 156,
    aiPacing: 'TACTICAL_SLOW',
    maxSimultaneousAttackers: 2,
    isExpansionMap: true,
    combatEnabled: true,
    requiresPreviousMapCleared: 'map7',
    normalDebuffs: Object.freeze({
      atkDelta: 0,
      defDelta: 0,
      cooldownDelta: 0.15,
      healLifestealDelta: 0,
    }),
    hardcoreExtraDebuffs: Object.freeze({
      atkDelta: -0.10,
      defDelta: -0.10,
      cooldownDelta: 0,
      healLifestealDelta: 0,
    }),
    hardcoreMilestoneShardDrop: HARDCORE_MILESTONE_SHARD_DROPS[8],
    hazards: Object.freeze([
      Object.freeze({
        id: 'map8_lightning_pylons',
        type: 'LIGHTNING_PYLON' as const,
        labelVi: 'Cặp Cột Lôi Điện',
        alertLabelVi: 'Cảnh báo hồ quang sét sắp phóng!',
        intervalSec: 14,
        telegraphSec: 1.3,
        destructibility: 'PERIODIC' as const,
        hitMask: ['player', 'enemy'] as const,
        radius: 56,
        placements: Object.freeze([
          Object.freeze({ x: 960, endX: 2040, heightOffset: 62 }),
          Object.freeze({ x: 2680, endX: 3820, heightOffset: 68 }),
          Object.freeze({ x: 4460, endX: 5580, heightOffset: 62 }),
        ]),
      }),
    ]),
    hazardSummary: 'Trọng lực đảo chu kỳ 16s + Xoáy Hư Vô · 2 Lốc Xoáy Hư Vô di động (Boss miễn hất) · Cặp Cột Lôi Điện (14s)',
    terrainSummary: '156m (7800px) · Sàn mở cổ ngữ gồ ghề quy mô đại chiến',
    tierSummary: 'Sàn phẳng mở rộng · Đấu trường đại quy mô',
    pillarEffectSummary: 'Trụ phù văn vỡ giải phóng sóng áp chế hư không',
    jumpPadSummary: 'Cổng Không Gian đưa lên bệ đá tầng đỉnh',
    signatureTerrainTitle: 'ĐÀI PHÙ VĂN & CỘT SÉT ĐÔI',
    signatureTerrainSummary: 'Đài cổ ngữ cộng hưởng năng lượng · Cặp Cột Sét bắn tia ngang mỗi 14s đẩy lùi & ngắt chiêu',
    explosivePropSummary: 'Lõi Tinh Vân nổ hút nhẹ & +25 NL Q',
  }),
]);

export const EXPANSION_MAP_BY_ID: Record<ExpansionMapId, ExpansionMapConfig> = {
  map6: EXPANSION_MAP_CONFIGS[0],
  map7: EXPANSION_MAP_CONFIGS[1],
  map8: EXPANSION_MAP_CONFIGS[2],
};

export function isExpansionMapId(id: string): id is ExpansionMapId {
  return id === 'map6' || id === 'map7' || id === 'map8';
}

export function getExpansionStageKey(
  mapId: ExpansionMapId,
  mode: DifficultyMode
): ExpansionStageProgressKey {
  const modeKey = mode === 'HARDCORE' ? 'hardcore' : 'normal';
  return `${mapId}_${modeKey}_stage` as ExpansionStageProgressKey;
}

export function createDefaultExpansionProgress(): ExpansionProgressState {
  return {
    map6_normal_stage: 0,
    map6_hardcore_stage: 0,
    map7_normal_stage: 0,
    map7_hardcore_stage: 0,
    map8_normal_stage: 0,
    map8_hardcore_stage: 0,
    selectedDifficultyMode: 'NORMAL',
  };
}

function clampExpansionStage(value: unknown): number {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(EXPANSION_STAGE_SCALING.stagesPerMap, Math.floor(num)));
}

export function sanitizeExpansionProgress(
  raw?: Partial<ExpansionProgressState> | null
): ExpansionProgressState {
  const base = createDefaultExpansionProgress();
  if (!raw || typeof raw !== 'object') return base;
  return {
    map6_normal_stage: clampExpansionStage(raw.map6_normal_stage),
    map6_hardcore_stage: clampExpansionStage(raw.map6_hardcore_stage),
    map7_normal_stage: clampExpansionStage(raw.map7_normal_stage),
    map7_hardcore_stage: clampExpansionStage(raw.map7_hardcore_stage),
    map8_normal_stage: clampExpansionStage(raw.map8_normal_stage),
    map8_hardcore_stage: clampExpansionStage(raw.map8_hardcore_stage),
    selectedDifficultyMode: raw.selectedDifficultyMode === 'HARDCORE' ? 'HARDCORE' : 'NORMAL',
  };
}

export function getExpansionClearedStage(
  progress: ExpansionProgressState,
  mapId: ExpansionMapId,
  mode: DifficultyMode
): number {
  return progress[getExpansionStageKey(mapId, mode)] ?? 0;
}

/**
 * Unified sequential unlock check matching Maps 1–5:
 *   Map 6 requires Map 5 (astral_void_spire) Stage 15 cleared.
 *   Maps 7–8 require Stage 20 of the previous map in Normal.
 */
export function isExpansionMapUnlocked(
  campaignProgress: CampaignProgressData,
  expansionProgress: ExpansionProgressState,
  mapId: ExpansionMapId
): boolean {
  if (mapId === 'map6') {
    return (campaignProgress.clearedStages.astral_void_spire ?? 0) >= 15;
  }
  const prevId: ExpansionMapId = mapId === 'map7' ? 'map6' : 'map7';
  const prevNormal = expansionProgress[getExpansionStageKey(prevId, 'NORMAL')] ?? 0;
  return prevNormal >= EXPANSION_STAGE_SCALING.stagesPerMap;
}

export function isExpansionStageUnlocked(
  campaign: CampaignProgressData, expansion: ExpansionProgressState, mapId: ExpansionMapId, stage: number,
): boolean {
  return isExpansionMapUnlocked(campaign, expansion, mapId) && Number.isInteger(stage) && stage >= 1 &&
    stage <= EXPANSION_MAP_BY_ID[mapId].stageCount &&
    stage <= getExpansionClearedStage(expansion, mapId, 'NORMAL') + 1;
}

export function getExpansionUnlockRequirementLabel(mapId: ExpansionMapId): string {
  if (mapId === 'map6') return 'Vượt Stage 15 THÁP HƯ KHÔNG';
  if (mapId === 'map7') return 'Vượt Stage 20 PHÁO ĐÀI BĂNG GIÁ';
  return 'Vượt Stage 20 THUNG LŨNG HỦY DIỆT';
}

