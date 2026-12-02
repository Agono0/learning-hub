/**
 * 520, the published-site search index and the site's own not-found text (spec 14.11 NAV-002,
 * NAV-004).
 *
 * The index is rebuilt at publish from published pages only, so an unpublished page leaves the
 * results at publish time rather than on a later sweep; `access_rule` travels with the row so the
 * result is filtered per requester instead of trusting the index alone. `site_not_found_pages`
 * holds the owner-written text for a missing path. Additive, idempotent.
 */
import type { Migration } from './runner'

export const siteSearchNotFoundMigration: Migration = {
  id: 520,
  name: 'site-search-not-found',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_search_docs" (
      "site_id" text NOT NULL REFERENCES "sites"("id"),
      "slug" text NOT NULL,
      "title" text NOT NULL,
      "body" text NOT NULL,
      "access_rule" text,
      "updated_at" integer NOT NULL,
      PRIMARY KEY ("site_id", "slug")
    )`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_not_found_pages" (
      "site_id" text PRIMARY KEY NOT NULL REFERENCES "sites"("id"),
      "body" text NOT NULL,
      "updated_at" integer NOT NULL
    )`)
  },
}
