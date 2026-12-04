import type { Migration } from './runner'

/**
 * Learner placement results (section 6 slice S6-AN: ONB-1, spec 20.7 LMS-081).
 *
 * One row per placement check a learner took in a course. A retake adds a row, so the earlier
 * result stays as history (rule 5); a skipped check writes nothing (rule 8). The row holds the
 * count right, the item count, the unit the plan starts at and the per unit tally. It holds no
 * mark and no grade: the spec says the result places at a unit and shows no grade.
 *
 * Number 687, assigned by the section orchestra to slice S6-AN. Additive and idempotent: a fresh
 * database already has the table from `schema.ts` through the runtime DDL, so every statement is
 * guarded.
 */
export const placementResultsMigration: Migration = {
  id: 687,
  name: 'placement-results',
  up(ctx) {
    if (!ctx.hasTable('placement_results')) {
      ctx.raw.exec(
        `CREATE TABLE placement_results (
           id INTEGER PRIMARY KEY AUTOINCREMENT,
           user_id TEXT NOT NULL,
           course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
           correct_count INTEGER NOT NULL,
           item_count INTEGER NOT NULL,
           placed_unit_id INTEGER,
           per_unit TEXT NOT NULL,
           bank_version INTEGER,
           created_at INTEGER NOT NULL
         )`,
      )
    }
    ctx.createIndex('placement_results_user_course_idx', 'placement_results', [
      'user_id',
      'course_id',
      'created_at',
    ])
  },
}
