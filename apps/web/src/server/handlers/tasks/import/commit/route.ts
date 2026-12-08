/**
 * /api/tasks/import/commit — apply a previewed import as one batch (19.08, PLN-174 rules 2, 3, 6).
 *
 * The caller sends the file again plus the counts it showed the person. The file is previewed again
 * here, so the operations come from the same rules the person saw; the counts must match that fresh
 * preview or nothing runs (rule 3). `applyImportOps` then checks the whole batch before anything is
 * written: a merge that would overwrite a minutes value already there fails the batch, not one row.
 *
 * The batch row records the real task ids the commit made and the ids whose minutes it filled, so an
 * undo acts on exactly those rows and never on a task matched by title.
 *
 * The batch id comes from the global CSPRNG (`crypto.randomUUID`, the source packages/core/src/
 * crypto-random.ts allows for non-secret identifiers) rather than `node:crypto`: a handler runs in
 * the hub worker as well as on the server, and `node:crypto` is aliased to a shim there.
 */
import { z } from 'zod'
import {
  applyImportOps,
  commitTaskImport,
  previewTaskImport,
} from '@learning-hub/core/import/tasks'
import { createImportBatch } from '@learning-hub/db/repos/import-batches'
import {
  createTaskItem,
  setTaskImportBatch,
  listTaskItems,
  updateTaskItem,
} from '@learning-hub/db/repos/tasks'
import { withTransaction } from '@learning-hub/db/transaction'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { existingFromTasks, minutesToMs } from '@/server/handlers/tasks/import/_shared'

export const access = { public: false, scope: 'actor', capability: 'content.create' } as const

const EXISTING_LIMIT = 5000

/** The csv column's declared cap, and the reader cap that matches it (as in the preview route). */
const MAX_CSV_CHARS = 2_000_000
const MAX_CSV_BODY_BYTES = MAX_CSV_CHARS * 4 + 4 * 1024

const commitSchema = z
  .object({
    csv: z.string().min(1).max(MAX_CSV_CHARS),
    counts: z
      .object({
        create: z.number().int().nonnegative(),
        merge: z.number().int().nonnegative(),
        skip: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict()

/** POST /api/tasks/import/commit — 201 with the batch and what it changed. */
export const POST = withRoute(async (req: Request) => {
  const { actorId } = requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, commitSchema, { maxBytes: MAX_CSV_BODY_BYTES })
  const existing = existingFromTasks(
    listTaskItems({ parentId: 'any', includeDone: true, limit: EXISTING_LIMIT }),
  )
  const preview = previewTaskImport(body.csv, existing)
  if (!preview.ok) return errorJson({ error: preview.reason, code: preview.reason }, 400)

  const now = Date.now()
  // Placeholder ids: the task store assigns the real ones on insert, and they are recorded below.
  const committed = commitTaskImport(
    preview,
    body.counts,
    crypto.randomUUID(),
    (row) => `row-${row}`,
    now,
  )
  if (!committed.ok) return errorJson({ error: committed.refusal, code: committed.refusal }, 400)

  const applied = applyImportOps(existing, committed.ops)
  if (!applied.ok) return errorJson({ error: applied.refusal, code: applied.refusal }, 409)

  const createdIds: string[] = []
  const filledIds: string[] = []
  const batch = withTransaction(() => {
    for (const op of committed.ops) {
      if (op.op === 'create') {
        const task = createTaskItem({
          title: op.task.title,
          due: op.task.dueDate,
          estimateMs: op.task.minutes === null ? null : minutesToMs(op.task.minutes),
        })
        setTaskImportBatch(task.id, committed.batch.id)
        createdIds.push(String(task.id))
      } else {
        updateTaskItem(Number(op.taskId), { estimateMs: minutesToMs(op.minutes) })
        filledIds.push(op.taskId)
      }
    }
    return createImportBatch({ ...committed.batch, createdIds, filledIds }, actorId)
  })

  return Response.json(
    { batch, created: createdIds.length, filled: filledIds.length, skipped: preview.skipped },
    { status: 201 },
  )
})
