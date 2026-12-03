import type { Migration } from './runner'

/**
 * 303, scene catalog order and last use (lane A6, spec 08 AMB-1206).
 *
 * The picker used to list scenes oldest-first, which is the order they were
 * created in, not the order the user wants. sort_order is the explicit position
 * (ties break by id, so every device agrees) and last_used_at feeds the
 * "recent" row.
 *
 * Both columns are defaulted so an existing database keeps its current order:
 * every row starts at 0 and falls back to the id tie-break, which is the old
 * behaviour exactly. Additive and idempotent.
 */
export const sceneOrderMigration: Migration = {
  id: 303,
  name: 'scene-order',
  up(ctx) {
    ctx.addColumn('scenes', 'sort_order', 'INTEGER NOT NULL DEFAULT 0')
    ctx.addColumn('scenes', 'last_used_at', 'TEXT')
    ctx.createIndex('scenes_sort_idx', 'scenes', ['sort_order'])
  },
}
