import type { Migration } from './runner'

/**
 * Slot 155 belongs to lane L9 (block 150 to 157). Reports about a group, a room or a person's
 * conduct (SOC-2101 to SOC-2105): one row per report with its subject, its category, the ids of the
 * messages attached as evidence (never their text), the reporter's own note, where it was routed and
 * its state. `subject_report_reads` records who read it, because the read list belongs to the
 * moderation path alone.
 */
export const subjectReportsMigration: Migration = {
  id: 155,
  name: 'subject-reports',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS subject_reports (id TEXT PRIMARY KEY NOT NULL, reporter TEXT NOT NULL, subject_kind TEXT NOT NULL, subject_id TEXT NOT NULL, category TEXT NOT NULL, note TEXT, attachments TEXT NOT NULL DEFAULT '[]', routing TEXT NOT NULL, state TEXT NOT NULL, closing_reason TEXT, created_at INTEGER NOT NULL, closed_at INTEGER);
      CREATE TABLE IF NOT EXISTS subject_report_reads (id TEXT PRIMARY KEY NOT NULL, report_id TEXT NOT NULL, reader TEXT NOT NULL, read_at INTEGER NOT NULL);
    `)
    ctx.createIndex('subject_reports_subject_idx', 'subject_reports', [
      'subject_kind',
      'subject_id',
      'state',
    ])
    ctx.createIndex('subject_reports_reporter_idx', 'subject_reports', ['reporter', 'state'])
    ctx.createIndex('subject_report_reads_report_idx', 'subject_report_reads', [
      'report_id',
      'read_at',
    ])
  },
}
