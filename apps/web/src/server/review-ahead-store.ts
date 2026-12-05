/**
 * Reads the two queues the ahead offer needs (spec 10.61 SAH-001): how many cards are due today, and
 * which cards sit inside the window. Nothing is written here; the ahead session grades through the
 * ordinary review path.
 *
 * The due count uses the same selector the review queue uses, so "empty" means empty by the queue's
 * own rules, not by a second definition that could disagree with it.
 */
import { and, gt, lt, lte } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { cards } from '@learning-hub/db/schema/01-content'
import { dueQueueSelector } from '@learning-hub/core/fsrs'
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
  const dueRows = db
    .select({
      id: cards.id,
      due: cards.due,
      suspended: cards.suspended,
      buryUntil: cards.buryUntil,
    })
    .from(cards)
    .where(lte(cards.due, nowIso))
    .all()
  const dueCount = dueQueueSelector(dueRows, now).length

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
