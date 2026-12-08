/**
 * Reopen one inline thread (spec 09 COL-020/COL-024): clears the resolver and puts the marker
 * back. A thread outside the caller's workspace answers 404.
 */
import { reopenCommentThread, listCommentThreads } from '@learning-hub/db/repos/comments'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageScope } from '../../../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.comment',
} as const

type Context = { params: Promise<{ id: string; threadId: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: reopening records no author, so a member's page role is enough here.
  requirePrincipal(req, { allowMember: true })
  const { id: pageId, threadId } = await ctx.params
  if (!pageId || !threadId) notFound('Thread')
  const workspaceId = pageScope(req, 'content.comment')
  const known = listCommentThreads({ pageId, scope: 'inline' }).some(
    (thread) => thread.id === threadId,
  )
  if (!known) notFound('Thread')
  const thread = reopenCommentThread({ id: threadId, workspaceId })
  if (!thread) notFound('Thread')
  return Response.json({ ok: true, thread })
})
