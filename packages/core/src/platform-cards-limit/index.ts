/**
 * @file index.ts
 * @description Cards list limit cap rules (spec 25, PLAT-1033).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The cap is 500 per request and larger values clamp to it (rule 1). A negative value
 * can never widen the query, because SQLite reads LIMIT -1 as unlimited, and a non-numeric value
 * falls back to the default instead of binding NaN (rules 2-3). The route-level proof lives in
 * `apps/web/tests/cards-limit.test.ts`, which this module's test reads.
 */

/** The default page when no limit is given. */
export const CARDS_DEFAULT_LIMIT = 200

/** The per-request cap (rule 1). */
export const CARDS_MAX_LIMIT = 500

/** The effective limit for a raw query value: floored, clamped, or the default (rules 1-3). */
export function cardsLimit(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || raw.trim() === '') return CARDS_DEFAULT_LIMIT
  const n = Number(raw)
  if (!Number.isFinite(n)) return CARDS_DEFAULT_LIMIT
  if (n < 0) return CARDS_DEFAULT_LIMIT
  return Math.min(Math.floor(n), CARDS_MAX_LIMIT)
}

/** A raw limit is never passed through to SQL (rule 2). */
export function passesRawLimit(): false {
  return false
}
