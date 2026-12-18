// One stream per fixed step. Rendering frequency and audio must not advance it.
// Outside a synchronous LAN tick all callers retain the normal random source.
let seed: number | undefined;

export function withDuelSeed<T>(initial: number, run: () => T): T {
  const previous = seed;
  seed = initial >>> 0;
  try {
    return run();
  } finally {
    seed = previous;
  }
}

export function battleRandom(): number {
  if (seed === undefined) return Math.random();
  seed = (seed + 0x6d2b79f5) >>> 0;
  let n = seed;
  n = Math.imul(n ^ (n >>> 15), n | 1);
  n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
}
