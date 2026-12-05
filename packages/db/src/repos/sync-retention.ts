/**
 * Retention for the device-local sync history (lane L26, spec 26 LSYN-030 and folder 41 storage
 * pressure).
 *
 * Two things grow for as long as this device keeps syncing: `sync_events`, the stream a listener
 * resumes from, and `sync_sessions`, this device's record of each exchange. Sessions already had a
 * window (`pruneSyncSessions`). The stream had none, and a stream with no window is the slowest kind
 * of unbounded growth there is: a few hundred rows a day, invisible until the file is large.
 *
 * Three rules shape what happens here, because retention that surprises you is worse than none:
 *
 * 1. **The newest rows are never pruned.** A listener resumes from a cursor into the stream and the
 *    peers screen shows the last exchanges. `keepNewest` is a floor under that window, not a target.
 * 2. **Only rows older than the cutoff go,** judged by the row's own timestamp. A clock that moved
 *    backwards prunes less, never more.
 * 3. **It says what it did.** Every call returns counts, so a caller can log them and a test can
 *    assert a changed state instead of the absence of a throw.
 *
 * A cursor left pointing into the pruned region is deliberately not repaired: the listener will find
 * its cursor older than the stream and report the gap, which is the behaviour the stream is built
 * around (see `held-event-listener.ts`). Silently moving a cursor forward would hide the gap.
 *
 * Both tables are device-local, so pruning is a local decision no peer can observe.
 */
import { and, asc, count, desc, lt } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { syncEvents, syncListenerCursors, syncSessions } from '../schema'
import { pruneSyncSessions } from './sync-sessions'

type Opts = { db?: LearningHubDB }

const DAY = 24 * 60 * 60 * 1000

/** Events are kept for 30 days, and the newest 500 survive regardless of age. */
export const SYNC_EVENT_RETENTION_MS = 30 * DAY
export const SYNC_EVENT_KEEP_NEWEST = 500
/** Session records are kept for 90 days, and the newest 50 survive regardless of age. */
export const SYNC_SESSION_RETENTION_MS = 90 * DAY
export const SYNC_SESSION_KEEP_NEWEST = 50

export interface PruneResult {
  /** Rows removed. */
  deleted: number
  /** Rows left behind. */
  kept: number
  /** The cutoff actually applied (epoch ms). */
  cutoff: number
}

export interface PruneOptions extends Opts {
  /** Rows whose timestamp is older than this many ms are candidates. */
  olderThanMs: number
  /** Never prune the newest N rows, whatever their age. */
  keepNewest?: number
  /** Clock override, for tests. */
  now?: number
}

/**
 * Prunes old events without cutting into the newest `keepNewest`. The seq of the oldest protected
 * row is the hard floor: nothing at or above it is deleted even when it is old, which is what keeps
 * a listener's resumable window intact.
 */
export function pruneSyncEvents(options: PruneOptions): PruneResult {
  const db = options.db ?? getDb()
  const now = options.now ?? Date.now()
  const cutoff = now - options.olderThanMs
  const keepNewest = Math.max(0, options.keepNewest ?? SYNC_EVENT_KEEP_NEWEST)

  const floor =
    keepNewest > 0
      ? (db
          .select({ seq: syncEvents.seq })
          .from(syncEvents)
          .orderBy(desc(syncEvents.seq))
          .limit(1)
          .offset(keepNewest - 1)
          .get()?.seq ?? null)
      : null

  // Strictly below the floor: the floor row itself is one of the rows that must survive, so a
  // device whose newest events are all old still keeps `keepNewest` of them.
  const where =
    floor === null
      ? lt(syncEvents.at, cutoff)
      : and(lt(syncEvents.at, cutoff), lt(syncEvents.seq, floor))
  const removed = db.delete(syncEvents).where(where).run()
  const kept = db.select({ n: count() }).from(syncEvents).get()?.n ?? 0
  return { deleted: removed.changes, kept, cutoff }
}

export interface PruneHistoryOptions extends Opts {
  /** Clock override, for tests. */
  now?: number
  eventRetentionMs?: number
  eventKeepNewest?: number
  sessionRetentionMs?: number
  sessionKeepNewest?: number
}

export interface PruneHistoryResult {
  events: PruneResult
  /** Session rows removed, from the existing window in `sync-sessions.ts`. */
  sessionsDeleted: number
}

/**
 * One sweep over both histories. Sessions go through the window that already exists in
 * `sync-sessions.ts`, so there is one definition of when a session record expires rather than two.
 */
export function pruneSyncHistory(options: PruneHistoryOptions = {}): PruneHistoryResult {
  const db = options.db ?? getDb()
  const now = options.now ?? Date.now()
  const events = pruneSyncEvents({
    db,
    now,
    olderThanMs: options.eventRetentionMs ?? SYNC_EVENT_RETENTION_MS,
    keepNewest: options.eventKeepNewest ?? SYNC_EVENT_KEEP_NEWEST,
  })
  const sessionCutoff = now - (options.sessionRetentionMs ?? SYNC_SESSION_RETENTION_MS)
  const sessionsDeleted = pruneSyncSessions({ db, before: sessionCutoff })
  return { events, sessionsDeleted }
}

/**
 * Forgets the sync history outright: every event and every session record on this device. Listener
 * cursors are left where they are on purpose, so a listener finds its cursor ahead of an empty
 * stream and reports the gap rather than quietly resuming at nothing. This is what "clear sync
 * history" calls, and it never touches synced content.
 */
