/**
 * Browser harness for /study-session/timer.
 *
 * Why: `next dev` cannot boot on this box (see RUN.md), so the page is mounted here the way the
 * route mounts it — the real default export inside a QueryClientProvider, with `@/lib/transport`
 * answered by the stub in `timer-stub.ts`.
 *
 *   ?state=form     nothing open: the start form and today's list
 *   ?state=resume   a session opened five minutes ago -> the page resumes it
 *   ?state=stale    a session opened three days ago -> the still-open panel and its two verbs
 *
 * The stub holds rows, so a proof can assert the row changed rather than that the UI accepted a
 * response. `window.__timer.sessions()` and `.calls()` are the same rows and call log the page used.
 * See docs/browser-render.md, "What a mutation proof must assert".
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import StudyTimerPage from '../app/study-session/timer/page'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'
import { installTimerStub, type TimerState } from './timer-stub'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

const params = new URLSearchParams(window.location.search)
const state = (params.get('state') ?? 'form') as TimerState

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const stub = installTimerStub(state)
;(window as unknown as { __timer: unknown }).__timer = stub

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/study-session/timer')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <main
      id="main-content"
      className="min-w-0 flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto max-w-6xl py-4 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))]">
        <LocaleBootstrap />
        <StudyTimerPage />
      </div>
    </main>
  </LayoutTree>,
)
