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
import { CARD_REVIEW } from '@learning-hub/core/deck-options/index'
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
 *
 * `actorId` asks for one seat's latest review rather than the card's (#6794). A member's queue needs
 * its own: the hypercorrection signal is "this person was confident and wrong last time", and the
 * card's last review may be somebody else's, which would put a card the owner missed at the top of a
 * member's session and call it their lapse. Omitted means the card's, which is what the install's own
 * queue and every caller without a seat want.
 */
export function latestActiveRevlogByCard(
  cardIds: readonly number[],
  opts: { db?: LearningHubDB; actorId?: string } = {},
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
          ${opts.actorId ? sql`AND revlog.actor_id = ${opts.actorId}` : sql``}
        GROUP BY card_id
      ) latest ON latest.id = r.id
    `)
    for (const row of rows) out.set(row.card_id, row)
  }
  return out
}

/**
 * How many reviews each deck has already served since `sinceIso` — the ledger the daily review cap
 * is measured against.
 *
 * Only reviews of cards that were ALREADY in review state count (`revlog.state` is the pre-review
 * state, Anki's own convention), because `maxReviewsPerDay` caps reviews, not the first sighting of
 * a new card or a learning step. Undone reviews never happened, so they do not count either.
 *
 * The review route used to write this query itself, with the state rule and the tombstone filter
 * inline. `executeReview` is the only writer of `revlog` (`review-service.ts`) and it records the
 * pre-review state on every row, so the route's copy was faithful — but the number was the route's
 * to define, and a change to what that column means would have moved the cap silently.
 */
export function servedTodayByDeck(opts: {
  sinceIso: string
  db?: LearningHubDB
}): Map<number, number> {
  const db = opts.db ?? getDb()
  const rows = db.all<{ deck_id: number; n: number }>(sql`
    SELECT c.deck_id AS deck_id, count(*) AS n
    FROM revlog r JOIN cards c ON c.id = r.card_id
    WHERE r.state = ${CARD_REVIEW}
      AND r.reviewed_at >= ${opts.sinceIso}
      AND ${notUndoneReview(sql`r.id`)}
    GROUP BY c.deck_id
  `)
  return new Map(rows.map((row) => [row.deck_id, Number(row.n)]))
}

/**
 * The most recent ratings across a set of decks, newest first — the measurement the adaptive
 * new-card dose reads. Undone reviews are excluded, so a review the learner took back never counts
 * as evidence of their ability. Bounded by `limit`: the caller wants a recent window, not a history.
 */
export function recentRatingsForDecks(opts: {
  deckIds: readonly number[]
  limit: number
  db?: LearningHubDB
}): number[] {
  if (opts.deckIds.length === 0) return []
  const db = opts.db ?? getDb()
  const ids = sql.join(
    [...new Set(opts.deckIds)].map((id) => sql`${id}`),
    sql`, `,
  )
  const rows = db.all<{ rating: number }>(sql`
    SELECT r.rating AS rating
    FROM revlog r JOIN cards c ON c.id = r.card_id
    WHERE c.deck_id IN (${ids})
      AND ${notUndoneReview(sql`r.id`)}
    ORDER BY r.reviewed_at DESC
    LIMIT ${opts.limit}
  `)
  return rows.map((row) => Number(row.rating))
}
