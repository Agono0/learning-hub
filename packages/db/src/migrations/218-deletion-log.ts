/**
 * 218, the deletion log (spec 12-history-sync HIS-073).
 *
 * Id 218 was allocated to lane L4 by the integration lead. Additive; nothing else changes.
 *
 *   deletion_log  one row per deletion: type, title, time and the trash entry id when one
 *                 exists. Titles only, never content (HIS-073 rule 6). Rows rotate out after
 *                 30 days to match trash retention (rule 2). Device-local: the sync skip/strip
 *                 lists are extended by the integrator (lane L4 does not edit shared lists).
 */
import type { Migration } from './runner'

export const deletionLogMigration: Migration = {
  id: 218,
  name: 'deletion-log',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "deletion_log" (
      "id" TEXT PRIMARY KEY,
      "item_type" TEXT NOT NULL,
      "item_id" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "deleted_at" INTEGER NOT NULL,
      "trash_entry_id" TEXT,
      "permanent" integer NOT NULL DEFAULT false
    );`)
    ctx.raw.exec(
      'CREATE INDEX IF NOT EXISTS "deletion_log_deleted_at_idx" ON "deletion_log" ("deleted_at")',
    )
  },
}
