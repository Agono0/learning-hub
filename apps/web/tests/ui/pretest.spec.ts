import { expect, test } from '@playwright/test'

/**
 * Pretest Lab browser coverage (spec 42.2, RPR-105): the page renders exactly
 * one of its states — the lab over real candidates, the empty state when there
 * are none, or the danger callout when the fetch fails — and never a blank panel.
 */

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

test('renders the lab or the empty state, with the protocol footer when it renders the lab', async ({
  page,
}) => {
  await page.goto('/pretest')
  await expect(page.getByRole('heading', { name: 'Pretest Lab', level: 1 })).toBeVisible({
    timeout: 60_000,
  })

  const empty = page.getByText('No young cards to pretest yet')
  const protocol = page.getByText(/^Protocol:/)
  await expect(empty.or(protocol).first()).toBeVisible({ timeout: 60_000 })

  await expect(page.getByText('Could not load pretest candidates')).toHaveCount(0)
})

test('a failed fetch renders the danger callout instead of the lab', async ({ page }) => {
  await page.route('**/api/cognitive/pretesting*', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' }),
  )
  await page.goto('/pretest')

  await expect(page.getByText('Could not load pretest candidates')).toBeVisible({
    timeout: 60_000,
  })
  await expect(page.getByText(/^Protocol:/)).toHaveCount(0)
})
