/**
 * GET /api/sites/:id/search?q= — the site's own search (spec 14.11 NAV-002).
 *
 * The index holds published pages only, so a page that left the site is gone from results on the
 * next publish rather than on a later sweep. The answer states its scope, and a short query is a
 * refusal with the stated minimum instead of a scan of everything.
 */
import { siteNavRepo, sitesRepo } from '@learning-hub/db'
import { searchEnabled, searchSite } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const q = new URL(req.url).searchParams.get('q') ?? ''
  const docs = siteNavRepo.listSearchDocs(id)
  const enabled = searchEnabled(docs.length)
  return guardSiteError(() => {
    const result = searchSite(docs, q)
    return Response.json({ enabled, pageCount: docs.length, ...result })
  })
})
