import { CHARACTER_DEFINITIONS } from '../classes';
import { CharacterId, HeroRole, HeroTier } from '../types';

export const MIN_HERO_LEVEL = 1;
export const MAX_HERO_LEVEL = 5;
export const SHARDS_PER_HERO = 40;

/**
 * Target Lv.5 Overall Power Cap per tier (actual per-hero cap varies around this value).
 * Calculated purely from Hero base stats + Hero Level 1..5 (excludes Gear & Runes).
 */
export const TIER_POWER_CAP_TARGET: Record<HeroTier, number> = {
  B: 880,
  A: 905,
  'A+': 930,
  S: 955,
  'S+': 980,
  SS: 1005,
  SSS: 1140,
  'SSS Max': 1245,
};

/**
 * Tier Lv.1 baseline power target so progression from Lv.1 -> Lv.5 feels meaningful without steep inflation.
 */
const TIER_POWER_BASE_TARGET: Record<HeroTier, number> = {
  B: 500,
  A: 512,
  'A+': 524,
  S: 536,
  'S+': 548,
  SS: 560,
  SSS: 668,
  'SSS Max': 743,
};

/**
 * Emerald cost for upgrading Hero Level: [Lv1->2, Lv2->3, Lv3->4, Lv4->5].
 * Each step also consumes 1 spare duplicate copy.
 */
export const TIER_EMERALD_UPGRADE_COSTS: Record<HeroTier, [number, number, number, number]> = {
  B: [24, 52, 104, 160],
  A: [35, 74, 148, 230],
  'A+': [54, 112, 204, 310],
  S: [100, 176, 280, 430],
  'S+': [136, 240, 380, 580],
  SS: [180, 320, 510, 780],
  SSS: [240, 420, 660, 980],
  'SSS Max': [300, 520, 820, 1200],
};

/**
 * Base tier scale multiplier applied to each hero's custom stat growth curve from Lv.1 to Lv.5.
 */
const TIER_GROWTH_SCALAR: Record<HeroTier, number> = {
  B: 1.22,
  A: 1.28,
  'A+': 1.35,
  S: 1.42,
  'S+': 1.49,
  SS: 1.56,
  SSS: 1.72,
  'SSS Max': 1.88,
};

/** Anti-inflation compression applied to base Lv.1→Lv.5 stat growth curves. */
export const HERO_LEVEL_GROWTH_COMPRESSION = 0.78;

export interface HeroLevelStatCurve {
  /** Total bonus at Lv.5 BEFORE tier scalar? No — exact total bonus reached at Lv.5! */
  hpPctAtMax: number;
  atkPctAtMax: number;
  armorAtMax: number;
  magicArmorAtMax: number;
  critRateAtMax: number;
  critDamageAtMax: number;
  attackSpeedPctAtMax: number;
  cdrPctAtMax: number;
  energyGainPctAtMax: number;
  moveSpeedFlatAtMax: number;
}

export interface HeroPassiveMilestone {
  level: 2 | 3 | 4 | 5;
  title: string;
  effectText: string;
  /** Real combat bonuses accumulated up to current level */
  combatMods?: {
    skillDmgPct?: number;
    guardBreakPct?: number;
    passiveProcDmgPct?: number;
    lifestealPct?: number;
    energyOnHit?: number;
    critDmgBonus?: number;
    cdrBonusPct?: number;
  };
}

export interface HeroProgressionProfile {
  /** Small hero-specific variance around TIER_POWER_CAP_TARGET (e.g. -14 .. +16) */
  powerCapOffset: number;
  /** Small hero-specific variance around Lv.1 starting power */
  powerBaseOffset: number;
  /** Distinct stat identity across Lv.1 -> Lv.5 */
  growth: HeroLevelStatCurve;
  /** Distinct per-level passive milestones unlocked at Lv.2, Lv.3, Lv.4, Lv.5 */
  passiveMilestones: [
    HeroPassiveMilestone,
    HeroPassiveMilestone,
    HeroPassiveMilestone,
    HeroPassiveMilestone,
  ];
}

export interface ComputedHeroLevelBonuses {
  level: number;
  hpPct: number;
  atkPct: number;
  armor: number;
  magicArmor: number;
  critRate: number;
  critDamage: number;
  attackSpeedPct: number;
  cdrPct: number;
  energyGainPct: number;
  moveSpeedFlat: number;
  // Accumulated passive combat modifiers
  skillDmgMult: number;
  guardBreakMult: number;
  passiveProcMult: number;
  lifestealBonus: number;
  energyOnHitBonus: number;
  unlockedPassives: HeroPassiveMilestone[];
}

export interface HeroPowerRating {
  current: number;
  maxCap: number;
  ratio: number; // 0..1
}

export interface HeroUpgradeCost {
  nextLevel: number;
  copiesRequired: number;
  emeraldsRequired: number;
}

/**
 * EXHAUSTIVE REGISTRY keyed strictly by `CharacterId`.
 * TypeScript enforces at compile time that ANY new hero added to `CharacterId`
 * MUST define its 5-level growth curve, power cap variance, and passive milestones here!
 */
