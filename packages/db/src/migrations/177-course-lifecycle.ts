import type { Migration } from './runner'

/**
 * Slot 177 (lane L9 block 166 to 185). Retiring a course and copying one (LMS-176, LMS-177): the
 * retired time, reason and grantor, and the course a copy came from. Nothing is deleted.
 */
export const courseLifecycleMigration: Migration = {
  id: 177,
  name: 'course-lifecycle',
  up(ctx) {
    ctx.addColumn('courses', 'retired_at', 'INTEGER')
    ctx.addColumn('courses', 'retired_reason', 'TEXT')
    ctx.addColumn('courses', 'retired_by', 'TEXT')
    ctx.addColumn('courses', 'copied_from_id', 'INTEGER')
  },
}
