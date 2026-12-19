import type { Vec2 } from '../types';

export const AODAWA_BASIC = { vision: 1.15, trueDamageChance: 0.25, trueDamagePower: 0.35 } as const;

export const AODAWA_E = {
  vision: 1.35,
  slowSeconds: 3,
  slowMultiplier: 0.8,
  power: 1.8 * 1.3,
  impactTime: 0.58,
  radius: 108,
} as const;

export const AODAWA_Q = {
  height: 450,
  columns: 7,
  aimSeconds: 6,
  placementDelay: 0.55,
  columnSeconds: 6,
  flatAttack: 25,
  weakenSeconds: 15,
  weakenMultiplier: 0.85,
  bossSlowMultiplier: 0.75,
  power: 2.55,
  stackPower: 0.78,
} as const;

export interface AodawaRidge {
  x: number;
  index: number;
  age: number;
  held?: boolean;
  remaining?: number;
}

export interface AodawaStoneStep {
  left: number;
  right: number;
  height: number;
  index?: number;
}

export function aodawaColumnHalfWidth(index: number): number {
  return [50, 62, 51, 68, 55, 70, 60][index] ?? 50;
}

export function aodawaRidgeSteps({ x, index, age, remaining = AODAWA_Q.columnSeconds - age }: AodawaRidge): AodawaStoneStep[] {
  const heights = [315, 383, 343, 418, 362, AODAWA_Q.height, 395];
  if (age < 0 || remaining <= 0 || heights[index] === undefined) return [];
  const half = aodawaColumnHalfWidth(index);
  const rise = Math.min(1, (age + 0.016) / 0.055);
  const collapse = Math.min(1, remaining / 0.28);
  const lift = Math.round(heights[index] * (1 - (1 - rise) ** 3) * collapse);
  return lift > 0 ? [{ left: x - half, right: x + half, height: lift, index }] : [];
}

export function aodawaBlocksBlink(
  from: Vec2, to: Vec2, steps: readonly AodawaStoneStep[], baseAt: (x: number) => number,
  rockLeft = -Infinity, rockRight = Infinity, rockDepth = Infinity, bodyHeight = 90,
): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return steps.some((step) => {
    const left = Math.max(step.left, rockLeft);
    const right = Math.min(step.right, rockRight);
    if (left >= right) return false;
    const touches = (x: number, y: number) =>
      x >= left && x <= right && y > baseAt(x) - columnHeight(x, step) && y - bodyHeight < baseAt(x) + rockDepth;
    if (touches(to.x, to.y)) return true;
    // A fighter already caught by an emerging column can still move out of that column.
    if (touches(from.x, from.y)) return false;
    if (dx === 0) {
      return from.x >= left && from.x <= right && Math.max(from.y, to.y) > baseAt(from.x) - columnHeight(from.x, step) &&
        Math.min(from.y, to.y) - bodyHeight < baseAt(from.x) + rockDepth;
    }
    const start = Math.max(left, Math.min(from.x, to.x));
    const end = Math.min(right, Math.max(from.x, to.x));
    if (start > end) return false;
    const feet = (x: number) => from.y + (x - from.x) / dx * dy;
    const peak = step.left + (step.right - step.left) * (step.index === undefined || step.index % 2 === 0 ? 0.38 : 0.58);
    const hitFace = (a: number, b: number) => {
      const depth = (x: number) => feet(x) - baseAt(x) + columnHeight(x, step);
      if (rockDepth === Infinity) return Math.max(depth(a), depth(b)) > 0;
      const clearance = (x: number) => baseAt(x) + rockDepth + bodyHeight - feet(x);
      let lo = 0;
      let hi = 1;
      for (const [before, after] of [[depth(a), depth(b)], [clearance(a), clearance(b)]]) {
        if (before <= 0 && after <= 0) return false;
        if (before > 0 && after > 0) continue;
        const cross = before / (before - after);
        if (before <= 0) lo = Math.max(lo, cross);
        else hi = Math.min(hi, cross);
      }
      return lo < hi;
    };
    return peak > start && peak < end ? hitFace(start, peak) || hitFace(peak, end) : hitFace(start, end);
  });
}

function columnHeight(x: number, step: AodawaStoneStep): number {
  const t = (x - step.left) / (step.right - step.left);
  const peak = step.index === undefined || step.index % 2 === 0 ? 0.38 : 0.58;
  return step.height * (t < peak ? 0.76 + 0.24 * t / peak : 1 - 0.32 * (t - peak) / (1 - peak));
}

export function aodawaStoneHeight(x: number, steps: readonly AodawaStoneStep[]): number {
  let height = 0;
  for (const step of steps) {
    if (x >= step.left && x <= step.right) height = Math.max(height, columnHeight(x, step));
  }
  return height;
}

export function aodawaGroundProfile(
  left: number, right: number, steps: readonly AodawaStoneStep[], baseAt: (x: number) => number,
): Vec2[] {
  const edges = [left, right];
  for (const step of steps) {
    if (step.left > left && step.left < right) edges.push(step.left);
    if (step.right > left && step.right < right) edges.push(step.right);
    const peak = step.left + (step.right - step.left) * (step.index === undefined || step.index % 2 === 0 ? 0.38 : 0.58);
    if (peak > left && peak < right) edges.push(peak);
  }
  edges.sort((a, b) => a - b);
  const profile: Vec2[] = [];
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1];
    const b = edges[i];
    if (a === b) continue;
    const mid = (a + b) / 2;
    const faces = steps.filter((step) => mid >= step.left && mid <= step.right);
    const ends = faces.map((step) => ({ a: columnHeight(a, step), b: columnHeight(b, step) }));
    const cuts = [0, 1];
    for (let u = 0; u < ends.length; u++) {
      for (let v = u + 1; v < ends.length; v++) {
        const start = ends[u].a - ends[v].a;
        const end = ends[u].b - ends[v].b;
        if (start * end < 0) cuts.push(start / (start - end));
      }
    }
    const pointAt = (t: number) => {
      const x = a + (b - a) * t;
      const height = Math.max(0, ...ends.map((end) => end.a + (end.b - end.a) * t));
      return { x, y: baseAt(x) - height };
    };
    cuts.sort((u, v) => u - v);
    for (let k = 1; k < cuts.length; k++) {
      if (cuts[k - 1] !== cuts[k]) profile.push(pointAt(cuts[k - 1]), pointAt(cuts[k]));
    }
  }
  return profile;
}

export function aodawaWallLimit(
  fromX: number, toX: number, feetY: number, groundY: number, steps: readonly AodawaStoneStep[],
): number {
  if (toX === fromX) return toX;
  const rightward = toX > fromX;
  let limit = toX;
  for (const step of steps) {
    const edge = rightward ? step.left : step.right;
    if (feetY <= groundY - columnHeight(edge, step) + 10) continue;
    if (rightward && fromX <= edge && limit >= edge) limit = edge - 0.1;
    if (!rightward && fromX >= edge && limit <= edge) limit = edge + 0.1;
  }
  return limit;
}

export function aodawaLeapPoint(from: Vec2, to: Vec2, progress: number): Vec2 {
  const t = Math.min(1, Math.max(0, progress));
  const travel = t * t * (3 - 2 * t);
  const lift = Math.min(225, 112 + Math.abs(to.x - from.x) * 0.12);
  return {
    x: from.x + (to.x - from.x) * travel,
    y: from.y + (to.y - from.y) * t - 4 * lift * t * (1 - t),
  };
}