export const HERO_PROGRESSION_REGISTRY: Record<CharacterId, HeroProgressionProfile> = {
  futugo: {
    powerCapOffset: -2,
    powerBaseOffset: -1,
    growth: {
      hpPctAtMax: 0.24,
      atkPctAtMax: 0.28,
      armorAtMax: 6,
      magicArmorAtMax: 12,
      critRateAtMax: 0.05,
      critDamageAtMax: 0.14,
      attackSpeedPctAtMax: 0.05,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.1,
      moveSpeedFlatAtMax: 10,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Mầm Nảy Rễ Sâu',
        effectText: 'Nổ Hạt Mầm gây thêm +12% ST và kéo dài thời gian gắn Hạt Mầm từ 5.0s → 6.0s.',
        combatMods: { passiveProcDmgPct: 0.12 },
      },
      {
        level: 3,
        title: 'Bụi Gai Cứng Cáp',
        effectText: 'Độ bền Bụi Gai [E] tăng (+35 độ bền: 180 → 215 chuẩn) và phản sát thương phép nhẹ lên địch cận chiến đập vào bụi.',
        combatMods: { passiveProcDmgPct: 0.08 },
      },
      {
        level: 4,
        title: 'Sinh Lực Rừng Xanh',
        effectText: 'Giảm 5% hồi chiêu và hồi thêm +1.5 Năng Lượng mỗi hạt đánh thường trúng địch.',
        combatMods: { cdrBonusPct: 0.05, energyOnHit: 1.5 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Cổ Thụ Bừng Nở',
        effectText: 'Cổ Mộc Trỗi Dậy [Q] tăng +18% ST và +18% Phá Giáp Thế lên mục tiêu có 3 tầng Hạt Mầm.',
        combatMods: { skillDmgPct: 0.18, guardBreakPct: 0.18 },
      },
    ],
  },
  centone: {
    powerCapOffset: 0,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: 0.48, atkPctAtMax: 0.56, armorAtMax: 13, magicArmorAtMax: 18,
      critRateAtMax: 0.11, critDamageAtMax: 0.3, attackSpeedPctAtMax: 0.1,
      cdrPctAtMax: 0.1, energyGainPctAtMax: 0.13, moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      { level: 2, title: 'Tần Số Sắc Bén', effectText: 'Cộng Hưởng tăng +28% → +34% ST & +10% ST Chí Mạng.', combatMods: { critDmgBonus: 0.1 } },
      { level: 3, title: 'Xung Âm Xuyên Thấu', effectText: 'Sát thương Vỡ Âm & loạt [R] tăng +25%, hồi +1.5 Năng Lượng mỗi đòn trúng.', combatMods: { energyOnHit: 1.5, passiveProcDmgPct: 0.25 } },
      { level: 4, title: 'Quá Tải Bền Vững', effectText: 'Thời gian Quá Tải [R] tăng 4.5s → 5.5s, giảm 6% hồi chiêu & làm chậm [E]/[R] +0.8s.', combatMods: { cdrBonusPct: 0.06 } },
      { level: 5, title: 'Thức Tỉnh · Giao Hưởng Tuyệt Âm', effectText: 'Chiêu [Q] và loạt [R] tăng +22% ST; bắn [Q] khi đang Quá Tải [R] kích hoạt Tuyệt Âm Quá Tải (+25% ST & gia hạn 1.5s Quá Tải).', combatMods: { skillDmgPct: 0.22 } },
    ],
  },
  boeshoko: {
    powerCapOffset: 1,
    powerBaseOffset: 1,
    growth: {
      hpPctAtMax: 0.4, atkPctAtMax: 0.36, armorAtMax: 15, magicArmorAtMax: 12,
      critRateAtMax: 0.06, critDamageAtMax: 0.16, attackSpeedPctAtMax: 0.06,
      cdrPctAtMax: 0.06, energyGainPctAtMax: 0.08, moveSpeedFlatAtMax: 10,
    },
    passiveMilestones: [
      { level: 2, title: 'Trúc Phá Thế', effectText: '+15% sát thương Giáp Thế.', combatMods: { guardBreakPct: 0.15 } },
      { level: 3, title: 'Nội Kình Hồi Chuyển', effectText: '+3% Hút Máu.', combatMods: { lifestealPct: 0.03 } },
      { level: 4, title: 'Song Côn Liên Hoàn', effectText: 'Giảm 5% hồi chiêu.', combatMods: { cdrBonusPct: 0.05 } },
      { level: 5, title: 'Thức Tỉnh · Trúc Hỏa', effectText: '+16% sát thương E và Q.', combatMods: { skillDmgPct: 0.16 } },
    ],
  },
  aodawa: {
    powerCapOffset: 2,
    powerBaseOffset: 1,
    growth: {
      hpPctAtMax: 0.4,
      atkPctAtMax: 0.36,
      armorAtMax: 16,
      magicArmorAtMax: 11,
      critRateAtMax: 0.06,
      critDamageAtMax: 0.18,
      attackSpeedPctAtMax: 0.05,
      cdrPctAtMax: 0.06,
      energyGainPctAtMax: 0.08,
      moveSpeedFlatAtMax: 10,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Đại Đao Trầm Trọng',
        effectText: 'Tỷ lệ sát thương chuẩn đòn thường tăng từ 25% → 32% và đòn chọc cuối +18% Phá Giáp Thế.',
        combatMods: { passiveProcDmgPct: 0.12, guardBreakPct: 0.18 },
      },
      {
        level: 3,
        title: 'Dư Chấn Thạch Trấn',
        effectText: 'Sát thương bộc phát Thạch Trấn [E] tăng +16% và thời gian làm chậm tăng +1.0s (3.0s → 4.0s).',
        combatMods: { skillDmgPct: 0.16 },
      },
      {
        level: 4,
        title: 'Thế Núi Vững Chắc',
        effectText: 'Giảm 6% hồi chiêu; mỗi tầng Thế Sơn đang kích hoạt cộng +4 Giáp và +4 Giáp Phép (tối đa 3 tầng).',
        combatMods: { cdrBonusPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Địa Mạch Sụp Đổ',
        effectText: 'Địa Mạch Phá [Q] tăng +20% ST khi tiêu hao tầng Thế Sơn, kèm +4% Hút Máu trên đòn nặng.',
        combatMods: { skillDmgPct: 0.2, lifestealPct: 0.04 },
      },
    ],
  },
  moutte: {
    powerCapOffset: 2,
    powerBaseOffset: 2,
    growth: {
      hpPctAtMax: 0.44,
      atkPctAtMax: 0.53,
      armorAtMax: 13,
      magicArmorAtMax: 22,
      critRateAtMax: 0.1,
      critDamageAtMax: 0.26,
      attackSpeedPctAtMax: 0.09,
      cdrPctAtMax: 0.12,
      energyGainPctAtMax: 0.14,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Tia Sét Liên Hoàn',
        effectText: 'Tia Điện đánh thường tăng +14% ST phép và hồi thêm +1.8 Năng Lượng mỗi phát trúng.',
        combatMods: { passiveProcDmgPct: 0.14, energyOnHit: 1.8 },
      },
      {
        level: 3,
        title: 'Vệt Điện Quá Tải',
        effectText: 'Vệt điện Lôi Bộ [E] gây thêm +20% ST mỗi nhịp và khiên [E] tăng từ 10% → 13% Máu Tối Đa.',
        combatMods: { passiveProcDmgPct: 0.2 },
      },
      {
        level: 4,
        title: 'Đôi Cánh Lôi Quang',
        effectText: 'Giảm 6% hồi chiêu toàn bộ kỹ năng và +18% Phá Giáp Thế khi cú lao [E] trúng trực tiếp.',
        combatMods: { cdrBonusPct: 0.06, guardBreakPct: 0.18 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Thiên Lôi Phán Quyết',
        effectText: 'Sư Điểu Lôi Quang [Q] tăng +22% ST và +15% ST Chí Mạng lên mục tiêu đang bị làm chậm.',
        combatMods: { skillDmgPct: 0.22, critDmgBonus: 0.15 },
      },
    ],
  },
  achiko: {
    powerCapOffset: 2,
    powerBaseOffset: 1,
    growth: {
      hpPctAtMax: 0.38,
      atkPctAtMax: 0.46,
      armorAtMax: 12,
      magicArmorAtMax: 14,
      critRateAtMax: 0.1,
      critDamageAtMax: 0.25,
      attackSpeedPctAtMax: 0.1,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.1,
      moveSpeedFlatAtMax: 15,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Mắt Ưng Truy Dấu',
        effectText: 'Mục tiêu dính Dấu Săn chịu thêm +12% ST từ tên bắn và Ưng Truy [E].',
        combatMods: { passiveProcDmgPct: 0.12 },
      },
      {
        level: 3,
        title: 'Móng Vuốt Rách Giáp',
        effectText: 'Sát thương rỉ máu của Ưng Truy [E] tăng +20% và thêm +18% Phá Giáp Thế.',
        combatMods: { passiveProcDmgPct: 0.2, guardBreakPct: 0.18 },
      },
      {
        level: 4,
        title: 'Cung Thủ Vân Lâm',
        effectText: 'Giảm 6% hồi chiêu và kéo dài bùa tốc bắn / hút máu sau Thiên Không Liệp [Q] từ 5.0s → 6.5s.',
        combatMods: { cdrBonusPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Đại Tiễn Xuyên Mây',
        effectText: 'Đại tiễn Thiên Không Liệp [Q] tăng +22% ST và hoàn trả 15% Năng Lượng khi trúng mục tiêu có Dấu Săn.',
        combatMods: { skillDmgPct: 0.22 },
      },
    ],
  },
  kazetsu: {
    powerCapOffset: 0,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: 0.22,
      atkPctAtMax: 0.24,
      armorAtMax: 6,
      magicArmorAtMax: 6,
      critRateAtMax: 0.05,
      critDamageAtMax: 0.14,
      attackSpeedPctAtMax: 0.06,
      cdrPctAtMax: 0.04,
      energyGainPctAtMax: 0.05,
      moveSpeedFlatAtMax: 14,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Gió Nhẹ Xuyên Khe',
        effectText: 'Đòn kỹ năng +8% sát thương & tăng nhịp chém gió.',
        combatMods: { skillDmgPct: 0.08 },
      },
      {
        level: 3,
        title: 'Bão Thức Nén Lực',
        effectText: 'Phá Giáp Thế địch +12% trên chuỗi kiếm gió.',
        combatMods: { guardBreakPct: 0.12 },
      },
      {
        level: 4,
        title: 'Tâm Phong Tụ Khí',
        effectText: 'Mỗi đòn trúng hồi thêm +1.5 Năng Lượng & giảm 4% CD.',
        combatMods: { energyOnHit: 1.5, cdrBonusPct: 0.04 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Phong Nhận Tuyệt Kỹ',
        effectText: 'Kỹ năng +12% ST · Đòn chí mạng thêm +15% sát thương.',
        combatMods: { skillDmgPct: 0.12, critDmgBonus: 0.15 },
      },
    ],
  },
  ronin: {
    powerCapOffset: 0,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: 0.45,
      atkPctAtMax: 0.46,
      armorAtMax: 18,
      magicArmorAtMax: 12,
      critRateAtMax: 0.08,
      critDamageAtMax: 0.22,
      attackSpeedPctAtMax: 0.07,
      cdrPctAtMax: 0.07,
      energyGainPctAtMax: 0.09,
      moveSpeedFlatAtMax: 12,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Thiết Kiếm Cố Thủ',
        effectText: 'Đòn chém & Phản công phá Giáp Thế +15%.',
        combatMods: { guardBreakPct: 0.15 },
      },
      {
        level: 3,
        title: 'Hỏa Xuyên Kiếm Ý',
        effectText: 'Kỹ năng E/Q tăng +10% sát thương thiêu đốt.',
        combatMods: { skillDmgPct: 0.1 },
      },
      {
        level: 4,
        title: 'Huyết Chiến Bền Bỉ',
        effectText: 'Hút máu +3% trên mọi đòn kiếm cận chiến.',
        combatMods: { lifestealPct: 0.03 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Vạn Kiếm Quy Tông',
        effectText: 'Phá Giáp Thế +18% · Kỹ năng +14% ST.',
        combatMods: { guardBreakPct: 0.18, skillDmgPct: 0.14 },
      },
    ],
  },
  aether: {
    powerCapOffset: 2,
    powerBaseOffset: -2,
    growth: {
      hpPctAtMax: 0.22,
      atkPctAtMax: 0.28,
      armorAtMax: 5,
      magicArmorAtMax: 12,
      critRateAtMax: 0.05,
      critDamageAtMax: 0.14,
      attackSpeedPctAtMax: 0.04,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.11,
      moveSpeedFlatAtMax: 8,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Mạch Lôi Dẫn Truyền',
        effectText: 'Mỗi đòn phép hồi thêm +2 Năng Lượng.',
        combatMods: { energyOnHit: 2 },
      },
      {
        level: 3,
        title: 'Lôi Quang Khuếch Đại',
        effectText: 'Tia Lôi Quang E & Bão Sét Q +12% sát thương.',
        combatMods: { skillDmgPct: 0.12 },
      },
      {
        level: 4,
        title: 'Tụ Điện Tức Thì',
        effectText: 'Giảm thêm 6% hồi chiêu & +12% sát thương nội tại sét.',
        combatMods: { cdrBonusPct: 0.06, passiveProcDmgPct: 0.12 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Lôi Đình Vĩnh Cửu',
        effectText: 'Kỹ năng phép +18% ST · Hồi +2.5 Năng Lượng/đòn.',
        combatMods: { skillDmgPct: 0.18, energyOnHit: 2.5 },
      },
    ],
  },
  huyiyang: {
    powerCapOffset: -4,
    powerBaseOffset: 2,
    growth: {
      hpPctAtMax: 0.28,
      atkPctAtMax: 0.35,
      armorAtMax: 8,
      magicArmorAtMax: 10,
      critRateAtMax: 0.07,
      critDamageAtMax: 0.2,
      attackSpeedPctAtMax: 0.07,
      cdrPctAtMax: 0.06,
      energyGainPctAtMax: 0.09,
      moveSpeedFlatAtMax: 12,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Thuốc Pháo Tinh Luyện',
        effectText: 'Ngòi Nổ dây chuyền tăng +14% sát thương nổ.',
        combatMods: { passiveProcDmgPct: 0.14 },
      },
      {
        level: 3,
        title: 'Sóng Xung Kích Đỏ',
        effectText: 'Pháo nổ phá thêm +16% Giáp Thế địch.',
        combatMods: { guardBreakPct: 0.16 },
      },
      {
        level: 4,
        title: 'Long Pháo Liên Hoàn',
        effectText: 'Tràng Pháo E & Long Pháo Q +14% ST & -5% CD.',
        combatMods: { skillDmgPct: 0.14, cdrBonusPct: 0.05 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Hỏa Pháo Thiên Triều',
        effectText: 'Nội tại Ngòi Nổ +22% ST · +18% ST Chí Mạng.',
        combatMods: { passiveProcDmgPct: 0.22, critDmgBonus: 0.18 },
      },
    ],
  },
  gnyx: {
    powerCapOffset: -6,
    powerBaseOffset: -3,
    growth: {
      hpPctAtMax: 0.31,
      atkPctAtMax: 0.33,
      armorAtMax: 10,
      magicArmorAtMax: 14,
      critRateAtMax: 0.05,
      critDamageAtMax: 0.14,
      attackSpeedPctAtMax: 0.05,
      cdrPctAtMax: 0.09,
      energyGainPctAtMax: 0.12,
      moveSpeedFlatAtMax: 10,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Tơ Rối Gia Cường',
        effectText: 'Sát thương từ Rối & Kỹ năng triệu hồi +12%.',
        combatMods: { passiveProcDmgPct: 0.12 },
      },
      {
        level: 3,
        title: 'Điều Khiển Song Mạch',
        effectText: 'Giảm 5% hồi chiêu & hồi +1.8 NL mỗi đòn trúng.',
        combatMods: { cdrBonusPct: 0.05, energyOnHit: 1.8 },
      },
      {
        level: 4,
        title: 'Kịch Bản Hút Hồn',
        effectText: 'Hút máu +4% khi Rối & đòn dây gây sát thương.',
        combatMods: { lifestealPct: 0.04 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Nhà Hát Hư Không',
        effectText: 'Kỹ năng triệu hồi +18% ST · Nội tại Rối +18% ST.',
        combatMods: { skillDmgPct: 0.18, passiveProcDmgPct: 0.18 },
      },
    ],
  },
  veldris: {
    powerCapOffset: 8,
    powerBaseOffset: 5,
    growth: {
      hpPctAtMax: 0.25,
      atkPctAtMax: 0.38,
      armorAtMax: 6,
      magicArmorAtMax: 10,
      critRateAtMax: 0.09,
      critDamageAtMax: 0.24,
      attackSpeedPctAtMax: 0.09,
      cdrPctAtMax: 0.07,
      energyGainPctAtMax: 0.08,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Thấu Kính Bắn Tỉa',
        effectText: 'Thưởng bắn xa (>5m) tăng từ +18% → +24% ST.',
        combatMods: { passiveProcDmgPct: 0.14 },
      },
      {
        level: 3,
        title: 'Mũi Tên Xuyên Tâm',
        effectText: 'Nổ 3 điểm Mạch Ngắm +25% ST & +16% Phá Giáp Thế.',
        combatMods: { passiveProcDmgPct: 0.25, guardBreakPct: 0.16 },
      },
      {
        level: 4,
        title: 'Dây Neo Phản Xạ',
        effectText: 'Giảm hồi chiêu E khi nổ Mạch Ngắm (1.0s → 1.6s) & -5% CD.',
        combatMods: { cdrBonusPct: 0.05, skillDmgPct: 0.12 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Xạ Tiễn Liên Hoàn',
        effectText: 'Nổ Mạch Ngắm hồi +12 NL & bắn thêm 1 tiễn phản xạ tự động!',
        combatMods: { energyOnHit: 2.2, critDmgBonus: 0.2, skillDmgPct: 0.14 },
      },
    ],
  },
  takayo: {
    powerCapOffset: 4,
    powerBaseOffset: 3,
    growth: {
      hpPctAtMax: 0.44,
      atkPctAtMax: 0.42,
      armorAtMax: 20,
      magicArmorAtMax: 15,
      critRateAtMax: 0.06,
      critDamageAtMax: 0.18,
      attackSpeedPctAtMax: 0.07,
      cdrPctAtMax: 0.06,
      energyGainPctAtMax: 0.09,
      moveSpeedFlatAtMax: 10,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Khung Giáp Titan S+',
        effectText: 'Đòn đấm cơ giới phá Giáp Thế +22%.',
        combatMods: { guardBreakPct: 0.22 },
      },
      {
        level: 3,
        title: 'Đấm Tên Lửa Tăng Áp',
        effectText: 'Kỹ năng E/Q tăng +18% sát thương hỏa lực.',
        combatMods: { skillDmgPct: 0.18 },
      },
      {
        level: 4,
        title: 'Lò Phản Ứng Tự Sửa',
        effectText: 'Hút máu +5% & hồi +2.5 NL mỗi đòn nặng.',
        combatMods: { lifestealPct: 0.05, energyOnHit: 2.5 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Overdrive Gundam',
        effectText: 'Phá Giáp Thế +26% · Kỹ năng +22% ST.',
        combatMods: { guardBreakPct: 0.26, skillDmgPct: 0.22 },
      },
    ],
  },
  oceanor: {
    powerCapOffset: -3,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: 0.38,
      atkPctAtMax: 0.38,
      armorAtMax: 14,
      magicArmorAtMax: 16,
      critRateAtMax: 0.06,
      critDamageAtMax: 0.16,
      attackSpeedPctAtMax: 0.06,
      cdrPctAtMax: 0.09,
      energyGainPctAtMax: 0.12,
      moveSpeedFlatAtMax: 10,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Thủy Triều Dâng Trào',
        effectText: 'Sóng triều & đệ thủy tộc +14% sát thương.',
        combatMods: { passiveProcDmgPct: 0.14 },
      },
      {
        level: 3,
        title: 'Đinh Ba Đè Nặng',
        effectText: 'Phá Giáp Thế +16% & giảm 5% hồi chiêu.',
        combatMods: { guardBreakPct: 0.16, cdrBonusPct: 0.05 },
      },
      {
        level: 4,
        title: 'Hải Lưu Hồi Phục',
        effectText: 'Hút máu +4.5% khi gây sát thương kỹ năng.',
        combatMods: { lifestealPct: 0.045 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Uy Quyền Đại Dương',
        effectText: 'Kỹ năng +20% ST · Nội tại thủy triều +20% ST.',
        combatMods: { skillDmgPct: 0.2, passiveProcDmgPct: 0.2 },
      },
    ],
  },
  tfuneon: {
    powerCapOffset: 3,
    powerBaseOffset: 2,
    growth: {
      hpPctAtMax: 0.43,
      atkPctAtMax: 0.45,
      armorAtMax: 20,
      magicArmorAtMax: 16,
      critRateAtMax: 0.08,
      critDamageAtMax: 0.22,
      attackSpeedPctAtMax: 0.09,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.1,
      moveSpeedFlatAtMax: 14,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Khiên Chống Bạo Động',
        effectText: 'Cú đẩy & đập khiên phá Giáp Thế +20%.',
        combatMods: { guardBreakPct: 0.2 },
      },
      {
        level: 3,
        title: 'Đạn Xuyên Giáp SWAT',
        effectText: 'Chế độ súng & Tiểu Liên Q +14% sát thương.',
        combatMods: { skillDmgPct: 0.14 },
      },
      {
        level: 4,
        title: 'Thay Băng Chiến Thuật',
        effectText: 'Giảm 6% hồi chiêu & hồi +2 NL mỗi đòn trúng.',
        combatMods: { cdrBonusPct: 0.06, energyOnHit: 2 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Áp Chế Tuyệt Đối',
        effectText: 'Kỹ năng +18% ST · Phá Giáp Thế +20% · Hút máu +3%.',
        combatMods: { skillDmgPct: 0.18, guardBreakPct: 0.2, lifestealPct: 0.03 },
      },
    ],
  },
  alkone: {
    powerCapOffset: 0,
    powerBaseOffset: 1,
    growth: {
      hpPctAtMax: 0.44,
      atkPctAtMax: 0.52,
      armorAtMax: 12,
      magicArmorAtMax: 12,
      critRateAtMax: 0.1,
      critDamageAtMax: 0.26,
      attackSpeedPctAtMax: 0.1,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.1,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Dao Găm Rỉ Máu',
        effectText: 'Đòn đâm cường hóa & Phi đao +10% sát thương.',
        combatMods: { passiveProcDmgPct: 0.1 },
      },
      {
        level: 3,
        title: 'Tốc Biến Sát Yếu Huyệt',
        effectText: 'Sát thương Chí Mạng tăng thêm +10%.',
        combatMods: { critDmgBonus: 0.1 },
      },
      {
        level: 4,
        title: 'Khát Máu Huyết Nộ',
        effectText: 'Hút máu +3% & giảm 5% hồi chiêu E/Q.',
        combatMods: { lifestealPct: 0.03, cdrBonusPct: 0.05 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Huyết Ảnh Liên Trảm',
        effectText: 'Kỹ năng +14% ST · Nội tại kết liễu +12% ST.',
        combatMods: { skillDmgPct: 0.14, passiveProcDmgPct: 0.12 },
      },
    ],
  },
  denrai: {
    powerCapOffset: 7,
    powerBaseOffset: 4,
    growth: {
      hpPctAtMax: 0.36,
      atkPctAtMax: 0.49,
      armorAtMax: 9,
      magicArmorAtMax: 12,
      critRateAtMax: 0.12,
      critDamageAtMax: 0.3,
      attackSpeedPctAtMax: 0.1,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.1,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Đạn Thứ 6 Nạp Sét',
        effectText: 'Đạn nổ sét & Đạn Độc phản xạ +18% sát thương.',
        combatMods: { passiveProcDmgPct: 0.18 },
      },
      {
        level: 3,
        title: 'Đồng Xu Chuẩn Góc',
        effectText: 'Sát thương Chí Mạng +20% · Hồi +2 NL mỗi phát trúng.',
        combatMods: { critDmgBonus: 0.2, energyOnHit: 2 },
      },
      {
        level: 4,
        title: 'Rút Súng Chớp Nhoáng',
        effectText: 'Dual High Noon Q +18% ST & giảm 6% CD.',
        combatMods: { skillDmgPct: 0.18, cdrBonusPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Phán Quyết Hoàng Hôn',
        effectText: 'Nội tại độc sét +25% ST · +22% ST Chí Mạng.',
        combatMods: { passiveProcDmgPct: 0.25, critDmgBonus: 0.22 },
      },
    ],
  },
  chronos: {
    powerCapOffset: 2,
    powerBaseOffset: 2,
    growth: {
      hpPctAtMax: 0.46,
      atkPctAtMax: 0.54,
      armorAtMax: 15,
      magicArmorAtMax: 24,
      critRateAtMax: 0.1,
      critDamageAtMax: 0.24,
      attackSpeedPctAtMax: 0.09,
      cdrPctAtMax: 0.15,
      energyGainPctAtMax: 0.18,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Nhịp Đồng Hồ Lệch Pha',
        effectText: 'Mỗi đòn trúng hồi thêm +2.5 Năng Lượng.',
        combatMods: { energyOnHit: 2.5 },
      },
      {
        level: 3,
        title: 'Vết Nứt Thời Gian',
        effectText: 'Kỹ năng Tua Ngược & Ngưng Đọng +18% ST.',
        combatMods: { skillDmgPct: 0.18 },
      },
      {
        level: 4,
        title: 'Gia Tốc Vòng Lặp',
        effectText: 'Giảm thêm 8% hồi chiêu & +18% phá Giáp Thế.',
        combatMods: { cdrBonusPct: 0.08, guardBreakPct: 0.18 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Chúa Tể Vĩnh Hằng',
        effectText: 'Kỹ năng +24% ST · Nội tại thời gian +22% ST.',
        combatMods: { skillDmgPct: 0.24, passiveProcDmgPct: 0.22 },
      },
    ],
  },
  nagozae: {
    powerCapOffset: -5,
    powerBaseOffset: 2,
    growth: {
      hpPctAtMax: 0.36,
      atkPctAtMax: 0.47,
      armorAtMax: 10,
      magicArmorAtMax: 12,
      critRateAtMax: 0.11,
      critDamageAtMax: 0.26,
      attackSpeedPctAtMax: 0.11,
      cdrPctAtMax: 0.09,
      energyGainPctAtMax: 0.11,
      moveSpeedFlatAtMax: 18,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Ảnh Phân Thân Sắc Lẹm',
        effectText: 'Đòn phối hợp Ảnh Phân Thân +18% sát thương.',
        combatMods: { passiveProcDmgPct: 0.18 },
      },
      {
        level: 3,
        title: 'Hoán Ảnh Chớp Mắt',
        effectText: 'Giảm 6% hồi chiêu & +16% sát thương chí mạng.',
        combatMods: { cdrBonusPct: 0.06, critDmgBonus: 0.16 },
      },
      {
        level: 4,
        title: 'Kunai Đoạt Hồn',
        effectText: 'Kỹ năng E/Q +16% ST & Hút máu +4%.',
        combatMods: { skillDmgPct: 0.16, lifestealPct: 0.04 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Dạ Ảnh Tuyệt Sát',
        effectText: 'Nội tại Phân Thân +26% ST · Kỹ năng +20% ST.',
        combatMods: { passiveProcDmgPct: 0.26, skillDmgPct: 0.2 },
      },
    ],
  },
  kensei: {
    powerCapOffset: 5,
    powerBaseOffset: 4,
    growth: {
      hpPctAtMax: 0.54,
      atkPctAtMax: 0.54,
      armorAtMax: 24,
      magicArmorAtMax: 18,
      critRateAtMax: 0.1,
      critDamageAtMax: 0.28,
      attackSpeedPctAtMax: 0.09,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.12,
      moveSpeedFlatAtMax: 14,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Kiếm Thế Phá Giáp',
        effectText: 'Phản đòn & Nodachi phá Giáp Thế +22%.',
        combatMods: { guardBreakPct: 0.22 },
      },
      {
        level: 3,
        title: 'Trảm Sóng Chân Không',
        effectText: 'Đòn phản trảm & Kỹ năng +20% sát thương.',
        combatMods: { skillDmgPct: 0.2 },
      },
      {
        level: 4,
        title: 'Kiếm Tâm Bất Bại',
        effectText: 'Hút máu +5% & +20% sát thương Chí Mạng.',
        combatMods: { lifestealPct: 0.05, critDmgBonus: 0.2 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Kiếm Thánh Nhất Kích',
        effectText: 'Phá Giáp Thế +28% · Nội tại phản trảm +28% ST.',
        combatMods: { guardBreakPct: 0.28, passiveProcDmgPct: 0.28 },
      },
    ],
  },
  juraen: {
    powerCapOffset: -2,
    powerBaseOffset: 3,
    growth: {
      hpPctAtMax: 0.52,
      atkPctAtMax: 0.56,
      armorAtMax: 22,
      magicArmorAtMax: 18,
      critRateAtMax: 0.1,
      critDamageAtMax: 0.25,
      attackSpeedPctAtMax: 0.1,
      cdrPctAtMax: 0.09,
      energyGainPctAtMax: 0.12,
      moveSpeedFlatAtMax: 14,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Chuyển Dạng Liên Hoàn',
        effectText: 'Đòn chuyển dạng Thương / Pháo / Dao +18% ST.',
        combatMods: { passiveProcDmgPct: 0.18 },
      },
      {
        level: 3,
        title: 'Đạn Pháo Xuyên Chiến',
        effectText: 'Phá Giáp Thế +22% & Kỹ năng +18% ST.',
        combatMods: { guardBreakPct: 0.22, skillDmgPct: 0.18 },
      },
      {
        level: 4,
        title: 'Hiệp Sĩ Thiết Giáp',
        effectText: 'Hút máu +4.5% & hồi +2.5 NL mỗi đòn trúng.',
        combatMods: { lifestealPct: 0.045, energyOnHit: 2.5 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Kỵ Sĩ Hỏa Lực Tối Thượng',
        effectText: 'Kỹ năng +24% ST · Nội tại chuyển dạng +26% ST.',
        combatMods: { skillDmgPct: 0.24, passiveProcDmgPct: 0.26 },
      },
    ],
  },
  chind: {
    powerCapOffset: 10,
    powerBaseOffset: 8,
    growth: {
      hpPctAtMax: 0.64,
      atkPctAtMax: 0.68,
      armorAtMax: 22,
      magicArmorAtMax: 22,
      critRateAtMax: 0.14,
      critDamageAtMax: 0.36,
      attackSpeedPctAtMax: 0.12,
      cdrPctAtMax: 0.11,
      energyGainPctAtMax: 0.15,
      moveSpeedFlatAtMax: 20,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Vết Cắt Sát Dữ Dội',
        effectText: 'Nổ Dấu Ấn Vết Cắt & Xích Lửa +22% sát thương.',
        combatMods: { passiveProcDmgPct: 0.22 },
      },
      {
        level: 3,
        title: 'Anh Đào Đỏ Huyết',
        effectText: 'Hút máu +6% & Phá Giáp Thế +24%.',
        combatMods: { lifestealPct: 0.06, guardBreakPct: 0.24 },
      },
      {
        level: 4,
        title: 'Dị Thể Thức Tỉnh Sớm',
        effectText: 'Kỹ năng E/Q +24% ST & +24% ST Chí Mạng.',
        combatMods: { skillDmgPct: 0.24, critDmgBonus: 0.24 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Nhật Thực Vô Tận',
        effectText: 'Nội tại Vết Cắt +32% ST · Kỹ năng +26% ST · +3 NL/đòn.',
        combatMods: { passiveProcDmgPct: 0.32, skillDmgPct: 0.26, energyOnHit: 3 },
      },
    ],
  },
  mujinkafu: {
    powerCapOffset: -2,
    powerBaseOffset: 6,
    growth: {
      hpPctAtMax: 0.56,
      atkPctAtMax: 0.72,
      armorAtMax: 16,
      magicArmorAtMax: 20,
      critRateAtMax: 0.16,
      critDamageAtMax: 0.4,
      attackSpeedPctAtMax: 0.14,
      cdrPctAtMax: 0.12,
      energyGainPctAtMax: 0.14,
      moveSpeedFlatAtMax: 22,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Vô Hình Kiếm Khí',
        effectText: 'Đòn rút kiếm & bước hư không +22% sát thương.',
        combatMods: { passiveProcDmgPct: 0.22 },
      },
      {
        level: 3,
        title: 'Đoạn Hồn Chí Mạng',
        effectText: 'Sát thương Chí Mạng +28% & giảm 7% hồi chiêu.',
        combatMods: { critDmgBonus: 0.28, cdrBonusPct: 0.07 },
      },
      {
        level: 4,
        title: 'Hư Không Thu Kiếm',
        effectText: 'Hút máu +5.5% & Phá Giáp Thế +25%.',
        combatMods: { lifestealPct: 0.055, guardBreakPct: 0.25 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Vô Ảnh Tuyệt Diệt',
        effectText: 'Nội tại rút kiếm +35% ST · Kỹ năng +28% ST.',
        combatMods: { passiveProcDmgPct: 0.35, skillDmgPct: 0.28 },
      },
    ],
  },
  zhiming: {
    powerCapOffset: 6,
    powerBaseOffset: 5,
    growth: {
      hpPctAtMax: 0.62,
      atkPctAtMax: 0.68,
      armorAtMax: 20,
      magicArmorAtMax: 26,
      critRateAtMax: 0.13,
      critDamageAtMax: 0.32,
      attackSpeedPctAtMax: 0.11,
      cdrPctAtMax: 0.14,
      energyGainPctAtMax: 0.18,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Túy Long Hỏa Khí',
        effectText: 'Hơi Rồng & Kiếm Tửu +22% sát thương.',
        combatMods: { passiveProcDmgPct: 0.22 },
      },
      {
        level: 3,
        title: 'Rượu Tiên Hồi Lực',
        effectText: 'Hút máu +6% & hồi +3 NL mỗi đòn trúng.',
        combatMods: { lifestealPct: 0.06, energyOnHit: 3 },
      },
      {
        level: 4,
        title: 'Long Ngâm Chấn Phách',
        effectText: 'Kỹ năng E/Q +24% ST & Phá Giáp Thế +26%.',
        combatMods: { skillDmgPct: 0.24, guardBreakPct: 0.26 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Chân Long Hàng Thế',
        effectText: 'Kỹ năng Rồng +30% ST · Nội tại +30% ST · -8% CD.',
        combatMods: { skillDmgPct: 0.3, passiveProcDmgPct: 0.3, cdrBonusPct: 0.08 },
      },
    ],
  },
  kohano: {
    powerCapOffset: -1,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: 0.44,
      atkPctAtMax: 0.5,
      armorAtMax: 12,
      magicArmorAtMax: 12,
      critRateAtMax: 0.1,
      critDamageAtMax: 0.28,
      attackSpeedPctAtMax: 0.1,
      cdrPctAtMax: 0.08,
      energyGainPctAtMax: 0.12,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Cú Vung Gậy Sắt',
        effectText: 'Đòn 5 (×2 ST) và pha lao [E] gây +18% ST và +15% Phá Giáp Thế.',
        combatMods: { passiveProcDmgPct: 0.18 },
      },
      {
        level: 3,
        title: 'Bước Hẻm Đêm',
        effectText: 'Sau khi dùng Tốc Biến [F] hoặc Thoát Thân [R], đòn tiếp theo trong 2.5s chắc chắn Chí Mạng (+18% ST Chí Mạng).',
      },
      {
        level: 4,
        title: 'Đoạt Khí Săn Lẻ',
        effectText: 'Giảm 6% hồi chiêu mọi kỹ năng (gồm [F]) và +4% Hút Máu khi đánh mục tiêu đơn độc.',
        combatMods: { cdrBonusPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Bóng Đêm Trùm Phố',
        effectText: '[E]/[Q] tăng +22% ST; hạ gục mục tiêu hoặc phá vỡ thanh kháng cự [Q] hoàn trả 30% Năng Lượng.',
      },
    ],
  },
  enader: {
    powerCapOffset: 0,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: 0.5,
      atkPctAtMax: 0.58,
      armorAtMax: 14,
      magicArmorAtMax: 15,
      critRateAtMax: 0.12,
      critDamageAtMax: 0.34,
      attackSpeedPctAtMax: 0.12,
      cdrPctAtMax: 0.1,
      energyGainPctAtMax: 0.14,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Băng Đạn Chiến Thuật',
        effectText: 'Viên đạn thứ 7 và 8 của súng lục gây +20% ST và giảm 0.3s thời gian nạp đạn.',
        combatMods: { passiveProcDmgPct: 0.2 },
      },
      {
        level: 3,
        title: 'Mạng Lưới Ảo Ảnh',
        effectText: 'Khi Ảo Ảnh Thành Phố [E] đang kích hoạt, tăng +15% Phá Giáp Thế và +10% Tốc Độ Đánh.',
      },
      {
        level: 4,
        title: 'Thấu Kính Scouter',
        effectText: 'Giảm 6% hồi chiêu và phát bắn tỉa [Q] đầu tiên được +15% ST Chí Mạng.',
        combatMods: { cdrBonusPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Sát Thủ Bóng Đô Thị',
        effectText: '[Q] tăng +20% ST; mỗi khi 1 NPC Ảo Ảnh bị phá hủy, hồi +3 Năng Lượng và tăng +12% Tốc Chạy trong 1.5s.',
      },
    ],
  },
  takiiro: {
    powerCapOffset: 0,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: 0.54,
      atkPctAtMax: 0.6,
      armorAtMax: 16,
      magicArmorAtMax: 22,
      critRateAtMax: 0.11,
      critDamageAtMax: 0.32,
      attackSpeedPctAtMax: 0.11,
      cdrPctAtMax: 0.1,
      energyGainPctAtMax: 0.14,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Áp Suất Xuyên Giáp',
        effectText: 'Giảm Giáp & Kháng Phép từ nội tại tăng từ 12% → 18% (4.0s); mỗi tia năng lượng cơ bản trúng địch hồi thêm +1.5 Năng Lượng.',
        combatMods: { passiveProcDmgPct: 0.16 },
      },
      {
        level: 3,
        title: 'Trọng Lực Trùng Phạt',
        effectText: 'Cú đập [E] tăng +20% Phá Giáp Thế; kéo trúng mục tiêu đang chịu giảm giáp từ nội tại hoàn lại 1.5s hồi chiêu [E].',
        combatMods: { guardBreakPct: 0.2 },
      },
      {
        level: 4,
        title: 'Lõi Đá Không Gian',
        effectText: 'Khi buff [R] đang kích hoạt, nhận +5% Hút Máu và -6% Hồi Chiêu mọi kỹ năng; Cú Đập Quả Cầu Đá gây thêm +18% sát thương.',
        combatMods: { skillDmgPct: 0.18 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Thiên Thể Hủy Diệt',
        effectText: 'Thiên Thạch [Q] tăng +24% sát thương; lá chắn khi lơ lửng tăng 15% → 22% HP hiện tại; mục tiêu trúng tâm thiên thạch lập tức nhận đủ 18% giảm Giáp & Kháng Phép trong 4.0s.',
        combatMods: { skillDmgPct: 0.24 },
      },
    ],
  },
  pilera: {
    powerCapOffset: 1,
    powerBaseOffset: 1,
    growth: {
      hpPctAtMax: 0.34,
      atkPctAtMax: 0.3,
      armorAtMax: 12,
      magicArmorAtMax: 16,
      critRateAtMax: 0.05,
      critDamageAtMax: 0.14,
      attackSpeedPctAtMax: 0.06,
      cdrPctAtMax: 0.1,
      energyGainPctAtMax: 0.12,
      moveSpeedFlatAtMax: 12,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Cộng Hưởng Thánh Pha Lê',
        effectText: 'Mỗi nhịp sóng Trụ Hộ Mệnh [E] hồi thêm +18% hiệu lực hồi máu & lá chắn cho đồng đội trong bán kính 6m.',
        combatMods: { passiveProcDmgPct: 0.14, energyOnHit: 1.4 },
      },
      {
        level: 3,
        title: 'Trụ Ngọc Kiên Cố',
        effectText: 'Trụ Hộ Mệnh [E] tồn tại thêm +1.5s, làm chậm địch quanh trụ lên 25% và tăng +14% Phá Giáp Thế.',
        combatMods: { guardBreakPct: 0.14 },
      },
      {
        level: 4,
        title: 'Quang Lưu Vĩnh Hằng',
        effectText: 'Giảm 6% hồi chiêu toàn bộ kỹ năng; đòn đánh thường pha lê hồi thêm +2 Năng Lượng khi trúng mục tiêu bị làm chậm.',
        combatMods: { cdrBonusPct: 0.06, energyOnHit: 1.2 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Đài Thánh Tượng Bất Diệt',
        effectText: 'Đài Thánh Tượng [Q] tăng +20% sát thương chấn động, mở rộng bán kính thanh tẩy và cường hóa lá chắn đồng đội tối đa 28% HP.',
        combatMods: { skillDmgPct: 0.2 },
      },
    ],
  },
  mscapetank: {
    powerCapOffset: 3,
    powerBaseOffset: 2,
    growth: {
      hpPctAtMax: 0.58,
      atkPctAtMax: 0.46,
      armorAtMax: 26,
      magicArmorAtMax: 24,
      critRateAtMax: 0.08,
      critDamageAtMax: 0.24,
      attackSpeedPctAtMax: 0.08,
      cdrPctAtMax: 0.1,
      energyGainPctAtMax: 0.14,
      moveSpeedFlatAtMax: 16,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Khiên Lục Giác Tác Chiến',
        effectText: 'Khiên Lục Giác [E] xoay 360° tăng độ bền chặn đạn và hồi +2.0 Năng Lượng mỗi lần che chắn thành công.',
        combatMods: { passiveProcDmgPct: 0.15, energyOnHit: 1.8 },
      },
      {
        level: 3,
        title: 'Nòng Pháo Trực Xạ',
        effectText: 'Đạn pháo trực xạ trong Dạng Xe Tăng [Q] tăng +22% Phá Giáp Thế và mở rộng vùng nổ đẩy lùi.',
        combatMods: { guardBreakPct: 0.22 },
      },
      {
        level: 4,
        title: 'Liên Kết Cận Vệ',
        effectText: 'Giảm 6% hồi chiêu; khi gánh 30% sát thương thay đồng đội ở Dạng Xe Tăng, MS-Capetank nhận giảm thêm 10% sát thương chuyển tiếp.',
        combatMods: { cdrBonusPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Pháo Đài Thép SS',
        effectText: 'Triển khai Xe Tăng [Q] kéo dài lên 16.0s, tăng +22% sát thương Pháo Hạng Nặng và tạo lá chắn khởi đầu 22% HP cho toàn đội.',
        combatMods: { skillDmgPct: 0.22, critDmgBonus: 0.12 },
      },
    ],
  },
  lortencha: {
    powerCapOffset: 1,
    powerBaseOffset: 1,
    growth: {
      hpPctAtMax: 0.3,
      atkPctAtMax: 0.36,
      armorAtMax: 10,
      magicArmorAtMax: 16,
      critRateAtMax: 0.07,
      critDamageAtMax: 0.18,
      attackSpeedPctAtMax: 0.08,
      cdrPctAtMax: 0.11,
      energyGainPctAtMax: 0.15,
      moveSpeedFlatAtMax: 15,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Ấn Cộng Hưởng Lửa Hồn',
        effectText: 'Mỗi tầng Ấn Cộng Hưởng từ đòn đánh thường giúp mục tiêu chịu thêm +12% sát thương cộng hưởng và tăng +1.6 NL khi kích nổ.',
        combatMods: { passiveProcDmgPct: 0.14, energyOnHit: 1.6 },
      },
      {
        level: 3,
        title: 'Triều Nhịp Khế Ước',
        effectText: 'Sóng Nhịp Điệu [E] truyền thêm +6 Năng Lượng Q cho đồng đội và kéo dài hiệu ứng suy yếu địch thêm +1.0s.',
        combatMods: { guardBreakPct: 0.14 },
      },
      {
        level: 4,
        title: 'Hành Lang Lồng Đèn',
        effectText: 'Giảm 6% hồi chiêu mọi kỹ năng; tăng +10% Tốc Đánh cho đồng đội khi đứng gần Lortencha.',
        combatMods: { cdrBonusPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Đảo Nghịch Đèn Hồn',
        effectText: 'Đảo Nghịch Đèn Hồn [Q] tăng +20% sát thương vụ nổ linh hồn, hồi thêm máu và +24 Năng Lượng cho toàn đội khi kết thúc trận đồ.',
        combatMods: { skillDmgPct: 0.2, critDmgBonus: 0.12 },
      },
    ],
  },
  ruanguang: {
    powerCapOffset: 6,
    powerBaseOffset: 8,
    growth: {
      hpPctAtMax: 0.78,
      atkPctAtMax: 0.82,
      armorAtMax: 32,
      magicArmorAtMax: 28,
      critRateAtMax: 0.16,
      critDamageAtMax: 0.42,
      attackSpeedPctAtMax: 0.16,
      cdrPctAtMax: 0.14,
      energyGainPctAtMax: 0.18,
      moveSpeedFlatAtMax: 24,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Thái Dương Viêm Kích',
        effectText: 'Mỗi nhát chém Thiên Kích [LMB/E] thiêu đốt và phá +28% Giáp Thế địch.',
        combatMods: { guardBreakPct: 0.28, passiveProcDmgPct: 0.24 },
      },
      {
        level: 3,
        title: 'Nhật Luân Bá Thể',
        effectText: 'Hút máu +7% và tăng +25% ST Chí Mạng khi giao chiến tầm gần.',
        combatMods: { lifestealPct: 0.07, critDmgBonus: 0.25 },
      },
      {
        level: 4,
        title: 'Hoàng Hôn Phá Thần',
        effectText: 'Giảm 8% hồi chiêu và hồi +3.5 Năng Lượng mỗi nhát trúng.',
        combatMods: { cdrBonusPct: 0.08, energyOnHit: 3.5 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Nhật Thực Chí Tôn',
        effectText: 'Kỹ năng [E]/[Q] +34% ST · Phá Giáp Thế +34% · Miễn khống chế trong Lĩnh Vực Mặt Trời [Q].',
        combatMods: { skillDmgPct: 0.34, guardBreakPct: 0.34 },
      },
    ],
  },
  onukatome: {
    powerCapOffset: 6,
    powerBaseOffset: 6,
    growth: {
      hpPctAtMax: 0.62,
      atkPctAtMax: 0.78,
      armorAtMax: 20,
      magicArmorAtMax: 22,
      critRateAtMax: 0.18,
      critDamageAtMax: 0.44,
      attackSpeedPctAtMax: 0.18,
      cdrPctAtMax: 0.13,
      energyGainPctAtMax: 0.16,
      moveSpeedFlatAtMax: 24,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Mũi Tên Nhật Thực Xuyên Giáp',
        effectText: 'Tiễn Tinh Tú xuyên qua mục tiêu và gây thêm +24% sát thương nội tại.',
        combatMods: { passiveProcDmgPct: 0.24, energyOnHit: 2.6 },
      },
      {
        level: 3,
        title: 'Ánh Chớp Lùi Bắn',
        effectText: 'Tăng +26% ST Chí Mạng và giảm 7% hồi chiêu toàn bộ kỹ năng.',
        combatMods: { critDmgBonus: 0.26, cdrBonusPct: 0.07 },
      },
      {
        level: 4,
        title: 'Khóa Mục Tiêu Quỹ Đạo',
        effectText: 'Phá Giáp Thế +26% và tăng +22% ST kỹ năng [E]/[Q].',
        combatMods: { guardBreakPct: 0.26, skillDmgPct: 0.22 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Mưa Sao Băng Quỹ Đạo',
        effectText: 'Mưa Tiễn Quỹ Đạo [Q] +32% ST · Đòn chí mạng xuyên giáp cực đại.',
        combatMods: { skillDmgPct: 0.32, critDmgBonus: 0.24 },
      },
    ],
  },
  shurunji: {
    powerCapOffset: 8,
    powerBaseOffset: 8,
    growth: {
      hpPctAtMax: 0.68,
      atkPctAtMax: 0.86,
      armorAtMax: 22,
      magicArmorAtMax: 24,
      critRateAtMax: 0.2,
      critDamageAtMax: 0.48,
      attackSpeedPctAtMax: 0.2,
      cdrPctAtMax: 0.15,
      energyGainPctAtMax: 0.18,
      moveSpeedFlatAtMax: 28,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Song Nhận Trảm Ảnh',
        effectText: 'Đòn tốc biến xuyên bóng gây thêm +26% sát thương nội tại và +22% ST Chí Mạng.',
        combatMods: { passiveProcDmgPct: 0.26, critDmgBonus: 0.22 },
      },
      {
        level: 3,
        title: 'Hư Ảnh Hút Huyết',
        effectText: 'Hút máu +7.5% và giảm 8% hồi chiêu kỹ năng ám sát.',
        combatMods: { lifestealPct: 0.075, cdrBonusPct: 0.08 },
      },
      {
        level: 4,
        title: 'Đoạn Không Phá Giáp',
        effectText: 'Phá Giáp Thế +30% và hồi +3.5 Năng Lượng mỗi nhát chém trúng.',
        combatMods: { guardBreakPct: 0.3, energyOnHit: 3.5 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Trảm Diệt Không Gian',
        effectText: 'Tuyệt Sát Cắt Không Gian [Q] +38% ST · Chí mạng sát thủ tối thượng.',
        combatMods: { skillDmgPct: 0.38, critDmgBonus: 0.28 },
      },
    ],
  },
  mogolle: {
    powerCapOffset: 6,
    powerBaseOffset: 6,
    growth: {
      hpPctAtMax: 0.64,
      atkPctAtMax: 0.78,
      armorAtMax: 18,
      magicArmorAtMax: 32,
      critRateAtMax: 0.15,
      critDamageAtMax: 0.38,
      attackSpeedPctAtMax: 0.15,
      cdrPctAtMax: 0.16,
      energyGainPctAtMax: 0.22,
      moveSpeedFlatAtMax: 20,
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Ma Điển Đa Tinh Tú',
        effectText: 'Cầu Ma Pháp cộng hưởng tăng +24% sát thương nội tại & +3 NL/đòn.',
        combatMods: { passiveProcDmgPct: 0.24, energyOnHit: 3 },
      },
      {
        level: 3,
        title: 'Lăng Kính Trọng Lực',
        effectText: 'Chùm Lăng Kính [E] phá +26% Giáp Thế và giảm 8% hồi chiêu.',
        combatMods: { guardBreakPct: 0.26, cdrBonusPct: 0.08 },
      },
      {
        level: 4,
        title: 'Tinh Vân Phản Chấn',
        effectText: 'Kỹ năng phép +24% ST và Hút Máu Phép +6%.',
        combatMods: { skillDmgPct: 0.24, lifestealPct: 0.06 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh · Kỳ Dị Siêu Tân Tinh',
        effectText: 'Siêu Tân Tinh Hư Không [Q] +34% ST · +24% ST Chí Mạng Phép.',
        combatMods: { skillDmgPct: 0.34, critDmgBonus: 0.24 },
      },
    ],
  },
};

