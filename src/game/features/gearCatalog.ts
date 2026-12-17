import {
  GearItemDefinition,
  GearSlotType,
  HeroLoadout,
  InventoryState,
  ItemRarity,
  RuneDefinition,
  RuneSlotColor,
} from './gearTypes';

/**
 * 30 Trang Bị (Gear Items) trải đều 4 Slot x 5 Bậc Hiếm (Thường -> Thần Thoại).
 * Chia rõ 2 nhóm:
 *  - 'safe' (Đồ Bảo Đảm): chỉ số sạch, tin cậy, không tác dụng phụ.
 *  - 'tradeoff' (Đồ Đánh Đổi): đột phá cực mạnh 1 hướng nhưng đánh đổi nhược điểm rõ rệt.
 * Quy tắc: tối đa 1 món 'mythic' (Thần Thoại) trên mỗi bộ đồ (HeroLoadout).
 */
export const GEAR_CATALOG_LIST: GearItemDefinition[] = [
  // ======================== WEAPON (8 MÓN) ========================
  {
    id: 'wpn_iron_edge',
    name: 'Kiếm Thép Rèn',
    slot: 'weapon',
    rarity: 'common',
    group: 'safe',
    icon: 'sword',
    buyCost: 110,
    inFixedShop: true,
    stats: { atkPct: 0.12 },
    statLines: [{ text: '+12% ATK' }],
  },
  {
    id: 'wpn_azure_blade',
    name: 'Lưỡi Lam Quang',
    slot: 'weapon',
    rarity: 'rare',
    group: 'safe',
    icon: 'sword',
    buyCost: 240,
    inFixedShop: true,
    stats: { atkPct: 0.2, critRate: 0.06 },
    statLines: [{ text: '+20% ATK' }, { text: '+6% CRIT' }],
  },
  {
    id: 'wpn_blood_dagger',
    name: 'Dao Huyết Tế',
    slot: 'weapon',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'skull',
    buyCost: 260,
    stats: { atkPct: 0.26, lifestealPct: 0.08, hpPct: -0.14 },
    statLines: [
      { text: '+26% ATK' },
      { text: '+8% Hút Máu' },
      { text: '-14% Max HP', negative: true },
    ],
  },
  {
    id: 'wpn_siege_cleaver',
    name: 'Đại Đao Phá Thành',
    slot: 'weapon',
    rarity: 'epic',
    group: 'safe',
    icon: 'swords',
    buyCost: 480,
    inFixedShop: true,
    stats: { atkPct: 0.28, armorPenPct: 0.16, magicPenPct: 0.16 },
    statLines: [{ text: '+28% ATK' }, { text: '+16% Xuyên Giáp & GP' }],
    passiveTitle: 'Phá Trận',
    passiveDesc: 'Xuyên Giáp & GP ổn định trước Boss và Khiên.',
  },
  {
    id: 'wpn_obsidian_sunder',
    name: 'Hắc Ấn Phá Giáp',
    slot: 'weapon',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'crosshair',
    buyCost: 500,
    stats: { atkPct: 0.24, armorPenPct: 0.3, magicPenPct: 0.3, attackSpeedPct: -0.12 },
    statLines: [
      { text: '+24% ATK' },
      { text: '+30% Xuyên Giáp & GP' },
      { text: '-12% Tốc Đánh', negative: true },
    ],
    passiveTitle: 'Trọng Lực Xuyên Thấu',
    passiveDesc: 'Đổi tốc đánh lấy 30% Xuyên Giáp & GP.',
  },
  {
    id: 'wpn_astral_saber',
    name: 'Tinh Thần Kiếm Phách',
    slot: 'weapon',
    rarity: 'legendary',
    group: 'safe',
    icon: 'swords',
    buyCost: 880,
    stats: { atkPct: 0.38, critRate: 0.14, critDamage: 0.22, killHealPct: 0.08 },
    statLines: [{ text: '+38% ATK' }, { text: '+14% CRIT' }, { text: '+22% ST CRIT' }],
    passiveTitle: 'Tinh Hồn Thu Hoạch',
    passiveDesc: 'Hạ địch hồi ngay 8% Max HP.',
  },
  {
    id: 'wpn_crimson_reaper',
    name: 'Huyết Ma Đoạn Hồn',
    slot: 'weapon',
    rarity: 'legendary',
    group: 'tradeoff',
    icon: 'flame',
    buyCost: 920,
    stats: { atkPct: 0.35, lifestealPct: 0.12, hpPct: -0.22, lowHpDmgBonus: 0.18 },
    statLines: [
      { text: '+35% ATK' },
      { text: '+12% Hút Máu' },
      { text: '-22% Max HP', negative: true },
    ],
    passiveTitle: 'Cuồng Huyết',
    passiveDesc: 'HP <50%: +18% sát thương.',
  },
  {
    id: 'wpn_mythic_godslayer',
    name: 'Thiên Ma Sát Thần',
    slot: 'weapon',
    rarity: 'mythic',
    group: 'tradeoff',
    icon: 'crown',
    buyCost: 1650,
    stats: {
      atkPct: 0.48,
      critRate: 0.32,
      critDamage: 0.38,
      armor: -18,
      magicArmor: -18,
      onHitBurnDps: 18,
    },
    statLines: [
      { text: '+48% ATK' },
      { text: '+32% CRIT • +38% ST CRIT' },
      { text: '-18 Giáp & -18 GP', negative: true },
    ],
    passiveTitle: 'Hỏa Ngục Đoạt Hồn',
    passiveDesc: 'Đòn đánh thiêu đốt 18 ST/s trong 2.5s.',
  },

  // ======================== ARMOR (7 MÓN) ========================
  {
    id: 'arm_leather_vest',
    name: 'Giáp Da Cổ',
    slot: 'armor',
    rarity: 'common',
    group: 'safe',
    icon: 'shield',
    buyCost: 110,
    inFixedShop: true,
    stats: { flatHp: 35, armor: 12, magicArmor: 10 },
    statLines: [{ text: '+35 HP' }, { text: '+12 Giáp • +10 GP' }],
  },
  {
    id: 'arm_silver_mail',
    name: 'Chiến Giáp Bạc',
    slot: 'armor',
    rarity: 'rare',
    group: 'safe',
    icon: 'shield',
    buyCost: 240,
    inFixedShop: true,
    stats: { flatHp: 65, armor: 22, magicArmor: 18 },
    statLines: [{ text: '+65 HP' }, { text: '+22 Giáp • +18 GP' }],
  },
  {
    id: 'arm_iron_bulwark',
    name: 'Thiết Bích Nặng',
    slot: 'armor',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'castle',
    buyCost: 250,
    stats: { flatHp: 45, armor: 36, magicArmor: 24, moveSpeedPct: -0.1 },
    statLines: [
      { text: '+45 HP' },
      { text: '+36 Giáp • +24 GP' },
      { text: '-10% Tốc Chạy', negative: true },
    ],
  },
  {
    id: 'arm_sanctum_plate',
    name: 'Thánh Quang Khải',
    slot: 'armor',
    rarity: 'epic',
    group: 'safe',
    icon: 'heart',
    buyCost: 480,
    inFixedShop: true,
    stats: { flatHp: 105, armor: 30, magicArmor: 26, openingShieldPct: 0.12 },
    statLines: [{ text: '+105 HP' }, { text: '+30 Giáp • +26 GP' }],
    passiveTitle: 'Khiên Khởi Chiến',
    passiveDesc: 'Đầu mỗi Wave/Hiệp nhận Khiên 12% Max HP.',
  },
  {
    id: 'arm_citadel_fortress',
    name: 'Thành Lũy Bất Hoại',
    slot: 'armor',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'castle',
    buyCost: 510,
    stats: { flatHp: 85, armor: 55, magicArmor: 35, moveSpeedPct: -0.16, openingShieldPct: 0.14 },
    statLines: [
      { text: '+85 HP' },
      { text: '+55 Giáp • +35 GP' },
      { text: '-16% Tốc Chạy', negative: true },
    ],
    passiveTitle: 'Bức Tường Thép',
    passiveDesc: 'Khiên 14% Max HP đầu mỗi giao tranh.',
  },
  {
    id: 'arm_dragon_scale',
    name: 'Long Lân Thần Khải',
    slot: 'armor',
    rarity: 'legendary',
    group: 'safe',
    icon: 'shield',
    buyCost: 880,
    stats: { flatHp: 155, armor: 42, magicArmor: 36, openingShieldPct: 0.16, killHealPct: 0.06 },
    statLines: [{ text: '+155 HP' }, { text: '+42 Giáp • +36 GP' }],
    passiveTitle: 'Long Huyết Hộ Thể',
    passiveDesc: 'Khiên 16% HP đầu trận · Hạ địch hồi 6% HP.',
  },
  {
    id: 'arm_mythic_aegis',
    name: 'Bất Tử Thiên Khải',
    slot: 'armor',
    rarity: 'mythic',
    group: 'safe',
    icon: 'crown',
    buyCost: 1650,
    stats: {
      flatHp: 225,
      armor: 52,
      magicArmor: 46,
      cdrPct: 0.1,
      openingShieldPct: 0.22,
      killHealPct: 0.1,
    },
    statLines: [
      { text: '+225 HP' },
      { text: '+52 Giáp • +46 GP' },
      { text: '-10% Hồi Chiêu' },
    ],
    passiveTitle: 'Thiên Giáp Bất Diệt',
    passiveDesc: 'Khiên 22% HP đầu Wave/Hiệp · Hạ địch hồi 10% HP.',
  },

  // ======================== MOBILITY (7 MÓN) ========================
  {
    id: 'mob_breeze_boots',
    name: 'Ủng Gió Nhẹ',
    slot: 'mobility',
    rarity: 'common',
    group: 'safe',
    icon: 'wind',
    buyCost: 110,
    inFixedShop: true,
    stats: { moveSpeedFlat: 28, attackSpeedPct: 0.06 },
    statLines: [{ text: '+28 Tốc Chạy' }, { text: '+6% Tốc Đánh' }],
  },
  {
    id: 'mob_shadow_step',
    name: 'Giày Ảnh Bộ',
    slot: 'mobility',
    rarity: 'rare',
    group: 'safe',
    icon: 'feather',
    buyCost: 240,
    inFixedShop: true,
    stats: { moveSpeedFlat: 46, cdrPct: 0.1 },
    statLines: [{ text: '+46 Tốc Chạy' }, { text: '-10% Hồi Chiêu' }],
  },
  {
    id: 'mob_crimson_greaves',
    name: 'Xích Hỏa Cước',
    slot: 'mobility',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'zap',
    buyCost: 255,
    stats: { moveSpeedFlat: 42, attackSpeedPct: 0.18, armor: -10 },
    statLines: [
      { text: '+42 Tốc Chạy' },
      { text: '+18% Tốc Đánh' },
      { text: '-10 Giáp', negative: true },
    ],
  },
  {
    id: 'mob_thunder_striders',
    name: 'Chiến Hài Lôi Điện',
    slot: 'mobility',
    rarity: 'epic',
    group: 'safe',
    icon: 'zap',
    buyCost: 480,
    inFixedShop: true,
    stats: { moveSpeedFlat: 64, attackSpeedPct: 0.14, cdrPct: 0.12 },
    statLines: [{ text: '+64 Tốc Chạy' }, { text: '+14% Tốc Đánh' }, { text: '-12% Hồi Chiêu' }],
  },
  {
    id: 'mob_void_pact_boots',
    name: 'Hư Không Khắc Ấn',
    slot: 'mobility',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'clock',
    buyCost: 510,
    stats: { moveSpeedFlat: 48, attackSpeedPct: 0.14, cdrPct: 0.28, skillHpCostPct: 0.04 },
    statLines: [
      { text: '-28% Hồi Chiêu E & Q' },
      { text: '+48 Tốc Chạy • +14% Tốc Đánh' },
      { text: 'Dùng chiêu tốn 4% HP hiện tại', negative: true },
    ],
    passiveTitle: 'Khế Ước Huyết Thời',
    passiveDesc: 'Spam E/Q cực nhanh, mỗi chiêu đốt 4% HP hiện tại.',
  },
  {
    id: 'mob_zephyr_wings',
    name: 'Phong Thần Vũ Dực',
    slot: 'mobility',
    rarity: 'legendary',
    group: 'safe',
    icon: 'feather',
    buyCost: 880,
    stats: { moveSpeedFlat: 82, attackSpeedPct: 0.22, cdrPct: 0.18, energyGainPct: 0.2 },
    statLines: [
      { text: '+82 Tốc Chạy • +22% Tốc Đánh' },
      { text: '-18% Hồi Chiêu • +20% Tích NL' },
    ],
    passiveTitle: 'Ngự Phong',
    passiveDesc: 'Toàn diện cơ động, tốc đánh và tích Q.',
  },
  {
    id: 'mob_mythic_chrono',
    name: 'Thời Không Phá Giới Hài',
    slot: 'mobility',
    rarity: 'mythic',
    group: 'tradeoff',
    icon: 'clock',
    buyCost: 1650,
    stats: {
      moveSpeedFlat: 96,
      attackSpeedPct: 0.3,
      cdrPct: 0.3,
      energyGainPct: 0.3,
      hpPct: -0.15,
      skillHpCostPct: 0.03,
    },
    statLines: [
      { text: '+96 Tốc Chạy • +30% Tốc Đánh' },
      { text: '-30% Hồi Chiêu • +30% Tích NL' },
      { text: '-15% Max HP • Chiêu tốn 3% HP', negative: true },
    ],
    passiveTitle: 'Vượt Nhịp Thời Không',
    passiveDesc: 'Xả chiêu siêu tốc, đánh đổi sinh lực.',
  },

  // ======================== CORE (8 MÓN) ========================
  {
    id: 'cor_crystal_shard',
    name: 'Mảnh Tinh Thể',
    slot: 'core',
    rarity: 'common',
    group: 'safe',
    icon: 'gem',
    buyCost: 110,
    inFixedShop: true,
    stats: { flatHp: 25, energyGainPct: 0.1, critRate: 0.06 },
    statLines: [{ text: '+25 HP' }, { text: '+10% Tích NL • +6% CRIT' }],
  },
  {
    id: 'cor_focus_prism',
    name: 'Lõi Tụ Khí',
    slot: 'core',
    rarity: 'rare',
    group: 'safe',
    icon: 'orbit',
    buyCost: 240,
    inFixedShop: true,
    stats: { atkPct: 0.1, energyGainPct: 0.18, cdrPct: 0.08 },
    statLines: [{ text: '+10% ATK' }, { text: '+18% Tích NL • -8% Hồi Chiêu' }],
  },
  {
    id: 'cor_berserk_orb',
    name: 'Hạch Bạo Nộ',
    slot: 'core',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'flame',
    buyCost: 260,
    stats: { critRate: 0.22, critDamage: 0.22, armor: -12, magicArmor: -12 },
    statLines: [
      { text: '+22% CRIT • +22% ST CRIT' },
      { text: '-12 Giáp & -12 GP', negative: true },
    ],
  },
  {
    id: 'cor_frost_heart',
    name: 'Hàn Băng Cổ Hạch',
    slot: 'core',
    rarity: 'epic',
    group: 'safe',
    icon: 'snowflake',
    buyCost: 480,
    inFixedShop: true,
    stats: { atkPct: 0.18, flatHp: 55, armorPenPct: 0.14, magicPenPct: 0.14, onHitSlowSec: 1.6 },
    statLines: [
      { text: '+18% ATK • +55 HP' },
      { text: '+14% Xuyên Giáp & GP' },
    ],
    passiveTitle: 'Sương Giá',
    passiveDesc: 'Đòn đánh làm chậm 1.6s (Boss 25%).',
  },
  {
    id: 'cor_eclipse_sigil',
    name: 'Nhật Thực Ma Hạch',
    slot: 'core',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'skull',
    buyCost: 520,
    stats: { critRate: 0.35, critDamage: 0.35, armor: -18, magicArmor: -18 },
    statLines: [
      { text: '+35% CRIT Rate' },
      { text: '+35% ST CRIT' },
      { text: '-18 Giáp & -18 GP', negative: true },
    ],
    passiveTitle: 'Tử Thần Đánh Cược',
    passiveDesc: 'Chí mạng tối đa, đánh đổi toàn bộ giáp.',
  },
  {
    id: 'cor_solar_reactor',
    name: 'Lõi Thái Dương',
    slot: 'core',
    rarity: 'legendary',
    group: 'safe',
    icon: 'sun',
    buyCost: 900,
    stats: {
      atkPct: 0.24,
      flatHp: 90,
      energyGainPct: 0.28,
      cdrPct: 0.14,
      onHitBurnDps: 14,
      openingShieldPct: 0.1,
    },
    statLines: [
      { text: '+24% ATK • +90 HP' },
      { text: '+28% Tích NL • -14% CD' },
    ],
    passiveTitle: 'Nhật Quang',
    passiveDesc: 'Đốt 14 ST/s khi trúng · Khiên 10% HP đầu trận.',
  },
  {
    id: 'cor_void_overdrive',
    name: 'Quá Tải Hư Vô',
    slot: 'core',
    rarity: 'legendary',
    group: 'tradeoff',
    icon: 'orbit',
    buyCost: 930,
    stats: {
      atkPct: 0.42,
      armorPenPct: 0.28,
      magicPenPct: 0.28,
      energyGainPct: 0.25,
      hpPct: -0.2,
    },
    statLines: [
      { text: '+42% ATK' },
      { text: '+28% Xuyên Giáp & GP • +25% NL' },
      { text: '-20% Max HP', negative: true },
    ],
    passiveTitle: 'Xung Phá',
    passiveDesc: 'Dồn xuyên giáp và tích Q cho lối chơi né thuần.',
  },
  {
    id: 'cor_mythic_elder_heart',
    name: 'Trái Tim Cổ Thần',
    slot: 'core',
    rarity: 'mythic',
    group: 'safe',
    icon: 'crown',
    buyCost: 1680,
    stats: {
      atkPct: 0.32,
      flatHp: 135,
      critRate: 0.18,
      critDamage: 0.25,
      lifestealPct: 0.1,
      energyGainPct: 0.25,
      onHitSlowSec: 1.5,
      killHealPct: 0.08,
    },
    statLines: [
      { text: '+32% ATK • +135 HP' },
      { text: '+18% CRIT • +25% ST CRIT' },
      { text: '+10% Hút Máu • +25% Tích NL' },
    ],
    passiveTitle: 'Mạch Nguồn Vĩnh Hằng',
    passiveDesc: 'Làm chậm 1.5s khi trúng · Hạ địch hồi 8% HP.',
  },
];

