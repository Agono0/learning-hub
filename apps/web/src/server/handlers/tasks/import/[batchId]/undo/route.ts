/**
 * /api/tasks/import/:batchId/undo — undo one import, and only that import (19.08, PLN-174 rule 7).
 *
 * The tasks this batch created go, the minutes it filled go back to empty, and every other task is
 * left alone. Undoing twice does nothing more: the batch keeps its first `undoneAt` and the second
 * call reports that it changed nothing.
 */
import { undoImportBatch } from '@learning-hub/core/import/tasks'
import {
  getImportBatch,
  importBatchOwnerId,
  markImportBatchUndone,
} from '@learning-hub/db/repos/import-batches'
import { deleteTaskItem, listTaskItems, updateTaskItem } from '@learning-hub/db/repos/tasks'
import { withTransaction } from '@learning-hub/db/transaction'
import { withRoute } from '@/lib/api'
import { requireOwnedRow, requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { existingFromTasks } from '@/server/handlers/tasks/import/_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

type BatchContext = { params: Promise<{ batchId: string }> }

const EXISTING_LIMIT = 5000

/** POST /api/tasks/import/:batchId/undo */
export const POST = withRoute(async (req: Request, ctx: BatchContext) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { batchId } = await ctx.params
  // A batch belongs to the actor who made it (`import_batches.user_id` is NOT NULL). Undo deletes the
  // tasks it created and empties the minutes it filled, so the row's own actor column decides, and a
  // caller who is not that actor gets the same 404 as a batch that does not exist.
  requireOwnedRow(principal, importBatchOwnerId(batchId))
  const batch = getImportBatch(batchId)
  if (!batch) return errorJson({ error: 'not-found', code: 'not-found' }, 404)

  const before = existingFromTasks(
    listTaskItems({ parentId: 'any', includeDone: true, limit: EXISTING_LIMIT }),
  )
  const now = Date.now()
  const result = undoImportBatch(before, batch, now)
  const kept = new Set(result.tasks.map((t) => t.id))
  const removed = before.filter((t) => !kept.has(t.id))
  const cleared = before.filter(
    (t) =>
      kept.has(t.id) &&
      t.minutes !== null &&
      result.tasks.find((n) => n.id === t.id)?.minutes === null,
  )

  withTransaction(() => {
    for (const task of removed) deleteTaskItem(Number(task.id))
    for (const task of cleared) updateTaskItem(Number(task.id), { estimateMs: null })
    if (result.batch.undoneAt !== batch.undoneAt) markImportBatchUndone(batchId, now)
  })

  return Response.json({
    batch: result.batch,
    deleted: removed.length,
    cleared: cleared.length,
    changed: result.batch.undoneAt !== batch.undoneAt,
  })
})
