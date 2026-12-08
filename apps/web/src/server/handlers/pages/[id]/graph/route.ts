import { storedLocalGraph } from '@learning-hub/db/repos/page-graph'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type Context = { params: Promise<{ id: string }> }

/** GET /api/pages/:id/graph?workspaceId=&depth=1..5  the neighbourhood of one page, links followed both ways. */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const depth = Number(new URL(req.url).searchParams.get('depth') ?? '1')
  return pageAction(() =>
    Response.json(
      storedLocalGraph(id, pageScope(req, 'content.read'), Number.isFinite(depth) ? depth : 1),
    ),
  )
})
