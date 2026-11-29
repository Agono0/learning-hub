import { expect, test, type Page } from '@playwright/test'
const entry = (id: number, date: string) => ({
  id,
  date,
  mood: id === 1 ? null : 4,
  smallWins: `Saved win ${id}`,
  gratitude: `Saved gratitude ${id}`,
  worryDump: `Private worry fixture ${id}`,
  aiInsight: 'Never show AI insight',
})
async function setup(page: Page) {
  const writes: string[] = [],
    ranges: URL[] = []
  let failure = false,
    delayed: string | null = null
  await page.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'))
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  // This read-only journal fixture must not dispatch reminders from the seeded
  // shared database when the app-wide scheduler runs during retry coverage.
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
  await page.route('**/api/journal?**', async (route) => {
    const url = new URL(route.request().url())
    ranges.push(url)
    const from = url.searchParams.get('from') ?? ''
    if (delayed === from.slice(0, 7)) await new Promise((resolve) => setTimeout(resolve, 800))
    if (failure) return route.fulfill({ status: 503, json: { error: 'Fixture unavailable' } })
    const rows =
      from === '2026-11-01'
        ? [entry(1, '2026-11-03'), entry(2, '2026-11-04')]
        : from === '2026-10-01'
          ? [entry(3, '2026-10-05')]
          : []
    return route.fulfill({ json: { entries: rows } })
  })
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/api/') && request.method() !== 'GET')
      writes.push(`${request.method()} ${path}`)
  })
  await page.goto('/journal')
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await expect(page.getByText('2 recorded entries in 2026-11.')).toBeVisible({ timeout: 30000 })
  return {
    writes,
    ranges,
    failure: (value: boolean) => {
      failure = value
    },
    delay: (value: string | null) => {
      delayed = value
    },
  }
}

test('month history reads saved reflections, hides worry and never mutates', async ({ page }) => {
  const fixture = await setup(page)
  await page.getByRole('button', { name: /2026-11-03/ }).click()
  await expect(page.getByRole('article', { name: 'Saved reflection 2026-11-03' })).toContainText(
    'Mood: Not recorded',
  )
  await expect(page.getByText('Private worry fixture 1', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Reveal worry text', exact: true }).click()
  await expect(page.getByText('Private worry fixture 1', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /2026-11-04/ }).click()
  await expect(page.getByText('Private worry fixture 1', { exact: true })).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Reveal worry text', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByText('Never show AI insight')).toHaveCount(0)
  expect(fixture.writes).toEqual([])
  expect(
    fixture.ranges.some(
      (url) =>
        url.searchParams.get('from') === '2026-11-01' &&
        url.searchParams.get('to') === '2026-11-30',
    ),
  ).toBe(true)
})

test('loaded-month search, empty month and failure retry are distinct', async ({ page }) => {
  const fixture = await setup(page)
  await page.getByLabel('Search loaded month reflections').fill('missing')
  await expect(page.getByText('No matching reflections in the loaded month.')).toBeVisible()
  await page.getByLabel('Search loaded month reflections').fill('worry fixture 1')
  await expect(page.getByRole('button', { name: /2026-11-03/ })).toHaveCount(1)
  await expect(page.getByRole('button', { name: /2026-11-04/ })).toHaveCount(0)
  await page.getByLabel('History month').fill('2026-09')
  await expect(page.getByText('No saved entries in this month.')).toBeVisible()
  fixture.failure(true)
  await page.getByLabel('History month').fill('2026-08')
  await expect(page.getByRole('button', { name: 'Retry history', exact: true })).toBeVisible({
    timeout: 15000,
  })
  fixture.failure(false)
  await page.getByRole('button', { name: 'Retry history', exact: true }).click()
  await expect(page.getByText('No saved entries in this month.')).toBeVisible()
  expect(fixture.writes).toEqual([])
})

test('late month response cannot replace current month, future navigation is disabled', async ({
  page,
}) => {
  const fixture = await setup(page)
  fixture.delay('2026-10')
  await page.getByRole('button', { name: 'Previous month', exact: true }).click()
  await page.getByRole('button', { name: 'Current month', exact: true }).click()
  await page.waitForTimeout(1000)
  await expect(page.getByLabel('History month')).toHaveValue('2026-11')
  await expect(page.getByText('2 recorded entries in 2026-11.')).toBeVisible()
  await expect(page.getByRole('button', { name: /2026-10-05/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Next month', exact: true })).toBeDisabled()
  expect(fixture.writes).toEqual([])
})

test('history preserves today unsaved text and resets worry reveal on remount', async ({
  page,
}) => {
  const fixture = await setup(page)
  await page.getByRole('button', { name: 'Daily Entry', exact: true }).click()
  const wins = page.getByPlaceholder('Small wins — even tiny ones, especially tiny ones')
  await wins.fill('Today unsaved fixture')
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await page.getByRole('button', { name: /2026-11-03/ }).click()
  await page.getByRole('button', { name: 'Reveal worry text', exact: true }).click()
  await page.getByRole('button', { name: 'Daily Entry', exact: true }).click()
  await expect(wins).toHaveValue('Today unsaved fixture')
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await page.getByRole('button', { name: /2026-11-03/ }).click()
  await expect(
    page.getByRole('button', { name: 'Reveal worry text', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false')
  expect(fixture.writes).toEqual([])
})

for (const theme of ['light', 'dark']) {
  test(`narrow ${theme} history and selected day are readable`, async ({ page }) => {
    await setup(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(
      (value) => document.documentElement.classList.toggle('dark', value === 'dark'),
      theme,
    )
    await page.getByRole('button', { name: /2026-11-03/ }).click()
    await page
      .getByRole('heading', { name: 'Saved reflection: 2026-11-03' })
      .scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    await page.screenshot({ path: `ui-screenshots/journal-history-${theme}.png` })
    await page
      .getByRole('article', { name: 'Saved reflection 2026-11-03' })
      .evaluate((element) => element.scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(400)
    await page.screenshot({ path: `ui-screenshots/journal-history-entry-${theme}.png` })
  })
}
test('desktop month controls and reflections stay separate', async ({ page }) => {
  await setup(page)
  await page.setViewportSize({ width: 1280, height: 960 })
  await page.getByRole('button', { name: /2026-11-03/ }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'ui-screenshots/journal-history-desktop.png' })
})
