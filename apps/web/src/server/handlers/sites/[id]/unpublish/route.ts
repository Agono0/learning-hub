/**
 * POST /api/sites/:id/unpublish — take the site off the internet now (SIT-005 rules 1 to 3).
 * The address is cleared in the same write, so every path under it answers the same not-found as
 * a site that never existed. The include list is kept, so republishing restores it.
 */
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { recordPublishedPageLevel } from '@/server/plan-guard'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { emitSiteEvent } from '../../events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return guardSiteError(() => {
    const was = site.publicId
    const row = sitesRepo.unpublishSite(id)
    // A site that stopped answering is no longer a hosted page that exists, so the level is
    // rewritten from the rows rather than left at what the publish wrote.
    recordPublishedPageLevel(site.workspaceId, Date.now())
    void emitSiteEvent('site.unpublished', site.workspaceId, { siteId: id, publicId: was }, [
      new URL(req.url).hostname,
    ])
    return Response.json({ site: sitesRepo.getSiteDetail(id), unpublishedAt: row.unpublishedAt })
  })
})
