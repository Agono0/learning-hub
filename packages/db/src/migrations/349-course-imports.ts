import type { Migration } from './runner'

/**
 * 349, course import runs (spec 20.6, LMS-070).
 *
 * One row per confirmed bundle import: which manifest, which course it became, how many units and
 * lessons were created, how many files the manifest did not name, and the size of the bundle the
 * author confirmed. The row is written in the same transaction as the import, so a failed import
 * leaves neither a course nor a run record. Additive and idempotent.
 */
export const courseImportsMigration: Migration = {
  id: 349,
  name: 'course-imports',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "course_imports" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "manifest_name" TEXT NOT NULL,
      "course_id" INTEGER,
      "course_slug" TEXT NOT NULL,
      "unit_count" INTEGER NOT NULL,
      "lesson_count" INTEGER NOT NULL,
      "skipped_count" INTEGER NOT NULL DEFAULT 0,
      "byte_size" INTEGER NOT NULL DEFAULT 0,
      "author_id" TEXT,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "course_imports_created_idx" ON "course_imports" ("created_at");`,
    )
  },
}
