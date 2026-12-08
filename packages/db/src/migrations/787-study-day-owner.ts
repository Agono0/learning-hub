import type { Migration } from './runner'

/**
 * 787, whose study day it is (#7803). Number allocated in `docs/migrations/reserved.md`.
 *
 * `study_days` had no owner column at all: id, day, the three numbers, the close-out status, prompt,
 * answer and timestamps. Two consequences, and the second is the one that bites:
 *
 * - `studyDaysRepo.listStudyDays` returns every row in the window, so every seat reads every seat's
 *   ledger and every seat's close-out answer, which is free text a learner wrote about their own day;
 * - `study_days_day_uq` is unique on `day` alone, install-wide, so a second seat cannot keep a study
 *   day at all on a date someone else already has.
 *
 * One nullable `user_id`, plus the day key split in two: `study_days_day_uq` becomes partial over the
 * unattributed rows and `study_days_owner_uq` is unique on `(user_id, day)` for the attributed ones.
 * A unique index over a nullable column does not constrain two NULLs, so without the split the old
 * one-row-per-day rule would silently vanish for every pre-787 row; with it, one row per person per
 * day holds for the rows that have an owner and the legacy rows keep the key they were written under.
 *
 * No backfill, and rows written before this column become invisible. That is the same deliberate
 * departure 783 made for `journal_entries`, for the same reason: a close-out answer is personal text,
 * this column cannot say who wrote it, and showing it to the wrong person is worse than showing it to
 * nobody. Entries written before this migration stop appearing, and no export recovers them.
 *
 * Additive and idempotent: `addColumn` checks before it acts, the drop is guarded by IF EXISTS, and
 * both indexes are created only when missing, so a fresh database (which gets the column and both
 * indexes from the schema) runs this as a no-op.
 */
export const studyDayOwnerMigration: Migration = {
  id: 787,
  name: 'study-day-owner',
  up(ctx) {
    ctx.addColumn('study_days', 'user_id', 'TEXT')
    ctx.raw.exec('DROP INDEX IF EXISTS study_days_day_uq')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS study_days_day_uq ON study_days (day) WHERE "user_id" IS NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS study_days_owner_uq ON study_days (user_id, day) WHERE "user_id" IS NOT NULL',
    )
  },
}
