/**
 * DELETE /api/sites/:id/assets/:assetId — take one asset off the site. While the site is live
 * the refusal names the site (SIT-004 rule 10): a published page never loses a file it serves.
 */
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../../guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.delete',
} as const

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.delete')
  const id = siteIdParam(req)
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  const assetId = decodeURIComponent(segments[segments.indexOf('assets') + 1] ?? '')
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return guardSiteError(() => {
    sitesRepo.removeSiteAsset(id, assetId)
    return Response.json({ assets: sitesRepo.listSiteAssets(id) })
  })
})
