import type { Migration } from './runner'

/**
 * 721, who sat an exam attempt.
 *
 * One nullable text column on `course_exam_attempts`. Null on every row written before this
 * migration, because those were recorded when the table assumed one learner per database and there is
 * nothing to attribute them to. A scoped read still returns them, so that learner's history does not
 * vanish; every row written since carries the learner who sat it, so a second learner on the same
 * database no longer sees the first one's best score, attempt count or retake limit.
 *
 * No foreign key and no index: the learner is a text id like every other actor id here, and reads
 * always carry the course first. Additive and idempotent (`addColumn` checks the table and the column).
 */
export const examAttemptLearnerMigration: Migration = {
  id: 741,
  name: 'exam-attempt-learner',
  up(ctx) {
    ctx.addColumn('course_exam_attempts', 'learner_id', 'TEXT')
  },
}
