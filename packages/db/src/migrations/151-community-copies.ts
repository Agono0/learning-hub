import type { Migration } from './runner'

/**
 * Slot 151 belongs to lane L9 (block 150 to 157). Copying a listed item (SOC-703): one row per
 * copier, so the author's count rises once per person and not once per copy. The credit lives on
 * the copy, and hiding it is a view setting that a share ignores.
 */
export const communityCopiesMigration: Migration = {
  id: 151,
  name: 'community-copies',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS community_copies (id TEXT PRIMARY KEY NOT NULL, item_id TEXT NOT NULL, copier TEXT NOT NULL, deck_id TEXT NOT NULL, credit_visible INTEGER NOT NULL DEFAULT 1, withdrawn_notice INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    `)
    ctx.createIndex('community_copies_item_idx', 'community_copies', ['item_id', 'copier'])
    ctx.createIndex('community_copies_copier_idx', 'community_copies', ['copier', 'created_at'])
  },
}
