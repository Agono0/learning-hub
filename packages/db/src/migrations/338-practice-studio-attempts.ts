import type { Migration } from './runner'

/**
 * 338, practice studio attempts (specs 42 and 43, lane A12).
 *
 * One append-only row per answered item, numbered in order inside its session and removed only with the
 * session it belongs to. Device-local (sync.ts SKIP_TABLES). Additive and idempotent.
 */
export const practiceStudioAttemptsMigration: Migration = {
  id: 338,
  name: 'practice-studio-attempts',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "practice_studio_attempts" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "session_id" TEXT NOT NULL REFERENCES "practice_studio_sessions"("id") ON DELETE CASCADE,
      "owner_id" TEXT NOT NULL,
      "seq" INTEGER NOT NULL,
      "item_key" TEXT NOT NULL,
      "score" REAL NOT NULL,
      "hints_used" INTEGER NOT NULL DEFAULT 0,
      "latency_ms" INTEGER NOT NULL,
      "confidence" REAL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "practice_studio_attempts_session_seq_uq" ON "practice_studio_attempts" ("session_id", "seq");`,
    )
  },
}
