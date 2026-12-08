import type { Migration } from './runner'

/**
 * 805, the saved exam plan belongs to a seat (#8213). Number allocated in `docs/migrations/reserved.md`.
 *
 * `saved_exam_plans` was keyed on the exam alone - `saved_exam_plans_exam_uq` on `exam_id` - and the
 * writer upserted on that target, so on a workspace-shared exam date a second member's regenerate
 * replaced the first member's saved plan, its `acceptedAt` included, and the first member's next read
 * of "their" plan was the second member's assumptions. The exam is meant to be shared; the computed
 * answer about it is one learner's.
 *
 * The row takes a `learner_id`, NULL meaning the install's own seat, and the unique index is split per
 * shape the way 780, 782, 783, 787 and 804 split theirs: `(exam_id)` over the rows with no learner and
 * `(exam_id, learner_id)` over the rest. One index cannot do both, because SQLite treats every NULL as
 * distinct - an index over the pair would stop constraining the install's own rows and let a second
 * save for one exam through.
 *
 * **What this does to the rows already there: nothing, and that is the answer rather than an omission.**
 * Every existing row predates the column and is the install's own plan: a one-seat install wrote it,
 * and the column cannot say otherwise about a row written when the table held one plan per exam. They
 * keep their exam, their computed date, their assumptions and their acceptance, they stay constrained
 * to one per exam by the NULL-shape index, and they keep reading back to the seat that wrote them. No
 * UPDATE is issued, because a backfill here could only invent an owner, and the wrong owner on a plan
 * is worse than no owner: the row would then be served to one member as their own computed answer.
 *
 * Idempotent by shape rather than by a marker: the column is added only while it is absent, and both
 * indexes are `IF NOT EXISTS`. The old single-column index is dropped by name, so a database that
 * stopped migrating before 352 has no index to drop and is left alone.
 */
const MIGRATION = 'saved-exam-plan-learner'

export const savedExamPlanLearnerMigration: Migration = {
  id: 805,
  name: MIGRATION,
  up(ctx) {
    if (!ctx.hasTable('saved_exam_plans')) return
    const columns = ctx.raw.prepare('PRAGMA table_info("saved_exam_plans")').all() as {
      name: string
    }[]
    // Only the ALTER is conditional. Returning here skipped the two indexes below, so a table that
    // already had the column from an interrupted run kept the old unique-on-exam index and one
    // member's plan could still replace another's.
    if (!columns.some((column) => column.name === 'learner_id')) {
      ctx.raw.exec('ALTER TABLE "saved_exam_plans" ADD COLUMN "learner_id" TEXT')
    }
    // The index this replaces: unique on the exam alone, which is the rule that made one member's plan
    // replace another's. Dropped before the replacement is created so the pair cannot both exist.
    ctx.raw.exec('DROP INDEX IF EXISTS "saved_exam_plans_exam_uq"')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS saved_exam_plans_exam_uq ON "saved_exam_plans" ("exam_id") WHERE "learner_id" IS NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS saved_exam_plans_learner_uq ON "saved_exam_plans" ("exam_id", "learner_id") WHERE "learner_id" IS NOT NULL',
    )
  },
}
