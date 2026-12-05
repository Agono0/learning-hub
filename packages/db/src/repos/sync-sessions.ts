/**
 * Learning HUB, local sync session repository (migration 423, spec 26 LSYN-002 rule 2, LSYN-004).
 *
 * Storage only. The session state machine in `@learning-hub/core` decides the states and produces
 * exactly one record per terminal session; this keeps that record so the sheet's history survives a
 * restart, and answers the two questions the UI asks: what happened lately, and what did the last
 * exchange with this device do.
 *
 * Rules encoded here:
 * - One row per session id. Recording the same session twice is a no-op, not a second row.
 * - Reads are newest first and never invent a row for a session that did not happen.
 * - `pruneSyncSessions` drops records past the retention window.
 */
import { desc, eq, lt } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { syncSessions, type SyncSessionRow } from '../schema'

type Opts = { db?: LearningHubDB }

/** A terminal session as the recorder reports it, plus the merge counts when it finished. */
export interface SyncSessionRecordInput {
  id: string
  peerId: string
  transport: string
  role: 'host' | 'guest'
  state: 'done' | 'failed'
  startedAt: number
  endedAt: number
  bytesIn?: number
  bytesOut?: number
  lastAckedChunk?: number | null
  lastErrorCode?: string | null
  lastErrorMessage?: string | null
  inserted?: number
  updated?: number
  tombstoned?: number
  cardsToReplay?: number
}

/** Records one terminal session. Idempotent on the session id. */
export function recordSyncSession(input: SyncSessionRecordInput, opts: Opts = {}): SyncSessionRow {
  const db = opts.db ?? getDb()
  const existing = db.select().from(syncSessions).where(eq(syncSessions.id, input.id)).get()
  if (existing) return existing
  return db
    .insert(syncSessions)
    .values({
      id: input.id,
      peerId: input.peerId,
      transport: input.transport,
      role: input.role,
      state: input.state,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      bytesIn: input.bytesIn ?? 0,
      bytesOut: input.bytesOut ?? 0,
      lastAckedChunk: input.lastAckedChunk ?? null,
      lastErrorCode: input.lastErrorCode ?? null,
      lastErrorMessage: input.lastErrorMessage ?? null,
      inserted: input.inserted ?? 0,
      updated: input.updated ?? 0,
      tombstoned: input.tombstoned ?? 0,
      cardsToReplay: input.cardsToReplay ?? 0,
    })
    .returning()
    .get()
}

export interface ListSyncSessionsOptions extends Opts {
  peerId?: string
  limit?: number
}

/** Terminal sessions, newest first. */
export function listSyncSessions(opts: ListSyncSessionsOptions = {}): SyncSessionRow[] {
  const db = opts.db ?? getDb()
  const limit = Math.max(1, Math.min(opts.limit ?? 50, 200))
  const rows = opts.peerId
    ? db
        .select()
        .from(syncSessions)
        .where(eq(syncSessions.peerId, opts.peerId))
        .orderBy(desc(syncSessions.endedAt))
        .all()
    : db.select().from(syncSessions).orderBy(desc(syncSessions.endedAt)).all()
  return rows.slice(0, limit)
}

/** The newest session with one device, or undefined when the two have never exchanged. */
export function latestSyncSessionFor(peerId: string, opts: Opts = {}): SyncSessionRow | undefined {
  return listSyncSessions({ ...opts, peerId, limit: 1 })[0]
}

/** Drops records older than a retention window; returns how many went. */
export function pruneSyncSessions(opts: Opts & { before: number }): number {
  const db = opts.db ?? getDb()
  const stale = db.select().from(syncSessions).where(lt(syncSessions.endedAt, opts.before)).all()
  if (stale.length === 0) return 0
  db.delete(syncSessions).where(lt(syncSessions.endedAt, opts.before)).run()
  return stale.length
}
