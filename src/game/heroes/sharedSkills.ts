import { AttackSpec, PLAYER_ATTACKS } from '../attacks';
import { CharacterId, FighterPalette, FighterState } from '../types';

/**
 * SHARED SKILL KIT — một nguồn duy nhất cho chiêu thức của tướng.
 *
 * Nguyên tắc: người chơi VÀ AI (Duel/PvP) phải gọi CÙNG một hàm thi triển.
 * Nhờ vậy hoạt ảnh (state/rig), kinematics (lướt, rơi), VFX chém, hitbox,
 * âm thanh và thời gian đều tự khớp — sửa một chỗ, cả hai bên cùng đổi.
 *
 * Phần khác nhau giữa các bên chỉ được nằm ở:
 *  1. `SkillEnv` (cách phát VFX/SFX, vì người chơi có vfxScale từ nâng cấp), và
 *  2. `PVP_TUNING` (hệ số cân bằng damage/knockback cho Duel, khai báo công khai).
 */

/** Dữ liệu tối thiểu của người thi triển — `Fighter` trong engine thỏa mãn cấu trúc này. */
export interface SkillCaster {
  x: number;
  y: number;
  facing: 1 | -1;
  palette: FighterPalette;
  invincibleTimer: number;
  airSkillUsed: boolean;
}

/** Môi trường do engine cung cấp cho từng người thi triển (người chơi hoặc AI). */
export interface SkillEnv {
  airborne: boolean;
  vfxScale: number;
  /** Chuyển Fighter sang trạng thái tấn công theo `spec` (engine.beginAttack). */
  beginAttack: (spec: AttackSpec) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnAerialVortex: (x: number, y: number, palette: FighterPalette, scale: number) => void;
  playSkillE: () => void;
  /** Chỉ người chơi cần toast sự kiện; AI bỏ qua. */
  pushEvent?: (kind: 'air', label: string) => void;
  /** Ghi đè cân bằng riêng cho PvP/Duel (chỉ AI truyền vào). */
  tuning?: PvpTuningTable;
}

export type PvpTuningTable = Partial<Record<FighterState, Partial<AttackSpec>>>;

/**
 * Hệ số cân bằng PvP/Duel — khai báo MINH BẠCH ở đây thay vì rải `if (mode === 'duel')`.
 * Chỉ ghi đè số liệu (damage, knockback...), KHÔNG đổi frame/hoạt ảnh.
 */
export const PVP_TUNING: PvpTuningTable = {
  // RONIN E (giữ nguyên mức sát thương Duel cũ của duelAi)
  skillE: { damage: 24, knockbackX: 320, knockbackY: -130 },
  airSkillE: { damage: 30, knockbackX: 340, knockbackY: -150 },
};

function withTuning(spec: AttackSpec, env: SkillEnv): AttackSpec {
  const override = env.tuning?.[spec.state];
  return override ? { ...spec, ...override } : spec;
}

/** RONIN E: Blazing Pierce (mặt đất) / Meteor Dive (trên không). */
export function castRoninSkillE(caster: SkillCaster, env: SkillEnv): void {
  caster.invincibleTimer = 0.36;
  if (env.airborne) {
    caster.airSkillUsed = true;
    env.beginAttack(withTuning(PLAYER_ATTACKS.airSkillE, env));
    env.spawnAerialVortex(caster.x, caster.y - 45, caster.palette, env.vfxScale * 1.15);
    env.pushEvent?.('air', 'METEOR DIVE!');
  } else {
    env.beginAttack(withTuning(PLAYER_ATTACKS.skillE, env));
    env.spawnAuraRing(caster.x, caster.y - 42, caster.palette.outline, 118 * env.vfxScale);
  }
  env.playSkillE();
}

export type SharedSkillCast = (caster: SkillCaster, env: SkillEnv) => void;

export interface SharedSkillBinding {
  cast: SharedSkillCast;
  /** Nhãn trạng thái hiển thị trên HUD Duel khi AI dùng chiêu. */
  label: string;
}

export interface HeroSharedKit {
  E?: SharedSkillBinding;
  Q?: SharedSkillBinding;
}

/**
 * Đăng ký tướng đã chuyển sang kit dùng chung. Tướng nào có ở đây thì
 * `duelAi.ts` KHÔNG được tự cài đặt lại chiêu đó (xóa case tương ứng).
 *
 * Lộ trình: khi cả 9 tướng xong, đổi `Partial<Record<...>>` thành
 * `Record<CharacterId, HeroSharedKit>` để TypeScript bắt buộc tướng mới phải có kit.
 */
export const SHARED_SKILL_KITS: Partial<Record<CharacterId, HeroSharedKit>> = {
  ronin: {
    E: { cast: castRoninSkillE, label: 'E: HỎA KIẾM LƯỚT!' },
  },
};
