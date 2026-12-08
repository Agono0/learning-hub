/**
 * Tasks handlers (S3-16) — POST /api/tasks/bulk.
 *
 * The single batch path (multi-select bar, S3-70): one core `bulkOp` over a
 * selection, persisted transactionally. Per-task failures never abort the
 * batch — they land in `skipped` with a reason code (and unknown ids come back
 * as `{ id, reason: { code: 'notFound' } }` so the UI can point at the rows).
 */
import { z } from 'zod'
import { bulkApplyTaskItems } from '@learning-hub/db/repos/tasks'
import { bulkOpSchema } from '@learning-hub/core/tasks'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { taskErrorResponse } from '../_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(200),
  op: bulkOpSchema,
})

/** POST /api/tasks/bulk — `{ ids, op }` → `{ applied, skipped }`. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  try {
    const body = await readJson(req, bodySchema)
    const result = bulkApplyTaskItems(body.ids, body.op)
    return Response.json(result)
  } catch (err) {
    return taskErrorResponse(err)
  }
})
