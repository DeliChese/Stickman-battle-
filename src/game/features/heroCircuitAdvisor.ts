import { CHARACTER_DEFINITIONS } from '../classes';
import type { CharacterId } from '../types';
import {
  ANTI_INFLATION_STAT_CAPS,
  computeHeroStatCapAudit,
  computeHeroStatsWithLoadout,
  type ComputedPlayerStats,
  type StatCapAuditEntry,
} from './gearEngine';
import type { HeroLoadout } from './gearTypes';
import {
  CIRCUIT_CORE_LIMIT,
  CIRCUIT_NODES,
  CIRCUIT_NODE_BY_ID,
  CIRCUIT_TACTIC_LIMIT,
  type CircuitAdvisorLine,
  type CircuitAdvisorStyleId,
  type CircuitNodeDefinition,
  type CircuitNodeId,
} from './heroCircuitGrid';

export const CIRCUIT_ADVISOR_COST_SOULS = 1000;

export type HeroDamageProfile = 'physical' | 'magic' | 'hybrid';

export interface HeroCircuitProfile {
  damageType: HeroDamageProfile;
  skillWeight: number;
  autoAttackWeight: number;
  critAffinity: number;
  energyNeed: number;
  cdrNeed: number;
  mobilityNeed: number;
  parryAffinity: number;
  frontlineNeed: number;
  hpCostTolerance: number;
  supportAffinity?: number;
  thirdStyleTitle: 'Khai Thác Chiêu Thức' | 'Cơ Động & Nhịp Đánh';
  kitNoteVi: string;
}

