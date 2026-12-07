/**
 * The /study-session/timer page for `scripts/browser-render.mjs`, mounted the way the route mounts
 * it, with the row-holding stub from the render-preview entry.
 *
 * The stub is shared rather than copied: the rows the spec asserts on are the rows the page wrote.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import StudyTimerPage from '../../../app/study-session/timer/page'
import { LocaleBootstrap } from '../../../src/components/LocaleBootstrap'
import { installTimerStub } from '../../../render-preview/timer-stub'

const stub = installTimerStub('form')
;(window as unknown as { __timer: unknown }).__timer = stub

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <main id="main-content" className="min-w-0 flex-1">
      <div className="mx-auto max-w-6xl p-4">
        <LocaleBootstrap />
        <StudyTimerPage />
      </div>
    </main>
  </QueryClientProvider>,
)
