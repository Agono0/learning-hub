import { describe, expect, it } from 'vitest'
import {
  cachedPlaceholder,
  mirrorQueryResults,
  queryCacheKey,
  type CacheEvent,
} from '@/lib/query-cache-persist'
import { MAX_FRESH_AGE_MS, getCachedRead, putCachedRead, type ReadStorage } from '@/lib/read-cache'

/**
 * The mirror exists so a reload on a dead network can show the last answer. What has to
 * stay true: only successful results are stored (a failure must never come back as data),
 * the key is stable across renders, and the value comes back with its age attached.
 */
function memoryStorage(): ReadStorage {
  const map = new Map<string, string>()
  return {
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

function fakeCache() {
  let listener: ((event: CacheEvent) => void) | null = null
  return {
    cache: {
      subscribe: (fn: (event: CacheEvent) => void) => {
        listener = fn
        return () => {
          listener = null
        }
      },
    },
    emit: (event: CacheEvent) => listener?.(event),
    subscribed: () => listener !== null,
  }
}

describe('queryCacheKey', () => {
  it('is stable for the same key', () => {
    expect(queryCacheKey(['decks', 1])).toBe(queryCacheKey(['decks', 1]))
  })

  it('differs for different keys', () => {
    expect(queryCacheKey(['decks', 1])).not.toBe(queryCacheKey(['decks', 2]))
  })

  it('accepts a string key', () => {
    expect(queryCacheKey('palaces-for-3d')).toBe('rq:palaces-for-3d')
  })
})

describe('mirrorQueryResults', () => {
  it('stores a successful result', () => {
    const storage = memoryStorage()
    const { cache, emit } = fakeCache()
    mirrorQueryResults(cache, { now: () => T0, storage })
    emit({
      type: 'updated',
      action: { type: 'success' },
      query: { queryKey: ['decks'], state: { data: [1, 2], status: 'success' } },
    })
    expect(getCachedRead(queryCacheKey(['decks']), T0, storage)?.body).toEqual([1, 2])
  })

  it('never stores a failure, so an error cannot come back as data', () => {
    const storage = memoryStorage()
    const { cache, emit } = fakeCache()
    mirrorQueryResults(cache, { now: () => T0, storage })
    emit({
      type: 'updated',
      action: { type: 'error' },
      query: { queryKey: ['decks'], state: { data: undefined, status: 'error' } },
    })
    expect(getCachedRead(queryCacheKey(['decks']), T0, storage)).toBeNull()
  })

  it('ignores a success with no data', () => {
    const storage = memoryStorage()
    const { cache, emit } = fakeCache()
    mirrorQueryResults(cache, { now: () => T0, storage })
    emit({
      type: 'updated',
      action: { type: 'success' },
      query: { queryKey: ['decks'], state: { data: undefined, status: 'success' } },
    })
    expect(getCachedRead(queryCacheKey(['decks']), T0, storage)).toBeNull()
  })

  it('ignores anything that is not an update', () => {
    const storage = memoryStorage()
    const { cache, emit } = fakeCache()
    mirrorQueryResults(cache, { now: () => T0, storage })
    emit({ type: 'added', query: { queryKey: ['decks'], state: { data: [1], status: 'success' } } })
    expect(getCachedRead(queryCacheKey(['decks']), T0, storage)).toBeNull()
  })

  it('stops mirroring once unsubscribed', () => {
    const storage = memoryStorage()
    const { cache, emit, subscribed } = fakeCache()
    const stop = mirrorQueryResults(cache, { now: () => T0, storage })
    stop()
    expect(subscribed()).toBe(false)
    emit({
      type: 'updated',
      query: { queryKey: ['decks'], state: { data: [1], status: 'success' } },
    })
    expect(getCachedRead(queryCacheKey(['decks']), T0, storage)).toBeNull()
  })
})

describe('cachedPlaceholder', () => {
  it('is undefined with nothing cached', () => {
    expect(cachedPlaceholder(['decks'], { storage: memoryStorage() })).toBeUndefined()
  })

  it('returns the mirrored value with its age', () => {
    const storage = memoryStorage()
    putCachedRead(queryCacheKey(['decks']), [7], T0, storage)
    const placeholder = cachedPlaceholder<number[]>(['decks'], { now: () => T0 + 120_000, storage })
    expect(placeholder).toMatchObject({ data: [7], ageMs: 120_000, ageLabel: '2 minutes ago' })
  })

  it('reports an old value as old rather than as fresh', () => {
    const storage = memoryStorage()
    putCachedRead(queryCacheKey(['decks']), [7], T0, storage)
    const placeholder = cachedPlaceholder<number[]>(['decks'], {
      now: () => T0 + MAX_FRESH_AGE_MS + 1,
      storage,
    })
    expect(placeholder?.ageMs).toBeGreaterThan(MAX_FRESH_AGE_MS)
  })
})
