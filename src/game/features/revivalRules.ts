export interface RevivalTarget {
  hp: number;
  maxHp: number;
  state: string;
  revivalBlocked?: boolean;
}

/** Tower contact is a map-long curse; healing / cleansing cannot remove it. */
export function blockRevival(target: RevivalTarget): void {
  target.revivalBlocked = true;
}

/** Single eligibility gate for skills, allies, items and environmental respawns. */
export function canRevive(target: RevivalTarget): boolean {
  return !target.revivalBlocked;
}

export function reviveFighter(target: RevivalTarget, hpRatio: number): boolean {
  if (!canRevive(target)) return false;
  target.hp = Math.max(1, Math.round(target.maxHp * hpRatio));
  return true;
}

/** Healing is never a resurrection, even when delayed callbacks run after a lethal hit. Returns actual HP gained (excluding overheal). */
export function healLivingFighter(target: RevivalTarget, amount: number): number {
  if (target.hp <= 0 || target.state === 'death') return 0;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + Math.max(0, amount));
  return Math.max(0, target.hp - before);
}
