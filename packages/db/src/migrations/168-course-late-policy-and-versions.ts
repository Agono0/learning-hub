import type { Migration } from './runner'

/**
 * Slot 168 (lane L9 block 166 to 185). Resubmission and the late policy (LMS-093, LMS-094): each
 * submission becomes its own numbered version with a graded pointer, an assignment states whether
 * and how often it takes another version and whether a grade closed it, and the course carries one
 * late policy that applies exactly as stated. Extensions are recorded per learner with who granted
 * them, and a reopen after a grade is its own row.
 */
export const courseLatePolicyAndVersionsMigration: Migration = {
  id: 168,
  name: 'course-late-policy-and-versions',
  up(ctx) {
    const columns = (table: string) =>
      (ctx.raw.prepare(`PRAGMA table_info("${table}")`).all() as Array<{ name: string }>).map(
        (c) => c.name,
      )
    const assignmentCols = columns('assignments')
    const add = (table: string, present: string[], name: string, sql: string) => {
      if (!present.includes(name)) ctx.raw.exec(`ALTER TABLE ${table} ADD COLUMN ${sql};`)
    }
    add(
      'assignments',
      assignmentCols,
      'resubmission_allowed',
      'resubmission_allowed INTEGER NOT NULL DEFAULT 1',
    )
    add(
      'assignments',
      assignmentCols,
      'resubmission_max',
      'resubmission_max INTEGER NOT NULL DEFAULT 1',
    )
    add('assignments', assignmentCols, 'graded_submission_id', 'graded_submission_id INTEGER')
    add('assignments', assignmentCols, 'reopened_at', 'reopened_at INTEGER')

    const submissionCols = columns('submissions')
    add('submissions', submissionCols, 'version_no', 'version_no INTEGER NOT NULL DEFAULT 1')
    add('submissions', submissionCols, 'graded', 'graded INTEGER NOT NULL DEFAULT 0')

    const courseCols = columns('courses')
    add('courses', courseCols, 'late_policy_kind', "late_policy_kind TEXT NOT NULL DEFAULT 'none'")
    add('courses', courseCols, 'late_deduction_per_day', 'late_deduction_per_day INTEGER')
    add('courses', courseCols, 'late_cutoff_at', 'late_cutoff_at INTEGER')
    add('courses', courseCols, 'late_rounding', "late_rounding TEXT NOT NULL DEFAULT 'round'")

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS extensions (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        new_due_at INTEGER NOT NULL,
        granted_by TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS extensions_assignment_user_idx ON extensions(assignment_id, user_id);
      CREATE TABLE IF NOT EXISTS submission_reopens (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        reopened_by TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS submission_reopens_assignment_idx ON submission_reopens(assignment_id, created_at);
    `)
  },
}
