import type { Migration } from './runner'

/**
 * Slot 152 belongs to lane L9 (block 150 to 157). Reporting a listed item (SOC-707): one row per
 * person per item, so reporting again replaces the first, and three open reports hide the item from
 * search until a review decides. The record is kept for the life of the item.
 */
export const communityReportsMigration: Migration = {
  id: 152,
  name: 'community-reports',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS community_reports (id TEXT PRIMARY KEY NOT NULL, item_id TEXT NOT NULL, reporter TEXT NOT NULL, reason_code TEXT NOT NULL, note TEXT, state TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, decided_at INTEGER, decided_by TEXT);
    `)
    ctx.createIndex('community_reports_item_idx', 'community_reports', ['item_id', 'state'])
    ctx.createIndex('community_reports_reporter_idx', 'community_reports', ['reporter', 'state'])
  },
}
