/**
 * GET /api/links/counts?workspaceId=&ids=a,b,c  incoming and outgoing counts for up to 200 pages
 * (spec 05 KNW-700, KNW-701, KNW-702). Distinct live pages, self links and trashed or unresolved
 * ends excluded, each kind counted next to the total. No titles are returned, so the badge and
 * list column never reveal a page the caller cannot open.
 */
import { storedLinkCounts } from '@learning-hub/db/repos/link-analytics'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.read')
  const raw = new URL(req.url).searchParams.get('ids') ?? ''
  const ids = [
    ...new Set(
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]
  if (ids.length === 0) throw new ApiError(400, 'ids is required')
  if (ids.some((id) => id.length > 64)) throw new ApiError(400, 'ids hold an invalid id')
  return Response.json({ counts: guard(() => storedLinkCounts(workspaceId, ids)) })
})
