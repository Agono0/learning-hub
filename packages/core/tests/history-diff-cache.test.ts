/** HIS-025 rule 6: a version pair is cached for ten minutes and dropped when the page changes. */
import { describe, expect, it } from 'vitest'
import {
  DIFF_CACHE_MAX_ENTRIES,
  DIFF_CACHE_TTL_MS,
  DiffCache,
  diffCacheKey,
} from '../src/history/index'

function clocked(start = 1_000) {
  let now = start
  const cache = new DiffCache<number>({ now: () => now })
  return { cache, advance: (ms: number) => (now += ms) }
}

describe('DiffCache', () => {
  it('keys a pair by page and both versions', () => {
    expect(diffCacheKey({ pageId: 'p1', from: 1, to: 2 })).toBe('p1:1:2')
    expect(diffCacheKey({ pageId: 'p1', from: 1, to: 3 })).not.toBe(
      diffCacheKey({ pageId: 'p1', from: 1, to: 2 }),
    )
  })

  it('answers inside ten minutes and forgets the entry at the boundary', () => {
    const { cache, advance } = clocked()
    cache.set('p1:1:2', 7)
    expect(cache.get('p1:1:2')).toBe(7)
    advance(DIFF_CACHE_TTL_MS - 1)
    expect(cache.get('p1:1:2')).toBe(7)
    advance(1)
    expect(cache.get('p1:1:2')).toBeUndefined()
    expect(cache.size).toBe(0)
  })

  it('drops every pair for one page and leaves the others alone', () => {
    const { cache } = clocked()
    cache.set('p1:1:2', 1)
    cache.set('p1:1:3', 2)
    cache.set('p2:1:2', 3)
    cache.dropPage('p1')
    expect(cache.get('p1:1:2')).toBeUndefined()
    expect(cache.get('p1:1:3')).toBeUndefined()
    expect(cache.get('p2:1:2')).toBe(3)
  })

  it('keeps the newest entries when it is full', () => {
    const { cache } = clocked()
    for (let i = 0; i <= DIFF_CACHE_MAX_ENTRIES; i++) cache.set(`p:${i}:${i + 1}`, i)
    expect(cache.size).toBe(DIFF_CACHE_MAX_ENTRIES)
    expect(cache.get('p:0:1')).toBeUndefined()
    expect(cache.get(`p:${DIFF_CACHE_MAX_ENTRIES}:${DIFF_CACHE_MAX_ENTRIES + 1}`)).toBe(
      DIFF_CACHE_MAX_ENTRIES,
    )
  })

  it('clear empties it', () => {
    const { cache } = clocked()
    cache.set('p1:1:2', 1)
    cache.clear()
    expect(cache.size).toBe(0)
  })
})
