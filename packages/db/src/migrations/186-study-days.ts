import type { Migration } from './runner'

/**
 * 186, study days (lane L6, spec 19 file 04, PLN-134 and PLN-135).
 *
 * One row per study day (the learner-zone day with the day-start boundary applied, `YYYY-MM-DD`). It keeps what
 * the day closed with: minutes planned, focus minutes done, reviews done, and what the learner did with the
 * close-out (closed, skipped, or nothing yet) with the optional answer. The catch-up backlog and the missed-day
 * count are derived from these rows, plus the saved plan for days nobody opened the planner.
 *
 * Syncs. The natural key is the day (sync.ts `computeRecordNaturalKey`), the unique index on `day` lets a
 * merge match the same day across devices, and `updated_at` is the last-write-wins clock. Numbers only ever go
 * up inside a day on the writing side, so a stale device cannot erase work. Additive and idempotent.
 */
export const studyDaysMigration: Migration = {
  id: 186,
  name: 'study-days',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "study_days" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "day" TEXT NOT NULL,
      "planned_minutes" INTEGER NOT NULL DEFAULT 0,
      "done_minutes" INTEGER NOT NULL DEFAULT 0,
      "reviews_done" INTEGER NOT NULL DEFAULT 0,
      "close_status" TEXT,
      "close_prompt" TEXT,
      "close_answer" TEXT,
      "closed_at" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "study_days_day_uq" ON "study_days" ("day");`)
  },
}
