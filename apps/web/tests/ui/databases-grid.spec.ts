import { expect, test } from '@playwright/test'
import { activateCell } from './cell-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
/** DBS-228 range paste, fill and undo in the table, and import as a new database. */
test('range paste, fill handle, undo, and import as a new database', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Grid workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Grid collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Grid collection', exact: true })).toBeVisible()
  const wid = await page.getByLabel('Database workspace', { exact: true }).inputValue(),
    did = await page.getByLabel('Collection', { exact: true }).inputValue(),
    path = `/api/databases/${did}`,
    scope = `?workspaceId=${wid}`
  const added = await page.request.post(path + '/properties' + scope, {
    headers: SAME_ORIGIN,
    data: { action: 'add', name: 'Qty', type: 'number' },
  })
  const qty = (await added.json()).database.properties.find(
    (p: { name: string }) => p.name === 'Qty',
  ).id
  for (const title of ['A', 'B', 'C'])
    expect(
      (
        await page.request.post(path + '/rows' + scope, { headers: SAME_ORIGIN, data: { title } })
      ).ok(),
    ).toBe(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  const rows = page.getByTestId('database-table-viewport').locator('tr[data-row-id]')
  await expect(rows).toHaveCount(3)
  const qtyBox = (n: number) => rows.nth(n).locator(`td[data-property-id="${qty}"]`)
  const qtyCell = (n: number) => qtyBox(n).locator('input')
  // The cell's own button, by the label it carries: the active cell also holds the fill handle, so
  // asking the cell for "a button" would find two.
  const qtyText = (title: string) =>
    page.getByRole('button', { name: `Qty for ${title}`, exact: true })
  // A two-row paste from the first Qty cell: one value is read, one is not.
  // The cell has to be open for the paste to land in its editor (DBS-220 rule 4).
  await activateCell(qtyBox(0), 'Qty for A')
  await qtyCell(0).focus()
  await qtyCell(0).evaluate((el) => {
    const data = new DataTransfer()
    data.setData('text/plain', '7\nnope')
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }))
  })
  const status = page.getByTestId('grid-status')
  await expect(status).toContainText('Pasted 1 cells.')
  await expect(status).toContainText('1 cells could not be read and were left unchanged.')
  // Read the cells the way a user does: closed, showing text.
  await page.keyboard.press('Escape')
  await expect(qtyText('A')).toHaveText('7')
  await expect(qtyText('B')).toHaveText('')
  for (const [width, dark] of [
    [1280, false],
    [1280, true],
    [390, false],
    [390, true],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
    await status.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: `ui-screenshots/databases-grid-paste-${width}-${dark ? 'dark' : 'light'}.png`,
    })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
  await page.setViewportSize({ width: 1280, height: 844 })
  await page.evaluate(() => document.documentElement.classList.remove('dark'))
  await status.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(status).toContainText('Undone.')
  await expect(qtyText('A')).toHaveText('')
  // Fill: copy 7 down one row with the keyboard path of the fill handle.
  // Wait for the edit to be saved: the fill reads the saved value of the anchor cell.
  const saved = page.waitForResponse(
    (r) =>
      r.url().includes(`/api/databases/${did}/rows/`) && r.request().method() === 'PATCH' && r.ok(),
  )
  await activateCell(qtyBox(0), 'Qty for A')
  await qtyCell(0).fill('7')
  await qtyCell(0).press('Enter')
  await saved
  await expect(qtyText('A')).toHaveText('7')
  await activateCell(qtyBox(0), 'Qty for A')
  await page.getByTestId('fill-handle').focus()
  await page.keyboard.press('ArrowDown')
  await expect(status).toContainText('Filled 1 cells.')
  await expect(qtyText('B')).toHaveText('7')
  // Import the whole database JSON as a NEW database and land on it.
  const exported = await page.request.get(`${path}/export${scope}&format=json`)
  expect(exported.ok()).toBe(true)
  await page
    .locator('summary')
    .filter({ hasText: /^Import as a new database$/ })
    .click()
  await page.getByLabel('Choose file', { exact: true }).setInputFiles({
    name: 'grid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(await exported.body()),
  })
  await expect(page.getByText(/Created a database with 3 rows/)).toBeVisible()
  await expect(page.getByLabel('Collection', { exact: true }).locator('option')).toHaveCount(3)
  await expect(page.getByLabel('Collection', { exact: true })).not.toHaveValue(did)
})
