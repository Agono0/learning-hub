/**
 * The access cache (spec 11 PRM-102): a remembered role is usable for at most a minute, and never
 * after the member row or the workspace revision has moved.
 */
import { describe, expect, it } from 'vitest'
import {
  ACCESS_CACHE_TTL_MS,
  accessCacheKey,
  invalidateWorkspaceAccessCache,
  nextAccessRevision,
  readAccessCache,
  writeAccessCache,
  type AccessCacheEntry,
} from '../src/permissions/cache'

const key = { workspaceId: 'ws1', principalId: 'p1', pageId: 'page1' }
const fresh = { now: 1_000, memberUpdatedAt: 10, revision: 3 }

describe('access cache keys (PRM-102 rule 1)', () => {
  it('keys the workspace scope separately from any page', () => {
    expect(accessCacheKey({ ...key, pageId: null })).toBe('ws1|p1|*|')
    expect(accessCacheKey(key)).toBe('ws1|p1|page1|')
  })

  it('keeps a minute as the ceiling', () => {
    expect(ACCESS_CACHE_TTL_MS).toBe(60_000)
  })
})

describe('reading a cached role', () => {
  it('answers the entry while nothing has moved', () => {
    const cache = new Map<string, AccessCacheEntry>()
    writeAccessCache(cache, key, { role: 'editor', ...fresh, readAt: 1_000 })
    expect(readAccessCache(cache, key, fresh)?.role).toBe('editor')
  })

  it('expires at the minute, not after it', () => {
    const cache = new Map<string, AccessCacheEntry>()
    writeAccessCache(cache, key, { role: 'editor', ...fresh, readAt: 1_000 })
    expect(
      readAccessCache(cache, key, { ...fresh, now: 1_000 + ACCESS_CACHE_TTL_MS - 1 })?.role,
    ).toBe('editor')
    expect(readAccessCache(cache, key, { ...fresh, now: 1_000 + ACCESS_CACHE_TTL_MS })).toBeNull()
  })

  it('misses when the member row changed, without waiting for the minute', () => {
    const cache = new Map<string, AccessCacheEntry>()
    writeAccessCache(cache, key, { role: 'editor', ...fresh, readAt: 1_000 })
    expect(readAccessCache(cache, key, { ...fresh, memberUpdatedAt: 11 })).toBeNull()
  })

  it('misses when the workspace revision moved', () => {
    const cache = new Map<string, AccessCacheEntry>()
    writeAccessCache(cache, key, { role: 'editor', ...fresh, readAt: 1_000 })
    expect(readAccessCache(cache, key, { ...fresh, revision: 4 })).toBeNull()
  })

  it('answers null for a principal that was never cached', () => {
    expect(readAccessCache(new Map(), key, fresh)).toBeNull()
  })
})

describe('invalidating a workspace', () => {
  it('bumps the revision by one, so every entry for the workspace goes stale', () => {
    expect(nextAccessRevision(3)).toBe(4)
    const cache = new Map<string, AccessCacheEntry>()
    writeAccessCache(cache, key, { role: 'editor', ...fresh, readAt: 1_000 })
    expect(
      readAccessCache(cache, key, { ...fresh, revision: nextAccessRevision(fresh.revision) }),
    ).toBeNull()
  })

  it('drops only the entries of the workspace it is given', () => {
    const cache = new Map<string, AccessCacheEntry>()
    writeAccessCache(cache, key, { role: 'editor', ...fresh, readAt: 1_000 })
    writeAccessCache(
      cache,
      { workspaceId: 'ws2', principalId: 'p1', pageId: null },
      { role: 'viewer', ...fresh, readAt: 1_000 },
    )
    expect(invalidateWorkspaceAccessCache(cache, 'ws1')).toBe(1)
    expect([...cache.keys()]).toEqual(['ws2|p1|*|'])
  })
})
