/**
 * 083, device-local merge conflict log (spec 12-history-sync HIS-040 and HIS-047).
 *
 * Block 082 to 087 belongs to lane L4. Additive.
 *
 *   sync_merge_conflicts  one row per last-write-wins decision with differing content: table,
 *                         winner, differing column names, both timestamps. No values, no keys.
 */
import type { Migration } from './runner'

export const syncMergeConflictsMigration: Migration = {
  id: 83,
  name: 'sync-merge-conflicts',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sync_merge_conflicts" (
      "id" TEXT PRIMARY KEY,
      "report_id" TEXT,
      "at" INTEGER NOT NULL,
      "table_name" TEXT NOT NULL,
      "winner" TEXT NOT NULL,
      "columns" TEXT NOT NULL,
      "incoming_at" TEXT NOT NULL,
      "local_at" TEXT NOT NULL
    );`)
    ctx.createIndex('sync_merge_conflicts_at_idx', 'sync_merge_conflicts', ['at'])
  },
}
