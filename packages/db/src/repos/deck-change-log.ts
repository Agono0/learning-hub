/**
 * A deck's change log, stored (spec 10.52 CHS-001 to CHS-003).
 *
 * The words are rendered once, at write time, in the reader's locale, and stored: a line is a
 * statement about the past, so it must not change its wording because the reader switched
 * languages later. Paging is keyset over (created_at, id), newest first, through the shared cursor
 * contract, so an old deck's history never arrives as one endless page.
 *
 * Nothing here writes a line for a review or a grade: `assertLoggable` in core refuses those, and
 * this module's callers only ever pass the shape-changing kinds.
 */
import { and, desc, eq, lt, or, sql } from 'drizzle-orm'
import {
  changeCursor,
  changeLine,
  clampHistoryRetentionDays,
  type DeckChangeFacts,
  type DeckChangeKind,
  type DeckChangeRow,
} from '@learning-hub/core/decks/change-log'
import { decodeCursor } from '@learning-hub/core/publicapi'
import { getDb, type LearningHubDB } from '../client'
import { deckChangeLog } from '../schema'

type Db = LearningHubDB

export interface RecordDeckChangeInput {
  deckId: number
  kind: DeckChangeKind
  facts?: DeckChangeFacts
  /** The reader's locale; the stored line keeps the words they will read. */
  locale?: string
  /** Null in a solo learner's workspace: there is nobody to distinguish. */
  actorId?: string | null
  at?: string
}

/** Appends one line, rendering its plain words from the kind and facts. */
export function recordDeckChange(input: RecordDeckChangeInput, db: Db = getDb()): DeckChangeRow {
  const at = input.at ?? new Date().toISOString()
  const summary = changeLine(input.kind, input.facts ?? {}, input.locale ?? 'en')
  const [row] = db
    .insert(deckChangeLog)
    .values({
      deckId: input.deckId,
      kind: input.kind,
      summary,
      count: input.facts?.count ?? 0,
      actorId: input.actorId ?? null,
      createdAt: at,
    })
    .returning()
    .all()
  return toRow(row!)
}

function toRow(row: typeof deckChangeLog.$inferSelect): DeckChangeRow {
  return {
    id: row.id,
    deckId: row.deckId,
    kind: row.kind as DeckChangeKind,
    summary: row.summary,
    count: row.count,
    actorId: row.actorId ?? null,
    createdAt: row.createdAt,
  }
}

export interface ListDeckChangesInput {
  deckId: number
  cursor?: string
  limit?: number
}

/**
 * One page of lines, newest first. A tampered or foreign cursor is reported as `bad_cursor` and the
 * route turns that into a 422, never a strange page.
 */
export function listDeckChanges(
  input: ListDeckChangesInput,
  db: Db = getDb(),
): { items: DeckChangeRow[]; next: string | null } | { error: 'bad_cursor' } {
  const limit = Math.min(100, Math.max(1, Math.floor(input.limit ?? 25)))
  const where = [eq(deckChangeLog.deckId, input.deckId)]
  if (input.cursor !== undefined) {
    const pos = decodeCursor(input.cursor)
    if (!pos) return { error: 'bad_cursor' }
    // Cursor time is negated (newest first in ascending cursor space); recover the real instant.
    const at = new Date(-pos.t).toISOString()
    const id = Number(pos.id)
    const older = or(
      lt(deckChangeLog.createdAt, at),
      and(eq(deckChangeLog.createdAt, at), lt(deckChangeLog.id, id)),
    )
    if (older) where.push(older)
  }
  const rows = db
    .select()
    .from(deckChangeLog)
    .where(and(...where))
    .orderBy(desc(deckChangeLog.createdAt), desc(deckChangeLog.id))
    .limit(limit + 1)
    .all()
  const page = rows.slice(0, limit).map(toRow)
  const last = page[page.length - 1]
  const next = rows.length > limit && last ? changeCursor(last) : null
  return { items: page, next }
}

/** Every line of one deck, for the tests and for a full export into the lossless archive. */
export function allDeckChanges(deckId: number, db: Db = getDb()): DeckChangeRow[] {
  return db
    .select()
    .from(deckChangeLog)
    .where(eq(deckChangeLog.deckId, deckId))
    .orderBy(desc(deckChangeLog.createdAt), desc(deckChangeLog.id))
    .all()
    .map(toRow)
}

/**
 * Retention (CHS-003 rule 1). Until the workspace retention settings and their job exist (RET-001 is
 * not built), the period is the fixed default core states, and the view's footer names it, because a
 * history that silently truncates is a history that lies.
 */
export function pruneDeckChanges(
  input: { deckId?: number; keepDays?: number | null; now?: string } = {},
  db: Db = getDb(),
): number {
  const days = clampHistoryRetentionDays(input.keepDays)
  const nowMs = Date.parse(input.now ?? new Date().toISOString())
  const cutoff = new Date(nowMs - days * 86_400_000).toISOString()
  const where = [lt(deckChangeLog.createdAt, cutoff)]
  if (input.deckId !== undefined) where.push(eq(deckChangeLog.deckId, input.deckId))
  const result = db
    .delete(deckChangeLog)
    .where(and(...where))
    .run()
  return Number(result.changes ?? 0)
}

/** Deck deletion takes the log with it (CHS-003 rule 4); the FK cascades, and this makes it explicit. */
export function deleteDeckChanges(deckId: number, db: Db = getDb()): number {
  const result = db.delete(deckChangeLog).where(eq(deckChangeLog.deckId, deckId)).run()
  return Number(result.changes ?? 0)
}

/** Count of lines for a deck, without reading them. */
export function countDeckChanges(deckId: number, db: Db = getDb()): number {
  const [row] = db
    .select({ n: sql<number>`count(*)` })
    .from(deckChangeLog)
    .where(eq(deckChangeLog.deckId, deckId))
    .all()
  return Number(row?.n ?? 0)
}
