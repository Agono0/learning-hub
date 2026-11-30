/**
 * Learning HUB — Seeded pseudo-random number generator for audio synthesis.
 *
 * Every synthesized sound must be deterministic for a given seed (AMB-101 rule 5)
 * so that generator tests are reproducible and a scene can restore the exact
 * texture a user heard. `Math.random()` is therefore never used inside a
 * generator; all randomness flows through this generator.
 *
 * mulberry32 is a small, fast, well-distributed 32-bit PRNG. It is not
 * cryptographically secure, which is fine: the seed only shapes noise
 * textures, never identifiers or secrets.
 */

/** A stateful uniform generator returning floats in [0, 1). */
export type RandomSource = () => number

/**
 * Creates a deterministic uniform random source from a 32-bit seed.
 */
export function createRandom(seed: number): RandomSource {
  // Force to uint32 so negative or fractional seeds behave consistently.
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Uniform float in [min, max). */
export function range(rand: RandomSource, min: number, max: number): number {
  return min + rand() * (max - min)
}

/** Integer in [min, max] inclusive. */
export function intRange(rand: RandomSource, min: number, max: number): number {
  return Math.floor(range(rand, min, max + 1))
}

/** Returns true with probability p. */
export function chance(rand: RandomSource, p: number): boolean {
  return rand() < p
}

/** Picks a uniformly random element. The array must be non-empty. */
export function pick<T>(rand: RandomSource, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)]!
}

/**
 * Derives a stable 32-bit seed from a string (e.g. a scene or channel id) so
 * per-channel seeds survive serialization without storing raw numbers.
 * FNV-1a: simple and good enough for texture seeding.
 */
export function seedFromString(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}
