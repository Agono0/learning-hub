import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SEARCH_SESSION_ORDER,
  SEARCH_SESSION_CAP,
  advanceSearchSession,
  daysSinceReview,
  nextSearchSessionCard,
  planSearchSession,
  searchSessionProgress,
  searchSessionSummary,
  type SearchSessionCardRow,
} from '../src/review/search-session'

const asOf = new Date('2026-06-01T00:00:00.000Z')

const row = (id: number, extra: Partial<SearchSessionCardRow> = {}): SearchSessionCardRow => ({
  id,
  due: '2026-01-01T00:00:00.000Z',
  reps: 3,
  lastReview: '2026-05-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  suspended: false,
  buryUntil: null,
  retired: false,
  ...extra,
})

const plan = (
  cards: SearchSessionCardRow[],
  over: Partial<Parameters<typeof planSearchSession>[0]> = {},
) =>
  planSearchSession({
    name: 'Weak verbs',
    query: 'tag:verbs is:review',
    mode: 'count',
    cards,
    asOf,
    rng: () => 0,
    ...over,
  })

describe('RQS-001 a saved search can start a session in either mode', () => {
  it('serves the query answer in counting mode and keeps the mode on the session', () => {
    const result = plan([row(1), row(2)])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.mode).toBe('count')
    expect(result.session.name).toBe('Weak verbs')
    expect(result.session.queue).toEqual([1, 2])
    expect(result.session.excluded.total).toBe(0)
  })

  it('leaves a suspended, buried or retired card out of counting mode and counts it', () => {
    const result = plan([
      row(1),
      row(2, { suspended: true }),
      row(3, { buryUntil: '2026-07-01T00:00:00.000Z' }),
      row(4, { retired: true }),
    ])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.queue).toEqual([1])
    expect(result.session.excluded).toEqual({ total: 3, suspended: 1, buried: 1, retired: 1 })
  })

  it('keeps those cards in practice mode, where nothing is graded as due', () => {
    const result = plan([row(1), row(2, { suspended: true }), row(3, { retired: true })], {
      mode: 'practice',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.queue).toHaveLength(3)
    expect(result.session.excluded.total).toBe(0)
  })

  it('refuses an empty answer, and says when everything was excluded', () => {
    expect(plan([])).toEqual({ ok: false, error: 'empty-result' })
    expect(plan([row(1, { suspended: true })])).toEqual({ ok: false, error: 'all-excluded' })
    expect(plan([row(1)], { query: '   ' })).toEqual({ ok: false, error: 'empty-query' })
  })
})

describe('RQS-002 the queue is bounded and ordered by stated rules', () => {
  it('runs the query fresh: a card edited between sessions changes the next queue', () => {
    const first = plan([row(1), row(2)])
    const second = plan([row(2), row(3)])
    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok) return
    expect(first.session.queue).toEqual([1, 2])
    expect(second.session.queue).toEqual([2, 3])
  })

  it('lets the learner lower the cap and refuses to raise it past the stated one', () => {
    const cards = Array.from({ length: 8 }, (_, i) => row(i + 1))
    const lowered = plan(cards, { cap: 3 })
    expect(lowered.ok).toBe(true)
    if (lowered.ok) expect(lowered.session.queue).toHaveLength(3)
    expect(plan(cards, { cap: SEARCH_SESSION_CAP + 1 })).toEqual({
      ok: false,
      error: 'cap-too-high',
    })
    expect(plan(cards, { cap: 0 })).toEqual({ ok: false, error: 'cap-too-low' })
  })

  it('caps at the stated size when no cap is given', () => {
    const cards = Array.from({ length: SEARCH_SESSION_CAP + 10 }, (_, i) => row(i + 1))
    const result = plan(cards)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.session.queue).toHaveLength(SEARCH_SESSION_CAP)
  })

  it('orders most stale first by default, newest first on request, and shuffled with the caller rng', () => {
    const cards = [
      row(1, { lastReview: '2026-05-20T00:00:00.000Z' }),
      row(2, { lastReview: null, reps: 0 }),
      row(3, { lastReview: '2026-03-01T00:00:00.000Z' }),
      row(4, { createdAt: '2026-05-30T00:00:00.000Z' }),
    ]
    const stale = plan(cards)
    expect(stale.ok).toBe(true)
    if (stale.ok) {
      expect(DEFAULT_SEARCH_SESSION_ORDER).toBe('stale')
      // Never reviewed first, then longest since the last review.
      expect(stale.session.queue).toEqual([2, 3, 4, 1])
    }
    const newest = plan(cards, { order: 'newest' })
    expect(newest.ok).toBe(true)
    if (newest.ok) expect(newest.session.queue[0]).toBe(4)
    const shuffled = plan(cards, { order: 'shuffled' })
    expect(shuffled.ok).toBe(true)
    if (shuffled.ok) expect([...shuffled.session.queue].sort()).toEqual([1, 2, 3, 4])
  })

  it('refuses an unknown order or mode rather than guessing', () => {
    expect(plan([row(1)], { order: 'random' as never })).toEqual({
      ok: false,
      error: 'unknown-order',
    })
    expect(plan([row(1)], { mode: 'cram' as never })).toEqual({ ok: false, error: 'unknown-mode' })
  })

  it('never re-serves a card handled in this sitting', () => {
    const result = plan([row(1), row(2), row(3)])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const after = advanceSearchSession(result.session.queue, [1, 3])
    expect(after).toEqual([2])
    expect(nextSearchSessionCard(result.session.queue, [1])).toBe(2)
    expect(nextSearchSessionCard(result.session.queue, [1, 2, 3])).toBeNull()
    expect(searchSessionProgress(result.session.queue, [1])).toEqual({ done: 1, total: 3 })
  })
})

describe('RQS-003 the summary says where the cards came from', () => {
  it('names the search, the mode and the counts, and says practice recorded nothing', () => {
    const result = plan([row(1), row(2, { suspended: true })])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const summary = searchSessionSummary(result.session, 1)
    expect(summary.source).toEqual({ kind: 'saved_search', name: 'Weak verbs' })
    expect(summary.mode).toBe('count')
    expect(summary.graded).toBe(1)
    expect(summary.excluded.total).toBe(1)
    expect(summary.noteKey).toBe('l6.searchSession.summary.counted')

    const practice = plan([row(1)], { mode: 'practice' })
    if (practice.ok) {
      const practiceSummary = searchSessionSummary(practice.session, 4)
      // A practice grade is never counted, even when the caller passes a number.
      expect(practiceSummary.graded).toBe(0)
      expect(practiceSummary.noteKey).toBe('l6.searchSession.summary.practice')
    }
  })

  it('measures staleness for the order label', () => {
    expect(daysSinceReview(row(1, { lastReview: '2026-05-01T00:00:00.000Z' }), asOf)).toBe(31)
    expect(daysSinceReview(row(1, { lastReview: null }), asOf)).toBeNull()
  })
})