/**
 * 15 Viên Vòng Ngọc (Runes) chia đều 3 màu (Đỏ / Xanh / Vàng) x 5 bậc hiếm.
 */
export const RUNE_CATALOG_LIST: RuneDefinition[] = [
  // ---- CRIMSON (ĐỎ — Công / Xuyên / CRIT) ----
  {
    id: 'rune_crimson_common',
    name: 'Hồng Ngọc Sơ Khai',
    color: 'crimson',
    rarity: 'common',
    group: 'safe',
    buyCost: 80,
    inFixedShop: true,
    stats: { atkPct: 0.05, critRate: 0.03 },
    statLines: [{ text: '+5% ATK' }, { text: '+3% CRIT' }],
    shortDesc: 'Tăng ATK và CRIT cơ bản.',
  },
  {
    id: 'rune_crimson_rare',
    name: 'Huyết Tinh Sắc Bén',
    color: 'crimson',
    rarity: 'rare',
    group: 'safe',
    buyCost: 180,
    inFixedShop: true,
    stats: { atkPct: 0.09, critRate: 0.06, armorPenPct: 0.06, magicPenPct: 0.06 },
    statLines: [{ text: '+9% ATK • +6% CRIT' }, { text: '+6% Xuyên Giáp & GP' }],
    shortDesc: 'Cân bằng ATK, CRIT và xuyên giáp.',
  },
  {
    id: 'rune_crimson_epic',
    name: 'Xích Ấn Đồ Long',
    color: 'crimson',
    rarity: 'epic',
    group: 'safe',
    buyCost: 360,
    stats: { atkPct: 0.14, critRate: 0.1, critDamage: 0.14, armorPenPct: 0.12, magicPenPct: 0.12 },
    statLines: [
      { text: '+14% ATK • +10% CRIT' },
      { text: '+14% ST CRIT • +12% Xuyên' },
    ],
    shortDesc: 'Dồn công phá, chí mạng và xuyên thủ.',
  },
  {
    id: 'rune_crimson_legendary',
    name: 'Chiến Thần Cuồng Ấn',
    color: 'crimson',
    rarity: 'legendary',
    group: 'tradeoff',
    buyCost: 680,
    stats: { atkPct: 0.22, critRate: 0.15, critDamage: 0.22, armorPenPct: 0.18, magicPenPct: 0.18, hpPct: -0.08 },
    statLines: [
      { text: '+22% ATK • +15% CRIT • +22% ST CRIT' },
      { text: '+18% Xuyên Giáp & GP' },
      { text: '-8% Max HP', negative: true },
    ],
    shortDesc: 'Đổi 8% HP lấy sát thương chí mạng cực lớn.',
  },
  {
    id: 'rune_crimson_mythic',
    name: 'Thần Ma Sát Ấn',
    color: 'crimson',
    rarity: 'mythic',
    group: 'safe',
    buyCost: 1200,
    stats: { atkPct: 0.26, critRate: 0.18, critDamage: 0.28, armorPenPct: 0.22, magicPenPct: 0.22, lifestealPct: 0.06 },
    statLines: [
      { text: '+26% ATK • +18% CRIT • +28% ST CRIT' },
      { text: '+22% Xuyên Giáp & GP • +6% Hút Máu' },
    ],
    shortDesc: 'Tối thượng cho mọi build dồn sát thương.',
  },

  // ---- AZURE (XANH — HP / Giáp / Hồi) ----
  {
    id: 'rune_azure_common',
    name: 'Lam Ngọc Hộ Thân',
    color: 'azure',
    rarity: 'common',
    group: 'safe',
    buyCost: 80,
    inFixedShop: true,
    stats: { flatHp: 22, armor: 6, magicArmor: 6 },
    statLines: [{ text: '+22 HP' }, { text: '+6 Giáp • +6 GP' }],
    shortDesc: 'Tăng HP và giáp cơ bản.',
  },
  {
    id: 'rune_azure_rare',
    name: 'Thủy Tinh Tĩnh Lặng',
    color: 'azure',
    rarity: 'rare',
    group: 'safe',
    buyCost: 180,
    inFixedShop: true,
    stats: { flatHp: 45, armor: 12, magicArmor: 12, lifestealPct: 0.03 },
    statLines: [{ text: '+45 HP • +12 Giáp/GP' }, { text: '+3% Hút Máu' }],
    shortDesc: 'Tăng HP, giáp và hút máu.',
  },
  {
    id: 'rune_azure_epic',
    name: 'Bích Hải Trường Sinh',
    color: 'azure',
    rarity: 'epic',
    group: 'safe',
    buyCost: 360,
    stats: { flatHp: 75, armor: 20, magicArmor: 20, killHealPct: 0.05 },
    statLines: [{ text: '+75 HP • +20 Giáp/GP' }, { text: 'Hạ địch hồi 5% Max HP' }],
    shortDesc: 'Bền bỉ đánh Wave nhờ hồi HP khi hạ địch.',
  },
  {
    id: 'rune_azure_legendary',
    name: 'Huyền Vũ Thánh Hạch',
    color: 'azure',
    rarity: 'legendary',
    group: 'safe',
    buyCost: 680,
    stats: { flatHp: 115, armor: 28, magicArmor: 28, openingShieldPct: 0.1, killHealPct: 0.06 },
    statLines: [
      { text: '+115 HP • +28 Giáp/GP' },
      { text: 'Khiên 10% HP đầu trận • Hạ địch hồi 6% HP' },
    ],
    shortDesc: 'Khiên đầu trận và hồi phục cao.',
  },
  {
    id: 'rune_azure_mythic',
    name: 'Thương Hải Bất Diệt Ấn',
    color: 'azure',
    rarity: 'mythic',
    group: 'safe',
    buyCost: 1200,
    stats: { flatHp: 165, armor: 38, magicArmor: 38, openingShieldPct: 0.15, lifestealPct: 0.06, killHealPct: 0.08 },
    statLines: [
      { text: '+165 HP • +38 Giáp/GP' },
      { text: 'Khiên 15% HP • +6% Hút Máu • +8% Hồi khi hạ' },
    ],
    shortDesc: 'Tối thượng phòng thủ, khiên và hồi phục.',
  },

  // ---- AMBER (VÀNG — Tốc Đánh / CD / Năng Lượng) ----
  {
    id: 'rune_amber_common',
    name: 'Hoàng Ngọc Nhanh Nhẹn',
    color: 'amber',
    rarity: 'common',
    group: 'safe',
    buyCost: 80,
    inFixedShop: true,
    stats: { attackSpeedPct: 0.05, cdrPct: 0.04, energyGainPct: 0.06 },
    statLines: [{ text: '+5% Tốc Đánh' }, { text: '-4% CD • +6% Tích NL' }],
    shortDesc: 'Tăng nhẹ nhịp đánh và tích NL.',
  },
  {
    id: 'rune_amber_rare',
    name: 'Hổ Phách Lôi Tốc',
    color: 'amber',
    rarity: 'rare',
    group: 'safe',
    buyCost: 180,
    inFixedShop: true,
    stats: { attackSpeedPct: 0.1, cdrPct: 0.08, energyGainPct: 0.12, moveSpeedFlat: 16 },
    statLines: [{ text: '+10% Tốc Đánh • -8% CD' }, { text: '+12% Tích NL • +16 Tốc Chạy' }],
    shortDesc: 'Tăng tốc đánh, chạy và giảm hồi chiêu.',
  },
  {
    id: 'rune_amber_epic',
    name: 'Kim Ô Xung Nhịp',
    color: 'amber',
    rarity: 'epic',
    group: 'safe',
    buyCost: 360,
    stats: { attackSpeedPct: 0.15, cdrPct: 0.13, energyGainPct: 0.2, moveSpeedFlat: 26 },
    statLines: [{ text: '+15% Tốc Đánh • -13% CD' }, { text: '+20% Tích NL • +26 Tốc Chạy' }],
    shortDesc: 'Xoay vòng kỹ năng E & Q nhanh hơn hẳn.',
  },
  {
    id: 'rune_amber_legendary',
    name: 'Nhật Luân Quá Tốc',
    color: 'amber',
    rarity: 'legendary',
    group: 'tradeoff',
    buyCost: 680,
    stats: { attackSpeedPct: 0.24, cdrPct: 0.2, energyGainPct: 0.28, moveSpeedFlat: 34, armor: -8, magicArmor: -8 },
    statLines: [
      { text: '+24% Tốc Đánh • -20% CD' },
      { text: '+28% Tích NL • +34 Tốc Chạy' },
      { text: '-8 Giáp & -8 GP', negative: true },
    ],
    shortDesc: 'Đổi giáp lấy tốc đánh & hồi chiêu siêu tốc.',
  },
  {
    id: 'rune_amber_mythic',
    name: 'Thái Dương Vĩnh Cửu Ấn',
    color: 'amber',
    rarity: 'mythic',
    group: 'safe',
    buyCost: 1200,
    stats: { attackSpeedPct: 0.28, cdrPct: 0.22, energyGainPct: 0.35, moveSpeedFlat: 44 },
    statLines: [
      { text: '+28% Tốc Đánh • -22% CD' },
      { text: '+35% Tích NL • +44 Tốc Chạy' },
    ],
    shortDesc: 'Tối thượng tốc độ đánh và xả Tuyệt Chiêu.',
  },
];

