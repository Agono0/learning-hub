import type { Migration } from './runner'

/**
 * Reporting a wrong marked answer (spec 20.22 LMS-219).
 *
 * Two tables: the report a learner sends, and the correction an owner accepts from it. A report
 * changes no mark by itself, so there is no mark column here; the correction is what a new attempt
 * reads, and one report yields at most one correction.
 *
 * Number 668, assigned to section 6 slice I. Additive and idempotent.
 */
export const itemReportsMigration: Migration = {
  id: 668,
  name: 'item-reports',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS item_reports (
        id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        bank_version INTEGER NOT NULL,
        learner_id TEXT NOT NULL,
        answer TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'sent',
        at INTEGER NOT NULL,
        bank_owner_id TEXT,
        outcome_seen_at INTEGER,
        PRIMARY KEY (workspace_id, id)
      );
    `)
    ctx.createIndex('item_reports_item_idx', 'item_reports', ['workspace_id', 'item_id', 'at'])
    ctx.createIndex('item_reports_state_idx', 'item_reports', ['workspace_id', 'state', 'at'])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS item_corrections (
        id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        correct TEXT NOT NULL,
        at INTEGER NOT NULL,
        from_report_id TEXT NOT NULL,
        PRIMARY KEY (workspace_id, id)
      );
    `)
    ctx.createIndex(
      'item_corrections_report_uq',
      'item_corrections',
      ['workspace_id', 'from_report_id'],
      { unique: true },
    )
  },
}
