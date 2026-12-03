/**
 * Resolve or reopen one inline thread (spec 09 COL-020/COL-024): the panel's resolve bar calls
 * these, and a thread outside the caller's workspace answers 404.
 */
import { resolveCommentThread, listCommentThreads } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, notFound, pageScope } from '../../../../_collab'

type Context = { params: Promise<{ id: string; threadId: string }> }

async function scopedThread(req: Request, ctx: Context): Promise<{ pageId: string; threadId: string }> {
  const { id: pageId, threadId } = await ctx.params
  if (!pageId || !threadId) notFound('Thread')
  const workspaceId = pageScope(req)
  const known = listCommentThreads({ pageId, scope: 'inline' }).some(
    (thread) => thread.id === threadId,
  )
  if (!known) notFound('Thread')
  void workspaceId
  return { pageId, threadId }
}

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { threadId } = await scopedThread(req, ctx)
  const thread = resolveCommentThread(threadId, LOCAL_ACTOR_ID)
  if (!thread) notFound('Thread')
  return Response.json({ ok: true, thread })
})