export const HERO_CIRCUIT_PROFILES: Record<CharacterId, HeroCircuitProfile> = {
  // ── FIGHTERS (Đấu Sĩ) ──
  boeshoko: {
    damageType: 'physical',
    skillWeight: 0.45,
    autoAttackWeight: 0.55,
    critAffinity: 0.72,
    energyNeed: 0.65,
    cdrNeed: 0.75,
    mobilityNeed: 0.6,
    parryAffinity: 0.95,
    frontlineNeed: 0.75,
    hpCostTolerance: 0.35,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Song côn phản kích, ưu tiên phá thế, hồi chiêu E/Q ngắn và sức bền giao tranh.',
  },
  ronin: {
    damageType: 'physical',
    skillWeight: 0.42,
    autoAttackWeight: 0.58,
    critAffinity: 0.88,
    energyNeed: 0.6,
    cdrNeed: 0.72,
    mobilityNeed: 0.62,
    parryAffinity: 1.0,
    frontlineNeed: 0.76,
    hpCostTolerance: 0.35,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Trường kiếm phản đòn, khai thác tốt chí mạng, xuyên giáp và thế thủ phản chấn.',
  },
  takayo: {
    damageType: 'physical',
    skillWeight: 0.52,
    autoAttackWeight: 0.48,
    critAffinity: 0.62,
    energyNeed: 0.85,
    cdrNeed: 0.78,
    mobilityNeed: 0.45,
    parryAffinity: 0.65,
    frontlineNeed: 0.95,
    hpCostTolerance: 0.4,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Chiến giáp biến hình robot cần tích NL nhanh cho Q, giáp dày và chống sốc ST.',
  },
  kensei: {
    damageType: 'physical',
    skillWeight: 0.48,
    autoAttackWeight: 0.52,
    critAffinity: 0.9,
    energyNeed: 0.7,
    cdrNeed: 0.78,
    mobilityNeed: 0.72,
    parryAffinity: 0.95,
    frontlineNeed: 0.68,
    hpCostTolerance: 0.3,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Trường đao Iaido phản đòn sắc bén, hợp chí mạng, phá giáp thế và nhịp né phản kích.',
  },
  aodawa: {
    damageType: 'physical',
    skillWeight: 0.55,
    autoAttackWeight: 0.45,
    critAffinity: 0.68,
    energyNeed: 0.72,
    cdrNeed: 0.85,
    mobilityNeed: 0.42,
    parryAffinity: 0.65,
    frontlineNeed: 0.96,
    hpCostTolerance: 0.45,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Đại đao đá chịu đòn tuyến đầu, cần giảm hồi chiêu E (12s), xuyên giáp và lá chắn.',
  },

  // ── ASSASSINS (Sát Thủ) ──
  alkone: {
    damageType: 'physical',
    skillWeight: 0.46,
    autoAttackWeight: 0.54,
    critAffinity: 0.92,
    energyNeed: 0.66,
    cdrNeed: 0.74,
    mobilityNeed: 0.88,
    parryAffinity: 0.38,
    frontlineNeed: 0.42,
    hpCostTolerance: 0.25,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Phi đao tốc biến [R] dồn sát thương chí mạng, cực hợp tốc đánh, hút máu và cơ động.',
  },
  chind: {
    damageType: 'physical',
    skillWeight: 0.5,
    autoAttackWeight: 0.5,
    critAffinity: 0.96,
    energyNeed: 1.0,
    cdrNeed: 0.7,
    mobilityNeed: 0.82,
    parryAffinity: 0.35,
    frontlineNeed: 0.58,
    hpCostTolerance: 0.18,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Tích NL gốc thấp (0.62×) và giáp mỏng (0) — ưu tiên chí mạng, bù NL và chống sốc ST.',
  },
  kazetsu: {
    damageType: 'physical',
    skillWeight: 0.44,
    autoAttackWeight: 0.56,
    critAffinity: 0.9,
    energyNeed: 0.65,
    cdrNeed: 0.72,
    mobilityNeed: 0.95,
    parryAffinity: 0.45,
    frontlineNeed: 0.4,
    hpCostTolerance: 0.25,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Kiếm gió cơ động, bù tốc đánh gốc thấp (0.935×) kèm chí mạng và hút huyết.',
  },
  mujinkafu: {
    damageType: 'physical',
    skillWeight: 0.54,
    autoAttackWeight: 0.46,
    critAffinity: 0.96,
    energyNeed: 0.85,
    cdrNeed: 0.86,
    mobilityNeed: 0.9,
    parryAffinity: 0.35,
    frontlineNeed: 0.48,
    hpCostTolerance: 0.12,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Máu và giáp rất mỏng (190 HP / 0 Giáp), dồn mạnh chí mạng, CDR Q (16.8s) và tốc né.',
  },
  nagozae: {
    damageType: 'physical',
    skillWeight: 0.48,
    autoAttackWeight: 0.52,
    critAffinity: 0.94,
    energyNeed: 0.76,
    cdrNeed: 0.82,
    mobilityNeed: 0.92,
    parryAffinity: 0.35,
    frontlineNeed: 0.42,
    hpCostTolerance: 0.15,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Shinobi 3 phân thân đánh nhanh, ưu tiên chí mạng, xuyên giáp và hồi chiêu Q (15.6s).',
  },
  kohano: {
    damageType: 'physical',
    skillWeight: 0.46,
    autoAttackWeight: 0.54,
    critAffinity: 0.95,
    energyNeed: 0.72,
    cdrNeed: 0.82,
    mobilityNeed: 0.84,
    parryAffinity: 0.52,
    frontlineNeed: 0.54,
    hpCostTolerance: 0.25,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Khóa Ulti & siết cổ 1v1, tận dụng chí mạng, phá giáp thế và kháng choáng khi áp sát.',
  },

  // ── MARKSMEN (Xạ Thủ) ──
  centone: {
    damageType: 'physical',
    skillWeight: 0.46,
    autoAttackWeight: 0.54,
    critAffinity: 0.86,
    energyNeed: 0.74,
    cdrNeed: 0.72,
    mobilityNeed: 0.78,
    parryAffinity: 0.3,
    frontlineNeed: 0.45,
    hpCostTolerance: 0.2,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Sóng âm 360° quá tải [R], tối ưu sát thương ATK, tốc đánh, chí mạng và né tránh.',
  },
  denrai: {
    damageType: 'physical',
    skillWeight: 0.4,
    autoAttackWeight: 0.6,
    critAffinity: 0.84,
    energyNeed: 0.64,
    cdrNeed: 0.68,
    mobilityNeed: 0.84,
    parryAffinity: 0.25,
    frontlineNeed: 0.45,
    hpCostTolerance: 0.2,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Súng lục 360° thả diều tầm xa, rất hợp tốc đánh, xuyên giáp và tốc chạy.',
  },
  huyiyang: {
    damageType: 'hybrid',
    skillWeight: 0.55,
    autoAttackWeight: 0.45,
    critAffinity: 0.76,
    energyNeed: 0.75,
    cdrNeed: 0.8,
    mobilityNeed: 0.76,
    parryAffinity: 0.25,
    frontlineNeed: 0.42,
    hpCostTolerance: 0.22,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Pháo đỏ song hệ VL/Phép, tận dụng tốt ST kỹ năng, xuyên song giáp và giảm hồi chiêu.',
  },
  veldris: {
    damageType: 'physical',
    skillWeight: 0.42,
    autoAttackWeight: 0.58,
    critAffinity: 0.88,
    energyNeed: 0.68,
    cdrNeed: 0.72,
    mobilityNeed: 0.85,
    parryAffinity: 0.25,
    frontlineNeed: 0.42,
    hpCostTolerance: 0.2,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Nỏ điện quang xuyên tâm, ưu tiên tốc đánh, chí mạng, xuyên giáp và giữ khoảng cách.',
  },
  enader: {
    damageType: 'physical',
    skillWeight: 0.5,
    autoAttackWeight: 0.5,
    critAffinity: 0.92,
    energyNeed: 0.86,
    cdrNeed: 0.88,
    mobilityNeed: 0.7,
    parryAffinity: 0.28,
    frontlineNeed: 0.45,
    hpCostTolerance: 0.18,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Súng tỉa Scouter Q dài (17s), cực hợp chí mạng, ST chuẩn và giảm hồi chiêu/hồi NL.',
  },

  // ── MAGES (Pháp Sư) ──
  aether: {
    damageType: 'magic',
    skillWeight: 0.76,
    autoAttackWeight: 0.24,
    critAffinity: 0.42,
    energyNeed: 0.96,
    cdrNeed: 0.96,
    mobilityNeed: 0.56,
    parryAffinity: 0.22,
    frontlineNeed: 0.42,
    hpCostTolerance: 0.25,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Thuần phép Lôi Tinh, bỏ xuyên giáp VL — dồn xuyên GP, ST kỹ năng, CDR và hồi NL cho Q (20.4s).',
  },
  chronos: {
    damageType: 'magic',
    skillWeight: 0.72,
    autoAttackWeight: 0.28,
    critAffinity: 0.52,
    energyNeed: 0.92,
    cdrNeed: 0.98,
    mobilityNeed: 0.62,
    parryAffinity: 0.25,
    frontlineNeed: 0.46,
    hpCostTolerance: 0.22,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Thuật sư thời gian dựa mạnh vào chu kỳ E/Q (9.6s / 19.2s) và xuyên GP nổ dấu thời gian.',
  },
  zhiming: {
    damageType: 'hybrid',
    skillWeight: 0.64,
    autoAttackWeight: 0.36,
    critAffinity: 0.82,
    energyNeed: 0.86,
    cdrNeed: 0.88,
    mobilityNeed: 0.68,
    parryAffinity: 0.35,
    frontlineNeed: 0.52,
    hpCostTolerance: 0.22,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Túy kiếm song hệ VL/Phép, rất hợp ST kỹ năng, xuyên song giáp và tích NL gọi Long Đạo.',
  },
  futugo: {
    damageType: 'magic',
    skillWeight: 0.7,
    autoAttackWeight: 0.3,
    critAffinity: 0.46,
    energyNeed: 0.82,
    cdrNeed: 0.9,
    mobilityNeed: 0.5,
    parryAffinity: 0.45,
    frontlineNeed: 0.76,
    hpCostTolerance: 0.38,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Pháp sư trượng mầm kiểm soát vùng khá trâu, ưu tiên xuyên GP, CDR, khiên và hồi phục.',
  },
  moutte: {
    damageType: 'magic',
    skillWeight: 0.74,
    autoAttackWeight: 0.26,
    critAffinity: 0.48,
    energyNeed: 0.94,
    cdrNeed: 0.94,
    mobilityNeed: 0.64,
    parryAffinity: 0.25,
    frontlineNeed: 0.46,
    hpCostTolerance: 0.24,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Thuần phép điện vàng dồn chiêu Q (20s), cần xuyên GP, ST kỹ năng và hồi năng lượng.',
  },

  // ── SUMMONERS (Triệu Hồi) ──
  gnyx: {
    damageType: 'magic',
    skillWeight: 0.74,
    autoAttackWeight: 0.26,
    critAffinity: 0.56,
    energyNeed: 0.9,
    cdrNeed: 0.92,
    mobilityNeed: 0.56,
    parryAffinity: 0.25,
    frontlineNeed: 0.48,
    hpCostTolerance: 0.26,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Dây rối thuần phép lan sát thương, ưu tiên xuyên GP, ST kỹ năng, CDR và hồi NL.',
  },
  oceanor: {
    damageType: 'hybrid',
    skillWeight: 0.62,
    autoAttackWeight: 0.38,
    critAffinity: 0.72,
    energyNeed: 0.84,
    cdrNeed: 0.84,
    mobilityNeed: 0.62,
    parryAffinity: 0.42,
    frontlineNeed: 0.64,
    hpCostTolerance: 0.3,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Đinh ba song hệ triệu hồi cá mập, hợp xuyên song giáp, ST kỹ năng và tích NL đều đặn.',
  },

  // ── HYBRIDS (Đa Năng) ──
  juraen: {
    damageType: 'hybrid',
    skillWeight: 0.56,
    autoAttackWeight: 0.44,
    critAffinity: 0.7,
    energyNeed: 0.76,
    cdrNeed: 0.8,
    mobilityNeed: 0.64,
    parryAffinity: 0.5,
    frontlineNeed: 0.64,
    hpCostTolerance: 0.3,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Thương pháo song hệ đổi dạng [R], phát huy tối đa ST kỹ năng, xuyên song giáp và nhịp hồi chiêu.',
  },
  tfuneon: {
    damageType: 'physical',
    skillWeight: 0.48,
    autoAttackWeight: 0.52,
    critAffinity: 0.66,
    energyNeed: 0.78,
    cdrNeed: 0.8,
    mobilityNeed: 0.5,
    parryAffinity: 0.86,
    frontlineNeed: 0.94,
    hpCostTolerance: 0.42,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Khiên SWAT cận–xa tự đổi, giáp gốc cao (27/18) — tối ưu phản chấn, xuyên giáp và kháng sốc.',
  },
  achiko: {
    damageType: 'physical',
    skillWeight: 0.5,
    autoAttackWeight: 0.5,
    critAffinity: 0.76,
    energyNeed: 0.82,
    cdrNeed: 0.86,
    mobilityNeed: 0.86,
    parryAffinity: 0.3,
    frontlineNeed: 0.42,
    hpCostTolerance: 0.2,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Cung gỗ Ưng linh thả diều, rất cần CDR Q (16s), tốc chạy/né và tốc đánh.',
  },
  takiiro: {
    damageType: 'hybrid',
    skillWeight: 0.64,
    autoAttackWeight: 0.36,
    critAffinity: 0.78,
    energyNeed: 0.96,
    cdrNeed: 0.96,
    mobilityNeed: 0.66,
    parryAffinity: 0.4,
    frontlineNeed: 0.56,
    hpCostTolerance: 0.25,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Trọng lực song hệ với Q rất dài (22s) — cực cần CDR, hồi NL/tích NL và xuyên song giáp.',
  },

  // ── SUPPORTS (Trợ Thủ) ──
  pilera: {
    damageType: 'magic',
    skillWeight: 0.72,
    autoAttackWeight: 0.28,
    critAffinity: 0.42,
    energyNeed: 0.92,
    cdrNeed: 0.96,
    mobilityNeed: 0.54,
    parryAffinity: 0.35,
    frontlineNeed: 0.68,
    hpCostTolerance: 0.22,
    supportAffinity: 1.0,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Trợ Thủ Thánh Trụ hồi máu & lá chắn bền bỉ — ưu tiên CDR, hồi NL, khiên và nhánh Hộ Mệnh.',
  },
  mscapetank: {
    damageType: 'physical',
    skillWeight: 0.62,
    autoAttackWeight: 0.38,
    critAffinity: 0.58,
    energyNeed: 0.94,
    cdrNeed: 0.88,
    mobilityNeed: 0.44,
    parryAffinity: 0.8,
    frontlineNeed: 0.98,
    hpCostTolerance: 0.38,
    supportAffinity: 1.0,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Trợ Thủ biến hình Xe Tăng [Q] gánh 35% sát thương đồng đội — ưu tiên giáp, chống sốc, tích NL nhanh và Hộ Mệnh.',
  },
  lortencha: {
    damageType: 'magic',
    skillWeight: 0.74,
    autoAttackWeight: 0.26,
    critAffinity: 0.5,
    energyNeed: 0.96,
    cdrNeed: 0.98,
    mobilityNeed: 0.64,
    parryAffinity: 0.3,
    frontlineNeed: 0.52,
    hpCostTolerance: 0.22,
    supportAffinity: 1.0,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Quân sư Đèn Hồn truyền năng lượng Q & tăng tốc đồng đội — ưu tiên CDR, hồi NL, xuyên GP và Nhịp Điệu Đồng Minh.',
  },
  // ── LEGENDARY RESCUE HEROES (SSS / SSS Max) ──
  ruanguang: {
    damageType: 'physical',
    skillWeight: 0.55,
    autoAttackWeight: 0.45,
    critAffinity: 0.95,
    energyNeed: 0.82,
    cdrNeed: 0.85,
    mobilityNeed: 0.78,
    parryAffinity: 0.95,
    frontlineNeed: 0.92,
    hpCostTolerance: 0.4,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Đấu Sĩ SSS Max Chiến Kích Liệt Nhật — ưu tiên chí mạng, phá giáp thế, hút máu và tích NL Q nhanh.',
  },
  onukatome: {
    damageType: 'physical',
    skillWeight: 0.48,
    autoAttackWeight: 0.52,
    critAffinity: 0.96,
    energyNeed: 0.78,
    cdrNeed: 0.8,
    mobilityNeed: 0.86,
    parryAffinity: 0.6,
    frontlineNeed: 0.35,
    hpCostTolerance: 0.28,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Xạ Thủ SSS Cung Nhật Thực — tối ưu xuyên giáp, chí mạng tầm xa, tốc đánh và cơ động thả diều.',
  },
  shurunji: {
    damageType: 'physical',
    skillWeight: 0.6,
    autoAttackWeight: 0.4,
    critAffinity: 1.0,
    energyNeed: 0.88,
    cdrNeed: 0.9,
    mobilityNeed: 0.98,
    parryAffinity: 0.85,
    frontlineNeed: 0.42,
    hpCostTolerance: 0.35,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Sát Thủ SSS Max Song Đao Hư Bóng — ưu tiên sát thương kết liễu, chí mạng cực đại, xuyên giáp và CDR.',
  },
  mogolle: {
    damageType: 'magic',
    skillWeight: 0.82,
    autoAttackWeight: 0.18,
    critAffinity: 0.78,
    energyNeed: 0.95,
    cdrNeed: 0.95,
    mobilityNeed: 0.62,
    parryAffinity: 0.45,
    frontlineNeed: 0.4,
    hpCostTolerance: 0.25,
    thirdStyleTitle: 'Khai Thác Chiêu Thức',
    kitNoteVi: 'Pháp Sư SSS Tinh Điển Vũ Trụ — tối ưu xuyên giáp phép, giảm hồi chiêu, hồi NL và bùng nổ diện rộng.',
  },
};

