/**
 * Reads and writes the scheduling columns of one card for the schedule actions (spec 10.68, 10.51).
 * Only the ten scheduling fields are ever written: content, tags, deck, suspended and bury date are
 * not in the update, so an action cannot reach them. The write is a compare-and-set on the fields
 * the plan was made from, so two tabs acting on the same card cannot both win.
 */
import { eq } from 'drizzle-orm'
import {
  SCHEDULE_FIELD_KEYS,
  type ScheduleFields,
  scheduleFieldsOf,
} from '@learning-hub/core/cards/schedule-actions'
import { db } from '@learning-hub/db/client'
import { cards } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'

export interface ScheduleCardRow {
  id: number
  deckId: number
  fields: ScheduleFields
}

export function readScheduleCard(cardId: number): ScheduleCardRow | null {
  const [row] = db.select().from(cards).where(eq(cards.id, cardId)).limit(1).all()
  if (!row) return null
  return { id: row.id, deckId: row.deckId, fields: scheduleFieldsOf(row) }
}

/**
 * Write `next` only if the card still holds `expected`. Returns false when it changed under us.
 * One transaction: the read and the write cannot be separated by another writer on this database.
 */
export function writeScheduleIf(
  cardId: number,
  expected: ScheduleFields,
  next: ScheduleFields,
): boolean {
  return withTransaction((tx) => {
    const [row] = tx.select().from(cards).where(eq(cards.id, cardId)).limit(1).all()
    if (!row) return false
    const current = scheduleFieldsOf(row)
    if (!SCHEDULE_FIELD_KEYS.every((key) => current[key] === expected[key])) return false
    tx.update(cards)
      .set({
        state: next.state,
        due: next.due,
        stability: next.stability,
        difficulty: next.difficulty,
        elapsedDays: next.elapsedDays,
        scheduledDays: next.scheduledDays,
        reps: next.reps,
        lapses: next.lapses,
        lastReview: next.lastReview,
        learningStep: next.learningStep,
      })
      .where(eq(cards.id, cardId))
      .run()
    return true
  })
}
