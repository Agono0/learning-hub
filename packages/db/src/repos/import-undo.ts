/**
 * Import undo (spec 17.70 IRS-002): preview and run the undo of one deck import.
 *
 * An import is one new deck (see `/api/import`), so undo is exact: the rules in core
 * `capture/import-undo` decide whether it is allowed (the deck still carries the importer's
 * description and the 7-day window is open), this repo counts and removes the rows.
 *
 * Nothing here relies on cascades. The cards of the deck are listed and deleted explicitly, in
 * one transaction, so an undo is all or nothing. `revlog` is append-only (Hard Rule 8), so no undo
 * ever deletes a review log row: "delete everything" removes the cards and leaves their log rows
 * in place, the same as an ordinary card or deck delete (`revlog.card_id` has no foreign key, so
 * the leftover rows break nothing). Reviewed cards (a card with `reps > 0` or any `revlog` row) are
 * never deleted unless the person chose "delete everything": with `keep-reviewed` they move into
 * the deck named {@link KEPT_DECK_NAME} first.
 * The deck delete writes the same sync tombstone as the ordinary deck delete, so other devices
 * drop the deck too.
 */
import { and, eq, gt, inArray, or, sql } from 'drizzle-orm'
import {
  KEPT_DECK_NAME,
  planImportUndo,
  type ImportUndoMode,
  type ImportUndoPlan,
} from '@learning-hub/core/capture/import-undo'
import { getDb, type LearningHubDB } from '../client'
import { cards, decks, revlog } from '../schema'
import { computeRecordNaturalKey } from '../sync'
import { recordDeletionTombstone } from './sync-meta'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: Date }

/** Rows per IN (...) list: far below SQLite's bound-parameter limit. */
const CHUNK = 400

/** What the dialog shows before anything is deleted. */
export interface ImportUndoPreview {
  deckId: number
  deckName: string
  cardCount: number
  reviewedCount: number
  plan: ImportUndoPlan
}

export type ImportUndoResult =
  | { ok: true; removed: number; kept: number; keptDeckId: number | null; deckName: string }
  | { ok: false; reason: 'not-found' | 'not-an-import' | 'window-closed' }

/** Card ids of the deck with review history: a rep counted, or a log row written. */
function reviewedIds(db: LearningHubDB, deckId: number): number[] {
  return db
    .select({ id: cards.id })
    .from(cards)
    .where(
      and(
        eq(cards.deckId, deckId),
        or(gt(cards.reps, 0), inArray(cards.id, db.select({ id: revlog.cardId }).from(revlog))),
      ),
    )
    .all()
    .map((r) => r.id)
}

/** Count the deck's cards and its reviewed cards, and say whether undo is allowed. */
export function previewImportUndo(deckId: number, opts: Opts = {}): ImportUndoPreview | null {
  const db = opts.db ?? getDb()
  const deck = db.select().from(decks).where(eq(decks.id, deckId)).get()
  if (!deck) return null
  const cardCount =
    db
      .select({ n: sql<number>`count(*)` })
      .from(cards)
      .where(eq(cards.deckId, deckId))
      .get()?.n ?? 0
  const reviewedCount = reviewedIds(db, deckId).length
  return {
    deckId,
    deckName: deck.name,
    cardCount,
    reviewedCount,
    plan: planImportUndo({
      description: deck.description,
      reviewedCount,
      now: opts.now ?? new Date(),
    }),
  }
}

/** Run the undo. `keep-reviewed` is a plain delete when no card has been reviewed. */
export function undoImport(
  scope: { readonly workspaceId: string | null },
  deckId: number,
  mode: ImportUndoMode,
  opts: Opts = {},
): ImportUndoResult {
  const db = opts.db ?? getDb()
  if (scope === undefined || scope === null)
    throw new Error(
      "undoImport: a write needs a scope and the caller passed none (MIG-002, #2421). Pass { workspaceId } - null means the install's own content.",
    )
  const workspaceId = scope.workspaceId ?? null
  const preview = previewImportUndo(deckId, opts)
  if (!preview) return { ok: false, reason: 'not-found' }
  if (!preview.plan.allowed) return { ok: false, reason: preview.plan.reason }

  const reviewed = mode === 'keep-reviewed' ? reviewedIds(db, deckId) : []
  const naturalKey = computeRecordNaturalKey('decks', { name: preview.deckName })
  let keptDeckId: number | null = null
  let removed = 0

  withTransaction((tx) => {
    if (reviewed.length > 0) {
      const existing = tx.select().from(decks).where(eq(decks.name, KEPT_DECK_NAME)).get()
      keptDeckId =
        existing?.id ??
        tx
          .insert(decks)
          .values({
            workspaceId,
            name: KEPT_DECK_NAME,
            emoji: '📥',
            description: 'Reviewed cards kept from an undone import',
          })
          .returning({ id: decks.id })
          .all()[0]!.id
      for (let i = 0; i < reviewed.length; i += CHUNK) {
        tx.update(cards)
          .set({ deckId: keptDeckId })
          .where(inArray(cards.id, reviewed.slice(i, i + CHUNK)))
          .run()
      }
    }
    // What is left in the deck is deleted. Review log rows are never touched (append-only), so in
    // delete-all the history of the deleted cards stays in `revlog`.
    const rest = tx
      .select({ id: cards.id })
      .from(cards)
      .where(eq(cards.deckId, deckId))
      .all()
      .map((r) => r.id)
    for (let i = 0; i < rest.length; i += CHUNK) {
      const ids = rest.slice(i, i + CHUNK)
      tx.delete(cards).where(inArray(cards.id, ids)).run()
    }
    removed = rest.length
    tx.delete(decks).where(eq(decks.id, deckId)).run()
  }, db)
  if (naturalKey) recordDeletionTombstone('decks', naturalKey)

  return {
    ok: true,
    removed,
    kept: reviewed.length,
    keptDeckId,
    deckName: preview.deckName,
  }
}
