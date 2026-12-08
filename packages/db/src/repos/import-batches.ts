/**
 * Import batches (19.08, PLN-174) — the table behind `@learning-hub/core`'s `import/tasks` rules.
 *
 * A batch records what an import did, so an undo can act on the rows it made and on the rows whose
 * minutes it filled without matching on titles. `undoneAt` is written once; the row stays after an
 * undo so the history still says what happened, and a second undo is a no-op.
 */
import { and, desc, eq } from 'drizzle-orm'
import type { ImportBatch } from '@learning-hub/core/import/tasks'
import { getDb, type LearningHubDB } from '../client'
import { importBatches } from '../schema'

type BatchRow = typeof importBatches.$inferSelect

function batchFromRow(row: BatchRow): ImportBatch {
  return {
    id: row.id,
    kind: row.kind as ImportBatch['kind'],
    rowCount: row.rowCount,
    createdAt: row.createdAt,
    undoneAt: row.undoneAt,
    createdIds: (row.createdIdsJson ?? []) as string[],
    filledIds: (row.filledIdsJson ?? []) as string[],
  }
}

/** Store a batch the core's `commitTaskImport` returned, with the real task ids the commit made. */
export function createImportBatch(
  batch: ImportBatch,
  userId: string,
  database?: LearningHubDB,
): ImportBatch {
  const db = database ?? getDb()
  db.insert(importBatches)
    .values({
      id: batch.id,
      userId,
      kind: batch.kind,
      rowCount: batch.rowCount,
      createdIdsJson: batch.createdIds,
      filledIdsJson: batch.filledIds,
      createdAt: batch.createdAt,
      undoneAt: batch.undoneAt,
    })
    .run()
  return batch
}

/**
 * The actor a batch belongs to, or null when there is no such batch.
 *
 * `import_batches.user_id` is NOT NULL, so every batch names one actor, and an undo acts on that
 * actor's tasks. Read on its own so a route can assert ownership without the core `ImportBatch` type
 * growing a field no other caller reads.
 */
export function importBatchOwnerId(id: string, database?: LearningHubDB): string | null {
  const db = database ?? getDb()
  const row = db
    .select({ userId: importBatches.userId })
    .from(importBatches)
    .where(eq(importBatches.id, id))
    .get()
  return row?.userId ?? null
}

/** One batch by id, or null. */
export function getImportBatch(id: string, database?: LearningHubDB): ImportBatch | null {
  const db = database ?? getDb()
  const row = db.select().from(importBatches).where(eq(importBatches.id, id)).get()
  return row ? batchFromRow(row) : null
}

/** Batches newest first, so the screen can offer the last one to undo. */
export function listImportBatches(
  opts: { userId?: string; limit?: number; database?: LearningHubDB } = {},
): ImportBatch[] {
  const db = opts.database ?? getDb()
  const query = db
    .select()
    .from(importBatches)
    .where(opts.userId === undefined ? undefined : and(eq(importBatches.userId, opts.userId)))
    .orderBy(desc(importBatches.createdAt), desc(importBatches.id))
  const rows = (opts.limit === undefined ? query : query.limit(opts.limit)).all()
  return rows.map(batchFromRow)
}

/** Mark a batch undone. Returns the batch, or null when it does not exist. */
export function markImportBatchUndone(
  id: string,
  at: number,
  database?: LearningHubDB,
): ImportBatch | null {
  const db = database ?? getDb()
  db.update(importBatches).set({ undoneAt: at }).where(eq(importBatches.id, id)).run()
  return getImportBatch(id, database)
}
