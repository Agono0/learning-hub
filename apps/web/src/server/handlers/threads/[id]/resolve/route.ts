/** POST /api/threads/[id]/resolve — resolve a thread and hide its marker (PGS-313). */
import { findCommentThreadAnywhere, resolveCommentThread } from '@learning-hub/db/repos/comments'
import { withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { notFound, routeId, type IdContext } from '../../../pages/_collab'

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const id = await routeId(ctx)
  // LH-AUTH: the thread is read first so the seat is checked on the workspace the thread lives in.
  // Resolving is a write to that workspace's page, and knowing a thread id is not a seat in it.
  const existing = findCommentThreadAnywhere(id)
  if (!existing) notFound('Open thread')
  requireWorkspaceMember(principal, existing.workspaceId)
  const thread = resolveCommentThread({
    id,
    workspaceId: existing.workspaceId,
    actorId: principal.actorId,
  })
  if (!thread) notFound('Open thread')
  return Response.json({ thread })
})
