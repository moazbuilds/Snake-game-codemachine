import { RandomGenerator } from "./types.js";

const DEFAULT_SEED = 0x1f2e3d4c;

const UINT32_MAX = 0xffff_ffff;

function normalizeSeed(seed?: number | string): number {
  if (seed === undefined) {
    return DEFAULT_SEED;
  }

  if (typeof seed === "number" && Number.isFinite(seed)) {
    return (seed >>> 0) || DEFAULT_SEED;
  }

  const text = String(seed);
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0; // Convert to 32-bit integer
  }
  return (hash >>> 0) || DEFAULT_SEED;
}

export function createRandomGenerator(seed?: number | string): RandomGenerator {
  let state = normalizeSeed(seed);

  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const result = ((t ^ (t >>> 14)) >>> 0) / (UINT32_MAX + 1);
    return result;
  };

  const nextInt = (maxExclusive: number): number => {
    if (!Number.isFinite(maxExclusive) || maxExclusive <= 0) {
      throw new Error("maxExclusive must be a positive finite number");
    }
    return Math.floor(next() * maxExclusive);
  };

  return {
    next,
    nextInt
  };
}
