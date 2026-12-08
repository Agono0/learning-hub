/**
 * POST /api/sites/:id/rotate — a new address for the same content (SIT-005 rules 4 and 5). The
 * old link stops working at once, and the response carries the new one so the owner can replace
 * it wherever it was shared.
 */
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { newPublicId } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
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
    const previous = site.publicId
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(10))
    const row = sitesRepo.rotateSite(id, newPublicId(bytes))
    void emitSiteEvent(
      'site.link.rotated',
      site.workspaceId,
      { siteId: id, publicId: row.publicId, previousPublicId: previous },
      [new URL(req.url).hostname],
    )
    return Response.json({ site: sitesRepo.getSiteDetail(id), url: `/s/${row.publicId}` })
  })
})
