import type { Migration } from './runner'

/**
 * Page slugs and the redirects they leave behind (spec 04 PGS-364 to PGS-366). A page keeps at most
 * one live slug; a retired slug stays in the table pointing at the same page, so an address that was
 * shared before a rename still lands on the page. Additive and idempotent.
 */
export const pageSlugsMigration: Migration = {
  id: 86,
  name: 'page-slugs',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_slugs (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        page_id TEXT NOT NULL,
        slug TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        retired_at INTEGER
      );
      CREATE UNIQUE INDEX IF NOT EXISTS page_slugs_workspace_slug_idx
        ON page_slugs(workspace_id, slug);
      CREATE INDEX IF NOT EXISTS page_slugs_page_idx ON page_slugs(page_id);
    `)
  },
}
