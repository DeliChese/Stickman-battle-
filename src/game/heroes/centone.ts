import type { AttackSpec } from '../attacks';

export function inResonance(dx: number): boolean {
  const distance = Math.abs(dx);
  return distance >= 200 && distance <= 400;
}

// Combat boxes use 65% of rangeX as their half-width. Keep the rear edge at the muzzle side.
function pulse(state: AttackSpec['state'], reach: number, spec: Partial<AttackSpec>): AttackSpec {
  return {
    state, duration: 0.43, activeStart: 0.15, activeEnd: 0.22, cancelAfter: 0.31,
    recoveryCooldown: 0.22, damage: 17, offsetX: reach / 2, rangeX: reach / 1.3, rangeY: 65,
    lungeSpeed: 0, knockbackX: 65, knockbackY: -15, hitstop: 0.025, shake: 4,
    energyGain: 9, heavy: false, slashStyle: 'pierce', slashRadius: reach,
    slashStartAngle: 0, slashEndAngle: 0, ...spec,
  };
}

export const CENTONE_ATTACKS = {
  centoneAttack1: pulse('centoneAttack1', 550, { nextCombo: 'centoneAttack2' }),
  centoneAttack2: pulse('centoneAttack2', 550, { nextCombo: 'centoneAttack3', damage: 19 }),
  centoneAttack3: pulse('centoneAttack3', 550, {
    duration: 0.52, activeStart: 0.24, activeEnd: 0.32, cancelAfter: 0.45,
    damage: 26, knockbackX: 160, energyGain: 13, shake: 7,
  }),
  centoneAir: pulse('centoneAir', 550, { isAerial: true, damage: 21, lungeSpeed: -120 }),
  centoneSkillE: pulse('centoneSkillE', 500, {
    duration: 0.58, activeStart: 0.26, activeEnd: 0.36, cancelAfter: 0.5,
    damage: 34, lungeSpeed: -840, knockbackX: 405, energyGain: 14, shake: 9, heavy: true,
  }),
  centoneSkillQ: pulse('centoneSkillQ', 850, {
    duration: 0.91, activeStart: 0.48, activeEnd: 0.63, cancelAfter: 0.82,
    damage: 73, rangeY: 115, knockbackX: 335, energyGain: 0, hitstop: 0.064, shake: 15, heavy: true,
  }),
};
