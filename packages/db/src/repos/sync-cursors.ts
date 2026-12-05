/**
 * Where each listener stopped in the history-event stream (migration 425, spec 26 LSYN-030).
 *
 * The rule this file exists for: a listener with no cursor has no continuity, and saying that is
 * better than resuming from the newest event. `readSyncCursor` therefore returns `null` rather than
 * a default, and nothing here ever invents a position.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { syncListenerCursors } from '../schema'

type Opts = { db?: LearningHubDB }

/** The cursor a listener last committed, or null when it has none. */
export function readSyncCursor(listener: string, opts: Opts = {}): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(syncListenerCursors)
    .where(eq(syncListenerCursors.listener, listener))
    .get()
  return row?.cursor ?? null
}

/** Records the cursor a listener has committed. Idempotent: the newest write wins. */
export function writeSyncCursor(
  listener: string,
  cursor: string,
  at = Date.now(),
  opts: Opts = {},
) {
  const db = opts.db ?? getDb()
  db.insert(syncListenerCursors)
    .values({ listener, cursor, updatedAt: at })
    .onConflictDoUpdate({
      target: syncListenerCursors.listener,
      set: { cursor, updatedAt: at },
    })
    .run()
}

/** Drops a listener's position, so the next poll reports that it has no continuity. */
export function clearSyncCursor(listener: string, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  db.delete(syncListenerCursors).where(eq(syncListenerCursors.listener, listener)).run()
}
