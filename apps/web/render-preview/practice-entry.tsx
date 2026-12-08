/**
 * Browser harness for /practice (spec 10.56, PRC-001 and PRC-002), merged as #1318.
 *
 * The state comes from the query string, so one build photographs all of them:
 *   ?state=card       a queued card with its pretend intervals
 *   ?state=suspended  the same, for a suspended card (PRC-001 rule 3 names the status once)
 *   ?state=empty      no cardIds: the honest empty state (RQS-001 rule 5)
 *
 * The page is mounted as the route mounts it: the real default export, inside a QueryClientProvider,
 * with `next/navigation` answered from the URL.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PracticePage from '../app/practice/page'
import { applyHarnessLocale } from './harness-locale'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'card'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const intervals = [
  {
    grade: 'again',
    dueAt: '2026-12-04T09:00:00.000Z',
    scheduledDays: 0,
    label: 'Again · 10 min',
    pretend: true,
  },
  {
    grade: 'hard',
    dueAt: '2026-12-05T09:00:00.000Z',
    scheduledDays: 1,
    label: 'Hard · 1 day',
    pretend: true,
  },
  {
    grade: 'good',
    dueAt: '2026-12-07T09:00:00.000Z',
    scheduledDays: 3,
    label: 'Good · 3 days',
    pretend: true,
  },
  {
    grade: 'easy',
    dueAt: '2026-12-11T09:00:00.000Z',
    scheduledDays: 7,
    label: 'Easy · 7 days',
    pretend: true,
  },
]

const cardPayload = {
  ok: true,
  card: {
    id: 41,
    front: 'What is the SI unit of force?',
    back: 'The newton (N), the force that gives 1 kg an acceleration of 1 m/s².',
  },
  run: {
    cardId: 41,
    status: 'active',
    statusLine: null,
    chrome: 'practice',
    intervals,
    countsTowardStats: false,
  },
  realHref: '/review?cardIds=41',
}

const suspendedPayload = {
  ...cardPayload,
  run: { ...cardPayload.run, status: 'suspended', statusLine: 'suspended' },
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!url.includes('/api/review/practice')) return realFetch(input as RequestInfo, init)
  const body = state === 'suspended' ? suspendedPayload : cardPayload
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

// The queue lives in the URL, which is where a search session hands it over (RQS-001).
if (state !== 'empty') {
  const next = new URL(window.location.href)
  next.searchParams.set('cardIds', '41')
  window.history.replaceState(null, '', next.toString())
}

applyHarnessLocale()

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/practice')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <PracticePage />
    </main>
  </LayoutTree>,
)
