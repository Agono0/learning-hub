import { expect, test } from '@playwright/test'

/**
 * Join-link page coverage. A real preview needs a reachable host, and the
 * handler refuses loopback destinations, so these tests cover the two states a
 * learner can hit before anything is written: an incomplete link and a host
 * that will not open a channel.
 */

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

test('an incomplete join link says what is missing', async ({ page }) => {
  await page.goto('/shared/join')
  await expect(page.getByRole('heading', { name: 'Join a shared channel', level: 1 })).toBeVisible({
    timeout: 60_000,
  })
  await expect(page.getByText('This link is incomplete')).toBeVisible()
})

test('a host that will not open a channel shows a retry, not a join button', async ({ page }) => {
  await page.goto('/shared/join?c=nav-join-test&h=https://hub.invalid')
  await expect(page.getByText('This link did not open a channel')).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Join this channel' })).toHaveCount(0)
})
