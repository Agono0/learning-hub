import { diffStoredPageVersions } from '@learning-hub/db/repos/page-history'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { historyAction, parseVersion } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** The name a downloaded diff arrives under: the page, the older version and the newer one. */
export function diffDownloadName(pageId: string, from: number, to: number | null): string {
  const newer = to === null ? 'v-now' : `v${to}`
  return `page-${pageId}-v${from}-to-${newer}.diff.json`
}

/**
 * `from` is required; without `to` the version is compared with the page body now. A diff over the
 * render limit answers counts and `truncated: true`; `download=1` sends the same diff as a file with
 * every entry in it (HIS-025 rule 7).
 */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id } = await ctx.params
  const params = new URL(req.url).searchParams
  const from = parseVersion(params.get('from'))
  const to = params.has('to') ? parseVersion(params.get('to')) : null
  const download = params.get('download') === '1'
  return historyAction(() => {
    const result = diffStoredPageVersions(id, pageScope(req, 'content.read'), from, to, undefined, {
      full: download,
    })
    if (!download) return Response.json(result)
    return new Response(JSON.stringify(result), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'content-disposition': `attachment; filename="${diffDownloadName(id, from, to)}"`,
      },
    })
  })
})
