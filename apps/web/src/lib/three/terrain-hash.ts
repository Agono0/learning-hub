/**
 * Deterministic value in [0, 1) from an integer seed, using int32 arithmetic only so every
 * JS engine gives the same island (spec 07/MKT-40103). `Math.sin` is not fixed to the last digit.
 */
export function seeded(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
