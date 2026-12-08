import type { Migration } from './runner'

/**
 * 812, the session a person moves to their other device (spec 08 file 29, AMB-2902, F22). Number
 * allocated in `docs/migrations/reserved.md`.
 *
 * One new table, additive and idempotent. It holds the four facts `MovedSession` carries and nothing
 * else: no scene, no sound, no note, because those stay on the device that made them. Keyed on the
 * actor rather than a workspace, because both devices in a move belong to one person. The claim
 * instant is what stops a second device taking the same move; there is no expiry, because the offer
 * stays good and the elapsed position is what says how far the session got.
 */
export const focusSessionMovesMigration: Migration = {
  id: 812,
  name: 'focus-session-moves',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "focus_session_moves" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "actor_id" TEXT NOT NULL,
      "elapsed_seconds" INTEGER NOT NULL,
      "subject" TEXT,
      "break_interval_min" INTEGER NOT NULL,
      "break_length_min" INTEGER,
      "published_at_ms" INTEGER NOT NULL,
      "claimed_at_ms" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "focus_session_moves_actor_idx" ON "focus_session_moves" ("actor_id", "published_at_ms");`,
    )
  },
}
