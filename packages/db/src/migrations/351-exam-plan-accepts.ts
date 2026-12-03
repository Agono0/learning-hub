import type { Migration } from './runner'

/**
 * 351, accepted exam plans (spec 19.24, PLN-321).
 *
 * One row per exam whose review plan the learner accepted. It records when, how many blocks the
 * accept created and how much time they hold, which is what makes a second accept refusable with
 * the first acceptance's date instead of doubling the learner's week. Blocks themselves live in
 * `planned_blocks` with `source = 'exam-prep'`; this table only records the decision.
 * Additive and idempotent.
 */
export const examPlanAcceptsMigration: Migration = {
  id: 351,
  name: 'exam-plan-accepts',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "exam_plan_accepts" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "exam_id" INTEGER NOT NULL,
      "exam_title" TEXT NOT NULL,
      "accepted_at" TEXT NOT NULL,
      "block_count" INTEGER NOT NULL,
      "total_minutes" INTEGER NOT NULL,
      "planned_reviews" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "exam_plan_accepts_exam_uq" ON "exam_plan_accepts" ("exam_id");`,
    )
  },
}
