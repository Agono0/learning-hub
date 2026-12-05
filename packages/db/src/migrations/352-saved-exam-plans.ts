import type { Migration } from './runner'

/**
 * 352, saved exam plans (spec 19.24, PLN-325).
 *
 * One row per exam whose review plan the learner saved: when it was computed, the assumptions it
 * used, and whether it was accepted (the acceptance itself lives in `exam_plan_accepts`). The row
 * is replaced, never duplicated, so recomputing a plan keeps one saved plan per exam and the
 * earlier one is not kept. Additive and idempotent.
 */
export const savedExamPlansMigration: Migration = {
  id: 352,
  name: 'saved-exam-plans',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "saved_exam_plans" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "exam_id" INTEGER NOT NULL,
      "computed_at" TEXT NOT NULL,
      "assumptions_json" TEXT NOT NULL,
      "accepted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "saved_exam_plans_exam_uq" ON "saved_exam_plans" ("exam_id");`,
    )
  },
}
