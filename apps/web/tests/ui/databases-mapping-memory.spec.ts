import { expect, test } from '@playwright/test'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
/** DBS-312: a manual mapping is remembered, reapplied, and not applied once it goes stale. */
test('remembers a mapping, then flags it stale after the property is trashed', async ({ page }) => {
  test.setTimeout(150000)
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Memory workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Memory collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Memory collection', exact: true })).toBeVisible()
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
  await page.reload({ waitUntil: 'domcontentloaded' })
  const open = () =>
    page
      .locator('summary')
      .filter({ hasText: /^Import and export$/ })
      .click()
  const upload = (text: string) =>
    page
      .getByLabel('CSV or TSV file', { exact: true })
      .setInputFiles({ name: 'books.csv', mimeType: 'text/csv', buffer: Buffer.from(text) })
  await open()
  await upload('Title,Count\nA,1\n')
  // "Count" does not match "Qty" by name, so this mapping is chosen by hand.
  await page
    .getByLabel('Map source columns 2', { exact: true })
    .selectOption({ label: 'Qty (number)' })
  await page.getByRole('button', { name: 'Preview import', exact: true }).click()
  await page.getByRole('button', { name: 'Import reviewed rows', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Import complete', exact: true })).toBeVisible()
  // Same columns again: the mapping comes back without touching the selects.
  await upload('Title,Count\nB,2\n')
  await expect(page.getByTestId('mapping-remembered')).toBeVisible()
  await expect(page.getByLabel('Map source columns 2', { exact: true })).toHaveValue(qty)
  await page.getByTestId('mapping-list').scrollIntoViewIfNeeded()
  // Trash the property: the next import must not reuse the mapping.
  expect(
    (
      await page.request.post(path + '/properties' + scope, {
        headers: SAME_ORIGIN,
        data: { action: 'trash', id: qty },
      })
    ).ok(),
  ).toBe(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await open()
  await upload('Title,Count\nC,3\n')
  await expect(page.getByTestId('mapping-stale')).toBeVisible()
  await expect(page.getByLabel('Map source columns 2', { exact: true })).toHaveValue('')
  for (const [width, dark] of [
    [1280, false],
    [390, true],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
    await page.getByTestId('mapping-stale').scrollIntoViewIfNeeded()
    await page.screenshot({
      path: `ui-screenshots/databases-mapping-memory-${width}-${dark ? 'dark' : 'light'}.png`,
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
