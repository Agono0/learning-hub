import type { Migration } from './runner'

/**
 * 673, ink regions (section 6 slice Q, spec 18.55 ZNE-001..008).
 *
 * One row per region: a rectangle in page fractions with a kind and a label, stored with the ink page it
 * marks (`page_key` matches `ink_pages.page_key`). `region_key` is the client region id, unique per page, so a
 * retried save is idempotent and sync merges by `page:<pageKey>:region:<regionKey>`. Removing a region sets
 * `deleted_at`, a tombstone, so sync carries the removal and undo brings the same id back.
 *
 * Additive and idempotent. A synced table, not device-local.
 */
export const inkRegionsMigration: Migration = {
  id: 673,
  name: 'ink-regions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "ink_regions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "page_key" TEXT NOT NULL,
      "region_key" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "kind" TEXT NOT NULL DEFAULT 'text',
      "x" REAL NOT NULL,
      "y" REAL NOT NULL,
      "w" REAL NOT NULL,
      "h" REAL NOT NULL,
      "text" TEXT NOT NULL DEFAULT '',
      "note_ids_json" TEXT NOT NULL DEFAULT '[]',
      "author_id" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "ink_regions_key_uq" ON "ink_regions" ("page_key", "region_key");`,
    )
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "ink_regions_page_idx" ON "ink_regions" ("page_key");`)
  },
}
