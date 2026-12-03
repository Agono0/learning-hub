import type { Migration } from './runner'

/**
 * 350, planned study blocks (spec 19.2 PLN-110, 19.24 PLN-323).
 *
 * One row per dated study block the planner placed: the local day key, the block's start and end
 * as minutes from local midnight, its length, the course and exam it serves, and the label the
 * learner reads. `start_minute` is unique within a day, so two blocks can never overlap. Replacing
 * a week's blocks is a delete-then-insert inside one transaction, never an in-place edit.
 * Additive and idempotent.
 */
export const plannedBlocksMigration: Migration = {
  id: 350,
  name: 'planned-blocks',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "planned_blocks" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "date" TEXT NOT NULL,
      "start_minute" INTEGER NOT NULL,
      "end_minute" INTEGER NOT NULL,
      "minutes" INTEGER NOT NULL,
      "course_id" INTEGER,
      "exam_id" INTEGER,
      "label" TEXT NOT NULL,
      "source" TEXT NOT NULL DEFAULT 'study-plan',
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "planned_blocks_date_start_idx" ON "planned_blocks" ("date", "start_minute");`,
    )
  },
}
