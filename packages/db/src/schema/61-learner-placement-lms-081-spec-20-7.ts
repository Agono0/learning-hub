/** Split from schema.ts — // ─── Learner placement (LMS-081, spec 20.7) ─────────────────────────────────────────────────── */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'
import { courses } from './04-curriculum'

// ─── Learner placement (LMS-081, spec 20.7) ───────────────────────────────────────────────────

/**
 * One placement check a learner took in one course. A retake adds a row and the newest row is the
 * placement; the earlier rows stay as history (LMS-081 rule 5). A skipped check writes no row at
 * all (rule 8), so a row is always a check that was taken. There is no mark and no grade here: the
 * row holds the count of right answers, the number of items and the unit the plan starts at.
 * Number 687.
 */
export const placementResults = table(
  'placement_results',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: text('user_id').notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    correctCount: integer('correct_count').notNull(),
    itemCount: integer('item_count').notNull(),
    /** The unit the plan starts at; null only if the unit row was removed after the check. */
    placedUnitId: integer('placed_unit_id'),
    /** Per unit: slug, items asked, items right, whether it was shown. */
    perUnit: text('per_unit', { mode: 'json' })
      .$type<{ unit: string; asked: number; right: number; shown: boolean }[]>()
      .notNull(),
    /** The bank version the items came from, so the result says which check it was. */
    bankVersion: integer('bank_version'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('placement_results_user_course_idx').on(t.userId, t.courseId, t.createdAt)],
)
export type PlacementResultRow = typeof placementResults.$inferSelect
