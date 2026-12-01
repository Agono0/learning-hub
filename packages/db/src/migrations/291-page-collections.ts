import type { Migration } from './runner'

/**
 * 291, manual collections (lane A4, spec 05 KNW-520). A collection is a named ordered list of
 * pages for one owner in one workspace; its items point at pages by id and never own them.
 * Additive and idempotent.
 */
export const pageCollectionsMigration: Migration = {
  id: 291,
  name: 'page-collections',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_collections" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "owner_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "name_key" TEXT NOT NULL,
      "icon" TEXT,
      "description" TEXT NOT NULL DEFAULT '',
      "created_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "page_collections_name_uq" ON "page_collections" ("workspace_id", "owner_id", "name_key");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_collections_owner_idx" ON "page_collections" ("workspace_id", "owner_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_collection_items" (
      "collection_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "position" INTEGER NOT NULL,
      "added_at" INTEGER NOT NULL,
      PRIMARY KEY ("collection_id", "page_id")
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_collection_items_order_idx" ON "page_collection_items" ("collection_id", "position");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_collection_items_page_idx" ON "page_collection_items" ("page_id");`,
    )
  },
}
