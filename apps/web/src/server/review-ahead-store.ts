/**
 * Reads the two queues the ahead offer needs (spec 10.61 SAH-001): how many cards are due today, and
 * which cards sit inside the window. Nothing is written here; the ahead session grades through the
 * ordinary review path.
 *
 * The due count uses the same rules as the review queue's selector (`dueQueueSelector` in
 * `@learning-hub/core/fsrs`), asked as a count instead of read row by row: a backlog must not cost
 * the request a copy of every due card. `tests/review-ahead-count-first.test.ts` pins the count to
 * the selector, boundary rows included, so "empty" still means empty by the queue's own rules.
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

/**
 * How many cards the queue would call due at `nowIso`: not suspended, not buried past `nowIso`, and
 * due at or before it - `dueQueueSelector`'s filter as an aggregate, so the size of the backlog is
 * one count instead of one materialised row per due card.
 */
function dueCountAt(nowIso: string): number {
  const [row] = db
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
  return Number(row?.count ?? 0)
}

export function readAhead(now: Date, windowDays: number): AheadView {
  const nowIso = now.toISOString()
  const dueCount = dueCountAt(nowIso)

  // The offer only exists on an empty queue, and `planAheadSession` refuses on a non-empty one
  // without looking at the rows, so a backlog would otherwise pay for the 8-day slice and then
  // throw it away. The route answers a refusal before it reads `deckIds`, so the response is
  // unchanged; only work that could not have changed the answer is skipped.
  if (dueCount > 0) {
    return {
      dueCount,
      plan: planAheadSession({ rows: [], now, windowDays, dueCount }),
      deckIds: {},
    }
  }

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

  return {
    dueCount,
    plan: planAheadSession({ rows, now, windowDays, dueCount }),
    deckIds,
  }
}
