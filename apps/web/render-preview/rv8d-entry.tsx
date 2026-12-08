/** RV-8 slice S31 harness: real page.tsx of 11 routes inside the AppShell box, every /api call answers 404 (so load-failed/empty states, never invented data). Route by hash (#/weekly). */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import P0 from '../app/voice-tutor/page'
import P1 from '../app/weakness/page'
import P2 from '../app/weekly/page'
import P3 from '../app/workload/page'
import P4 from '../app/zpd/page'
import P5 from '../app/inbox/page'
import P6 from '../app/inbox/automation/page'
import P7 from '../app/inbox/digest/page'
import P8 from '../app/inbox/rules/page'
import P9 from '../app/tasks/finish-day/page'
import P10 from '../app/tasks/projects/page'
const PAGES: Record<string, React.ComponentType<any>> = {
  '/voice-tutor': P0,
  '/weakness': P1,
  '/weekly': P2,
  '/workload': P3,
  '/zpd': P4,
  '/inbox': P5,
  '/inbox/automation': P6,
  '/inbox/digest': P7,
  '/inbox/rules': P8,
  '/tasks/finish-day': P9,
  '/tasks/projects': P10,
}
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
window.fetch = async () =>
  new Response(JSON.stringify({ error: 'harness: no server' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })
const route = decodeURIComponent(location.hash.replace(/^#/, '')) || '/'
const Page = PAGES[route]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/voice-tutor')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <QueryClientProvider client={qc}>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {Page ? <Page /> : <p>no page for {route}</p>}
      </div>
    </QueryClientProvider>
  </LayoutTree>,
)
