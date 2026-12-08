/**
 * /api/online/usage — the workspace's aggregated design usage (MKT-504).
 *
 * Per item and never per member: a count under five is shown as "fewer than five" rather than a
 * number, the export follows the same masking, and the report refreshes at most once a day and says
 * when it last did.
 */
import {
  shouldRefresh,
  usageCsv,
  usageReport,
  type UsageReport,
} from '@learning-hub/core/online/design-usage'
import { usageByItem } from '@learning-hub/db/repos/community-copies'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The last report this process built. Rule 3: at most one rebuild a day. */
let cached: UsageReport | null = null

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const now = Date.now()

  if (cached === null || shouldRefresh(cached.updatedAt, now)) {
    cached = usageReport(usageByItem(), now)
  }

  const url = new URL(req.url)
  if (url.searchParams.get('format') === 'csv') {
    return new Response(usageCsv(cached), {
      headers: { 'content-type': 'text/csv; charset=utf-8' },
    })
  }

  return Response.json({
    ok: true,
    ...cached,
    // Rule 3: the surface says when the numbers were last built, so nobody reads them as live.
    nextRefreshAt: cached.updatedAt + 24 * 60 * 60 * 1000,
  })
})

/** Rebuild now, for an admin who does not want to wait for the daily refresh. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  cached = null
  return Response.json({ ok: true, cleared: true })
})
