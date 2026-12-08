/**
 * Resolve or reopen one inline thread (spec 09 COL-020/COL-024): the panel's resolve bar calls
 * these, and a thread outside the caller's workspace answers 404.
 */
import { resolveCommentThread, listCommentThreads } from '@learning-hub/db/repos/comments'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageScope } from '../../../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.comment',
} as const

type Context = { params: Promise<{ id: string; threadId: string }> }

async function scopedThread(
  req: Request,
  ctx: Context,
): Promise<{ pageId: string; threadId: string; workspaceId: string }> {
  const { id: pageId, threadId } = await ctx.params
  if (!pageId || !threadId) notFound('Thread')
  const workspaceId = pageScope(req, 'content.comment')
  const known = listCommentThreads({ pageId, scope: 'inline' }).some(
    (thread) => thread.id === threadId,
  )
  if (!known) notFound('Thread')
  return { pageId, threadId, workspaceId }
}

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { threadId, workspaceId } = await scopedThread(req, ctx)
  const thread = resolveCommentThread({
    id: threadId,
    workspaceId,
    actorId: principal.actorId,
  })
  if (!thread) notFound('Thread')
  return Response.json({ ok: true, thread })
})
