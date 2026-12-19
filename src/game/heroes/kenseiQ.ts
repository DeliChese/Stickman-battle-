export const KENSEI_Q = Object.freeze({ domainDuration: 4.5, castDuration: 0.46 });

/** Q has no resource or skill cooldown. Ordinary action locks and basic cadence still apply. */
export function kenseiQAction(state: string, attacking: boolean, basicCooldown: number, parrying: boolean, domainActive: boolean): 'blocked' | 'buffer' | 'basic' | 'domain' {
  if (['death', 'hit', 'knockback', 'getup', 'stunned', 'grabbed', 'thrown', 'impaled', 'dodge', 'block'].includes(state) || parrying) return 'blocked';
  if (attacking || (!domainActive && basicCooldown > 0)) return 'buffer';
  return domainActive ? 'basic' : 'domain';
}
