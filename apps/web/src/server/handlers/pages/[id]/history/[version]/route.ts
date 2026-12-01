import { getStoredPageVersion } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { historyAction, parseVersion } from '../route'

export const GET = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; version: string }> }) => {
    requirePrincipal(req)
    const { id, version } = await ctx.params
    return historyAction(() =>
      Response.json(getStoredPageVersion(id, pageScope(req), parseVersion(version))),
    )
  },
)
