/**
 * One comment (spec 09 COL-026): edit inside the 24-hour window with the capped history, and
 * delete as a stub that keeps the thread's shape. A comment outside the caller's workspace
 * answers 404 rather than leaking that it exists.
 */
import { z } from 'zod'
import {
  editCommentBody,
  getCommentPage,
  getCommentWorkspace,
  getModerateComment,
} from '@learning-hub/db/repos/comment-moderation'
import { deleteThreadComment } from '@learning-hub/db/repos/comments'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import { appendPageAudit } from '@learning-hub/db/repos/page-audit'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageScope, refuse } from '../../pages/_collab'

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

const editSchema = z.object({ body: z.string().min(1).max(4000) }).strict()

export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: a member who wrote a comment edits it as themselves. The author is the verified
  // principal, so the edit window and the author rule in `checkCommentEdit` judge the person who
  // actually wrote it instead of the local-user constant every comment used to carry.
  const principal = requirePrincipal(req, { allowMember: true })
  const id = await scopedCommentId(req, ctx)
  const input = await readJson(req, editSchema)
  const outcome = editCommentBody({ id, actorId: principal.actorId, body: input.body })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json({ ok: true, comment: outcome.comment })
})

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: an author deletes their own comment; a page admin or the install owner deletes
  // anyone's as moderation. The two are different events and the audit row says which one it was,
  // because a trail that cannot answer "did they delete their own or someone else's" is no trail.
  const principal = requirePrincipal(req, { allowMember: true })
  const id = await scopedCommentId(req, ctx)
  const workspaceId = pageScope(req, 'content.comment')
  const comment = getModerateComment(id)
  if (!comment) notFound('Comment')
  const self = comment.authorId === principal.actorId
  const pageId = getCommentPage(id)
  const role =
    pageId === null ? null : pageAccessFor({ pageId, workspaceId, principalId: principal.actorId })
  const moderates =
    principal.isOwner ||
    (role !== null && typeof role === 'object' && (role.role === 'owner' || role.role === 'admin'))
  if (!self && !moderates) refuse('comments.delete.forbidden')
  const result = deleteThreadComment(id)
  if (!result.deleted) notFound('Comment')
  if (pageId !== null)
    appendPageAudit({
      workspaceId,
      pageId,
      action: 'trash',
      actorId: principal.actorId,
      detail: self ? `comment ${id} deleted by its author` : `comment ${id} deleted by moderation`,
    })
  return Response.json({ ok: true, pendingMentions: result.pendingMentions })
})
