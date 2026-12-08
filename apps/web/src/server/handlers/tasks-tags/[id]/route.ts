/**
 * Tasks handlers batch B (S3-17) — one tag.
 *
 * PATCH  /api/tasks-tags/[id] — `{ name?, color? }` (renames re-normalize;
 *        a name clash is a 409).
 * DELETE /api/tasks-tags/[id] — unlinks every task, then removes the row.
 */
import { z } from 'zod'
import { deleteTaskTag, updateTaskTag } from '@learning-hub/db/repos/tasks'
import { readJson, withRoute } from '@/lib/api'
import { routeId, taskErrorResponse, type IdContext } from '../../tasks/_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

const patchSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  color: z.string().max(40).nullable().optional(),
})

/** PATCH /api/tasks-tags/[id]. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  try {
    const body = await readJson(req, patchSchema)
    const tag = updateTaskTag(id, body)
    if (!tag) return Response.json({ error: 'Tag not found' }, { status: 404 })
    return Response.json({ tag })
  } catch (err) {
    return taskErrorResponse(err)
  }
})

/** DELETE /api/tasks-tags/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const deleted = deleteTaskTag(id)
  if (!deleted) return Response.json({ error: 'Tag not found' }, { status: 404 })
  return Response.json({ deleted: true })
})
