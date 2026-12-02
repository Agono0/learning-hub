import type { Migration } from './runner'

/**
 * 512, highlight trash (spec 18.51 VRS-002 and VRS-008, lane L6).
 *
 * Deleting a highlight leaves a permanent sync tombstone, so the whole row is kept here for 30
 * days (`expires_at`) and can be put back. The purge removes expired rows only, never tombstones.
 * Device-local (sync.ts SKIP_TABLES). Additive and idempotent.
 */
export const highlightTrashMigration: Migration = {
  id: 512,
  name: 'highlight-trash',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "highlight_trash" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "source_id" INTEGER NOT NULL,
      "row_json" TEXT NOT NULL,
      "deleted_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "highlight_trash_expires_idx" ON "highlight_trash" ("expires_at");`,
    )
  },
}
