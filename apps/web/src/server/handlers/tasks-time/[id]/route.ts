/**
 * Tasks handlers batch C (S3-18) — worklog inline corrections.
 *
 * DELETE /api/tasks-time/[id] — removes one erroneous session row and
 * re-derives the task's per-day map (S3-28's inline correction path; the
 * correction deletes the offending row, which is how SP's worklog edits
 * behave — the map is recomputed, never patched by hand).
 */
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { deleteTimeLog } from '@learning-hub/db/repos/tasks'
import { routeId, type IdContext } from '../../tasks/_shared'

export const access = { public: false, scope: 'actor', capability: 'content.delete' } as const

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const deleted = deleteTimeLog(id)
  if (!deleted) {
    return Response.json({ error: 'Time log not found' }, { status: 404 })
  }
  return Response.json({ deleted: true })
})
