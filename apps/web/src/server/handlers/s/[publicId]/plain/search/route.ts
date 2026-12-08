/**
 * GET /api/s/:publicId/plain/search?q=<query>&lang=<language> — the results page a plain search
 * box lands on (NJS-002 rule 1, spec 14.122).
 *
 * Site search degrades to a server round trip: the box on the plain page is a real form whose
 * GET lands here, because finding a page is reading, and reading is the no-script floor. The
 * scan reads the published pages directly — unpublished pages never reach the public read, so
 * they can never appear here. This is the floor, not NAV-002's indexed search: the publish-time
 * index, highlighted snippets and access-rule filtering ship with NAV-002.
 *
 * The results page says what it searched and states its scope (this site only). A search with
 * no results offers the navigation rather than an empty page, and a query under the minimum
 * length is refused with a message rather than scanning everything.
 */
import '../../public-site-lane-catalogs'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { createAppTranslator } from '@/lib/app-translator'
import {
  plainSiteSearchHtml,
  searchSitePages,
  SITE_SEARCH_MIN_QUERY,
  type PlainNavItem,
  type PlainSitePageText,
} from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { publicSiteIdParam } from '../../../../sites/guard'
import { allowSearch } from '../../../../../public-limits'
import { clientHashOf } from '../../../../forms/guard'

export const access = { public: true, scope: 'possession' } as const

/** The most pages one search scans. A site past it gets the first pages and a line saying so. */
const SEARCH_MAX_PAGES = 200

/** The results page is a document, not data, and it is never indexed or cached. */
const pageHeaders = {
  'content-type': 'text/html; charset=utf-8',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'cache-control': 'no-store',
  'content-security-policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; frame-ancestors 'none'",
}

function missingDocument(input: { title: string; language: 'en' | 'ar'; body: string }): string {
  const dir = input.language === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html lang="${input.language}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${input.title}</title></head><body>${input.body}</body></html>`
}

function plainNav(items: { slug: string; title: string; children: unknown[] }[]): PlainNavItem[] {
  return items.map((item) => ({
    slug: item.slug,
    title: item.title,
    children: plainNav((item.children ?? []) as typeof items),
  }))
}

export const GET = withRoute(async (req: Request) => {
  // Each search reads every published page, so it is counted per visitor before any read.
  if (!allowSearch(clientHashOf(req) ?? 'direct', Date.now()))
    return new Response('Too many searches. Try again in a minute.', {
      status: 429,
      headers: { ...pageHeaders, 'content-type': 'text/plain; charset=utf-8', 'retry-after': '60' },
    })
  const publicId = publicSiteIdParam(req)
  const url = new URL(req.url)
  const query = url.searchParams.get('q') ?? ''
  const language = url.searchParams.get('lang')
  const now = Date.now()
  // The home page read carries the site's language and navigation; a site that
  // is gone answers the same not-found body as a page that is not in it.
  const home = sitesRepo.readPublicSiteInLanguages(publicId, null, language, now)
  const siteLanguage: 'en' | 'ar' = home?.language === 'ar' ? 'ar' : 'en'
  const { t } = createAppTranslator(siteLanguage, 'latn')
  const row = sitesRepo.siteByPublicId(publicId)
  if (!home || !row)
    return new Response(
      missingDocument({
        title: t('l7.noscript.site.missing'),
        language: siteLanguage,
        body: `<h1>${t('l7.noscript.site.missing')}</h1><p>${t('l7.noscript.site.missing.body')}</p>`,
      }),
      { status: 404, headers: pageHeaders },
    )

  // Every published page's text, gathered through the same public read the
  // pages themselves use, so the floor can never show what a page would not.
  const pages: PlainSitePageText[] = []
  const allSlugs = sitesRepo.publicSlugs(row.id)
  const partial = allSlugs.length > SEARCH_MAX_PAGES
  for (const slug of allSlugs.slice(0, SEARCH_MAX_PAGES)) {
    const read = sitesRepo.readPublicSite(publicId, slug, now)
    if (read)
      pages.push({ slug: read.page.slug, title: read.page.title, markdown: read.page.markdown })
  }
  const tooShort = query.trim().length > 0 && query.trim().length < SITE_SEARCH_MIN_QUERY
  const html = plainSiteSearchHtml({
    siteTitle: home.title,
    query,
    hits: tooShort ? [] : searchSitePages(pages, query),
    tooShort,
    partialNote: partial
      ? t('l7.noscript.site.search.partial', { n: SEARCH_MAX_PAGES })
      : undefined,
    nav: plainNav(home.nav),
    basePath: `/api/s/${publicId}/plain`,
    searchAction: `/api/s/${publicId}/plain/search`,
    language: siteLanguage,
    words: {
      title: t('l7.noscript.site.search.title'),
      scope: t('l7.noscript.site.search.scope'),
      resultsFor: t('l7.noscript.site.search.results'),
      noResults: t('l7.noscript.site.search.none'),
      tooShort: t('l7.noscript.site.search.short'),
      searchPlaceholder: t('l7.noscript.site.search.placeholder'),
      searchButton: t('l7.noscript.site.search.button'),
    },
  })
  return new Response(html, { headers: pageHeaders })
})
