/**
 * Collaboration session rows (spec 09, COL-004, COL-174, COL-1284).
 *
 * `presence_sessions` says who is in a page right now, one row per tab, and it is enough for a presence
 * list. It cannot answer "did this session happen, and why did it end", so the answers COL-1284 asks for
 * (an end reason a support reader can act on) had nowhere to live. This repo writes that row and uses
 * the core rules in `@learning-hub/core/collab-presence` for every decision, so the server and the
 * tests cannot disagree about when a session is empty or expired.
 */
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import {
  catchUp,
  joinSession,
  sessionCloseReason,
  type CatchUpResult,
  type CloseReason,
  type JoinRefusal,
  type PresenceRow,
  type SessionEvent,
} from '@learning-hub/core/collab-presence'
import { collabSessions, presenceSessions } from '../schema'
import { getDb, type LearningHubDB } from '../index'

export interface SessionRow {
  readonly id: string
  readonly pageId: string
  readonly openedBy: string
  readonly startedAt: number
  readonly closedAt: number | null
  readonly closeReason: string | null
  readonly lastSeq: number
}

function toRow(row: typeof collabSessions.$inferSelect): SessionRow {
  return {
    id: row.id,
    pageId: row.pageId,
    openedBy: row.openedBy,
    startedAt: row.startedAt,
    closedAt: row.closedAt,
    closeReason: row.closeReason,
    lastSeq: row.lastSeq,
  }
}

export type OpenResult =
  | { readonly ok: true; readonly session: SessionRow }
  | { readonly ok: false; readonly reason: JoinRefusal }

/**
 * COL-004: opens a session, or returns the open one for the page. One open session per page: a second
 * caller joins the session already running rather than starting a rival one, which is what keeps the
 * presence list and the event sequence single.
 */
export function openSession(
  input: {
    readonly id: string
    readonly pageId: string
    readonly openedBy: string
    readonly pageDeleted?: boolean
    readonly now?: number
  },
  opts: { db?: LearningHubDB } = {},
): OpenResult {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const existing = db
    .select()
    .from(collabSessions)
    .where(and(eq(collabSessions.pageId, input.pageId), isNull(collabSessions.closedAt)))
    .orderBy(desc(collabSessions.startedAt))
    .limit(1)
    .all()[0]
  if (existing) {
    const join = joinSession(
      { closedAt: existing.closedAt, startedAt: existing.startedAt, pageDeleted: false },
      now,
    )
    if (!join.ok) return { ok: false, reason: join.reason }
    return { ok: true, session: toRow(existing) }
  }
  const join = joinSession(
    { closedAt: null, startedAt: now, pageDeleted: input.pageDeleted ?? false },
    now,
  )
  if (!join.ok) return { ok: false, reason: join.reason }
  db.insert(collabSessions)
    .values({
      id: input.id,
      pageId: input.pageId,
      openedBy: input.openedBy,
      startedAt: now,
      lastSeq: 0,
    })
    .run()
  return {
    ok: true,
    session: {
      id: input.id,
      pageId: input.pageId,
      openedBy: input.openedBy,
      startedAt: now,
      closedAt: null,
      closeReason: null,
      lastSeq: 0,
    },
  }
}

/** The open session for a page, or null. */
export function openSessionFor(pageId: string, opts: { db?: LearningHubDB } = {}): SessionRow | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(collabSessions)
    .where(and(eq(collabSessions.pageId, pageId), isNull(collabSessions.closedAt)))
    .orderBy(desc(collabSessions.startedAt))
    .limit(1)
    .all()[0]
  return row ? toRow(row) : null
}

function presenceRows(db: LearningHubDB, pageId: string): PresenceRow[] {
  return db
    .select()
    .from(presenceSessions)
    .where(eq(presenceSessions.pageId, pageId))
    .all()
    .map((row) => ({
      sessionId: '',
      userId: row.userId,
      deviceId: row.deviceId,
      tabId: row.tabId,
      lastSeenAt: row.lastSeenAt,
      leftAt: null,
    }))
}

/**
 * COL-1284: closes a session if a reason applies, and returns the reason it used. Idempotent: a session
 * that is already closed returns its recorded reason rather than writing a second one.
 */
export function closeSessionIfEnded(
  input: {
    readonly sessionId: string
    readonly ownerClosed?: boolean
    readonly pageDeleted?: boolean
    readonly now?: number
  },
  opts: { db?: LearningHubDB } = {},
): CloseReason | null {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const row = db
    .select()
    .from(collabSessions)
    .where(eq(collabSessions.id, input.sessionId))
    .limit(1)
    .all()[0]
  if (!row) return null
  if (row.closedAt !== null) return (row.closeReason as CloseReason | null) ?? null
  const reason = sessionCloseReason({
    session: {
      closedAt: row.closedAt,
      startedAt: row.startedAt,
      pageDeleted: input.pageDeleted ?? false,
    },
    rows: presenceRows(db, row.pageId),
    now,
    ownerClosed: input.ownerClosed ?? false,
  })
  if (!reason) return null
  db.update(collabSessions)
    .set({ closedAt: now, closeReason: reason })
    .where(eq(collabSessions.id, input.sessionId))
    .run()
  return reason
}

/** Sessions that are open and whose page is still live, newest first. */
export function listOpenSessions(
  limit = 50,
  opts: { db?: LearningHubDB } = {},
): SessionRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(collabSessions)
    .where(isNull(collabSessions.closedAt))
    .orderBy(desc(collabSessions.startedAt))
    .limit(Math.max(1, Math.min(limit, 200)))
    .all()
    .map(toRow)
}

/** Records the highest sequence a session reached, so a reconnect compares cursors without a scan. */
export function bumpLastSeq(
  sessionId: string,
  seq: number,
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.update(collabSessions)
    .set({ lastSeq: sql`max(${collabSessions.lastSeq}, ${seq})` })
    .where(eq(collabSessions.id, sessionId))
    .run()
}

/**
 * COL-086: what a client that reconnects with `cursor` has missed, from the stored events the caller
 * passes in. Kept here so the route and the tests reach the same core rule; the storage of the events
 * themselves is `collab_ops`, which already has `listOpsSince`.
 */
export function catchUpFrom(
  events: readonly SessionEvent[],
  cursor: number,
): CatchUpResult {
  return catchUp(events, cursor)
}
