/**
 * Browser harness for `/planner` inside the real AppShell, and for the three redesign directions drawn on top of it.
 *
 * `next dev` cannot boot on this box (2 GB, Turbopack panics on `node:dgram`), so the page is
 * photographed the way the other routes are: the real route module, the real cards, the real
 * Tailwind output, and one fixture set for `/api/*` (see `planner-fixtures.ts`).
 *
 *   ?variant=baseline   the shipped page, unchanged: `app/planner/page.tsx`
 *   ?variant=a|b|c      one direction, composed from the same shipped cards and the same data
 *   ?locale=ar          Arabic: document dir/lang, the stored `language.locale`, and the `ar` catalog
 *   ?mode=light|dark    only used when the shell is opened directly; shoot.mjs sets the mode itself
 *
 * The directions are prototypes, not the page: nothing here is imported by `app/planner/page.tsx`.
 * They exist to be photographed and measured, which is what the issue and the PR body cite.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { GlobalTimerProvider } from '../src/lib/use-global-timer'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import PlannerPage from '../app/planner/page'
import { AppShell } from '@/components/AppShell'
import { AmbientAura } from '@/components/ui/card-aura'
import { plannerFixtures } from './planner-fixtures'
import { harnessLocale } from './harness-locale'

registerCatalog('ar', ar)

const params = new URLSearchParams(window.location.search)
const locale = harnessLocale()
const variant = params.get('variant') ?? 'baseline'

// The stored settings the page reads through `useStoredSetting`. Written before the first render so
// no card paints an English label and then swaps, which would make the shot a picture of the swap.
try {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  window.localStorage.setItem('language.numerals', JSON.stringify('auto'))
  window.localStorage.setItem('calendar.timezone', JSON.stringify('Africa/Cairo'))
  window.localStorage.setItem(
    'calendar.week-start',
    JSON.stringify(locale === 'ar' ? 'sat' : 'mon'),
  )
  window.localStorage.setItem('calendar.day-start-hour', JSON.stringify(4))
} catch {
  // A blocked-storage run is still a useful shot: the page shows its own honest fallback.
}

document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const fixtures = plannerFixtures()
// Every `/api/*` the page asks for, so the audit can quote the per-view call count instead of counting by hand.
const apiCalls: string[] = []
;(window as unknown as { __apiCalls: string[] }).__apiCalls = apiCalls
const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = url.replace(/^https?:\/\/[^/]+/, '')
  if (path.startsWith('/api/')) apiCalls.push(path.split('?')[0])
  // The shell asks for its own sync config; without a server the query 404s and AppShell raises its
  // "cannot reach the server" toast over the page. Answer it with the honest local-only state: no
  // provider, nothing pending, no invented numbers.
  const shellFallback: Record<string, unknown> = {
    '/api/sync': { ok: true, sync: { provider: 'local', pending: 0 } },
  }
  const answer = fixtures.answer(path) ?? shellFallback[path.split('?')[0]] ?? null
  if (answer !== null)
    return new Response(JSON.stringify(answer), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  return realFetch(input as RequestInfo, init)
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

/** The content column AppShell gives every route (`max-w-5xl`, the same padding). */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <div className="space-y-6">{children}</div>
    </main>
  )
}

function App() {
  return (
    <Shell>
      <PlannerPage />
    </Shell>
  )
}

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/planner')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <GlobalTimerProvider>
      <AmbientAura />
      <>
        <App />
      </>
    </GlobalTimerProvider>
  </LayoutTree>,
)
