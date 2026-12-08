import type { Migration, MigrationContext } from './runner'

/**
 * 814, a streak belongs to a person (#8276's sibling; its own issue). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * `streaks` is a single-row table - its own comment says so - with `current`, `best`,
 * `last_active_date`, `freezes`, `weekend_amulet` and nothing that names a person. Every read in the
 * tree is `select().from(streaks).limit(1)` (`quests`, `reminders`, `social`, `stats`,
 * `review-service`, `weekly`, `analytics/consistency`, `streaks`), so every seat in a workspace shares
 * one streak: one member's review day advances another member's current count, spends another
 * member's freezes, and consumes the one weekend amulet.
 *
 * This is the column and the seat key, and nothing else. No reader or writer passes a learner yet, so
 * every row keeps behaving exactly as it does today: NULL is the install's own row, which is what the
 * single row has always been. The wiring (each read asking for the caller's row, `updateStreak`
 * taking the seat from the principal) is the next change and needs this one first.
 *
 * **No backfill.** The one existing row is a blend of whoever used the install, and nothing on it says
 * whose day advanced it; a guess would hand one person another's streak, which is the same mistake as
 * handing over someone's XP. A one-seat install's row is its own history and stays the row it reads.
 *
 * The install's own half is deliberately not given a unique index: SQLite treats every NULL as
 * distinct, so a unique index over `learner_id` constrains nothing there, and the only non-null
 * discriminator this table has is `id`, which the primary key already covers. "At most one row per
 * seat" is a constraint for the rows that name a seat, and the NULL half stays what today's writer
 * makes it (read, then insert if absent). Said here rather than left as an index that looks like a
 * guarantee and is not one.
 *
 * Additive and idempotent by shape.
 */
const MIGRATION = 'streaks-learner'

export const streaksLearnerMigration: Migration = {
  id: 814,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    if (!ctx.hasTable('streaks')) return
    ctx.addColumn('streaks', 'learner_id', 'TEXT')
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "streaks_learner_uq"
      ON "streaks" ("learner_id")
      WHERE "learner_id" IS NOT NULL;`)
  },
}
