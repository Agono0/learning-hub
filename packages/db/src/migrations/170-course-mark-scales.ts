import type { Migration } from './runner'

/**
 * Slot 170 (lane L9 block 166 to 185). Mark schemes (LMS-150 to LMS-152): one scale per course with
 * its bands, rounding rule and half mark setting; a rubric per assessment whose levels carry their
 * own points; and the raw and released value of each mark so rounding happens once and is visible.
 */
export const courseMarkScalesMigration: Migration = {
  id: 170,
  name: 'course-mark-scales',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_scales (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL,
        kind TEXT NOT NULL DEFAULT 'points',
        bands TEXT NOT NULL DEFAULT '[]',
        rounding TEXT NOT NULL DEFAULT 'half_up',
        half_marks INTEGER NOT NULL DEFAULT 0,
        set_at INTEGER NOT NULL,
        set_by TEXT NOT NULL DEFAULT ''
      );
      CREATE UNIQUE INDEX IF NOT EXISTS course_scales_course_idx ON course_scales(course_id);
      CREATE TABLE IF NOT EXISTS rubrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        criteria TEXT NOT NULL DEFAULT '[]',
        total_points INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS rubrics_assignment_idx ON rubrics(assignment_id);
      CREATE TABLE IF NOT EXISTS attempt_marks (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        raw_value REAL NOT NULL,
        released_value INTEGER NOT NULL,
        released_at INTEGER NOT NULL,
        released_by TEXT NOT NULL DEFAULT ''
      );
      CREATE UNIQUE INDEX IF NOT EXISTS attempt_marks_submission_idx ON attempt_marks(submission_id);
    `)
  },
}
