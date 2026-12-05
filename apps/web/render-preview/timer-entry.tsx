/**
 * Browser harness for /study-session/timer.
 *
 * Why: `next dev` cannot boot on this box (see RUN.md), so the page is mounted here the way the
 * route mounts it — the real default export inside a QueryClientProvider, with `@/lib/transport`
 * answered by the fixture table below.
 *
 *   ?state=form     nothing open: the start form and today's list
 *   ?state=resume   a session opened five minutes ago -> the page resumes it
 *   ?state=stale    a session opened three days ago -> the still-open panel and its two verbs
 *
 * The still-open panel is new UI, so this exists to have it laid out at 390 in both languages and
 * both themes: jsdom tests prove what the page does, not what it looks like.
 *
 * The stub holds rows, not replies: starting a session appends a row, ending one merges by id, and
 * a later read returns what the write left behind. `window.__timer.sessions()` hands the probe the
 * same rows the page reads, so a proof can assert the row changed rather than that the UI accepted
 * a response. Two sessions must be distinguishable by id for "the session that ended is the one
 * that started" to mean anything. See docs/browser-render.md, "What a mutation proof must assert".
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import StudyTimerPage from '../app/study-session/timer/page'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'form'
const storedLocale = (() => {
  try {
    return String(JSON.parse(localStorage.getItem('language.locale') ?? '"en"'))
  } catch {
    return 'en'
  }
})()
const ar = storedLocale.startsWith('ar')

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const MIN = 60_000

type SessionRow = {
  id: string
  startedAt: string
  endedAt: string | null
  minutes: number
  corrected: boolean
}

function rowAgo(ms: number, id = 'sess-open'): SessionRow {
  return {
    id,
    startedAt: new Date(Date.now() - ms).toISOString(),
    endedAt: null,
    minutes: 0,
    corrected: false,
  }
}

const endedEarlier: SessionRow = {
  id: 'sess-done',
  startedAt: new Date(Date.now() - 4 * 60 * MIN).toISOString(),
  endedAt: new Date(Date.now() - 3.5 * 60 * MIN).toISOString(),
  minutes: 25,
  corrected: false,
}

const seeded: SessionRow[] =
  state === 'resume'
    ? [rowAgo(5 * MIN)]
    : state === 'stale'
      ? [rowAgo(3 * 24 * 60 * MIN)]
      : [endedEarlier]

/** Rows the page reads. Every write below mutates this, so a read after a write sees the change. */
const store: SessionRow[] = seeded.map((s) => ({ ...s }))
const calls: Array<{ method: string; path: string; body: unknown }> = []
let nextId = 1

;(window as unknown as { __timer: unknown }).__timer = {
  sessions: () => store,
  calls: () => calls,
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function readBody(init?: RequestInit): Record<string, unknown> | null {
  if (!init?.body) return null
  try {
    return JSON.parse(String(init.body)) as Record<string, unknown>
  } catch {
    return null
  }
}

function minutesBetween(startedAt: string, endedAt: string): number {
  const span = new Date(endedAt).getTime() - new Date(startedAt).getTime()
  return Math.max(1, Math.round(span / MIN))
}

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = url.replace(/^https?:\/\/[^/]+/, '')
  const method = (init?.method ?? 'GET').toUpperCase()
  const body = readBody(init)
  calls.push({ method, path, body })

  if (path.startsWith('/api/study-sessions?') || path === '/api/study-sessions') {
    if (method === 'POST') {
      const startedAt =
        typeof body?.startedAt === 'string' ? body.startedAt : new Date().toISOString()
      const row: SessionRow = {
        id: `sess-${nextId++}`,
        startedAt,
        endedAt: null,
        minutes: 0,
        corrected: false,
      }
      store.push(row)
      return json({ session: row }, 201)
    }
    // Answer the range that was asked for, the way the route does: the page makes two queries, one
    // for today's list and one wider one for a session that is still open.
    const from = new URL(url, 'http://x').searchParams.get('from')
    const fromMs = from ? new Date(from).getTime() : 0
    const inRange = store.filter((s) => new Date(s.startedAt).getTime() >= fromMs)
    return json({
      sessions: inRange,
      totalMinutes: inRange.reduce((n, s) => n + (s.endedAt ? s.minutes : 0), 0),
      correctedMinutes: 0,
    })
  }

  const endMatch = path.match(/^\/api\/study-sessions\/([^/]+)\/end$/)
  if (endMatch) {
    const row = store.find((s) => s.id === endMatch[1])
    if (!row) return json({ error: `harness: no session ${endMatch[1]}` }, 404)
    if (!row.endedAt) {
      row.endedAt = new Date().toISOString()
      row.minutes =
        typeof body?.minutes === 'number'
          ? body.minutes
          : minutesBetween(row.startedAt, row.endedAt)
    }
    return json({ session: row })
  }

  if (path.startsWith('/api/settings')) return json({ settings: {} })

  console.warn('[timer-harness] unhandled', method, path)
  return json({ error: 'harness: no server' }, 404)
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <main
      id="main-content"
      className="min-w-0 flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto max-w-6xl py-4 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))]">
        <LocaleBootstrap />
        <StudyTimerPage />
      </div>
    </main>
  </QueryClientProvider>,
)

// `ar` is read above so the fixture names can be localised later without changing the shape.
void ar
