import type { Vec2 } from '../types';

export interface HeadHurtbox extends Vec2 {
  radius: number;
}

export function segmentDistance(point: Vec2, from: Vec2, to: Vec2): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const projection = ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1);
  const t = Math.max(0, Math.min(1, projection));
  return Math.hypot(point.x - (from.x + t * dx), point.y - (from.y + t * dy));
}

export function segmentHitsHead(head: HeadHurtbox | undefined, from: Vec2, to: Vec2, radius = 0): boolean {
  return head !== undefined && segmentDistance(head, from, to) <= head.radius + radius;
}

export function boxHitsHead(head: HeadHurtbox, x: number, y: number, halfWidth: number, halfHeight: number): boolean {
  const dx = Math.max(0, Math.abs(head.x - x) - halfWidth);
  const dy = Math.max(0, Math.abs(head.y - y) - halfHeight);
  return dx * dx + dy * dy <= head.radius * head.radius;
}

/**
 * Checks whether a moving projectile segment (from -> to) intersects a fighter's
 * full height from feet up through the head hurtbox (preventing head-level pass-through).
 */
export function projectileHitsFighter(
  from: Vec2,
  to: Vec2,
  feet: Vec2,
  scale = 1,
  halfWidth = 34,
  head?: HeadHurtbox,
  radius = 8
): boolean {
  if (segmentHitsHead(head, from, to, radius)) return true;
  const topY = head ? Math.min(feet.y - 108 * scale, head.y - head.radius) : feet.y - 112 * scale;
  const bodyRadius = halfWidth * Math.max(0.75, scale) + radius * 0.5;
  // Check segment against 3 stacked body points (head/upper, chest, hip) for exact capsule coverage
  const upper: Vec2 = head ?? { x: feet.x, y: topY + 20 * scale };
  const mid: Vec2 = { x: feet.x, y: feet.y - 54 * scale };
  const low: Vec2 = { x: feet.x, y: feet.y - 20 * scale };
  return (
    segmentDistance(upper, from, to) <= bodyRadius ||
    segmentDistance(mid, from, to) <= bodyRadius ||
    segmentDistance(low, from, to) <= bodyRadius
  );
}

