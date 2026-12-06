import type { Migration } from './runner'

/**
 * 723, a learner can delete an exam attempt (LMS-228).
 *
 * A delete is a mark on the row, not a removal: the learner has ten seconds to take it back, so the
 * row keeps its id and its time and every read leaves it out until the undo window closes. That is
 * also why this is one nullable column rather than a delete path: undoing a hard delete would have to
 * invent an id and a taken_at, and the row a cascade already removed could never come back correctly.
 *
 * Additive and idempotent (`addColumn` checks the table and the column). No index: every read already
 * carries the course, and the learner filter rides the same rows.
 */
export const examAttemptDeletedAtMigration: Migration = {
  id: 743,
  name: 'exam-attempt-deleted-at',
  up(ctx) {
    ctx.addColumn('course_exam_attempts', 'deleted_at', 'TEXT')
  },
}
