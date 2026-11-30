import type { Migration } from './runner'

/**
 * Slot 056 is provisional: numbers follow merge order, so rebase onto the next free number on main.
 * Adds the per-block table and the marker column that records the lazy copy of the JSON page body.
 * Every step is idempotent (see runner.ts), and the JSON column is never modified here.
 */
export const blocksMigration: Migration = {
  id: 56,
  name: 'blocks',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS workspace_blocks (id TEXT NOT NULL, page_id TEXT NOT NULL REFERENCES workspace_pages(id), parent_id TEXT, type TEXT NOT NULL, props TEXT NOT NULL, text TEXT NOT NULL, position TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER, PRIMARY KEY(page_id, id));
    `)
    ctx.addColumn('workspace_page_bodies', 'blocks_migrated_at', 'INTEGER')
    ctx.createIndex('workspace_blocks_page_parent_pos_idx', 'workspace_blocks', [
      'page_id',
      'parent_id',
      'position',
    ])
    ctx.createIndex('workspace_blocks_page_deleted_idx', 'workspace_blocks', [
      'page_id',
      'deleted_at',
    ])
  },
}
