/**
 * RV-public-site: mount the real `/s/[publicId]/[[...path]]` route (PublicSitePage) — a published
 * site page as a visitor sees it.
 *
 * This is the public view: the route serves a page to someone who is not a member of the workspace,
 * which is why the app calls it "a published site page (spec 14.4)". The other share-shaped routes
 * in the tree (`/p/[token]`, `/share/[token]`, `/p`, `/shared/*`) are not this one.
 *
 * Two harness facts this entry exists to establish:
 * - the segment params come from `?params=` (see stub-navigation.ts), so a dynamic route renders the
 *   page rather than its miss state;
 * - `GET /api/s/<publicId>` is answered with a `PublicSiteView` shaped by `apps/web/src/lib/sites-api.ts`.
 *
 * The guest 404 is NOT proved here and is not meant to be: the published page is read by public id,
 * so whether a guest gets a 404 is the server's decision, and a 404 this fixture invented would only
 * prove the fixture can draw one.
 *
 * The data is a fixture: it proves the page's loaded layout, not what the server would return.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ToastProvider } from '@/ui/Toast'
import { PublicSitePage } from '../src/components/sites/PublicSitePage'

const PUBLIC_ID = 'solar-notes'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
window.localStorage.setItem('language.locale', JSON.stringify(lang))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

// The segment the route would be given by the address bar. Set before the first render so
// `useParams()` answers it on the same tick the page mounts.
if (!params.get('params')) {
  const next = new URL(window.location.href)
  next.searchParams.set('params', JSON.stringify({ publicId: PUBLIC_ID, path: ['welcome'] }))
  window.history.replaceState(null, '', next.toString())
}

const json = (x: unknown) =>
  new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } })

const nav = [
  { pageId: 'p1', title: 'Welcome', slug: 'welcome', children: [] },
  {
    pageId: 'p2',
    title: 'Field notes',
    slug: 'field-notes',
    children: [{ pageId: 'p3', title: 'Roof survey, March', slug: 'roof-survey', children: [] }],
  },
]

const site = {
  publicId: PUBLIC_ID,
  title: 'Solar notes',
  description: 'What we measured on the roof, month by month.',
  mode: 'view',
  language: 'en',
  wiki: false,
  indexable: true,
  nav,
  embedDomains: [],
  blockedEmbeds: [],
  database: null,
  page: {
    slug: 'welcome',
    title: 'Welcome to the roof log',
    markdown: [
      '## What this is',
      '',
      'Every panel on the roof has a number, and every number has a date. This log keeps both.',
      '',
      '- 12 panels, 410 W each',
      '- Best day so far: 21.4 kWh',
      '- Worst month: December, as expected',
      '',
      '> A measurement you did not write down is a measurement you did not take.',
    ].join('\n'),
    depth: 0,
    review: { state: 'verified', verifiedAt: 1764547200000, verifiedBy: 'Ag Lok' },
  },
  maskedTitles: [],
  languages: [{ code: 'en', label: 'English', current: true }],
  languageFallback: false,
}

const payload = {
  site,
  meta: {
    robots: 'index,follow',
    referrer: 'strict-origin-when-cross-origin',
    canonical: `https://pages.example/s/${PUBLIC_ID}/welcome`,
  },
}

window.fetch = (async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  if (url.includes('/api/s/')) return json(payload)
  return json({ ok: true, items: [], rows: [] })
}) as typeof window.fetch

createRoot(document.getElementById('root') as HTMLElement).render(
  <ToastProvider>
    <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
      <PublicSitePage />
    </div>
  </ToastProvider>,
)
