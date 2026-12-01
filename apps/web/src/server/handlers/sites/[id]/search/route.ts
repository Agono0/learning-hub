/**
 * GET /api/sites/:id/search?q= — search this site's published pages (spec 14.11 NAV-002).
 *
 * The index is built from the include list on every request rather than cached: the include list
 * is small, and a derived index rebuilt from the published set cannot answer with a page that has
 * since been unpublished (rule 1). When the site is too small for search, the surface answers
 * not-found rather than an empty box (rule 9).
 */
import { sitesRepo } from '@learning-hub/db'
import { buildSiteIndex, searchOffered, searchSiteIndex } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return guardSiteError(() => {
    const pages = sitesRepo.siteIndexPages(id)
    // Rule 9: a site with fewer pages than the stated count does not ship a search box.
    if (!searchOffered(pages.length)) return notFound()
    const query = new URL(req.url).searchParams.get('q') ?? ''
    const index = buildSiteIndex({ siteId: id, pages, builtAt: Date.now() })
    // Rule 2: the access decision belongs to the caller, never to the cached index. A member of
    // this workspace can open every page of its own site; a narrower audience is filtered here,
    // so the seam is real even while no page carries a narrower rule.
    const result = searchSiteIndex(
      index,
      query,
      (entry) => entry.audience === 'public' || principal.workspaceId !== null,
    )
    return Response.json({ search: result })
  })
})
