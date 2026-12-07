/**
 * Learning HUB, local sync history-event stream (migration 424, spec 26 LSYN-030).
 *
 * Append-only, ordered by `seq`, read with a cursor. Three properties matter and each is a rule
 * here rather than a convention:
 *
 * 1. **References, not copies.** An event names the table, the row and the columns that moved. The
 *    record is still the only place a value lives, so nothing here can drift from it.
 * 2. **A cursor a listener can resume from, with a bound.** `readSyncEvents` never returns more
 *    than the cap, and always says whether more is waiting, so a listener that was away for a day
 *    pages through instead of asking for everything.
 * 3. **Failures are visible.** An append is one transaction and throws on failure; a cursor that
 *    cannot be parsed, or that points past the end of the stream, is an error rather than a silent
 *    clamp. A gap nobody hears about is how a feature gets built on missing events.
 */
import { asc, desc, eq, gt } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { syncEvents, type SyncEventRow } from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB }

/** Most events one read may return, whatever a caller asks for. */
export const SYNC_EVENT_PAGE_LIMIT = 200

export interface SyncEventInput {
  /** Stable event id; appending the same id twice is a no-op, not a duplicate. */
  id: string
  kind: string
  subjectTable: string
  subjectId: string
  /** Column names that changed. Empty means "this row arrived". */
  changed?: readonly string[]
  peerId?: string | null
  /** Hybrid logical clock of the change, for ordering across devices. */
  hlc: number
  at: number
}

/** An opaque cursor: `seq:<n>`, the last event a listener has seen. */
export type SyncEventCursor = string

export function formatSyncEventCursor(seq: number): SyncEventCursor {
  if (!Number.isInteger(seq) || seq < 0) {
    throw new Error(`sync events: cursor seq ${seq} is not a non-negative integer`)
  }
  return `seq:${seq}`
}

/** Parses a cursor; anything malformed throws, because guessing a position invents a gap. */
export function parseSyncEventCursor(cursor: string): number {
  const match = /^seq:(\d+)$/.exec(cursor.trim())
  if (!match) throw new Error(`sync events: malformed cursor "${cursor}"`)
  const seq = Number(match[1])
  if (!Number.isSafeInteger(seq)) throw new Error(`sync events: cursor "${cursor}" is out of range`)
  return seq
}

/** Appends one event. Idempotent on the event id; throws rather than dropping anything. */
export function appendSyncEvent(input: SyncEventInput, opts: Opts = {}): SyncEventRow {
  const db = opts.db ?? getDb()
  const existing = db.select().from(syncEvents).where(eq(syncEvents.id, input.id)).get()
  if (existing) return existing
  return db
    .insert(syncEvents)
    .values({
      id: input.id,
      kind: input.kind,
      subjectTable: input.subjectTable,
      subjectId: input.subjectId,
      changed: JSON.stringify(input.changed ?? []),
      peerId: input.peerId ?? null,
      hlc: input.hlc,
      at: input.at,
    })
    .returning()
    .get()
}

/** Appends a batch in one transaction: all of them land, or none and the caller hears about it. */
export function appendSyncEvents(inputs: readonly SyncEventInput[], opts: Opts = {}): number {
  if (inputs.length === 0) return 0
  const db = opts.db ?? getDb()
  let appended = 0
  withTransaction((tx) => {
    for (const input of inputs) {
      const existing = tx.select().from(syncEvents).where(eq(syncEvents.id, input.id)).get()
      if (existing) continue
      tx.insert(syncEvents)
        .values({
          id: input.id,
          kind: input.kind,
          subjectTable: input.subjectTable,
          subjectId: input.subjectId,
          changed: JSON.stringify(input.changed ?? []),
          peerId: input.peerId ?? null,
          hlc: input.hlc,
          at: input.at,
        })
        .run()
      appended += 1
    }
  }, db)
  return appended
}

export interface SyncEventPage {
  events: SyncEventRow[]
  /** Pass back to resume exactly after the last event of this page. */
  nextCursor: SyncEventCursor
  /** True when the stream holds more than this page returned. */
  hasMore: boolean
}

export interface ReadSyncEventsOptions extends Opts {
  /** Resume after this cursor; omit to read from the beginning. */
  cursor?: SyncEventCursor | null
  /** Page size; capped at SYNC_EVENT_PAGE_LIMIT. */
  limit?: number
}

/**
 * Reads one page of events after a cursor. A cursor past the newest event is an error, not an empty
 * page: it means the listener and the stream disagree, and that disagreement is the thing a silent
 * empty result would hide.
 */
export function readSyncEvents(options: ReadSyncEventsOptions = {}): SyncEventPage {
  const db = options.db ?? getDb()
  const requested = options.limit ?? SYNC_EVENT_PAGE_LIMIT
  const limit = Math.max(1, Math.min(Math.floor(requested), SYNC_EVENT_PAGE_LIMIT))
  const after = options.cursor ? parseSyncEventCursor(options.cursor) : 0
  const newestSeq =
    db.select({ seq: syncEvents.seq }).from(syncEvents).orderBy(desc(syncEvents.seq)).limit(1).get()
      ?.seq ?? 0
  if (after > newestSeq) {
    throw new Error(
      `sync events: cursor ${after} is past the newest event ${newestSeq}; the stream lost position`,
    )
  }
  const rows = db
    .select()
    .from(syncEvents)
    .where(gt(syncEvents.seq, after))
    .orderBy(asc(syncEvents.seq))
    .limit(limit + 1)
    .all()
  const page = rows.slice(0, limit)
  return {
    events: page,
    nextCursor: formatSyncEventCursor(page.at(-1)?.seq ?? after),
    hasMore: rows.length > limit,
  }
}

/** The newest seq in the stream, or 0 when it is empty. */
export function newestSyncEventSeq(opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  return (
    db.select({ seq: syncEvents.seq }).from(syncEvents).orderBy(desc(syncEvents.seq)).limit(1).get()
      ?.seq ?? 0
  )
}

/**
 * Whether the row an event names is present now. The table name is checked against sqlite_master
 * before it is quoted into SQL, so a name that is not a real table answers false instead of
 * reaching the database. A table with no `id` column cannot answer for a subject id, and answers
 * false rather than throwing: the stream only names rows, so "not present" is the honest answer.
 */
export function hasSyncSubject(table: string, id: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const handle = db.$client
  const known = handle
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table)
  if (!known) return false
  try {
    const row = handle
      .prepare(`SELECT 1 FROM "${table}" WHERE CAST(id AS TEXT) = ? LIMIT 1`)
      .get(id)
    return Boolean(row)
  } catch {
    return false
  }
}
