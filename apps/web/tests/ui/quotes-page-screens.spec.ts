import { expect, test, type Page } from '@playwright/test'

/**
 * Rendered proof for the quotes page (QTS-603, spec folder 34): the daily hero
 * and the library in every state the page can be in, in light and dark, in
 * Arabic RTL, and with reduced motion requested. Each test writes
 * ui-screenshots/quotes-<state>-<light|dark>[-rtl|-reduced-motion].png.
 *
 * The API is stubbed per test, so the page itself is the real component.
 */

const quote = (id: number, text: string) => ({
  id,
  text,
  author: 'Fixture Author',
  context: 'Fixture context',
  tags: ['focus'],
  favorite: false,
  isUserAdded: false,
  language: 'en',
  hidden: false,
})

const DAILY_TEXT = 'Discipline is choosing what you want most over what you want now.'
const LIBRARY_TEXT = 'The obstacle is the way.'

const DAILY = { quote: quote(7, DAILY_TEXT), date: '2026-11-30', filtered: false }
const LIBRARY = [quote(11, LIBRARY_TEXT), quote(12, 'Slow is smooth, smooth is fast.')]

type Mode = 'populated' | 'empty' | 'error' | 'loading'

/** Stub the quotes API in one of its four states; every other shell call gets {}. */
async function open(page: Page, mode: Mode) {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/quotes**', async (route) => {
    const request = route.request()
    if (request.method() !== 'GET') return route.fulfill({ json: { ok: true } })
    if (mode === 'loading') await gate
    if (mode === 'error')
      return route.fulfill({ status: 500, json: { error: 'Fixture unavailable' } })
    const url = new URL(request.url())
    if (url.searchParams.get('mode') === 'daily')
      return route.fulfill({
        json: mode === 'empty' ? { quote: null, date: '2026-11-30', filtered: false } : DAILY,
      })
    return route.fulfill({ json: { quotes: mode === 'empty' ? [] : LIBRARY } })
  })
  await page.goto('/quotes')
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

test('populated: daily hero and library, light and dark', async ({ page }) => {
  await open(page, 'populated')
  await expect(page.getByText(DAILY_TEXT)).toBeVisible({ timeout: 30000 })
  await expect(page.getByText(LIBRARY_TEXT)).toBeVisible()
  await theme(page, 'light')
  await shot(page, 'quotes-populated-light')
  await theme(page, 'dark')
  await shot(page, 'quotes-populated-dark')
})

test('populated: Arabic RTL in both themes', async ({ page }) => {
  await open(page, 'populated')
  await expect(page.getByText(LIBRARY_TEXT)).toBeVisible({ timeout: 30000 })
  await rtl(page)
  await theme(page, 'light')
  await shot(page, 'quotes-populated-light-rtl')
  await theme(page, 'dark')
  await shot(page, 'quotes-populated-dark-rtl')
})

test('populated: reduced motion in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'populated')
  await expect(page.getByText(LIBRARY_TEXT)).toBeVisible({ timeout: 30000 })
  await theme(page, 'light')
  await shot(page, 'quotes-populated-light-reduced-motion')
  await theme(page, 'dark')
  await shot(page, 'quotes-populated-dark-reduced-motion')
})

test('empty: no daily quote and an empty library, light and dark', async ({ page }) => {
  await open(page, 'empty')
  await expect(page.getByText(/No quotes yet/)).toBeVisible({ timeout: 30000 })
  await theme(page, 'light')
  await shot(page, 'quotes-empty-light')
  await theme(page, 'dark')
  await shot(page, 'quotes-empty-dark')
})

test('error: the daily failure is an alert, never the empty-library text', async ({ page }) => {
  await open(page, 'error')
  await expect(
    page.locator('[role="alert"]').filter({ hasText: "Couldn't load today's quote" }),
  ).toBeVisible({ timeout: 30000 })
  await expect(page.getByText(/No quotes yet/)).toHaveCount(0)
  await theme(page, 'light')
  await shot(page, 'quotes-error-light')
  await theme(page, 'dark')
  await shot(page, 'quotes-error-dark')
})

test('loading: the hero waits, then the quote arrives', async ({ page }) => {
  const fixture = await open(page, 'loading')
  await expect(page.getByText(DAILY_TEXT)).toHaveCount(0)
  await expect(page.getByText(/No quotes yet/)).toHaveCount(0)
  await theme(page, 'light')
  await shot(page, 'quotes-loading-light')
  await theme(page, 'dark')
  await shot(page, 'quotes-loading-dark')
  fixture.release()
  await expect(page.getByText(DAILY_TEXT)).toBeVisible({ timeout: 30000 })
})
