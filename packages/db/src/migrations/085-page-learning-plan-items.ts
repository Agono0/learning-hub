import type { Migration } from './runner'

/**
 * The steps of a page learning plan (spec 05 KNW-206). One row per concept at a position, unique
 * per plan and concept so accepting the same path twice adds nothing. Additive and idempotent.
 */
export const pageLearningPlanItemsMigration: Migration = {
  id: 85,
  name: 'page-learning-plan-items',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_learning_plan_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id TEXT NOT NULL REFERENCES page_learning_plans(id) ON DELETE CASCADE,
        concept_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS page_learning_plan_items_unique_idx
        ON page_learning_plan_items(plan_id, concept_id);
    `)
  },
}