export const SHOP_BUY_PRICE_MULT = 1.5;

for (const item of GEAR_CATALOG_LIST) {
  item.buyCost = Math.round((item.buyCost * SHOP_BUY_PRICE_MULT) / 5) * 5;
}
for (const rune of RUNE_CATALOG_LIST) {
  rune.buyCost = Math.round((rune.buyCost * SHOP_BUY_PRICE_MULT) / 5) * 5;
}

export const GEAR_BY_ID: Record<string, GearItemDefinition> = Object.fromEntries(
  GEAR_CATALOG_LIST.map((item) => [item.id, item])
);

export const RUNE_BY_ID: Record<string, RuneDefinition> = Object.fromEntries(
  RUNE_CATALOG_LIST.map((rune) => [rune.id, rune])
);

export const FIXED_SHOP_GEAR: GearItemDefinition[] = GEAR_CATALOG_LIST.filter((g) => g.inFixedShop);
export const FIXED_SHOP_RUNES: RuneDefinition[] = RUNE_CATALOG_LIST.filter((r) => r.inFixedShop);

export const STARTER_SOULS = 180;

export const STARTER_LOADOUT: HeroLoadout = {
  slots: {
    weapon: 'wpn_iron_edge',
    armor: 'arm_leather_vest',
    mobility: 'mob_breeze_boots',
    core: 'cor_crystal_shard',
  },
  runes: {
    crimson: 'rune_crimson_common',
    azure: 'rune_azure_common',
    amber: 'rune_amber_common',
  },
};

