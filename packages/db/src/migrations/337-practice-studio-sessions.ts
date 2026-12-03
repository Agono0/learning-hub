import type { Migration } from './runner'

/**
 * 337, practice studio sessions (specs 42 and 43, lane A12).
 *
 * One row per sitting of retrieval practice run under load and scaffolding controls. `owner_id` is the
 * verified principal's actor id. Device-local (sync.ts SKIP_TABLES). Additive and idempotent: the table and
 * its indexes are created only when missing, and no existing table is touched.
 */
export const practiceStudioSessionsMigration: Migration = {
  id: 337,
  name: 'practice-studio-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "practice_studio_sessions" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "owner_id" TEXT NOT NULL,
      "studio" TEXT NOT NULL,
      "topic" TEXT NOT NULL,
      "controls_json" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'active',
      "started_at" TEXT NOT NULL,
      "completed_at" TEXT,
      "evaluation_json" TEXT
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "practice_studio_sessions_owner_started_idx" ON "practice_studio_sessions" ("owner_id", "started_at");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "practice_studio_sessions_owner_studio_idx" ON "practice_studio_sessions" ("owner_id", "studio");`,
    )
  },
}
