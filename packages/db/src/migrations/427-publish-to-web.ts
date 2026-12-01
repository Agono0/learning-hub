import type { Migration } from './runner'

/**
 * 427, publishing a page to the web (spec 04 PGS-290 to PGS-295).
 *
 * Three tables and no column changes:
 * - `published_pages`: one row per page that has ever been published. A taken down row keeps its
 *   token, so turning publish back on restores the same address and the same address is never
 *   handed to another page. `parent_publication` records the page whose "children publish too"
 *   created a child's row, so one takedown takes the branch down.
 * - `published_page_tokens`: the addresses this install has retired. A regenerate writes the old
 *   token here before the new one is used, so a token can never come back on another page.
 * - `page_reports`: what a visitor reported about a published page, keyed by a non-reversible
 *   reporter key rather than an address (PGS-294 rule 8).
 *
 * Additive and idempotent. Device-local: these rows describe this install's public surface, so the
 * tables belong on the sync skip list (reported to the lane lead, not edited here).
 */
export const publishToWebMigration: Migration = {
  id: 427,
  name: 'publish-to-web',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "published_pages" (
      "page_id" TEXT PRIMARY KEY NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "token" TEXT NOT NULL,
      "token_hash" TEXT NOT NULL,
      "include_children" INTEGER NOT NULL DEFAULT 0,
      "search_index" INTEGER NOT NULL DEFAULT 0,
      "visible_properties" TEXT NOT NULL DEFAULT '[]',
      "parent_publication" TEXT,
      "published_by" TEXT NOT NULL,
      "published_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL,
      "expires_at" INTEGER,
      "revoked_at" INTEGER,
      "revoked_by" TEXT,
      "revoked_reason" TEXT,
      "reminder_sent_at" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "published_pages_token_hash_uq" ON "published_pages" ("token_hash");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "published_pages_workspace_idx" ON "published_pages" ("workspace_id", "revoked_at");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "published_pages_parent_idx" ON "published_pages" ("parent_publication");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "published_page_tokens" (
      "token_hash" TEXT PRIMARY KEY NOT NULL,
      "page_id" TEXT NOT NULL,
      "retired_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_reports" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "page_id" TEXT NOT NULL,
      "token_hash" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "detail" TEXT,
      "reporter_key" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_reports_token_time_idx" ON "page_reports" ("token_hash", "created_at");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_reports_page_idx" ON "page_reports" ("page_id");`,
    )
  },
}