function createFallbackProfile(role: HeroRole, tier: HeroTier): HeroProgressionProfile {
  const s = TIER_GROWTH_SCALAR[tier] ?? 1.0;
  const isTanky = role === 'fighter' || role === 'hybrid';
  const isMage = role === 'mage' || role === 'summoner' || role === 'support';
  return {
    powerCapOffset: 0,
    powerBaseOffset: 0,
    growth: {
      hpPctAtMax: Number(((isTanky ? 0.28 : 0.22) * s).toFixed(3)),
      atkPctAtMax: Number((0.25 * s).toFixed(3)),
      armorAtMax: Math.round((isTanky ? 10 : 6) * s),
      magicArmorAtMax: Math.round((isMage ? 12 : 6) * s),
      critRateAtMax: Number((0.05 * s).toFixed(3)),
      critDamageAtMax: Number((0.14 * s).toFixed(3)),
      attackSpeedPctAtMax: Number((0.05 * s).toFixed(3)),
      cdrPctAtMax: Number(((isMage ? 0.08 : 0.04) * s).toFixed(3)),
      energyGainPctAtMax: Number((0.06 * s).toFixed(3)),
      moveSpeedFlatAtMax: Math.round(10 * Math.min(1.6, s)),
    },
    passiveMilestones: [
      {
        level: 2,
        title: 'Cường Hóa Kỹ Năng I',
        effectText: 'Tăng +10% sát thương kỹ năng.',
        combatMods: { skillDmgPct: 0.1 },
      },
      {
        level: 3,
        title: 'Phá Giáp Thế',
        effectText: 'Tăng +15% hiệu quả phá Giáp Thế địch.',
        combatMods: { guardBreakPct: 0.15 },
      },
      {
        level: 4,
        title: 'Nhịp Giao Tranh',
        effectText: 'Giảm 5% hồi chiêu & hồi +1.5 NL/đòn.',
        combatMods: { cdrBonusPct: 0.05, energyOnHit: 1.5 },
      },
      {
        level: 5,
        title: 'Thức Tỉnh Cấp 5',
        effectText: 'Kỹ năng +16% ST · Nội tại +18% ST.',
        combatMods: { skillDmgPct: 0.16, passiveProcDmgPct: 0.18 },
      },
    ],
  };
}

