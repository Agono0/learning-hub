/**
 * /api/tasks/trash (S3-12, S3-76).
 *
 * The trash is device-local and lives in the browser, not the database: a deletion stays on the
 * device that made it, because a snapshot-sync merge would resurrect it everywhere. So this route
 * does not list or store entries; it does the one thing the client cannot, which is put a task back.
 *
 * POST { entry } restores the snapshot a delete handed back: the task row, its subtasks, its
 * attachments and its tag links, in one transaction. 409 when the id is taken, because restoring
 * over a live task would replace something the person did not delete.
 *
 * The guard is the lane-L8 `requirePrincipal` from `@/lib/auth`: this route writes to the database,
 * so it declares a caller even though the older routes around it declare none. The capability
 * argument is a later job; the identity check is not.
 */
import { trashEntrySchema } from '@learning-hub/core/tasks/trash'
import { restoreTrashedTask } from '@learning-hub/db/repos/tasks'
import { z } from 'zod'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({ entry: trashEntrySchema })

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const restored = restoreTrashedTask(body.entry)
  if (!restored) {
    throw new ApiError(
      409,
      'that task cannot be restored: its id is in use, or the entry has no rows',
    )
  }
  return Response.json({ ok: true, taskId: body.entry.taskId })
})
