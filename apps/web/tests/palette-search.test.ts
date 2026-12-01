/**
 * @file apps/web/tests/palette-search.test.ts
 * @description The palette query the server sees, and what a screen reader hears back (16.84).
 *
 * A palette query travels in a URL, so an unbounded paste reaches access logs and the search
 * endpoint; and the result count was only ever visible, never audible. These tests pin the cut,
 * the notice that admits it, the outcome wording, and the 120 character cap on stored recents.
 */

import { describe, expect, it } from 'vitest'
import {
  cutSearchQuery,
  searchOutcomeText,
  SEARCH_QUERY_MAX,
  truncationNotice,
} from '../src/lib/palette-search'
import {
  pushRecentSearch,
  RECENT_SEARCH_LIMIT,
  RECENT_SEARCH_QUERY_MAX,
} from '../src/lib/recent-searches'

describe('the query is cut before it leaves the browser', () => {
  it('leaves a short query alone', () => {
    expect(cutSearchQuery('  spaced cells ')).toEqual({ query: 'spaced cells', truncated: false })
  })

  it('cuts a 250 character query to 200 and says so', () => {
    const long = 'a'.repeat(250)
    const cut = cutSearchQuery(long)
    expect(cut.query).toHaveLength(SEARCH_QUERY_MAX)
    expect(cut.truncated).toBe(true)
    expect(truncationNotice(cut.truncated)).toBe('Search uses the first 200 characters.')
  })

  it('does not split a character in half', () => {
    // An emoji outside the BMP is two UTF-16 units; a cut on units would leave half of it.
    const cut = cutSearchQuery('🧠'.repeat(5), 3)
    expect(cut.query).toBe('🧠🧠🧠')
    expect(Array.from(cut.query)).toHaveLength(3)
  })

  it('counts Arabic characters as characters, not bytes', () => {
    const arabic = 'مذاكرة'.repeat(40) // 240 characters
    const cut = cutSearchQuery(arabic)
    expect(Array.from(cut.query)).toHaveLength(SEARCH_QUERY_MAX)
    expect(cut.truncated).toBe(true)
  })

  it('trims before cutting, so padding cannot eat the query', () => {
    const cut = cutSearchQuery(`${' '.repeat(50)}${'b'.repeat(10)}`, 10)
    expect(cut).toEqual({ query: 'b'.repeat(10), truncated: false })
  })

  it('has no notice when nothing was cut', () => {
    expect(truncationNotice(false)).toBeNull()
  })
})

describe('the outcome is said out loud', () => {
  it('counts results in words a person would use', () => {
    expect(searchOutcomeText(0)).toBe('No results.')
    expect(searchOutcomeText(1)).toBe('1 result.')
    expect(searchOutcomeText(7)).toBe('7 results.')
  })

  it('says a failure is a failure, not an empty result', () => {
    expect(searchOutcomeText(null)).toBe('Search is unavailable right now.')
    expect(searchOutcomeText(null)).not.toContain('No results')
  })
})

describe('a stored recent is one line, not an archive', () => {
  it('cuts a pasted paragraph to 120 characters', () => {
    const stored = pushRecentSearch([], 'x'.repeat(2000))
    expect(stored).toHaveLength(1)
    expect(Array.from(stored[0]!)).toHaveLength(RECENT_SEARCH_QUERY_MAX)
  })

  it('keeps the cap and the dedupe working together', () => {
    const long = 'y'.repeat(300)
    const list = pushRecentSearch([long], `${long} `)
    expect(list).toHaveLength(1)
  })

  it('still caps the list at five', () => {
    let list: string[] = []
    for (const q of ['aa', 'bb', 'cc', 'dd', 'ee', 'ff']) list = pushRecentSearch(list, q)
    expect(list).toHaveLength(RECENT_SEARCH_LIMIT)
    expect(list[0]).toBe('ff')
  })
})
