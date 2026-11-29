import type { Migration } from './runner'

/** Slot is provisional until the integrator resolves the 040/041 queue. */
export const pagesWorkspacesMigration: Migration = {
  id: 43,
  name: 'pages-workspaces',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_workspaces (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, icon TEXT, created_at INTEGER NOT NULL, deleted_at INTEGER);
      CREATE TABLE IF NOT EXISTS workspace_pages (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES page_workspaces(id), parent_id TEXT, kind TEXT NOT NULL, title TEXT NOT NULL, icon TEXT, cover TEXT, properties TEXT NOT NULL, position TEXT NOT NULL, locked INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER, deleted_root_id TEXT);
      CREATE TABLE IF NOT EXISTS workspace_page_bodies (page_id TEXT PRIMARY KEY NOT NULL REFERENCES workspace_pages(id), blocks TEXT NOT NULL, legacy_content TEXT, updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS workspace_page_aliases (workspace_id TEXT NOT NULL REFERENCES page_workspaces(id), alias TEXT NOT NULL, page_id TEXT NOT NULL REFERENCES workspace_pages(id), legacy_note_id INTEGER, PRIMARY KEY(workspace_id, alias));
      CREATE TABLE IF NOT EXISTS workspace_page_links (source_page_id TEXT NOT NULL REFERENCES workspace_pages(id), source_block_id TEXT NOT NULL, occurrence INTEGER NOT NULL, target_page_id TEXT, target_block_id TEXT, kind TEXT NOT NULL, raw_target TEXT NOT NULL, PRIMARY KEY(source_block_id, occurrence));
    `)
    ctx.createIndex('workspace_pages_tree_idx', 'workspace_pages', [
      'workspace_id',
      'parent_id',
      'position',
    ])
    ctx.createIndex(
      'workspace_page_legacy_note_idx',
      'workspace_page_aliases',
      ['legacy_note_id'],
      { unique: true },
    )
    ctx.createIndex('workspace_page_links_target_idx', 'workspace_page_links', ['target_page_id'])
  },
}
