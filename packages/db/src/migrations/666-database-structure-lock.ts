import type { Migration } from './runner'

/**
 * Database structure lock (spec 19.3 DBS-090).
 *
 * One column on `databases`: `open` (the default), `structure` (properties and views are fixed while
 * rows stay editable) or `full` (nothing may change). The rules are
 * `@learning-hub/core/databases/structure-lock`; this column only holds the level an owner chose, and
 * the repo refuses the write the rule refuses.
 *
 * Number 666, assigned to section 6 slice I. Additive and idempotent.
 */
export const databaseStructureLockMigration: Migration = {
  id: 666,
  name: 'database-structure-lock',
  up(ctx) {
    ctx.addColumn('databases', 'lock_level', "TEXT NOT NULL DEFAULT 'open'")
  },
}
