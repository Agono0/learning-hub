/**
 * Focus page harness: the real `/focus` page and the redesign directions, photographed at phone width.
 *
 * `?d=baseline` mounts `app/focus/page.tsx` as it ships today; `?d=<direction>` mounts one of the
 * prototypes in `focus-directions.tsx`. Every `/api` call answers 404 JSON, so a panel shows its own
 * empty or load-failed state and never invented data.
 *
 * Variants ride the query string: `?lang=ar` (RTL + the Arabic catalog) and `?d=`.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from '@/motion'
import { ToastProvider } from '@/ui/Toast'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { ensureCatalog } from '../../../packages/core/src/i18n/catalogs/registry'
import FocusPage from '../app/focus/page'
import { DIRECTIONS } from './focus-directions'

/**
 * The two writes a block makes, answered the way the app answers them.
 *
 * A session cannot start without its row: the timer POSTs `/api/focus` and only then does the block
 * run (`use-global-timer.tsx` falls back to a device-only block when that call fails), and the end
 * PATCHes the same row. With no server here, a 404 on the start leaves the page in a state nobody
 * reaches, so the fixture answers those two paths and nothing else: every read stays a 404 and a
 * panel shows its own empty or load-failed state, never invented data.
 */
/** The one read a block's page makes on its own: the session history list. An empty list is the
 *  honest answer here (nothing has been recorded), and it keeps a red load-failure box out of a
 *  picture of the page. */
const READS: Record<string, unknown> = {
  '/api/sessions': { sessions: [] },
  // The page's own session list: an empty list and no running row, which is what this device knows.
  '/api/focus': { sessions: [], running: null },
  '/api/scenes': { scenes: [] },
}

const WRITES: Record<string, unknown> = {
  '/api/focus': { session: { id: 1 } },
  '/api/focus/1': { ok: true },
  '/api/sessions': { session: { id: 'rec-fixture-1' } },
}

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const raw =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.pathname
        : (input as Request).url
  const path = raw.split('?')[0]
  const method = (init?.method ?? 'GET').toUpperCase()
  // Opt-in, so the idle shots keep the plain 404 answer this entry documents: a run of the states
  // that need a session asks for the fixture, and nothing else changes under them.
  const fixture = new URLSearchParams(location.search).get('fixture') === 'session'
  const answer = fixture ? (method === 'GET' ? READS[path] : WRITES[path]) : undefined
  if (answer !== undefined) {
    return new Response(JSON.stringify(answer), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return new Response(JSON.stringify({ error: 'focus harness: no server' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })
}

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

const wanted = q.get('d') || 'baseline'
/** `?more=1` opens every disclosure on the page: the secondary panels are shut by default, and a
 *  shot of a shut disclosure is a shot of a button, not of the panels behind it. */
const openDisclosures = () => {
  for (const d of document.querySelectorAll('details')) (d as HTMLDetailsElement).open = true
}
const Direction = DIRECTIONS[wanted]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void (async () => {
  if (q.get('lang') === 'ar') await ensureCatalog('ar')
  /** `?setup=scene|sound|rules` presses that row so the sheet behind it is photographed open: the
   *  three groups are the redesign's answer to the page's unlabelled drawer, and a shot of the rows
   *  alone would not show what they hold. */
  const wantSetup = q.get('setup')
  if (wantSetup) {
    const timer = setInterval(() => {
      if (document.querySelector('[role="dialog"]')) return clearInterval(timer)
      const row = document.querySelector(`[data-testid="focus-setup-${wantSetup}"]`)
      if (row instanceof HTMLElement) row.click()
    }, 200)
  }
  if (q.get('more') === '1') {
    openDisclosures()
    new MutationObserver(openDisclosures).observe(document.body, { childList: true, subtree: true })
  }
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/focus')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      {/* The three providers the page cannot mount without, as app/layout.tsx supplies them:
          the global timer (the session clock lives in it), the toast host and the motion
          config. Without the timer the page throws on first render and photographs blank. */}
      <GlobalTimerProvider>
        <MotionConfig reducedMotion="user">
          <ToastProvider>
            {/* The app shell's own content box: the width and padding /focus really renders inside. */}
            <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
              {wanted === 'baseline' ? (
                <FocusPage />
              ) : Direction ? (
                <Direction running={q.get('running') === '1'} task={q.get('task') ?? ''} />
              ) : (
                <p>no {wanted}</p>
              )}
            </div>
          </ToastProvider>
        </MotionConfig>
      </GlobalTimerProvider>
    </LayoutTree>,
  )
})()
