/**
 * Section 4 slice S45 harness: mounts a route's real page.tsx inside the AppShell content box
 * (max-w-6xl, same as system-entry). Pick the route with the URL hash (#/weekly). The shell sets
 * lang/dir and seeds `language.locale` in localStorage before this bundle runs, so the stored
 * locale the translator reads is Arabic when the shot says so. Every /api call answers 404 JSON,
 * so a page shows its load-failed or empty state, never invented data; routes with fixtures in
 * FIXTURES get those instead.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import P0 from '../app/equilibrium/page'
import P1 from '../app/flexibility/page'
import P2 from '../app/epistemic/page'
import P3 from '../app/deliberate/page'
import P4 from '../app/contrasting/page'
import P5 from '../app/dual-coding/page'
import P6 from '../app/generation/page'
import P7 from '../app/difficulty/page'
import P8 from '../app/audio-commute/page'
import P9 from '../app/tasks/tags/detail/page'
import P10 from '../app/tasks/projects/detail/page'
import P11 from '../app/capture/share/page'
import P12 from '../app/cards/page'
import P13 from '../app/weekly/page'
import P14 from '../app/workload/page'
import P15 from '../app/zpd/page'
import P16 from '../app/inbox/automation/page'
import P17 from '../app/inbox/rules/page'
import P18 from '../app/inbox/digest/page'

// The app registers the Arabic catalog in lib/api.ts; the harness does not import that file.
registerCatalog('ar', arabicCatalog)

const PAGES: Record<string, React.ComponentType<any>> = {
  '/equilibrium': P0,
  '/flexibility': P1,
  '/epistemic': P2,
  '/deliberate': P3,
  '/contrasting': P4,
  '/dual-coding': P5,
  '/generation': P6,
  '/difficulty': P7,
  '/audio-commute': P8,
  '/tasks/tags/detail': P9,
  '/tasks/projects/detail': P10,
  '/capture/share': P11,
  '/cards': P12,
  '/weekly': P13,
  '/workload': P14,
  '/zpd': P15,
  '/inbox/automation': P16,
  '/inbox/rules': P17,
  '/inbox/digest': P18,
}

/** URL-prefix -> JSON body a route needs to show its real populated state. */
const NOW = Date.UTC(2026, 11, 4, 9, 0, 0)
const pad2 = (n: number) => String(n).padStart(2, '0')
const dayStr = (o: number) => {
  const d = new Date(NOW + o * 86400000)
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
}
const weekDays = Array.from({ length: 7 }, (_, i) => ({
  date: dayStr(i - 6),
  reviews: [42, 0, 31, 58, 27, 49, 36][i],
  correct: [35, 0, 26, 47, 22, 41, 30][i],
  xp: [210, 0, 155, 290, 135, 245, 180][i],
  focusMinutes: [35, 0, 28, 52, 24, 44, 31][i],
}))
const weakest = [1, 2, 3].map((i) => ({
  id: i,
  label: ['Bellman optimality principle', 'Michaelis-Menten constant', 'Hohmann transfer delta-v'][
    i - 1
  ],
  retrievability: [0.41, 0.52, 0.58][i - 1],
  lapses: [4, 3, 2][i - 1],
  difficulty: [8.1, 7.4, 6.9][i - 1],
  due: dayStr(i),
}))
const fc = Array.from({ length: 7 }, (_, i) => ({
  date: dayStr(i + 1),
  count: [64, 51, 77, 40, 58, 33, 45][i],
}))
const wl = Array.from({ length: 30 }, (_, i) => ({
  day: dayStr(i),
  count: [12, 48, 52, 31, 66, 40, 18][i % 7],
}))
const FIXTURES: Record<string, unknown> = {
  '/api/weekly': {
    metrics: {
      weekStart: dayStr(-6),
      weekEnd: dayStr(0),
      days: weekDays,
      totals: { reviews: 243, correct: 201, xp: 1215, focusMinutes: 214 },
      trueRetention: { total: 180, retained: 162, rate: 0.9, pct: 90 },
      streak: {
        current: 12,
        best: 21,
        freezes: 2,
        weekendAmulet: false,
        lastActiveDate: dayStr(0),
        daysActive: 6,
        daysMissed: 1,
        atRisk: true,
      },
      weakestCards: weakest,
      forecast: fc,
      upcomingTotal: 368,
      calibration: { n: 40, predictedAvg: 0.82, actualAvg: 0.76, delta: -0.06 },
    },
    weakestCards: weakest,
    forecast: fc,
    suggestions: {
      mode: 'manual',
      suggestions: [
        {
          title: 'Review the three weakest cards first',
          evidence: 'Retrievability under 60% with repeated lapses.',
          action: 'Open the weakest-cards list',
        },
        {
          title: 'Spread Thursday load',
          evidence: 'Thursday has 77 cards due.',
          action: 'Use the workload balancer',
        },
      ],
      envelope: {
        v: 1,
        feature: 'coach',
        system: 'You are a study coach.',
        prompt: 'Summarise the week.',
      },
    },
  },
  '/api/decks': {
    decks: [
      { id: 1, name: 'Algorithms', total: 320 },
      { id: 2, name: 'Biochemistry', total: 210 },
    ],
  },
  '/api/workload': { ok: true, totalCards: 530, overdueCount: 23, forecast: wl, shiftedCount: 0 },
  '/api/tasks-tags': { tags: [{ id: 1, name: 'deep-work', color: 'indigo' }] },
  '/api/tasks-projects/1': {
    project: {
      id: 1,
      title: 'Thesis chapter 3',
      notes: 'Draft the methods section.',
      backlogFlag: false,
      color: 'teal',
      archivedAt: null,
    },
  },
  '/api/tasks?': {
    tasks: [
      {
        id: 1,
        title: 'Outline methods',
        projectId: 1,
        tagIds: [1],
        isDone: false,
        wontDo: false,
        due: dayStr(2),
        timeSpentOnDay: { [dayStr(0)]: 45 },
      },
      {
        id: 2,
        title: 'Collect references',
        projectId: 1,
        tagIds: [1],
        isDone: true,
        wontDo: false,
        due: null,
        timeSpentOnDay: {},
      },
    ],
  },
}

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
const realFetch = window.fetch?.bind(window)
window.fetch = async (input: any, init?: any) => {
  const url = typeof input === 'string' ? input : String(input?.url ?? input)
  for (const [prefix, body] of Object.entries(FIXTURES)) {
    if (url.includes(prefix)) {
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }
  }
  if (!url.includes('/api/') && realFetch) return realFetch(input, init)
  return new Response(JSON.stringify({ error: 'harness: no server' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })
}
const route = decodeURIComponent(location.hash.replace(/^#/, '')) || '/'
const Page = PAGES[route]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/equilibrium')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <QueryClientProvider client={qc}>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {Page ? <Page params={Promise.resolve({ id: 'fixture' })} /> : <p>no page for {route}</p>}
      </div>
    </QueryClientProvider>
  </LayoutTree>,
)
