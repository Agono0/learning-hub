/**
 * 078, tree tint (L3, spec 07/MKT-40202).
 *
 * Additive: one column on `user_world_settings`, default '' (each species keeps its own
 * foliage color). A row written before this migration reads ''.
 */
import type { Migration } from './runner'

export const treeTintMigration: Migration = {
  id: 78,
  name: 'tree-tint',
  up(ctx) {
    ctx.addColumn('user_world_settings', 'tree_tint', "TEXT NOT NULL DEFAULT ''")
  },
}
