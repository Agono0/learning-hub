import { expect, test } from '@playwright/test'
import { join } from 'node:path'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
/** DBS-309: an .xlsx file (1904 date system, two sheets) goes through the normal import steps. */
test('imports an Excel sheet with typed dates and a sheet picker', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Excel workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Excel collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Excel collection', exact: true })).toBeVisible()
  const wid = await page.getByLabel('Database workspace', { exact: true }).inputValue(),
    did = await page.getByLabel('Collection', { exact: true }).inputValue()
  expect(
    (
      await page.request.post(`/api/databases/${did}/properties?workspaceId=${wid}`, {
        headers: SAME_ORIGIN,
        data: { action: 'add', name: 'Due', type: 'date' },
      })
    ).ok(),
  ).toBe(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page
    .locator('summary')
    .filter({ hasText: /^Import and export$/ })
    .click()
  await page
    .getByLabel('Excel file (.xlsx)', { exact: true })
    .setInputFiles(join(__dirname, 'fixtures', 'books.xlsx'))
  await expect(page.getByLabel('Map source columns 2', { exact: true })).not.toHaveValue('')
  await page.getByRole('button', { name: 'Preview import', exact: true }).click()
  await expect(
    page.getByText('1 accepted, 0 invalid rows, 0 duplicate matches, 0 new options.', {
      exact: true,
    }),
  ).toBeVisible()
  for (const [width, dark] of [
    [1280, false],
    [390, true],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
    await page.screenshot({
      path: `ui-screenshots/databases-xlsx-${width}-${dark ? 'dark' : 'light'}.png`,
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.getByLabel('Sheet', { exact: true }).selectOption({ label: 'Other' })
  await expect(page.getByLabel('Map source columns 1', { exact: true })).not.toHaveValue('')
  await page.getByRole('button', { name: 'Preview import', exact: true }).click()
  await page.getByRole('button', { name: 'Import reviewed rows', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Import complete', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Second', exact: true })).toBeVisible()
})
