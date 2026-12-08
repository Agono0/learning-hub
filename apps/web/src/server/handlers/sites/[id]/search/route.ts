/**
 * GET /api/sites/:id/search?q=&kind= — the site's own search (spec 14.11 NAV-002).
 *
 * The index holds published pages only, so a page that left the site is gone from results on the
 * next publish rather than on a later sweep. It also holds the text of the files attached to those
 * pages, so a handout is findable by a word inside it and not only by its file name.
 *
 * The answer states its scope and what it searched: the page count that decides whether the site
 * offers a search box counts pages only, because six handouts do not make a three-page site big
 * enough to need one. `kind` narrows the results to pages or to files; the counts say how many of
 * each matched before any limit, and `truncated` says when the list is shorter than that.
 */
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { pageDocCount, searchEnabled, searchSite } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { siteDocKinds } from '@/lib/site-search-params'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const url = new URL(req.url)
  const q = url.searchParams.get('q') ?? ''
  // Rule 8: the owner's search answers from what the pages read now, not from the last publish.
  siteNavRepo.ensureSearchIndexFresh(id, Date.now())
  const docs = siteNavRepo.listSearchDocs(id)
  const pageCount = pageDocCount(docs)
  const enabled = searchEnabled(pageCount)
  const kinds = siteDocKinds(url.searchParams)
  return guardSiteError(() => {
    const result = searchSite(docs, q, { kinds })
    return Response.json({ enabled, pageCount, ...result })
  })
})
