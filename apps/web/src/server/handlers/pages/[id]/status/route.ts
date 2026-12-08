/**
 * PUT /api/pages/[id]/status { status }  set the page status by key (spec 04.35 PGS-460). `none`
 * clears it. 404 for a page this workspace does not hold, 400 { code: 'unknown-status' }, and
 * 409 { code: 'review-open' } when approving by hand while a review is open (PGS-465 rule 4).
 * The change is a page event: `status.changed:<key>` in the page audit.
 */
import { z } from 'zod'
import { setPageStatus } from '@learning-hub/db/repos/page-workflow'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'
import { refusal, type IdContext } from '../../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const schema = z.object({ status: z.string().min(1).max(24) })
const STATUS = { 'not-found': 404, 'unknown-status': 400, 'review-open': 409 } as const

export const PUT = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  const result = setPageStatus({
    workspaceId,
    pageId: id,
    key: body.status,
    actorId: principal.actorId,
  })
  if (!result.ok) return refusal(result.problem, STATUS[result.problem])
  return Response.json({ ok: true, status: result.key })
})
