import type { Migration } from './runner'

/**
 * 783, whose journal entry it is (#7736). Number allocated in `docs/migrations/reserved.md`.
 *
 * `journal_entries` had no owner column at all: id, date, mood, the four text fields and the AI
 * insight. `journal/weekly` read every entry for the week, `/api/journal` read and deleted by day
 * key alone, the dashboard asked whether "the" day's entry existed and the coach read the last
 * seven days, so on an install with more than one seat every seat read every person's journal,
 * which is the most private text the app holds. The day key was also unique across the whole
 * install, so a second person could not journal on a day someone else already had.
 *
 * One nullable `user_id`, plus the day key split in two: `journal_date_idx` becomes partial over the
 * unattributed rows, and `journal_date_owner_uq` is unique on `(user_id, date)` for the attributed
 * ones. A unique index over a nullable column does not constrain two NULLs, so without the split the
 * old constraint would simply be gone; with it, one entry per person per day holds for the rows that
 * have an owner and the legacy rows keep the key they were written under.
 *
 * No backfill, and rows written before this column become invisible. That is a deliberate departure
 * from the rule that pre-existing rows belong to the install owner, and it is the owner's decision
 * recorded on the issue: a journal entry is personal text, this column cannot say who wrote it, and
 * showing it to the wrong person is worse than showing it to nobody. The consequence is stated on
 * #7736 - entries written before this migration stop appearing, and no export recovers them.
 *
 * Additive and idempotent: `addColumn` checks before it acts, the drop is guarded by IF EXISTS, and
 * both indexes are created only when missing, so a fresh database (which gets the column and both
 * indexes from the schema) runs this as a no-op.
 */
export const journalEntryOwnerMigration: Migration = {
  id: 783,
  name: 'journal-entry-owner',
  up(ctx) {
    ctx.addColumn('journal_entries', 'user_id', 'TEXT')
    ctx.raw.exec('DROP INDEX IF EXISTS journal_date_idx')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS journal_date_idx ON journal_entries (date) WHERE "user_id" IS NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS journal_date_owner_uq ON journal_entries (user_id, date) WHERE "user_id" IS NOT NULL',
    )
  },
}
