import { expect, test, type Page } from '@playwright/test'

/**
 * Rendered proof for GoalQuotePins (QTS-401, spec folder 34): the pinned-quote
 * strip under a goal card, its picker, and its states. The Motivation page is
 * the real host; only the API is stubbed. Each test writes
 * ui-screenshots/goal-quote-pins-<state>-<light|dark>[-rtl].png.
 */

const GOAL = {
  id: 1,
  wish: 'Finish the Arabic grammar course',
  outcome: 'Read a full page without stopping',
  obstacle: 'Evenings disappear',
  ifThenPlan: null,
  ifCondition: 'It is 20:00',
  thenAction: 'Open the course for ten minutes',
  status: 'active',
  progressPct: 40,
  dueDate: null,
}

const PINNED_TEXT = 'We are what we repeatedly do.'
const LIBRARY_TEXT = 'The obstacle is the way.'

const PINNED = { quotes: [{ id: 21, text: PINNED_TEXT, author: 'Fixture Author' }] }
const LIBRARY = {
  quotes: [
    { id: 21, text: PINNED_TEXT, author: 'Fixture Author' },
    { id: 22, text: LIBRARY_TEXT, author: 'Second Author' },
  ],
}

const STREAKS = {
  streak: { current: 4, best: 9, lastActiveDate: null, freezes: 1, weekendAmulet: false },
  xp: { total: 240, level: 2, progress: 0.4, xpForNextLevel: 60 },
  freshStart: { fresh: false, reason: null },
  todayDone: false,
}
const QUESTS = { date: '2026-11-30', items: [], allDone: false, completed: false, xpReward: 50 }

type Mode = 'populated' | 'empty' | 'error' | 'loading'

async function open(page: Page, mode: Mode) {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/goals', (route) => route.fulfill({ json: { goals: [GOAL] } }))
  // The Motivation page reads these with property access, so the empty catch-all body would crash it.
  await page.route('**/api/streaks', (route) => route.fulfill({ json: STREAKS }))
  await page.route('**/api/quests**', (route) => route.fulfill({ json: QUESTS }))
  await page.route('**/api/achievements', (route) => route.fulfill({ json: { catalog: [] } }))
  await page.route('**/api/commitments**', (route) =>
    route.fulfill({ json: { commitments: [], report: [] } }),
  )
  await page.route('**/api/social/seasons', (route) =>
    route.fulfill({
      json: {
        progress: { currentTier: 1, seasonXp: 40, percentToNext: 0.4, claimedRewards: [] },
        tiers: [],
      },
    }),
  )
  await page.route('**/api/quotes**', (route) => route.fulfill({ json: LIBRARY }))
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/goals/*/quotes', async (route) => {
    if (mode === 'loading') await gate
    if (mode === 'error')
      return route.fulfill({ status: 500, json: { error: 'Fixture unavailable' } })
    if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
    return route.fulfill({ json: mode === 'empty' ? { quotes: [] } : PINNED })
  })
  await page.goto('/motivation')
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

test('populated: the pinned quote sits under its goal, light and dark', async ({ page }) => {
  await open(page, 'populated')
  await expect(page.getByRole('button', { name: 'Unpin quote by Fixture Author' })).toBeVisible({
    timeout: 30000,
  })
  await expect(page.getByText(PINNED_TEXT, { exact: false })).toBeVisible()
  await page.getByText(PINNED_TEXT, { exact: false }).scrollIntoViewIfNeeded()
  await theme(page, 'light')
  await shot(page, 'goal-quote-pins-populated-light')
  await theme(page, 'dark')
  await shot(page, 'goal-quote-pins-populated-dark')
})

test('populated: Arabic RTL', async ({ page }) => {
  await open(page, 'populated')
  await expect(page.getByRole('button', { name: 'Unpin quote by Fixture Author' })).toBeVisible({
    timeout: 30000,
  })
  await rtl(page)
  await page.getByText(PINNED_TEXT, { exact: false }).scrollIntoViewIfNeeded()
  await shot(page, 'goal-quote-pins-populated-light-rtl')
  await theme(page, 'dark')
  await shot(page, 'goal-quote-pins-populated-dark-rtl')
})

test('picker: choosing a quote opens the library list', async ({ page }) => {
  await open(page, 'populated')
  await page.getByRole('button', { name: 'Pin a quote' }).first().click()
  const picker = page.getByLabel('Quote to pin').first()
  await expect(picker).toBeVisible({ timeout: 15000 })
  await expect(picker.locator('option', { hasText: LIBRARY_TEXT })).toHaveCount(1)
  await shot(page, 'goal-quote-pins-picker-light')
  await theme(page, 'dark')
  await shot(page, 'goal-quote-pins-picker-dark')
})

test('empty: no pins, only the pin affordance', async ({ page }) => {
  await open(page, 'empty')
  await expect(page.getByRole('button', { name: 'Pin a quote' }).first()).toBeVisible({
    timeout: 30000,
  })
  await expect(page.getByRole('button', { name: /^Unpin quote by/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Pin a quote' }).first().scrollIntoViewIfNeeded()
  await shot(page, 'goal-quote-pins-empty-light')
  await theme(page, 'dark')
  await shot(page, 'goal-quote-pins-empty-dark')
})

test('error: a failed pin read is an alert, not a silent empty strip', async ({ page }) => {
  await open(page, 'error')
  const alert = page
    .locator('[role="alert"]')
    .filter({ hasText: "Couldn't update the pinned quotes" })
  await expect(alert).toBeVisible({ timeout: 30000 })
  await expect(page.getByRole('button', { name: /^Unpin quote by/ })).toHaveCount(0)
  await alert.scrollIntoViewIfNeeded()
  await shot(page, 'goal-quote-pins-error-light')
  await theme(page, 'dark')
  await shot(page, 'goal-quote-pins-error-dark')
})

test('loading: the strip waits, then the pin arrives', async ({ page }) => {
  const fixture = await open(page, 'loading')
  await expect(page.getByRole('button', { name: 'Pin a quote' }).first()).toBeVisible({
    timeout: 30000,
  })
  await expect(page.getByRole('button', { name: /^Unpin quote by/ })).toHaveCount(0)
  await shot(page, 'goal-quote-pins-loading-light')
  await theme(page, 'dark')
  await shot(page, 'goal-quote-pins-loading-dark')
  fixture.release()
  await expect(page.getByRole('button', { name: 'Unpin quote by Fixture Author' })).toBeVisible({
    timeout: 30000,
  })
})
