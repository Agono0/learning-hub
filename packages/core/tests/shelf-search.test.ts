import { describe, expect, it } from 'vitest'
import { SHELF_SEARCH_LIMIT, searchShelf } from '../src/shelf/search'
import type { ShelfDoc } from '../src/shelf/search'

const doc = (
  id: number,
  title: string,
  author: string | null,
  tags: string[] = [],
  updatedAt = '2026-01-01',
): ShelfDoc => ({ id, title, author, tags, updatedAt })

const shelf: ShelfDoc[] = [
  doc(1, 'عربي بسيط', 'أحمد', ['لغة'], '2026-01-02'),
  doc(2, 'Reading slowly', 'Jose', ['method'], '2026-01-03'),
  doc(3, 'Slow reading practice', 'Jose', ['method'], '2026-01-01'),
  doc(4, 'Something else', 'Mona', ['ethics'], '2026-01-04'),
]

describe('shelf search (SHL-007)', () => {
  it('folds_case_and_diacritics', () => {
    expect(searchShelf([doc(1, 'عربي', null)], 'عَرَبي').map((h) => h.id)).toEqual([1])
    expect(searchShelf([doc(1, 'José', null)], 'jose').map((h) => h.id)).toEqual([1])
  })

  it('alef_variants_match', () => {
    expect(searchShelf([doc(1, 'احمد', null)], 'أحمد').map((h) => h.id)).toEqual([1])
    expect(searchShelf([doc(1, 'أحمد', null)], 'احمد').map((h) => h.id)).toEqual([1])
  })

  it('ta_marbuta_matches_ha', () => {
    expect(searchShelf([doc(1, 'قراءة', null)], 'قراءه').map((h) => h.id)).toEqual([1])
  })

  it('title_prefix_beats_substring', () => {
    const hits = searchShelf(shelf, 'slow')
    expect(hits.map((h) => h.matchField)).toEqual(['titlePrefix', 'titleSubstring'])
    expect(hits.map((h) => h.id)).toEqual([3, 2])
  })

  it('author_after_title', () => {
    expect(searchShelf(shelf, 'mona')).toEqual([{ id: 4, rank: 60, matchField: 'author' }])
  })

  it('tie_breaks_updatedAt_then_id', () => {
    const same = [
      doc(9, 'Same title', null, [], '2026-01-01'),
      doc(3, 'Same title', null, [], '2026-02-01'),
    ]
    expect(searchShelf(same, 'same').map((h) => h.id)).toEqual([3, 9])
  })

  it('empty_query_returns_nothing_from_search_but_ui_shows_shelf', () => {
    expect(searchShelf(shelf, '   ')).toEqual([])
  })

  it('limit_50', () => {
    const many = Array.from({ length: SHELF_SEARCH_LIMIT + 10 }, (_, i) =>
      doc(i, `Title ${i}`, null),
    )
    expect(searchShelf(many, 'title')).toHaveLength(SHELF_SEARCH_LIMIT)
  })

  it('never rewrites the stored title', () => {
    const original = [doc(1, 'أحمد', null)]
    searchShelf(original, 'احمد')
    expect(original[0]!.title).toBe('أحمد')
  })
})
