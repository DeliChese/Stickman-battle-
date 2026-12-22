export const KENSEI_Q = Object.freeze({ domainDuration: 4.5, castDuration: 0.46, energyCost: 50 });

/** Q costs 50 energy and obeys skillQCooldown to open domain. Inside an active domain, Q chains basics. */
export function kenseiQAction(
  state: string,
  attacking: boolean,
  basicCooldown: number,
  parrying: boolean,
  domainActive: boolean,
  skillQCooldown = 0,
  energy = 100,
): 'blocked' | 'buffer' | 'basic' | 'domain' {
  if (['death', 'hit', 'knockback', 'getup', 'stunned', 'grabbed', 'thrown', 'impaled', 'dodge', 'block'].includes(state) || parrying) return 'blocked';
  if (!domainActive && (skillQCooldown > 0 || energy < KENSEI_Q.energyCost)) return 'blocked';
  if (attacking || (!domainActive && basicCooldown > 0)) return 'buffer';
  return domainActive ? 'basic' : 'domain';
}
