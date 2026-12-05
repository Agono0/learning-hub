import type { Migration } from './runner'

/**
 * 506, the search index for shared content (spec 09 COL-122). Written as 484 on its branch; renumbered
 * at merge because 484 sat below the ceiling and collided with nothing but looked free. A comment
 * anywhere that mentions 484 refers to this file.
 *
 * One row per indexed block, plus the state
 * row that says when the index was last written, when the content last changed, and which index
 * shape was used. Derived data, per device, never synced. Additive and idempotent.
 */
export const searchIndexMigration: Migration = {
  id: 506,
  name: 'search-index',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_search_index (
        page_id TEXT NOT NULL,
        block_id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        text TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (page_id, block_id, kind)
      );
      CREATE INDEX IF NOT EXISTS page_search_index_workspace_idx
        ON page_search_index (workspace_id, page_id);

      CREATE TABLE IF NOT EXISTS search_index_state (
        id TEXT PRIMARY KEY NOT NULL,
        index_version INTEGER NOT NULL DEFAULT 1,
        last_indexed_at INTEGER,
        last_content_change_at INTEGER,
        last_error TEXT
      );
    `)
  },
}
