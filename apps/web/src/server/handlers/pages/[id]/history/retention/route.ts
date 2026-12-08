import {
  applyStoredPageRetention,
  planStoredPageRetention,
} from '@learning-hub/db/repos/page-history'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { historyAction } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

type Context = { params: Promise<{ id: string }> }

/** Both verbs act on the page's stored history, so both need the caller's identity. */
function identify(req: Request): void {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
}

/** What the retention rules would delete now. */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  identify(req)
  const { id } = await ctx.params
  return historyAction(() =>
    Response.json(planStoredPageRetention(id, pageScope(req, 'content.read'))),
  )
})

/** Delete them. */
export const POST = withRoute(async (req: Request, ctx: Context) => {
  identify(req)
  const { id } = await ctx.params
  return historyAction(() =>
    Response.json(applyStoredPageRetention(id, pageScope(req, 'content.edit'))),
  )
})
