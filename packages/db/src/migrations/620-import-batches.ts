import type { Migration } from './runner'

/**
 * 620, one row per task import, and the link from a task back to the batch that made it (19.8, PLN-174).
 *
 * `packages/core/src/import/tasks.ts` decides what an import does (preview, commit, undo) over rows
 * that mirror this table, and nothing could store them (docs/wiring-backlog.md:104).
 *
 *   import_batches        the spec's columns (id, user_id, kind, row_count, created_at, undone_at)
 *                         plus the two lists an undo needs: the tasks the batch created and the
 *                         tasks whose minutes it filled. Without those lists an undo would have to
 *                         match on titles, and a task the person has since edited could be deleted
 *                         by mistake (PLN-174 rule 7). `undone_at` is set once and kept, so undoing
 *                         twice does nothing more and the history still says what happened.
 *   task_items.import_batch_id
 *                         which batch made this task. Nullable, and not a foreign key: a task that a
 *                         later edit detaches from its batch must still read normally, and the batch
 *                         row outlives the tasks it made.
 *
 * Additive and nullable: every existing task reads with no batch.
 */
export const importBatchesMigration: Migration = {
  id: 620,
  name: 'import-batches',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS import_batches (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        row_count INTEGER NOT NULL,
        created_ids_json TEXT NOT NULL DEFAULT '[]',
        filled_ids_json TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL,
        undone_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS import_batches_user_idx ON import_batches (user_id, created_at);
    `)
    ctx.addColumn('task_items', 'import_batch_id', 'TEXT')
    ctx.raw.exec(`
      CREATE INDEX IF NOT EXISTS task_items_import_batch_idx ON task_items (import_batch_id);
    `)
  },
}
