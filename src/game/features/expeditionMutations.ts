import type { ArenaThemeId } from '../types';
import type { ActiveMapPhysicsKey } from './mapPhysics';

export type ExpeditionMutationId =
  | 'parry_shockwave'
  | 'phantom_dodge'
  | 'domino_launcher'
  | 'volt_blade'
  | 'frost_shatter'
  | 'ember_execution'
  | 'aerial_reaper'
  | 'risk_catalyst';

export interface ExpeditionMutationDefinition {
  id: ExpeditionMutationId;
  name: string;
  shortDesc: string;
  tag: string;
  accentHex: string;
}

export const EXPEDITION_MUTATIONS: readonly ExpeditionMutationDefinition[] = Object.freeze([
  Object.freeze({
    id: 'parry_shockwave',
    name: 'Phản Chấn Sóng Nổ',
    shortDesc: 'Phản Đòn Vàng ✦ nổ sóng 240px (140% ATK), đẩy văng kích Domino.',
    tag: 'Phản Đòn',
    accentHex: '#facc15',
  }),
  Object.freeze({
    id: 'phantom_dodge',
    name: 'Tàn Ảnh Nổ Tung',
    shortDesc: 'Né Hoàn Hảo nổ tàn ảnh 190px (160% ATK) & giảm 40% hồi chiêu E.',
    tag: 'Né Tránh',
    accentHex: '#38bdf8',
  }),
  Object.freeze({
    id: 'domino_launcher',
    name: 'Cú Đẩy Chiến Thần',
    shortDesc: 'Đòn nặng +55% lực văng & +60% sát thương Domino / Dội Tường.',
    tag: 'Vật Lý',
    accentHex: '#f97316',
  }),
  Object.freeze({
    id: 'volt_blade',
    name: 'Lưỡi Kiếm Lôi Điện',
    shortDesc: 'Mỗi 3 đòn đánh giật sét lan 180px (95% ATK) & làm tê 1.4s.',
    tag: 'Nguyên Tố',
    accentHex: '#7dd3fc',
  }),
  Object.freeze({
    id: 'frost_shatter',
    name: 'Băng Ấn Vỡ Vụn',
    shortDesc: 'Đánh địch đang chậm +28% ST & nổ mảnh băng lan 150px.',
    tag: 'Khống Chế',
    accentHex: '#67e8f9',
  }),
  Object.freeze({
    id: 'ember_execution',
    name: 'Hỏa Ấn Chặt Xác',
    shortDesc: 'Hạ địch nổ lửa 260px (120% ATK) & hồi +15 Năng Lượng.',
    tag: 'Hạ Gục',
    accentHex: '#fb7185',
  }),
  Object.freeze({
    id: 'aerial_reaper',
    name: 'Không Chiến Bất Tận',
    shortDesc: 'Đòn trên không +35% ST & mỗi đòn giảm 8% hồi chiêu E.',
    tag: 'Không Chiến',
    accentHex: '#c084fc',
  }),
  Object.freeze({
    id: 'risk_catalyst',
    name: 'Xúc Tác Nghịch Cảnh',
    shortDesc: 'Khi chịu bất lợi môi trường: +24% ATK & +12% CRIT.',
    tag: 'Mạo Hiểm',
    accentHex: '#4ade80',
  }),
]);

export const EXPEDITION_MUTATION_BY_ID: Record<ExpeditionMutationId, ExpeditionMutationDefinition> =
  EXPEDITION_MUTATIONS.reduce(
    (acc, m) => {
      acc[m.id] = m;
      return acc;
    },
    {} as Record<ExpeditionMutationId, ExpeditionMutationDefinition>
  );

export interface ExpeditionMutationMods {
  parryShockwave: boolean;
  phantomDodge: boolean;
  dominoLauncher: boolean;
  dominoDmgMult: number;
  knockbackMult: number;
  voltBlade: boolean;
  frostShatter: boolean;
  emberExecution: boolean;
  aerialReaper: boolean;
  riskCatalyst: boolean;
}

export function computeMutationMods(owned: readonly ExpeditionMutationId[]): ExpeditionMutationMods {
  const has = (id: ExpeditionMutationId) => owned.includes(id);
  const dominoLauncher = has('domino_launcher');
  return {
    parryShockwave: has('parry_shockwave'),
    phantomDodge: has('phantom_dodge'),
    dominoLauncher,
    dominoDmgMult: dominoLauncher ? 1.6 : 1,
    knockbackMult: dominoLauncher ? 1.55 : 1,
    voltBlade: has('volt_blade'),
    frostShatter: has('frost_shatter'),
    emberExecution: has('ember_execution'),
    aerialReaper: has('aerial_reaper'),
    riskCatalyst: has('risk_catalyst'),
  };
}

