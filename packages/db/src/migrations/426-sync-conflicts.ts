import type { Migration } from './runner'

/**
 * 426, merge conflicts this device kept a record of (lane L26, spec 26 LSYN-033).
 *
 * A sync merges two devices' edits. Most disagreements resolve silently by last-write-wins, but a
 * prose field changed on both sides inside the conflict window is surfaced, and once the session
 * response is gone there is nothing left to look at: the person is told in a toast and the losing
 * value is lost with it. This table keeps that record, so a conflict can be read and settled after
 * the session that produced it has ended.
 *
 * Device-local: a conflict is this device's account of an exchange it took part in, and a peer keeps
 * its own. Additive and idempotent; 426 is the last id in the block reserved for this lane.
 */
export const syncConflictsMigration: Migration = {
  id: 426,
  name: 'sync-conflicts',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sync_conflicts" (
      "id" TEXT PRIMARY KEY,
      "session_id" TEXT NOT NULL,
      "peer_id" TEXT NOT NULL,
      "subject_table" TEXT NOT NULL,
      "subject_id" TEXT NOT NULL,
      "field" TEXT NOT NULL,
      "winner" TEXT NOT NULL,
      "local_value" TEXT,
      "remote_value" TEXT,
      "created_at" INTEGER NOT NULL,
      "resolved_at" INTEGER,
      "resolution" TEXT
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "sync_conflicts_unresolved_idx" ON "sync_conflicts" ("resolved_at", "created_at");`,
    )
  },
}
