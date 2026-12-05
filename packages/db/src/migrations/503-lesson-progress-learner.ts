import type { Migration } from './runner'

/**
 * Slot 503, reserved in `docs/migrations/reserved.md`. A completion belongs to a learner.
 *
 * `lesson_progress` was unique on `lesson_id` alone, so the table could hold exactly one completion per
 * lesson for every learner in the system: a lesson belongs to a course, many learners enrol on a course,
 * and the second learner to open the lesson read the first learner's row. This adds `user_id`, drops the
 * lessonId-only unique index, and makes the key (user_id, lesson_id).
 *
 * `user_id` stays nullable on purpose. Rows written before this migration carry no learner, and the only
 * attribution path is lesson -> unit -> course -> enrollments, which is provable only when that course has
 * exactly one enrolment. Everything else stays NULL: no row is deleted and none is reassigned to a learner
 * who may not be its owner. Learner-scoped reads (the follow-up) never see a null row. `user_id` becomes
 * NOT NULL once the unattributed rows are drained or deliberately retired.
 */
export const lessonProgressLearnerMigration: Migration = {
  id: 503,
  name: 'lesson-progress-learner',
  up(ctx) {
    if (!ctx.hasTable('lesson_progress')) return
    ctx.addColumn('lesson_progress', 'user_id', 'TEXT')

    // The lessonId-only unique index is the collapse itself; the non-unique replacement keeps the
    // lesson-scoped reads (progress for one lesson) on an index.
    ctx.raw.exec(`DROP INDEX IF EXISTS "lesson_progress_lesson_idx";`)

    // Attribute a legacy row only where its course has exactly one enrolment, i.e. where the learner is
    // the single possible answer. Two learners on the course leave the row unattributed rather than
    // handing one learner's completion to the other.
    if (ctx.hasTable('enrollments') && ctx.hasTable('units') && ctx.hasTable('lessons')) {
      ctx.raw.exec(`
        UPDATE lesson_progress
           SET user_id = (
             SELECT e.user_id
               FROM enrollments e
               JOIN units u ON u.course_id = e.course_id
               JOIN lessons l ON l.unit_id = u.id
              WHERE l.id = lesson_progress.lesson_id
           )
         WHERE user_id IS NULL
           AND 1 = (
             SELECT count(*)
               FROM enrollments e
               JOIN units u ON u.course_id = e.course_id
               JOIN lessons l ON l.unit_id = u.id
              WHERE l.id = lesson_progress.lesson_id
           );
      `)
    }

    ctx.createIndex('lesson_progress_lesson_idx', 'lesson_progress', ['lesson_id'])
    ctx.createIndex(
      'lesson_progress_user_lesson_idx',
      'lesson_progress',
      ['user_id', 'lesson_id'],
      { unique: true },
    )
  },
}
