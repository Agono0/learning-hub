/**
 * Report one comment (spec 09 COL-026): a reason from the list, stored once per report, and a
 * notice to page admins only. The author is never told.
 */
import { z } from 'zod'
import { getCommentWorkspace, reportComment } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, newId, notFound, pageScope, refuse } from '../../../pages/_collab'

type Context = { params: Promise<{ id: string }> }

const schema = z.object({ reason: z.string().min(1).max(40) }).strict()

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  if (!id) notFound('Comment')
  const workspaceId = pageScope(req)
  if (getCommentWorkspace(id) !== workspaceId) notFound('Comment')
  const input = await readJson(req, schema)
  const outcome = reportComment({
    id,
    reportId: newId('rep'),
    reporterId: LOCAL_ACTOR_ID,
    reason: input.reason,
  })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json({ ok: true, reportId: outcome.reportId }, { status: 201 })
})
