import type { Migration } from './runner'

/**
 * 199, exam system profiles (lane L8, spec 24/01 ARE-001 to ARE-006).
 *
 * Three tables: `exam_profiles` (one regional paper format as data),
 * `exam_profile_versions` (an append-only snapshot per saved version, so an
 * attempt keeps the paper it was sat under) and `exam_attempts` (one sitting,
 * with the assembled paper, the answers and the score stored on the row).
 *
 * Additive and idempotent. No existing table or column changes.
 */
export const examProfilesMigration: Migration = {
  id: 199,
  name: 'exam-profiles',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "exam_profiles" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "name_en" TEXT NOT NULL,
      "name_ar" TEXT NOT NULL,
      "region_tag" TEXT NOT NULL DEFAULT 'any',
      "language" TEXT NOT NULL DEFAULT 'ar',
      "source_note" TEXT NOT NULL DEFAULT '',
      "config" TEXT NOT NULL,
      "version" INTEGER NOT NULL DEFAULT 1,
      "origin" TEXT NOT NULL DEFAULT 'user',
      "preset_id" TEXT,
      "archived_at" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "exam_profiles_archived_idx" ON "exam_profiles" ("archived_at");`,
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "exam_profile_versions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "profile_id" INTEGER NOT NULL REFERENCES "exam_profiles" ("id") ON DELETE CASCADE,
      "version" INTEGER NOT NULL,
      "config" TEXT NOT NULL,
      "hash" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "exam_profile_versions_profile_version_uq" ON "exam_profile_versions" ("profile_id", "version");`,
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "exam_attempts" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "profile_id" INTEGER NOT NULL REFERENCES "exam_profiles" ("id"),
      "profile_version" INTEGER NOT NULL,
      "config_snapshot" TEXT NOT NULL,
      "paper" TEXT NOT NULL,
      "answers" TEXT NOT NULL DEFAULT '[]',
      "status" TEXT NOT NULL DEFAULT 'running',
      "started_at" TEXT NOT NULL,
      "ends_at" TEXT NOT NULL,
      "submitted_at" TEXT,
      "score" TEXT,
      "passed" INTEGER,
      "band_name_en" TEXT,
      "band_name_ar" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "exam_attempts_profile_idx" ON "exam_attempts" ("profile_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "exam_attempts_status_idx" ON "exam_attempts" ("status");`,
    )
  },
}
