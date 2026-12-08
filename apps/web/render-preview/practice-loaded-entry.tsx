/**
 * RV-practice: mount the real `/practice` route (app/practice/page.tsx) with a card in it.
 *
 * The page reads its queue from `?cardIds=` and each card's run from
 * `GET /api/review/practice?cardId=`. No entry mounted this route before, so its manifest row
 * described a page nobody had a frame of. The payload is shaped by `PracticeResponse` and
 * `PracticeInterval` in the page itself; the data is a fixture, so the row says rendered with the
 * fixture caveat and never captured.
 *
 * `?cardIds=1,2,3` is set here rather than in the spec so a shot of the empty queue stays possible by
 * passing `?cardIds=` on the harness URL.
 */
import React, { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { ToastProvider } from '@/ui/Toast'
import PracticePage from '../app/practice/page'
import '../app/practice/practice-lane-catalogs'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
window.localStorage.setItem('language.locale', JSON.stringify(lang))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
if (!params.get('cardIds')) {
  const next = new URL(window.location.href)
  next.searchParams.set('cardIds', '1,2,3')
  window.history.replaceState(null, '', next.toString())
}

const json = (x: unknown) =>
  new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } })

// IntervalParts (packages/core): { count, unit, lessThanOne }. The first version of this fixture used
// { days, hours, minutes }, so formatIntervalParts looked up UNIT_KEY[undefined] and t() called
// .replace on an undefined key - the page threw on reveal. There is no fallback to soften that now:
// #8467 dropped the `label` field and the page formats `interval` and nothing else, so the shape is
// the whole contract and every interval here has to carry real parts.
const interval = (
  grade: string,
  days: number,
  dueAt: string,
  unit: 'minute' | 'hour' | 'day' | 'month' | 'year' = 'day',
) => ({
  grade,
  dueAt,
  scheduledDays: days,
  pretend: true as const,
  interval:
    days === 0
      ? { count: null, unit, lessThanOne: true }
      : { count: days, unit, lessThanOne: false },
})

const practice = {
  ok: true,
  card: {
    id: 1,
    front: 'What does the spacing effect say about review timing?',
    back: 'Reviews spread over time are remembered better than the same number crammed together.',
  },
  run: {
    cardId: 1,
    status: 'active',
    statusLine: null,
    chrome: 'practice',
    intervals: [
      interval('again', 0, '2026-12-06T18:00:00.000Z', 'minute'),
      interval('hard', 1, '2026-12-07T18:00:00.000Z'),
      interval('good', 3, '2026-12-09T18:00:00.000Z'),
      interval('easy', 7, '2026-12-13T18:00:00.000Z'),
    ],
    countsTowardStats: false as const,
  },
  realHref: '/cards/1',
}

window.fetch = (async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  if (url.includes('/api/review/practice')) return json(practice)
  return json({ ok: true, items: [], rows: [] })
}) as typeof window.fetch

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/practice')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <ToastProvider>
      <Suspense fallback={null}>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <PracticePage />
        </div>
      </Suspense>
    </ToastProvider>
  </LayoutTree>,
)
