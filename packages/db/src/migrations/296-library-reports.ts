import type { Migration } from './runner'

/**
 * 296, marketplace reports (spec 07.03 MKT-202).
 *
 * One additive table for the reports a learner files against a library item. Synced by `report_id`,
 * with a unique index on (item_id, reporter_key) so one key counts once per item however many times
 * it asks. `engaged` records that the reporter had installed or opened the item, which is what the
 * auto-hide threshold counts. Idempotent.
 */
export const libraryReportsMigration: Migration = {
  id: 296,
  name: 'library-reports',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "library_reports" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "report_id" TEXT NOT NULL,
      "item_id" TEXT NOT NULL,
      "reporter_key" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "note" TEXT,
      "engaged" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "library_reports_report_id_uq" ON "library_reports" ("report_id");`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "library_reports_one_per_key_uq" ON "library_reports" ("item_id", "reporter_key");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "library_reports_item_idx" ON "library_reports" ("item_id", "created_at");`,
    )
  },
}