/**
 * Safe runtime getter: returns the exact hero progression profile from the exhaustive
 * registry, or falls back deterministically by role & tier if future data is partial.
 */
export function getHeroProgressionProfile(heroId: CharacterId): HeroProgressionProfile {
  const exact = HERO_PROGRESSION_REGISTRY[heroId];
  if (exact) return exact;
  const def = CHARACTER_DEFINITIONS[heroId];
  return createFallbackProfile(def?.role ?? 'fighter', def?.tier ?? 'B');
}

export function clampHeroLevel(level: number | undefined): number {
  if (typeof level !== 'number' || !Number.isFinite(level)) return MIN_HERO_LEVEL;
  return Math.max(MIN_HERO_LEVEL, Math.min(MAX_HERO_LEVEL, Math.floor(level)));
}

export function getHeroLevel(
  heroId: CharacterId,
  heroLevels?: Partial<Record<CharacterId, number>>
): number {
  return clampHeroLevel(heroLevels?.[heroId]);
}

/** Non-linear progression fractions across Lv.1 -> Lv.5 so higher levels feel more impactful. */
const LEVEL_STEP_PROGRESS: Record<number, number> = {
  1: 0,
  2: 0.21,
  3: 0.45,
  4: 0.71,
  5: 1.0,
};

export function getHeroLevelBonuses(
  heroId: CharacterId,
  levelInput: number
): ComputedHeroLevelBonuses {
  const level = clampHeroLevel(levelInput);
  const profile = getHeroProgressionProfile(heroId);
  const frac = LEVEL_STEP_PROGRESS[level] ?? 0;
  const g = profile.growth;

  let skillDmgPct = 0;
  let guardBreakPct = 0;
  let passiveProcDmgPct = 0;
  let lifestealBonus = 0;
  let energyOnHitBonus = 0;
  let critDmgBonus = 0;
  let cdrBonusPct = 0;

  const unlockedPassives: HeroPassiveMilestone[] = [];
  for (const ms of profile.passiveMilestones) {
    if (level >= ms.level) {
      unlockedPassives.push(ms);
      const m = ms.combatMods;
      if (m) {
        skillDmgPct += m.skillDmgPct ?? 0;
        guardBreakPct += m.guardBreakPct ?? 0;
        passiveProcDmgPct += m.passiveProcDmgPct ?? 0;
        lifestealBonus += m.lifestealPct ?? 0;
        energyOnHitBonus += m.energyOnHit ?? 0;
        critDmgBonus += m.critDmgBonus ?? 0;
        cdrBonusPct += m.cdrBonusPct ?? 0;
      }
    }
  }

  const compFrac = frac * HERO_LEVEL_GROWTH_COMPRESSION;

  return {
    level,
    hpPct: Number((g.hpPctAtMax * compFrac).toFixed(4)),
    atkPct: Number((g.atkPctAtMax * compFrac).toFixed(4)),
    armor: Math.round(g.armorAtMax * compFrac),
    magicArmor: Math.round(g.magicArmorAtMax * compFrac),
    critRate: Number((g.critRateAtMax * compFrac).toFixed(4)),
    critDamage: Number((g.critDamageAtMax * compFrac + critDmgBonus).toFixed(3)),
    attackSpeedPct: Number((g.attackSpeedPctAtMax * compFrac).toFixed(4)),
    cdrPct: Number((g.cdrPctAtMax * compFrac + cdrBonusPct).toFixed(4)),
    energyGainPct: Number((g.energyGainPctAtMax * compFrac).toFixed(4)),
    moveSpeedFlat: Math.round(g.moveSpeedFlatAtMax * compFrac),
    skillDmgMult: Number((1 + skillDmgPct).toFixed(3)),
    guardBreakMult: Number((1 + guardBreakPct).toFixed(3)),
    passiveProcMult: Number((1 + passiveProcDmgPct).toFixed(3)),
    lifestealBonus: Number(lifestealBonus.toFixed(4)),
    energyOnHitBonus: Number(energyOnHitBonus.toFixed(2)),
    unlockedPassives,
  };
}

