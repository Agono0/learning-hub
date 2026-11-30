import type { Migration } from './runner'

/**
 * The Single key shortcuts setting (spec 04 PGS-305 rule 1). On by default, because a single key only
 * acts with a selection or a list focused; the person can turn it off. Additive and idempotent.
 */
export const singleKeyShortcutsMigration: Migration = {
  id: 159,
  name: 'single-key-shortcuts',
  up(ctx) {
    ctx.addColumn('user_settings', 'single_key_shortcuts', 'INTEGER NOT NULL DEFAULT 1')
  },
}
