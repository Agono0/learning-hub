import type { Migration } from './runner'

/**
 * Slot 166 (lane L9 block 166 to 185). An assignment (LMS-090): a record that states what to hand
 * in, how it is judged and when it is due, with its state, so a draft stays invisible to a learner
 * until it is published. The points maximum is a whole number, never money.
 */
export const courseAssignmentsMigration: Migration = {
  id: 166,
  name: 'course-assignments',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        unit_id INTEGER,
        title TEXT NOT NULL,
        instructions TEXT NOT NULL DEFAULT '',
        due_at INTEGER,
        zone TEXT,
        points_max INTEGER,
        submission_kind TEXT NOT NULL DEFAULT 'text',
        rubric_id TEXT,
        state TEXT NOT NULL DEFAULT 'draft',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        published_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS assignments_course_idx ON assignments(course_id, state);
    `)
  },
}
