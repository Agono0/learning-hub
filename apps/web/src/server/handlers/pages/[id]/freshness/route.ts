/**
 * PUT /api/pages/[id]/freshness { intervalDays: 30 | 90 | 180 | 365 | null }  set or clear the
 * review interval (spec 04.35 PGS-463 rule 1). Null clears it; a page with no interval is never
 * marked outdated.
 */
import { z } from 'zod'
import { setPageReviewInterval } from '@learning-hub/db/repos/page-workflow'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'
import { refusal, type IdContext } from '../../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const schema = z.object({ intervalDays: z.number().int().nullable() })

export const PUT = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  const result = setPageReviewInterval({ workspaceId, pageId: id, intervalDays: body.intervalDays })
  if (!result.ok) return refusal(result.problem, result.problem === 'not-found' ? 404 : 400)
  return Response.json({ ok: true })
})
