/**
 * Browser harness for /search (#2573: the page's English chrome).
 *
 *   ?state=empty|results  &lang=en|ar  &q=<query>
 *
 * The page's own default export is mounted, inside the AppShell content box, with the app's language
 * set the way the app sets it (`language.locale` in localStorage plus `lang`/`dir` on <html>). Network
 * answers come from a fetch stub so a results shot shows real hits, counts and a capped-overview
 * callout rather than an empty page.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import SearchPage from '../app/search/page'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') ?? 'empty'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  // The page then renders English, and the shot says so in the text probe.
}

// The results fixture needs a query in the URL, because the page seeds its box from `?q=`. The shot's
// query string only carries state and lang, so the entry supplies it.
if (state === 'results' && !params.get('q')) {
  const url = new URL(window.location.href)
  url.searchParams.set('q', 'forgetting names')
  window.history.replaceState(null, '', url)
}

const hit = (kind: string, id: number, title: string, snippet: string) => ({
  kind,
  id,
  title,
  snippet,
  href: '/notes',
  snippetRanges: [{ start: 0, end: 9 }],
  matchCount: 1,
})

const results = {
  ok: true,
  mode: 'fts5',
  hits: [
    hit('note', 1, 'Forgetting names at parties', 'I keep forgetting names right after an intro.'),
    hit('card', 2, 'Spaced repetition on names', 'Two cards on faces and names.'),
    hit('reading', 3, 'Why we forget', 'A chapter on retrieval failure.'),
  ],
  counts: { notes: '12', cards: '4', reading: '2' },
  limitedOverview: true,
  hasMore: true,
  nextOffset: 24,
  unsupported: [],
  errors: [],
  filters: [],
  tagChips: [],
  operatorSupport: { supported: ['tag', 'kind'], recognized: ['tag', 'kind'] },
}

const answers: Record<string, unknown> = {
  '/api/search': results,
  '/api/journal/privacy': { searchEnabled: false, noticeSeen: true },
  '/api/search/ink': { owners: [] },
  '/api/saved-searches': { searches: [] },
}

window.fetch = async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = url.split('?')[0]
  const body = answers[path] ?? { ok: true }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

const root = createRoot(document.getElementById('root')!)
// The Arabic shot is only worth taking with the Arabic catalog actually loaded, so the render waits
// for it: an RTL document full of English strings proves nothing.
void ensureCatalog(lang).then(() => {
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/search')
  root.render(
    <LayoutTree>
      <QueryClientProvider client={client}>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6" data-harness-state={state}>
          <SearchPage />
        </div>
      </QueryClientProvider>
    </LayoutTree>,
  )
})
