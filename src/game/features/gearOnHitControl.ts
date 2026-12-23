import type { Fighter } from '../engineTypes';
import type { ComputedPlayerStats } from './gearEngine';

export const GEAR_ATTACK_SLOW_PCT = 0.15;
export const GEAR_BOSS_ATTACK_SLOW_PCT = 0.075;
export const GEAR_ATTACK_SLOW_MAX_SEC = 1.2;

/** Refresh duration only: equipping several sources never stacks the penalty. */
export function applyGearAttackSlow(
  target: Pick<Fighter, 'attackSlowTimer'>,
  stats: Pick<ComputedPlayerStats, 'onHitAttackSlowSec'>,
  controlImmune: boolean
): void {
  if (controlImmune || !(stats.onHitAttackSlowSec > 0)) return;
  target.attackSlowTimer = Math.max(
    target.attackSlowTimer ?? 0,
    Math.min(GEAR_ATTACK_SLOW_MAX_SEC, stats.onHitAttackSlowSec)
  );
}

export function gearAttackSpeedMultiplier(fighter: Pick<Fighter, 'attackSlowTimer' | 'isBoss'>): number {
  return (fighter.attackSlowTimer ?? 0) > 0
    ? 1 - (fighter.isBoss ? GEAR_BOSS_ATTACK_SLOW_PCT : GEAR_ATTACK_SLOW_PCT)
    : 1;
}
