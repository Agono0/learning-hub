/**
 * 089, upload quarantine (spec 11.55, PRM-590 to PRM-593).
 *
 * One additive table, `file_scan_states`: the scan state of a file, when its scan was queued, and
 * the recorded transitions from pending to clean, blocked or unscannable. Keyed by the file id so
 * it needs no change to the file tables, and written in the same transaction that queues a scan.
 *
 * Number from this lane's block (088 to 093).
 */
import type { Migration } from './runner'

export const fileScanStatesMigration: Migration = {
  id: 89,
  name: 'file-scan-states',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "file_scan_states" (
      "file_id" TEXT PRIMARY KEY,
      "workspace_id" TEXT,
      "state" TEXT NOT NULL,
      "queued_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "transitions" TEXT NOT NULL,
      "reason" TEXT
    );`)
    ctx.createIndex('file_scan_states_state_idx', 'file_scan_states', ['state', 'queued_at'])
    ctx.createIndex('file_scan_states_ws_idx', 'file_scan_states', ['workspace_id'])
  },
}
