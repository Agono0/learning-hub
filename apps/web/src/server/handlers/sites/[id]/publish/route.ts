/**
 * POST /api/sites/:id/publish — mint the site's address and make it readable (SIT-001, SIT-005).
 * A site that is already live is refused rather than silently re-addressed, because a new address
 * would break every link already shared.
 */
import { siteNavRepo, sitesRepo } from '@learning-hub/db'
import { newPublicId } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { emitSiteEvent } from '../../events'

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return guardSiteError(() => {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(10))
    const published = sitesRepo.publishSite(id, newPublicId(bytes))
    // NAV-002 rules 1 and 8: the index is built at publish, so a page that left the site is gone
    // from results then, not on a later sweep.
    const indexedPages = siteNavRepo.rebuildSearchIndex(id, Date.now())
    const ownHost = new URL(req.url).hostname
    void emitSiteEvent(
      'site.published',
      site.workspaceId,
      { siteId: id, publicId: published.publicId, title: published.title },
      [ownHost],
    )
    return Response.json({
      site: sitesRepo.getSiteDetail(id),
      url: `/s/${published.publicId}`,
      indexedPages,
    })
  })
})
