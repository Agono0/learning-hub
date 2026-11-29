import { expect, test, type Page } from '@playwright/test'

/** Fixture responses exercise actual UI, not a live index or AI provider. */
async function setup(page: Page) {
  const requests: URL[] = []
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/search?**', async (route) => {
    const url = new URL(route.request().url())
    requests.push(url)
    const q = url.searchParams.get('q'),
      kind = url.searchParams.get('kind') ?? 'all',
      offset = Number(url.searchParams.get('offset') ?? 0)
    if (q === 'error') return route.fulfill({ status: 503, json: { error: 'Fixture unavailable' } })
    if (q === 'slow') await new Promise((resolve) => setTimeout(resolve, 800))
    const hit = (id: number) => ({
      kind: kind === 'all' ? 'note' : kind,
      id,
      title: `Fixture ${q} ${kind} ${id}`,
      snippet: 'Fixture library text',
      href: kind === 'quote' ? '/quotes' : '/notes',
    })
    return route.fulfill({
      json: {
        ok: true,
        mode: 'fts5',
        hits: q === 'empty' ? [] : offset ? [hit(2), hit(3)] : [hit(1), hit(2)],
        scope: kind,
        hasMore: kind === 'quote' && offset === 0,
        nextOffset: kind === 'quote' && offset === 0 ? 24 : null,
        limitedOverview: kind === 'all',
      },
    })
  })
  await page.goto('/search')
  await expect(page.getByLabel('Search query', { exact: true })).toBeVisible({ timeout: 60000 })
  return requests
}
async function choose(page: Page, name: string) {
  // ChipPicker uses pressed buttons for a choose-one field.
  await page
    .getByRole('radiogroup', { name: 'Filter results by kind' })
    .getByRole('radio', { name, exact: true })
    .click()
}

test('kind retrieval reaches hidden surfaces and continuation deduplicates', async ({ page }) => {
  const requests = await setup(page)
  await page.getByLabel('Search query', { exact: true }).fill('biology')
  await expect(page.getByText('Capped overview:', { exact: false })).toBeVisible()
  await expect(page.getByRole('link', { name: /Fixture biology quote/ })).toHaveCount(0)
  await choose(page, 'Quotes')
  await expect(page.getByRole('link', { name: /Fixture biology quote/ })).toHaveCount(2)
  await page.getByRole('button', { name: 'Load more quotes' }).click()
  await expect(page.getByRole('link', { name: /Fixture biology quote/ })).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Load more quotes' })).toHaveCount(0)
  expect(
    requests.some(
      (url) => url.searchParams.get('kind') === 'quote' && url.searchParams.get('offset') === '24',
    ),
  ).toBe(true)
  await choose(page, 'Tasks')
  await expect(page.getByText('Task search shows up to 8', { exact: false })).toBeVisible()
  await expect(page.getByRole('link', { name: /Fixture biology quote/ })).toHaveCount(0)
})

test('late responses do not replace a new query, errors do not relabel old results', async ({
  page,
}) => {
  await setup(page)
  const input = page.getByLabel('Search query', { exact: true })
  await input.fill('slow')
  await page.waitForTimeout(300)
  await input.fill('fast')
  await expect(page.getByRole('link', { name: /Fixture fast/ })).toHaveCount(2)
  await page.waitForTimeout(900)
  await expect(page.getByRole('link', { name: /Fixture slow/ })).toHaveCount(0)
  await input.fill('error')
  await expect(page.getByText('Search failed', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Fixture fast/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Retry search' }).click()
  await expect(page.getByText('Search failed', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(page.getByText('Search your library', { exact: true })).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test(`fixture scoped search narrow ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme })
    await page.addInitScript((value) => localStorage.setItem('lh-theme', value), theme)
    await setup(page)
    await page.evaluate((value) => {
      document.documentElement.classList.toggle('dark', value === 'dark')
      document.documentElement.dataset.theme = 'atelier'
    }, theme)
    await page.getByLabel('Search query', { exact: true }).fill('biology')
    await choose(page, 'Quotes')
    await expect(page.getByRole('link', { name: /Fixture biology quote/ })).toHaveCount(2)
    const load = page.getByRole('button', { name: 'Load more quotes' })
    await load.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('link', { name: /Fixture biology quote/ })).toHaveCount(3)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1)
    await page.screenshot({
      path: `ui-screenshots/search-scoped-fixture-${theme}.png`,
      fullPage: true,
    })
  })
}
