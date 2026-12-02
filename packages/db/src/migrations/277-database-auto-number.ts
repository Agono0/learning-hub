import type { Migration } from './runner'

/**
 * 277, auto-number counters (DBS-191 rule 2). One row per database holding the last number handed
 * out, so a number is allocated inside the row-insert transaction: a failed insert never consumes
 * one, and a deleted row keeps its number (rule 3).
 *
 * New table only. Nothing existing is rewritten, every database starts at 0 (so its first row is
 * 1), and the step is idempotent. A database with no counter row yet needs no backfill: the reader
 * treats a missing row as 0, so only the first row that needs a number writes one.
 */
export const databaseAutoNumberMigration: Migration = {
  id: 277,
  name: 'database-auto-number',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS db_auto_counters (
        database_id TEXT PRIMARY KEY NOT NULL,
        last_value INTEGER NOT NULL DEFAULT 0
      );
    `)
  },
}
