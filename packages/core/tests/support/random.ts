/**
 * The one seeded random for tests (spec 22.12, REL-1406 rule 1).
 *
 * An unseeded random makes a failing test impossible to replay, so tests take their randomness from
 * here: the same seed gives the same sequence, and the seed is printed with any failure so the run
 * can be repeated exactly.
 */

export interface SeededRandom {
  readonly seed: number
  /** A number in [0, 1), the same sequence for the same seed. */
  next(): number
  /** An integer in [0, max). */
  int(max: number): number
  /** One item from a non-empty list. */
  pick<T>(items: readonly T[]): T
  /** The seed, for a failure message. */
  describe(): string
}

/** mulberry32: small, fast, and reproducible across machines. */
export function seededRandom(seed: number): SeededRandom {
  if (!Number.isInteger(seed)) throw new Error('a seeded random takes an integer seed')
  let state = seed >>> 0

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  return {
    seed,
    next,
    int(max: number) {
      if (!Number.isInteger(max) || max <= 0) throw new Error('int needs a positive bound')
      return Math.floor(next() * max)
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) throw new Error('pick needs at least one item')
      return items[Math.floor(next() * items.length)] as T
    },
    describe: () => `seeded random ${seed}`,
  }
}
