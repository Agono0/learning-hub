/**
 * Find and replace across cards (spec 10.99). The rules live in `@learning-hub/core/cards/find-replace`;
 * this file runs the one transaction and keeps the journal that makes it one reversible step.
 */
import { eq, sql } from 'drizzle-orm'
import type { CardFormat } from '@learning-hub/core/types'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { cardReplaceUndos, cards, decks } from '../schema'

export interface ReplaceEntry {
  cardId: number
  before: string
  after: string
}

export interface ReplaceJournalRow {
  id: number
  field: string
  count: number
  logLine: string
  createdAt: string
  undoneAt: string | null
}

interface PayloadEntry {
  cardId: number
  field: string
  before: unknown
  after: unknown
}

/** The cards the selection covers, so the plan is built from the browser's own query (FNR-002). */
export function cardsForReplace(
  where: { deckId?: number | null; limit?: number } = {},
  db: LearningHubDB = getDb(),
): { id: number; content: unknown; type: CardFormat }[] {
  const limit = Math.min(Math.max(where.limit ?? 500, 1), 2000)
  const rows = where.deckId
    ? db
        .select({ id: cards.id, content: cards.content, type: cards.type })
        .from(cards)
        .where(eq(cards.deckId, where.deckId))
        .limit(limit)
        .all()
    : db
        .select({ id: cards.id, content: cards.content, type: cards.type })
        .from(cards)
        .limit(limit)
        .all()
  return rows.map((row) => ({ id: row.id, content: row.content, type: row.type }))
}

/**
 * Apply a planned replacement in one transaction and journal it. Returns the journal id the undo
 * takes, or null when there was nothing to change.
 */
export function applyCardReplace(
  input: { field: string; logLine: string; entries: PayloadEntry[] },
  db: LearningHubDB = getDb(),
): number | null {
  if (input.entries.length === 0) return null
  return withTransaction((tx) => {
    const createdAt = new Date().toISOString()
    // An undo is atomic, so one replacement gets one journal row: the workspace when every entry
    // agrees on it, null when they span more than one. Splitting the row would allow a half-undo,
    // which is a worse failure than a null.
    const workspaces = new Set<string | null>()
    for (const entry of input.entries) {
      const card = tx
        .select({ deckId: cards.deckId })
        .from(cards)
        .where(eq(cards.id, entry.cardId))
        .get()
      if (!card) continue
      const deck = tx
        .select({ workspaceId: decks.workspaceId })
        .from(decks)
        .where(eq(decks.id, card.deckId))
        .get()
      workspaces.add(deck?.workspaceId ?? null)
    }
    const workspaceId = workspaces.size === 1 ? ([...workspaces][0] ?? null) : null
    const inserted = tx
      .insert(cardReplaceUndos)
      .values({
        workspaceId,
        field: input.field,
        count: input.entries.length,
        logLine: input.logLine,
        payload: JSON.stringify(input.entries),
        createdAt,
      })
      .returning({ id: cardReplaceUndos.id })
      .all()[0]
    for (const entry of input.entries) {
      tx.update(cards)
        .set({ content: entry.after as never })
        .where(eq(cards.id, entry.cardId))
        .run()
    }
    return inserted?.id ?? null
  }, db)
}

/** Put every card the journal touched back the way it was. Idempotent: a second undo changes nothing. */
export function undoCardReplace(
  undoId: number,
  workspaceId: string | null,
  db: LearningHubDB = getDb(),
): { ok: boolean; restored: number } {
  return withTransaction((tx) => {
    const row = db.select().from(cardReplaceUndos).where(eq(cardReplaceUndos.id, undoId)).all()[0]
    // The journal row is the caller's or there is nothing to undo (#2421). The replay below writes
    // every card the replacement touched, so a row from another workspace would restore its cards;
    // the answer is the same `ok: false` a row that is gone gets, so the route cannot be used to
    // learn which journal ids exist.
    if (!row || row.undoneAt || row.workspaceId !== workspaceId) return { ok: false, restored: 0 }
    const payload = JSON.parse(row.payload) as PayloadEntry[]
    for (const entry of payload) {
      tx.update(cards)
        .set({ content: entry.before as never })
        .where(eq(cards.id, entry.cardId))
        .run()
    }
    tx.update(cardReplaceUndos)
      .set({ undoneAt: new Date().toISOString() })
      .where(eq(cardReplaceUndos.id, undoId))
      .run()
    return { ok: true, restored: payload.length }
  }, db)
}

/** The last few journal rows, for the browser's undo affordance. */
export function recentCardReplaces(limit = 5, db: LearningHubDB = getDb()): ReplaceJournalRow[] {
  return db
    .select()
    .from(cardReplaceUndos)
    .orderBy(sql`${cardReplaceUndos.id} DESC`)
    .limit(limit)
    .all()
    .map((row) => ({
      id: row.id,
      field: row.field,
      count: row.count,
      logLine: row.logLine,
      createdAt: row.createdAt,
      undoneAt: row.undoneAt ?? null,
    }))
}
