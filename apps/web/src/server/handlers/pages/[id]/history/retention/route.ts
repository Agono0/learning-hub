import { applyStoredPageRetention, planStoredPageRetention } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { historyAction } from '../route'

type Context = { params: Promise<{ id: string }> }

/** What the retention rules would delete now. */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id } = await ctx.params
  return historyAction(() => Response.json(planStoredPageRetention(id, pageScope(req))))
})

/** Delete them. */
export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id } = await ctx.params
  return historyAction(() => Response.json(applyStoredPageRetention(id, pageScope(req))))
})
