/**
 * Pausing a deck until a date (spec 10.35). The rules live in `@learning-hub/core/decks/pause`; this
 * file stores the one column and answers the questions the queue and the forecast ask.
 *
 * A pause writes nothing to a card: `decks.paused_until` is the whole state, and the queue filters on
 * it. That is why unpausing restores exactly what was there.
 */
import { and, eq, gte, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { cards, decks } from '../schema'

export interface DeckPauseRow {
  deckId: number
  name: string
  /** The day the deck comes back, `YYYY-MM-DD`. */
  pausedUntil: string
}

function toRow(row: { id: number; name: string; pausedUntil: string | null }): DeckPauseRow {
  return { deckId: row.id, name: row.name, pausedUntil: row.pausedUntil ?? '' }
}

/** Pause a deck until a day, or change the day. Returns null when there is no such deck. */
export function pauseDeck(
  deckId: number,
  pausedUntil: string,
  db: LearningHubDB = getDb(),
): DeckPauseRow | null {
  const updated = db
    .update(decks)
    .set({ pausedUntil })
    .where(eq(decks.id, deckId))
    .returning({ id: decks.id, name: decks.name, pausedUntil: decks.pausedUntil })
    .all()[0]
  return updated ? toRow(updated) : null
}

/** End a pause now. Returns the deck and the day it had been due back, or null when there is none. */
export function unpauseDeck(
  deckId: number,
  db: LearningHubDB = getDb(),
): { deck: DeckPauseRow; hadUntil: string | null } | null {
  const before = db
    .select({ id: decks.id, name: decks.name, pausedUntil: decks.pausedUntil })
    .from(decks)
    .where(eq(decks.id, deckId))
    .all()[0]
  if (!before) return null
  db.update(decks).set({ pausedUntil: null }).where(eq(decks.id, deckId)).run()
  return {
    deck: { deckId: before.id, name: before.name, pausedUntil: '' },
    hadUntil: before.pausedUntil ?? null,
  }
}

/** Every deck that is paused on `today`, with the day it comes back. */
export function pausedDecks(today: string, db: LearningHubDB = getDb()): DeckPauseRow[] {
  return db
    .select({ id: decks.id, name: decks.name, pausedUntil: decks.pausedUntil })
    .from(decks)
    .where(and(gte(decks.pausedUntil, today), sql`${decks.pausedUntil} IS NOT NULL`))
    .all()
    .map(toRow)
}

/** The ids the due queue and the forecasts leave out on `today`. */
export function pausedDeckIds(today: string, db: LearningHubDB = getDb()): number[] {
  return pausedDecks(today, db).map((d) => d.deckId)
}

/**
 * How big a whole-account pause would be: the decks it covers and the cards they would have offered
 * today. The switch shows this before it is taken, so the pause is a decision with a size.
 */
export function pauseSize(
  today: string,
  db: LearningHubDB = getDb(),
): { decks: number; cards: number } {
  const ids = pausedDeckIds(today, db)
  void ids
  const row = db.all<{ decks: number; cards: number }>(sql`
    SELECT
      (SELECT count(*) FROM decks WHERE paused_until IS NOT NULL AND paused_until >= ${today}) AS decks,
      (SELECT count(*) FROM cards
        JOIN decks d ON d.id = cards.deck_id
        WHERE d.paused_until IS NOT NULL AND d.paused_until >= ${today}
          AND cards.suspended = 0 AND cards.due <= ${new Date().toISOString()}) AS cards
  `)[0]
  void cards
  return { decks: Number(row?.decks ?? 0), cards: Number(row?.cards ?? 0) }
}
