/**
 * S4-S44 harness: mounts /databases, /journal, /habits, /ideas, /quotes, /retention-planner with
 * fixtures, inside the AppShell content box. Route: URL hash (#/journal). The query string
 * (?tab=daily) reaches useSearchParams. `fetch` answers from fixtures-s44; a request it does not know
 * answers 404 and is listed in window.__misses so a shot never shows invented data silently.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Databases from '../app/databases/page'
import Journal from '../app/journal/page'
import Habits from '../app/habits/page'
import Ideas from '../app/ideas/page'
import Quotes from '../app/quotes/page'
import Retention from '../app/retention-planner/page'
import FocusGoals from '../app/focus/goals/page'
import { answer } from './fixtures-s44'

const PAGES: Record<string, React.ComponentType<any>> = {
  '/databases': Databases,
  '/journal': Journal,
  '/habits': Habits,
  '/ideas': Ideas,
  '/quotes': Quotes,
  '/retention-planner': Retention,
  '/focus/goals': FocusGoals,
}
;(window as any).__misses = [] as string[]
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
window.fetch = (async (input: any, init?: any) => {
  const url = typeof input === 'string' ? input : input.url
  const method = (init?.method ?? 'GET').toUpperCase()
  const hit = answer(
    new URL(url, 'http://localhost'),
    method,
    init?.body ? JSON.parse(String(init.body)) : undefined,
  )
  if (hit === undefined) {
    ;(window as any).__misses.push(`${method} ${url}`)
    return new Response(JSON.stringify({ error: 'harness: no fixture' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    })
  }
  return new Response(JSON.stringify(hit), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}) as typeof fetch
const route = decodeURIComponent(location.hash.replace(/^#/, '')) || '/'
const Page = PAGES[route]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/databases')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <QueryClientProvider client={qc}>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {Page ? <Page /> : <p>no page for {route}</p>}
      </div>
    </QueryClientProvider>
  </LayoutTree>,
)