/**
 * Computes Hero Overall Power Rating (Current / MaxCap) strictly from
 * Hero base identity + Hero Level 1..5 (ZERO Gear or Runes included!).
 * Produces authentic per-hero variation around tier ceilings (B ~880 .. SS ~1005).
 */
export function computeHeroPowerRating(
  heroId: CharacterId,
  levelInput: number
): HeroPowerRating {
  const def = CHARACTER_DEFINITIONS[heroId];
  const tier: HeroTier = def?.tier ?? 'B';
  const profile = getHeroProgressionProfile(heroId);
  const level = clampHeroLevel(levelInput);

  // Subtle deterministic hero stat signature (-6..+6) so every hero feels individual
  const s = def?.stats;
  const statFingerprint = s
    ? Math.round(
        ((s.maxHp - 220) * 0.06 +
          (s.baseAtk - 28) * 0.65 +
          (s.critRate - 0.2) * 18 +
          (s.attackSpeedMult - 1.05) * 15) *
          0.35
      )
    : 0;
  const clampedFingerprint = Math.max(-6, Math.min(6, statFingerprint));

  const maxCap = Math.round(
    TIER_POWER_CAP_TARGET[tier] + profile.powerCapOffset + clampedFingerprint
  );
  const basePower = Math.round(
    TIER_POWER_BASE_TARGET[tier] + profile.powerBaseOffset + clampedFingerprint
  );
  const frac = LEVEL_STEP_PROGRESS[level] ?? 0;
  const current = level >= MAX_HERO_LEVEL ? maxCap : Math.round(basePower + (maxCap - basePower) * frac);

  return {
    current,
    maxCap,
    ratio: maxCap > 0 ? Math.max(0, Math.min(1, current / maxCap)) : 0,
  };
}

export function getHeroUpgradeCost(
  heroId: CharacterId,
  currentLevelInput: number
): HeroUpgradeCost | null {
  const currentLevel = clampHeroLevel(currentLevelInput);
  if (currentLevel >= MAX_HERO_LEVEL) return null;
  const tier: HeroTier = CHARACTER_DEFINITIONS[heroId]?.tier ?? 'B';
  const table = TIER_EMERALD_UPGRADE_COSTS[tier] ?? TIER_EMERALD_UPGRADE_COSTS.B;
  const stepIndex = Math.max(0, Math.min(3, currentLevel - 1));
  return {
    nextLevel: currentLevel + 1,
    copiesRequired: 1,
    emeraldsRequired: table[stepIndex],
  };
}
