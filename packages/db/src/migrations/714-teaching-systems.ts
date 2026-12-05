import type { Migration } from './runner'

/**
 * 714, teaching systems (the per-course choice and the learner's per-course adaptation).
 *
 * `packages/core/src/teaching-systems` decides what a teaching system may be and resolves the
 * effective config with the layer that set each field. This migration only stores it:
 *
 *   courses.teaching_system   the system the course named (null = the app's own queue)
 *   courses.teaching_config   the course's own field overrides, as JSON, validated on write by
 *                             `mergeTeachingConfig` — never read as trusted input
 *   course_teaching_adaptations  one row per learner per course: the adaptations their profile
 *                             applies to that course, and the label that explains them
 *
 * Nothing existing changes shape: both columns are nullable, so every course that exists today
 * resolves to the app default and behaves exactly as it did before this layer.
 */
export const teachingSystemsMigration: Migration = {
  id: 714,
  name: 'teaching-systems',
  up(ctx) {
    // `ctx.addColumn` is a no-op when the column is already there, and on a fresh database it
    // always is: the runtime DDL in `schema-ddl.ts` builds `courses` from `schema.ts` with both
    // columns before any migration runs. A raw `ALTER TABLE … ADD COLUMN` here failed CI's
    // "Create database schema" step with "duplicate column name: teaching_system". The guarded
    // helper adds them only to a database that predates this layer.
    ctx.addColumn('courses', 'teaching_system', 'TEXT')
    ctx.addColumn('courses', 'teaching_config', 'TEXT')

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_teaching_adaptations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        course_id INTEGER NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        adaptations TEXT NOT NULL DEFAULT '{}',
        label TEXT,
        updated_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS course_teaching_adaptations_user_idx
        ON course_teaching_adaptations (course_id, user_id);
    `)
  },
}
