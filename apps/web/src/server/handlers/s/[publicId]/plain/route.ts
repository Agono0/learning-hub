/**
 * GET /api/s/:publicId/plain?path=<slug>&lang=<language> — one page of a published site with
 * no JavaScript at all (NJS-002, spec 14.122).
 *
 * A site visitor is a stranger on a browser we do not control, so the published site is reading
 * matter first: the menu, the search box and the page itself work as server-rendered HTML before
 * a single script runs. This route is public, like the page it mirrors: the address is the
 * capability. The owner's builder and admin surfaces make no such promise; they are signed-in
 * tools (rule 3).
 *
 * The search box is a plain form whose GET lands on ./search (rule 1). The page carries the
 * site's own language and direction, so an Arabic page reads right to left with no script
 * involved, and the language switcher is a row of plain links that lead only to what the page
 * really has (spec 14.121).
 */
import '../public-site-lane-catalogs'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { createAppTranslator } from '@/lib/app-translator'
import { plainSiteHtml, type PlainNavItem } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { publicSiteIdParam } from '../../../sites/guard'

export const access = { public: true, scope: 'possession' } as const

/** The plain pages are documents, not data, and they are never cached. */
const pageHeaders = (indexable: boolean) => ({
  'content-type': 'text/html; charset=utf-8',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
  ...(indexable ? {} : { 'x-robots-tag': 'noindex, nofollow' }),
  // Nothing here needs a script, and the page is told so: no script source at
  // all, and the search form may only get back to this origin.
  'content-security-policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; frame-ancestors 'none'",
})

/** A document with no script in it, for the page that is not there. */
function missingDocument(input: { title: string; language: 'en' | 'ar'; body: string }): string {
  const dir = input.language === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html lang="${input.language}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${input.title}</title></head><body>${input.body}</body></html>`
}

/** The nav tree as the plain render needs it, children and all. */
function plainNav(items: { slug: string; title: string; children: unknown[] }[]): PlainNavItem[] {
  return items.map((item) => ({
    slug: item.slug,
    title: item.title,
    children: plainNav((item.children ?? []) as typeof items),
  }))
}

export const GET = withRoute(async (req: Request) => {
  const publicId = publicSiteIdParam(req)
  const url = new URL(req.url)
  const path = url.searchParams.get('path')
  const language = url.searchParams.get('lang')
  const now = Date.now()
  const site = sitesRepo.readPublicSiteInLanguages(
    publicId,
    path && path.length > 0 ? path : null,
    language,
    now,
  )
  const siteLanguage: 'en' | 'ar' = site?.language === 'ar' ? 'ar' : 'en'
  const { t } = createAppTranslator(siteLanguage, 'latn')
  if (!site)
    // A page that is not in the site and a site that is gone answer the same
    // not-found body, so a probe learns nothing from the difference (SIT-005).
    return new Response(
      missingDocument({
        title: t('l7.noscript.site.missing'),
        language: siteLanguage,
        body: `<h1>${t('l7.noscript.site.missing')}</h1><p>${t('l7.noscript.site.missing.body')}</p>`,
      }),
      { status: 404, headers: pageHeaders(false) },
    )

  const footerNote =
    site.mode === 'play'
      ? t('l7.sites.mode.play.banner')
      : site.mode === 'view'
        ? t('l7.sites.mode.view.banner')
        : t('l7.sites.mode.edit.banner')
  const html = plainSiteHtml({
    siteTitle: site.title,
    pageTitle: site.page.title,
    markdown: site.page.markdown,
    nav: plainNav(site.nav),
    currentSlug: site.page.slug,
    basePath: `/api/s/${publicId}/plain`,
    searchAction: `/api/s/${publicId}/plain/search`,
    language: siteLanguage,
    languages: site.languages.map((option) => ({
      language: option.language,
      name: option.name,
      state: option.state,
      slug: option.slug,
    })),
    languageFallbackName: site.languageFallback
      ? (site.languages.find((option) => option.state === 'current')?.name ?? '')
      : undefined,
    footerNote,
    words: {
      searchPlaceholder: t('l7.noscript.site.search.placeholder'),
      searchButton: t('l7.noscript.site.search.button'),
      languageUnavailable: t('l7.sites.lang.unavailable'),
      languageFallback: t('l7.sites.lang.fallback'),
    },
  })
  return new Response(html, { headers: pageHeaders(site.indexable) })
})
