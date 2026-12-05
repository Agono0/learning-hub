import { describe, expect, it } from 'vitest'
import { filterQuery, VIRTUALIZE_ABOVE } from '../src/components/reading/HighlightList'

describe('HighlightList filter composition (ANN-005)', () => {
  it('builds an empty query when nothing is set', () => {
    expect(filterQuery({ states: [], card: '', from: '', to: '' })).toBe('')
  })
  it('composes state, card and date filters into one query', () => {
    const q = new URLSearchParams(
      filterQuery({
        states: ['new', 'kept'],
        card: 'unlinked',
        from: '2026-01-01',
        to: '2026-02-01',
      }),
    )
    expect(q.get('states')).toBe('new,kept')
    expect(q.get('card')).toBe('unlinked')
    expect(q.get('from')).toBe('2026-01-01')
    expect(q.get('to')).toBe('2026-02-01')
  })
  it('windows long lists above 200 rows', () => {
    expect(VIRTUALIZE_ABOVE).toBe(200)
  })
})
