/** POST /api/threads/[id]/reopen — put a resolved thread back on the page (PGS-313). */
import { findCommentThreadAnywhere, reopenCommentThread } from '@learning-hub/db/repos/comments'
import { withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { notFound, routeId, type IdContext } from '../../../pages/_collab'

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const id = await routeId(ctx)
  // LH-AUTH: as on resolve, the seat is checked on the thread's own workspace before the write.
  const existing = findCommentThreadAnywhere(id)
  if (!existing) notFound('Thread')
  requireWorkspaceMember(principal, existing.workspaceId)
  const thread = reopenCommentThread({ id, workspaceId: existing.workspaceId })
  if (!thread) notFound('Thread')
  return Response.json({ thread })
})
