/**
 * The card's review history (spec 10.14 STC-003). The list is read-only and must describe what
 * happened, including the reviews that were undone and the ones that recorded no time, so these
 * cases pin the marks rather than only the happy path.
 */
import { describe, expect, it } from 'vitest'
import {
  HISTORY_MAX_LIMIT,
  HISTORY_PAGE_SIZE,
  buildHistory,
  gradeWord,
  historyHasMore,
  historyPage,
  summarizeHistory,
  type ReviewEvent,
} from '../src/stats/history'

const review = (over: Partial<ReviewEvent> = {}): ReviewEvent => ({
  id: 1,
  rating: 3,
  state: 2,
  elapsedDays: 4,
  scheduledDays: 9,
  timeMs: 7_000,
  reviewedAt: '2026-11-01T09:00:00.000Z',
  ...over,
})

describe('gradeWord', () => {
  it('names the four grades and refuses to invent a fifth', () => {
    expect([1, 2, 3, 4].map(gradeWord)).toEqual(['again', 'hard', 'good', 'easy'])
    expect(gradeWord(0)).toBeNull()
    expect(gradeWord(5)).toBeNull()
  })
})

describe('historyPage', () => {
  it('defaults to the stated page and clamps what a URL may ask for', () => {
    expect(historyPage()).toEqual({ limit: HISTORY_PAGE_SIZE, offset: 0 })
    expect(historyPage(0, -5)).toEqual({ limit: 1, offset: 0 })
    expect(historyPage(10_000, 3)).toEqual({ limit: HISTORY_MAX_LIMIT, offset: 3 })
  })
})

describe('buildHistory', () => {
  it('lists the newest review first, with the interval it ended and the one it scheduled', () => {
    const rows = buildHistory(
      [
        review({ id: 1, reviewedAt: '2026-11-01T09:00:00.000Z', elapsedDays: 4, scheduledDays: 9 }),
        review({
          id: 2,
          reviewedAt: '2026-11-05T09:00:00.000Z',
          elapsedDays: 9,
          scheduledDays: 20,
        }),
      ],
      new Set(),
    )
    expect(rows.map((row) => row.id)).toEqual([2, 1])
    expect(rows[0]).toMatchObject({
      grade: 'good',
      intervalBeforeDays: 9,
      intervalAfterDays: 20,
      undone: false,
    })
  })

  it('breaks a shared timestamp by id, because a session can answer twice in one millisecond', () => {
    const rows = buildHistory(
      [review({ id: 7 }), review({ id: 9 }), review({ id: 8 })],
      new Set(),
      { limit: 3 },
    )
    expect(rows.map((row) => row.id)).toEqual([9, 8, 7])
  })

  it('keeps an undone review in the list and marks it', () => {
    const rows = buildHistory([review({ id: 3 }), review({ id: 4 })], new Set([4]))
    expect(rows).toHaveLength(2)
    expect(rows.find((row) => row.id === 4)?.undone).toBe(true)
    expect(rows.find((row) => row.id === 3)?.undone).toBe(false)
  })

  it('shows a row with no recorded time as missing, not as instant', () => {
    const rows = buildHistory([review({ id: 5, timeMs: 0 })], new Set())
    expect(rows[0]!.timeMs).toBeNull()
  })

  it('shows an out-of-range rating with no grade word rather than guessing one', () => {
    const rows = buildHistory([review({ id: 6, rating: 9 })], new Set())
    expect(rows[0]!.grade).toBeNull()
    expect(rows[0]!.rating).toBe(9)
  })

  it('pages by offset and says when there is more', () => {
    const events = Array.from({ length: 25 }, (_, index) =>
      review({
        id: index + 1,
        reviewedAt: `2026-11-${String((index % 28) + 1).padStart(2, '0')}T09:00:00.000Z`,
      }),
    )
    const first = buildHistory(events, new Set(), { limit: 10 })
    const second = buildHistory(events, new Set(), { limit: 10, offset: 10 })
    expect(first).toHaveLength(10)
    expect(second).toHaveLength(10)
    expect(first.map((row) => row.id)).not.toEqual(second.map((row) => row.id))
    expect(historyHasMore(events.length, 0, 10)).toBe(true)
    expect(historyHasMore(events.length, 20, 10)).toBe(false)
  })
})

describe('summarizeHistory', () => {
  it('counts what the rows say, including the undone ones and a median that skips missing times', () => {
    const rows = buildHistory(
      [
        review({ id: 1, timeMs: 2_000 }),
        review({ id: 2, timeMs: 8_000 }),
        review({ id: 3, timeMs: 0 }),
      ],
      new Set([2]),
    )
    expect(summarizeHistory(rows)).toEqual({ reviews: 3, undone: 1, medianTimeMs: 5_000 })
  })
})
