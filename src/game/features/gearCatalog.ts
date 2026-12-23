import { EXPANSION_GEAR, RAINBOW_GEAR } from './gearExpansion';
import { gearStatLines } from './gearStatLines';
import {
  GearItemDefinition,
  GearSlotType,
  HeroLoadout,
  InventoryState,
  ItemRarity,
  RuneDefinition,
  RuneSlotColor,
} from './gearTypes';

const LEGACY_GEAR: Omit<GearItemDefinition, 'statLines'>[] = [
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
    stats: { atkPct: 0.03 },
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
    stats: { atkPct: 0.03, critRate: 0.024, attackSpeedPct: 0.03 },
  },
  {
    id: 'wpn_blood_dagger',
    name: 'Dao Huyết Tế',
    slot: 'weapon',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'skull',
    buyCost: 260,
    stats: { atkPct: 0.04, lifestealPct: 0.015, hpPct: -0.056 },
  },
  {
    id: 'wpn_siege_cleaver',
    name: 'Đại Đao Phá Thành',
    slot: 'weapon',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'swords',
    buyCost: 480,
    inFixedShop: true,
    stats: { atkPct: 0.08, armorPenPct: 0.064, magicPenPct: 0.064, attackSpeedPct: -0.025 },
    passiveTitle: 'Phá Trận',
    passiveDesc: 'Đổi một phần tốc đánh lấy sức đánh và xuyên giáp của cả đòn vật lý lẫn phép.',
  },
  {
    id: 'wpn_obsidian_sunder',
    name: 'Hắc Ấn Phá Giáp',
    slot: 'weapon',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'crosshair',
    buyCost: 500,
    stats: { atkPct: 0.10, armorPenPct: 0.10, magicPenPct: 0.10, attackSpeedPct: -0.06, moveSpeedPct: -0.03 },
    passiveTitle: 'Trọng Lực Xuyên Thấu',
    passiveDesc: 'Đổi tốc đánh và tốc chạy lấy sức đánh, xuyên giáp và xuyên giáp phép.',
  },
  {
    id: 'wpn_astral_saber',
    name: 'Tinh Thần Kiếm Phách',
    slot: 'weapon',
    rarity: 'legendary',
    group: 'safe',
    icon: 'swords',
    buyCost: 880,
    stats: { atkPct: 0.08, critRate: 0.055, critDamage: 0.088, killHealPct: 0.025 },
    passiveTitle: 'Tinh Hồn Thu Hoạch',
    passiveDesc: 'Hạ địch hồi một phần máu tối đa.',
  },
  {
    id: 'wpn_crimson_reaper',
    name: 'Huyết Ma Đoạn Hồn',
    slot: 'weapon',
    rarity: 'legendary',
    group: 'tradeoff',
    icon: 'flame',
    buyCost: 920,
    stats: { atkPct: 0.08, lifestealPct: 0.035, hpPct: -0.088, lowHpDmgBonus: 0.06 },
    passiveTitle: 'Cuồng Huyết',
    passiveDesc: 'Hút máu khi gây sát thương và tăng sát thương khi dưới nửa máu.',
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
      atkPct: 0.1,
      critRate: 0.07,
      critDamage: 0.12,
      armor: -7,
      magicArmor: -7,
      onHitBurnDps: 4,
    },
    passiveTitle: 'Hỏa Ngục Đoạt Hồn',
    passiveDesc: 'Đòn trúng gây thêm sát thương đốt trong 2,5 giây.',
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
    stats: { flatHp: 5, armor: 3, magicArmor: 2 },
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
    stats: { flatHp: 10, armor: 5, magicArmor: 4 },
  },
  {
    id: 'arm_iron_bulwark',
    name: 'Thiết Bích Nặng',
    slot: 'armor',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'castle',
    buyCost: 250,
    stats: { flatHp: 7, armor: 5, magicArmor: 5, moveSpeedPct: -0.04 },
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
    stats: { flatHp: 15, armor: 7, magicArmor: 6, openingShieldPct: 0.048 },
    passiveTitle: 'Khiên Khởi Chiến',
    passiveDesc: 'Nhận khiên khi bắt đầu đợt quái hoặc hiệp đấu.',
  },
  {
    id: 'arm_citadel_fortress',
    name: 'Thành Lũy Bất Hoại',
    slot: 'armor',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'castle',
    buyCost: 510,
    stats: { flatHp: 13, armor: 7, magicArmor: 7, moveSpeedPct: -0.064, openingShieldPct: 0.055 },
    passiveTitle: 'Bức Tường Thép',
    passiveDesc: 'Đánh đổi tốc chạy lấy giáp và khiên đầu đợt hoặc hiệp.',
  },
  {
    id: 'arm_dragon_scale',
    name: 'Long Lân Thần Khải',
    slot: 'armor',
    rarity: 'legendary',
    group: 'safe',
    icon: 'shield',
    buyCost: 880,
    stats: { flatHp: 21, armor: 9, magicArmor: 9, openingShieldPct: 0.064, killHealPct: 0.024 },
    passiveTitle: 'Long Huyết Hộ Thể',
    passiveDesc: 'Nhận khiên đầu đợt hoặc hiệp và hồi máu khi hạ địch.',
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
      flatHp: 29,
      armor: 11,
      magicArmor: 11,
      cdrPct: 0.04,
      openingShieldPct: 0.088,
      killHealPct: 0.035,
    },
    passiveTitle: 'Thiên Giáp Bất Diệt',
    passiveDesc: 'Nhận khiên đầu đợt hoặc hiệp và hồi máu khi hạ địch.',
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
    stats: { moveSpeedFlat: 4, attackSpeedPct: 0.024 },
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
    stats: { moveSpeedFlat: 7, cdrPct: 0.035 },
  },
  {
    id: 'mob_crimson_greaves',
    name: 'Xích Hỏa Cước',
    slot: 'mobility',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'zap',
    buyCost: 255,
    stats: { moveSpeedFlat: 6, attackSpeedPct: 0.04, armor: -4 },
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
    stats: { moveSpeedFlat: 10, attackSpeedPct: 0.056, cdrPct: 0.048 },
  },
  {
    id: 'mob_void_pact_boots',
    name: 'Hư Không Khắc Ấn',
    slot: 'mobility',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'clock',
    buyCost: 510,
    stats: { moveSpeedFlat: 7, attackSpeedPct: 0.056, cdrPct: 0.06, skillHpCostPct: 0.022 },
    passiveTitle: 'Khế Ước Huyết Thời',
    passiveDesc: 'Dùng kỹ năng tiêu hao một phần máu hiện tại.',
  },
  {
    id: 'mob_zephyr_wings',
    name: 'Phong Thần Vũ Dực',
    slot: 'mobility',
    rarity: 'legendary',
    group: 'safe',
    icon: 'feather',
    buyCost: 880,
    stats: { moveSpeedFlat: 12, attackSpeedPct: 0.075, cdrPct: 0.072, energyGainPct: 0.08 },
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
      moveSpeedFlat: 14,
      attackSpeedPct: 0.095,
      cdrPct: 0.09,
      energyGainPct: 0.12,
      hpPct: -0.06,
      skillHpCostPct: 0.017,
    },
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
    stats: { flatHp: 4, energyGainPct: 0.03, critRate: 0.015 },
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
    stats: { atkPct: 0.04, energyGainPct: 0.05, cdrPct: 0.032 },
  },
  {
    id: 'cor_berserk_orb',
    name: 'Hạch Bạo Nộ',
    slot: 'core',
    rarity: 'rare',
    group: 'tradeoff',
    icon: 'flame',
    buyCost: 260,
    stats: { critRate: 0.025, critDamage: 0.04, armor: -4, magicArmor: -4 },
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
    stats: { atkPct: 0.06, flatHp: 8, armorPenPct: 0.056, magicPenPct: 0.056, onHitSlowSec: 0.35 },
    passiveTitle: 'Sương Giá',
    passiveDesc: 'Đòn đánh gây làm chậm trong thời gian ngắn.',
  },
  {
    id: 'cor_eclipse_sigil',
    name: 'Nhật Thực Ma Hạch',
    slot: 'core',
    rarity: 'epic',
    group: 'tradeoff',
    icon: 'skull',
    buyCost: 520,
    stats: { critRate: 0.045, critDamage: 0.07, armor: -7, magicArmor: -7 },
    passiveTitle: 'Tử Thần Đánh Cược',
    passiveDesc: 'Đổi một phần giáp lấy tỉ lệ và sát thương chí mạng.',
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
      atkPct: 0.08,
      flatHp: 14,
      energyGainPct: 0.1,
      cdrPct: 0.056,
      onHitBurnDps: 3,
      openingShieldPct: 0.04,
    },
    passiveTitle: 'Nhật Quang',
    passiveDesc: 'Đòn trúng gây sát thương đốt. Bắt đầu đợt hoặc hiệp với một lớp khiên.',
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
      atkPct: 0.08,
      armorPenPct: 0.09,
      magicPenPct: 0.09,
      energyGainPct: 0.1,
      hpPct: -0.08,
    },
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
      atkPct: 0.1,
      flatHp: 20,
      critRate: 0.07,
      critDamage: 0.1,
      lifestealPct: 0.04,
      energyGainPct: 0.1,
      onHitSlowSec: 0.36,
      killHealPct: 0.032,
    },
    passiveTitle: 'Mạch Nguồn Vĩnh Hằng',
    passiveDesc: 'Đòn trúng làm chậm địch. Khi hạ địch, hồi một phần máu tối đa.',
  },
];

