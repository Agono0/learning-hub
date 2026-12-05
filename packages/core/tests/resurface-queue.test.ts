import { describe, expect, it } from 'vitest'
import { buildDailyQueue, emptyState, explain } from '../src/resurface/queue'
import type { HighlightRow } from '../src/reading'

const today = new Date('2026-12-02T09:00:00Z')

function row(over: Partial<HighlightRow> & { id: number }): HighlightRow {
  return { sourceId: 1, text: `highlight ${over.id}`, strength: 0.8, triaged: 0, ...over }
}

describe('daily highlight queue (18.68 HLX-001)', () => {
  it('builds the queue for the day and fixes it for the rest of the day', () => {
    const rows = [row({ id: 1 }), row({ id: 2 })]
    const built = buildDailyQueue(null, '2026-12-02', rows, today)
    expect(built.items).toHaveLength(2)
    // Reviewing does not reorder what is left: the same day returns the same queue.
    const again = buildDailyQueue(built, '2026-12-02', [row({ id: 2 })], today)
    expect(again).toBe(built)
    const nextDay = buildDailyQueue(built, '2026-12-03', [row({ id: 2 })], today)
    expect(nextDay.items.map((item) => item.id)).toEqual([2])
  })

  it('a discarded highlight never enters the queue', () => {
    const built = buildDailyQueue(
      null,
      '2026-12-02',
      [row({ id: 1, triaged: 2 }), row({ id: 2 })],
      today,
    )
    expect(built.items.map((item) => item.id)).toEqual([2])
  })

  it('a tie orders by id', () => {
    const same = { strength: 0.5, lastReviewedAt: '2026-11-18T09:00:00Z' }
    const built = buildDailyQueue(
      null,
      '2026-12-02',
      [row({ id: 9, ...same }), row({ id: 3, ...same })],
      today,
    )
    expect(built.items.map((item) => item.id)).toEqual([3, 9])
  })

  it('shows at most ten', () => {
    const rows = Array.from({ length: 25 }, (_, i) => row({ id: i + 1 }))
    expect(buildDailyQueue(null, '2026-12-02', rows, today).items).toHaveLength(10)
  })

  it('explains a row with the real number of days and never with the weight', () => {
    const sentence = explain({ lastReviewedAt: '2026-11-04T09:00:00Z' }, today)
    expect(sentence).toEqual({ key: 'l7d.resurface.explain', params: { days: '28' } })
    expect(JSON.stringify(sentence)).not.toContain('0.')
  })

  it('words the other three cases differently', () => {
    expect(explain({ lastReviewedAt: null }, today).key).toBe('l7d.resurface.explainNew')
    expect(explain({ lastReviewedAt: '2026-12-01T09:00:00Z' }, today).key).toBe(
      'l7d.resurface.explainOne',
    )
    expect(explain({ lastReviewedAt: '2026-12-02T08:00:00Z' }, today).key).toBe(
      'l7d.resurface.explainToday',
    )
  })

  it('an empty queue says so and offers the library', () => {
    expect(emptyState()).toEqual({
      key: 'l7d.resurface.empty',
      action: 'l7d.resurface.openLibrary',
    })
  })
})
