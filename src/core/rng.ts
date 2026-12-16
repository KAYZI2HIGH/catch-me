export function normalizeSeed(seed: number): number {
  const normalized = Math.trunc(seed) >>> 0;
  return normalized === 0 ? 1 : normalized;
}

/**
 * Pure mulberry32 PRNG step returning a float in [0, 1) and the updated uint32 state.
 */
export function nextRandom(rngState: number): { value: number; nextState: number } {
  const nextState = (rngState + 0x6d2b79f5) >>> 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function nextRandomInt(
  rngState: number,
  maxExclusive: number,
): { value: number; nextState: number } {
  const { value, nextState } = nextRandom(rngState);
  return {
    value: Math.floor(value * maxExclusive),
    nextState,
  };
}
