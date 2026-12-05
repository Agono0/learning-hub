/**
 * 088, sessions (spec 11.31, PRM-350 to PRM-356).
 *
 * One additive table, `user_sessions`: the row a signed-in session is, with the two clocks the
 * product checks (absolute lifetime from first sign-in, idle window reset by any request), the
 * device label and coarse region the list shows, the revocation stamp, and the "stay signed in"
 * choice. Device-local by design (sync.ts SKIP_TABLES): a session belongs to the device that
 * holds it, and merging another device's row would resurrect an ended session.
 *
 * Number from this lane's block (088 to 093). Fresh databases get the table from `schema.ts`;
 * this brings an existing one up without touching a row.
 */
import type { Migration } from './runner'

export const userSessionsMigration: Migration = {
  id: 88,
  name: 'user-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "user_sessions" (
      "id" TEXT PRIMARY KEY,
      "actor_id" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "device_label" TEXT NOT NULL,
      "region" TEXT,
      "created_at" TEXT NOT NULL,
      "last_seen_at" TEXT NOT NULL,
      "absolute_expires_at" TEXT NOT NULL,
      "revoked_at" TEXT,
      "revoked_reason" TEXT,
      "persistent" INTEGER NOT NULL DEFAULT 0
    );`)
    ctx.createIndex('user_sessions_actor_seen_idx', 'user_sessions', ['actor_id', 'last_seen_at'])
    ctx.createIndex('user_sessions_actor_idx', 'user_sessions', ['actor_id'])
  },
}