export function computeCircuitAdvisorContextHash(
  characterId: CharacterId,
  heroLevel: number,
  loadout?: HeroLoadout | null
): string {
  const lv = Math.max(1, Math.min(5, Math.floor(Number.isFinite(heroLevel) ? heroLevel : 1)));
  const s = loadout?.slots;
  const r = loadout?.runes;
  const gearKey = [
    s?.weapon ?? '-',
    s?.armor ?? '-',
    s?.mobility ?? '-',
    s?.core ?? '-',
  ].join(',');
  const runeKey = [
    r?.crimson ?? '-',
    r?.azure ?? '-',
    r?.amber ?? '-',
  ].join(',');
  return `${characterId}|lv${lv}|g:${gearKey}|r:${runeKey}`;
}

const CORE_NODES: readonly CircuitNodeDefinition[] = CIRCUIT_NODES.filter((n) => !n.tactical);
const TACTICAL_NODES: readonly CircuitNodeDefinition[] = CIRCUIT_NODES.filter((n) => Boolean(n.tactical));

// Precompute pure wrong-damage-type node exclusions so pure magic never grabs pure armor-pen
// and pure physical never grabs pure magic-pen.
const PURE_PHYSICAL_BRANCH_NODES: ReadonlySet<CircuitNodeId> = new Set<CircuitNodeId>(['v_2b', 'v_3b', 'v_4b']);
const PURE_MAGIC_BRANCH_NODES: ReadonlySet<CircuitNodeId> = new Set<CircuitNodeId>(['o_2c', 'o_3c', 'o_4b']);

function isNodeDisallowedForDamageType(nodeId: CircuitNodeId, damageType: HeroDamageProfile): boolean {
  if (damageType === 'magic' && PURE_PHYSICAL_BRANCH_NODES.has(nodeId)) return true;
  if (damageType === 'physical' && PURE_MAGIC_BRANCH_NODES.has(nodeId)) return true;
  return false;
}

interface StyleWeights {
  offense: number;
  defense: number;
  tempo: number;
  mobility: number;
  tradeoffPenalty: number;
  hpCostPenalty: number;
  overcapPenalty: number;
  diversityAxisBoost: Partial<Record<CircuitNodeDefinition['axis'], number>>;
}

