import { expect, test } from '@playwright/test'
test('typed collection rows, views and row pages persist across reload', async ({ page }) => {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Database browser workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('قراءة / Reading'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'قراءة / Reading', exact: true })).toBeVisible()
  page.once('dialog', (d) => d.accept('Book one'))
  await page.getByRole('button', { name: 'New row', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Book one', exact: true })).toBeVisible()
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('Score')
  await page.getByLabel('Property type', { exact: true }).selectOption('number')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await page.getByLabel('Score for Book one', { exact: true }).fill('42')
  const saved = page.waitForResponse(
    (r) => r.url().includes('/rows/') && r.request().method() === 'PATCH' && r.ok(),
  )
  await page.getByLabel('Score for Book one', { exact: true }).press('Enter')
  await saved
  await expect(page.getByLabel('Score for Book one', { exact: true })).toHaveValue('42')
  await page.getByRole('button', { name: 'Duplicate view', exact: true }).click()
  await expect(page.getByRole('tab', { name: 'Table copy', exact: true })).toBeVisible()
  await page.getByLabel('View layout', { exact: true }).selectOption('board')
  await expect(page.getByLabel('Database board', { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Table copy', exact: true }).click()
  await expect(page.getByLabel('View layout', { exact: true })).toHaveValue('table')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'قراءة / Reading', exact: true })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Table copy', exact: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Table copy', exact: true }).click()
  await expect(page.getByLabel('Score for Book one', { exact: true })).toHaveValue('42')
  for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate((dark) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', dark)
    }, theme === 'dark')
    await page.screenshot({ path: `ui-screenshots/databases-table-${theme}.png`, fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.getByRole('link', { name: 'Book one', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Book one')
})
