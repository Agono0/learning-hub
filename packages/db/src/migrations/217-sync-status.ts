/**
 * 217, device-local sync status record and per-table merge details (spec 12-history-sync
 * HIS-033 status fields and HIS-049 sync diagnostics).
 *
 * Reserved block 217 to 222 belongs to lane L4. Additive; nothing else changes.
 *
 *   sync_status               one row (id = 1) per device: when sync last tried and succeeded,
 *                             the last classified error, the key version in use and the last
 *                             push's payload size and per-table row counts. Never row content.
 *   sync_merge_reports.details  per-table inserted/updated/tombstoned/conflict counts and
 *                             durations for the merge the row describes (HIS-049 rule 1).
 *
 * Both are device-local: they say what happened on this device. The sync skip/strip lists are
 * extended by the integrator (lane L4 does not edit shared lists).
 */
import type { Migration } from './runner'

export const syncStatusMigration: Migration = {
  id: 217,
  name: 'sync-status',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sync_status" (
      "id" INTEGER PRIMARY KEY,
      "last_attempt_at" TEXT,
      "last_attempt_action" TEXT,
      "last_success_at" TEXT,
      "last_error_at" TEXT,
      "last_error_code" TEXT,
      "last_error_message" TEXT,
      "key_version" INTEGER,
      "encryption_enabled" integer NOT NULL DEFAULT false,
      "provider" TEXT NOT NULL DEFAULT 'none',
      "recent_errors" TEXT NOT NULL DEFAULT '[]',
      "last_push_at" TEXT,
      "last_push_payload_bytes" INTEGER,
      "last_push_tables" TEXT,
      "updated_at" TEXT NOT NULL DEFAULT ''
    );`)
    ctx.addColumn('sync_merge_reports', 'details', 'TEXT')
  },
}
