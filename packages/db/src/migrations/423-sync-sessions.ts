import type { Migration } from './runner'

/**
 * 423, local sync session records (lane L26, spec 26-local-sync LSYN-002 rule 2).
 *
 * One row per terminal session: what the exchange was, how long it ran, how many bytes went each
 * way, the last chunk the peer acknowledged, the failure code when it failed, and the merge counts
 * it finished with. The session state machine in `@learning-hub/core` already produces exactly this
 * shape at its terminal state; until now the web route kept it in a memory ring that a restart
 * erased, so the sheet's history was only as old as the process.
 *
 * Device-local on purpose: a session is this device's own account of one exchange, and another
 * device's record of the same session is its own. The table is on the sync skip list and out of
 * backups, like the other trust and discovery tables in this lane.
 *
 * Additive and idempotent; id 423 is inside the block the integration lead reserved for this lane.
 */
export const syncSessionsMigration: Migration = {
  id: 423,
  name: 'sync-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sync_sessions" (
      "id" TEXT PRIMARY KEY,
      "peer_id" TEXT NOT NULL,
      "transport" TEXT NOT NULL,
      "role" TEXT NOT NULL,
      "state" TEXT NOT NULL,
      "started_at" INTEGER NOT NULL,
      "ended_at" INTEGER NOT NULL,
      "bytes_in" INTEGER NOT NULL DEFAULT 0,
      "bytes_out" INTEGER NOT NULL DEFAULT 0,
      "last_acked_chunk" INTEGER,
      "last_error_code" TEXT,
      "last_error_message" TEXT,
      "inserted" INTEGER NOT NULL DEFAULT 0,
      "updated" INTEGER NOT NULL DEFAULT 0,
      "tombstoned" INTEGER NOT NULL DEFAULT 0,
      "cards_to_replay" INTEGER NOT NULL DEFAULT 0
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "sync_sessions_peer_ended_idx" ON "sync_sessions" ("peer_id", "ended_at");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "sync_sessions_ended_idx" ON "sync_sessions" ("ended_at");`,
    )
  },
}
