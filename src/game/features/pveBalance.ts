/** Shared PvE tuning. Applied once at spawn / damage resolution, never to duelists or dummies. */
export const PVE_BALANCE = Object.freeze({
  hp: 1.344,
  damage: 1.5,
  moveSpeed: 1.12,
  attackSpeed: 1.265,
  dodgeBonus: 0.05,
  stageFlinchScale: 0.3,
  stageRecoveryRate: 1.2,
  stageSoulsMultiplier: 1.1,
  nonPvpSoulsMult: 1.3,
  bossOverallPowerMult: 0.95,
  map5PowerMult: 0.9,
  ccResistance: 0.25,
  reactionRate: 1.48,
  predictionSeconds: 0.24,
});

export function getMapEnemyPowerMult(mapKey?: string | null): number {
  return mapKey === 'astral_void_spire' ? PVE_BALANCE.map5PowerMult : 1;
}

export const DUEL_BOT_BALANCE = Object.freeze({ damage: 1.344, hp: 1.2, cooldownRate: 1.24, moveSpeed: 1.14 });

export function safeEvadeDirection(x: number, dangerX: number, left: number, right: number,
  canWalk: (direction: 1 | -1) => boolean): 1 | -1 | null {
  const preferred: 1 | -1 = x >= dangerX ? 1 : -1;
  for (const direction of [preferred, -preferred] as (1 | -1)[]) {
    if (x + direction * 110 > left + 44 && x + direction * 110 < right - 44 && canWalk(direction)) return direction;
  }
  return null;
}

export function isPveEnemy(f: { isPlayer: boolean; isDummy: boolean; archetype: string }): boolean {
  return !f.isPlayer && !f.isDummy && f.archetype !== 'duelist';
}

export function resistSlow(multiplier: number, resistance = PVE_BALANCE.ccResistance): number {
  return 1 - (1 - multiplier) * (1 - resistance);
}

export function predictPlayerX(x: number, vx: number, left: number, right: number): number {
  return Math.max(left + 75, Math.min(right - 75, x + vx * PVE_BALANCE.predictionSeconds));
}
