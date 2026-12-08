/**
 * Tasks handlers batch B (S3-17) — one task list section.
 * PATCH /api/tasks-sections/[id] — `{ name?, sortOrder? }`.
 * DELETE /api/tasks-sections/[id] — sections have no dependents.
 */
import { z } from 'zod'
import { deleteSection, updateSection } from '@learning-hub/db/repos/tasks'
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
  sortOrder: z.number().int().optional(),
})

/** PATCH /api/tasks-sections/[id]. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  try {
    const body = await readJson(req, patchSchema)
    const section = updateSection(id, body)
    if (!section) return Response.json({ error: 'Section not found' }, { status: 404 })
    return Response.json({ section })
  } catch (err) {
    return taskErrorResponse(err)
  }
})

/** DELETE /api/tasks-sections/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const deleted = deleteSection(id)
  if (!deleted) return Response.json({ error: 'Section not found' }, { status: 404 })
  return Response.json({ deleted: true })
})