export function clearSyncHistory(opts: Opts = {}): {
  deletedEvents: number
  deletedSessions: number
} {
  const db = opts.db ?? getDb()
  const deletedEvents = db.delete(syncEvents).run().changes
  const deletedSessions = db.delete(syncSessions).run().changes
  return { deletedEvents, deletedSessions }
}

/**
 * Listeners whose stored cursor no longer points into the stream.
 *
 * Retention creates this risk, so retention has to report it: once rows below a cursor are gone, the
 * listener's next poll finds a cursor older than the stream. That is the gap the listener already
 * knows how to report, but until it polls nobody sees it. This is the check that lets a screen say
 * "a listener lost its place" instead of waiting for the next sync to discover it.
 */
export interface ListenerGap {
  listener: string
  /** The cursor as stored, unparsed. */
  cursor: string
  /** The oldest event still in the stream, or null when the stream is empty. */
  oldestSeq: number | null
  /** True when the cursor points below the oldest event: the listener missed events. */
  behind: boolean
  /** True when the cursor does not parse as a stream cursor at all. */
  unreadable: boolean
}

export function listenerGapReport(opts: Opts = {}): ListenerGap[] {
  const db = opts.db ?? getDb()
  const oldestSeq =
    db.select({ seq: syncEvents.seq }).from(syncEvents).orderBy(asc(syncEvents.seq)).limit(1).get()
      ?.seq ?? null
  return db
    .select({ listener: syncListenerCursors.listener, cursor: syncListenerCursors.cursor })
    .from(syncListenerCursors)
    .all()
    .map((row) => {
      const match = /^seq:(\d+)$/.exec(row.cursor)
      if (!match) {
        return {
          listener: row.listener,
          cursor: row.cursor,
          oldestSeq,
          behind: false,
          unreadable: true,
        }
      }
      const seq = Number(match[1])
      return {
        listener: row.listener,
        cursor: row.cursor,
        oldestSeq,
        behind: oldestSeq !== null && seq < oldestSeq - 1,
        unreadable: false,
      }
    })
}

/**
 * How much sync history each recent day added, newest day last. A device that syncs daily and a
 * device that has not synced in a month look identical in a single count; this is the series that
 * shows the difference, and it is what the history section plots.
 */
export interface SyncActivityDay {
  /** Local day, `YYYY-MM-DD`. */
  day: string
  events: number
  sessions: number
}

function dayKey(at: number): string {
  const date = new Date(at)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function syncActivitySeries(
  options: Opts & { days?: number; now?: number } = {},
): SyncActivityDay[] {
  const db = options.db ?? getDb()
  const days = Math.max(1, Math.min(options.days ?? 14, 90))
  const now = options.now ?? Date.now()
  const since = now - days * 24 * 60 * 60 * 1000

  const buckets = new Map<string, SyncActivityDay>()
  for (let index = days - 1; index >= 0; index -= 1) {
    const key = dayKey(now - index * 24 * 60 * 60 * 1000)
    buckets.set(key, { day: key, events: 0, sessions: 0 })
  }

  for (const row of db.select({ at: syncEvents.at }).from(syncEvents).all()) {
    if (row.at < since || row.at > now) continue
    const bucket = buckets.get(dayKey(row.at))
    if (bucket) bucket.events += 1
  }
  for (const row of db.select({ at: syncSessions.endedAt }).from(syncSessions).all()) {
    if (row.at < since || row.at > now) continue
    const bucket = buckets.get(dayKey(row.at))
    if (bucket) bucket.sessions += 1
  }

  return [...buckets.values()]
}

export interface SyncStorageReport {
  events: { count: number; oldestAt: number | null; newestAt: number | null }
  sessions: { count: number; oldestAt: number | null; newestAt: number | null }
  /** Listener cursors held; each one is a place in the stream something is resuming from. */
  listeners: number
}

/** What the device-local sync history currently holds, for a settings line or a log. */
export function syncStorageReport(opts: Opts = {}): SyncStorageReport {
  const db = opts.db ?? getDb()
  const eventCount = db.select({ n: count() }).from(syncEvents).get()?.n ?? 0
  const oldestEvent =
    db.select({ at: syncEvents.at }).from(syncEvents).orderBy(asc(syncEvents.seq)).limit(1).get()
      ?.at ?? null
  const newestEvent =
    db.select({ at: syncEvents.at }).from(syncEvents).orderBy(desc(syncEvents.seq)).limit(1).get()
      ?.at ?? null
  const sessionCount = db.select({ n: count() }).from(syncSessions).get()?.n ?? 0
  const oldestSession =
    db
      .select({ at: syncSessions.endedAt })
      .from(syncSessions)
      .orderBy(asc(syncSessions.endedAt))
      .limit(1)
      .get()?.at ?? null
  const newestSession =
    db
      .select({ at: syncSessions.endedAt })
      .from(syncSessions)
      .orderBy(desc(syncSessions.endedAt))
      .limit(1)
      .get()?.at ?? null
  const listeners = db.select({ n: count() }).from(syncListenerCursors).get()?.n ?? 0
  return {
    events: { count: eventCount, oldestAt: oldestEvent, newestAt: newestEvent },
    sessions: { count: sessionCount, oldestAt: oldestSession, newestAt: newestSession },
    listeners,
  }
}
