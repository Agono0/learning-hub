/** POST /api/threads/[id]/reopen — put a resolved thread back on the page (PGS-313). */
import { reopenCommentThread } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, routeId, type IdContext } from '../../../pages/_collab'

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const id = await routeId(ctx)
  const thread = reopenCommentThread(id, {})
  if (!thread) notFound('Thread')
  return Response.json({ thread })
})
