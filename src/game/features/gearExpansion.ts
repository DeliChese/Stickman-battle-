import type { GearItemDefinition } from './gearTypes';

type GearEntry = Omit<GearItemDefinition, 'statLines' | 'buyCost'>;
type ExpansionTier = 'epic' | 'legendary' | 'mythic';
type ExpansionGear = GearEntry & { rarity: ExpansionTier };
const newGear = (tier: ExpansionTier, entries: Omit<GearEntry, 'rarity'>[]): ExpansionGear[] =>
  entries.map((entry) => ({ ...entry, rarity: tier }));

export const EXPANSION_GEAR = [
  ...newGear('mythic', [
    { id: 'wpn_eclipse_blade', name: 'Kiếm Nhật Thực', slot: 'weapon', group: 'safe', icon: 'sun',
      stats: { atkPct: 0.09, critRate: 0.04 }, passiveTitle: 'Nhật Thực', passiveDesc: 'Lưỡi kiếm tăng công kích và giúp đòn chí mạng xuất hiện đều hơn.' },
    { id: 'wpn_thunderheart', name: 'Lưỡi Lôi Tâm', slot: 'weapon', group: 'safe', icon: 'zap',
      stats: { atkPct: 0.07, attackSpeedPct: 0.07 }, passiveTitle: 'Dẫn Lôi', passiveDesc: 'Giữ nhịp tấn công nhanh trong suốt giao tranh.' },
    { id: 'wpn_bloodmoon', name: 'Huyết Nguyệt Đao', slot: 'weapon', group: 'tradeoff', icon: 'moon',
      stats: { atkPct: 0.07, lifestealPct: 0.04, lowHpDmgBonus: 0.06, hpPct: -0.06 },
      passiveTitle: 'Huyết Nguyệt', passiveDesc: 'Hút máu khi gây sát thương và tăng sát thương khi dưới nửa máu.' },
    { id: 'arm_dark_mirror', name: 'Giáp Gương Đen', slot: 'armor', group: 'safe', icon: 'shield',
      stats: { hpPct: 0.08, armor: 5, reflectPct: 0.12 }, passiveTitle: 'Phản Ảnh',
      passiveDesc: 'Phản lại một phần sát thương trực tiếp đã trừ vào máu. Sát thương phản có giới hạn theo ATK của tướng và không kết liễu.' },
    { id: 'arm_ash_bastion', name: 'Thành Lũy Tro', slot: 'armor', group: 'safe', icon: 'castle',
      stats: { hpPct: 0.09, openingShieldPct: 0.07 }, passiveTitle: 'Hộ Thành', passiveDesc: 'Nhận khiên khi bắt đầu đợt quái hoặc hiệp đấu.' },
    { id: 'arm_silent_storm', name: 'Áo Choàng Bão Lặng', slot: 'armor', group: 'safe', icon: 'wind',
      stats: { magicArmor: 10, hpPct: 0.06 }, passiveTitle: 'Chắn Bão', passiveDesc: 'Tăng giáp phép và máu tối đa khi lắp.' },
    { id: 'mob_meteor_treads', name: 'Hài Sao Băng', slot: 'mobility', group: 'safe', icon: 'flame',
      stats: { moveSpeedPct: 0.09, attackSpeedPct: 0.04 }, passiveTitle: 'Sao Băng', passiveDesc: 'Tăng tốc chạy và nhịp đánh thường khi lắp.' },
    { id: 'mob_void_steps', name: 'Bước Chân Hư Không', slot: 'mobility', group: 'safe', icon: 'footprints',
      stats: { moveSpeedPct: 0.06, dodgeSpeedPct: 0.1 }, passiveTitle: 'Bước Hư Không',
      passiveDesc: 'Tăng tốc di chuyển trong mỗi lần né, kéo dài quãng lướt khi có đủ khoảng trống.' },
    { id: 'cor_spring_heart', name: 'Tim Suối Nguồn', slot: 'core', group: 'safe', icon: 'heart',
      stats: { hpPct: 0.08, killHealPct: 0.03, lifestealPct: 0.02 }, passiveTitle: 'Mạch Nguồn', passiveDesc: 'Gây sát thương để hút máu. Hạ địch để hồi thêm máu tối đa.' },
    { id: 'cor_lightning_coil', name: 'Lõi Dẫn Sét', slot: 'core', group: 'safe', icon: 'orbit',
      stats: { atkPct: 0.06, energyGainPct: 0.13 }, passiveTitle: 'Tụ Điện', passiveDesc: 'Tăng sát thương và lượng năng lượng nhận được khi lắp.' },
  ]),
  ...newGear('legendary', [
    { id: 'wpn_cloudpiercer', name: 'Thương Xuyên Vân', slot: 'weapon', group: 'safe', icon: 'crosshair',
      stats: { atkPct: 0.07, armorPenPct: 0.06 }, passiveTitle: 'Xuyên Vân', passiveDesc: 'Phát huy sức mạnh với đòn đánh vật lý vào mục tiêu có giáp.' },
    { id: 'cor_tidal_charm', name: 'Bùa Triều Hồi', slot: 'core', group: 'safe', icon: 'droplet',
      stats: { hpPct: 0.06, lifestealPct: 0.025 }, passiveTitle: 'Thủy Triều', passiveDesc: 'Một phần sát thương đã gây hồi lại máu cho người đeo.' },
    { id: 'arm_stonescale', name: 'Khiên Vảy Đá', slot: 'armor', group: 'safe', icon: 'gem',
      stats: { armor: 8, hpPct: 0.05 }, passiveTitle: 'Vảy Đá', passiveDesc: 'Tăng chống chịu vật lý và máu tối đa khi lắp.' },
    { id: 'mob_headwind', name: 'Hài Gió Ngược', slot: 'mobility', group: 'safe', icon: 'feather',
      stats: { moveSpeedPct: 0.07, dodgeSpeedPct: 0.04 }, passiveTitle: 'Ngược Gió', passiveDesc: 'Tăng tốc chạy và tốc độ né khi lắp.' },
    { id: 'cor_amber_core', name: 'Lõi Hổ Phách', slot: 'core', group: 'safe', icon: 'gem',
      stats: { hpPct: 0.06, magicArmor: 5 }, passiveTitle: 'Hổ Phách', passiveDesc: 'Củng cố máu và giáp phép cho tướng đeo.' },
  ]),
  ...newGear('epic', [
    { id: 'wpn_serrated', name: 'Kiếm Răng Cưa', slot: 'weapon', group: 'safe', icon: 'sword',
      stats: { atkPct: 0.05, critRate: 0.02 }, passiveTitle: 'Răng Cưa', passiveDesc: 'Tăng sức đánh và cơ hội chí mạng.' },
    { id: 'arm_drakehide', name: 'Giáp Da Rồng', slot: 'armor', group: 'safe', icon: 'shield',
      stats: { hpPct: 0.05, armor: 3 }, passiveTitle: 'Da Rồng', passiveDesc: 'Thêm một lớp phòng thủ trước sát thương vật lý.' },
    { id: 'mob_wayfarer', name: 'Ủng Đường Trường', slot: 'mobility', group: 'safe', icon: 'footprints',
      stats: { moveSpeedPct: 0.06 }, passiveTitle: 'Đường Trường', passiveDesc: 'Tăng tốc chạy liên tục khi lắp.' },
    { id: 'cor_sapling_charm', name: 'Bùa Lá Non', slot: 'core', group: 'safe', icon: 'leaf',
      stats: { hpPct: 0.04, killHealPct: 0.01 }, passiveTitle: 'Nảy Mầm', passiveDesc: 'Hồi một phần nhỏ máu tối đa mỗi khi hạ địch.' },
    { id: 'cor_spark_core', name: 'Lõi Tia Lửa', slot: 'core', group: 'safe', icon: 'zap',
      stats: { atkPct: 0.04, attackSpeedPct: 0.03 }, passiveTitle: 'Tia Lửa', passiveDesc: 'Tăng công kích và tốc đánh khi lắp.' },
  ]),
];

