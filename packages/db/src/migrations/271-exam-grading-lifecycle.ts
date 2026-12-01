import type { Migration } from './runner'

/**
 * 271, exam grading lifecycle (spec 24/04 ARE-040, ARE-053, ARE-054, ARE-058).
 *
 * Three columns on `exam_attempts` carry the pipeline state, and three tables
 * carry what the pipeline produces: result versions (every correction is a new
 * version, never an edit), teacher overrides with their required reason, and the
 * append-only attempt log. Idempotent: the columns are added only when missing
 * and the tables only when absent, so a database created from schema.ts by
 * drizzle push is left alone.
 */
export const examGradingLifecycleMigration: Migration = {
  id: 271,
  name: 'exam-grading-lifecycle',
  up(ctx) {
    ctx.addColumn('exam_attempts', 'grading_state', "TEXT NOT NULL DEFAULT 'submitted'")
    ctx.addColumn('exam_attempts', 'graded_at', 'TEXT')
    ctx.addColumn('exam_attempts', 'grading_error', 'TEXT')

    if (!ctx.hasTable('exam_result_versions')) {
      ctx.raw.exec(`
        CREATE TABLE exam_result_versions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
          version INTEGER NOT NULL,
          reason TEXT NOT NULL,
          score TEXT NOT NULL,
          questions TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        );
        CREATE UNIQUE INDEX exam_result_versions_attempt_version_uq
          ON exam_result_versions (attempt_id, version);
      `)
    }

    if (!ctx.hasTable('exam_score_overrides')) {
      ctx.raw.exec(`
        CREATE TABLE exam_score_overrides (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
          result_version INTEGER NOT NULL,
          stable_id TEXT NOT NULL,
          credit TEXT NOT NULL,
          reason TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX exam_score_overrides_attempt_idx ON exam_score_overrides (attempt_id);
      `)
    }

    if (!ctx.hasTable('exam_attempt_log')) {
      ctx.raw.exec(`
        CREATE TABLE exam_attempt_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
          event TEXT NOT NULL,
          detail TEXT NOT NULL DEFAULT '',
          at TEXT NOT NULL
        );
        CREATE INDEX exam_attempt_log_attempt_idx ON exam_attempt_log (attempt_id);
      `)
    }
  },
}
