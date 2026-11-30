import type { Migration } from './runner'

/** The link index (spec 05 KNW-240 to KNW-250): one row per link occurrence and one state row. */
export const linkIndexMigration: Migration = {
  id: 74,
  name: 'link-index',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS link_index_rows (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        page_id TEXT NOT NULL,
        target_kind TEXT NOT NULL,
        target_id TEXT NOT NULL,
        link_type TEXT NOT NULL,
        context TEXT NOT NULL,
        display_text TEXT NOT NULL,
        line INTEGER NOT NULL,
        content_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS link_index_state (
        workspace_id TEXT PRIMARY KEY NOT NULL,
        built_at INTEGER,
        last_run_at INTEGER,
        content_hashes TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('link_index_rows_page_idx', 'link_index_rows', ['workspace_id', 'page_id'])
    ctx.createIndex('link_index_rows_target_idx', 'link_index_rows', ['workspace_id', 'target_id'])
  },
}
