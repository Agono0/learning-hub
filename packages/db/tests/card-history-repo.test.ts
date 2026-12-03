/**
 * Reading a card's reviews (spec 10.14 STC-003). The rules live in core and are tested there;
 * this file checks the query: the order, the total, the undo set and the page bounds against a
 * real database, because those are the parts a pure test cannot reach.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, revlog, revlogUndos, setDb, type LearningHubDB } from '../src/index'
import { listCardReviews } from '../src/repos/card-history'

let db: LearningHubDB

const review = (
  id: number,
  cardId: number,
  reviewedAt: string,
  over: Partial<typeof revlog.$inferInsert> = {},
) => ({
  id,
  cardId,
  rating: 3,
  state: 2,
  elapsedDays: 4,
  scheduledDays: 9,
  timeMs: 5_000,
  reviewedAt,
  ...over,
})

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cardhistory-')), 'db.sqlite') })
  setDb(db)
})

describe('listCardReviews', () => {
  it('returns the newest first with the card total, and only this card', () => {
    db.insert(revlog)
      .values([
        review(1, 10, '2026-11-01T09:00:00.000Z'),
        review(2, 10, '2026-11-05T09:00:00.000Z'),
        review(3, 11, '2026-11-06T09:00:00.000Z'),
      ])
      .run()
    const page = listCardReviews(10)
    expect(page.rows.map((row) => row.id)).toEqual([2, 1])
    expect(page.total).toBe(2)
    expect(page.limit).toBe(20)
    expect(page.offset).toBe(0)
  })

  it('hands back the undo set as ids to mark, not as rows removed', () => {
    db.insert(revlog)
      .values([
        review(4, 20, '2026-11-02T09:00:00.000Z'),
        review(5, 20, '2026-11-03T09:00:00.000Z'),
      ])
      .run()
    db.insert(revlogUndos)
      .values({ revlogId: 5, cardId: 20, undoneAt: '2026-11-04T09:00:00.000Z' })
      .run()
    const page = listCardReviews(20)
    expect(page.rows).toHaveLength(2)
    expect(page.undoneIds).toEqual([5])
  })

  it('applies the page in the database, with a clamped limit', () => {
    db.insert(revlog)
      .values(
        Array.from({ length: 25 }, (_, index) =>
          review(
            100 + index,
            30,
            `2026-11-${String((index % 28) + 1).padStart(2, '0')}T09:00:00.000Z`,
          ),
        ),
      )
      .run()
    const first = listCardReviews(30, { limit: 10 })
    const second = listCardReviews(30, { limit: 10, offset: 10 })
    expect(first.rows).toHaveLength(10)
    expect(second.rows).toHaveLength(10)
    expect(first.total).toBe(25)
    expect(first.rows.map((row) => row.id)).not.toEqual(second.rows.map((row) => row.id))
    expect(listCardReviews(30, { limit: 10_000 }).limit).toBe(100)
  })

  it('returns an empty page for a card with no reviews rather than failing', () => {
    const page = listCardReviews(999)
    expect(page.rows).toEqual([])
    expect(page.total).toBe(0)
    expect(page.undoneIds).toEqual([])
  })
})