function getStyleWeights(styleId: CircuitAdvisorStyleId, profile: HeroCircuitProfile): StyleWeights {
  if (styleId === 'max_dps') {
    return {
      offense: 1.45,
      defense: 0.14,
      tempo: 0.55,
      mobility: 0.15,
      tradeoffPenalty: 0.35,
      hpCostPenalty: 0.55,
      overcapPenalty: 1.35,
      diversityAxisBoost: { vanguard: 3.5, overclock: profile.damageType === 'magic' ? 4.2 : 1.0 },
    };
  }
  if (styleId === 'balanced') {
    return {
      offense: 0.85,
      defense: 1.15 + profile.frontlineNeed * 0.25,
      tempo: 0.45,
      mobility: 0.35,
      tradeoffPenalty: 1.45,
      hpCostPenalty: 2.35,
      overcapPenalty: 1.45,
      diversityAxisBoost: { bastion: 6.5 },
    };
  }
  // skill_tempo: either skill/CDR/energy focused (mages/hybrids/CD-heavy) or mobility/attack-tempo (assassins/marksmen/parry fighters)
  const isSkillFocused = profile.thirdStyleTitle === 'Khai Thác Chiêu Thức';
  return {
    offense: 0.55,
    defense: 0.36,
    tempo: isSkillFocused ? 1.65 : 0.95,
    mobility: isSkillFocused ? 0.45 : 1.48,
    tradeoffPenalty: 0.72,
    hpCostPenalty: 1.15,
    overcapPenalty: 1.4,
    diversityAxisBoost: isSkillFocused ? { overclock: 8.0 } : { agility: 8.0 },
  };
}

function computeOvercapPenalty(audit: readonly StatCapAuditEntry[], profile: HeroCircuitProfile): number {
  let penalty = 0;
  for (const e of audit) {
    if (e.overcap <= 0.0005) continue;
    const ratio = e.cap > 0 ? e.overcap / e.cap : e.overcap;
    let weight = 26;
    if (e.key === 'critRate' || e.key === 'cdrPct' || e.key === 'attackSpeedMult') weight = 46;
    else if (e.key === 'critDamage') weight = 36;
    else if (e.key === 'armorPenPct' && profile.damageType !== 'magic') weight = 38;
    else if (e.key === 'magicPenPct' && profile.damageType !== 'physical') weight = 38;
    else if (e.key === 'lifestealPct' || e.key === 'openingShieldPct') weight = 30;
    else if (e.key === 'skillHpCostPct') weight = 20;
    penalty += ratio * weight;
  }
  return penalty;
}

function estimateEffectiveHp(stats: ComputedPlayerStats): number {
  const avgMit = (stats.armor / (stats.armor + 100) + stats.magicArmor / (stats.magicArmor + 100)) * 0.5;
  const shieldMult = 1 + stats.openingShieldPct * 0.55;
  const burstMult = 1 + stats.burstMitigationPct * 0.45;
  const critResMult = 1 + stats.critResistPct * 0.22;
  return (stats.maxHp / Math.max(0.2, 1 - avgMit)) * shieldMult * burstMult * critResMult;
}

function scoreCoreBuild(
  characterId: CharacterId,
  loadout: HeroLoadout | null | undefined,
  heroLevel: number,
  profile: HeroCircuitProfile,
  styleId: CircuitAdvisorStyleId,
  baseline: ComputedPlayerStats,
  baseEhp: number,
  nodes: readonly CircuitNodeId[],
  avoidApexes?: ReadonlySet<CircuitNodeId>
): number {
  const weights = getStyleWeights(styleId, profile);
  const simulated = computeHeroStatsWithLoadout(characterId, loadout, heroLevel, {
    unlockedNodes: nodes as CircuitNodeId[],
    resetCount: 0,
  });
  const audit = computeHeroStatCapAudit(characterId, loadout, heroLevel, {
    unlockedNodes: nodes as CircuitNodeId[],
    resetCount: 0,
  });

  // ── OFFENSE SCORE (effective capped gains relative to hero's actual baseline) ──
  const critFactor = (s: ComputedPlayerStats) => 1 + s.critRate * (s.critDamage - 1);
  const atkRatio = simulated.effectiveAtk / Math.max(1, baseline.effectiveAtk) - 1;
  const critRatio = critFactor(simulated) / Math.max(1, critFactor(baseline)) - 1;
  const asRatio = simulated.attackSpeedMult / Math.max(0.5, baseline.attackSpeedMult) - 1;
  const skillGain = simulated.skillDmgMult - baseline.skillDmgMult;
  const guardBreakGain = simulated.guardBreakMult - baseline.guardBreakMult;
  const armorPenGain = simulated.armorPenPct - baseline.armorPenPct;
  const magicPenGain = simulated.magicPenPct - baseline.magicPenPct;
  const trueDmgGain = simulated.trueDamageChance - baseline.trueDamageChance;

  const physShare = profile.damageType === 'magic' ? 0 : profile.damageType === 'hybrid' ? 0.52 : 1.0;
  const magShare = profile.damageType === 'physical' ? 0 : profile.damageType === 'hybrid' ? 0.48 : 1.0;

  const offenseRaw =
    atkRatio * 100 * 1.15 +
    critRatio * 100 * (0.95 + profile.critAffinity * 0.55) +
    asRatio * 100 * (0.35 + profile.autoAttackWeight * 0.95) +
    skillGain * 100 * (0.55 + profile.skillWeight * 1.15) +
    armorPenGain * 100 * 1.02 * physShare +
    magicPenGain * 100 * 1.02 * magShare +
    trueDmgGain * 100 * 0.95 +
    guardBreakGain * 100 * (0.35 + profile.parryAffinity * 0.35);

  // ── DEFENSE & SUSTAIN SCORE ──
  const ehpRatio = estimateEffectiveHp(simulated) / Math.max(1, baseEhp) - 1;
  const hpDrop = Math.max(0, 1 - simulated.maxHp / Math.max(1, baseline.maxHp));
  const armorDrop = Math.max(0, baseline.armor - simulated.armor);
  const mrDrop = Math.max(0, baseline.magicArmor - simulated.magicArmor);
  const lifestealGain = simulated.lifestealPct - baseline.lifestealPct;
  const killHealGain = simulated.killHealPct - baseline.killHealPct;
  const regenGain = simulated.hpRegenPctPerSec - baseline.hpRegenPctPerSec;
  const shieldGain = simulated.openingShieldPct - baseline.openingShieldPct;
  const burstGain = simulated.burstMitigationPct - baseline.burstMitigationPct;
  const critResGain = simulated.critResistPct - baseline.critResistPct;
  const stunResGain = simulated.stunResistPct - baseline.stunResistPct;
  const reflectGain = simulated.reflectPct - baseline.reflectPct;
  const deflectPostureGain = simulated.deflectPostureBonusPct - baseline.deflectPostureBonusPct;
  const deflectEnergyGain = simulated.deflectEnergyBonus - baseline.deflectEnergyBonus;

  const defenseRaw =
    ehpRatio * 72 +
    shieldGain * 100 * 0.72 +
    burstGain * 100 * 0.65 +
    critResGain * 100 * 0.5 +
    stunResGain * 100 * (0.52 + profile.frontlineNeed * 0.28) +
    lifestealGain * 100 * 1.35 +
    killHealGain * 100 * 0.78 +
    regenGain * 1000 * 0.85 +
    reflectGain * 100 * (0.45 + profile.parryAffinity * 0.45) +
    deflectPostureGain * 100 * profile.parryAffinity * 0.52 +
    deflectEnergyGain * profile.parryAffinity * 0.85;

  // ── TEMPO / RESOURCE SCORE ──
  const cdrGain = simulated.cdrPct - baseline.cdrPct;
  const egGain = simulated.energyGainMult / Math.max(0.5, baseline.energyGainMult) - 1;
  const eRegenGain = simulated.energyRegenPerSec - baseline.energyRegenPerSec;

  const tempoRaw =
    cdrGain * 100 * (0.95 + profile.cdrNeed * 0.88) +
    egGain * 100 * (0.58 + profile.energyNeed * 0.68) +
    eRegenGain * (3.2 + profile.energyNeed * 2.8);

  // ── MOBILITY SCORE ──
  const msRatio = simulated.moveSpeed / Math.max(200, baseline.moveSpeed) - 1;
  const dodgeRatio = simulated.dodgeSpeedMult / Math.max(0.5, baseline.dodgeSpeedMult) - 1;

  const mobilityRaw =
    msRatio * 100 * (0.55 + profile.mobilityNeed * 0.78) +
    dodgeRatio * 100 * (0.58 + profile.mobilityNeed * 0.82) +
    asRatio * 100 * (0.25 + profile.mobilityNeed * 0.25);

  // ── TRADEOFF & OVERCAP PENALTIES ──
  const sustainBuffer = Math.min(1, (simulated.lifestealPct + simulated.hpRegenPctPerSec * 6) / 0.14);
  const effectiveHpCost = simulated.skillHpCostPct * 100 * (1.25 - profile.hpCostTolerance * 0.45 - sustainBuffer * 0.55);
  const tradeoffPenalty =
    (hpDrop * 100 * 1.45 + armorDrop * 0.9 + mrDrop * 0.72) * weights.tradeoffPenalty +
    (hpDrop > 0.18 ? (hpDrop - 0.18) * 260 : 0) +
    Math.max(0, effectiveHpCost) * weights.hpCostPenalty;

  const overcapPenalty = computeOvercapPenalty(audit, profile) * weights.overcapPenalty;

  // ── SUBTLE AXIS & DIVERSITY GUIDANCE ──
  let diversityBonus = 0;
  let apexOverlapPenalty = 0;
  for (const id of nodes) {
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) continue;
    diversityBonus += (weights.diversityAxisBoost[def.axis] ?? 0) * (def.pointCost * 0.45);
    if (avoidApexes?.has(id)) {
      apexOverlapPenalty += def.tier === 4 ? 18 : def.tier === 3 ? 3.5 : 0;
    }
  }

  return (
    offenseRaw * weights.offense +
    defenseRaw * weights.defense +
    tempoRaw * weights.tempo +
    mobilityRaw * weights.mobility +
    diversityBonus -
    tradeoffPenalty -
    overcapPenalty -
    apexOverlapPenalty
  );
}

