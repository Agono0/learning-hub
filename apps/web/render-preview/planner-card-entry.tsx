/**
 * Today's study blocks - the real card, inside the real `AppShell` - for the one-clock interaction
 * and its stills. The whole Planner route is not mounted here: another card on that route (the
 * calendar export preview) throws on stubbed data and takes the tree with it, so this mounts the
 * card the dial lives in rather than a page that cannot render.
 *
 * The page is the real one (`app/planner/page`); only the network is stood in for. Each stub below
 * answers with the shape the route returns, so the card the dial lives in renders from a plan with
 * blocks in it rather than from an empty state.
 *
 * Query: ?theme=<palette>, ?still=1 for reduced motion.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { TodayBlocksCard } from '@/components/planner/TodayBlocksCard'
import { Providers } from '@/components/Providers'
import { AppShell } from '@/components/AppShell'
import { GlobalTimerProvider } from '@/lib/use-global-timer'

const params = new URLSearchParams(window.location.search)
const theme = params.get('theme') ?? 'atelier'
try {
  window.localStorage.setItem('lh-theme', 'dark')
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
} catch {
  /* storage-less documents still draw */
}
document.documentElement.dataset.theme = theme
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const today = new Date().toISOString().slice(0, 10)
const BLOCKS = [
  { id: 1, date: today, startMinute: 540, endMinute: 630, minutes: 90, courseId: 1, label: 'Cell structure', status: null },
  { id: 2, date: today, startMinute: 645, endMinute: 720, minutes: 75, courseId: 2, label: 'Osmosis lab notes', status: null },
  { id: 3, date: today, startMinute: 780, endMinute: 870, minutes: 90, courseId: 1, label: 'Mitosis diagrams', status: null },
  { id: 4, date: today, startMinute: 960, endMinute: 1035, minutes: 75, courseId: 3, label: 'Reading list', status: null },
]

// The stub is a small server, not a fixed reply: the reschedule call applies the change to the
// blocks it hands back, so a drag that writes really does move the block in the list.
const liveBlocks = BLOCKS.map((b) => ({ ...b }))
const answers: Record<string, unknown> = {
  get '/api/planner/blocks'() {
    return { blocks: liveBlocks, unassigned: [] }
  },
  '/api/planner/reschedule': { applied: true, skippedReason: null, moved: [], unscheduled: [], undo: null },
  '/api/planner/workload': { courses: [], weeks: [], totalHours: 12, remainingHours: 8 },
  '/api/planner/deadlines': { deadlines: [] },
  '/api/planner/history': { weeks: [] },
  '/api/planner/month': { days: [] },
  '/api/planner/rebalance': { suggestions: [] },
  '/api/planner/reminders': { reminders: [] },
  '/api/planner/week-suggestions': { suggestions: [] },
  '/api/study-days': { today, days: [], streak: 3, ledger: { today } },
  '/api/study-plan': { plan: null },
  // The calendar export card formats preview.from / preview.to as dates, so those two are always
  // present here: an undefined key is an Invalid Date and takes the whole route down with it.
  '/api/planner/export.ics': {
    ok: true,
    from: today,
    to: today,
    zone: 'Africa/Cairo',
    cap: 200,
    events: BLOCKS.length,
    total: BLOCKS.length,
    overCap: false,
    skipped: { untimed: 0 },
  },
  '/api/planner/export': {
    ok: true,
    from: today,
    to: today,
    zone: 'Africa/Cairo',
    cap: 200,
    events: BLOCKS.length,
    total: BLOCKS.length,
  },
  '/api/sessions': { sessions: [] },
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  const path = url.split('?')[0].replace(/^https?:\/\/[^/]+/, '')
  if (path === '/api/planner/reschedule' && init?.method === 'POST') {
    try {
      const body = JSON.parse(String(init.body ?? '{}')) as {
        changed?: { startMinute: number; endMinute: number; from: { startMinute: number } }
      }
      const changed = body.changed
      if (changed) {
        const target = liveBlocks.find((b) => b.startMinute === changed.from.startMinute)
        if (target) {
          target.startMinute = changed.startMinute
          target.endMinute = changed.endMinute
        }
      }
    } catch {
      /* a body we cannot read leaves the day alone */
    }
    return new Response(JSON.stringify({ applied: true, skippedReason: null, moved: [1], unscheduled: [], undo: null }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  const answer = answers[path]
  if (answer !== undefined) {
    const value = typeof answer === 'function' ? (answer as () => unknown)() : answer
    return new Response(JSON.stringify(value), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  if (path.startsWith('/api/')) {
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return realFetch(input as RequestInfo, init)
}

function Harness() {
  return (
    <Providers>
      <GlobalTimerProvider>
        <AppShell>
          <div className="mx-auto w-full max-w-3xl px-6 py-8">
            <TodayBlocksCard />
          </div>
        </AppShell>
      </GlobalTimerProvider>
    </Providers>
  )
}

createRoot(document.getElementById('root')!).render(<Harness />)
