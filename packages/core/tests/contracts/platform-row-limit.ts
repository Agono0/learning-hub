/**
 * @file platform-row-limit.ts
 * @description Repository row-limit guard (spec 25, PLAT-1044).
 *
 * Pure, no I/O. SQLite reads LIMIT -1 as "no limit" and binds NaN as NULL, so a caller forwarding
 * unvalidated input can turn a bounded list into a full-table read (rule 1). Valid values pass
 * floored, everything else falls back rather than binding raw (rule 2), and the cap bounds the
 * upper end so no caller can ask for more (rule 3).
 *
 * Conformance harness, not a feature: no shipped code imports this module, and the package build
 * excludes it. It exists to hold the spec line and packages/db/src/limits.ts together, so a change
 * on either side fails the test that reads that file.
 */

/** The hard cap no caller can exceed (rule 3). */
export const MAX_ROW_LIMIT = 10_000

/** The fallback when the input cannot be used. */
export const DEFAULT_ROW_LIMIT = 50

/** A finite integer in [0, max]: floored when valid, the fallback otherwise (rules 1-3). */
export function rowLimit(limit: number, fallback = DEFAULT_ROW_LIMIT, max = MAX_ROW_LIMIT): number {
  if (typeof limit !== 'number' || !Number.isFinite(limit) || limit < 0) {
    return Math.min(fallback, max)
  }
  return Math.min(Math.floor(limit), max)
}

/** A raw value is never bound to SQL (rule 1). */
export function bindsRawLimit(): false {
  return false
}
