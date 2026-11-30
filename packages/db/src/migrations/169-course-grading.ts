import type { Migration } from './runner'

/**
 * Slot 169 (lane L9 block 166 to 185). Grading (LMS-095 to LMS-097): one feedback record per
 * submission version with the rubric picks, the per-criterion notes and the total; the history of
 * grade changes with the previous total, the reason and the teacher; one regrade request per
 * assignment per learner; and a row per gradebook export so every export is recorded.
 */
export const courseGradingMigration: Migration = {
  id: 169,
  name: 'course-grading',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        picks TEXT NOT NULL DEFAULT '[]',
        notes TEXT NOT NULL DEFAULT '[]',
        overall_note TEXT NOT NULL DEFAULT '',
        total INTEGER,
        released_at INTEGER,
        released_by TEXT,
        read_at INTEGER
      );
      CREATE UNIQUE INDEX IF NOT EXISTS feedback_submission_idx ON feedback(submission_id);
      CREATE TABLE IF NOT EXISTS grade_changes (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        previous_total INTEGER NOT NULL,
        new_total INTEGER NOT NULL,
        reason TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS grade_changes_submission_idx ON grade_changes(submission_id, created_at);
      CREATE TABLE IF NOT EXISTS regrade_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        note TEXT NOT NULL DEFAULT '',
        state TEXT NOT NULL DEFAULT 'open',
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS regrade_requests_submission_idx ON regrade_requests(submission_id);
      CREATE TABLE IF NOT EXISTS gradebook_exports (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL,
        actor_id TEXT NOT NULL,
        row_count INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );
    `)
  },
}
