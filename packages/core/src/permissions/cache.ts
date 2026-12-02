/**
 * The access cache (spec 11 PRM-102, rules 1 and 2).
 *
 * A role change has to be visible to the affected principal within a minute, including on a tab
 * that is already open. The cheap way to get that is to cache nothing; the workable way is a cache
 * whose entry cannot outlive the fact it describes:
 *
 * - every entry carries the member row's `updated_at` and the workspace's access revision, so a
 *   role write or a workspace-wide change makes the entry stale without anyone having to find it;
 * - the TTL is 60 seconds, so a change that somehow misses both keys still expires;
 * - the cache is per principal and per page, because the effective role is (PRM-005).
 *
 * A removed principal is not a cache question: their member row is gone, so nothing resolves and
 * the next request is refused. This module never decides access; it decides whether a remembered
 * answer may still be used.
 */

/** PRM-102 rule 1: a cached role may be used for at most one minute. */
export const ACCESS_CACHE_TTL_MS = 60_000

export interface AccessCacheKey {
  workspaceId: string
  principalId: string
  /** The page the role is for, or null for the workspace scope. */
  pageId: string | null
}

export interface AccessCacheEntry {
  role: string
  /** The member row's `updated_at` when the role was read (PRM-102 rule 1). */
  memberUpdatedAt: number
  /** The workspace's access revision when the role was read (PRM-102 rule 2). */
  revision: number
  /** Absolute expiry, `readAt + ACCESS_CACHE_TTL_MS`. */
  expiresAt: number
}

/** One key per principal and page: the workspace scope is its own key, never a wildcard. */
export function accessCacheKey(key: AccessCacheKey): string {
  return `${key.workspaceId}|${key.principalId}|${key.pageId ?? '*'}|`
}

/**
 * A usable entry, or null. Three ways to miss: the entry expired, the member row changed, or the
 * workspace revision moved. All three answer null, so the caller re-reads and never has to
 * distinguish them.
 */
export function readAccessCache(
  cache: Map<string, AccessCacheEntry>,
  key: AccessCacheKey,
  current: { now: number; memberUpdatedAt: number; revision: number },
): AccessCacheEntry | null {
  const stored = cache.get(accessCacheKey(key))
  if (!stored) return null
  if (stored.expiresAt <= current.now) {
    cache.delete(accessCacheKey(key))
    return null
  }
  if (stored.memberUpdatedAt !== current.memberUpdatedAt) return null
  if (stored.revision !== current.revision) return null
  return stored
}

/** Remember a role read. `readAt` is passed in so tests and callers share one clock. */
export function writeAccessCache(
  cache: Map<string, AccessCacheEntry>,
  key: AccessCacheKey,
  entry: { role: string; memberUpdatedAt: number; revision: number; readAt: number },
): AccessCacheEntry {
  const stored: AccessCacheEntry = {
    role: entry.role,
    memberUpdatedAt: entry.memberUpdatedAt,
    revision: entry.revision,
    expiresAt: entry.readAt + ACCESS_CACHE_TTL_MS,
  }
  cache.set(accessCacheKey(key), stored)
  return stored
}

/**
 * Rule 2: a write that changes a role bumps the workspace revision, which makes every entry for
 * that workspace stale at once. Returns the next revision to store; the bump itself is the caller's
 * write, because the cache must never be the source of truth for it.
 */
export function nextAccessRevision(current: number): number {
  return current + 1
}

/**
 * Drop every entry for one workspace. Not needed for correctness once the revision has moved, but
 * it keeps a long-lived process from holding entries nobody can use.
 */
export function invalidateWorkspaceAccessCache(
  cache: Map<string, AccessCacheEntry>,
  workspaceId: string,
): number {
  const prefix = `${workspaceId}|`
  let dropped = 0
  for (const key of [...cache.keys()]) {
    if (key.startsWith(prefix)) {
      cache.delete(key)
      dropped++
    }
  }
  return dropped
}
