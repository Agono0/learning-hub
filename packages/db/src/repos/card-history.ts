/**
 * A card's reviews, read for the card info panel (spec 10.14 STC-003). The rules live in
 * `@learning-hub/core/stats/history`; this file only reads `revlog` and the `revlog_undos`
 * tombstones, so the list cannot disagree with the statistics, which read the same table.
 *
 * Nothing here writes, and nothing here deletes an undone review: the tombstone is returned as a
 * set of ids for the caller to mark. Reading the whole card's undo set is deliberate, because a
 * page of twenty rows can hold an undo from any point in the card's life and the set is tiny next
 * to the review rows themselves.
 */
import { count, desc, eq } from 'drizzle-orm'
import { historyPage, type ReviewEvent } from '@learning-hub/core/stats/history'
import { getDb, type LearningHubDB } from '../client'
import { revlog, revlogUndos } from '../schema'

export interface CardHistoryPage {
  rows: ReviewEvent[]
  total: number
  undoneIds: number[]
  limit: number
  offset: number
}

export function listCardReviews(
  cardId: number,
  options: { limit?: number; offset?: number; database?: LearningHubDB } = {},
): CardHistoryPage {
  const db = options.database ?? getDb()
  const { limit, offset } = historyPage(options.limit, options.offset)

  const rows = db
    .select({
      id: revlog.id,
      rating: revlog.rating,
      state: revlog.state,
      elapsedDays: revlog.elapsedDays,
      scheduledDays: revlog.scheduledDays,
      timeMs: revlog.timeMs,
      reviewedAt: revlog.reviewedAt,
    })
    .from(revlog)
    .where(eq(revlog.cardId, cardId))
    .orderBy(desc(revlog.reviewedAt), desc(revlog.id))
    .limit(limit)
    .offset(offset)
    .all()

  const [{ value: total } = { value: 0 }] = db
    .select({ value: count() })
    .from(revlog)
    .where(eq(revlog.cardId, cardId))
    .all()

  const undoneIds = db
    .select({ id: revlogUndos.revlogId })
    .from(revlogUndos)
    .where(eq(revlogUndos.cardId, cardId))
    .all()
    .map((row) => row.id)

  return { rows, total, undoneIds, limit, offset }
}
