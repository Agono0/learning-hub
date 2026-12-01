import type { Migration } from './runner'

/**
 * 397, public sites (lane L7c, spec 14.4 SIT-001 to SIT-008). Three tables: the site, its
 * include list and the named editors. The lane's reserved block is 397 to 402 and this is the
 * first id in it; ids inside the block are used in increasing order and no other lane takes one.
 *
 * `public_id` is nullable and uniquely indexed: a draft and an unpublished site hold NULL (SQLite
 * allows many NULLs in a unique index), so an address that is gone stops resolving instead of
 * answering a stale copy. Additive and idempotent.
 */
export const sitesMigration: Migration = {
  id: 397,
  name: 'sites',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "sites" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "root_page_id" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "description" TEXT NOT NULL DEFAULT '',
      "mode" TEXT NOT NULL DEFAULT 'view',
      "indexable" INTEGER NOT NULL DEFAULT 0,
      "wiki" INTEGER NOT NULL DEFAULT 0,
      "theme" TEXT,
      "public_id" TEXT,
      "published_at" INTEGER,
      "unpublished_at" INTEGER,
      "created_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL,
      "deleted_at" INTEGER
    );`)
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "sites_public_id_uq" ON "sites" ("public_id");`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "sites_workspace_idx" ON "sites" ("workspace_id", "deleted_at");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_pages" (
      "site_id" TEXT NOT NULL REFERENCES "sites"("id"),
      "page_id" TEXT NOT NULL,
      "position" INTEGER NOT NULL,
      "include_children" INTEGER NOT NULL DEFAULT 0,
      "review_state" TEXT NOT NULL DEFAULT 'unverified',
      "verified_at" INTEGER,
      "verified_by" TEXT,
      "review_interval_days" INTEGER NOT NULL DEFAULT 180,
      PRIMARY KEY ("site_id", "page_id")
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_editors" (
      "site_id" TEXT NOT NULL REFERENCES "sites"("id"),
      "principal_id" TEXT NOT NULL,
      "added_at" INTEGER NOT NULL,
      PRIMARY KEY ("site_id", "principal_id")
    );`)
  },
}
