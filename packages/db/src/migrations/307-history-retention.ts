import type { Migration } from './runner'

/**
 * Page history retention settings and the purge log (spec 12 HIS-022). The workspace's age limit
 * and version cap live in two nullable columns on `note_system_settings` (null reads the core
 * default: 90 days, 200 versions; days 0 means forever). `history_purges` records what each sweep
 * deleted, so the history.purged event and the settings row can report counts and bytes freed.
 * Additive and idempotent. Both are device-local (sync.ts SKIP_TABLES).
 */
export const historyRetentionMigration: Migration = {
  id: 307,
  name: 'history-retention',
  up(ctx) {
    for (const column of [
      'ADD COLUMN history_retention_days INTEGER',
      'ADD COLUMN history_max_versions INTEGER',
    ]) {
      try {
        ctx.raw.exec(`ALTER TABLE note_system_settings ${column}`)
      } catch {
        // Already there: this migration must be safe to re-apply.
      }
    }
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS history_purges (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL, page_id TEXT, removed_count INTEGER NOT NULL, bytes_freed INTEGER NOT NULL, cause TEXT NOT NULL, created_at INTEGER NOT NULL);
    `)
    ctx.createIndex('history_purges_workspace_idx', 'history_purges', [
      'workspace_id',
      'created_at',
    ])
  },
}
