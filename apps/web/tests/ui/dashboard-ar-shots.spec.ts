import { expect, test, type Page } from '@playwright/test'
import { applyLook, prepare, shotPath, type Look } from './studios-shots-helpers'

/**
 * The Today dashboard in Arabic at desktop and phone width, light and dark. Only the API is stubbed;
 * the cards, the catalog copy and the bidi isolation are the real ones. The fixture is busy on purpose:
 * seven due cards, an agenda, an open loop and a quote with English titles, so a missing key or an
 * unisolated English title shows up here as English text or a scrambled line. Shots land in
 * ui-screenshots/dashboard-ar-<width>-<light|dark>-rtl.png.
 */

const DASHBOARD = {
  dueCount: 7,
  streak: { current: 6, best: 21, freezes: 2, weekendAmulet: true, lastActiveDate: '2026-12-01' },
  xpTotal: 1840,
  xpToday: 90,
  quote: { id: 1, text: 'We are what we repeatedly do.', author: 'Will Durant' },
  quest: { title: 'Daily quest', completed: false },
  freshStart: true,
  dateKey: '2026-12-01',
  openLoops: [
    { kind: 'lesson', title: 'Intro to SQL', context: 'Databases 101', href: '/courses' },
    { kind: 'exam', title: 'Physics final', context: '2026-12-09', href: '/exams' },
  ],
  agenda: [
    {
      kind: 'review',
      priority: 1,
      title: 'Review 7 due cards',
      href: '/review',
      titleKey: 'agenda.row.review',
      titleParams: { count: 7 },
    },
    {
      kind: 'lesson',
      priority: 2,
      title: 'Continue: Intro to SQL',
      href: '/courses',
      titleKey: 'agenda.row.lesson',
      titleParams: { title: 'Intro to SQL' },
    },
    {
      kind: 'focus',
      priority: 3,
      title: 'One focus block (25 min)',
      href: '/focus',
      titleKey: 'agenda.row.focus',
      titleParams: { minutes: 25 },
    },
  ],
  notifications: [],
  focusMinutesToday: 25,
  reviewsToday: 12,
  reviewTarget: 20,
  runningFocus: null,
}

/** English phrases the Arabic dashboard must never show. User content (titles, quote) is excluded. */
const FORBIDDEN = [
  'ready to review',
  '60-second review',
  'Review loop',
  'Start Daily Loop',
  'Nothing is waiting',
  'Fresh start',
  'Streak',
  'Due now',
  'Total XP',
  'Daily quest',
  'Today’s agenda',
  "Today's agenda",
  'Pick up where you left off',
  'Daily quote',
  'Read but never tested',
  'Categorization',
  'Momentum',
  'Up next',
  'Start a focus block',
]

async function open(page: Page, look: Look) {
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await prepare(page, look)
  await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/dashboard', (route) => route.fulfill({ json: DASHBOARD }))
  await page.route('**/api/layouts**', (route) => route.fulfill({ json: { layouts: [] } }))
  await page.route('**/api/hud/quick-review**', (route) =>
    route.fulfill({
      json: {
        ok: true,
        cards: [{ id: 1, front: 'What is a primary key?', back: 'A unique row id' }],
      },
    }),
  )
  await page.route('**/api/timeline**', (route) => route.fulfill({ json: { entries: [] } }))
  await page.route('**/api/insights/untested', (route) => route.fulfill({ json: { items: [] } }))
  await page.route('**/api/insights', (route) => route.fulfill({ json: { insights: [] } }))
  await page.route('**/api/prototype-exemplar', (route) =>
    route.fulfill({ json: { ok: true, lastSession: null, totalSessions: 0 } }),
  )
  await page.route('**/api/analytics**', (route) =>
    route.fulfill({ json: { heatmap: [], forecast: [], overdue: 0 } }),
  )
  await page.route('**/api/plugins/contributions', (route) =>
    route.fulfill({ json: { dashboardWidgets: [] } }),
  )
  await page.goto('/')
  await applyLook(page, look)
}

for (const theme of ['light', 'dark'] as const) {
  for (const width of [1280, 390] as const) {
    test(`dashboard in Arabic (${width}, ${theme})`, async ({ page }) => {
      const look: Look = { theme, rtl: true }
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
      await open(page, look)

      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      await expect(page.getByRole('heading', { name: /7 بطاقات جاهزة للمراجعة/ })).toBeVisible({
        timeout: 45000,
      })
      await expect(page.getByText('مراجعة في 60 ثانية')).toBeVisible()
      await expect(page.getByText('دورة المراجعة').first()).toBeVisible()
      await expect(page.getByText('ابدأ جلسة تركيز').first()).toBeVisible()
      await expect(page.getByText('بداية جديدة').first()).toBeVisible()

      const text = await page.locator('main').innerText()
      for (const phrase of FORBIDDEN) {
        expect(text, `English phrase "${phrase}" on the Arabic dashboard`).not.toContain(phrase)
      }

      // The user's own English title stays in one piece inside the Arabic sentence.
      const loop = page.locator('bdi', { hasText: 'Intro to SQL' }).first()
      await expect(loop).toBeVisible()

      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        'no horizontal overflow',
      ).toBe(true)
      await page.screenshot({
        path: shotPath(`dashboard-ar-${width}`, 'today', look),
        fullPage: true,
      })
    })
  }
}
