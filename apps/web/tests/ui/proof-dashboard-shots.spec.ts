/**
 * Proof frame for fix/navtracker-hook-out-of-effect. Temporary: deleted before the PR is opened.
 *
 * The smoke spec asserts the Today heading, which is enough to prove the page rendered, but a green
 * line is not a frame. This takes one, at phone width and at desktop width, and fails if the error
 * boundary is anywhere in the document.
 */
import path from 'node:path'
import { test, expect } from '@playwright/test'

const BOUNDARY = 'Something unexpected happened'

for (const [name, width, height] of [
  ['phone', 360, 800],
  ['desktop', 1280, 900],
] as const) {
  test(`proof: the dashboard renders at ${width} (${name})`, async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Today', level: 1 })).toBeVisible({
      timeout: 45_000,
    })
    await expect(page.locator('body')).not.toContainText(BOUNDARY)
    await page.screenshot({
      path: path.join('ui-screenshots', `proof-dashboard-${width}.png`),
      fullPage: true,
    })
  })
}
