/**
 * @file platform-error-retry.ts
 * @description Error classification and retry wiring (spec 25, PLAT-1046).
 *
 * Pure, no I/O. Retry is a class decision, not a hopeful one: only transient classes retry and a
 * permanent class never does (rule 2). Backoff is bounded on both ends, so retries neither hammer
 * nor stall forever (rule 3), and the core and web classifications agree on the shared classes
 * (rule 4).
 *
 * Conformance harness, not a feature: no shipped code imports this module, and the package build
 * excludes it. It exists to hold the spec line and packages/core/src/errors/index.ts together, so a change
 * on either side fails the test that reads that file.
 */

/** Retries allowed per request (rule 3). */
export const RETRY_MAX_ATTEMPTS = 2

/** First backoff step. */
export const RETRY_BASE_MS = 800

/** Ceiling no backoff step exceeds. */
export const RETRY_CAP_MS = 15_000

/** The classes where a retry can succeed. */
export const TRANSIENT_CODES = ['offline', 'server', 'timeout', 'unknown'] as const

/** The classes where a retry only multiplies the same failure. */
export const PERMANENT_CODES = ['validation', 'not_found', 'unauthorized', 'conflict'] as const

/** True only for a transient class (rule 2). */
export function isTransient(code: string): boolean {
  return (TRANSIENT_CODES as readonly string[]).includes(code)
}

/** Retry only when the class allows it and attempts remain (rules 2-3). */
export function shouldRetry(code: string, attempt: number): boolean {
  if (attempt >= RETRY_MAX_ATTEMPTS) return false
  return isTransient(code)
}

/** Exponential backoff with a cap: base, 2x base, then the cap (rule 3). */
export function nextRetryMs(attempt: number, base = RETRY_BASE_MS, cap = RETRY_CAP_MS): number {
  const ms = base * Math.pow(2, Math.max(0, attempt - 1))
  return Math.min(cap, ms)
}

/** Both surfaces map the shared classes the same way (rule 4). */
export function classificationsAgree(coreCode: string, webCode: string): boolean {
  return isTransient(coreCode) === isTransient(webCode)
}
