import type { Migration } from './runner'

/**
 * 724, an exam attempt keeps the learner's own answers (LMS-226 rule 3).
 *
 * `results` holds one score per question, so a review could say missed but never what was written.
 * This adds one nullable JSON column beside it. Null on every row written before it existed: those
 * answers were never kept and cannot be recovered, so the review shows them as before.
 *
 * Additive and idempotent (`addColumn` checks the table and the column). No index: the column is
 * only read with its own attempt, never searched.
 */
export const examAttemptAnswersMigration: Migration = {
  id: 744,
  name: 'exam-attempt-answers',
  up(ctx) {
    ctx.addColumn('course_exam_attempts', 'answers', 'TEXT')
  },
}
