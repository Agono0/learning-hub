import type { Migration } from './runner'

/**
 * Server-side page learning plans (spec 05 KNW-204 to KNW-206). Accepting a learning path used to
 * live on the device; these two tables keep the plan with the workspace so every surface reads the
 * same items. A plan belongs to one target page, and an item is one step at a position. Additive
 * and idempotent.
 */
export const pageLearningPlansMigration: Migration = {
  id: 84,
  name: 'page-learning-plans',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_learning_plans (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        target_page_id TEXT NOT NULL,
        locked INTEGER NOT NULL DEFAULT 0,
        lock_reason TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS page_learning_plans_target_idx
        ON page_learning_plans(workspace_id, target_page_id);
    `)
  },
}
