import type { Migration } from './runner'

/**
 * 724, the UID an imported plan block came from.
 *
 * Importing a plan file (spec 19.8 PLN-171) has one property that must hold: importing the same file
 * twice changes nothing, and importing it again after the event was edited upstream updates the
 * block rather than adding a second one. Both are decided by the UID the file gives the event, so the
 * block has to remember it.
 *
 * One nullable text column on `planned_blocks` plus a unique index on it: a UID identifies one block,
 * and a database that holds the same UID twice is a bug the index makes impossible. Blocks that were
 * not imported keep NULL, and SQLite allows any number of NULLs in a unique index, so nothing
 * existing changes. `source` already says 'study-plan' or 'exam-prep'; an imported block is marked
 * 'import' there by the writer, and this column says which event it was.
 *
 * Additive and idempotent. A database built from `schema.ts` already has the column, and a database
 * with no `planned_blocks` table is left alone.
 */
export const planImportSourceUidMigration: Migration = {
  id: 724,
  name: 'plan-import-source-uid',
  up(ctx) {
    ctx.addColumn('planned_blocks', 'source_uid', 'TEXT')
    ctx.createIndex('planned_blocks_source_uid_idx', 'planned_blocks', ['source_uid'], {
      unique: true,
    })
  },
}
