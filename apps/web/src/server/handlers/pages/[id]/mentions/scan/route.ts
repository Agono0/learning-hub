/**
 * POST /api/pages/:id/mentions/scan?workspaceId=  scan one page for plain text that names another
 * page without linking it (spec 05 KNW-310). Whole-word match on title or alias after Arabic
 * folding, names under 3 characters skipped, links and code skipped, 3 matches per target, two
 * candidates listed when a name is shared, ignored matches dropped and counted.
 */
import { scanPageMentions } from '@learning-hub/db/repos/link-analytics'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageScope } from '../../../../links/_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type Context = { params: Promise<{ id: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  return Response.json(guard(() => scanPageMentions(workspaceId, id)))
})
