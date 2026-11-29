import { expect, test } from '@playwright/test'
import { join } from 'node:path'
/** DBS-307: a Notion export zip becomes rows, with ids stripped from titles. */
test('imports a Notion export zip as rows', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Notion workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Notion collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Notion collection', exact: true })).toBeVisible()
  await page
    .locator('summary')
    .filter({ hasText: /^Import and export$/ })
    .click()
  const panel = page.getByTestId('markdown-import')
  await panel.locator('summary').click()
  await panel
    .getByLabel('Notion export (.zip)', { exact: true })
    .setInputFiles(join(__dirname, 'fixtures', 'notion.zip'))
  await expect(panel).toContainText('2 rows will be created.')
  await expect(panel).toContainText('Not imported: 1 CSV files')
  for (const [width, dark] of [
    [1280, false],
    [390, true],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
    await panel.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: `ui-screenshots/databases-notion-${width}-${dark ? 'dark' : 'light'}.png`,
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await panel.getByRole('button', { name: 'Import 2 rows', exact: true }).click()
  await expect(panel).toContainText('Imported 2 rows.')
  await expect(page.getByRole('link', { name: 'Write plan', exact: true })).toBeVisible()
})
