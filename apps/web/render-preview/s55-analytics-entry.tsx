/**
 * S4-S55 host for /analytics: the forecast card and the heatmap card, in the page they live on.
 *
 *   ?lang=en|ar
 *
 * The page is mounted as the route mounts it (the real default export inside a QueryClientProvider),
 * with every `/api/*` answer served from the table below: `/api/analytics` for the forecast, the
 * score and the calibration block, `/api/review/stats` for today's counts, `/api/review/heatmap` for
 * the heatmap and `/api/insights` for the section above them. The forecast carries 31 days so the
 * "later" bucket is drawn, and the heatmap carries a year of days with real gaps.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AnalyticsPage from '../app/analytics/page'
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/index'
import { en as englishCatalog } from '@learning-hub/core/i18n/catalogs/en'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'

window.localStorage.setItem('language.locale', JSON.stringify(lang))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const DAY = 86_400_000
const day = (offset: number) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10)

/** 31 forecast days plus the `later` bucket: 30 dated bars and a tail, as the route answers. */
const forecast = [
  ...Array.from({ length: 30 }, (_, i) => ({
    date: day(i),
    count: [4, 6, 3, 8, 5, 2, 7, 9, 4, 6, 3, 5, 8, 4, 2, 6, 7, 3, 5, 9, 4, 6, 2, 3, 7, 5, 4, 8, 6, 3][
      i
    ]!,
  })),
  { date: 'later', count: 12 },
]

const analytics = {
  forecast,
  calibration: [
    { bucket: '0-20', predicted: 15, actual: 12, n: 24 },
    { bucket: '20-40', predicted: 32, actual: 30, n: 31 },
    { bucket: '40-60', predicted: 52, actual: 44, n: 48 },
    { bucket: '60-80', predicted: 71, actual: 63, n: 37 },
    { bucket: '80-100', predicted: 88, actual: 79, n: 22 },
  ],
  calibrationMetrics: {
    brierScore: 0.081,
    meanPredicted: 0.52,
    meanActual: 0.46,
    bias: 0.06,
    status: 'overconfident' as const,
    interpretation: 'You rate yourself slightly higher than your answers land.',
  },
  calibrationNote: 'Brier score from 162 graded reviews.',
  calibrationTrainer: {
    overconfidentTotal: 3,
    reviewedCards: 162,
    cards: [
      { cardId: 1, deckId: 1, preview: 'Proton gradient across the inner membrane', overconfident: 2 },
      { cardId: 2, deckId: 1, preview: 'Encoding versus consolidation', overconfident: 1 },
    ],
  },
  heatmap: Array.from({ length: 30 }, (_, i) => ({ date: day(i - 29), count: (i * 7) % 11 })),
  timeOfDay: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    total: (hour * 5) % 17,
    correct: (hour * 3) % 13,
    rate: (hour * 5) % 17 === 0 ? null : 0.7,
  })),
  hourAccuracy: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    reviews: (hour * 5) % 17,
    correctPct: (hour * 5) % 17 < 10 ? null : 62 + (hour % 9),
  })),
  learningScore: {
    score: 78,
    components: { retention: 82, focus: 64, volume: 88 },
  },
  focusLeakTrend: Array.from({ length: 14 }, (_, i) => ({
    date: day(i - 13),
    leaks: (i * 3) % 7,
    sessions: 2 + (i % 3),
    avgPerSession: 1.4,
  })),
  trueRetention: { retentionPct: 91, totalReviews: 162 },
  week: { start: day(-6), reviews: 74, focusMinutes: 320 },
}

/** A year of heatmap days with real gaps: weekends light, two long quiet stretches. */
function heatmapDays() {
  const days: { day: string; count: number }[] = []
  for (let offset = -364; offset <= 0; offset++) {
    const quiet = (offset > -80 && offset < -60) || (offset > -30 && offset < -22)
    const count = quiet ? 0 : Math.max(0, ((offset * 13) % 9) - 2)
    days.push({ day: day(offset), count })
  }
  return days
}

const heatmap = {
  range: 'year' as const,
  today: day(0),
  from: day(-364),
  to: day(0),
  days: heatmapDays(),
  summary: { total: 612, activeDays: 231, longestRun: 19, currentStreak: 4, busiestDay: { day: day(-41), count: 9 } },
  history: { firstDay: day(-364), daysWithReviews: 231 },
}

const insights = {
  ok: true,
  daysWithRetention: 48,
  insights: [
    {
      id: 'sleep-retention',
      label: 'Sleep and retention',
      r: 0.42,
      n: 48,
      direction: 'positive' as const,
      statement: 'On days after longer sleep, recall is higher.',
      caveat: 'Correlation, not cause: both may follow an easier week.',
      reliable: true,
      pValue: 0.003,
      confidence: 'moderate' as const,
      rankR: 0.38,
      outlierSensitive: false,
      lagDays: 1,
    },
    {
      id: 'focus-retention',
      label: 'Focus and retention',
      r: 0.35,
      n: 41,
      direction: 'positive' as const,
      statement: 'Longer focus sessions go with better recall the next day.',
      caveat: 'A strong session may simply mean the material was easier.',
      reliable: true,
      pValue: 0.02,
      confidence: 'moderate' as const,
      rankR: 0.31,
      outlierSensitive: true,
      lagDays: 1,
    },
    {
      id: 'mood-retention',
      label: 'Mood and retention',
      r: 0.12,
      n: 22,
      direction: 'none' as const,
      statement: 'Mood and retention do not move together in your log yet.',
      caveat: 'Too few paired days to say more.',
      reliable: false,
      pValue: 0.58,
      confidence: 'low' as const,
      rankR: 0.09,
      outlierSensitive: false,
      lagDays: 0,
    },
  ],
}

const reviewStats = {
  trueRetention: { total: 162, retained: 147, retention_pct: 91 },
  today: { day: day(0), reviews: 18, correct: 15, avgTimeMs: 6400 },
  forecast,
}

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = url.replace(/^https?:\/\/[^/]+/, '')
  if (!path.startsWith('/api/')) return realFetch(input as RequestInfo, init)
  const route = path.split('?')[0] ?? ''
  if (route === '/api/analytics') return json(analytics)
  if (route === '/api/review/stats') return json(reviewStats)
  if (route === '/api/review/heatmap') return json(heatmap)
  if (route === '/api/insights') return json(insights)
  return json({})
}

void (async () => {
  // Arabic is registered by hand, the way `src/server/register-catalogs.ts` and the app's boot do
  // it: `ensureCatalog` loads it through a dynamic import a `file://` bundle does not carry.
  if (lang === 'ar') registerCatalog('ar', arabicCatalog)
  // The browser fills the lane catalogs in after mount (`useAppTranslator` -> `ensureAllLanes`);
  // a harness that renders before that resolves photographs raw key names, not words.
  // The whole English catalog, registered the way `src/server/register-catalogs.ts` does it: the
  // browser only fills lanes in after mount, so a shot taken at once would photograph key names.
  registerWholeEnglish(englishCatalog)
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/analytics')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <main className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <AnalyticsPage />
      </main>
    </LayoutTree>,
  )
})()
