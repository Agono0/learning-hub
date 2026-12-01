/**
 * One comment's reactions (spec 09 COL-027): `{ emoji }` toggles the local reader's reaction on
 * or off and answers with the fresh counts. A hidden or deleted comment takes no reactions.
 */
import { z } from 'zod'
import { aggregateReactions } from '@learning-hub/core/comments/index'
import {
  getCommentWorkspace,
  listCommentReactions,
  reactToComment,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, notFound, pageScope, refuse } from '../../../pages/_collab'

type Context = { params: Promise<{ id: string }> }

const schema = z.object({ emoji: z.string().min(1).max(8) }).strict()

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req)
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  const rows = listCommentReactions([id])
  return Response.json({
    ok: true,
    reactions: aggregateReactions({
      rows,
      commentId: id,
      viewerId: LOCAL_ACTOR_ID,
      custom: [],
    }),
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req)
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  const input = await readJson(req, schema)
  const toggle = reactToComment({
    commentId: id,
    userId: LOCAL_ACTOR_ID,
    emoji: input.emoji,
    canReact: true,
  })
  if (!toggle.ok) refuse(toggle.key)
  const rows = listCommentReactions([id])
  return Response.json({
    ok: true,
    action: toggle.action,
    notifyAuthor: toggle.notifyAuthor,
    reactions: aggregateReactions({ rows, commentId: id, viewerId: LOCAL_ACTOR_ID }),
  })
})
