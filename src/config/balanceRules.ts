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
    9: Object.freeze({ min: 5500, max: 10500 }),
    10: Object.freeze({ min: 7000, max: 13000 }),
    11: Object.freeze({ min: 9000, max: 16500 }),
    12: Object.freeze({ min: 11500, max: 21000 }),
  }),
  hardcoreMilestoneShards: Object.freeze<Record<ExpansionMapNumber, HardcoreMilestoneShardDrop>>({
    6: Object.freeze({ min: 5, max: 8 }),
    7: Object.freeze({ min: 8, max: 12 }),
    8: Object.freeze({ min: 12, max: 16 }),
    9: Object.freeze({ min: 14, max: 18 }),
    10: Object.freeze({ min: 16, max: 20 }),
    11: Object.freeze({ min: 18, max: 24 }),
    12: Object.freeze({ min: 20, max: 28 }),
  }),
  hardcoreMilestoneEmeralds: Object.freeze<Record<ExpansionMapNumber, RewardRange>>({
    6: Object.freeze({ min: 50, max: 80 }),
    7: Object.freeze({ min: 80, max: 120 }),
    8: Object.freeze({ min: 120, max: 180 }),
    9: Object.freeze({ min: 150, max: 220 }),
    10: Object.freeze({ min: 180, max: 260 }),
    11: Object.freeze({ min: 210, max: 300 }),
    12: Object.freeze({ min: 250, max: 360 }),
  }),
  hardcoreMilestoneFullHeroSubWeights: Object.freeze<Record<ExpansionMapNumber, FullHeroSubWeights>>({
    6: Object.freeze({ A: 0.06, S: 0.015, 'S+': 0.005 }),
    7: Object.freeze({ A: 0.055, S: 0.018, 'S+': 0.007 }),
    8: Object.freeze({ A: 0.05, S: 0.02, 'S+': 0.01 }),
    9: Object.freeze({ A: 0.045, S: 0.022, 'S+': 0.013 }),
    10: Object.freeze({ A: 0.04, S: 0.025, 'S+': 0.015 }),
    11: Object.freeze({ A: 0.036, S: 0.027, 'S+': 0.017 }),
    12: Object.freeze({ A: 0.032, S: 0.028, 'S+': 0.02 }),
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
    9: 4.25,
    10: 5.05,
    11: 5.95,
    12: 7.00,
  }),
  promptBaselineReference: Object.freeze({
    hpPerStage: 0.09,
    atkPerStage: 0.055,
    defPerStage: 0.04,
    baseMapMultipliers: Object.freeze<Record<ExpansionMapNumber, number>>({
      6: 1.25,
      7: 1.75,
      8: 2.50,
      9: 3.15,
      10: 3.85,
      11: 4.65,
      12: 5.50,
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
  Object.freeze({
    id: 'map9',
    mapNumber: 9,
    name: 'THÀNH QUÁCH LIỆT NHẬT',
    subtitle: 'Pháo đài nhật thực sau Cổng 8 Đá',
    difficultyLabel: 'Map 9 · Hồi III · Liệt Nhật',
    accentHex: '#f59e0b',
    stageCount: 20,
    worldWidth: 8000,
    worldWidthMeters: 160,
    aiPacing: 'TACTICAL_SLOW',
    maxSimultaneousAttackers: 2,
    isExpansionMap: true,
    combatEnabled: true,
    requiresPreviousMapCleared: 'map8',
    requiresCelestialGate: true,
    normalDebuffs: Object.freeze({
      atkDelta: -0.10,
      defDelta: -0.10,
      cooldownDelta: 0,
      healLifestealDelta: -0.10,
    }),
    hardcoreExtraDebuffs: Object.freeze({
      atkDelta: -0.10,
      defDelta: 0,
      cooldownDelta: 0.15,
      healLifestealDelta: 0,
    }),
    hardcoreMilestoneShardDrop: HARDCORE_MILESTONE_SHARD_DROPS[9],
    hazards: Object.freeze([
      Object.freeze({
        id: 'map9_solar_pillars',
        type: 'COLLAPSING_PILLAR' as const,
        labelVi: 'Trụ Nhật Thực Cổ',
        alertLabelVi: 'Trụ Nhật Thực sắp đổ sập!',
        intervalSec: 14,
        telegraphSec: 1.35,
        destructibility: 'BOTH' as const,
        hitMask: ['player', 'enemy'] as const,
        baseHp: 260,
        radius: 205,
        placements: Object.freeze([
          Object.freeze({ x: 1420 }),
          Object.freeze({ x: 3260 }),
          Object.freeze({ x: 5180 }),
        ]),
      }),
    ]),
    hazardSummary: 'Trụ Nhật Thực sập (14s / phá đế) · Đội hình Thương Kỵ & Quân Sư Kết Giới bọc cánh',
    terrainSummary: '160m (8000px) · Tường thành liệt nhật hậu Cổng Thiên Thể',
    tierSummary: 'Hồi III · Nhật Thực Vực Sâu',
    pillarEffectSummary: 'Trụ cổ vỡ tạo sóng xung kích ngắt chiêu quân địch',
    jumpPadSummary: 'Đài Nhảy Nhật Quang vọt qua tuyến chặn',
    signatureTerrainTitle: 'THÀNH QUÁCH LIỆT NHẬT',
    signatureTerrainSummary: 'Yêu cầu mở Cổng 8 Đá Thiên Thể · Sát thương thiêu đốt kết hợp trụ sập chiến thuật',
    explosivePropSummary: 'Hạch Nhật Thực nổ 240px & giảm giáp 20%',
  }),
  Object.freeze({
    id: 'map10',
    mapNumber: 10,
    name: 'VỰC GIÓ SƯƠNG BẠC',
    subtitle: 'Hẻm núi ảo ảnh và bão tuyết bạc',
    difficultyLabel: 'Map 10 · Hồi III · Sương Bạc',
    accentHex: '#67e8f9',
    stageCount: 20,
    worldWidth: 8200,
    worldWidthMeters: 164,
    aiPacing: 'TACTICAL_SLOW',
    maxSimultaneousAttackers: 2,
    isExpansionMap: true,
    combatEnabled: true,
    requiresPreviousMapCleared: 'map9',
    requiresCelestialGate: true,
    normalDebuffs: Object.freeze({
      atkDelta: -0.15,
      defDelta: 0,
      cooldownDelta: 0.15,
      healLifestealDelta: 0,
    }),
    hardcoreExtraDebuffs: Object.freeze({
      atkDelta: 0,
      defDelta: -0.15,
      cooldownDelta: 0,
      healLifestealDelta: -0.15,
    }),
    hardcoreMilestoneShardDrop: HARDCORE_MILESTONE_SHARD_DROPS[10],
    hazards: Object.freeze([
      Object.freeze({
        id: 'map10_frost_tanks',
        type: 'TOXIC_TANK' as const,
        labelVi: 'Bể Sương Hàn Tím',
        alertLabelVi: 'Sương Hàn Tím sắp tràn ra!',
        intervalSec: 14,
        telegraphSec: 1.3,
        destructibility: 'BOTH' as const,
        hitMask: ['player', 'enemy'] as const,
        hitsToTrigger: 3,
        durationSec: 5.5,
        radius: 190,
        placements: Object.freeze([
          Object.freeze({ x: 1480 }),
          Object.freeze({ x: 3420 }),
          Object.freeze({ x: 5420 }),
        ]),
      }),
    ]),
    hazardSummary: 'Bể Sương Hàn Tím (14s / 3 đòn) · Ảo Ảnh Pháp Sư & Ma Ưng Kẽ Nứt công kích từ trên cao',
    terrainSummary: '164m (8200px) · Hẻm núi băng bạc đa tầng tầm nhìn thấp',
    tierSummary: 'Hồi III · Vực Sương Bạc',
    pillarEffectSummary: 'Bể sương vỡ làm suy yếu giáp cả hai phe',
    jumpPadSummary: 'Gió Bạc bốc thẳng lên tầng không trung',
    signatureTerrainTitle: 'VỰC GIÓ SƯƠNG BẠC',
    signatureTerrainSummary: 'Chiến trường săn không chiến của Ma Ưng Kẽ Nứt & Ảo Ảnh Pháp Sư',
    explosivePropSummary: 'Tinh Thạch Sương Bạc nổ đóng băng cục bộ',
  }),
  Object.freeze({
    id: 'map11',
    mapNumber: 11,
    name: 'CẤM ĐỊA BÓNG KHUYẾT',
    subtitle: 'Ngục giam cổ ngữ của bóng đêm khuyết',
    difficultyLabel: 'Map 11 · Hồi III · Bóng Khuyết',
    accentHex: '#e11d48',
    stageCount: 20,
    worldWidth: 8400,
    worldWidthMeters: 168,
    aiPacing: 'TACTICAL_SLOW',
    maxSimultaneousAttackers: 2,
    isExpansionMap: true,
    combatEnabled: true,
    requiresPreviousMapCleared: 'map10',
    requiresCelestialGate: true,
    normalDebuffs: Object.freeze({
      atkDelta: -0.10,
      defDelta: -0.15,
      cooldownDelta: 0.10,
      healLifestealDelta: -0.10,
    }),
    hardcoreExtraDebuffs: Object.freeze({
      atkDelta: -0.10,
      defDelta: -0.10,
      cooldownDelta: 0.10,
      healLifestealDelta: -0.10,
    }),
    hardcoreMilestoneShardDrop: HARDCORE_MILESTONE_SHARD_DROPS[11],
    hazards: Object.freeze([
      Object.freeze({
        id: 'map11_crimson_pylons',
        type: 'LIGHTNING_PYLON' as const,
        labelVi: 'Cột Huyết Lôi',
        alertLabelVi: 'Huyết Lôi sắp cắt ngang sàn!',
        intervalSec: 13,
        telegraphSec: 1.25,
        destructibility: 'PERIODIC' as const,
        hitMask: ['player', 'enemy'] as const,
        radius: 60,
        placements: Object.freeze([
          Object.freeze({ x: 1100, endX: 2300, heightOffset: 62 }),
          Object.freeze({ x: 3100, endX: 4350, heightOffset: 66 }),
          Object.freeze({ x: 5200, endX: 6450, heightOffset: 62 }),
        ]),
      }),
    ]),
    hazardSummary: 'Cột Huyết Lôi quét ngang mỗi 13s · Liên quân Tinh Anh +20 Smart AI',
    terrainSummary: '168m (8400px) · Hành lang ngục tối dẫn vào nơi giam cầm Huyền Thoại',
    tierSummary: 'Hồi III · Ngục Bóng Khuyết',
    pillarEffectSummary: 'Cột sét cắt ngang cả đồng minh lẫn địch khi sơ hở',
    jumpPadSummary: 'Cổng Hư Bóng dịch chuyển nhanh qua tia sét',
    signatureTerrainTitle: 'CẤM ĐỊA BÓNG KHUYẾT',
    signatureTerrainSummary: 'Ngưỡng cuối trước Tinh Đài — kẻ địch phối hợp bọc hậu và bảo kê khiên liên tục',
    explosivePropSummary: 'Huyết Ấn Nổ gây sát thương chuẩn diện rộng',
  }),
  Object.freeze({
    id: 'map12',
    mapNumber: 12,
    name: 'TINH ĐÀI HƯ ẢNH',
    subtitle: 'Tận cùng bầu trời nhật thực — Đỉnh cao 12 Bản Đồ',
    difficultyLabel: 'Map 12 · Hồi III · Tận Thế',
    accentHex: '#f8fafc',
    stageCount: 20,
    worldWidth: 8800,
    worldWidthMeters: 176,
    aiPacing: 'TACTICAL_SLOW',
    maxSimultaneousAttackers: 2,
    isExpansionMap: true,
    combatEnabled: true,
    requiresPreviousMapCleared: 'map11',
    requiresCelestialGate: true,
    normalDebuffs: Object.freeze({
      atkDelta: -0.15,
      defDelta: -0.15,
      cooldownDelta: 0.15,
      healLifestealDelta: -0.15,
    }),
    hardcoreExtraDebuffs: Object.freeze({
      atkDelta: -0.15,
      defDelta: -0.15,
      cooldownDelta: 0.15,
      healLifestealDelta: -0.15,
    }),
    hardcoreMilestoneShardDrop: HARDCORE_MILESTONE_SHARD_DROPS[12],
    hazards: Object.freeze([
      Object.freeze({
        id: 'map12_astral_pylons',
        type: 'LIGHTNING_PYLON' as const,
        labelVi: 'Cột Tinh Điện Vô Sắc',
        alertLabelVi: 'Tinh Điện Vô Sắc sắp phóng!',
        intervalSec: 12.5,
        telegraphSec: 1.2,
        destructibility: 'PERIODIC' as const,
        hitMask: ['player', 'enemy'] as const,
        radius: 62,
        placements: Object.freeze([
          Object.freeze({ x: 1120, endX: 2420, heightOffset: 64 }),
          Object.freeze({ x: 3320, endX: 4680, heightOffset: 68 }),
          Object.freeze({ x: 5620, endX: 7020, heightOffset: 64 }),
        ]),
      }),
    ]),
    hazardSummary: 'Tinh Điện Vô Sắc 12.5s · Toàn bộ tinh binh +20 Smart AI & Huyễn Thân Daritod',
    terrainSummary: '176m (8800px) · Tinh đài vô cực giữa khoảng không nhật thực',
    tierSummary: 'Hồi III · Đỉnh Tận Thế (Map 12)',
    pillarEffectSummary: 'Sóng tinh điện phá nhịp tụ lực của kẻ địch',
    jumpPadSummary: 'Tinh Mạch phóng cao vượt đòn quét sàn',
    signatureTerrainTitle: 'TINH ĐÀI HƯ ẢNH',
    signatureTerrainSummary: 'Ải thử thách tối thượng của Chiến Dịch 12 Bản Đồ, mở khóa dấu ấn giải cứu SSS Max',
    explosivePropSummary: 'Lõi Tinh Cầu nổ diện rộng & hồi 30 NL Q',
  }),
]);

export const EXPANSION_MAP_BY_ID: Record<ExpansionMapId, ExpansionMapConfig> = {
  map6: EXPANSION_MAP_CONFIGS[0],
  map7: EXPANSION_MAP_CONFIGS[1],
  map8: EXPANSION_MAP_CONFIGS[2],
  map9: EXPANSION_MAP_CONFIGS[3],
  map10: EXPANSION_MAP_CONFIGS[4],
  map11: EXPANSION_MAP_CONFIGS[5],
  map12: EXPANSION_MAP_CONFIGS[6],
};

export function isExpansionMapId(id: string): id is ExpansionMapId {
  return (
    id === 'map6' ||
    id === 'map7' ||
    id === 'map8' ||
    id === 'map9' ||
    id === 'map10' ||
    id === 'map11' ||
    id === 'map12'
  );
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
    map9_normal_stage: 0,
    map9_hardcore_stage: 0,
    map10_normal_stage: 0,
    map10_hardcore_stage: 0,
    map11_normal_stage: 0,
    map11_hardcore_stage: 0,
    map12_normal_stage: 0,
    map12_hardcore_stage: 0,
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
    map9_normal_stage: clampExpansionStage(raw.map9_normal_stage),
    map9_hardcore_stage: clampExpansionStage(raw.map9_hardcore_stage),
    map10_normal_stage: clampExpansionStage(raw.map10_normal_stage),
    map10_hardcore_stage: clampExpansionStage(raw.map10_hardcore_stage),
    map11_normal_stage: clampExpansionStage(raw.map11_normal_stage),
    map11_hardcore_stage: clampExpansionStage(raw.map11_hardcore_stage),
    map12_normal_stage: clampExpansionStage(raw.map12_normal_stage),
    map12_hardcore_stage: clampExpansionStage(raw.map12_hardcore_stage),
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
 * Unified sequential unlock check matching Maps 1–12:
 *   Map 6 requires Map 5 (astral_void_spire) Stage 15 cleared.
 *   Maps 7–8 require Stage 20 of the previous map in Normal.
 *   Maps 9–12 require the 8 Celestial Eclipse Stones Gate opened (`celestialGateOpened === true`)
 *   AND Stage 20 of the previous map cleared.
 */
export function isExpansionMapUnlocked(
  campaignProgress: CampaignProgressData,
  expansionProgress: ExpansionProgressState,
  mapId: ExpansionMapId,
  celestialGateOpened = false
): boolean {
  const cfg = EXPANSION_MAP_BY_ID[mapId];
  if (cfg?.requiresCelestialGate && !celestialGateOpened) {
    return false;
  }
  if (mapId === 'map6') {
    return (campaignProgress.clearedStages.astral_void_spire ?? 0) >= 15;
  }
  const prevMapById: Record<Exclude<ExpansionMapId, 'map6'>, ExpansionMapId> = {
    map7: 'map6',
    map8: 'map7',
    map9: 'map8',
    map10: 'map9',
    map11: 'map10',
    map12: 'map11',
  };
  const prevId = prevMapById[mapId];
  const prevNormal = expansionProgress[getExpansionStageKey(prevId, 'NORMAL')] ?? 0;
  return prevNormal >= EXPANSION_STAGE_SCALING.stagesPerMap;
}

export function isExpansionStageUnlocked(
  campaign: CampaignProgressData,
  expansion: ExpansionProgressState,
  mapId: ExpansionMapId,
  stage: number,
  celestialGateOpened = false
): boolean {
  return (
    isExpansionMapUnlocked(campaign, expansion, mapId, celestialGateOpened) &&
    Number.isInteger(stage) &&
    stage >= 1 &&
    stage <= EXPANSION_MAP_BY_ID[mapId].stageCount &&
    stage <= getExpansionClearedStage(expansion, mapId, 'NORMAL') + 1
  );
}

export function getExpansionUnlockRequirementLabel(mapId: ExpansionMapId): string {
  switch (mapId) {
    case 'map6': return 'Vượt Stage 15 THÁP HƯ KHÔNG';
    case 'map7': return 'Vượt Stage 20 PHÁO ĐÀI BĂNG GIÁ';
    case 'map8': return 'Vượt Stage 20 THUNG LŨNG HỦY DIỆT';
    case 'map9': return 'Mở Cổng 8 Đá Thiên Thể & vượt Stage 20 ĐIỆN THỜ HƯ VÔ';
    case 'map10': return 'Vượt Stage 20 THÀNH QUÁCH LIỆT NHẬT';
    case 'map11': return 'Vượt Stage 20 VỰC GIÓ SƯƠNG BẠC';
    case 'map12': return 'Vượt Stage 20 CẤM ĐỊA BÓNG KHUYẾT';
  }
}