function getClosureCandidates(
  targetId: CircuitNodeId,
  currentSet: ReadonlySet<CircuitNodeId>,
  remainingBudget: number
): CircuitNodeId[][] {
  if (currentSet.has(targetId)) return [];
  const def = CIRCUIT_NODE_BY_ID[targetId];
  if (!def || def.tactical) return [];
  if (def.exclusiveWith && currentSet.has(def.exclusiveWith)) return [];

  const expand = (id: CircuitNodeId, visited: Set<CircuitNodeId>): CircuitNodeId[][] => {
    if (currentSet.has(id) || visited.has(id)) return [[]];
    const nodeDef = CIRCUIT_NODE_BY_ID[id];
    if (!nodeDef || nodeDef.tactical) return [];
    if (nodeDef.exclusiveWith && currentSet.has(nodeDef.exclusiveWith)) return [];

    const nextVisited = new Set(visited);
    nextVisited.add(id);

    let prereqOptions: CircuitNodeId[][] = [[]];
    if (nodeDef.requires && !currentSet.has(nodeDef.requires)) {
      prereqOptions = expand(nodeDef.requires, nextVisited);
    } else if (nodeDef.requiresAll && nodeDef.requiresAll.length > 0) {
      let combined: CircuitNodeId[][] = [[]];
      for (const req of nodeDef.requiresAll) {
        if (currentSet.has(req)) continue;
        const sub = expand(req, nextVisited);
        const nextCombined: CircuitNodeId[][] = [];
        for (const a of combined) {
          for (const b of sub) {
            nextCombined.push([...new Set([...a, ...b])]);
          }
        }
        combined = nextCombined;
      }
      prereqOptions = combined;
    } else if (nodeDef.requiresAny && nodeDef.requiresAny.length > 0) {
      const alreadyMet = nodeDef.requiresAny.some((req) => currentSet.has(req));
      if (!alreadyMet) {
        const union: CircuitNodeId[][] = [];
        for (const req of nodeDef.requiresAny) {
          union.push(...expand(req, nextVisited));
        }
        prereqOptions = union;
      }
    }

    const out: CircuitNodeId[][] = [];
    for (const prefix of prereqOptions) {
      const list = [...new Set([...prefix, id])];
      let cost = 0;
      let valid = true;
      const tempSet = new Set(currentSet);
      for (const nid of list) {
        const nd = CIRCUIT_NODE_BY_ID[nid];
        if (!nd || (nd.exclusiveWith && tempSet.has(nd.exclusiveWith))) {
          valid = false;
          break;
        }
        cost += nd.pointCost;
        tempSet.add(nid);
      }
      if (valid && cost <= remainingBudget) {
        out.push(list);
      }
    }
    return out;
  };

  return expand(targetId, new Set());
}

function getCoreBudget(nodes: readonly CircuitNodeId[]): number {
  let sum = 0;
  for (const id of nodes) {
    const def = CIRCUIT_NODE_BY_ID[id];
    if (def && !def.tactical) sum += def.pointCost;
  }
  return sum;
}

function orderNodesTopologically(
  nodes: readonly CircuitNodeId[],
  primaryAxisOrder: readonly CircuitNodeDefinition['axis'][]
): CircuitNodeId[] {
  const remaining = new Set(nodes);
  const placed = new Set<CircuitNodeId>();
  const out: CircuitNodeId[] = [];
  const axisRank = (axis: CircuitNodeDefinition['axis']) => {
    const idx = primaryAxisOrder.indexOf(axis);
    return idx === -1 ? 99 : idx;
  };

  while (remaining.size > 0) {
    const ready: CircuitNodeDefinition[] = [];
    for (const id of remaining) {
      const def = CIRCUIT_NODE_BY_ID[id];
      if (!def) {
        remaining.delete(id);
        continue;
      }
      const reqOk = !def.requires || placed.has(def.requires);
      const anyOk = !def.requiresAny || def.requiresAny.length === 0 || def.requiresAny.some((r) => placed.has(r));
      const allOk = !def.requiresAll || def.requiresAll.length === 0 || def.requiresAll.every((r) => placed.has(r));
      if (reqOk && anyOk && allOk) ready.push(def);
    }
    if (ready.length === 0) break;
    ready.sort((a, b) => {
      // Tactical nodes follow core nodes in the global blueprint list
      if (Boolean(a.tactical) !== Boolean(b.tactical)) return a.tactical ? 1 : -1;
      const ar = axisRank(a.axis);
      const br = axisRank(b.axis);
      if (ar !== br) return ar - br;
      if (a.tier !== b.tier) return a.tier - b.tier;
      return a.id.localeCompare(b.id);
    });
    const pick = ready[0];
    remaining.delete(pick.id);
    placed.add(pick.id);
    out.push(pick.id);
  }
  return out;
}

