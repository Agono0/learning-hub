import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
test('typed CSV preview, skipped report, commit, saved-view exports and reload', async ({
  page,
}) => {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Transfer browser workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Transfer collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Transfer collection', exact: true }),
  ).toBeVisible()
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('Score')
  await page.getByLabel('Property type', { exact: true }).selectOption('number')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await expect(page.getByText('Score (number)', { exact: true })).toBeVisible()
  await page
    .locator('summary')
    .filter({ hasText: /^Import and export$/ })
    .click()
  await page.getByLabel('CSV or TSV file', { exact: true }).setInputFiles({
    name: 'arabic.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('\uFEFFTitle,Score\r\nأمل,٤٢\r\nOther,wrong\r\n'),
  })
  await expect(page.getByLabel('Map source columns 2', { exact: true })).not.toHaveValue('')
  await page.getByRole('button', { name: 'Preview import', exact: true }).click()
  await expect(
    page.getByText('1 accepted, 1 invalid rows, 0 duplicate matches, 0 new options.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'أمل', exact: true })).not.toBeVisible()
  for (const dark of [false, true]) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate((d) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', d)
    }, dark)
    await page.screenshot({
      path: `ui-screenshots/database-transfer-${dark ? 'dark' : 'light'}.png`,
      fullPage: true,
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  const report = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download skipped rows report', exact: true }).click()
  expect(await readFile((await (await report).path())!, 'utf8')).toContain('bad_number')
  await page.getByRole('button', { name: 'Import reviewed rows', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Import complete', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'أمل', exact: true })).toBeVisible()
  const csv = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export saved view as CSV', exact: true }).click()
  const content = await readFile((await (await csv).path())!, 'utf8')
  expect(content).toContain('أمل,42')
  expect(content).not.toContain('wrong')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('link', { name: 'أمل', exact: true })).toBeVisible()
  // Simulate a prior Pages visit in another workspace. The database link must
  // carry the row's actual scope, not depend on Pages' previous selection.
  await page.evaluate(() => localStorage.setItem('pages-active-workspace', 'other-workspace'))
  const workspace = await page.getByLabel('Database workspace', { exact: true }).inputValue()
  await page.getByRole('link', { name: 'أمل', exact: true }).click()
  await expect(page.getByLabel('Workspace', { exact: true })).toHaveValue(workspace)
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('أمل')
})