/**
 * 15 Viên Vòng Ngọc (Runes) chia đều 3 màu (Đỏ / Xanh / Vàng) x 5 bậc hiếm.
 */
const RUNES: Omit<RuneDefinition, 'statLines'>[] = [
  // ---- CRIMSON (ĐỎ — Công / Xuyên / CRIT) ----
  {
    id: 'rune_crimson_common',
    name: 'Hồng Ngọc Sơ Khai',
    color: 'crimson',
    rarity: 'common',
    group: 'safe',
    buyCost: 80,
    inFixedShop: true,
    stats: { atkPct: 0.014, critRate: 0.009 },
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
    stats: { atkPct: 0.026, critRate: 0.017, armorPenPct: 0.017, magicPenPct: 0.017 },
    shortDesc: 'Cân bằng ATK, CRIT và xuyên giáp.',
  },
  {
    id: 'rune_crimson_epic',
    name: 'Xích Ấn Đồ Long',
    color: 'crimson',
    rarity: 'epic',
    group: 'safe',
    buyCost: 360,
    stats: { atkPct: 0.041, critRate: 0.029, critDamage: 0.041, armorPenPct: 0.035, magicPenPct: 0.035 },
    shortDesc: 'Dồn công phá, chí mạng và xuyên thủ.',
  },
  {
    id: 'rune_crimson_legendary',
    name: 'Chiến Thần Cuồng Ấn',
    color: 'crimson',
    rarity: 'legendary',
    group: 'tradeoff',
    buyCost: 680,
    stats: { atkPct: 0.064, critRate: 0.043, critDamage: 0.064, armorPenPct: 0.052, magicPenPct: 0.052, hpPct: -0.032 },
    shortDesc: 'Đổi một phần máu tối đa lấy sát thương chí mạng.',
  },
  {
    id: 'rune_crimson_mythic',
    name: 'Thần Ma Sát Ấn',
    color: 'crimson',
    rarity: 'mythic',
    group: 'safe',
    buyCost: 1200,
    stats: { atkPct: 0.075, critRate: 0.052, critDamage: 0.081, armorPenPct: 0.064, magicPenPct: 0.064, lifestealPct: 0.017 },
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
    stats: { flatHp: 2, armor: 1, magicArmor: 1 },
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
    stats: { flatHp: 4, armor: 2, magicArmor: 2, lifestealPct: 0.009 },
    shortDesc: 'Tăng HP, giáp và hút máu.',
  },
  {
    id: 'rune_azure_epic',
    name: 'Bích Hải Trường Sinh',
    color: 'azure',
    rarity: 'epic',
    group: 'safe',
    buyCost: 360,
    stats: { flatHp: 6, armor: 3, magicArmor: 3, killHealPct: 0.014 },
    shortDesc: 'Bền bỉ đánh Wave nhờ hồi HP khi hạ địch.',
  },
  {
    id: 'rune_azure_legendary',
    name: 'Huyền Vũ Thánh Hạch',
    color: 'azure',
    rarity: 'legendary',
    group: 'safe',
    buyCost: 680,
    stats: { flatHp: 10, armor: 4, magicArmor: 4, openingShieldPct: 0.029, killHealPct: 0.017 },
    shortDesc: 'Khiên đầu trận và hồi phục cao.',
  },
  {
    id: 'rune_azure_mythic',
    name: 'Thương Hải Bất Diệt Ấn',
    color: 'azure',
    rarity: 'mythic',
    group: 'safe',
    buyCost: 1200,
    stats: { flatHp: 14, armor: 5, magicArmor: 5, openingShieldPct: 0.043, lifestealPct: 0.017, killHealPct: 0.023 },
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
    stats: { attackSpeedPct: 0.014, cdrPct: 0.012, energyGainPct: 0.017 },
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
    stats: { attackSpeedPct: 0.029, cdrPct: 0.023, energyGainPct: 0.035, moveSpeedFlat: 1 },
    shortDesc: 'Tăng tốc đánh, chạy và giảm hồi chiêu.',
  },
  {
    id: 'rune_amber_epic',
    name: 'Kim Ô Xung Nhịp',
    color: 'amber',
    rarity: 'epic',
    group: 'safe',
    buyCost: 360,
    stats: { attackSpeedPct: 0.043, cdrPct: 0.038, energyGainPct: 0.058, moveSpeedFlat: 2 },
    shortDesc: 'Xoay vòng kỹ năng E & Q nhanh hơn hẳn.',
  },
  {
    id: 'rune_amber_legendary',
    name: 'Nhật Luân Quá Tốc',
    color: 'amber',
    rarity: 'legendary',
    group: 'tradeoff',
    buyCost: 680,
    stats: { attackSpeedPct: 0.07, cdrPct: 0.058, energyGainPct: 0.081, moveSpeedFlat: 3, armor: -3, magicArmor: -3 },
    shortDesc: 'Đổi giáp lấy tốc đánh & hồi chiêu siêu tốc.',
  },
  {
    id: 'rune_amber_mythic',
    name: 'Thái Dương Vĩnh Cửu Ấn',
    color: 'amber',
    rarity: 'mythic',
    group: 'safe',
    buyCost: 1200,
    stats: { attackSpeedPct: 0.081, cdrPct: 0.064, energyGainPct: 0.101, moveSpeedFlat: 4 },
    shortDesc: 'Tối thượng tốc độ đánh và xả Tuyệt Chiêu.',
  },
];

const EXPANSION_PRICE = { epic: 490, legendary: 900, mythic: 1650 };

export const GEAR_CATALOG_LIST: GearItemDefinition[] = [
  ...LEGACY_GEAR,
  ...EXPANSION_GEAR.map((entry) => ({ ...entry, buyCost: EXPANSION_PRICE[entry.rarity] })),
  ...RAINBOW_GEAR.map((entry) => ({ ...entry, buyCost: 0 })),
].map((entry) => ({ ...entry, statLines: gearStatLines(entry.stats) }));

export const RAINBOW_CARDS = GEAR_CATALOG_LIST.filter((entry) => entry.rarity === 'rainbow');

export const RUNE_CATALOG_LIST: RuneDefinition[] = RUNES.map((rune) => ({
  ...rune, statLines: gearStatLines(rune.stats),
}));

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
