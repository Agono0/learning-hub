/**
 * Hide and unhide one comment (spec 09 COL-026). Hiding takes a reason from the fixed list,
 * keeps the comment for moderators and is reversible; readers stop seeing the body.
 */
import { z } from 'zod'
import {
  getCommentPage,
  getCommentWorkspace,
  hideComment,
  unhideComment,
} from '@learning-hub/db/repos/comment-moderation'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageScope, refuse } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.comment',
} as const

type Context = { params: Promise<{ id: string }> }

async function scopedCommentId(req: Request, ctx: Context): Promise<string> {
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req, 'content.comment')
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  return id
}

const hideSchema = z.object({ reason: z.string().min(1).max(40) }).strict()

/**
 * LH-AUTH: may this principal moderate this comment - the install owner, or a page admin on the
 * page the comment hangs on. Replaces `actorId.length > 0`, which was true for anyone with a
 * session and therefore not a permission check at all.
 */
function mayModerate(
  principal: ReturnType<typeof requirePrincipal>,
  workspaceId: string,
  commentId: string,
): boolean {
  if (principal.isOwner) return true
  const pageId = getCommentPage(commentId)
  if (pageId === null) return false
  const access = pageAccessFor({ pageId, workspaceId, principalId: principal.actorId })
  return typeof access === 'object' && (access.role === 'owner' || access.role === 'admin')
}

export const POST = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: hiding is moderation, so a page admin or the install owner only. A commenter's remedy
  // for someone else's comment is report, which has its own queue; if any commenter could hide,
  // hide would be a way to silence a person with no reason anyone can review.
  const principal = requirePrincipal(req, { allowMember: true })
  const id = await scopedCommentId(req, ctx)
  const workspaceId = pageScope(req, 'content.comment')
  const input = await readJson(req, hideSchema)
  const canWrite = mayModerate(principal, workspaceId, id)
  const outcome = hideComment({
    id,
    hiddenBy: principal.actorId,
    reason: input.reason,
    canWrite,
  })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: unhiding is the same moderation decision as hiding.
  const principal = requirePrincipal(req, { allowMember: true })
  const id = await scopedCommentId(req, ctx)
  const workspaceId = pageScope(req, 'content.comment')
  if (!mayModerate(principal, workspaceId, id)) refuse('comments.hide.forbidden')
  if (!unhideComment(id)) notFound('Comment')
  return Response.json({ ok: true })
})
