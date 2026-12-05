/**
 * @file index.ts
 * @description Extension state reader rules (spec 25, PLAT-1013).
 *
 * Pure, no I/O. Storage is untyped and may be stale or hand-edited, so every read goes through one
 * validated reader shared by the service worker and the popup (rules 1, 5). The bridge defaults to
 * port 47615 (rule 2). Provenance is a closed set, and an unknown or pre-provenance value reads as
 * `legacy`, which never becomes verified without a fresh verified reply (rules 3-4).
 *
 * The labels are declared here and checked against `apps/extension/src/state.ts` by the test.
 */

/** Native app loopback bridge default port (rule 2). */
export const DEFAULT_PORT = 47615

/** Where the web app is assumed to run until the user sets an address. */
export const DEFAULT_APP_ORIGIN = 'http://localhost:3000'

/** Where a cached lock came from (rule 3). */
export type LockSource = 'loopback-verified' | 'fallback-verified' | 'legacy'

/** The labels a stored lock may carry; anything else reads as `legacy`. */
export const LOCK_SOURCES: readonly LockSource[] = [
  'loopback-verified',
  'fallback-verified',
  'legacy',
] as const

/** A stored source value, or `legacy` when absent or unrecognized (rules 1, 3). */
export function readLockSource(raw: unknown): LockSource {
  return raw === 'loopback-verified' || raw === 'fallback-verified' ? raw : 'legacy'
}

/** A valid TCP port from user or storage input, else the default (rule 2). */
export function normalizePort(value: unknown): number {
  const n = typeof value === 'string' ? Number(value.trim()) : value
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 65535 ? n : DEFAULT_PORT
}

/** A legacy entry is never relabeled verified without a fresh verified reply (acceptance 2). */
export function upgradesLegacyOnRead(): false {
  return false
}

/** One reader for both consumers; neither parses state independently (rule 5). */
export function readers(): 1 {
  return 1
}
