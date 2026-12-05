import { expect, test } from '@playwright/test'

// The public form page sits outside the app shell and must say plainly when a
// link is wrong, without a sign-in wall or app chrome.
test('a bad public form link shows the unavailable message', async ({ page }) => {
  await page.goto('/f?l=does-not-exist', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('This form is not available', { exact: false })).toBeVisible()
})

// The owner page loads inside the shell and offers the builder heading.
test('the forms owner page loads', async ({ page }) => {
  await page.goto('/forms', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'Forms', exact: true })).toBeVisible()
})
