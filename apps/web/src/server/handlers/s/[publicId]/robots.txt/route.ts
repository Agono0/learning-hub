/**
 * GET /api/s/:publicId/robots.txt — the site's crawling rule (spec 14.11 NAV-005).
 *
 * Public like the rest of the site surface: the address is the capability. The rule disallows the
 * private paths by path rather than by meta tag, states the sitemap address so the two cannot
 * drift, and disallows everything when the owner turned indexing off.
 */
import '../public-site-lane-catalogs'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { robotsTxt } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { notFound, publicSiteIdParam } from '../../../sites/guard'

export const access = { public: true, scope: 'possession' } as const

export const GET = withRoute(async (req: Request) => {
  const publicId = publicSiteIdParam(req)
  const site = sitesRepo.siteByPublicId(publicId)
  if (!site || site.publishedAt === null) return notFound()
  const text = robotsTxt({ origin: new URL(req.url).origin, publicId, indexable: site.indexable })
  return new Response(text, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      ...(site.indexable ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
    },
  })
})
