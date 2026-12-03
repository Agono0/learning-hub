/** POST /api/threads/[id]/resolve — resolve a thread and hide its marker (PGS-313). */
import { resolveCommentThread } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, routeId, type IdContext } from '../../../pages/_collab'

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const id = await routeId(ctx)
  const thread = resolveCommentThread(id, principal.actorId, {})
  if (!thread) notFound('Open thread')
  return Response.json({ thread })
})
