import { exportStoredPageVersion } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../../route'
import { historyAction, parseVersion } from '../../route'

/** GET /api/pages/:id/history/:version/export?format=json|markdown - download one version. */
export const GET = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; version: string }> }) => {
    const url = new URL(req.url)
    requirePrincipal(req, { workspaceId: url.searchParams.get('workspaceId') ?? undefined })
    const { id, version } = await ctx.params
    const format = url.searchParams.get('format') === 'markdown' ? 'markdown' : 'json'
    return historyAction(() => {
      const out = exportStoredPageVersion(id, pageScope(req), parseVersion(version), format)
      return new Response(out.content, {
        headers: {
          'content-type':
            format === 'json' ? 'application/json; charset=utf-8' : 'text/markdown; charset=utf-8',
          'content-disposition': `attachment; filename="page-${id}-v${out.version}.${format === 'json' ? 'json' : 'md'}"`,
          ...(out.notice ? { 'x-history-notice': out.notice } : {}),
        },
      })
    })
  },
)
