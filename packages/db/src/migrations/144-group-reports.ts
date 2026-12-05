import type { Migration } from './runner'

/**
 * Slot 144 belongs to lane L9 (block 142 to 149). Reports of group content (SOC-501 to SOC-503):
 * the item as it was at report time, the reason, and the resolution with who decided and when.
 * One report per person per item, and the reported person is never told who reported. Every step
 * is idempotent.
 */
export const groupReportsMigration: Migration = {
  id: 144,
  name: 'group-reports',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS guild_reports (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, reporter TEXT NOT NULL, item_key TEXT NOT NULL, reason TEXT NOT NULL, snapshot TEXT NOT NULL, created_at INTEGER NOT NULL, reviewer TEXT, resolution TEXT, resolution_note TEXT, decided_at INTEGER);
    `)
    ctx.createIndex('guild_reports_queue_idx', 'guild_reports', [
      'guild_id',
      'resolution',
      'created_at',
    ])
    ctx.createIndex('guild_reports_reporter_idx', 'guild_reports', ['reporter', 'item_key'])
  },
}
