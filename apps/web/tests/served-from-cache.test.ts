/**
 * The served-from-cache fact (ODN-008): the worker stamps a stored copy with `x-lh-cached-at`, the
 * transport reads that header off every GET, and the app shell turns the fact into the one notice
 * sentence. These tests drive the store directly, so the three rules that live in its shape - a
 * fresh answer clears the fact, a fact expires, a broken stamp is not a fact - are checked without a
 * worker, a network or a render.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CACHED_AT_HEADER,
  SERVED_FROM_CACHE_MAX_AGE_MS,
  cachedAtFromHeaders,
  clearServedFromCache,
  isServedFromCacheExpired,
  noteResponseHeaders,
  noteServedFromCache,
  servedFromCacheNow,
  servedFromCacheSnapshot,
  subscribeServedFromCache,
} from '@/lib/served-from-cache'

const T0 = 1_800_000_000_000

afterEach(() => {
  clearServedFromCache()
  vi.restoreAllMocks()
})

describe('cachedAtFromHeaders', () => {
  it('reads the stamp the worker writes on a stored copy', () => {
    expect(cachedAtFromHeaders({ [CACHED_AT_HEADER]: String(T0) })).toBe(T0)
    const headers = new Headers()
    headers.set(CACHED_AT_HEADER, String(T0))
    expect(cachedAtFromHeaders(headers)).toBe(T0)
  })

  it('treats a missing, empty or broken stamp as a live answer', () => {
    expect(cachedAtFromHeaders(undefined)).toBeNull()
    expect(cachedAtFromHeaders({})).toBeNull()
    expect(cachedAtFromHeaders({ [CACHED_AT_HEADER]: '' })).toBeNull()
    expect(cachedAtFromHeaders({ [CACHED_AT_HEADER]: 'not-a-number' })).toBeNull()
    expect(cachedAtFromHeaders({ [CACHED_AT_HEADER]: '0' })).toBeNull()
    expect(cachedAtFromHeaders({ [CACHED_AT_HEADER]: '-5' })).toBeNull()
  })
})

describe('the published fact', () => {
  it('says how old the copy is, measured from the stamp', () => {
    noteServedFromCache('/api/tasks', T0 - 120_000, T0)
    const fact = servedFromCacheNow(T0)
    expect(fact).toEqual({ path: '/api/tasks', cachedAtMs: T0 - 120_000, ageMs: 120_000 })
  })

  it('is cleared by a live answer for the same path', () => {
    noteResponseHeaders('/api/tasks', { [CACHED_AT_HEADER]: String(T0 - 1_000) }, T0)
    expect(servedFromCacheSnapshot()).not.toBeNull()
    noteResponseHeaders('/api/tasks', {}, T0)
    expect(servedFromCacheSnapshot()).toBeNull()
  })

  it('survives a live answer for a different path, because that copy is still on screen', () => {
    noteResponseHeaders('/api/tasks', { [CACHED_AT_HEADER]: String(T0 - 1_000) }, T0)
    noteResponseHeaders('/api/me', {}, T0)
    expect(servedFromCacheSnapshot()?.path).toBe('/api/tasks')
  })

  it('expires rather than becoming wallpaper', () => {
    noteServedFromCache('/api/tasks', T0, T0)
    expect(isServedFromCacheExpired({ path: '/api/tasks', cachedAtMs: T0, ageMs: 0 }, T0 + 1)).toBe(
      false,
    )
    const late = T0 + SERVED_FROM_CACHE_MAX_AGE_MS + 1
    expect(isServedFromCacheExpired({ path: '/api/tasks', cachedAtMs: T0, ageMs: 0 }, late)).toBe(
      true,
    )
    expect(servedFromCacheNow(late)).toBeNull()
  })

  it('notifies subscribers once per change, not once per response', () => {
    const listener = vi.fn()
    const stop = subscribeServedFromCache(listener)
    noteServedFromCache('/api/tasks', T0 - 1_000, T0)
    noteServedFromCache('/api/tasks', T0 - 1_000, T0)
    expect(listener).toHaveBeenCalledTimes(1)
    noteServedFromCache('/api/tasks', T0 - 2_000, T0)
    expect(listener).toHaveBeenCalledTimes(2)
    clearServedFromCache()
    expect(listener).toHaveBeenCalledTimes(3)
    stop()
    noteServedFromCache('/api/me', T0, T0)
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('hands the same object to the store snapshot, so React does not loop', () => {
    noteServedFromCache('/api/tasks', T0 - 1_000, T0)
    expect(servedFromCacheSnapshot()).toBe(servedFromCacheSnapshot())
  })
})
