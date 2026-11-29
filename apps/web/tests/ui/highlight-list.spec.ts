import { expect, test } from '@playwright/test'

// Needs the web server and a database; not run locally for this change (CI only).
test('the highlights page shows filters, bulk actions and export links', async ({ page }) => {
  await page.goto('/reading/highlights')
  await expect(page.getByRole('heading', { name: 'Highlights', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Select all', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'CSV', exact: true })).toBeVisible()
  await expect(page.getByLabel('Search highlights', { exact: true })).toBeVisible()
})