function solveCoreNodes(
  characterId: CharacterId,
  loadout: HeroLoadout | null | undefined,
  heroLevel: number,
  profile: HeroCircuitProfile,
  styleId: CircuitAdvisorStyleId,
  baseline: ComputedPlayerStats,
  baseEhp: number,
  avoidApexes?: ReadonlySet<CircuitNodeId>
): CircuitNodeId[] {
  const BEAM_WIDTH = 8;
  type BeamEntry = { nodes: CircuitNodeId[]; key: string; cost: number; score: number };

  const evalSet = (nodes: CircuitNodeId[]) =>
    scoreCoreBuild(characterId, loadout, heroLevel, profile, styleId, baseline, baseEhp, nodes, avoidApexes);

  const allowedTargets = CORE_NODES.filter((n) => !isNodeDisallowedForDamageType(n.id, profile.damageType));

  let beam: BeamEntry[] = [{ nodes: [], key: '', cost: 0, score: 0 }];
  let bestComplete: BeamEntry = beam[0];

  for (let step = 0; step < 26; step++) {
    const nextMap = new Map<string, BeamEntry>();
    let expandedAny = false;

    for (const entry of beam) {
      const rem = CIRCUIT_CORE_LIMIT - entry.cost;
      if (rem <= 0) {
        if (entry.score > bestComplete.score || (entry.cost > bestComplete.cost && entry.score >= bestComplete.score - 0.5)) {
          bestComplete = entry;
        }
        nextMap.set(entry.key, entry);
        continue;
      }

      const curSet = new Set(entry.nodes);
      // Expand directly via single legal nodes OR full closures up to tier 4
      for (const target of allowedTargets) {
        if (curSet.has(target.id)) continue;
        // Prefer stepping toward meaningful bundles: roots, tier 2/3/4
        const closures = getClosureCandidates(target.id, curSet, rem);
        for (const cl of closures) {
          if (cl.length === 0 || cl.some((nid) => isNodeDisallowedForDamageType(nid, profile.damageType))) continue;
          // Limit closure jump size slightly at late steps while allowing Tier-4 lines cleanly
          if (cl.length > 7) continue;
          const merged = [...entry.nodes, ...cl];
          const cost = getCoreBudget(merged);
          if (cost > CIRCUIT_CORE_LIMIT) continue;
          const key = [...merged].sort().join(',');
          if (nextMap.has(key)) continue;
          expandedAny = true;
          const score = evalSet(merged);
          const candidate: BeamEntry = { nodes: merged, key, cost, score };
          nextMap.set(key, candidate);
          if (cost === CIRCUIT_CORE_LIMIT || cost > bestComplete.cost) {
            if (cost > bestComplete.cost || score > bestComplete.score) {
              if (cost === CIRCUIT_CORE_LIMIT) {
                if (bestComplete.cost < CIRCUIT_CORE_LIMIT || score > bestComplete.score) {
                  bestComplete = candidate;
                }
              } else if (bestComplete.cost < CIRCUIT_CORE_LIMIT && score > bestComplete.score - 1) {
                bestComplete = candidate;
              }
            }
          }
        }
      }
    }

    if (!expandedAny || nextMap.size === 0) break;
    // Rank by score with small bonus for points invested so partial beams stay competitive
    const ranked = [...nextMap.values()].sort((a, b) => {
      const sa = a.score + a.cost * 0.4;
      const sb = b.score + b.cost * 0.4;
      return sb - sa;
    });
    // Keep strictly diverse states (at least top BEAM_WIDTH)
    beam = ranked.slice(0, BEAM_WIDTH);

    const allFull = beam.every((e) => e.cost >= CIRCUIT_CORE_LIMIT);
    if (allFull) {
      for (const e of beam) {
        if (e.score > bestComplete.score || bestComplete.cost < CIRCUIT_CORE_LIMIT) {
          bestComplete = e;
        }
      }
      break;
    }
  }

  // Final greedy fill if under 24 points
  let finalNodes = [...bestComplete.nodes];
  while (getCoreBudget(finalNodes) < CIRCUIT_CORE_LIMIT) {
    const curSet = new Set(finalNodes);
    const rem = CIRCUIT_CORE_LIMIT - getCoreBudget(finalNodes);
    let bestAdd: { id: CircuitNodeId; score: number } | null = null;
    for (const def of allowedTargets) {
      if (curSet.has(def.id) || def.pointCost > rem) continue;
      if (def.exclusiveWith && curSet.has(def.exclusiveWith)) continue;
      const reqOk = !def.requires || curSet.has(def.requires);
      const anyOk = !def.requiresAny || def.requiresAny.length === 0 || def.requiresAny.some((r) => curSet.has(r));
      const allOk = !def.requiresAll || def.requiresAll.length === 0 || def.requiresAll.every((r) => curSet.has(r));
      if (!reqOk || !anyOk || !allOk) continue;
      const score = evalSet([...finalNodes, def.id]);
      if (!bestAdd || score > bestAdd.score) bestAdd = { id: def.id, score };
    }
    if (!bestAdd) break;
    finalNodes.push(bestAdd.id);
  }

  // Rank axes by how many points were invested so the upgrade order starts with the hero's primary branch
  const axisPts: Record<string, number> = {};
  for (const id of finalNodes) {
    const def = CIRCUIT_NODE_BY_ID[id];
    if (def) axisPts[def.axis] = (axisPts[def.axis] ?? 0) + def.pointCost;
  }
  const preferredOrder = (['vanguard', 'overclock', 'bastion', 'agility'] as const)
    .slice()
    .sort((a, b) => (axisPts[b] ?? 0) - (axisPts[a] ?? 0));

  return orderNodesTopologically(finalNodes, preferredOrder);
}

function scoreTacticalSubset(
  subset: readonly CircuitNodeId[],
  profile: HeroCircuitProfile,
  styleId: CircuitAdvisorStyleId
): number {
  let score = 0;
  const sup = profile.supportAffinity ?? 0;
  for (const id of subset) {
    if (id === 'p_1') score += styleId === 'max_dps' ? 14 : styleId === 'skill_tempo' ? 12 : 9;
    else if (id === 'p_2a') score += styleId === 'max_dps' ? 22 : 12;
    else if (id === 'p_2b') score += styleId === 'max_dps' ? 26 : styleId === 'balanced' ? 14 : 11;
    else if (id === 'a_1') score += styleId === 'balanced' ? 18 : 7 + profile.frontlineNeed * 4;
    else if (id === 'a_2a') score += (styleId === 'skill_tempo' ? 17 : 8) + profile.energyNeed * 6;
    else if (id === 'a_2b') score += (styleId === 'balanced' ? 24 : 7) + profile.frontlineNeed * 5;
    else if (id === 'c_1') score += (styleId === 'skill_tempo' ? 15 : 8) + profile.parryAffinity * 5;
    else if (id === 'c_2a') score += (styleId === 'skill_tempo' ? 23 : 9) + profile.cdrNeed * 6;
    else if (id === 'c_2b') score += (styleId === 'balanced' ? 17 : styleId === 'max_dps' ? 14 : 11) + profile.parryAffinity * 10;
    else if (id === 's_1') score += 6 + sup * 26;
    else if (id === 's_2a') score += 4 + sup * (styleId === 'balanced' ? 32 : 24) + profile.frontlineNeed * sup * 6;
    else if (id === 's_2b') score += 4 + sup * (styleId === 'skill_tempo' ? 34 : 24) + profile.energyNeed * sup * 6;
  }
  return score;
}

