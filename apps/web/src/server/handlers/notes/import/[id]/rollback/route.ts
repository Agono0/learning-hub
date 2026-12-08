/**
 * /api/notes/import/[id]/rollback — undo one import job.
 *
 * Removes exactly the notes that job created, and keeps (with a reason) any
 * note the user edited after the import (IPT-004 rule 7). The response lists
 * what was kept so the UI can say so instead of claiming a clean undo.
 */
import { rollbackImportJobInScope } from '@learning-hub/db/repos/notes-import'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.delete' } as const

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const jobId = Number(id)
  if (!Number.isInteger(jobId) || jobId <= 0) {
    throw new ApiError(400, 'invalid import job id')
  }
  // This deletes notes, so the job has to be the caller's before the delete is reached (#7089).
  const result = rollbackImportJobInScope({ actorId: principal.actorId }, jobId)
  return Response.json({
    ok: true,
    jobId: result.job.id,
    status: result.job.status,
    removed: result.removed,
    kept: result.kept,
  })
})
