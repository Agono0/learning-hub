/**
 * POST /api/sites/:id/pages/:pageId/verify — a wiki page is checked by an editor (SIT-008 rule 5).
 * Only a named editor of this site may verify. The row records who and when, and editing the page
 * later resets the marker to needs_review.
 */
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { reviewStateOf, setReviewInterval } from '@learning-hub/core/sites'
import { z } from 'zod'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { requirePageAccess } from '../../../../../pages/_collab'
import { assertSiteWorkspace, guardSiteError, notFound, sitePageParams } from '../../../../guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const { id, pageId } = sitePageParams(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  // The site's workspace is the seat; the page is the thing being marked, so a site editor who
  // cannot edit this page is refused on the page.
  requirePageAccess(principal, site.workspaceId, pageId, 'content.edit', 'write')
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

const intervalSchema = z.object({ intervalDays: z.number().int() }).strict()

/**
 * PATCH /api/sites/:id/pages/:pageId/verify — the interval this page's checks are judged against
 * (SIT-008). The same route as the check itself because the interval only means anything next to
 * the marker it ages: one place decides what "stale" is for this page.
 */
export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const { id, pageId } = sitePageParams(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  // The interval belongs to this page's mark, so the page's own access decides it too.
  requirePageAccess(principal, site.workspaceId, pageId, 'content.edit', 'write')
  const body = await readJson(req, intervalSchema)
  return guardSiteError(() => {
    if (!sitesRepo.isSiteEditor(id, principal.actorId))
      return Response.json(
        { error: 'Only an editor of this site can set a review interval' },
        { status: 403 },
      )
    const mark = sitesRepo.siteReviewMarks(id).find((row) => row.pageId === pageId)
    if (!mark) return notFound()
    // The bounds are core's, not a second copy here: the same rule that says what is stale says
    // what an interval may be, and it refuses anything that is not a real number of days.
    const next = setReviewInterval(
      {
        state: mark.state,
        verifiedAt: mark.verifiedAt,
        verifiedBy: mark.verifiedBy,
        intervalDays: mark.intervalDays,
      },
      body.intervalDays,
    )
    sitesRepo.setReviewInterval(id, pageId, next.intervalDays)
    return Response.json({ page: { pageId, intervalDays: next.intervalDays } })
  })
})
