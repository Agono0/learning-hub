/**
 * The hypercorrection input for a review session: the most recent ACTIVE revlog
 * entry per card, for the cards in play only.
 *
 * Why scoped: the unscoped form aggregates the whole revlog (every card, every
 * review ever) on every session open, so a session's latency grows with the
 * history rather than with the queue. Scoping by the candidate ids keeps the
 * scan on `revlog_card_idx`.
 */
import { sql } from 'drizzle-orm'
import { notUndoneReview } from './cards'
import type { Confidence } from '@learning-hub/core/types'
import { getDb, type LearningHubDB } from '../client'

export interface RecentRevlogRow {
  card_id: number
  rating: number
  confidence: Confidence
  reviewed_at: string
}

/** SQLite bounds bound variables per statement; candidates are capped at 1000, so chunk below that. */
const ID_CHUNK = 500

/**
 * Latest active review per card. Undone reviews are excluded (append-only
 * tombstones, ADR 0004), so a card whose last review was undone reports the
 * review before it. An empty input returns an empty map without touching the
 * database.
 */
export function latestActiveRevlogByCard(
  cardIds: readonly number[],
  opts: { db?: LearningHubDB } = {},
): Map<number, RecentRevlogRow> {
  const out = new Map<number, RecentRevlogRow>()
  if (cardIds.length === 0) return out
  const db = opts.db ?? getDb()
  const unique = [...new Set(cardIds)]
  for (let i = 0; i < unique.length; i += ID_CHUNK) {
    const chunk = unique.slice(i, i + ID_CHUNK)
    const ids = sql.join(
      chunk.map((id) => sql`${id}`),
      sql`, `,
    )
    const rows = db.all<RecentRevlogRow>(sql`
      SELECT r.card_id, r.rating, r.confidence, r.reviewed_at
      FROM revlog r
      JOIN (
        SELECT max(id) AS id
        FROM revlog
        WHERE card_id IN (${ids})
          AND ${notUndoneReview(sql`revlog.id`)}
        GROUP BY card_id
      ) latest ON latest.id = r.id
    `)
    for (const row of rows) out.set(row.card_id, row)
  }
  return out
}
