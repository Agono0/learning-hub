/**
 * 444, the record of who changed a course and when (spec 21 LMS-167).
 *
 * Authoring had no trail: a course could change and nobody could say who did it. This table keeps
 * one row per change, append-only, so a correction is a new row rather than an edit. It carries the
 * course, the version the change belongs to, the actor, the action and what the action touched, and
 * it deletes with the course. Additive, idempotent.
 */
import type { Migration } from './runner'

export const authoringLogMigration: Migration = {
  id: 444,
  name: 'authoring-log',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "authoring_log" (
      "id" integer PRIMARY KEY AUTOINCREMENT,
      "course_id" integer NOT NULL REFERENCES "courses"("id") ON DELETE CASCADE,
      "version" text,
      "actor_id" text NOT NULL,
      "action" text NOT NULL,
      "target_kind" text,
      "target_id" text,
      "at" text NOT NULL
    )`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "authoring_log_course_idx" ON "authoring_log" ("course_id", "at")`,
    )
  },
}
