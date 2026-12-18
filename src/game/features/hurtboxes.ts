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
