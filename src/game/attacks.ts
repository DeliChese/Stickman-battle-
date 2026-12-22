import { FighterState } from './types';
import { DATA_ENEMY_ATTACKS, DATA_PLAYER_ATTACKS } from '../data/dataRegistry';
import { CENTONE_ATTACKS } from './heroes/centone';
import { BOESHOKO_ATTACKS } from './heroes/boeshoko';
import { SON_LAM_ATTACKS } from './heroes/sonLamAttacks';

export interface AttackSpec {
  state: FighterState;
  nextCombo?: FighterState;
  duration: number;
  activeStart: number;
  activeEnd: number;
  cancelAfter: number;
  recoveryCooldown: number; // Basic attack recovery cooldown if chain ends here
  damage: number;
  rangeX: number;
  rangeY: number;
  offsetX: number;
  hitsBothSides?: boolean;
  lungeSpeed: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  shake: number;
  energyGain: number;
  heavy: boolean;
  isAerial?: boolean;
  piercesArmor?: boolean;
  airHang?: boolean;
  plungeSpeed?: number;
  slashStyle:
    | 'rightDraw'
    | 'leftCross'
    | 'spinDual'
    | 'lungeDual'
    | 'xFinisher'
    | 'airSpin'
    | 'airPlunge'
    | 'pierce'
    | 'airDive'
    | 'ultimate'
    | 'airUltimate';
  slashStartAngle: number;
  slashEndAngle: number;
  slashRadius: number;
}

/**
 * All player attack specs loaded from split JSON files:
 * `src/data/attacks/{coreHeroes,wave1Heroes,wave2Heroes}.json`
 */
export const PLAYER_ATTACKS: Record<string, AttackSpec> = { ...DATA_PLAYER_ATTACKS, ...SON_LAM_ATTACKS, ...CENTONE_ATTACKS, ...BOESHOKO_ATTACKS };

/**
 * All enemy & boss attack specs loaded from:
 * `src/data/attacks/enemyAttacks.json`
 */
export const ENEMY_ATTACKS: Record<string, AttackSpec> = DATA_ENEMY_ATTACKS;
