import { describe, expect, it } from 'vitest'
import {
  ANNOTATION_FILTER_NAMES,
  EMPTY_ANNOTATION_FILTER,
  applyAnnotationFilter,
  availableFilters,
  explainEmpty,
  filterChips,
  localDay,
  matchesAnnotation,
  parseFilterQuery,
  type AnnotationRow,
} from '../src/reading/annotation-filters'

const CAIRO = { timeZone: 'Africa/Cairo' }

const rows: AnnotationRow[] = [
  {
    id: 'a',
    text: 'first quote',
    note: 'my note',
    triaged: 1,
    cardId: 'card-1',
    createdAt: '2026-12-04T22:30:00.000Z',
  },
  {
    id: 'b',
    text: 'second quote',
    note: null,
    triaged: 0,
    cardId: null,
    createdAt: '2026-11-20T09:00:00.000Z',
  },
  {
    id: 'c',
    text: 'third quote',
    note: '  ',
    triaged: 2,
    cardId: null,
    createdAt: '2026-12-05T09:00:00.000Z',
  },
]

describe('annotation filters (ARV-002)', () => {
  it('kept and has card shows only rows with state 1 and a card', () => {
    const result = applyAnnotationFilter(
      rows,
      { ...EMPTY_ANNOTATION_FILTER, states: ['kept'], hasCard: true },
      CAIRO,
    )
    expect(result.rows.map((r) => r.id)).toEqual(['a'])
    expect(result.matched).toBe(1)
    expect(result.total).toBe(3)
  })

  it('has note ignores a note that is only spaces', () => {
    const withNote = applyAnnotationFilter(
      rows,
      { ...EMPTY_ANNOTATION_FILTER, hasNote: true },
      CAIRO,
    )
    expect(withNote.rows.map((r) => r.id)).toEqual(['a'])
  })

  it('a date range uses the reader day: 01:00 in Cairo on the 5th is the 5th', () => {
    expect(localDay('2026-12-04T22:30:00.000Z', 'Africa/Cairo')).toBe('2026-12-05')
    expect(localDay('2026-12-04T22:30:00.000Z', 'UTC')).toBe('2026-12-04')
    const fifth = applyAnnotationFilter(
      rows,
      { ...EMPTY_ANNOTATION_FILTER, from: '2026-12-05', to: '2026-12-05' },
      CAIRO,
    )
    expect(fifth.rows.map((r) => r.id)).toEqual(['a', 'c'])
  })

  it('filters combine with and', () => {
    const none = applyAnnotationFilter(
      rows,
      { ...EMPTY_ANNOTATION_FILTER, states: ['new'], hasCard: true },
      CAIRO,
    )
    expect(none.matched).toBe(0)
    expect(none.total).toBe(3)
  })

  it('an empty result names each filter and the count with it removed', () => {
    const filter = { ...EMPTY_ANNOTATION_FILTER, states: ['new' as const], from: '2026-12-05' }
    expect(filterChips(filter).map((c) => c.name)).toEqual(['state', 'from'])
    const explained = explainEmpty(rows, filter, CAIRO)
    expect(explained.without.map((w) => w.chip.name)).toEqual(['state', 'from'])
    // Without the date range two rows are on the 5th in Cairo; without the state one row is new.
    expect(explained.without[0]?.count).toBe(2)
    expect(explained.without[1]?.count).toBe(1)
    expect(explained.clearKey).toBe('l6.annotations.filter.clear')
  })

  it('the text filter reads the note as well as the quote', () => {
    const byNote = applyAnnotationFilter(rows, { ...EMPTY_ANNOTATION_FILTER, q: 'my note' }, CAIRO)
    expect(byNote.rows.map((r) => r.id)).toEqual(['a'])
    expect(matchesAnnotation(rows[1]!, { ...EMPTY_ANNOTATION_FILTER, q: 'SECOND' }, CAIRO)).toBe(
      true,
    )
  })

  it('kind and color stay hidden while no row has them', () => {
    expect(availableFilters(rows)).toEqual({ kind: false, color: false })
    const withColor = [{ ...rows[0]!, color: 'yellow', kind: 'highlight' }]
    expect(availableFilters(withColor)).toEqual({ kind: true, color: true })
  })

  it('an unknown filter name is refused with the allowed names', () => {
    const parsed = parseFilterQuery('?state=kept&colour=yellow')
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.unknown).toEqual(['colour'])
    expect(parsed.allowed).toEqual([...ANNOTATION_FILTER_NAMES])
    const good = parseFilterQuery('?state=kept,discarded&hasCard=false&from=2026-12-01&q=quote')
    expect(good.ok).toBe(true)
    if (!good.ok) return
    expect(good.filter).toMatchObject({
      states: ['kept', 'discarded'],
      hasCard: false,
      from: '2026-12-01',
    })
  })
})
