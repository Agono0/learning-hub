import type { Migration } from './runner'

/**
 * 297, marketplace moderation actions (spec 07.03 MKT-202, MKT-205).
 *
 * One additive table for every review decision: hide, restore, remove, takedown and the appeal that
 * followed it. Kept for a year for audit (MKT-205 rule 7), synced by `action_id` so the record of who
 * decided what survives a device change. Idempotent.
 */
export const libraryActionsMigration: Migration = {
  id: 297,
  name: 'library-actions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "library_actions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "action_id" TEXT NOT NULL,
      "item_id" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "reason" TEXT,
      "note" TEXT,
      "reviewer" TEXT NOT NULL,
      "appeal_of" TEXT,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "library_actions_action_id_uq" ON "library_actions" ("action_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "library_actions_item_idx" ON "library_actions" ("item_id", "created_at");`,
    )
  },
}
