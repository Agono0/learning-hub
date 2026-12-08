import type { Migration } from './runner'

/**
 * The "won't do" column says the word it means (#3204). Number 794, allocated by main in
 * `docs/migrations/reserved.md`.
 *
 * 031 shipped the flag as `wonthado`, a misspelling of `wontDo` that read as nonsense at every call
 * site. #7439 fixed the model without touching the column: the drizzle property is `wontDo`, the
 * stored name stayed `wonthado`, and `taskItemSchema` gained a preprocess that adopts a row carrying
 * the old spelling, because trash entries store a task snapshot as JSON and restore it through that
 * schema. The property is the half that could be fixed without a migration; the column name is this
 * one.
 *
 * `ALTER TABLE … RENAME COLUMN` keeps the bytes: SQLite rewrites the table's own DDL and any index,
 * trigger or view that names the column, so no row is copied, nothing is dropped and no backfill is
 * needed or possible. No index in this tree covers the column (`task_items_done_idx`, `_due_idx`,
 * `_import_batch_idx`, `_parent_idx`, `_project_idx`, `_workspace_idx` and `_repeat_idx` name other
 * columns), so there is nothing to recreate afterwards.
 *
 * The legacy read stays. `LEGACY_WONT_DO` in `packages/core/src/tasks/shared.ts` still matches the
 * old spelling, and it is load-bearing rather than tidy: a trash entry written before this migration
 * holds a JSON snapshot keyed `wonthado`, and restoring it parses through `taskItemSchema`, so a row
 * that only carries the old spelling has to keep parsing. This migration changes the column; the
 * snapshot in the trash is a different document and the preprocess is what covers it.
 *
 * Idempotent by shape: a database where the column is already `wont_do`, or where `task_items` was
 * never created, is a no-op, so a second run cannot fail on a column that is already renamed.
 *
 * Not knowable from the repository: nothing. This migration reads no row and the result is the same
 * at any row count, including zero, which is the case on a fresh database.
 */
export const taskItemsWontDoColumnMigration: Migration = {
  id: 794,
  name: 'task-items-wont-do-column',
  up(ctx) {
    // A database that never ran 031 holds no task table; creating one here would be this migration
    // inventing a schema another module owns.
    if (!ctx.hasTable('task_items')) return
    // Already renamed: the old spelling is gone, and there is nothing left to rename.
    if (!ctx.hasColumn('task_items', 'wonthado')) return
    // Both names present is a shape this migration cannot resolve without choosing which value wins,
    // and no path in this tree produces it. Leave the table alone rather than guess.
    if (ctx.hasColumn('task_items', 'wont_do')) return
    ctx.raw.exec(`ALTER TABLE "task_items" RENAME COLUMN "wonthado" TO "wont_do"`)
  },
}
