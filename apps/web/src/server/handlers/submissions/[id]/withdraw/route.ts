/**
 * Take a turn in back (spec 09 COL-1083). A member may withdraw until the teacher opens the
 * submission; the withdraw is logged with the time the server set, and a withdrawn page is not
 * shown to the teacher.
 */
import { z } from 'zod'
import { getTurnIn, withdrawTurnIn } from '@learning-hub/db/repos/page-turn-ins'
import { canWithdraw, withdrawLog } from '@learning-hub/core/assignments/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, type IdContext } from '../../../pages/_collab'

const bodySchema = z.object({ workspaceId: z.string().optional() }).strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req)
  const submissionId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  readJson(req, bodySchema)
  return pageAction(() => {
    const row = getTurnIn(submissionId)
    if (!row || row.workspaceId !== workspaceId) throw new ApiError(404, 'Submission not found')
    const now = Date.now()
    if (
      !canWithdraw({ state: row.state, openedAtMs: row.openedAt, withdrawnAtMs: row.withdrawnAt })
    )
      throw new ApiError(
        409,
        'The teacher has opened this submission',
        undefined,
        'submission.opened',
      )
    const withdrawn = withdrawTurnIn({ id: row.id, nowMs: now })
    return Response.json({
      submission: withdrawn,
      logged: withdrawLog({ actorId: principal.actorId, nowMs: now }),
    })
  })
})
