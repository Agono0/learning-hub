import { repairStoredPageHistory } from '@learning-hub/db/repos/page-history'
import { eventBus } from '@learning-hub/core/events'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { historyAction } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/** Internal: rebuild a page's history chain after a damaged read (HIS-024 rule 5). */
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id } = await ctx.params
  return historyAction(() => {
    const result = repairStoredPageHistory(id, pageScope(req, 'content.edit'))
    if (result.repaired)
      eventBus.emit('history.repaired', {
        pageId: id,
        baseVersion: result.baseVersion,
        removedCount: result.removedVersions.length,
      })
    return Response.json(result)
  })
})
