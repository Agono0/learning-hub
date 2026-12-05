import type { Migration } from './runner'

/**
 * 325, study sessions (spec 19 file 04, PLN-132).
 *
 * One row per study sitting. `block_id` is the planner block the session was started from (plain
 * text, no foreign key: blocks live in another lane's table), null for a queue or unlinked start.
 * `minutes` is the tracked work time; breaks never count toward it. `corrected` is set when a
 * correction changed the times (PLN-133), so the weekly figure can say how much was corrected.
 * `deleted_at` is a soft delete: a deleted session keeps its row so its audit rows stay readable.
 * Device-local (sync.ts SKIP_TABLES). Additive and idempotent.
 */
export const studySessionsMigration: Migration = {
  id: 325,
  name: 'study-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "study_sessions" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "block_id" TEXT,
      "course_id" INTEGER,
      "deck_id" INTEGER,
      "started_at" TEXT NOT NULL,
      "ended_at" TEXT,
      "planned_minutes" INTEGER NOT NULL DEFAULT 0,
      "minutes" INTEGER NOT NULL DEFAULT 0,
      "cards_done" INTEGER NOT NULL DEFAULT 0,
      "interval_count" INTEGER NOT NULL DEFAULT 0,
      "corrected" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "study_sessions_started_idx" ON "study_sessions" ("started_at");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "study_sessions_block_idx" ON "study_sessions" ("block_id");`,
    )
  },
}
