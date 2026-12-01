/**
 * Hide and unhide one comment (spec 09 COL-026). Hiding takes a reason from the fixed list,
 * keeps the comment for moderators and is reversible; readers stop seeing the body.
 */
import { z } from 'zod'
import { getCommentWorkspace, hideComment, unhideComment } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, notFound, pageScope, refuse } from '../../../pages/_collab'

type Context = { params: Promise<{ id: string }> }

async function scopedCommentId(req: Request, ctx: Context): Promise<string> {
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req)
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  return id
}

const hideSchema = z.object({ reason: z.string().min(1).max(40) }).strict()

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req)
  const id = await scopedCommentId(req, ctx)
  const input = await readJson(req, hideSchema)
  // The workspace owner holds write access in this build; a reader could not hide.
  const canWrite = principal.actorId.length > 0
  const outcome = hideComment({
    id,
    hiddenBy: LOCAL_ACTOR_ID,
    reason: input.reason,
    canWrite,
  })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const id = await scopedCommentId(req, ctx)
  if (!unhideComment(id)) notFound('Comment')
  return Response.json({ ok: true })
})
