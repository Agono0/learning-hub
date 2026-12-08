/**
 * GET /api/s/:publicId/sitemap.xml — the site's own sitemap, served only when the owner turned
 * indexing on (spec 14.4 SIT-006 rule 3). A site that is not indexable answers not-found, because
 * a sitemap that exists while the pages say noindex would be a contradiction.
 */
import '../public-site-lane-catalogs'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { sitemapXml } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { notFound, publicSiteIdParam } from '@/server/handlers/sites/guard'

export const access = { public: true, scope: 'possession' } as const

export const GET = withRoute(async (req: Request) => {
  const publicId = publicSiteIdParam(req)
  const site = sitesRepo.siteByPublicId(publicId)
  if (!site || !site.indexable || site.publishedAt === null) return notFound()
  const origin = new URL(req.url).origin
  const lastmod = new Date(site.publishedAt).toISOString()
  const slugs = sitesRepo.publicSlugs(site.id)
  const xml = sitemapXml([
    { loc: `${origin}/s/${publicId}`, lastmod },
    ...slugs.slice(1).map((slug) => ({ loc: `${origin}/s/${publicId}/${slug}`, lastmod })),
  ])
  if (xml === null) return notFound()
  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  })
})
