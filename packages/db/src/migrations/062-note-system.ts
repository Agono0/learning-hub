import type { Migration } from './runner'

/**
 * Slot 062 is reserved for notes bundle C. Numbers follow merge order, so rebase onto the next free
 * number if main moves. Adds three device-local tables (sync.ts SKIP_TABLES and the outbound strip
 * list in cloud-sync.ts): the derived tag index, the declared property types, and the periodic note
 * settings. Nothing existing is modified, and every step is idempotent.
 */
export const noteSystemMigration: Migration = {
  id: 62,
  name: 'note-system',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS note_tag_index (page_id TEXT NOT NULL REFERENCES workspace_pages(id), workspace_id TEXT NOT NULL, tag TEXT NOT NULL, label TEXT NOT NULL, uses INTEGER NOT NULL DEFAULT 1, source TEXT NOT NULL, PRIMARY KEY (page_id, tag));
      CREATE TABLE IF NOT EXISTS note_property_defs (workspace_id TEXT NOT NULL REFERENCES page_workspaces(id), name_key TEXT NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (workspace_id, name_key));
      CREATE TABLE IF NOT EXISTS note_system_settings (workspace_id TEXT PRIMARY KEY NOT NULL REFERENCES page_workspaces(id), week_start TEXT NOT NULL DEFAULT 'monday', tags_indexed_at INTEGER, updated_at INTEGER NOT NULL);
    `)
    ctx.createIndex('note_tag_index_workspace_tag_idx', 'note_tag_index', ['workspace_id', 'tag'])
  },
}
