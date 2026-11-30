import { expect, test, type Page } from '@playwright/test'

/**
 * Rendered proof for the "Next up" card and its show-the-rest summary
 * (AGD-110/111/114, spec folder 35): the focal row, the collapsed summary,
 * the expanded rest of the day, the empty day, and the degraded notice. Each
 * test writes ui-screenshots/next-up-<state>-<light|dark>[-rtl].png.
 */

const item = (
  kind: 'review' | 'lesson' | 'focus',
  title: string,
  href: string,
  priority: number,
  titleParams: Record<string, string | number>,
) => ({
  kind,
  priority,
  title,
  href,
  titleKey: `agenda.row.${kind}`,
  titleParams,
})

const DASHBOARD = {
  dueCount: 12,
  streak: { current: 4, best: 9, freezes: 1, weekendAmulet: false, lastActiveDate: null },
  xpTotal: 1240,
  xpToday: 60,
  quote: null,
  quest: null,
  freshStart: false,
  dateKey: '2026-11-30',
  openLoops: [],
  agenda: [
    item('review', 'Review 12 due cards', '/review', 10, { count: 12 }),
    item('lesson', 'Arabic verbs: past tense', '/courses', 20, {
      title: 'Arabic verbs: past tense',
    }),
    item('focus', 'One focus block (25 min)', '/focus', 30, { minutes: 25 }),
  ],
  notifications: [],
  focusMinutesToday: 0,
  reviewsToday: 0,
  runningFocus: null,
}

type Mode = 'populated' | 'empty' | 'degraded' | 'loading'

async function open(page: Page, mode: Mode) {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/dashboard', async (route) => {
    if (mode === 'loading') await gate
    const body =
      mode === 'empty'
        ? { ...DASHBOARD, agenda: [], dueCount: 0 }
        : mode === 'degraded'
          ? { ...DASHBOARD, degraded: ['agenda'] }
          : DASHBOARD
    return route.fulfill({ json: body })
  })
  await page.goto('/')
  return { release }
}

const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path: `ui-screenshots/${name}.png` })
}

const theme = (page: Page, value: 'light' | 'dark') =>
  page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), value === 'dark')

const rtl = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.dir = 'rtl'
    document.documentElement.lang = 'ar'
  })

const card = (page: Page) => page.getByRole('region', { name: 'Next up' })

test('populated: focal row collapsed, then the rest of the day expanded', async ({ page }) => {
  await open(page, 'populated')
  await expect(card(page)).toBeVisible({ timeout: 30000 })
  await expect(card(page)).toContainText('Review 12 due cards')
  await expect(card(page)).toContainText('2 more after this')
  const summary = card(page).getByText('Show the rest of today')
  await expect(summary).toBeVisible()
  await theme(page, 'light')
  await shot(page, 'next-up-populated-light')
  await theme(page, 'dark')
  await shot(page, 'next-up-populated-dark')

  await summary.click()
  await expect(card(page).getByText('Arabic verbs: past tense')).toBeVisible()
  await expect(card(page).getByText('One focus block (25 min)')).toBeVisible()
  await theme(page, 'light')
  await shot(page, 'next-up-show-the-rest-light')
  await theme(page, 'dark')
  await shot(page, 'next-up-show-the-rest-dark')
})

test('populated: Arabic RTL, collapsed and expanded', async ({ page }) => {
  await open(page, 'populated')
  await expect(card(page)).toContainText('Review 12 due cards', { timeout: 30000 })
  await rtl(page)
  await shot(page, 'next-up-populated-light-rtl')
  await card(page).getByText('Show the rest of today').click()
  await expect(card(page).getByText('Arabic verbs: past tense')).toBeVisible()
  await shot(page, 'next-up-show-the-rest-light-rtl')
  await theme(page, 'dark')
  await shot(page, 'next-up-show-the-rest-dark-rtl')
})

test('empty: a finished day says so and offers no summary', async ({ page }) => {
  await open(page, 'empty')
  await expect(card(page)).toContainText('Nothing left for today', { timeout: 30000 })
  await expect(card(page)).toContainText('Everything on the agenda is done or skipped.')
  await expect(page.getByText('Show the rest of today')).toHaveCount(0)
  await shot(page, 'next-up-empty-light')
  await theme(page, 'dark')
  await shot(page, 'next-up-empty-dark')
})

test('degraded: an unreadable section is named, never claimed done', async ({ page }) => {
  await open(page, 'degraded')
  await expect(card(page)).toBeVisible({ timeout: 30000 })
  await expect(card(page)).toContainText('Some data for today could not load')
  await expect(card(page)).not.toContainText('Nothing left for today')
  await shot(page, 'next-up-degraded-light')
  await theme(page, 'dark')
  await shot(page, 'next-up-degraded-dark')
})

test('loading: the card waits, then the focal row arrives', async ({ page }) => {
  const fixture = await open(page, 'loading')
  await expect(card(page)).toHaveCount(0)
  await shot(page, 'next-up-loading-light')
  await theme(page, 'dark')
  await shot(page, 'next-up-loading-dark')
  fixture.release()
  await expect(card(page)).toContainText('Review 12 due cards', { timeout: 30000 })
})
