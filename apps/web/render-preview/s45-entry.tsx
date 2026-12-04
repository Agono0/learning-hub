/**
 * Section 4 slice S45 harness: mounts a route's real page.tsx inside the AppShell content box
 * (max-w-6xl, same as system-entry). Pick the route with the URL hash (#/weekly). The shell sets
 * lang/dir and seeds `language.locale` in localStorage before this bundle runs, so the stored
 * locale the translator reads is Arabic when the shot says so. Every /api call answers 404 JSON,
 * so a page shows its load-failed or empty state, never invented data; routes with fixtures in
 * FIXTURES get those instead.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import P0 from '../app/equilibrium/page'
import P1 from '../app/flexibility/page'
import P2 from '../app/epistemic/page'
import P3 from '../app/deliberate/page'
import P4 from '../app/contrasting/page'
import P5 from '../app/dual-coding/page'
import P6 from '../app/generation/page'
import P7 from '../app/difficulty/page'
import P8 from '../app/audio-commute/page'
import P9 from '../app/tasks/tags/detail/page'
import P10 from '../app/tasks/projects/detail/page'
import P11 from '../app/capture/share/page'
import P12 from '../app/cards/page'
import P13 from '../app/weekly/page'
import P14 from '../app/workload/page'
import P15 from '../app/zpd/page'
import P16 from '../app/inbox/automation/page'
import P17 from '../app/inbox/rules/page'
import P18 from '../app/inbox/digest/page'

// The app registers the Arabic catalog in lib/api.ts; the harness does not import that file.
registerCatalog('ar', arabicCatalog)

const PAGES: Record<string, React.ComponentType<any>> = {
  '/equilibrium': P0,
  '/flexibility': P1,
  '/epistemic': P2,
  '/deliberate': P3,
  '/contrasting': P4,
  '/dual-coding': P5,
  '/generation': P6,
  '/difficulty': P7,
  '/audio-commute': P8,
  '/tasks/tags/detail': P9,
  '/tasks/projects/detail': P10,
  '/capture/share': P11,
  '/cards': P12,
  '/weekly': P13,
  '/workload': P14,
  '/zpd': P15,
  '/inbox/automation': P16,
  '/inbox/rules': P17,
  '/inbox/digest': P18,
}

/** URL-prefix -> JSON body a route needs to show its real populated state. */
const FIXTURES: Record<string, unknown> = {}

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
const realFetch = window.fetch?.bind(window)
window.fetch = async (input: any, init?: any) => {
  const url = typeof input === 'string' ? input : String(input?.url ?? input)
  for (const [prefix, body] of Object.entries(FIXTURES)) {
    if (url.includes(prefix)) {
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }
  }
  if (!url.includes('/api/') && realFetch) return realFetch(input, init)
  return new Response(JSON.stringify({ error: 'harness: no server' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })
}
const route = decodeURIComponent(location.hash.replace(/^#/, '')) || '/'
const Page = PAGES[route]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={qc}>
    <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
      {Page ? (
        <Page params={Promise.resolve({ id: 'fixture' })} />
      ) : (
        <p>no page for {route}</p>
      )}
    </div>
  </QueryClientProvider>,
)