export const EMPTY_LOADOUT: HeroLoadout = {
  slots: {
    weapon: null,
    armor: null,
    mobility: null,
    core: null,
  },
  runes: {
    crimson: null,
    azure: null,
    amber: null,
  },
};

export function createStarterInventory(): InventoryState {
  return {
    gear: {
      wpn_iron_edge: 1,
      arm_leather_vest: 1,
      mob_breeze_boots: 1,
      cor_crystal_shard: 1,
    },
    runes: {
      rune_crimson_common: 1,
      rune_azure_common: 1,
      rune_amber_common: 1,
    },
  };
}

export function cloneLoadout(loadout?: HeroLoadout | null): HeroLoadout {
  if (!loadout) {
    return {
      slots: { ...STARTER_LOADOUT.slots },
      runes: { ...STARTER_LOADOUT.runes },
    };
  }
  return {
    slots: {
      weapon: loadout.slots?.weapon ?? null,
      armor: loadout.slots?.armor ?? null,
      mobility: loadout.slots?.mobility ?? null,
      core: loadout.slots?.core ?? null,
    },
    runes: {
      crimson: loadout.runes?.crimson ?? null,
      azure: loadout.runes?.azure ?? null,
      amber: loadout.runes?.amber ?? null,
    },
  };
}

export function getGearBySlot(slot: GearSlotType): GearItemDefinition[] {
  return GEAR_CATALOG_LIST.filter((item) => item.slot === slot);
}

export function getRunesByColor(color: RuneSlotColor): RuneDefinition[] {
  return RUNE_CATALOG_LIST.filter((rune) => rune.color === color);
}

export function getItemsByRarity(rarity: ItemRarity): { gear: GearItemDefinition[]; runes: RuneDefinition[] } {
  return {
    gear: GEAR_CATALOG_LIST.filter((g) => g.rarity === rarity),
    runes: RUNE_CATALOG_LIST.filter((r) => r.rarity === rarity),
  };
}
