/**
 * Tasks handlers (S3-21/S3-37) — one attachment.
 * DELETE /api/tasks-attachments/[id].
 */
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { deleteTaskAttachment } from '@learning-hub/db/repos/tasks'
import { routeId, type IdContext } from '../../tasks/_shared'

export const access = { public: false, scope: 'actor', capability: 'content.delete' } as const

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const deleted = deleteTaskAttachment(id)
  if (!deleted) {
    return Response.json({ error: 'Attachment not found' }, { status: 404 })
  }
  return Response.json({ deleted: true })
})
