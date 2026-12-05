/**
 * GET /api/s/:publicId?path=<slug> — one page of a published site, for a visitor holding the
 * link (spec 14.4 SIT-001, SIT-006, and spec 14.11 NAV-003/NAV-004). This route is public: the
 * address is the capability.
 *
 * Every answer carries `no-referrer` and, unless the owner turned indexing on, `noindex` plus a
 * robots header. A page that is not in the site, a page that is unpublished and a page the visitor
 * may not open all answer the same not-found body, so a probe learns nothing from the difference;
 * a path that was renamed answers its stored redirect instead.
 */
import { siteNavRepo, sitesRepo } from '@learning-hub/db'
import { buildNavMenu, searchEnabled, siteCsp, siteMeta } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { allowRead, clientAddress, clientKey } from '@/server/public-limits'
import { notFound, publicSiteIdParam } from '../../sites/guard'

function publicHeaders(
  indexable: boolean,
  embedDomains: readonly string[],
): Record<string, string> {
  return {
    'referrer-policy': 'no-referrer',
    // SIT-004 rule 6: script from the site's own origin only, so a pasted block cannot phone
    // home. The owner's opted-in embed origins are the only exception (rule 5).
    'content-security-policy': siteCsp(
      embedDomains.map((d) => (d.startsWith('https://') ? d : `https://${d}`)),
    ),
    'cache-control': 'no-store',
    ...(indexable ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
  }
}

export const GET = withRoute(async (req: Request) => {
  // A read is counted before the site is looked up, so a wrong guess costs the same as a hit and a
  // visitor cannot make the install pay for the site's size by asking repeatedly (#2391).
  if (!allowRead(clientKey(clientAddress(req)), Date.now())) return throttled()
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
  if (!site) return siteMiss(req, publicId, path)
  const canonical = `${url.origin}/s/${publicId}${path ? `/${path}` : ''}`
  const meta = siteMeta({
    title: site.page.title,
    description: site.description,
    firstParagraph: site.page.markdown.split('\n')[0] ?? '',
    indexable: site.indexable,
    canonicalUrl: canonical,
    imageUrl: null,
  })
  // Rule 9: the box is offered only when the site is big enough to have an index worth using.
  const row = sitesRepo.siteByPublicId(publicId)
  // The box and the answer have to agree: the index is refreshed here too, so a page added or
  // removed since the last publish changes whether search is offered, not only what it returns.
  if (row) siteNavRepo.ensureSearchIndexFresh(row.id, Date.now())
  // Rule 9's question is a count, so it is asked as one: `listSearchDocs` reads every document's
  // body, and this answer goes to an anonymous visitor on every view (#2391).
  const search = {
    enabled: row !== null && searchEnabled(siteNavRepo.countSearchPageDocs(row.id)),
  }
  return Response.json(
    { site, meta, search },
    { headers: publicHeaders(site.indexable, site.embedDomains) },
  )
})

/** The same neutral shape, for a caller that is reading too fast. */
function throttled(): Response {
  return Response.json(
    { error: 'too_many_requests' },
    {
      status: 429,
      headers: {
        'referrer-policy': 'no-referrer',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex, nofollow',
        'retry-after': '60',
      },
    },
  )
}

/**
 * NAV-003 and NAV-004: a path the site does not serve answers one of two ways. A stored redirect
 * sends the visitor to the page's current address with a 301 and no body, so a crawler follows it
 * without duplicating content. Anything else answers the site's own not-found page with a real 404
 * and the site navigation, so a visitor can leave the dead end and a crawler does not index it.
 */
function siteMiss(req: Request, publicId: string, path: string | null): Response {
  const row = sitesRepo.siteByPublicId(publicId)
  if (!row) return notFound()
  const wanted = (path ?? '').replace(/^\/+/, '').replace(/\/+$/, '')
  const redirect =
    wanted.length > 0
      ? siteNavRepo.listRedirects(row.id).find((r) => r.fromPath === wanted)
      : undefined
  if (redirect) {
    return new Response(null, {
      status: 301,
      headers: {
        location: '/s/' + publicId + '/' + redirect.toPath,
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
      },
    })
  }
  const published = new Map(Object.entries(siteNavRepo.publishedSlugMap(row.id)))
  const stored = siteNavRepo.listNavItems(row.id, 'en')
  const menu = buildNavMenu(stored, { language: 'en', publishedSlugs: published })
  const text = siteNavRepo.readNotFoundText(row.id)
  // A site with no menu and no not-found text of its own has nothing to add to the generic
  // answer, so it gives the same bytes as an address that does not exist at all: a probe
  // cannot tell a wrong path from a wrong site.
  if (menu.length === 0 && text === null) return notFound()
  return Response.json(
    { notFound: { text: text ?? 'This page is not here.', menu } },
    { status: 404, headers: publicHeaders(row.indexable, row.embedDomains ?? []) },
  )
}
