/**
 * One comment (spec 09 COL-026): edit inside the 24-hour window with the capped history, and
 * delete as a stub that keeps the thread's shape. A comment outside the caller's workspace
 * answers 404 rather than leaking that it exists.
 */
import { z } from 'zod'
import {
  deleteThreadComment,
  editCommentBody,
  getCommentWorkspace,
  getModerateComment,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, notFound, pageScope, refuse } from '../../pages/_collab'

type Context = { params: Promise<{ id: string }> }

async function scopedCommentId(req: Request, ctx: Context): Promise<string> {
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req)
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
  requirePrincipal(req)
  const id = await scopedCommentId(req, ctx)
  const comment = getModerateComment(id)
  if (!comment) notFound('Comment')
  if (comment.authorId !== LOCAL_ACTOR_ID) refuse('comments.delete.forbidden')
  const result = deleteThreadComment(id)
  if (!result.deleted) notFound('Comment')
  return Response.json({ ok: true, pendingMentions: result.pendingMentions })
})
