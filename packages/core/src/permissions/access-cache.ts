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

/** PRM-102 acceptance: the TTL is 60 seconds or less. */
export const ACCESS_CACHE_TTL_MS = 60_000

export interface CachedRole {
  role: string
  /** The workspace revision the role was read at. */
  revision: number
  /** The member row's `updated_at`-equivalent: the role write that produced it. */
  writtenAt: string
  /** When the read happened, epoch ms. */
  readAt: number
}

/** One cache key per principal per page; `pageId` is null for the workspace scope. */
export function accessCacheKey(
  workspaceId: string,
  principalId: string,
  pageId: string | null,
): string {
  return [workspaceId, principalId, pageId ?? '*'].join('|')
}

/**
 * Whether a cached role may still be used. A revision mismatch is a miss even
 * inside the TTL: the revision is the authoritative signal, the TTL only
 * bounds how long a stale-but-unchanged answer is reused.
 */
export function isCacheFresh(entry: CachedRole, now: number, revision: number): boolean {
  if (entry.revision !== revision) return false
  return now - entry.readAt < ACCESS_CACHE_TTL_MS
}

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
