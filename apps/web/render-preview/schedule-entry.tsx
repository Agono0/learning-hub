/**
 * Browser harness for /schedule, with the overdue strip that carries the "Move to today" pill.
 *
 * One state is enough to answer the question this exists for: what colour is that pill on the real
 * page, in each mode, after the rose-to-accent substitution (#1920, #1923).
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import SchedulePage from '../app/schedule/page'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const schedule = {
  today: '2026-12-04',
  zone: 'Africa/Cairo',
  dayStartHour: 6,
  nowMinute: 660,
  totals: { dueToday: 2, dueInRange: 6, sessions: 3, missed: 1, overlaps: 0, plannedMinutes: 120 },
  days: [
    {
      day: '2026-12-04',
      trackedMs: 0,
      blocks: [],
      dueCount: 2,
      sessions: [],
      overlaps: [],
      missedCount: 1,
      plannedMinutes: 60,
      past: false,
      states: {},
    },
    {
      day: '2026-12-05',
      trackedMs: 0,
      blocks: [],
      dueCount: 1,
      sessions: [],
      overlaps: [],
      missedCount: 0,
      plannedMinutes: 60,
      past: false,
      states: {},
    },
  ],
  backlog: { message: 'Nothing to move.', hitHorizon: false, moves: [], leftOver: [] },
  overdue: [
    {
      id: 7,
      title: 'Finish the forces problem set',
      due: '2026-11-30',
      estimateMs: 1_800_000,
      day: '2026-11-30',
      daysLate: 4,
    },
    {
      id: 8,
      title: 'Read chapter 12',
      due: '2026-12-02',
      estimateMs: 1_200_000,
      day: '2026-12-02',
      daysLate: 2,
    },
  ],
}

const tasks = { tasks: [] }

/**
 * The next-session card's third state, the honest one: two reviews are not enough history to place a
 * fatigue knee, so the route returns the queue whole and says why instead of inventing a limit.
 */
const nextSession = {
  next: {
    cards: [],
    furtherSessions: 0,
    perSession: null,
    minutes: null,
    breakMinutes: 5,
    kneeAt: null,
    headline: 'No session length yet',
    why: 'There is not enough review history to place the knee, so the queue comes back whole.',
  },
  // The shape summarizeFatigue() returns for this audit (packages/core/src/session-fatigue/report.ts):
  // the words, and the same three groups again as lines carrying the key and params a translation
  // needs. NextSessionCard reads the lines, so a report without them threw on first paint and the
  // whole page stayed blank (#5131).
  report: {
    headline:
      'Only 0 sessions of 15 or more reviews in the last 60 days. Too few to say anything about fatigue.',
    advice: [],
    caveats: [
      'This is a pattern in your own reviews, not an experiment. If you save harder or newer cards for late in a session, that can look like tiredness.',
      'Accuracy is corrected for how often each card is usually answered correctly, but not for everything else (time of day, sleep, topic).',
      'The drop is measured on reviews that were not used to find where it starts, so it is not inflated by picking the worst spot.',
    ],
    headlineLine: {
      key: 'sched.fatigue.headline.tooFew',
      text: 'Only 0 sessions of 15 or more reviews in the last 60 days. Too few to say anything about fatigue.',
      params: { count: 0, days: 60 },
    },
    adviceLines: [],
    caveatLines: [
      {
        key: 'sched.fatigue.caveat.pattern',
        text: 'This is a pattern in your own reviews, not an experiment. If you save harder or newer cards for late in a session, that can look like tiredness.',
      },
      {
        key: 'sched.fatigue.caveat.corrected',
        text: 'Accuracy is corrected for how often each card is usually answered correctly, but not for everything else (time of day, sleep, topic).',
      },
      {
        key: 'sched.fatigue.caveat.heldout',
        text: 'The drop is measured on reviews that were not used to find where it starts, so it is not inflated by picking the worst spot.',
      },
    ],
  },
  dueCount: 2,
  knee: { verdict: 'unknown', at: null, drop: null },
  usableSessions: 0,
  reviews: 2,
  windowDays: 60,
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (url.includes('/api/schedule/next-session')) return json(nextSession)
  if (url.includes('/api/tasks-schedule')) return json(schedule)
  if (url.includes('/api/tasks')) return json(tasks)
  return realFetch(input as RequestInfo, init)
}

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <SchedulePage />
    </main>
  </QueryClientProvider>,
)
