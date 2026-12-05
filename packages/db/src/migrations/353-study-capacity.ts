import type { Migration } from './runner'

/**
 * 353, study capacity and per-day ceilings (spec 19/03, PLN-126).
 *
 * The learner's study hours per weekday and the separate per-day review ceiling, on the settings
 * row every planner already reads. `study_hours` is a JSON array of seven entries, Sunday first,
 * each `{"startMinute":540,"endMinute":1260}` or null for a day with no capacity; minutes are
 * wall-clock minutes of the learner's own day, so a daylight-saving change does not move them.
 * `review_ceiling` is the exam-prep reviews-per-day ceiling, a different budget from study hours.
 * Additive and idempotent.
 */
export const studyCapacityMigration: Migration = {
  id: 353,
  name: 'study-capacity',
  up(ctx) {
    // A database created from the current schema already has both columns, and a partial fixture
    // may not have the table at all, so both the table and each column are guarded.
    if (!ctx.hasTable('user_settings')) return
    if (!ctx.hasColumn('user_settings', 'study_hours')) {
      ctx.raw.exec(
        `ALTER TABLE "user_settings" ADD COLUMN "study_hours" TEXT NOT NULL DEFAULT '[{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260}]';`,
      )
    }
    if (!ctx.hasColumn('user_settings', 'review_ceiling')) {
      ctx.raw.exec(
        `ALTER TABLE "user_settings" ADD COLUMN "review_ceiling" INTEGER NOT NULL DEFAULT 30;`,
      )
    }
  },
}
