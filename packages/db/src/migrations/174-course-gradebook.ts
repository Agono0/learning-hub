import type { Migration } from './runner'

/**
 * Slot 174 (lane L9 block 166 to 185). Gradebook categories, weights and periods (LMS-008): the
 * categories with their weights, which item sits in which category and period, the grading periods
 * themselves, the missing grade rule per course, and a history row whenever a weight changes.
 */
export const courseGradebookMigration: Migration = {
  id: 174,
  name: 'course-gradebook',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS grade_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL,
        label TEXT NOT NULL,
        weight REAL NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS grade_categories_course_idx ON grade_categories(course_id, sort_order);
      CREATE TABLE IF NOT EXISTS grade_periods (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL,
        label TEXT NOT NULL,
        from_at INTEGER NOT NULL,
        to_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS grade_periods_course_idx ON grade_periods(course_id, from_at);
      CREATE TABLE IF NOT EXISTS grade_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL,
        assignment_id INTEGER REFERENCES assignments(id) ON DELETE CASCADE,
        category_id TEXT,
        period_id TEXT,
        excluded INTEGER NOT NULL DEFAULT 0
      );
      CREATE UNIQUE INDEX IF NOT EXISTS grade_items_assignment_idx ON grade_items(assignment_id);
      CREATE TABLE IF NOT EXISTS gradebook_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL,
        missing_rule TEXT NOT NULL DEFAULT 'skip'
      );
      CREATE UNIQUE INDEX IF NOT EXISTS gradebook_settings_course_idx ON gradebook_settings(course_id);
      CREATE TABLE IF NOT EXISTS grade_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        actor_id TEXT NOT NULL,
        at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS grade_history_course_idx ON grade_history(course_id, at);
    `)
  },
}
