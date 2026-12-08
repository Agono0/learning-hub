import type { Migration } from './runner'

/**
 * 806, an accepted exam plan belongs to a seat (#8212). Number allocated in `docs/migrations/reserved.md`.
 *
 * `exam_plan_accepts` carried `exam_plan_accepts_exam_uq` on `exam_id` alone, so on a workspace-shared
 * exam date the first member to accept used up the acceptance: every other member's accept was refused
 * with `created: false` and the first member's `acceptedAt`, they got none of the blocks the plan
 * describes, and the row they were shown carried the first member's `blockCount`, `totalMinutes` and
 * `plannedReviews` - figures about someone else's plan. The exam is legitimately shared; the
 * acceptance is one person's act, so the exam keeps its shape and the row takes the seat.
 *
 * `(exam_id)` over the rows with a NULL learner and `(exam_id, learner_id)` over the rest, because a
 * single index over the pair would stop constraining the install's own rows - the split 780, 782, 783,
 * 787, 804 and 805 use. "One acceptance per exam" becomes "one per exam per learner", so the
 * `created: false` refusal refuses only that learner's own repeat.
 *
 * **What this does to the rows already there: they stay, and they stay NULL, with one consequence
 * stated rather than hidden.** An acceptance written before this column cannot say who accepted: on a
 * one-seat install it is the owner's, and on a multi-seat install it is whoever accepted first, which
 * the row does not record. Filling it with a guess would hand one member's acceptance to another, so
 * the row remains the install's own. The cost is that the member who wrote it is no longer refused -
 * their next accept is a new act - and what stops a second set of blocks landing on the first is the
 * placement check in the route plus the `(date, start_minute)` unique index on `planned_blocks`, not
 * this row. That is the honest trade for not inventing an owner, and it is the same call 805 made.
 *
 * Idempotent by shape: the column is added only while it is absent and both indexes are `IF NOT
 * EXISTS`.
 */
const MIGRATION = 'exam-plan-accept-learner'

export const examPlanAcceptLearnerMigration: Migration = {
  id: 806,
  name: MIGRATION,
  up(ctx) {
    if (!ctx.hasTable('exam_plan_accepts')) return
    const columns = ctx.raw.prepare('PRAGMA table_info("exam_plan_accepts")').all() as {
      name: string
    }[]
    // Only the ALTER is conditional; the index swap below is not, or a table that already carried
    // the column kept the unique-on-exam rule this migration exists to replace.
    if (!columns.some((column) => column.name === 'learner_id')) {
      ctx.raw.exec('ALTER TABLE "exam_plan_accepts" ADD COLUMN "learner_id" TEXT')
    }
    ctx.raw.exec('DROP INDEX IF EXISTS "exam_plan_accepts_exam_uq"')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS exam_plan_accepts_exam_uq ON "exam_plan_accepts" ("exam_id") WHERE "learner_id" IS NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS exam_plan_accepts_learner_uq ON "exam_plan_accepts" ("exam_id", "learner_id") WHERE "learner_id" IS NOT NULL',
    )
  },
}
