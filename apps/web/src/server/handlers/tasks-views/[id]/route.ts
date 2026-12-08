/**
 * Tasks handlers batch B (S3-17) — one saved task view / board.
 * PATCH  /api/tasks-views/[id] — `{ name?, kind?, filter?, sortBy?, groupBy? }`.
 * DELETE /api/tasks-views/[id].
 */
import { z } from 'zod'
import { deleteTaskViewRow, updateTaskViewRow } from '@learning-hub/db/repos/tasks'
import { readJson, withRoute } from '@/lib/api'
import { routeId, taskErrorResponse, type IdContext } from '../../tasks/_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

const patchSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  kind: z.enum(['kanban', 'eisenhower', 'custom']).optional(),
  filter: z.record(z.string(), z.unknown()).optional(),
  sortBy: z.string().max(40).nullable().optional(),
  groupBy: z.string().max(40).nullable().optional(),
})

/** PATCH /api/tasks-views/[id]. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  try {
    const body = await readJson(req, patchSchema)
    const view = updateTaskViewRow(id, body)
    if (!view) return Response.json({ error: 'View not found' }, { status: 404 })
    return Response.json({ view })
  } catch (err) {
    return taskErrorResponse(err)
  }
})

/** DELETE /api/tasks-views/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const deleted = deleteTaskViewRow(id)
  if (!deleted) return Response.json({ error: 'View not found' }, { status: 404 })
  return Response.json({ deleted: true })
})
