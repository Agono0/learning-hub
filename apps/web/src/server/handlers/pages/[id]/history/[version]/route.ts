import { getStoredPageVersion } from '@learning-hub/db/repos/page-history'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { historyAction, parseVersion } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; version: string }> }) => {
    requirePrincipal(req, {
      workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
    })
    const { id, version } = await ctx.params
    return historyAction(() =>
      Response.json(
        getStoredPageVersion(id, pageScope(req, 'content.read'), parseVersion(version)),
      ),
    )
  },
)
