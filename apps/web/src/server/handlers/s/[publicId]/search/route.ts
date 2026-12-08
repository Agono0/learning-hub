/**
 * GET /api/s/:publicId/search?q=&kind= — the published site's own search, for a visitor (spec 14.11
 * NAV-002). Public: the address is the capability, exactly as it is for the page itself.
 *
 * The answer states its scope, because a reader should know the search covers this site and
 * nothing else. Four refusals keep it honest:
 * - an address that never existed, or a site that was unpublished, answers the one not-found
 *   body, so a probe learns nothing from the difference;
 * - a site too small to offer search answers the same not-found, because there is no surface; the
 *   size is the page count, so a small site with many handouts still has no search box;
 * - a query shorter than the stated minimum is a 400 with the minimum in the message, never a
 *   200 with an empty list, because an empty list is what a broken index also looks like;
 * - a visitor searching faster than the limit is a 429 with a wait, because each search walks the
 *   whole index (#2391).
 *
 * The index carries the text of the files attached to published pages. Every document, page or
 * file, is filtered through the rule it was indexed with, and a visitor satisfies none of them, so
 * a file behind a rule never reaches an anonymous reader.
 */
import '../public-site-lane-catalogs'
import * as siteNavRepo from '@learning-hub/db/repos/site-nav'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { pageDocCount, searchEnabled, searchSite } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { siteDocKinds } from '@/lib/site-search-params'
import { guardSiteError, notFound, publicSiteIdParam } from '@/server/handlers/sites/guard'
import { clientHashOf } from '@/server/handlers/forms/guard'
import { allowSearch } from '@/server/public-limits'

export const access = { public: true, scope: 'possession' } as const

function publicHeaders(indexable: boolean): Record<string, string> {
  return {
    'referrer-policy': 'no-referrer',
    'cache-control': 'no-store',
    ...(indexable ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
  }
}

/**
 * The same neutral shape, for a caller that is searching too fast.
 *
 * The plain sibling answers this in its own words ("Too many searches. Try again in a minute.") with
 * the same status and the same wait. One limit, two representations: a no-script reader cannot read
 * JSON, and a JSON caller should not have to parse a sentence. What is shared is what a reader feels
 * - 429, `Retry-After: 60`, no cache and no index - not the bytes.
 */
function throttled(): Response {
  return Response.json(
    { error: 'too_many_requests' },
    { status: 429, headers: { ...publicHeaders(false), 'retry-after': '60' } },
  )
}

export const GET = withRoute(async (req: Request) => {
  // Each search walks every published page, so it is counted per visitor before any read - the same
  // limiter and the same key as the plain search beside this route, so a reader who alternates the
  // two has one search budget rather than two (#2391).
  if (!allowSearch(clientHashOf(req) ?? 'direct', Date.now())) return throttled()
  const publicId = publicSiteIdParam(req)
  // Unpublishing clears the public id, so an unpublished site is indistinguishable from an
  // address that never existed.
  const row = sitesRepo.siteByPublicId(publicId)
  if (!row) return notFound()
  // Rule 8: a page edited after it was published is searched as it reads now, not as it read at
  // the last publish. An unchanged site pays a comparison, not a write.
  siteNavRepo.ensureSearchIndexFresh(row.id, Date.now())
  const docs = siteNavRepo.listSearchDocs(row.id)
  const pageCount = pageDocCount(docs)
  // Rule 9: a five-page site does not ship a search box, so there is no search surface to answer.
  if (!searchEnabled(pageCount)) return notFound()
  const url = new URL(req.url)
  const q = url.searchParams.get('q') ?? ''
  const kinds = siteDocKinds(url.searchParams)
  return guardSiteError(() => {
    // Rule 2: a page behind an access rule is never in a visitor's results, whatever the index
    // holds, because an anonymous reader satisfies no rule. A file carries its page's rule, so the
    // same filter keeps a handout behind that rule out of the answer.
    const result = searchSite(docs, q, { canAccess: () => false, kinds })
    return Response.json({ pageCount, ...result }, { headers: publicHeaders(row.indexable) })
  })
})
