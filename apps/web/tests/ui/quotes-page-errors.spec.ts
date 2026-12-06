import { expect, test, type Page } from '@playwright/test'

const quote = {
  id: 1,
  text: 'Fixture quote text',
  author: 'Fixture Author',
  context: 'Fixture context',
  tags: ['focus'],
  favorite: false,
  isUserAdded: false,
}

/** Fixture responses exercise the real page; the API is stubbed per test. */
async function open(page: Page, handlers: { daily?: number; post?: number; patch?: number }) {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/quotes**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (req.method() === 'POST') {
      return route.fulfill({
        status: handlers.post ?? 201,
        json: handlers.post ? { error: 'Fixture save failed' } : { quote },
      })
    }
    if (req.method() === 'PATCH') {
      return route.fulfill({
        status: handlers.patch ?? 200,
        json: handlers.patch ? { error: 'Fixture star failed' } : { quote },
      })
    }
    if (url.searchParams.get('mode') === 'daily') {
      return route.fulfill({
        status: handlers.daily ?? 200,
        json: handlers.daily
          ? { error: 'Fixture daily failed' }
          : { quote, date: '2026-11-09', filtered: false },
      })
    }
    return route.fulfill({ json: { quotes: [quote], total: 1 } })
  })
  await page.goto('/quotes')
}

test('daily hero shows an error callout, not the empty-library text', async ({ page }) => {
  await open(page, { daily: 500 })
  await expect(page.getByText("Couldn't load today's quote")).toBeVisible({ timeout: 60000 })
  await expect(page.getByText('No quotes yet')).toHaveCount(0)
})

test('a failed save shows the shared words, not the server message, and keeps the form', async ({
  page,
}) => {
  await open(page, { post: 400 })
  await page.getByPlaceholder('The quote').fill('A quote that will fail')
  await page.getByPlaceholder('Author').fill('Some Author')
  await page.getByRole('button', { name: 'Save quote' }).click()
  await expect(page.getByText("Couldn't save the quote")).toBeVisible()
  // The server's own words never reach the page; the helper's sentence does.
  await expect(page.getByText('Fixture save failed')).toHaveCount(0)
  await expect(page.getByText('Check the highlighted fields and try again.').first()).toBeVisible()
  await expect(page.getByPlaceholder('The quote')).toHaveValue('A quote that will fail')
  await page.screenshot({ path: 'test-results/quotes-save-error.png', fullPage: true })
})

test('a failed star toggle shows a callout', async ({ page }) => {
  await open(page, { patch: 404 })
  await page.getByRole('button', { name: 'favorite', exact: true }).first().click()
  await expect(page.getByText("Couldn't update the favourite")).toBeVisible()
  await expect(page.getByText('Fixture star failed')).toHaveCount(0)
})
