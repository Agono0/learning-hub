/**
 * Effective-role cache and invalidation (PRM-102, spec 11).
 *
 * A role change must be visible to the affected principal within 60 seconds,
 * including on an open tab. Two mechanisms do that together:
 *
 * - the server caches the effective role per (workspace, principal, page) for
 *   at most 60 seconds, keyed by the workspace's `access_revision`; a write
 *   that changes a role or a state bumps the revision, which invalidates
 *   every entry for that workspace in one step (rule 2);
 * - the client re-reads its access on window focus and on the server's
 *   invalidation event (rule 3).
 *
 * Removal is the exception the cache must never blur (rule 4): a removed
 * principal is refused on the NEXT request, not after the window, so the
 * caller checks the member row before consulting the cache.
 *
 * Pure: the map lives in the caller's process, this module only decides
 * freshness and what the client should be told.
 */

/** The TTL lives with the cache itself (permissions/cache.ts); the client reads it from here. */
export { ACCESS_CACHE_TTL_MS } from './cache'

/** PRM-102 rule 5: the toast names the new role, in the catalog's key. */
export const DOWNGRADE_TOAST_KEY = 'access.downgrade.toast'

/** A downgrade is any change to a narrower role; equal or wider is not announced. */
export function isDowngrade(
  previousRole: string,
  nextRole: string,
  rank: (role: string) => number,
): boolean {
  // `rank` is wider-is-higher, so a downgrade is a LOWER rank than before.
  return rank(nextRole) < rank(previousRole)
}

/**
 * PRM-102 rule 5: an open editor keeps its local draft and switches to
 * read-only. The client needs both facts, so the server answers with them
 * rather than a bare role string.
 */
export interface AccessAnswer {
  role: string
  revision: number
  /** True when the caller may still write at this scope. */
  canWrite: boolean
  /** True when the local draft must be kept but no longer saved. */
  readOnly: boolean
  /** Set when the answer differs from the role the client last saw. */
  downgradedFrom?: string
}
