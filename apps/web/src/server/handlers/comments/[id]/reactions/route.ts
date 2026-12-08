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
} from '@learning-hub/db/repos/comment-moderation'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageScope, refuse } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.comment',
} as const

type Context = { params: Promise<{ id: string }> }

const schema = z.object({ emoji: z.string().min(1).max(8) }).strict()

export const GET = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: the viewer is the principal, so "did I react" answers for whoever asked.
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req, 'content.comment')
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  const rows = listCommentReactions([id])
  return Response.json({
    ok: true,
    reactions: aggregateReactions({
      rows,
      commentId: id,
      viewerId: principal.actorId,
      custom: [],
    }),
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: a reaction is the principal's, not the local user's.
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req, 'content.comment')
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  const input = await readJson(req, schema)
  const toggle = reactToComment({
    commentId: id,
    userId: principal.actorId,
    emoji: input.emoji,
    canReact: true,
  })
  if (!toggle.ok) refuse(toggle.key)
  const rows = listCommentReactions([id])
  return Response.json({
    ok: true,
    action: toggle.action,
    notifyAuthor: toggle.notifyAuthor,
    reactions: aggregateReactions({ rows, commentId: id, viewerId: principal.actorId }),
  })
})
