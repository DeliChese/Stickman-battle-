import type { AttackSpec } from '../attacks';
import type { CharacterId, FighterState } from '../types';
import { ACHIKO_Q } from './achiko.ts';
import { AODAWA_E, AODAWA_Q } from './aodawa.ts';

export type SonLamId = Extract<CharacterId, 'futugo' | 'aodawa' | 'moutte' | 'achiko'>;
export type SonLamAction = 'basic' | 'e' | 'q';

function attack(
  state: FighterState,
  duration: number,
  activeStart: number,
  overrides: Partial<AttackSpec> = {}
): AttackSpec {
  return {
    state, duration, activeStart, activeEnd: activeStart + 0.07,
    cancelAfter: duration * 0.65, recoveryCooldown: 0.18,
    damage: 0, rangeX: 0, rangeY: 0, offsetX: 0,
    lungeSpeed: 0, knockbackX: 120, knockbackY: -25, hitstop: 0.035,
    shake: 4, energyGain: 12, heavy: false, slashStyle: 'pierce',
    slashStartAngle: -0.9, slashEndAngle: 0.8, slashRadius: 0,
    ...overrides,
  };
}

const cleaver = { rangeX: 112, rangeY: 103, offsetX: 59, slashRadius: 104 };

export const SON_LAM_ATTACKS = {
  futugoShot: attack('futugoShot', 0.37, 0.13),
  futugoSkillE: attack('futugoSkillE', 0.38, 0.15),
  futugoSkillQ: attack('futugoSkillQ', 0.65, 0.25, { heavy: true }),
  aodawaCut: attack('aodawaCut', 0.35, 0.13, {
    ...cleaver, damage: 34, lungeSpeed: 95, nextCombo: 'aodawaCross', slashStyle: 'rightDraw',
  }),
  aodawaCross: attack('aodawaCross', 0.4, 0.16, {
    ...cleaver, damage: 38, lungeSpeed: 135, knockbackX: 215, knockbackY: -130,
    nextCombo: 'aodawaCleave', slashStyle: 'leftCross',
  }),
  aodawaCleave: attack('aodawaCleave', 0.53, 0.22, {
    ...cleaver, damage: 52, rangeX: 140, rangeY: 80, offsetX: 83, lungeSpeed: 155,
    heavy: true, slashStyle: 'pierce', slashStartAngle: -0.16, slashEndAngle: 0.16,
  }),
  aodawaAirCut: attack('aodawaAirCut', 0.45, 0.17, {
    ...cleaver, damage: 40, isAerial: true, slashStyle: 'airDive',
  }),
  aodawaSkillE: attack('aodawaSkillE', 0.86, AODAWA_E.impactTime, { heavy: true }),
  aodawaAimQ: attack('aodawaAimQ', AODAWA_Q.aimSeconds, AODAWA_Q.aimSeconds),
  aodawaSkillQ: attack('aodawaSkillQ', 0.52, 0.15, { heavy: true }),
  moutteStrike: attack('moutteStrike', 0.41, 0.15, {
    damage: 41, rangeX: 114, rangeY: 102, offsetX: 54, lungeSpeed: 70,
    slashRadius: 76, slashStyle: 'rightDraw',
  }),
  moutteSkillE: attack('moutteSkillE', 0.34, 0.12),
  moutteSkillQ: attack('moutteSkillQ', 0.59, 0.22, { heavy: true }),
  achikoShot: attack('achikoShot', 0.37, 0.16, { recoveryCooldown: 0.12 }),
  achikoSkillE: attack('achikoSkillE', 0.42, 0.24),
  achikoAimQ: attack('achikoAimQ', ACHIKO_Q.aimSeconds, ACHIKO_Q.aimSeconds, { heavy: true }),
  achikoSkillQ: attack('achikoSkillQ', 0.44, 0.075, { heavy: true }),
} satisfies Record<string, AttackSpec>;

const kit = {
  futugo: { basic: 'futugoShot', e: 'futugoSkillE', q: 'futugoSkillQ' },
  aodawa: { basic: 'aodawaCut', e: 'aodawaSkillE', q: 'aodawaSkillQ' },
  moutte: { basic: 'moutteStrike', e: 'moutteSkillE', q: 'moutteSkillQ' },
  achiko: { basic: 'achikoShot', e: 'achikoSkillE', q: 'achikoSkillQ' },
} as const;

export function isSonLam(id: CharacterId): id is SonLamId {
  return Object.hasOwn(kit, id);
}

export function sonLamAttack(id: SonLamId, action: SonLamAction, air = false): AttackSpec {
  if (id === 'aodawa' && action === 'basic' && air) return SON_LAM_ATTACKS.aodawaAirCut;
  return SON_LAM_ATTACKS[kit[id][action]];
}

export function isSonLamAction(state: FighterState): boolean {
  return Object.hasOwn(SON_LAM_ATTACKS, state);
}
