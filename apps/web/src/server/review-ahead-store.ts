/**
 * Reads the two queues the ahead offer needs (spec 10.61 SAH-001): how many cards are due today, and
 * which cards sit inside the window. Nothing is written here; the ahead session grades through the
 * ordinary review path.
 *
 * The due count is the same predicate the review queue applies - not suspended, not buried, due now -
 * counted in SQL instead of by reading the backlog and filtering it here. `tests/review-ahead-store.test.ts`
 * holds the two definitions equal, so "empty" still means empty by the queue's own rules.
 */
import { and, eq, gt, isNull, lt, lte, or, sql } from 'drizzle-orm'
import { cards, db } from '@learning-hub/db'
import {
  planAheadSession,
  type AheadCandidate,
  type AheadResult,
} from '@learning-hub/core/review/ahead'

export interface AheadCardView extends AheadCandidate {
  deckId: number
  /** Whatever the card's front holds, for the list. Empty when the content has no `front`. */
  front: string
}

export interface AheadView {
  dueCount: number
  plan: AheadResult
  /** Card id to the deck it belongs to, so the screen can group without a second read. */
  deckIds: Record<number, number>
}

function frontOf(content: unknown): string {
  if (!content || typeof content !== 'object') return ''
  const front = (content as Record<string, unknown>).front
  return typeof front === 'string' ? front : ''
}

export function readAhead(now: Date, windowDays: number): AheadView {
  const nowIso = now.toISOString()
  // A count is a count: one row back, no card rows materialised. The predicate mirrors
  // `dueQueueSelector` exactly (due now, not suspended, not buried past `now`).
  const [dueRow] = db
    .select({ count: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        lte(cards.due, nowIso),
        eq(cards.suspended, false),
        or(isNull(cards.buryUntil), lte(cards.buryUntil, nowIso)),
      ),
    )
    .all()
  const dueCount = Number(dueRow?.count ?? 0)

  const windowRows = db
    .select({
      id: cards.id,
      deckId: cards.deckId,
      due: cards.due,
      suspended: cards.suspended,
      buryUntil: cards.buryUntil,
      learningStep: cards.learningStep,
      content: cards.content,
    })
    .from(cards)
    .where(
      and(
        gt(cards.due, nowIso),
        lt(cards.due, new Date(now.getTime() + 8 * 86_400_000).toISOString()),
      ),
    )
    .all()

  const rows: AheadCardView[] = windowRows.map((r) => ({
    id: r.id,
    deckId: r.deckId,
    due: r.due,
    suspended: r.suspended,
    buryUntil: r.buryUntil,
    learningStep: r.learningStep,
    front: frontOf(r.content),
  }))

  const deckIds: Record<number, number> = {}
  for (const row of rows) deckIds[row.id] = row.deckId

  const plan = planAheadSession({ rows, now, windowDays, dueCount })

  return { dueCount, plan, deckIds }
}