export const RAINBOW_GEAR: (GearEntry & { rarity: 'rainbow' })[] = [
  {
    id: 'cor_rainbow_rebirth', name: 'Lăng Kính Hồi Sinh', slot: 'core', rarity: 'rainbow', group: 'safe', icon: 'prism',
    stats: { hpPct: 0.14, armor: 6, magicArmor: 6 },
    hiddenStats: { lifestealPct: 0.04, reflectPct: 0.1 },
    passiveTitle: 'Bí Ẩn · Chiết Xạ Sinh Mệnh', passiveDesc: 'Lăng kính biến sát thương gây ra thành hồi phục và phản chiếu một phần đòn đánh trực tiếp đã trừ vào máu.',
  },
  {
    id: 'cor_rainbow_spectrum', name: 'Ấn Phổ Quang', slot: 'core', rarity: 'rainbow', group: 'safe', icon: 'rainbow',
    stats: { atkPct: 0.13, energyGainPct: 0.08 },
    hiddenStats: { critRate: 0.06, lowHpDmgBonus: 0.12 },
    passiveTitle: 'Bí Ẩn · Quang Phổ Bùng Cháy', passiveDesc: 'Ánh sắc tăng cơ hội chí mạng và khuếch đại sát thương của người đeo khi dưới nửa máu.',
  },
];
