/**
 * Annotation review filters, counts, selection and card drafts (ANN-005, ANN-009, ANN-011).
 *
 * The rule this file holds is the one a chip row gets wrong: a count per filter option is taken
 * with every OTHER group applied and its own group left open, so choosing a chip shows what you
 * would get rather than what you already have. The rest is the filter itself (AND across fields,
 * inclusive day bounds), selection over the filtered ids only, and the 50-draft cap with what it
 * left out.
 *
 * Pure view functions over records, so the fixtures are plain objects.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_BULK_CARD_DRAFTS,
  countAnnotations,
  draftCardsFromAnnotations,
  filterAnnotations,
  invertSelection,
  matchesAnnotationFilter,
  selectAllIds,
} from '../src/annotations/filter'
import { annotationState, type AnnotationRecord } from '../src/annotations/types'
import { en as marketplaceEn } from '../src/i18n/catalogs/lanes/l3-design-marketplace'

const rec = (over: Partial<AnnotationRecord> = {}): AnnotationRecord => ({
  id: 1,
  sourceId: 1,
  sourceTitle: marketplaceEn['marketplace.fact.source'],
  sourceUrl: null,
  sourceAddedAt: '2026-12-01T09:00:00.000Z',
  sourceLastReadAt: null,
  text: 'quote',
  note: null,
  triaged: 0,
  cardId: null,
  createdAt: '2026-12-02T09:00:00.000Z',
  ...over,
})

describe('the triage number as a state', () => {
  it('reads 0 as new, 1 as kept and 2 as discarded', () => {
    expect(annotationState(0)).toBe('new')
    expect(annotationState(1)).toBe('kept')
    expect(annotationState(2)).toBe('discarded')
  })

  it('reads anything else as new rather than inventing a state', () => {
    expect(annotationState(7)).toBe('new')
    expect(annotationState(-1)).toBe('new')
  })
})

describe('the filter', () => {
  it('combines fields with AND', () => {
    const rows = [
      rec({ id: 1, triaged: 1, cardId: 10 }),
      rec({ id: 2, triaged: 1, cardId: null }),
      rec({ id: 3, triaged: 2, cardId: 10 }),
    ]
    expect(filterAnnotations(rows, { states: ['kept'], card: 'linked' }).map((r) => r.id)).toEqual([
      1,
    ])
  })

  it('does not filter on a field it was not given, and an empty state list filters nothing', () => {
    const rows = [rec({ id: 1, triaged: 0 }), rec({ id: 2, triaged: 2 })]
    expect(filterAnnotations(rows, {})).toHaveLength(2)
    expect(filterAnnotations(rows, { states: [] })).toHaveLength(2)
  })

  it('keeps linked and unlinked as separate answers, not one toggle', () => {
    const rows = [rec({ id: 1, cardId: 5 }), rec({ id: 2, cardId: null })]
    expect(matchesAnnotationFilter(rows[0]!, { card: 'linked' })).toBe(true)
    expect(matchesAnnotationFilter(rows[0]!, { card: 'unlinked' })).toBe(false)
    expect(matchesAnnotationFilter(rows[1]!, { card: 'unlinked' })).toBe(true)
  })

  it('compares the created calendar day, inclusive at both ends', () => {
    const a = rec({ createdAt: '2026-12-02T23:59:59.000Z' })
    expect(matchesAnnotationFilter(a, { from: '2026-12-02', to: '2026-12-02' })).toBe(true)
    expect(matchesAnnotationFilter(a, { from: '2026-12-03' })).toBe(false)
    expect(matchesAnnotationFilter(a, { to: '2026-12-01' })).toBe(false)
  })

  it('ignores a day bound that is not a plain date', () => {
    const a = rec({ createdAt: '2026-12-02T09:00:00.000Z' })
    expect(matchesAnnotationFilter(a, { from: '2026-12-3' })).toBe(true)
    expect(matchesAnnotationFilter(a, { to: '02/12/2026' })).toBe(true)
  })

  it('filters by source id, including source 0', () => {
    const rows = [rec({ id: 1, sourceId: 0 }), rec({ id: 2, sourceId: 4 })]
    expect(filterAnnotations(rows, { sourceId: 0 }).map((r) => r.id)).toEqual([1])
  })
})

describe('the counts under the filter', () => {
  const rows = [
    rec({ id: 1, triaged: 0, cardId: 10 }), // new, linked
    rec({ id: 2, triaged: 1, cardId: null }), // kept, unlinked
    rec({ id: 3, triaged: 1, cardId: 11 }), // kept, linked
  ]

  it('counts total under the full filter', () => {
    expect(countAnnotations(rows, { states: ['kept'], card: 'linked' }).total).toBe(1)
  })

  it('counts each state with the other groups applied and its own left open', () => {
    // With card=linked applied and the state filter open, one new and one kept are on offer.
    expect(countAnnotations(rows, { states: ['kept'], card: 'linked' }).state).toEqual({
      new: 1,
      kept: 1,
      discarded: 0,
    })
  })

  it('counts linked and unlinked with the state filter applied and the card filter open', () => {
    expect(countAnnotations(rows, { states: ['kept'], card: 'linked' }).card).toEqual({
      linked: 1,
      unlinked: 1,
    })
  })
})

describe('selection', () => {
  it('selects all filtered ids and inverts over those ids only', () => {
    const filtered = [rec({ id: 4 }), rec({ id: 5 }), rec({ id: 6 })]
    const all = selectAllIds(filtered)
    expect([...all].sort()).toEqual([4, 5, 6])
    const inverted = invertSelection(filtered, new Set([4, 6]))
    expect([...inverted]).toEqual([5])
    // An id outside the filtered set is not resurrected by inverting.
    expect(invertSelection(filtered, new Set()).size).toBe(3)
  })
})

describe('card drafts from selected highlights', () => {
  it('caps one action at fifty drafts and says what it left out', () => {
    expect(MAX_BULK_CARD_DRAFTS).toBe(50)
    const rows = Array.from({ length: 55 }, (_, i) =>
      rec({ id: i + 1, cardId: i < 3 ? 100 + i : null, text: `quote ${i + 1}` }),
    )
    const out = draftCardsFromAnnotations(rows)
    expect(out.drafts).toHaveLength(50)
    expect(out.skippedLinked).toBe(3)
    expect(out.skippedOverCap).toBe(2)
    // The first open row is the fourth record: the three linked ones come first.
    expect(out.drafts[0]).toEqual({
      highlightId: 4,
      sourceId: 1,
      quote: 'quote 4',
      note: null,
      sourceTitle: marketplaceEn['marketplace.fact.source'],
    })
  })

  it('skips a highlight that already has a card instead of duplicating it', () => {
    const out = draftCardsFromAnnotations([rec({ id: 1, cardId: 9 })])
    expect(out.drafts).toEqual([])
    expect(out.skippedLinked).toBe(1)
    expect(out.skippedOverCap).toBe(0)
  })
})
