/**
 * A card's review history as a reader sees it (spec 10.14 STC-003).
 *
 * The rules are tested in core; this file checks the things only the rendered markup can get
 * wrong: the grade in words beside its number, an undone review still present and marked, a
 * review with no recorded time said in words instead of "0s", and the offer to load more only
 * when there is more.
 */
import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { buildHistory, summarizeHistory, type ReviewEvent } from '@learning-hub/core/stats/history'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CardHistoryList } from '../src/components/cards/CardHistory'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const events: ReviewEvent[] = [
  {
    id: 3,
    rating: 3,
    state: 2,
    elapsedDays: 9,
    scheduledDays: 20,
    timeMs: 7_400,
    reviewedAt: '2026-11-05T09:12:00.000Z',
  },
  {
    id: 2,
    rating: 1,
    state: 2,
    elapsedDays: 4,
    scheduledDays: 1,
    timeMs: 0,
    reviewedAt: '2026-11-01T09:00:00.000Z',
  },
  {
    id: 1,
    rating: 4,
    state: 0,
    elapsedDays: 0,
    scheduledDays: 4,
    timeMs: 2_000,
    reviewedAt: '2026-10-28T08:30:00.000Z',
  },
]

const page = (hasMore: boolean, undone: number[] = [2], t = en) => {
  const rows = buildHistory(events, new Set(undone))
  return {
    limit: 20,
    offset: 0,
    total: hasMore ? 45 : rows.length,
    hasMore,
    rows,
    summary: summarizeHistory(rows),
  }
}

const html = (data: ReturnType<typeof page>, t = en) =>
  renderToStaticMarkup(createElement(CardHistoryList, { data, t }))

describe('CardHistoryList', () => {
  it('names each grade beside its number and shows the interval it ended and the one it set', () => {
    const out = html(page(false))
    expect(out).toContain('Good (3)')
    expect(out).toContain('Again (1)')
    expect(out).toContain('Easy (4)')
    expect(out).toContain('9')
    expect(out).toContain('20')
  })

  it('keeps an undone review in the list and marks it', () => {
    const out = html(page(false))
    expect(out).toContain('undone')
    expect(out).toContain('Again (1)')
  })

  it('says a review recorded no time instead of printing zero seconds', () => {
    const out = html(page(false))
    expect(out).toContain('time not recorded')
    expect(out).not.toContain('>0s<')
    expect(out).toContain('7s')
  })

  it('states the page size and offers more only when the history is longer', () => {
    expect(html(page(false))).toContain('Newest 20 at a time')
    expect(html(page(false))).not.toContain('Show older reviews')
    expect(html(page(true))).toContain('Show older reviews')
    expect(html(page(true))).toContain('45 reviews')
  })

  it('says the list is a record, not a control', () => {
    expect(html(page(false))).toContain('an undo happens in the session, not here')
  })

  it('mirrors for Arabic, with the arrow pointing the way the interval moved', () => {
    const out = html(page(false, [2], ar), ar)
    expect(out).toContain('سجل')
    expect(out).toContain('ملغاة')
    expect(out).toContain('\u2190')
  })
})
