import { describe, expect, it } from 'vitest'
import {
  cachedReadState,
  isShowingStaleData,
  loadCachedRead,
  readKey,
  staleNotice,
} from '@/lib/offline-reads'
import { MAX_FRESH_AGE_MS, putCachedRead, type ReadStorage } from '@/lib/read-cache'

/**
 * The four states are the whole point: loading, fresh, showing old data because the
 * call failed, and failed with nothing to show. These pin that they stay distinct and
 * that the stale one always carries its age.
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

describe('readKey', () => {
  it('is the bare path without a query', () => {
    expect(readKey('/api/decks')).toBe('/api/decks')
  })

  it('includes the query so two filters do not share an entry', () => {
    expect(readKey('/api/decks', { limit: 5, cursor: undefined })).toBe('/api/decks?limit=5')
  })
})

describe('loadCachedRead', () => {
  it('returns a fresh answer and caches it', async () => {
    const storage = memoryStorage()
    const state = await loadCachedRead<number[]>('/api/decks', undefined, {
      fetch: async () => [1, 2],
      now: () => T0,
      storage,
    })
    expect(state).toEqual({ status: 'fresh', data: [1, 2] })
    expect(
      cachedReadState<number[]>('/api/decks', undefined, { now: () => T0, storage }),
    ).toMatchObject({
      status: 'stale',
      data: [1, 2],
      ageMs: 0,
    })
  })

  it('falls back to old data and keeps the error, rather than reporting success', async () => {
    const storage = memoryStorage()
    putCachedRead('/api/decks', [9], T0, storage)
    const state = await loadCachedRead<number[]>('/api/decks', undefined, {
      fetch: async () => {
        throw new Error('offline')
      },
      now: () => T0 + MAX_FRESH_AGE_MS + 60_000,
      storage,
    })
    expect(state.status).toBe('stale')
    if (state.status !== 'stale') throw new Error('expected stale')
    expect(state.data).toEqual([9])
    expect(state.ageLabel).toBe('6 minutes ago')
    expect(state.error).toBeInstanceOf(Error)
  })

  it('reports a real failure when there is nothing cached', async () => {
    const state = await loadCachedRead<number[]>('/api/decks', undefined, {
      fetch: async () => {
        throw new Error('offline')
      },
      now: () => T0,
      storage: memoryStorage(),
    })
    expect(state.status).toBe('failed')
  })

  it('does not cache a failure', async () => {
    const storage = memoryStorage()
    await loadCachedRead<number[]>('/api/decks', undefined, {
      fetch: async () => {
        throw new Error('offline')
      },
      now: () => T0,
      storage,
    })
    expect(
      cachedReadState<number[]>('/api/decks', undefined, { now: () => T0, storage }).status,
    ).toBe('loading')
  })
})

describe('cachedReadState', () => {
  it('is loading with an empty cache', () => {
    expect(cachedReadState('/api/x', undefined, { storage: memoryStorage() }).status).toBe(
      'loading',
    )
  })

  it('is stale with a populated cache', () => {
    const storage = memoryStorage()
    putCachedRead('/api/x', { a: 1 }, T0, storage)
    expect(
      cachedReadState<{ a: number }>('/api/x', undefined, { now: () => T0 + 1000, storage }),
    ).toMatchObject({
      status: 'stale',
      data: { a: 1 },
      ageMs: 1000,
    })
  })
})

describe('the stale notice', () => {
  it('says how old the data is and that the server was not reached', () => {
    const notice = staleNotice({
      status: 'stale',
      data: null,
      ageMs: 120_000,
      ageLabel: '2 minutes ago',
      error: null,
    })
    expect(notice).toContain('2 minutes ago')
    expect(notice).toContain('The server could not be reached.')
  })

  it('only matches the stale state', () => {
    expect(isShowingStaleData({ status: 'fresh', data: 1 })).toBe(false)
    expect(
      isShowingStaleData({
        status: 'stale',
        data: 1,
        ageMs: 1,
        ageLabel: 'moments ago',
        error: null,
      }),
    ).toBe(true)
  })
})
