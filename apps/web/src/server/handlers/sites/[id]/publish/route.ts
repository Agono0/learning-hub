/**
 * POST /api/sites/:id/publish — mint the site's address and make it readable (SIT-001, SIT-005).
 * A site that is already live is refused rather than silently re-addressed, because a new address
 * would break every link already shared.
 */
import { sitesRepo } from '@learning-hub/db'
import { indexRebuiltPayload, newPublicId } from '@learning-hub/core/sites'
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
    const ownHost = new URL(req.url).hostname
    // NAV-002 rule 8: the index is rebuilt at publish, so search answers from the include list
    // that was just made readable, and the editor can show when it last ran.
    const rebuilt = indexRebuiltPayload(id, sitesRepo.siteIndexPages(id).length, Date.now())
    void emitSiteEvent(rebuilt.name, site.workspaceId, rebuilt.data, [ownHost])
    void emitSiteEvent(
      'site.published',
      site.workspaceId,
      { siteId: id, publicId: published.publicId, title: published.title },
      [ownHost],
    )
    return Response.json({
      site: sitesRepo.getSiteDetail(id),
      url: `/s/${published.publicId}`,
    })
  })
})
