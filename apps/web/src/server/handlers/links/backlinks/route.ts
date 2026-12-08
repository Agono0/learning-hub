/**
 * GET /api/links/backlinks?workspaceId=&pageId=&limit=&cursor=  backlinks grouped by source page and
 * paged by source title (spec 05 KNW-160 rule 7): at most 500 per page, the true total kept.
 */
import { storedBacklinkPage } from '@learning-hub/db/repos/link-analytics'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageIdParam, pageScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  // A member may read a backlink panel; the seat and the page's role decide what is in it, and the
  // reader is passed down so the store can drop pages that reader cannot open.
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const pageId = pageIdParam(req)
  const params = new URL(req.url).searchParams
  const rawLimit = params.get('limit')
  const limit = rawLimit === null ? undefined : Number(rawLimit)
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
    throw new ApiError(400, 'limit must be a positive whole number')
  }
  const cursor = params.get('cursor')
  return Response.json(
    guard(() =>
      storedBacklinkPage(pageId, workspaceId, {
        limit,
        cursor,
        readerId: principal.actorId,
      }),
    ),
  )
})
