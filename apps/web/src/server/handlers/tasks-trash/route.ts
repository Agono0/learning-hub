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
 */
import { trashEntrySchema } from '@learning-hub/core'
import { restoreTrashedTask } from '@learning-hub/db'
import { z } from 'zod'
import { ApiError, readJson, withRoute } from '@/lib/api'

const bodySchema = z.object({ entry: trashEntrySchema })

export const POST = withRoute(async (req: Request) => {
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
