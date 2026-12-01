/**
 * @file packages/core/tests/search.test.ts
 * @description Search announcements over a long list (LDG-003).
 */

import { describe, expect, it } from 'vitest'
import { SEARCH_ANNOUNCE_DELAY_MS, searchAnnouncement, shouldAnnounce } from '../src/large/search'

describe('searchAnnouncement', () => {
  it('says nothing while the reader is still typing', () => {
    expect(searchAnnouncement({ query: 'ab', count: 3, quietMs: 100 })).toBeNull()
    expect(
      searchAnnouncement({ query: 'ab', count: 3, quietMs: SEARCH_ANNOUNCE_DELAY_MS - 1 }),
    ).toBeNull()
  })

  it('announces the count once the typing pauses', () => {
    expect(
      searchAnnouncement({ query: 'ab', count: 3, quietMs: SEARCH_ANNOUNCE_DELAY_MS }),
    ).toEqual({
      key: 'a16.large.resultCount',
      params: { count: 3, query: 'ab' },
    })
  })

  it('has a plain sentence for no results', () => {
    expect(searchAnnouncement({ query: 'zzz', count: 0, quietMs: 900 })).toEqual({
      key: 'a16.large.noResults',
      params: { query: 'zzz' },
    })
  })

  it('announces nothing for a cleared box', () => {
    expect(searchAnnouncement({ query: '   ', count: 0, quietMs: 900 })).toBeNull()
  })

  it('trims the query it repeats', () => {
    expect(searchAnnouncement({ query: '  ab  ', count: 1, quietMs: 900 })?.params.query).toBe('ab')
  })
})

describe('shouldAnnounce', () => {
  it('does not repeat the same count twice', () => {
    const first = { key: 'a16.large.resultCount', params: { count: 3, query: 'ab' } }
    expect(shouldAnnounce(first, first)).toBe(false)
    expect(shouldAnnounce(null, first)).toBe(true)
  })

  it('replaces a queued count with the newer one', () => {
    const older = { key: 'a16.large.resultCount', params: { count: 3, query: 'ab' } }
    const newer = { key: 'a16.large.resultCount', params: { count: 4, query: 'abc' } }
    expect(shouldAnnounce(older, newer)).toBe(true)
  })

  it('announces nothing when there is nothing to say', () => {
    expect(shouldAnnounce(null, null)).toBe(false)
  })
})
