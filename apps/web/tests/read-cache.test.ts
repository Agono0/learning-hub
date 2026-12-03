import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_CACHE_AGE_MS,
  MAX_CACHED_READS,
  MAX_FRESH_AGE_MS,
  cachedReadCount,
  cachedReads,
  clearReadCache,
  describeCacheAge,
  dropCachedRead,
  getCachedRead,
  putCachedRead,
  readThrough,
  type ReadStorage,
} from '@/lib/read-cache'

/**
 * A cached answer must never look like a fresh one. These pin the two limits that keep
 * that true (stale, then gone), the fallback that only swallows an error when it has
 * something to show, and the bounded size.
 */
function memoryStorage(): ReadStorage & { map: Map<string, string> } {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

const T0 = 1_700_000_000_000

afterEach(() => {
  vi.useRealTimers()
})

describe('put and get', () => {
  it('round-trips a value', () => {
    const storage = memoryStorage()
    putCachedRead('/api/decks', { items: [1, 2] }, T0, storage)
    expect(getCachedRead('/api/decks', T0 + 1000, storage)).toMatchObject({
      body: { items: [1, 2] },
      stale: false,
    })
  })

  it('reports a miss as null, not as an empty value', () => {
    expect(getCachedRead('/api/nope', T0, memoryStorage())).toBeNull()
  })

  it('marks an entry stale past the fresh window but still returns it', () => {
    const storage = memoryStorage()
    putCachedRead('/api/decks', [], T0, storage)
    const lookup = getCachedRead('/api/decks', T0 + MAX_FRESH_AGE_MS + 1, storage)
    expect(lookup?.stale).toBe(true)
  })

  it('refuses an entry past the hard age, because a day-old list is a wrong answer', () => {
    const storage = memoryStorage()
    putCachedRead('/api/decks', [], T0, storage)
    expect(getCachedRead('/api/decks', T0 + MAX_CACHE_AGE_MS + 1, storage)).toBeNull()
  })

  it('replaces the entry for the same path instead of duplicating it', () => {
    const storage = memoryStorage()
    putCachedRead('/api/decks', [1], T0, storage)
    putCachedRead('/api/decks', [2], T0 + 10, storage)
    expect(getCachedRead('/api/decks', T0 + 20, storage)?.body).toEqual([2])
    expect(cachedReadCount(T0 + 20, storage)).toBe(1)
  })

  it('keeps the newest entries when the cache is full', () => {
    const storage = memoryStorage()
    for (let i = 0; i < MAX_CACHED_READS + 3; i++) putCachedRead(`/api/${i}`, i, T0 + i, storage)
    expect(cachedReadCount(T0 + MAX_CACHED_READS + 3, storage)).toBe(MAX_CACHED_READS)
    expect(getCachedRead('/api/0', T0 + MAX_CACHED_READS + 3, storage)).toBeNull()
    expect(
      getCachedRead(`/api/${MAX_CACHED_READS + 2}`, T0 + MAX_CACHED_READS + 3, storage),
    ).not.toBeNull()
  })

  it('survives corrupt storage instead of throwing on every read', () => {
    const storage = memoryStorage()
    storage.setItem('lh.read-cache.v1', 'not json')
    expect(getCachedRead('/api/decks', T0, storage)).toBeNull()
    putCachedRead('/api/decks', [1], T0, storage)
    expect(getCachedRead('/api/decks', T0, storage)?.body).toEqual([1])
  })
})

describe('dropping', () => {
  it('drops one path', () => {
    const storage = memoryStorage()
    putCachedRead('/api/a', 1, T0, storage)
    putCachedRead('/api/b', 2, T0, storage)
    dropCachedRead('/api/a', storage)
    expect(getCachedRead('/api/a', T0, storage)).toBeNull()
    expect(getCachedRead('/api/b', T0, storage)).not.toBeNull()
  })

  it('clears everything', () => {
    const storage = memoryStorage()
    putCachedRead('/api/a', 1, T0, storage)
    clearReadCache(storage)
    expect(cachedReadCount(T0, storage)).toBe(0)
  })

  it('does nothing without storage', () => {
    expect(() => clearReadCache(null)).not.toThrow()
    expect(getCachedRead('/api/a', T0, null)).toBeNull()
  })
})

describe('readThrough', () => {
  it('returns a fresh value and caches it', async () => {
    const storage = memoryStorage()
    const result = await readThrough('/api/decks', async () => [1, 2], { now: () => T0, storage })
    expect(result).toEqual({ value: [1, 2], stale: false, ageMs: 0 })
    expect(getCachedRead('/api/decks', T0, storage)?.body).toEqual([1, 2])
  })

  it('falls back to the cache when the call fails, and says it is stale', async () => {
    const storage = memoryStorage()
    putCachedRead('/api/decks', [1], T0, storage)
    const result = await readThrough(
      '/api/decks',
      async () => {
        throw new Error('offline')
      },
      { now: () => T0 + MAX_FRESH_AGE_MS + 5, storage },
    )
    expect(result.value).toEqual([1])
    expect(result.stale).toBe(true)
    expect(result.ageMs).toBeGreaterThan(MAX_FRESH_AGE_MS)
  })

  it('rethrows when there is nothing cached to show', async () => {
    await expect(
      readThrough(
        '/api/decks',
        async () => {
          throw new Error('offline')
        },
        { now: () => T0, storage: memoryStorage() },
      ),
    ).rejects.toThrow('offline')
  })
})

describe('describeCacheAge', () => {
  it('describes minutes, hours and days', () => {
    expect(describeCacheAge(5_000)).toBe('moments ago')
    expect(describeCacheAge(60_000)).toBe('a minute ago')
    expect(describeCacheAge(3 * 60_000)).toBe('3 minutes ago')
    expect(describeCacheAge(90 * 60_000)).toBe('an hour ago')
    expect(describeCacheAge(5 * 3_600_000)).toBe('5 hours ago')
    expect(describeCacheAge(26 * 3_600_000)).toBe('a day ago')
    expect(describeCacheAge(72 * 3_600_000)).toBe('3 days ago')
  })
})

describe('cachedReads', () => {
  it('lists entries oldest first with ages and staleness', () => {
    const storage = memoryStorage()
    putCachedRead('/api/a', 1, T0, storage)
    putCachedRead('/api/b', 2, T0 + MAX_FRESH_AGE_MS + 1000, storage)
    const rows = cachedReads(T0 + MAX_FRESH_AGE_MS + 2000, storage)
    expect(rows.map((r) => r.path)).toEqual(['/api/a', '/api/b'])
    expect(rows[0]).toMatchObject({ stale: true })
    expect(rows[1]).toMatchObject({ stale: false })
    expect(rows[0]?.ageMs).toBeGreaterThan(rows[1]!.ageMs)
  })

  it('never returns the stored body, only its age', () => {
    const storage = memoryStorage()
    putCachedRead('/api/a', { secret: 'x' }, T0, storage)
    const rows = cachedReads(T0 + 1000, storage)
    expect(Object.keys(rows[0]!).sort()).toEqual(['ageMs', 'path', 'stale'])
  })

  it('is empty when nothing is cached', () => {
    expect(cachedReads(T0, memoryStorage())).toEqual([])
  })
})
