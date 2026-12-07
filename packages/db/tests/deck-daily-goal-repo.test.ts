/**
 * The deck's daily goal and today's count against it (spec 10.110 DGT-001).
 *
 * The rules this file carries: a goal is a whole number of reviews, zero and below mean no goal at
 * all, and the count comes from the review log joined to the deck's cards, so an undone review
 * counts for nothing and a review on another deck is not this deck's work.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  deckDailyReviewCounts,
  deckReviewsInWindow,
  initDb,
  readDeckDailyGoal,
  setDb,
  setDeckDailyGoal,
  type LearningHubDB,
} from '../src/index'
import { cards, decks, revlog, revlogUndos } from '../src/schema'

let db: LearningHubDB
let deckA = 0
let deckB = 0
let deckC = 0

const card = (id: number, deckId: number) =>
  db
    .insert(cards)
    .values({
      id,
      deckId,
      type: 'basic' as never,
      content: { front: 'q', back: 'a' } as never,
      due: '2026-12-01T00:00:00.000Z',
    })
    .run()

const review = (id: number, cardId: number, reviewedAt: string) =>
  db
    .insert(revlog)
    .values({
      id,
      cardId,
      rating: 3,
      state: 1,
      elapsedDays: 0,
      scheduledDays: 1,
      timeMs: 1000,
      reviewedAt,
    })
    .run()

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-dailygoal-')), 'a.db') })
  setDb(db)
  deckA = db.insert(decks).values({ name: 'A deck' }).returning().all()[0].id
  deckB = db.insert(decks).values({ name: 'Another deck' }).returning().all()[0].id
  deckC = db.insert(decks).values({ name: 'A deck with no cards' }).returning().all()[0].id
  card(1, deckA)
  card(2, deckA)
  card(3, deckB)

  // Two reviews on the 5th, three on the 7th inside the window below, one of them undone, and one
  // review on another deck that must never count here.
  review(1001, 1, '2026-12-05T09:00:00.000Z')
  review(1002, 2, '2026-12-05T10:00:00.000Z')
  review(1003, 1, '2026-12-07T10:00:00.000Z')
  review(1004, 2, '2026-12-07T11:00:00.000Z')
  review(1005, 2, '2026-12-07T11:30:00.000Z')
  review(1006, 3, '2026-12-07T10:30:00.000Z')
  review(1007, 1, '2026-12-07T12:00:00.000Z')
  db.insert(revlogUndos).values({ revlogId: 1005, cardId: 2 }).run()
})

describe('setting the goal', () => {
  it('stores a whole number of reviews and answers it back', () => {
    expect(setDeckDailyGoal(deckA, 25.7, { database: db })).toEqual({ ok: true, goal: 25 })
    expect(readDeckDailyGoal(deckA, { database: db })).toBe(25)
  })

  it('treats zero and a negative goal as no goal at all', () => {
    expect(setDeckDailyGoal(deckA, 0, { database: db })).toEqual({ ok: true, goal: null })
    expect(readDeckDailyGoal(deckA, { database: db })).toBeNull()
    expect(setDeckDailyGoal(deckA, -5, { database: db })).toEqual({ ok: true, goal: null })
    expect(readDeckDailyGoal(deckA, { database: db })).toBeNull()
  })

  it('clears the goal when it is set to nothing', () => {
    setDeckDailyGoal(deckA, 30, { database: db })
    expect(setDeckDailyGoal(deckA, null, { database: db })).toEqual({ ok: true, goal: null })
    expect(readDeckDailyGoal(deckA, { database: db })).toBeNull()
  })

  it('answers null for a deck that was never given a goal', () => {
    expect(readDeckDailyGoal(deckB, { database: db })).toBeNull()
  })

  it('changes one deck and leaves the other alone', () => {
    setDeckDailyGoal(deckB, 10, { database: db })
    expect(readDeckDailyGoal(deckB, { database: db })).toBe(10)
    expect(readDeckDailyGoal(deckA, { database: db })).toBeNull()
  })
})

describe('the reviews counted in a window', () => {
  const window = { dayStartIso: '2026-12-07T10:00:00.000Z', dayEndIso: '2026-12-07T12:00:00.000Z' }

  it("counts this deck's reviews inside the window and nothing else", () => {
    // 10:00 and 11:00 count. 11:30 was undone, 12:00 is outside, 10:30 is another deck.
    expect(deckReviewsInWindow(deckA, window, { database: db })).toBe(2)
  })

  it('counts a review at the first instant of the window', () => {
    expect(
      deckReviewsInWindow(
        deckA,
        { dayStartIso: '2026-12-07T10:00:00.000Z', dayEndIso: '2026-12-07T10:00:01.000Z' },
        { database: db },
      ),
    ).toBe(1)
  })

  it('leaves out a review at the last instant, which belongs to the next window', () => {
    expect(
      deckReviewsInWindow(
        deckA,
        { dayStartIso: '2026-12-07T11:00:00.000Z', dayEndIso: '2026-12-07T11:30:00.000Z' },
        { database: db },
      ),
    ).toBe(1)
  })

  it('counts nothing for a deck with no reviews', () => {
    expect(
      deckReviewsInWindow(
        deckB,
        { dayStartIso: '2026-12-01T00:00:00.000Z', dayEndIso: '2026-12-02T00:00:00.000Z' },
        { database: db },
      ),
    ).toBe(0)
  })
})

describe('the history the suggestion is drawn from', () => {
  it('answers one count per day that had reviews, oldest first, undone ones left out', () => {
    // 12-05: two. 12-07: 10:00, 11:00 and 12:00 on deck A - 11:30 undone, 10:30 another deck.
    expect(deckDailyReviewCounts(deckA, '2026-12-01T00:00:00.000Z', { database: db })).toEqual([
      2, 3,
    ])
  })

  it('stops at the day it is told to stop before', () => {
    expect(
      deckDailyReviewCounts(deckA, '2026-12-01T00:00:00.000Z', {
        database: db,
        untilIso: '2026-12-07T00:00:00.000Z',
      }),
    ).toEqual([2])
  })

  it('answers nothing for a deck that has never been reviewed', () => {
    expect(deckDailyReviewCounts(deckC, '2026-12-01T00:00:00.000Z', { database: db })).toEqual([])
  })

  it("answers only its own deck's days, never another deck's reviews", () => {
    expect(deckDailyReviewCounts(deckB, '2026-12-01T00:00:00.000Z', { database: db })).toEqual([1])
  })
})
