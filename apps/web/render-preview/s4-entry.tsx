/**
 * System/admin route harness (RV-6): mounts a route's real page.tsx inside the AppShell content box.
 * Pick the route with the URL hash (#/billing). Every /api call answers 404 JSON, so a page shows its
 * load-failed or empty state, never invented data.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '../../../packages/core/src/i18n/catalogs/registry'
import P0 from '../app/dual-coding/page'
import P1 from '../app/generation/page'
import P2 from '../app/contrasting/page'
import P3 from '../app/deliberate/page'
import P4 from '../app/audio-commute/page'
import P5 from '../app/categorization/page'
import P6 from '../app/collaborative/page'
import P7 from '../app/complex-problem-solving/page'
const PAGES: Record<string, React.ComponentType<any>> = {
  '/dual-coding': P0,
  '/generation': P1,
  '/contrasting': P2,
  '/deliberate': P3,
  '/audio-commute': P4,
  '/categorization': P5,
  '/collaborative': P6,
  '/complex-problem-solving': P7,
}
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
const wantReport = false
const HARNESS_REPORT = {}
const CUES = {
  ok: true,
  cues: [
    {
      cardId: 1,
      promptText: 'What is the quorum size for a Byzantine system tolerating f faults?',
      answerText: '2f + 1 votes out of N >= 3f + 1 replicas.',
      deckName: 'Distributed systems',
      pauseMs: 4000,
    },
    {
      cardId: 2,
      promptText: 'Define storage strength versus retrieval strength.',
      answerText:
        'Storage strength is how well learned; retrieval strength is how accessible right now.',
      deckName: 'Memory',
      pauseMs: 3000,
    },
    {
      cardId: 3,
      promptText: 'Name the testing effect author pair.',
      answerText: 'Roediger and Karpicke (2006).',
      deckName: 'Memory',
      pauseMs: 3000,
    },
  ],
}
window.fetch = async (input: any) =>
  String(input).includes('/api/audio/circadian/commute')
    ? new Response(JSON.stringify(CUES), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    : wantReport && String(input).includes('/api/themes/harness/run')
      ? new Response(JSON.stringify(HARNESS_REPORT), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      : new Response(JSON.stringify({ error: 'harness: no server' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        })
// Variants ride the query string: ?lang=ar (RTL + stored locale), ?palette=ocean (data-theme),
// ?ws=1 (an active workspace id in localStorage, so a page that needs one leaves its empty state).
const q = new URLSearchParams(location.search)
if (q.get('lang') === 'ar') {
  document.documentElement.lang = 'ar'
  document.documentElement.dir = 'rtl'
  try {
    localStorage.setItem('language.locale', JSON.stringify('ar'))
  } catch {}
}
if (q.get('palette')) document.documentElement.dataset.theme = q.get('palette') as string
try {
  if (q.get('ws') === '1') localStorage.setItem('pages-active-workspace', 'ws-fixture')
  else localStorage.removeItem('pages-active-workspace')
} catch {}
const route = decodeURIComponent(location.hash.replace(/^#/, '')) || '/'
const Page = PAGES[route]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
// The Arabic catalog loads on demand in the app; load it before the first paint here.
void (async () => {
  if (q.get('lang') === 'ar') await ensureCatalog('ar')
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/dual-coding')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <QueryClientProvider client={qc}>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          {Page ? (
            <Page params={Promise.resolve({ id: 'raid-fixture' })} />
          ) : (
            <p>no page for {route}</p>
          )}
        </div>
      </QueryClientProvider>
    </LayoutTree>,
  )
})()
