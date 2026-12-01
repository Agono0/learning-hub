import type { Migration } from './runner'

/**
 * Slot 212 (lane L9 reserved block 211 to 216). Completion audits and their log (LMS-130, LMS-136):
 * the rule a course states for "complete" (versioned, so an old audit can be marked out of date),
 * one row per audit run with the full result, and an append-only log of who ran what. Nothing
 * here is updated or deleted by any route. Additive and idempotent.
 */
export const completionAuditsMigration: Migration = {
  id: 212,
  name: 'completion-audits',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_completion_rules (
        course_id INTEGER PRIMARY KEY NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        min_lesson_completion REAL NOT NULL,
        require_final_exam INTEGER NOT NULL,
        exam_pass_score REAL NOT NULL,
        require_projects INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        updated_by TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS completion_audits (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        rule_version INTEGER,
        content_version INTEGER NOT NULL,
        ran_at INTEGER NOT NULL,
        ran_by TEXT NOT NULL,
        fingerprint TEXT NOT NULL,
        result_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS completion_audits_course_idx
        ON completion_audits (course_id, ran_at);
      CREATE TABLE IF NOT EXISTS certificate_audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        at INTEGER NOT NULL,
        actor_id TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        rule_version INTEGER,
        summary_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS certificate_audit_log_course_idx
        ON certificate_audit_log (course_id, at);
    `)
  },
}
