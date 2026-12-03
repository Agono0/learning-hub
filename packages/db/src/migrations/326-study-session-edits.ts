import type { Migration } from './runner'

/**
 * 326, study session edits (spec 19 file 04, PLN-133).
 *
 * The audit row for a time correction or deletion: the session's values before and after, a reason
 * from the short list and an optional note. Append-only; the repository has no update or delete.
 * Device-local (sync.ts SKIP_TABLES). Additive and idempotent.
 */
export const studySessionEditsMigration: Migration = {
  id: 326,
  name: 'study-session-edits',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "study_session_edits" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      "session_id" TEXT NOT NULL,
      "before_json" TEXT NOT NULL,
      "after_json" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "note" TEXT NOT NULL DEFAULT '',
      "at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "study_session_edits_session_idx" ON "study_session_edits" ("session_id");`,
    )
  },
}
