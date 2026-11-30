import { restoreStoredPageVersion } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { pageScope } from '../../../../route'
import { historyAction, parseVersion } from '../../route'

export const POST = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; version: string }> }) => {
    const { id, version } = await ctx.params
    return historyAction(() =>
      Response.json(restoreStoredPageVersion(id, pageScope(req), parseVersion(version))),
    )
  },
)
