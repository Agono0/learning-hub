import type { Migration } from './runner'

/**
 * Slot 150 belongs to lane L9 (block 150 to 157). Community library items (SOC-701, SOC-702): the
 * shared snapshot of a deck, card set or quiz with its author, language and licence line, and the
 * recorded review that decides whether it is listed. A shared item is a snapshot, so later edits to
 * the author's own copy change nothing here until they push an update.
 */
export const communityItemsMigration: Migration = {
  id: 150,
  name: 'community-items',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS community_items (id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, author TEXT NOT NULL, language TEXT NOT NULL, licence_line TEXT, snapshot TEXT NOT NULL, copy_count INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS community_reviews (id TEXT PRIMARY KEY NOT NULL, item_id TEXT NOT NULL, automated_results TEXT NOT NULL, path TEXT NOT NULL, decision TEXT, reason_code TEXT, note TEXT, reviewer TEXT, created_at INTEGER NOT NULL);
    `)
    ctx.createIndex('community_items_state_idx', 'community_items', ['state', 'language'])
    ctx.createIndex('community_reviews_item_idx', 'community_reviews', ['item_id', 'created_at'])
  },
}
