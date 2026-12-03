import type { Migration } from './runner'

/**
 * 425, listener cursors for the history-event stream (lane L26, spec 26-local-sync LSYN-030).
 *
 * A listener that reads the stream has to remember where it stopped, or it either re-reads
 * everything on every poll or, worse, resumes from the newest event and pretends it saw what it
 * skipped. This table is that memory: one row per listener name, the cursor it last committed.
 *
 * It is deliberately not a queue and not a cache. It holds a position and the time it was written,
 * so a listener that finds no row knows it has no continuity and can say so instead of guessing.
 *
 * Device-local: a position in THIS device's stream means nothing on a peer. Additive and
 * idempotent; id 425 is inside the block the integration lead reserved for this lane.
 */
export const syncListenerCursorsMigration: Migration = {
  id: 425,
  name: 'sync-listener-cursors',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sync_listener_cursors" (
      "listener" TEXT PRIMARY KEY,
      "cursor" TEXT NOT NULL,
      "updated_at" INTEGER NOT NULL
    );`)
  },
}