export function rollMutationChoices(
  owned: readonly ExpeditionMutationId[],
  count = 3,
  random = Math.random
): ExpeditionMutationDefinition[] {
  const pool = EXPEDITION_MUTATIONS.filter((m) => !owned.includes(m.id));
  const out: ExpeditionMutationDefinition[] = [];
  const copy = [...pool];
  while (out.length < count && copy.length > 0) {
    const idx = Math.min(copy.length - 1, Math.floor(random() * copy.length));
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export type ExpeditionHazardComboId =
  | 'blood_frost'
  | 'monsoon_thunder'
  | 'lava_gravity'
  | 'ash_blood'
  | 'frost_thunder'
  | 'wind_ash';

export interface ExpeditionHazardComboMeta {
  id: ExpeditionHazardComboId;
  name: string;
  desc: string;
  primary: ActiveMapPhysicsKey;
  secondary: ActiveMapPhysicsKey;
  accentHex: string;
  bonusCores: number;
  bonusRubies: number;
  soulsBonusMult: number;
}

export const EXPEDITION_HAZARD_COMBOS: Record<ExpeditionHazardComboId, ExpeditionHazardComboMeta> = {
  blood_frost: {
    id: 'blood_frost',
    name: 'Huyết Nguyệt Băng Hà',
    desc: 'Trăng Đỏ Cuồng Nộ + Sàn Băng Trơn & Hàn Khí',
    primary: 'crimson_moon',
    secondary: 'map6',
    accentHex: '#38bdf8',
    bonusCores: 1,
    bonusRubies: 1,
    soulsBonusMult: 1.35,
  },
  monsoon_thunder: {
    id: 'monsoon_thunder',
    name: 'Bão Tố Lôi Vũ',
    desc: 'Gió Mùa đổi chiều + Vũng Mưa Dẫn Sét & Quá Tải',
    primary: 'sakura_ruins',
    secondary: 'thunder_citadel',
    accentHex: '#facc15',
    bonusCores: 1,
    bonusRubies: 1,
    soulsBonusMult: 1.35,
  },
  lava_gravity: {
    id: 'lava_gravity',
    name: 'Lò Trọng Lực Nặng',
    desc: 'Hố Dung Nham sập cầu + Trọng Lực Đảo Pha Nặng/Nhẹ',
    primary: 'obsidian_foundry',
    secondary: 'map8',
    accentHex: '#c084fc',
    bonusCores: 1,
    bonusRubies: 1,
    soulsBonusMult: 1.4,
  },
  ash_blood: {
    id: 'ash_blood',
    name: 'Tro Tàn Huyết Nguyệt',
    desc: 'Khe Tro Phun (-35% hồi máu) + Trăng Đỏ Cuồng Nộ',
    primary: 'map7',
    secondary: 'crimson_moon',
    accentHex: '#ef4444',
    bonusCores: 2,
    bonusRubies: 1,
    soulsBonusMult: 1.45,
  },
  frost_thunder: {
    id: 'frost_thunder',
    name: 'Băng Lôi Quá Tải',
    desc: 'Sàn Băng Trơn & Hàn Khí + Vũng Mưa Dẫn Sét',
    primary: 'map6',
    secondary: 'thunder_citadel',
    accentHex: '#7dd3fc',
    bonusCores: 1,
    bonusRubies: 1,
    soulsBonusMult: 1.35,
  },
  wind_ash: {
    id: 'wind_ash',
    name: 'Phong Hỏa Hủy Diệt',
    desc: 'Gió Mùa đẩy lực + Khe Tro Phun (-35% hồi máu)',
    primary: 'sakura_ruins',
    secondary: 'map7',
    accentHex: '#f97316',
    bonusCores: 1,
    bonusRubies: 1,
    soulsBonusMult: 1.4,
  },
};

export const EXPEDITION_HAZARD_COMBO_ORDER: readonly ExpeditionHazardComboId[] = Object.freeze([
  'blood_frost',
  'monsoon_thunder',
  'lava_gravity',
  'ash_blood',
  'frost_thunder',
  'wind_ash',
]);

export function pickHazardComboForNode(
  act: 1 | 2 | 3,
  stage: number,
  lane: number,
  nodeType: string,
  _theme: ArenaThemeId,
  seed: number
): ExpeditionHazardComboId | null {
  if (nodeType === 'sanctuary') return null;
  const eligible =
    nodeType === 'elite' ||
    nodeType === 'cursed' ||
    (nodeType === 'boss' && act >= 2) ||
    (act === 1 && stage >= 6 && lane === 1) ||
    (act === 2 && stage >= 3) ||
    (act === 3 && stage >= 2);
  if (!eligible) return null;
  const idx = Math.abs(Math.floor(seed + act * 3 + stage * 5 + lane)) % EXPEDITION_HAZARD_COMBO_ORDER.length;
  return EXPEDITION_HAZARD_COMBO_ORDER[idx];
}
