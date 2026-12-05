import type { Migration } from './runner'

/**
 * Unread markers in shared pages (spec 09 COL-1150 to COL-1155): where each member last looked, and
 * who last touched a block, so a marker can say "someone else changed this" without guessing an
 * author. Both tables are additive; a page with no rows simply has nothing marked.
 */
export const pageUnreadMigration: Migration = {
  id: 479,
  name: 'page-unread',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_seen_state (
        page_id TEXT NOT NULL,
        principal_id TEXT NOT NULL,
        seen_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (page_id, principal_id)
      );
      CREATE TABLE IF NOT EXISTS page_block_edits (
        id TEXT PRIMARY KEY NOT NULL,
        page_id TEXT NOT NULL,
        block_id TEXT NOT NULL,
        principal_id TEXT NOT NULL,
        at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS page_block_edits_page_idx ON page_block_edits (page_id, at);
    `)
  },
}
