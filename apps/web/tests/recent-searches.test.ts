import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  RECENT_SEARCH_LIMIT,
  clearRecentSearches,
  getRecentSearches,
  rememberSearch,
  saveRecentSearches,
} from '@/lib/recent-searches'

const KEY = 'lh-palette-recent-searches'

/** A minimal localStorage: the module under test only calls get/set/removeItem. */
function fakeStorage(overrides: Partial<Storage> = {}) {
  const data = new Map<string, string>()
  const storage = {
    getItem: (k: string) => (data.has(k) ? (data.get(k) as string) : null),
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    ...overrides,
  } as unknown as Storage
  return { storage, data }
}

describe('recent searches (palette recents on this device)', () => {
  let data: Map<string, string>

  beforeEach(() => {
    const fake = fakeStorage()
    data = fake.data
    vi.stubGlobal('window', { localStorage: fake.storage })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('remembers a query and returns it newest first', () => {
    rememberSearch('photosynthesis')
    expect(rememberSearch('mitosis')).toEqual(['mitosis', 'photosynthesis'])
    expect(getRecentSearches()).toEqual(['mitosis', 'photosynthesis'])
  })

  it('moves a repeated query to the front instead of listing it twice', () => {
    rememberSearch('algebra')
    rememberSearch('geometry')
    expect(rememberSearch('ALGEBRA')).toEqual(['ALGEBRA', 'geometry'])
  })

  it('keeps at most RECENT_SEARCH_LIMIT entries and drops the oldest', () => {
    for (let i = 0; i < RECENT_SEARCH_LIMIT + 3; i++) rememberSearch(`query ${i}`)
    const list = getRecentSearches()
    expect(list).toHaveLength(RECENT_SEARCH_LIMIT)
    expect(list[0]).toBe(`query ${RECENT_SEARCH_LIMIT + 2}`)
    expect(list).not.toContain('query 0')
  })

  it('ignores a query shorter than two trimmed characters', () => {
    rememberSearch('ok')
    expect(rememberSearch(' a ')).toEqual(['ok'])
  })

  it('reads corrupt storage as an empty list instead of throwing', () => {
    data.set(KEY, '{not json')
    expect(getRecentSearches()).toEqual([])
    data.set(KEY, JSON.stringify({ not: 'a list' }))
    expect(getRecentSearches()).toEqual([])
  })

  it('writes at most RECENT_SEARCH_LIMIT entries even when handed more', () => {
    saveRecentSearches(Array.from({ length: 9 }, (_, i) => `entry ${i}`))
    expect(JSON.parse(data.get(KEY) as string)).toHaveLength(RECENT_SEARCH_LIMIT)
  })

  it('clearRecentSearches removes the stored list', () => {
    rememberSearch('to be cleared')
    clearRecentSearches()
    expect(data.has(KEY)).toBe(false)
    expect(getRecentSearches()).toEqual([])
  })

  it('does not throw when storage refuses writes (private mode, quota)', () => {
    const { storage } = fakeStorage({
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    })
    vi.stubGlobal('window', { localStorage: storage })
    expect(() => rememberSearch('still fine')).not.toThrow()
  })

  it('degrades to no recents when there is no window (server render)', () => {
    vi.unstubAllGlobals()
    expect(getRecentSearches()).toEqual([])
    expect(() => saveRecentSearches(['x y'])).not.toThrow()
    expect(() => clearRecentSearches()).not.toThrow()
  })
})
