/** POST /api/threads/[id]/resolve — resolve a thread and hide its marker (PGS-313). */
import { resolveCommentThread } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, notFound, routeId, type IdContext } from '../../../pages/_collab'

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const id = await routeId(ctx)
  const thread = resolveCommentThread(id, LOCAL_ACTOR_ID, {})
  if (!thread) notFound('Open thread')
  return Response.json({ thread })
})
