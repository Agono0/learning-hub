/**
 * GET /api/s/:publicId?path=<slug> — one page of a published site, for a visitor holding the
 * link (spec 14.4 SIT-001, SIT-006). This route is public: the address is the capability.
 *
 * Every answer carries `no-referrer` and, unless the owner turned indexing on, `noindex` plus a
 * robots header. A page that is not in the site and a site that is gone answer the same not-found
 * body, so a probe learns nothing from the difference.
 */
import { sitesRepo } from '@learning-hub/db'
import { siteCsp, siteMeta } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { notFound, publicSiteIdParam } from '../../sites/guard'

function publicHeaders(indexable: boolean): Record<string, string> {
  return {
    'referrer-policy': 'no-referrer',
    // SIT-004 rule 6: script from the site's own origin only, so a pasted block cannot phone home.
    'content-security-policy': siteCsp(),
    'cache-control': 'no-store',
    ...(indexable ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
  }
}

export const GET = withRoute(async (req: Request) => {
  const publicId = publicSiteIdParam(req)
  const url = new URL(req.url)
  const path = url.searchParams.get('path')
  const now = Date.now()
  // The visitor's language is a query, never a redirect: a page with no
  // counterpart in that language is served as it is and says it fell back.
  const language = url.searchParams.get('lang')
  const site = sitesRepo.readPublicSiteInLanguages(
    publicId,
    path && path.length > 0 ? path : null,
    language,
    now,
  )
  if (!site) return notFound()
  const canonical = `${url.origin}/s/${publicId}${path ? `/${path}` : ''}`
  const meta = siteMeta({
    title: site.page.title,
    description: site.description,
    firstParagraph: site.page.markdown.split('\n')[0] ?? '',
    indexable: site.indexable,
    canonicalUrl: canonical,
    imageUrl: null,
  })
  return Response.json({ site, meta }, { headers: publicHeaders(site.indexable) })
})
