import type { Migration } from './runner'

/**
 * 201, academic year calendars as data (lane L8, spec 24/06 ARE-081).
 *
 * Three tables: `academic_calendars` (one user-entered or workspace-shared
 * school year; the app ships no national calendar data), `academic_periods`
 * (its named terms, breaks and exam windows) and `academic_calendar_versions`
 * (an append-only snapshot per saved version, so a plan anchored to a period
 * survives an edit, ARE-081 rule 4).
 *
 * Additive and idempotent. No existing table or column changes.
 */
export const academicCalendarsMigration: Migration = {
  id: 201,
  name: 'academic-calendars',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "academic_calendars" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "name_en" TEXT NOT NULL,
      "name_ar" TEXT NOT NULL,
      "region_tag" TEXT NOT NULL DEFAULT 'any',
      "source_note" TEXT NOT NULL DEFAULT '',
      "version" INTEGER NOT NULL DEFAULT 1,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "academic_periods" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "calendar_id" INTEGER NOT NULL REFERENCES "academic_calendars" ("id") ON DELETE CASCADE,
      "name_en" TEXT NOT NULL,
      "name_ar" TEXT NOT NULL,
      "start_date" TEXT NOT NULL,
      "end_date" TEXT NOT NULL,
      "position" INTEGER NOT NULL DEFAULT 0
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "academic_periods_calendar_idx" ON "academic_periods" ("calendar_id");`,
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "academic_calendar_versions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "calendar_id" INTEGER NOT NULL REFERENCES "academic_calendars" ("id") ON DELETE CASCADE,
      "version" INTEGER NOT NULL,
      "periods" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "academic_calendar_versions_calendar_version_uq" ON "academic_calendar_versions" ("calendar_id", "version");`,
    )
  },
}
