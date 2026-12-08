/**
 * Tasks handlers (spec 17.76, MDQ-002) - POST /api/tasks/paste.
 *
 * The bulk create for a pasted markdown list: `{ drafts, keepDone, today }` makes every task and
 * subtask in one transaction (parents first, so subtasks get their parent id) and returns
 * `{ created: [{ id, subtaskIds }], total, withSubtasks, skippedNoTitle }`. Any failure rolls the
 * whole paste back so the page keeps the text and a retry never doubles earlier tasks.
 * The drafts are bounded by the same caps as the parser (200 tasks in all, 50 subtasks each).
 */
import { z } from 'zod'
import { createPastedTasks } from '@learning-hub/db/repos/task-paste'
import { markdownTaskDraftSchema, MAX_PASTE_TASKS } from '@learning-hub/core/tasks/markdown'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { taskErrorResponse } from '../_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z
  .object({
    drafts: z.array(markdownTaskDraftSchema).min(1).max(MAX_PASTE_TASKS),
    keepDone: z.boolean().default(false),
    /** The learner's local day, so `@tomorrow` and repeat start days match their calendar. */
    today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict()
  .refine(
    (b) => b.drafts.reduce((n, d) => n + 1 + d.subtasks.length, 0) <= MAX_PASTE_TASKS,
    'A paste makes at most 200 tasks in all.',
  )

/** POST /api/tasks/paste - 201 with the created ids. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  try {
    const body = await readJson(req, bodySchema)
    const result = createPastedTasks(body.drafts, { today: body.today, keepDone: body.keepDone })
    return Response.json(result, { status: 201 })
  } catch (err) {
    return taskErrorResponse(err)
  }
})
