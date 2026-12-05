import type { Migration } from './runner'

/**
 * Slot 060 is provisional: numbers follow merge order, so rebase onto the next free number on main.
 * Adds the two page history tables (bundle 6a). Both are device-local (sync.ts SKIP_TABLES and the
 * outbound strip list in cloud-sync.ts). Nothing existing is modified, and every step is idempotent.
 */
export const pageHistoryMigration: Migration = {
  id: 60,
  name: 'page-history',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_snapshots (id TEXT PRIMARY KEY NOT NULL, page_id TEXT NOT NULL REFERENCES workspace_pages(id), version INTEGER NOT NULL, parent_version INTEGER, kind TEXT NOT NULL, blocks_json TEXT NOT NULL, removed_ids_json TEXT NOT NULL DEFAULT '[]', props_json TEXT NOT NULL, content_hash TEXT NOT NULL, checksum TEXT NOT NULL, bytes INTEGER NOT NULL, author_id TEXT NOT NULL DEFAULT 'local', reason TEXT NOT NULL, schema_version INTEGER NOT NULL DEFAULT 1, pinned INTEGER NOT NULL DEFAULT 0, name TEXT, created_at INTEGER NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS page_snapshots_page_version_idx ON page_snapshots (page_id, version);
      CREATE TABLE IF NOT EXISTS history_restores (id TEXT PRIMARY KEY NOT NULL, page_id TEXT NOT NULL, from_version INTEGER NOT NULL, to_version INTEGER NOT NULL, scope_json TEXT NOT NULL, actor_id TEXT NOT NULL DEFAULT 'local', created_at INTEGER NOT NULL);
    `)
    ctx.createIndex('page_snapshots_page_created_idx', 'page_snapshots', ['page_id', 'created_at'])
  },
}
