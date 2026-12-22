import type { AttackSpec } from '../attacks';

export const BOESHOKO_CHARGE_SECONDS = 5;
export const BOESHOKO_SHOCK_SECONDS = 3;
export const BOESHOKO_SHOCK_BASIC_DPS = 10;
export const BOESHOKO_SHOCK_HEAVY_DPS = 16;
export const BOESHOKO_SHOCK_TICK = 0.5;

// Snapshot at cast so every target of a sweep takes the same bonus, even on the last frame.
export function spendBoeshokoCharge(f: { boeshokoCharge?: number }, spec: AttackSpec): AttackSpec {
  if (!f.boeshokoCharge || (spec.state !== 'boeshokoSkillE' && spec.state !== 'boeshokoSkillQ')) return spec;
  f.boeshokoCharge = 0;
  return { ...spec, damage: spec.damage * 1.3 };
}

function tonfa(state: AttackSpec['state'], spec: Partial<AttackSpec>): AttackSpec {
  return {
    state, duration: 0.38, activeStart: 0.12, activeEnd: 0.22, cancelAfter: 0.25,
    recoveryCooldown: 0.22, damage: 22, rangeX: 106, rangeY: 92, offsetX: 44,
    lungeSpeed: 180, knockbackX: 95, knockbackY: -20, hitstop: 0.035, shake: 5,
    energyGain: 10, heavy: false, slashStyle: 'leftCross', slashRadius: 83,
    slashStartAngle: -1.1, slashEndAngle: 0.8, ...spec,
  };
}

export const BOESHOKO_ATTACKS = {
  boeshokoAttack1: tonfa('boeshokoAttack1', { nextCombo: 'boeshokoAttack2' }),
  boeshokoAttack2: tonfa('boeshokoAttack2', {
    nextCombo: 'boeshokoAttack3', damage: 25, slashStartAngle: 1, slashEndAngle: -0.9,
  }),
  boeshokoAttack3: tonfa('boeshokoAttack3', {
    duration: 0.54, activeStart: 0.21, activeEnd: 0.32, cancelAfter: 0.46,
    damage: 34, knockbackX: 210, energyGain: 14, shake: 8, slashStyle: 'lungeDual',
  }),
  boeshokoAir: tonfa('boeshokoAir', {
    isAerial: true, rangeY: 145, damage: 28, knockbackY: 210, slashStyle: 'airDive',
  }),
  boeshokoSkillE: tonfa('boeshokoSkillE', {
    duration: 0.6, activeStart: 0.27, activeEnd: 0.4, cancelAfter: 0.51,
    damage: 46, lungeSpeed: 1030, rangeX: 125, offsetX: 69, knockbackX: 270,
    energyGain: 15, hitstop: 0.055, shake: 10, heavy: true, slashStyle: 'lungeDual', slashRadius: 115,
  }),
  boeshokoSkillQ: tonfa('boeshokoSkillQ', {
    duration: 0.88, activeStart: 0.4, activeEnd: 0.61, cancelAfter: 0.79,
    damage: 86, lungeSpeed: 0, hitsBothSides: true, rangeX: 200 / 0.65, offsetX: 0,
    rangeY: 145, knockbackX: 420, knockbackY: -210, energyGain: 0,
    hitstop: 0.075, shake: 17, heavy: true, slashStyle: 'spinDual', slashRadius: 200,
  }),
};
