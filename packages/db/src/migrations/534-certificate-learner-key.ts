/**
 * 534, a certificate names its learner (spec 22.9 REL-1003 rule 1, the set the schema could not hold).
 *
 * A certificate is per learner per course. Until now the table held one row per course and nothing
 * identified the holder, so the second learner could not exist and the uniqueness the app relies on
 * had no learner in its key. This adds the learner and moves the uniqueness in the same step, so
 * there is never a moment where the table has no uniqueness at all.
 *
 * Idempotent, as every step here must be: the column is added only when it is missing, the old index
 * is dropped only if it is there, and the new one is created only if it is not.
 */
import type { Migration } from './runner'

export const certificateLearnerKeyMigration: Migration = {
  id: 534,
  name: 'certificate-learner-key',
  up(ctx) {
    if (!ctx.hasTable('certificates')) return
    // The default is the backfill: every existing row belongs to the one learner of its own database,
    // which is the same placeholder `enrollments.user_id` and `lesson_progress.user_id` already use.
    ctx.addColumn('certificates', 'user_id', `TEXT NOT NULL DEFAULT 'default'`)
    ctx.raw.exec(`DROP INDEX IF EXISTS "certificates_course_idx"`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "certificates_course_user_idx" ON "certificates" ("course_id", "user_id")`,
    )
  },
}
