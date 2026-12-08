/**
 * Tasks handlers batch B (S3-17) — POST /api/tasks-projects/[id]/duplicate.
 * Copies the project with its OPEN tasks (done/won't-do stay behind);
 * duplicating an archived project is a 400 — restore it first.
 */
import { duplicateTaskProjectRow } from '@learning-hub/db/repos/tasks'
import { withRoute } from '@/lib/api'
import { routeId, taskErrorResponse, type IdContext } from '../../../tasks/_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  try {
    const project = duplicateTaskProjectRow(id)
    if (!project) return Response.json({ error: 'Project not found' }, { status: 404 })
    return Response.json({ project }, { status: 201 })
  } catch (err) {
    return taskErrorResponse(err)
  }
})
