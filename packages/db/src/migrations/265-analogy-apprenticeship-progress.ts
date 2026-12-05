import type { Migration } from './runner'

/**
 * 265, analogy and apprenticeship progress (lane B4, spec 39 file 08, APT-801).
 *
 * Both studios kept their progress in React state, so a reload lost the last
 * trace, the answers and the unlocked principles, and a completed suite's score
 * vanished with the tab. One row per suite records the stage, the active trace,
 * the principles unlocked, the answers given and the last scores from both
 * surfaces.
 *
 * Device-local like the rest of the study tables: no owner column, because the
 * database belongs to one learner and the route derives the owner from the
 * session. Additive and idempotent.
 */
export const analogyApprenticeshipProgressMigration: Migration = {
  id: 265,
  name: 'analogy-apprenticeship-progress',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "analogy_progress" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "suite_id" TEXT NOT NULL,
      "surface" TEXT NOT NULL DEFAULT 'analogy',
      "stage" INTEGER NOT NULL DEFAULT 1,
      "trace_id" TEXT,
      "principle_ids" TEXT NOT NULL DEFAULT '[]',
      "answers" TEXT NOT NULL DEFAULT '{}',
      "analogy_score" INTEGER,
      "apprenticeship_score" INTEGER,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "analogy_progress_suite_uq" ON "analogy_progress" ("suite_id");`,
    )
  },
}
