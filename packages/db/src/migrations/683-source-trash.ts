import type { Migration } from './runner'

/**
 * 683, reading source trash (section 5 slice S5-RV5j).
 *
 * Deleting a reading source used to be a hard delete. The whole source is now kept here for 30 days
 * (`expires_at`) as one JSON snapshot: the source row, its highlights (with their card links), its
 * SQ3R sessions and its book rows (book, chapters, pages). Restore puts them back together; the
 * purge removes expired rows only. Device-local (sync.ts SKIP_TABLES). Additive and idempotent.
 */
export const sourceTrashMigration: Migration = {
  id: 683,
  name: 'source-trash',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "source_trash" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "source_id" INTEGER NOT NULL,
      "title" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "snapshot_json" TEXT NOT NULL,
      "highlight_count" INTEGER NOT NULL DEFAULT 0,
      "deleted_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "source_trash_expires_idx" ON "source_trash" ("expires_at");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "source_trash_source_idx" ON "source_trash" ("source_id");`,
    )
  },
}
