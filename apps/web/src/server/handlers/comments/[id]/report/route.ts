/**
 * Report one comment (spec 09 COL-026): a reason from the list, stored once per report, and a
 * notice to page admins only. The author is never told.
 */
import { z } from 'zod'
import { getCommentWorkspace, reportComment } from '@learning-hub/db/repos/comment-moderation'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { newId, notFound, pageScope, refuse } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.comment',
} as const

type Context = { params: Promise<{ id: string }> }

const schema = z.object({ reason: z.string().min(1).max(40) }).strict()

export const POST = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: the reporter is the verified principal. Reporting your own comment is refused by
  // comparing that id to the author, so the refusal needs the real author rather than the constant.
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req, 'content.comment')
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  const input = await readJson(req, schema)
  const outcome = reportComment({
    id,
    reportId: newId('rep'),
    reporterId: principal.actorId,
    reason: input.reason,
  })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json({ ok: true, reportId: outcome.reportId }, { status: 201 })
})
