import type { Migration, MigrationContext } from './runner'

/**
 * 811, a project stage's tick state belongs to one learner (#7072, per-learner stage progress).
 *
 * `course_project_stages.checked` and `.completed_at` are one pair of columns on the stage row, so one
 * learner ticking a checklist ticks it for every learner in the workspace, and the stage completion
 * that decides certificate eligibility is the last writer's. `setStageChecks` wrote them with no
 * learner in the predicate because there was nothing to put there.
 *
 * The ticks are not course content. The stage row is: `curriculum.ts` rewrites it from the course file
 * on every import, reconciling by `projectSlug/stageSlug` and deleting the ids that are no longer live.
 * So a learner column on the stage row would be worse than useless - the reconcile Map would keep the
 * last learner's row, leave the others stale, and `goneStages` would delete them by id, which means
 * importing a course would delete other learners' tick state. The state gets its own row, keyed on the
 * stage and the learner, the shape `lesson_progress` uses for lessons and `course_exam_attempts` uses
 * for exam attempts.
 *
 * `learner_id` is NOT NULL and there is no backfill, for the reason a new table can say that honestly:
 * no row here predates the column, so there is nothing to attribute and nothing to guess at. The stage
 * rows keep their `checked` and `completed_at` values untouched and unread by the paths that decide
 * anything for a learner; they stop being written.
 *
 * `workspace_id` is carried because the stage's read is workspace-scoped and a progress row that a
 * workspace's member cannot see should not need a join to establish that.
 *
 * Number 811: 808 is the highest recorded in `docs/migrations/reserved.md`, 809 is held for #8276, and
 * 810 belongs to the workspace/billing lane's `'local'` reader work, which was allocated before this
 * and had not been written into that file - the 810 line is added there with this change so the next
 * lane does not take it either. Recorded there.
 *
 * Additive and idempotent by shape: the CREATE is skipped when the table is already there, which is the
 * case on a fresh database, where the client's `ensureSchemaTables` runs before this registry.
 */
const MIGRATION = 'course-project-stage-progress'

export const courseProjectStageProgressMigration: Migration = {
  id: 811,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    if (ctx.hasTable('course_project_stage_progress')) return
    ctx.raw.exec(`CREATE TABLE "course_project_stage_progress" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT,
      "stage_id" INTEGER NOT NULL REFERENCES "course_project_stages"("id") ON DELETE CASCADE,
      "learner_id" TEXT NOT NULL,
      "checked" TEXT NOT NULL DEFAULT '[]',
      "completed_at" TEXT,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "course_project_stage_progress_learner_uq" ON "course_project_stage_progress" ("stage_id", "learner_id");`,
    )
  },
}
