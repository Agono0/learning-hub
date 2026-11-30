import type { Migration } from './runner'

/**
 * Slot 142 belongs to lane L9 (block 142 to 149). Safeguarding in tutoring (SOC-1501 to 1506):
 * the checks a tutor has completed, a report filed from a session with the accounts it names, and
 * a guardian link that shows dates, durations, subject and outcome only. No chat text or note is
 * stored here, and a report is kept for the retention window in the core rules. Every step is
 * idempotent.
 */
export const safeguardingMigration: Migration = {
  id: 142,
  name: 'safeguarding',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_checks (alias TEXT NOT NULL, check_name TEXT NOT NULL, completed_at INTEGER NOT NULL, expires_at INTEGER, PRIMARY KEY (alias, check_name));
      CREATE TABLE IF NOT EXISTS safeguarding_reports (id TEXT PRIMARY KEY NOT NULL, session_id TEXT NOT NULL, reporter TEXT NOT NULL, accounts TEXT NOT NULL DEFAULT '[]', include_text INTEGER NOT NULL DEFAULT 0, filed_at INTEGER NOT NULL, reviewer TEXT, retention_until INTEGER NOT NULL, resolved_at INTEGER, resolution TEXT);
      CREATE TABLE IF NOT EXISTS guardian_links (id TEXT PRIMARY KEY NOT NULL, learner TEXT NOT NULL, scope TEXT NOT NULL DEFAULT 'dates_and_durations', created_at INTEGER NOT NULL, revoked_at INTEGER);
    `)
    ctx.createIndex('safeguarding_reports_open_idx', 'safeguarding_reports', [
      'resolved_at',
      'filed_at',
    ])
    ctx.createIndex('guardian_links_learner_idx', 'guardian_links', ['learner'])
  },
}
