/**
 * 535, a certificate names its learner (spec 22.9 REL-1003 rule 1, the set the schema could not hold).
 *
 * A certificate is per learner per course. Until now the table held one row per course and nothing
 * identified the holder, so the second learner could not exist and the uniqueness the app relies on
 * had no learner in its key. This adds the learner and moves the uniqueness in the same step, so
 * there is never a moment where the table has no uniqueness at all.
 *
 * Idempotent, as every step here must be. The guards are not in this function: `ctx.addColumn` skips
 * when the table or the column is already present (and re-checks after losing a race on a shared
 * file), `ctx.createIndex` emits IF NOT EXISTS, and the one raw DROP below carries IF EXISTS. This
 * function only has to ask for the steps in the right order.
 */
import type { Migration } from './runner'

export const certificateLearnerKeyMigration: Migration = {
  id: 535,
  name: 'certificate-learner-key',
  up(ctx) {
    if (!ctx.hasTable('certificates')) return
    // The default is the backfill: every existing row belongs to the one learner of its own database,
    // which is the same placeholder `enrollments.user_id` and `lesson_progress.user_id` already use.
    ctx.addColumn('certificates', 'user_id', `TEXT NOT NULL DEFAULT 'default'`)
    // The composite index is created before the course-only one is dropped, and the order matters:
    // this way the table is never left without uniqueness. A failure at the create leaves the old
    // index in place; a failure at the drop leaves the table over-constrained, which is the safe
    // direction to fail. Dropping first would open a window with no uniqueness at all, and a failed
    // create after the drop would leave the table less protected than before the migration ran.
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "certificates_course_user_idx" ON "certificates" ("course_id", "user_id")`,
    )
    ctx.raw.exec(`DROP INDEX IF EXISTS "certificates_course_idx"`)
  },
}
