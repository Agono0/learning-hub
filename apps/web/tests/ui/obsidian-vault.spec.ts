import { expect, test } from '@playwright/test'
import { strToU8, zipSync } from 'fflate'
/** PR D: vault zip import with [[links]], an attachment embed on the page, and a canvas. */
// 1x1 transparent PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)
/** Built here, not committed: the repo ignores *.zip. */
const vaultZip = () =>
  Buffer.from(
    zipSync({
      'Home.md': strToU8(
        '---\ntags: [demo]\n---\n# Home\n\nSee [[Ideas]].\n\n![[attachments/pic.png]]\n',
      ),
      'Ideas.md': strToU8('# Ideas\n\nBack to [[Home]].\n'),
      'attachments/pic.png': new Uint8Array(PNG),
      'Map.canvas': strToU8(
        JSON.stringify({
          nodes: [
            { id: 'a', type: 'file', file: 'Home.md', x: 0, y: 0, width: 300, height: 200 },
            { id: 'b', type: 'text', text: 'Hello', x: 400, y: 0, width: 250, height: 80 },
          ],
          edges: [{ id: 'e', fromNode: 'a', toNode: 'b' }],
        }),
      ),
    }),
  )
test('imports a vault, shows the embed, and opens the canvas', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/p', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Vault workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Workspace', { exact: true })).not.toHaveValue('')
  const panel = page.getByTestId('vault-panel')
  await panel.locator('summary').click()
  await panel
    .getByLabel('Import vault (.zip)', { exact: true })
    .setInputFiles({ name: 'vault.zip', mimeType: 'application/zip', buffer: vaultZip() })
  await expect(panel.getByTestId('vault-preview')).toContainText('2 pages, 1 files, 1 canvases')
  for (const [width, dark] of [
    [1280, false],
    [1280, true],
    [390, false],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
    await panel.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: `ui-screenshots/vault-import-${width}-${dark ? 'dark' : 'light'}.png`,
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await panel.getByRole('button', { name: 'Import 2 pages', exact: true }).click()
  await expect(panel).toContainText('Imported 2 pages, 1 files, 1 canvases.')
  await page.getByRole('button', { name: 'Home', exact: true }).first().click()
  await expect(page.getByTestId('attachment-strip').locator('img')).toBeVisible()
  // Export options: flat layout with Markdown links downloads a zip.
  await panel.getByLabel('Export layout', { exact: true }).selectOption('flat')
  await panel.getByLabel('Link style', { exact: true }).selectOption('markdown')
  const download = page.waitForEvent('download')
  await panel.getByRole('button', { name: 'Download vault (.zip)', exact: true }).click()
  expect((await download).suggestedFilename()).toMatch(/\.zip$/)
  await page.screenshot({ path: 'ui-screenshots/vault-embed-390-light.png' })
  const printHref = await panel
    .getByRole('link', { name: 'Print view', exact: true })
    .getAttribute('href')
  await panel.getByRole('link', { name: 'Canvases', exact: true }).click()
  await page.getByLabel('Open canvas', { exact: true }).selectOption({ label: 'Map' })
  await expect(page.getByTestId('card-page')).toBeVisible()
  await expect(page.getByTestId('card-text')).toBeVisible()
  // Canvas polish: copy the text card, color the copy, and zoom out and back to fit.
  await page.getByTestId('card-text').first().focus()
  await page.getByRole('button', { name: 'Duplicate card', exact: true }).click()
  await expect(page.getByTestId('card-text')).toHaveCount(2)
  await page.getByRole('button', { name: 'Green', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Green', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Zoom out', exact: true }).click()
  await expect(page.getByTestId('canvas-zoom')).toHaveText('Zoom 80%')
  await page.getByRole('button', { name: 'Fit to view', exact: true }).click()
  await page.screenshot({ path: 'ui-screenshots/vault-canvas-390-light.png' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.evaluate(() => document.documentElement.classList.add('dark'))
  await page.screenshot({ path: 'ui-screenshots/vault-canvas-1280-dark.png' })
  // Print view: pick the first page, include sub-pages, and see a sheet.
  await page.goto(printHref!)
  await page.getByLabel('Page to print', { exact: true }).selectOption({ index: 1 })
  await expect(page.getByTestId('print-sheet').first()).toBeVisible()
  await page.getByLabel('Include the sub-pages', { exact: true }).check()
  await expect(
    page.getByRole('button', { name: 'Print or save as PDF', exact: true }),
  ).toBeEnabled()
})
