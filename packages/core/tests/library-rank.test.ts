import { describe, expect, it } from 'vitest'
import { LIBRARY_SCORE, rankLibraryTitles } from '../src/reading/book-search'

describe('ranking the library', () => {
  const titles = [
    { id: 1, title: 'A history of fractions', priority: 50 },
    { id: 2, title: 'Fractions', priority: 10 },
    { id: 3, title: 'Fractions and decimals', priority: 90 },
    { id: 4, title: 'Prefractions', priority: 99 },
    { id: 5, title: 'Decimals, a short fractions primer', priority: 20 },
    { id: 6, title: 'Plane geometry', priority: 99 },
  ]
  it('orders exact, then prefix, then word start, then the middle of a word', () => {
    expect(rankLibraryTitles(titles, 'fractions').map((r) => r.id)).toEqual([2, 3, 1, 5, 4])
  })
  it('breaks ties by priority, so equal matches keep the queue order', () => {
    const tied = [
      { id: 7, title: 'Algebra one', priority: 5 },
      { id: 8, title: 'Algebra two', priority: 70 },
    ]
    expect(rankLibraryTitles(tied, 'algebra').map((r) => r.id)).toEqual([8, 7])
  })
  it('matches several words in any order, and ranks the phrase itself above them', () => {
    const rows = [
      { id: 1, title: 'primer on decimals and fractions', priority: 1 },
      { id: 2, title: 'fractions and decimals', priority: 1 },
    ]
    expect(rankLibraryTitles(rows, 'fractions decimals')).toHaveLength(2)
    expect(rankLibraryTitles(rows, 'fractions and')[0]).toEqual({
      id: 2,
      score: LIBRARY_SCORE.prefix,
    })
  })
  it('lists a source once, with its best score', () => {
    const twice = [...titles, { id: 2, title: 'Fractions again', priority: 10 }]
    const ranked = rankLibraryTitles(twice, 'fractions')
    expect(ranked.filter((r) => r.id === 2)).toHaveLength(1)
    expect(ranked[0]).toEqual({ id: 2, score: LIBRARY_SCORE.exact })
  })
  it('finds a vocalized Arabic title from the bare word', () => {
    expect(rankLibraryTitles([{ id: 9, title: 'الكُسُورُ العَشْرِيَّة', priority: 1 }], 'الكسور')).toEqual([
      { id: 9, score: LIBRARY_SCORE.prefix },
    ])
  })
  it('returns nothing for a blank query and for a query that matches nothing', () => {
    expect(rankLibraryTitles(titles, '')).toEqual([])
    expect(rankLibraryTitles(titles, '   ')).toEqual([])
    expect(rankLibraryTitles(titles, 'zebra')).toEqual([])
    expect(rankLibraryTitles([], 'fractions')).toEqual([])
  })
})
