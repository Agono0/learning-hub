import { expect, test } from '@playwright/test'
/** DBS-306: import Markdown files as rows, preview first, then undo. */
test('imports Markdown files as rows and undoes the import', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Markdown workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Markdown collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Markdown collection', exact: true }),
  ).toBeVisible()
  await page
    .locator('summary')
    .filter({ hasText: /^Import and export$/ })
    .click()
  const panel = page.getByTestId('markdown-import')
  await panel.locator('summary').click()
  await panel.getByLabel('Markdown files', { exact: true }).setInputFiles([
    { name: 'one.md', mimeType: 'text/markdown', buffer: Buffer.from('---\nmood: ok\n---\nHello') },
    { name: 'two.md', mimeType: 'text/markdown', buffer: Buffer.from('# Two') },
  ])
  await expect(panel).toContainText('2 rows will be created.')
  await expect(panel).toContainText('A Frontmatter property will be added')
  await page.screenshot({ path: 'ui-screenshots/databases-markdown-preview-light.png' })
  await panel.getByRole('button', { name: 'Import 2 rows', exact: true }).click()
  await expect(panel).toContainText('Imported 2 rows.')
  for (const [width, dark] of [
    [1280, true],
    [390, false],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
    await page.screenshot({
      path: `ui-screenshots/databases-markdown-${width}-${dark ? 'dark' : 'light'}.png`,
    })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
  await panel.getByRole('button', { name: 'Undo this import', exact: true }).click()
  await expect(panel).toContainText('Import undone.')
})