function solveTacticalNodes(
  profile: HeroCircuitProfile,
  styleId: CircuitAdvisorStyleId
): CircuitNodeId[] {
  const validSubsets: { nodes: CircuitNodeId[]; cost: number; score: number }[] = [];

  const dfs = (idx: number, chosen: CircuitNodeId[], cost: number) => {
    validSubsets.push({
      nodes: [...chosen],
      cost,
      score: scoreTacticalSubset(chosen, profile, styleId),
    });
    for (let i = idx; i < TACTICAL_NODES.length; i++) {
      const def = TACTICAL_NODES[i];
      if (cost + def.pointCost > CIRCUIT_TACTIC_LIMIT) continue;
      if (def.requires && !chosen.includes(def.requires)) continue;
      chosen.push(def.id);
      dfs(i + 1, chosen, cost + def.pointCost);
      chosen.pop();
    }
  };
  dfs(0, [], 0);

  validSubsets.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.cost - a.cost;
  });

  const best = validSubsets[0]?.nodes ?? [];
  const axisOrder: CircuitNodeDefinition['axis'][] =
    (profile.supportAffinity ?? 0) > 0.5
      ? ['support_oath', 'adapt', 'counter', 'hunt']
      : styleId === 'max_dps'
      ? ['hunt', 'counter', 'adapt', 'support_oath']
      : styleId === 'balanced'
      ? ['adapt', 'support_oath', 'counter', 'hunt']
      : ['counter', 'hunt', 'support_oath', 'adapt'];
  return orderNodesTopologically(best, axisOrder);
}

function buildReasonsAndTradeoff(
  characterId: CharacterId,
  loadout: HeroLoadout | null | undefined,
  heroLevel: number,
  profile: HeroCircuitProfile,
  styleId: CircuitAdvisorStyleId,
  baseline: ComputedPlayerStats,
  nodes: readonly CircuitNodeId[]
): { reasons: string[]; tradeoffSummary: string } {
  const sim = computeHeroStatsWithLoadout(characterId, loadout, heroLevel, {
    unlockedNodes: nodes as CircuitNodeId[],
    resetCount: 0,
  });
  const audit = computeHeroStatCapAudit(characterId, loadout, heroLevel, {
    unlockedNodes: nodes as CircuitNodeId[],
    resetCount: 0,
  });
  const overcapped = audit.filter((a) => a.status === 'overcapped');

  const reasons: string[] = [profile.kitNoteVi];
  const highlights: string[] = [];
  const atkDelta = Math.round(((sim.effectiveAtk / Math.max(1, baseline.effectiveAtk)) - 1) * 100);
  const hpDelta = Math.round(((sim.maxHp / Math.max(1, baseline.maxHp)) - 1) * 100);
  const cdrDelta = Math.round((sim.cdrPct - baseline.cdrPct) * 100);
  const critDelta = Math.round((sim.critRate - baseline.critRate) * 100);
  const penPct = profile.damageType === 'magic' ? sim.magicPenPct : sim.armorPenPct;
  const basePenPct = profile.damageType === 'magic' ? baseline.magicPenPct : baseline.armorPenPct;
  const penDelta = Math.round((penPct - basePenPct) * 100);
  const asDelta = Math.round(((sim.attackSpeedMult / Math.max(0.5, baseline.attackSpeedMult)) - 1) * 100);
  const lsDelta = Math.round((sim.lifestealPct - baseline.lifestealPct) * 100);

  if (styleId === 'max_dps') {
    if (atkDelta > 0) highlights.push(`+${atkDelta}% ATK`);
    if (critDelta > 0) highlights.push(`+${critDelta}% CRIT`);
    if (penDelta > 0) highlights.push(`+${penDelta}% Xuyên ${profile.damageType === 'magic' ? 'GP' : 'Giáp'}`);
    if (asDelta > 0) highlights.push(`+${asDelta}% Tốc Đánh`);
    reasons.push(highlights.length > 0 ? `Đẩy sát thương thực tế: ${highlights.slice(0, 3).join(' · ')}.` : 'Tối ưu dồn sát thương chủ lực.');
  } else if (styleId === 'balanced') {
    if (hpDelta > 0) highlights.push(`+${hpDelta}% HP`);
    if (sim.openingShieldPct > baseline.openingShieldPct) {
      highlights.push(`+${Math.round((sim.openingShieldPct - baseline.openingShieldPct) * 100)}% Khiên ĐT`);
    }
    if (lsDelta > 0) highlights.push(`+${lsDelta}% Hút Máu`);
    if (sim.burstMitigationPct > baseline.burstMitigationPct) {
      highlights.push(`+${Math.round((sim.burstMitigationPct - baseline.burstMitigationPct) * 100)}% Chống Sốc`);
    }
    reasons.push(highlights.length > 0 ? `Giữ cân bằng giao tranh: ${highlights.slice(0, 3).join(' · ')}.` : 'Cân bằng công thủ ổn định cho cả PvE & PvP.');
  } else {
    if (cdrDelta > 0) highlights.push(`+${cdrDelta}% CDR`);
    if (sim.energyRegenPerSec > baseline.energyRegenPerSec) {
      highlights.push(`+${(sim.energyRegenPerSec - baseline.energyRegenPerSec).toFixed(1)}/s Hồi NL`);
    }
    if (sim.moveSpeed > baseline.moveSpeed) {
      highlights.push(`+${sim.moveSpeed - baseline.moveSpeed} Tốc Chạy`);
    }
    if (asDelta > 0) highlights.push(`+${asDelta}% Tốc Đánh`);
    reasons.push(highlights.length > 0 ? `Tối ưu nhịp chiêu & di chuyển: ${highlights.slice(0, 3).join(' · ')}.` : 'Tối ưu tốc độ xoay chiêu và cơ động.');
  }

  if (overcapped.length === 0) {
    reasons.push(`Đã kiểm toán Lv.${heroLevel} & đồ đang mặc: 0 chỉ số tràn trần.`);
  } else {
    reasons.push(`Lưu ý: đã chạm trần ${overcapped.map((e) => e.shortLabel).join(', ')} (đã hạn chế dư thừa).`);
  }

  const tradeoffs: string[] = [];
  if (hpDelta < 0) tradeoffs.push(`${hpDelta}% Max HP`);
  const armorDelta = sim.armor - baseline.armor;
  const mrDelta = sim.magicArmor - baseline.magicArmor;
  if (armorDelta < 0) tradeoffs.push(`${armorDelta} Giáp`);
  if (mrDelta < 0) tradeoffs.push(`${mrDelta} Giáp Phép`);
  if (sim.skillHpCostPct > baseline.skillHpCostPct + 0.001) {
    tradeoffs.push(`+${Math.round((sim.skillHpCostPct - baseline.skillHpCostPct) * 1000) / 10}% HP khi dùng E/Q`);
  }
  if (sim.moveSpeed < baseline.moveSpeed) {
    tradeoffs.push(`${sim.moveSpeed - baseline.moveSpeed} Tốc Chạy`);
  }

  const tradeoffSummary =
    tradeoffs.length > 0 ? `Đánh đổi ròng: ${tradeoffs.join(' · ')}` : 'Không có đánh đổi chỉ số ròng.';
  return { reasons: reasons.slice(0, 3), tradeoffSummary };
}

