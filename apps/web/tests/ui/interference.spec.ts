import { expect, test } from '@playwright/test'

/**
 * Interference & Lookalikes browser coverage (spec 42.3, RPR-109): the audit is
 * requested once with a 90-day window, and the empty pair list renders the
 * empty state rather than an empty list.
 *
 * The call count is asserted as "at least one, every one with windowDays=90"
 * because `next dev` double-invokes effects in development.
 */

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

test('requests the audit with a 90-day window', async ({ page }) => {
  const calls: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/interference')) calls.push(request.url())
  })

  await page.goto('/interference')
  await expect(
    page.getByRole('heading', { name: 'Interference & Lookalikes', level: 1 }),
  ).toBeVisible({ timeout: 60_000 })

  await expect.poll(() => calls.length, { timeout: 30_000 }).toBeGreaterThan(0)
  for (const url of calls) expect(url).toContain('windowDays=90')
})

test('renders the empty state or a pair list, never a bare empty list', async ({ page }) => {
  await page.goto('/interference')
  await expect(
    page.getByRole('heading', { name: 'Interference & Lookalikes', level: 1 }),
  ).toBeVisible({ timeout: 60_000 })

  const empty = page.getByText('No lookalike pairs')
  const pairs = page.getByText(/Cards #\d+ and #\d+:/)
  await expect(empty.or(pairs).first()).toBeVisible({ timeout: 60_000 })
})
