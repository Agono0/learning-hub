/**
 * GET /api/s/:publicId/search?q= — the published site's own search, for a visitor (spec 14.11
 * NAV-002). Public: the address is the capability, exactly as it is for the page itself.
 *
 * The answer states its scope, because a reader should know the search covers this site and
 * nothing else. Three refusals keep it honest:
 * - an address that never existed, or a site that was unpublished, answers the one not-found
 *   body, so a probe learns nothing from the difference;
 * - a site too small to offer search answers the same not-found, because there is no surface;
 * - a query shorter than the stated minimum is a 400 with the minimum in the message, never a
 *   200 with an empty list, because an empty list is what a broken index also looks like.
 */
import { siteNavRepo, sitesRepo } from '@learning-hub/db'
import { searchEnabled, searchSite } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { guardSiteError, notFound, publicSiteIdParam } from '@/server/handlers/sites/guard'

function publicHeaders(indexable: boolean): Record<string, string> {
  return {
    'referrer-policy': 'no-referrer',
    'cache-control': 'no-store',
    ...(indexable ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
  }
}

export const GET = withRoute(async (req: Request) => {
  const publicId = publicSiteIdParam(req)
  // Unpublishing clears the public id, so an unpublished site is indistinguishable from an
  // address that never existed.
  const row = sitesRepo.siteByPublicId(publicId)
  if (!row) return notFound()
  const docs = siteNavRepo.listSearchDocs(row.id)
  // Rule 9: a five-page site does not ship a search box, so there is no search surface to answer.
  if (!searchEnabled(docs.length)) return notFound()
  const q = new URL(req.url).searchParams.get('q') ?? ''
  return guardSiteError(() => {
    // Rule 2: a page behind an access rule is never in a visitor's results, whatever the index
    // holds, because an anonymous reader satisfies no rule.
    const result = searchSite(docs, q, { canAccess: () => false })
    return Response.json(result, { headers: publicHeaders(row.indexable) })
  })
})
