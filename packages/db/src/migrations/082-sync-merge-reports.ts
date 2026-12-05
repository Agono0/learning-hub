/**
 * 082, device-local merge report log (spec 12-history-sync HIS-880 to HIS-885).
 *
 * Reserved block 082 to 087 belongs to lane L4. Additive; nothing else changes.
 *
 *   sync_merge_reports  one row per merge of a backup or sync snapshot into this device:
 *                       the five counters mergeBackup returns, when, from where, and the
 *                       failure message when the merge was refused. No row content.
 *
 * The table is device-local (sync.ts SKIP_TABLES): it says what happened on this device.
 */
import type { Migration } from './runner'

export const syncMergeReportsMigration: Migration = {
  id: 82,
  name: 'sync-merge-reports',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sync_merge_reports" (
      "id" TEXT PRIMARY KEY,
      "at" INTEGER NOT NULL,
      "source" TEXT NOT NULL,
      "ok" INTEGER NOT NULL,
      "tables_processed" INTEGER NOT NULL DEFAULT 0,
      "inserted" INTEGER NOT NULL DEFAULT 0,
      "updated" INTEGER NOT NULL DEFAULT 0,
      "tombstoned" INTEGER NOT NULL DEFAULT 0,
      "rescheduled_cards" INTEGER NOT NULL DEFAULT 0,
      "error" TEXT
    );`)
    ctx.createIndex('sync_merge_reports_at_idx', 'sync_merge_reports', ['at'])
  },
}
