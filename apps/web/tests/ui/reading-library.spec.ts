import { expect, test, type Page } from '@playwright/test'

const source = (id: number, title = `Fixture title ${id}`, kind = 'article') => ({
  id,
  title,
  kind,
  content: 'Fixture reading content',
  priority: 50,
  position: 25,
  status: 'queued',
})
async function setup(page: Page) {
  const requests: URL[] = [],
    mutations: string[] = []
  let failMore = false,
    failInitial = false
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/ai/transport', (route) => route.fulfill({ json: { configured: false } }))
  await page.route('**/api/cards?**', (route) => route.fulfill({ json: { cards: [] } }))
  await page.route('**/api/reading/highlights?**', (route) =>
    route.fulfill({ json: { resurface: [] } }),
  )
  await page.route('**/api/reading/exposure**', (route) =>
    route.fulfill({ json: { ok: true, words: [] } }),
  )
  await page.route(/\/api\/reading\/\d+$/, (route) => {
    const id = Number(new URL(route.request().url()).pathname.split('/').at(-1))
    if (route.request().method() !== 'GET') mutations.push(route.request().method())
    return route.fulfill({
      json: {
        source: source(id),
        fragment: { text: 'Fixture reading content', nextPosition: 50, done: false, words: 3 },
        highlights: [],
      },
    })
  })
  await page.route('**/api/reading?**', async (route) => {
    const url = new URL(route.request().url())
    requests.push(url)
    const q = url.searchParams.get('q') ?? '',
      kind = url.searchParams.get('kind') ?? 'all',
      status = url.searchParams.get('status') ?? 'all',
      offset = Number(url.searchParams.get('offset'))
    if (q === 'slow') await new Promise((resolve) => setTimeout(resolve, 800))
    if (failInitial || (offset && failMore))
      return route.fulfill({ status: 503, json: { error: 'Fixture unavailable' } })
    const rows =
      q === 'missing' || status === 'done'
        ? []
        : q || kind !== 'all'
          ? [source(9, `Fixture ${q || kind}`, kind === 'all' ? 'article' : kind)]
          : offset
            ? [source(2), source(3)]
            : [source(1), source(2)]
    return route.fulfill({
      json: {
        sources: rows,
        hasMore: !q && kind === 'all' && status === 'all' && offset === 0,
        nextOffset: !offset && !q && kind === 'all' && status === 'all' ? 24 : null,
      },
    })
  })
  const hydrated = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/reading',
  )
  await page.goto('/reading')
  await hydrated
  await expect(page.getByLabel('Search titles only')).toBeVisible({ timeout: 30000 })
  return {
    requests,
    mutations,
    failMore: (value: boolean) => {
      failMore = value
    },
    failInitial: (value: boolean) => {
      failInitial = value
    },
  }
}

test('title/kind/status scopes reset pages and do not change active source', async ({ page }) => {
  const fixture = await setup(page)
  await page.getByRole('button', { name: /Fixture title 1/ }).click()
  await expect(page.getByRole('heading', { name: 'Fixture title 1' })).toBeVisible()
  await page.getByLabel('Source kind', { exact: true }).selectOption('pdf')
  await expect(page.getByRole('button', { name: /Fixture pdf/ })).toBeVisible()
  await expect(
    page.getByText('Selected source is outside the loaded results.', { exact: false }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fixture title 1' })).toBeVisible()
  await page.getByLabel('Search titles only').fill('literal%_')
  await expect(page.getByRole('button', { name: /Fixture literal%_/ })).toBeVisible()
  await page.getByLabel('Reading status', { exact: true }).selectOption('done')
  await expect(page.getByText('No matching source titles or filters.')).toBeVisible()
  expect(
    fixture.requests.some(
      (url) => url.searchParams.get('q') === 'literal%_' && url.searchParams.get('kind') === 'pdf',
    ),
  ).toBe(true)
  expect(fixture.mutations).toEqual([])
})

test('continuation deduplicates and retries the same failed next page', async ({ page }) => {
  const fixture = await setup(page)
  fixture.failMore(true)
  await page.getByRole('button', { name: 'Load more sources', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Retry next page', exact: true })).toBeVisible({
    timeout: 15000,
  })
  await expect(page.getByRole('button', { name: /Fixture title 1/ })).toBeVisible()
  fixture.failMore(false)
  await page.getByRole('button', { name: 'Retry next page', exact: true }).click()
  await expect(page.getByText('3 sources loaded')).toBeVisible()
  await expect(page.getByRole('button', { name: /Fixture title 2/ })).toHaveCount(1)
  await expect(page.getByText('End of matching sources.')).toBeVisible()
  expect(
    fixture.requests.filter((url) => url.searchParams.get('offset') === '24').length,
  ).toBeGreaterThanOrEqual(2)
})

test('late title responses cannot replace a newer scope and refresh restarts paging', async ({
  page,
}) => {
  await setup(page)
  const search = page.getByLabel('Search titles only')
  await search.fill('slow')
  await page.waitForTimeout(350)
  await search.fill('fast')
  await expect(page.getByRole('button', { name: /Fixture fast/ })).toBeVisible()
  await page.waitForTimeout(900)
  await expect(page.getByRole('button', { name: /Fixture slow/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear filters', exact: true }).first().click()
  await expect(page.getByRole('button', { name: 'Load more sources', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Load more sources', exact: true }).click()
  await expect(page.getByText('3 sources loaded')).toBeVisible()
  await page.getByRole('button', { name: 'Refresh from start', exact: true }).click()
  await expect(page.getByText('2 sources loaded, more available')).toBeVisible()
})

test('initial scope failure has explicit retry without implying an empty library', async ({
  page,
}) => {
  const fixture = await setup(page)
  fixture.failInitial(true)
  await page.getByLabel('Search titles only').fill('failure')
  await expect(page.getByRole('button', { name: 'Retry library', exact: true })).toBeVisible({
    timeout: 15000,
  })
  await expect(page.getByText('Your Reading library is empty. Add a source to begin.')).toHaveCount(
    0,
  )
  fixture.failInitial(false)
  await page.getByRole('button', { name: 'Retry library', exact: true }).click()
  await expect(page.getByRole('button', { name: /Fixture failure/ })).toBeVisible()
})

for (const theme of ['light', 'dark']) {
  test(`narrow ${theme} library filters and loaded count are readable`, async ({ page }) => {
    await setup(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(
      (value) => document.documentElement.classList.toggle('dark', value === 'dark'),
      theme,
    )
    await page.getByLabel('Source kind', { exact: true }).selectOption('pdf')
    await expect(page.getByRole('button', { name: /Fixture pdf/ })).toBeVisible()
    await page.getByLabel('Search titles only').scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    await page.screenshot({ path: `ui-screenshots/reading-library-${theme}.png` })
  })
}

test('desktop library and active reading panel remain separate', async ({ page }) => {
  await setup(page)
  await page.setViewportSize({ width: 1280, height: 960 })
  await page.getByRole('button', { name: /Fixture title 1/ }).click()
  await expect(page.getByRole('heading', { name: 'Fixture title 1' })).toBeVisible()
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'ui-screenshots/reading-library-desktop.png' })
})
