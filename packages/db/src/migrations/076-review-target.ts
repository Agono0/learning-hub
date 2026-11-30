/**
 * 076, daily review target (L3, spec 06/DSG-40302).
 *
 * Reserved number: 076 opens the L3 block (076 to 081). Additive: one column on
 * `user_settings`, default 20, which is the value the Review loop widget had as a
 * constant. Nothing else changes; a row written before this migration reads 20.
 */
import type { Migration } from './runner'

export const reviewTargetMigration: Migration = {
  id: 76,
  name: 'review-target',
  up(ctx) {
    ctx.addColumn('user_settings', 'review_target', 'INTEGER NOT NULL DEFAULT 20')
  },
}
