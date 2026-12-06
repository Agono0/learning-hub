import { expect, test, type Page } from '@playwright/test'

const winsPlaceholder = 'Small wins — even tiny ones, especially tiny ones'

async function setup(page: Page) {
  await page.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'))
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/reminders/plan', (route) =>
    route.fulfill({ json: { ok: true, candidates: [] } }),
  )
  await page.route('**/api/ai/transport', (route) => route.fulfill({ json: { configured: false } }))
  await page.route('**/api/journal/weekly?**', (route) =>
    route.fulfill({
      json: {
        totals: { reviews: 0, xp: 0, focusMinutes: 0, habitsDone: 0 },
        moodAvg: null,
        prompts: [],
        days: [],
        weekStart: '2026-11-09',
        weekEnd: '2026-11-15',
      },
    }),
  )
  await page.route('**/api/journal?**', (route) => route.fulfill({ json: { entries: [] } }))
}

test('a rejected save says the entry did not save, in the shared words, and clears after a few seconds', async ({
  page,
}) => {
  await setup(page)
  await page.route('**/api/journal', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 400, json: { error: 'Fixture rejected' } })
      : route.fallback(),
  )
  await page.goto('/journal?tab=daily')
  await page.getByPlaceholder(winsPlaceholder).fill('A small win')
  await page.getByRole('button', { name: 'Save entry' }).click()
  const alert = page
    .getByRole('alert')
    .filter({ hasText: "Couldn't save that change. Check the highlighted fields and try again." })
  await expect(alert).toBeVisible()
  await page.screenshot({ path: 'test-results/journal-save-error.png' })
  await expect(alert).toHaveCount(0, { timeout: 10000 })
})

test('a network failure shows a generic save error', async ({ page }) => {
  await setup(page)
  await page.route('**/api/journal', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.fallback(),
  )
  await page.goto('/journal?tab=daily')
  await page.getByPlaceholder(winsPlaceholder).fill('A small win')
  await page.getByRole('button', { name: 'Save entry' }).click()
  await expect(
    page.getByRole('alert').filter({ hasText: /Failed to fetch|Could not save/ }),
  ).toBeVisible()
})

test('?tab=daily opens the Daily form and an unknown tab opens the default view', async ({
  page,
}) => {
  await setup(page)
  await page.goto('/journal?tab=daily')
  await expect(page.getByPlaceholder(winsPlaceholder)).toBeVisible()
  await page.screenshot({ path: 'test-results/journal-tab-daily.png' })
  await page.goto('/journal?tab=nope')
  await expect(page.getByPlaceholder(winsPlaceholder)).toHaveCount(0)
})
