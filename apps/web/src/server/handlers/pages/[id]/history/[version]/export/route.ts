import { exportStoredPageVersion, getStoredPageVersion } from '@learning-hub/db/repos/page-history'
import { exportVersion } from '@learning-hub/core/history/index'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../../route'
import { historyAction, parseVersion } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** GET /api/pages/:id/history/:version/export?format=json|markdown - download one version. */
export const GET = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; version: string }> }) => {
    const url = new URL(req.url)
    requirePrincipal(req, { workspaceId: url.searchParams.get('workspaceId') ?? undefined })
    const { id, version } = await ctx.params
    const format = url.searchParams.get('format') === 'markdown' ? 'markdown' : 'json'
    return historyAction(() => {
      const out = exportStoredPageVersion(
        id,
        pageScope(req, 'content.read'),
        parseVersion(version),
        format,
      )
      // HIS-027 rule 5: the file name and type come from the core export, so a title in any
      // script slugs to its letters; the body stays the stored read.
      const stored = getStoredPageVersion(id, pageScope(req, 'content.read'), out.version)
      const file = exportVersion(
        {
          pageId: id,
          title: stored.props.title,
          version: out.version,
          createdAt: stored.createdAt,
          name: stored.name,
          markdown: stored.markdown,
          blocks: [],
          props: stored.props as unknown as Record<string, unknown>,
        },
        format,
      )
      return new Response(out.content, {
        headers: {
          'content-type': file.contentType,
          'content-disposition': `attachment; filename="${file.filename}"`,
          ...(out.notice ? { 'x-history-notice': out.notice } : {}),
        },
      })
    })
  },
)
