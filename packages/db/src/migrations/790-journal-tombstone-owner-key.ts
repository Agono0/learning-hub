import type { Migration } from './runner'

/**
 * A journal tombstone remembers whose day it was (#7775). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * 783 gave `journal_entries` an owner, so two people can each keep a journal on the same day. The
 * once-per-day XP award did not follow it: the tombstone a delete leaves was keyed on the date alone
 * (`date:<day>:type:`), and `upsertJournalEntry` reads that key to decide whether the day has already
 * been paid. One key per date meant the second person to journal on a day was paid nothing, because
 * the first person's delete had already recorded the award for that date, and one person's delete
 * could suppress the other person's award.
 *
 * The key now names the owner (`date:<day>:owner:<userId>:type:`), and this rewrites the tombstones
 * written under the old shape onto the new one. Left alone, they would match nothing, every deleted
 * day would look unpaid, and whoever rewrote that day would earn its XP a second time - the exact
 * farming the tombstone exists to stop.
 *
 * They belong to `'default'`, the install owner's id: before 783 the install held one journal, the
 * CLI and MCP write as `'default'`, and `worldUserId(principal)` gives the install owner that same
 * id, so every tombstone written before this migration is the install owner's. This is the one place
 * the old rows can be attributed without inventing anything, because a tombstone names no author and
 * the install had exactly one.
 *
 * Data only, no DDL. Idempotent by shape: only keys that do not already name an owner are touched, so
 * a second run is a no-op, and a rewrite that would collide with a key already present is skipped
 * rather than aborting the migration on the table's unique `(table_name, record_key)`.
 *
 * Not knowable from the repository: how many rows this touches on a given install. It is the journal
 * tombstones whose key predates this shape, and the migration is correct at zero, which is the case on
 * a fresh database and on any install that never deleted a journal day.
 */
export const journalTombstoneOwnerKeyMigration: Migration = {
  id: 790,
  name: 'journal-tombstone-owner-key',
  up(ctx) {
    const hasTable = ctx.raw
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'sync_tombstones'")
      .get()
    // A database that has never synced holds no tombstone table. There is nothing to rewrite, and
    // creating one here would be this migration inventing a schema the sync layer owns.
    if (!hasTable) return
    ctx.raw.exec(`
      UPDATE "sync_tombstones"
         SET "record_key" = replace("record_key", ':type:', ':owner:default:type:')
       WHERE "table_name" = 'journal_entries'
         AND "record_key" LIKE 'date:%:type:'
         AND "record_key" NOT LIKE '%:owner:%'
         AND NOT EXISTS (
           SELECT 1
             FROM "sync_tombstones" AS "other"
            WHERE "other"."table_name" = 'journal_entries'
              AND "other"."record_key" =
                  replace("sync_tombstones"."record_key", ':type:', ':owner:default:type:')
         );
    `)
  },
}
