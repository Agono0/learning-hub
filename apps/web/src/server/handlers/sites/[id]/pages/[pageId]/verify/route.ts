/**
 * POST /api/sites/:id/pages/:pageId/verify — a wiki page is checked by an editor (SIT-008 rule 5).
 * Only a named editor of this site may verify. The row records who and when, and editing the page
 * later resets the marker to needs_review.
 */
import { sitesRepo } from '@learning-hub/db'
import { reviewStateOf } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, sitePageParams } from '../../../../guard'

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { id, pageId } = sitePageParams(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return guardSiteError(() => {
    if (!sitesRepo.isSiteEditor(id, principal.actorId))
      return Response.json(
        { error: 'Only an editor of this site can verify a page' },
        { status: 403 },
      )
    const now = Date.now()
    const row = sitesRepo.verifySitePage(id, pageId, principal.actorId, now)
    const mark = {
      state: row.reviewState,
      verifiedAt: row.verifiedAt,
      verifiedBy: row.verifiedBy,
      intervalDays: row.reviewIntervalDays,
    }
    return Response.json({
      page: {
        pageId: row.pageId,
        verifiedAt: row.verifiedAt,
        verifiedBy: row.verifiedBy,
        state: reviewStateOf(mark, now),
      },
    })
  })
})
