import type { Migration } from './runner'

/**
 * 354, exam plan versions (spec 19/03, PLN-125).
 *
 * Every regenerated plan is stored as a new version with the timestamp it was made, the inputs it
 * was made from (as a hash and as JSON) and the plan itself, so the previous version stays readable
 * for comparison (rule 5). Only the newest three are kept per exam and older ones are dropped with
 * a note (rule 6); the pruning is the repository's job, not this migration's. Additive and
 * idempotent.
 */
export const prepPlanVersionsMigration: Migration = {
  id: 354,
  name: 'prep-plan-versions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "prep_plan_versions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "exam_id" INTEGER NOT NULL,
      "created_at" TEXT NOT NULL,
      "mode" TEXT NOT NULL,
      "inputs_hash" TEXT NOT NULL,
      "inputs_json" TEXT NOT NULL,
      "plan_json" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "prep_plan_versions_exam_idx" ON "prep_plan_versions" ("exam_id", "created_at");`,
    )
  },
}
