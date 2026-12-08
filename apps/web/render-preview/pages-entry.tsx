/**
 * Page harness: one real app page at a time, at phone width.
 *
 * `?p=<slug>` mounts the route's own `page.tsx` inside the app shell's content box, with every `/api`
 * call answering 404 JSON, so a panel shows its own empty or load-failed state and never invented
 * data. Used by the page audits so each issue carries a render of the page as it ships.
 *
 * `?lang=ar` switches the document to RTL and loads the Arabic catalog.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '../../../packages/core/src/i18n/catalogs/registry'
import focus_goals from '../app/focus/goals/page'
import focus_review from '../app/focus/review/page'
import sessions from '../app/sessions/page'
import study_session from '../app/study-session/page'
import study_session_timer from '../app/study-session/timer/page'
import session_regions from '../app/session-regions/page'
import weekly from '../app/weekly/page'
import sleep_tmr from '../app/sleep-tmr/page'
import srl from '../app/srl/page'
import motivation from '../app/motivation/page'
import readiness from '../app/readiness/page'

window.fetch = async () =>
  new Response(JSON.stringify({ error: 'page harness: no server' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })

const q = new URLSearchParams(location.search)
if (q.get('lang') === 'ar') {
  document.documentElement.lang = 'ar'
  document.documentElement.dir = 'rtl'
  try {
    localStorage.setItem('language.locale', JSON.stringify('ar'))
  } catch {}
}

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const PAGES: Record<string, React.ComponentType> = {
  'focus-goals': focus_goals,
  'focus-review': focus_review,
  'sessions': sessions,
  'study-session': study_session,
  'study-session-timer': study_session_timer,
  'session-regions': session_regions,
  'weekly': weekly,
  'sleep-tmr': sleep_tmr,
  'srl': srl,
  'motivation': motivation,
  'readiness': readiness,
}

const slug = q.get('p') || 'weekly'
const Page = PAGES[slug]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void (async () => {
  if (q.get('lang') === 'ar') await ensureCatalog('ar')
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/focus/goals')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {Page ? <Page /> : <p>no page {slug}</p>}
      </div>
    </LayoutTree>,
  )
})()