export function generateHeroCircuitRecommendations(
  characterId: CharacterId,
  heroLevel: number,
  loadout?: HeroLoadout | null
): CircuitAdvisorLine[] {
  const safeLv = Math.max(1, Math.min(5, Math.floor(Number.isFinite(heroLevel) ? heroLevel : 1)));
  const def = CHARACTER_DEFINITIONS[characterId];
  const profile: HeroCircuitProfile = HERO_CIRCUIT_PROFILES[characterId] ?? {
    damageType: def?.stats.damageType ?? 'physical',
    skillWeight: 0.5,
    autoAttackWeight: 0.5,
    critAffinity: 0.7,
    energyNeed: 0.7,
    cdrNeed: 0.75,
    mobilityNeed: 0.65,
    parryAffinity: 0.5,
    frontlineNeed: 0.55,
    hpCostTolerance: 0.25,
    thirdStyleTitle: 'Cơ Động & Nhịp Đánh',
    kitNoteVi: 'Cấu hình cân bằng theo vai trò và trang bị hiện tại.',
  };

  const baseline = computeHeroStatsWithLoadout(characterId, loadout, safeLv, null);
  const baseEhp = estimateEffectiveHp(baseline);

  const usedApexes = new Set<CircuitNodeId>();
  const recordApexes = (nodes: readonly CircuitNodeId[]) => {
    for (const id of nodes) {
      if (CIRCUIT_NODE_BY_ID[id]?.tier === 4) usedApexes.add(id);
    }
  };

  // Line 1: Sát Thương Cực Hạn
  const coreDps = solveCoreNodes(characterId, loadout, safeLv, profile, 'max_dps', baseline, baseEhp);
  recordApexes(coreDps);
  const tacDps = solveTacticalNodes(profile, 'max_dps');
  const nodesDps = [...coreDps, ...tacDps];
  const metaDps = buildReasonsAndTradeoff(characterId, loadout, safeLv, profile, 'max_dps', baseline, nodesDps);

  // Line 2: Công Thủ Toàn Diện
  const coreBal = solveCoreNodes(characterId, loadout, safeLv, profile, 'balanced', baseline, baseEhp, usedApexes);
  recordApexes(coreBal);
  const tacBal = solveTacticalNodes(profile, 'balanced');
  const nodesBal = [...coreBal, ...tacBal];
  const metaBal = buildReasonsAndTradeoff(characterId, loadout, safeLv, profile, 'balanced', baseline, nodesBal);

  // Line 3: Khai Thác Chiêu Thức / Cơ Động & Nhịp Đánh
  const coreTempo = solveCoreNodes(characterId, loadout, safeLv, profile, 'skill_tempo', baseline, baseEhp, usedApexes);
  const tacTempo = solveTacticalNodes(profile, 'skill_tempo');
  const nodesTempo = [...coreTempo, ...tacTempo];
  const metaTempo = buildReasonsAndTradeoff(characterId, loadout, safeLv, profile, 'skill_tempo', baseline, nodesTempo);

  return [
    {
      styleId: 'max_dps',
      title: 'Sát Thương Cực Hạn',
      subtitle: 'Tối đa hóa DPS thực tế (24 Nền Tảng + 5 PvE)',
      nodes: nodesDps,
      reasons: metaDps.reasons,
      tradeoffSummary: metaDps.tradeoffSummary,
    },
    {
      styleId: 'balanced',
      title: 'Công Thủ Toàn Diện',
      subtitle: 'Cân bằng sát thương, lá chắn & sinh tồn (24 + 5)',
      nodes: nodesBal,
      reasons: metaBal.reasons,
      tradeoffSummary: metaBal.tradeoffSummary,
    },
    {
      styleId: 'skill_tempo',
      title: profile.thirdStyleTitle,
      subtitle:
        profile.thirdStyleTitle === 'Khai Thác Chiêu Thức'
          ? 'Xoay E/Q liên tục, hồi NL & tối ưu phép (24 + 5)'
          : 'Tốc độ đánh, né tránh & truy kích linh hoạt (24 + 5)',
      nodes: nodesTempo,
      reasons: metaTempo.reasons,
      tradeoffSummary: metaTempo.tradeoffSummary,
    },
  ];
}

export function computeBlueprintMissingCost(
  nodes: readonly CircuitNodeId[],
  ownedNodes: readonly CircuitNodeId[]
): {
  cores: number;
  rubies: number;
  souls: number;
  ownedCount: number;
  missingCount: number;
  totalCount: number;
} {
  const ownedSet = new Set(ownedNodes);
  let cores = 0;
  let rubies = 0;
  let souls = 0;
  let ownedCount = 0;
  let missingCount = 0;

  for (const id of nodes) {
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) continue;
    if (ownedSet.has(id)) {
      ownedCount += 1;
    } else {
      missingCount += 1;
      cores += def.cost.cores;
      rubies += def.cost.rubies;
      souls += def.cost.souls;
    }
  }
  return {
    cores,
    rubies,
    souls,
    ownedCount,
    missingCount,
    totalCount: ownedCount + missingCount,
  };
}

export function computeQuickApplyOwnedNodes(
  blueprintNodes: readonly CircuitNodeId[],
  ownedNodes: readonly CircuitNodeId[]
): CircuitNodeId[] {
  const ownedSet = new Set(ownedNodes);
  const accepted = new Set<CircuitNodeId>();
  const ordered: CircuitNodeId[] = [];
  let corePts = 0;
  let tacPts = 0;

  for (const id of blueprintNodes) {
    if (!ownedSet.has(id) || accepted.has(id)) continue;
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) continue;
    if (def.exclusiveWith && accepted.has(def.exclusiveWith)) continue;
    const reqOk = !def.requires || accepted.has(def.requires);
    const anyOk = !def.requiresAny || def.requiresAny.length === 0 || def.requiresAny.some((r) => accepted.has(r));
    const allOk = !def.requiresAll || def.requiresAll.length === 0 || def.requiresAll.every((r) => accepted.has(r));
    if (!reqOk || !anyOk || !allOk) continue;
    if (def.tactical ? tacPts + def.pointCost > CIRCUIT_TACTIC_LIMIT : corePts + def.pointCost > CIRCUIT_CORE_LIMIT) {
      continue;
    }
    accepted.add(id);
    ordered.push(id);
    if (def.tactical) tacPts += def.pointCost;
    else corePts += def.pointCost;
  }

  return ordered;
}

export function findNextBlueprintFocusNode(
  blueprintNodes: readonly CircuitNodeId[],
  activeNodes: readonly CircuitNodeId[],
  ownedNodes: readonly CircuitNodeId[]
): {
  nodeId: CircuitNodeId;
  layer: 'core' | 'tactical';
  status: 'owned_unequipped' | 'unlockable_next' | 'locked_future';
} | null {
  const activeSet = new Set(activeNodes);
  const ownedSet = new Set(ownedNodes);

  const prereqMet = (def: CircuitNodeDefinition) => {
    const reqOk = !def.requires || activeSet.has(def.requires);
    const anyOk = !def.requiresAny || def.requiresAny.length === 0 || def.requiresAny.some((r) => activeSet.has(r));
    const allOk = !def.requiresAll || def.requiresAll.length === 0 || def.requiresAll.every((r) => activeSet.has(r));
    return reqOk && anyOk && allOk;
  };

  for (const id of blueprintNodes) {
    if (activeSet.has(id)) continue;
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) continue;
    if (ownedSet.has(id) && prereqMet(def)) {
      return { nodeId: id, layer: def.tactical ? 'tactical' : 'core', status: 'owned_unequipped' };
    }
  }
  for (const id of blueprintNodes) {
    if (activeSet.has(id)) continue;
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) continue;
    if (prereqMet(def)) {
      return { nodeId: id, layer: def.tactical ? 'tactical' : 'core', status: 'unlockable_next' };
    }
  }
  for (const id of blueprintNodes) {
    if (activeSet.has(id)) continue;
    const def = CIRCUIT_NODE_BY_ID[id];
    if (!def) continue;
    return { nodeId: id, layer: def.tactical ? 'tactical' : 'core', status: 'locked_future' };
  }
  return null;
}

/** Helper exported for tests & diagnostics to inspect cap ratios. */
export const ADVISOR_STAT_CAPS_REF = ANTI_INFLATION_STAT_CAPS;
