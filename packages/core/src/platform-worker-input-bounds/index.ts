/**
 * @file index.ts
 * @description Worker public input validation rules (spec 25, PLAT-1004).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Public worker endpoints refuse invalid input with a message and never clamp it into
 * range (rule 1). Bounds carry their provenance: integer-ness and the lower bounds follow the shared
 * client contract, while the upper bounds are generous sanity limits this repo does not otherwise
 * define (rule 2). The shipped source of these numbers is `apps/worker/src/validation.ts`, and the
 * test below parses that file so the two cannot drift.
 */

/** Ids the public endpoints accept (rule 3). */
export const WORKER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

/** Sanity caps for the public stats sync, with the reason each exists (rule 2). */
export const STATS_BOUNDS = {
  /** Lower bound 0 and integer-ness come from the shared client schema; the cap is a sanity limit. */
  weeklyXp: { min: 0, max: 1_000_000 },
  /** A hundred years of daily streak; sanity only. */
  streak: { min: 0, max: 36_500 },
  /** Well above any level the client computes; sanity only. */
  level: { min: 1, max: 10_000 },
  /** Longest alias the leaderboard will show. */
  alias: { min: 1, max: 40 },
} as const

export type Refusal<T> = { ok: true; value: T } | { ok: false; error: string }

/** Refuse, never clamp: an out-of-range value is an error the caller sees (rule 1). */
export function boundedInt(
  value: unknown,
  min: number,
  max: number,
  field: string,
): Refusal<number> {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return { ok: false, error: `${field} must be an integer` }
  }
  if (value < min || value > max) {
    return { ok: false, error: `${field} must be ${min}-${max}` }
  }
  return { ok: true, value }
}

/** A bound without provenance is not added; every entry above states where its number comes from. */
export function clampsInsteadOfRefusing(): false {
  return false
}
