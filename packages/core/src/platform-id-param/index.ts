/**
 * @file index.ts
 * @description Positive-integer id query param rules (spec 25, PLAT-994).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Course and lesson pages carry their selection in `?id=` rather than a route
 * segment, because the native apps ship a static export that cannot pre-render ids created at
 * runtime (rule 1). Only a positive integer selects anything: zero, negatives, decimals and
 * non-numeric values read as no selection (rule 2), and a page with no valid selection renders its
 * picker rather than guessing (rule 4).
 *
 * The reader mirrors `apps/web/src/lib/use-id-param.ts` exactly (`Number(raw)`, integer, > 0) so
 * the hook and the rule cannot drift; a stricter grammar here would reject spellings the shipped
 * hook accepts, such as `?id=42.0`.
 */

/** The parameter name pages use (rule 1). */
export const ID_PARAM = 'id'

/** The selected id, or null when the parameter is absent, zero, negative, decimal or not numeric. */
export function readIdParam(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null
  const value = Number(raw)
  return Number.isInteger(value) && value > 0 ? value : null
}

/** Consumers must render inside a Suspense boundary, a static-export requirement (rule 3). */
export function requiresSuspense(): true {
  return true
}

/** No valid selection means the picker, never a guessed id (rule 4). */
export function guessesId(): false {
  return false
}
