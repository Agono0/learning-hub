/**
 * Dead end pages (spec 05.17, KNW-313).
 */
import { describe, expect, it } from 'vitest'
import { DEAD_END_MIN_WORDS, findDeadEnds } from '../src/links/dead-ends'
import { findOrphans } from '../src/links/orphans'
import type { DeadEndPageFacts } from '../src/links/dead-ends'

const now = Date.UTC(2026, 11, 2)
const page = (over: Partial<DeadEndPageFacts> & { id: string }): DeadEndPageFacts => ({
  title: over.id.toUpperCase(),
  spaceId: 'w1',
  createdAt: now - 1000,
  wordCount: DEAD_END_MIN_WORDS,
  ...over,
})

describe('findDeadEnds', () => {
  it('lists pages with no outgoing internal link', () => {
    const out = findDeadEnds(
      [page({ id: 'a' }), page({ id: 'b' })],
      { outgoing: ['b'], incomingCount: [] },
      now,
    )
    expect(out.deadEnds.map((d) => d.id)).toEqual(['a'])
  })

  it('does not count external links as outgoing', () => {
    const out = findDeadEnds(
      [page({ id: 'a', externalLinks: 4 })],
      { outgoing: [], incomingCount: [] },
      now,
    )
    expect(out.deadEnds.map((d) => d.id)).toEqual(['a'])
  })

  it('sorts by incoming count, highest first', () => {
    const out = findDeadEnds(
      [page({ id: 'few' }), page({ id: 'many' }), page({ id: 'none' })],
      {
        outgoing: [],
        incomingCount: [
          ['few', 2],
          ['many', 9],
        ],
      },
      now,
    )
    expect(out.deadEnds.map((d) => [d.id, d.incoming])).toEqual([
      ['many', 9],
      ['few', 2],
      ['none', 0],
    ])
  })

  it('exempts stubs, trashed pages and pages the reader cannot open', () => {
    const out = findDeadEnds(
      [
        page({ id: 'stub', wordCount: DEAD_END_MIN_WORDS - 1 }),
        page({ id: 'gone', trashedAt: now }),
        page({ id: 'secret', readable: false }),
      ],
      { outgoing: [], incomingCount: [] },
      now,
    )
    expect(out.deadEnds).toEqual([])
    expect(out.exempt.map((e) => e.reason).sort()).toEqual(['stub', 'trashed', 'unreadable'])
  })

  it('keeps dead ends and orphans as separate lists that can hold the same page', () => {
    const pages = [page({ id: 'both', createdAt: now - 30 * 24 * 60 * 60 * 1000 })]
    const deadEnds = findDeadEnds(pages, { outgoing: [], incomingCount: [] }, now)
    const orphans = findOrphans(pages, { incoming: [], outgoing: [] }, now)
    expect(deadEnds.deadEnds.map((d) => d.id)).toEqual(['both'])
    expect(orphans.orphans.map((o) => o.id)).toEqual(['both'])
  })
})
