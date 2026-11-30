import type { Migration } from './runner'

/** Suggestion mode (spec 04 PGS-314): one row per proposed insert or delete. Additive and idempotent. */
export const pageSuggestionsMigration: Migration = {
  id: 71,
  name: 'page-suggestions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_suggestions (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        block_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_by TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        state TEXT NOT NULL,
        decided_by TEXT,
        decided_at INTEGER,
        base_revision INTEGER NOT NULL
      );
    `)
    ctx.createIndex('page_suggestions_page_idx', 'page_suggestions', ['page_id', 'state'])
  },
}
