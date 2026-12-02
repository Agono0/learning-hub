/**
 * 519, the public menu and the redirects that keep old links alive (spec 14.11 NAV-001, NAV-003).
 *
 * `site_nav_items` is the owner-ordered menu, kept apart from `site_pages` so moving a page does
 * not move the menu, and keyed by language so an Arabic menu can order itself. `site_redirects`
 * holds one row per old path: a second rename retargets the row, so a chain never grows past one
 * hop. Both delete with the site. Additive, idempotent.
 */
import type { Migration } from './runner'

export const siteNavRedirectsMigration: Migration = {
  id: 519,
  name: 'site-nav-redirects',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_nav_items" (
      "id" text PRIMARY KEY NOT NULL,
      "site_id" text NOT NULL REFERENCES "sites"("id"),
      "parent_id" text,
      "kind" text NOT NULL,
      "target" text,
      "label" text NOT NULL,
      "position" integer NOT NULL,
      "language" text NOT NULL DEFAULT 'en'
    )`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "site_nav_items_site_idx" ON "site_nav_items" ("site_id", "language", "position")`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_redirects" (
      "site_id" text NOT NULL REFERENCES "sites"("id"),
      "from_path" text NOT NULL,
      "to_path" text NOT NULL,
      "created_at" integer NOT NULL,
      "reason" text NOT NULL DEFAULT 'rename',
      PRIMARY KEY ("site_id", "from_path")
    )`)
  },
}
