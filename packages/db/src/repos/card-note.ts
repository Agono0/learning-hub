/**
 * A personal note on a card (spec 10.47). The rules live in `@learning-hub/core/cards/note`; this file
 * stores the one column and answers the two questions the surfaces ask: what is on this card, and
 * which of these cards carry a note (so a list can mark them without a query per row).
 */
import { eq, inArray } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { cards } from '../schema'

export interface CardNoteRow {
  cardId: number
  note: string | null
}

/** The note on one card, or null when there is no such card. */
export function getCardNote(cardId: number, db: LearningHubDB = getDb()): CardNoteRow | null {
  const row = db
    .select({ id: cards.id, note: cards.note })
    .from(cards)
    .where(eq(cards.id, cardId))
    .all()[0]
  return row ? { cardId: row.id, note: row.note ?? null } : null
}

/** Store a note, or clear it with null. Returns null when there is no such card. */
export function setCardNote(
  cardId: number,
  note: string | null,
  db: LearningHubDB = getDb(),
): CardNoteRow | null {
  const updated = db
    .update(cards)
    .set({ note })
    .where(eq(cards.id, cardId))
    .returning({ id: cards.id, note: cards.note })
    .all()[0]
  return updated ? { cardId: updated.id, note: updated.note ?? null } : null
}

/** Which of `ids` carry a note, in one query, for the mark a card list shows (PNT-001.3). */
export function cardIdsWithNotes(ids: number[], db: LearningHubDB = getDb()): number[] {
  if (ids.length === 0) return []
  return db
    .select({ id: cards.id, note: cards.note })
    .from(cards)
    .where(inArray(cards.id, ids))
    .all()
    .filter((row) => typeof row.note === 'string' && row.note.trim() !== '')
    .map((row) => row.id)
}
