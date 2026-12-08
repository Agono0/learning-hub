/**
 * Take a turn in back (spec 09 COL-1083). A member may withdraw until the teacher opens the
 * submission; the withdraw is logged with the time the server set, and a withdrawn page is not
 * shown to the teacher.
 */
import { z } from 'zod'
import { getMemberTurnIn, withdrawTurnIn } from '@learning-hub/db/repos/page-turn-ins'
import { canWithdraw, withdrawLog } from '@learning-hub/core/assignments/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, type IdContext } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** The code is the answer: the client maps it to catalog copy (the server has no locale). */
const NOT_FOUND = 'submission.not_found'

const bodySchema = z.object({ workspaceId: z.string().optional() }).strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const submissionId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  readJson(req, bodySchema)
  return pageAction(() => {
    // One read, inside the workspace and for a member of the work: a stranger's id answers 404.
    const row = getMemberTurnIn({ id: submissionId, workspaceId, actorId: principal.actorId })
    if (!row) throw new ApiError(404, NOT_FOUND, undefined, NOT_FOUND)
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
    const withdrawn = withdrawTurnIn({
      id: row.id,
      workspaceId,
      actorId: principal.actorId,
      nowMs: now,
    })
    if (!withdrawn) throw new ApiError(404, NOT_FOUND, undefined, NOT_FOUND)
    return Response.json({
      submission: withdrawn,
      logged: withdrawLog({ actorId: principal.actorId, nowMs: now }),
    })
  })
})
