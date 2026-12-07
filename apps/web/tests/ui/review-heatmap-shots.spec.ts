import { expect, test, type Page } from '@playwright/test'
import {
  LOOKS,
  PHONE_LOOKS,
  applyLook,
  applyViewport,
  expectStudioRendered,
  fitsViewport,
  prepare,
  shotPath,
  type Look,
} from './studios-shots-helpers'

/**
 * The review heatmap's year view on /analytics (lane-09), in English and Arabic, light and dark, at
 * 1280 and at 360.
 *
 * What the shots show: the year strip with its month labels, the fade on the side that still hides
 * columns, and the scroll hint under it when there is more to scroll to. At 360 the strip must open
 * on the newest week (the last column is in view), and the page must not widen past the viewport:
 * the strip scrolls inside its own box.
 *
 * The API is stubbed in the browser. The day series is fixed (one year ending 2026-12-05, a review
 * on most days but not all), so the frame is the same every run. The real day buckets and counts
 * are covered by tests/review-heatmap-api.test.ts. The rendering rules are in
 * tests/dom/review-heatmap-year-i18n.test.tsx and tests/review-heatmap-strip.test.ts.
 */

const TODAY = '2026-12-05'

/** One year of fixed review counts, newest last in the list (the grid is built from the list). */
function yearDays(): { day: string; count: number }[] {
  const days: { day: string; count: number }[] = []
  const anchor = Date.UTC(2026, 11, 5)
  for (let back = 364; back >= 0; back--) {
    const day = new Date(anchor - back * 86_400_000).toISOString().slice(0, 10)
    const count = back % 4 === 0 ? 0 : (back * 7) % 6
    if (count > 0) days.push({ day, count })
  }
  return days
}

const DAYS = yearDays()

const heatmap = {
  range: 'year',
  today: TODAY,
  from: '2025-12-06',
  to: TODAY,
  days: DAYS,
  summary: {
    total: DAYS.reduce((sum, d) => sum + d.count, 0),
    activeDays: DAYS.length,
    longestRun: 5,
    currentStreak: 3,
    busiestDay: { day: '2026-12-04', count: 5 },
  },
  history: { firstDay: '2025-12-06', daysWithReviews: DAYS.length },
}

const stats = {
  trueRetention: { total: 40, retained: 35, retention_pct: 88 },
  today: { day: TODAY, reviews: 6, correct: 5, avgTimeMs: 4200 },
  forecast: [],
}

/** The /analytics payload the page's other panels read; the same shape the DOM spec renders. */
const analytics = {
  forecast: [{ date: TODAY, count: 3 }],
  calibration: [{ bucket: '0.9', predicted: 0.9, actual: 0.8, n: 12 }],
  calibrationMetrics: {
    brierScore: 0.12,
    meanPredicted: 0.9,
    meanActual: 0.8,
    bias: 0.1,
    status: 'overconfident',
    interpretation: 'Your predictions run a little high.',
  },
  calibrationNote: null,
  calibrationTrainer: {
    overconfidentTotal: 2,
    reviewedCards: 20,
    cards: [
      { cardId: 1, deckId: 1, preview: 'Card one', overconfident: 2 },
      { cardId: 2, deckId: 1, preview: 'Card two', overconfident: 1 },
    ],
  },
  heatmap: [{ date: '2026-12-04', count: 5 }],
  timeOfDay: [{ hour: 9, total: 12, correct: 10, rate: 0.83 }],
  hourAccuracy: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    reviews: hour === 9 ? 12 : 0,
    correctPct: hour === 9 ? 83 : null,
  })),
  learningScore: { score: 72, components: { retention: 80, focus: 60, volume: 70 } },
  focusLeakTrend: [{ date: '2026-12-04', leaks: 4, sessions: 2, avgPerSession: 2 }],
  trueRetention: { retentionPct: 88, totalReviews: 40 },
  week: { start: '2026-11-30', reviews: 40, focusMinutes: 120 },
}

async function openAnalytics(page: Page, look: Look) {
  // Registered first so the specific routes below win: the last matching route answers.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/review/heatmap**', (route) => route.fulfill({ json: heatmap }))
  await page.route('**/api/review/stats**', (route) => route.fulfill({ json: stats }))
  await page.route('**/api/analytics**', (route) => route.fulfill({ json: analytics }))
  await prepare(page, look)
  await applyViewport(page, look)
  await page.goto('/analytics')
}

async function yearView(page: Page, look: Look) {
  await openAnalytics(page, look)
  const strip = page.getByTestId('review-heatmap-strip')
  await expectStudioRendered(page, strip)
  await applyLook(page, look)

  // The strip opens on its newest column: that column sits inside the strip's own box without the
  // member scrolling the strip. The strip is far down /analytics, so the page scrolls to it first.
  // toBeInViewport checks the page's fold, so it would fail before the strip is read.
  await strip.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      strip.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const cell = el.querySelector('[data-newest="1"]')?.getBoundingClientRect()
        return cell !== undefined && cell.left >= box.left - 1 && cell.right <= box.right + 1
      }),
    )
    .toBe(true)

  const overflows = await strip.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
  const hint = page.getByTestId('review-heatmap-hint')
  if (overflows) {
    await expect(hint).toBeVisible()
  } else {
    await expect(hint).toHaveCount(0)
  }

  if (look.width) {
    expect(await fitsViewport(page)).toBe(true)
  }

  await page
    .getByTestId('review-heatmap')
    .screenshot({ path: shotPath('review-heatmap', 'year', look) })
}

for (const look of LOOKS) {
  test(`review heatmap year view (${look.rtl ? 'ar' : 'en'}, ${look.theme})`, async ({ page }) => {
    await yearView(page, look)
  })
}

for (const look of PHONE_LOOKS) {
  const label = `${look.rtl ? 'ar' : 'en'}, ${look.theme}, ${look.width}px`
  test(`review heatmap year view at phone width (${label})`, async ({ page }) => {
    await yearView(page, look)
  })
}
