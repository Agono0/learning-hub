import { expect, test } from '@playwright/test'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
test('table bounds draft persistence fixed window pins and RTL', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Table workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Table collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Table collection', exact: true })).toBeVisible()
  const wid = await page.getByLabel('Database workspace', { exact: true }).inputValue(),
    did = await page.getByLabel('Collection', { exact: true }).inputValue(),
    path = `/api/databases/${did}`,
    scope = `?workspaceId=${wid}`
  const response = await page.request.post(path + '/properties' + scope, {
    headers: SAME_ORIGIN,
    data: { action: 'add', name: 'Notes', type: 'text' },
  })
  expect(response.ok()).toBe(true)
  const saved = (await response.json()).database,
    prop = saved.properties.find((p: { name: string }) => p.name === 'Notes').id
  for (let i = 0; i < 35; i++)
    expect(
      (
        await page.request.post(path + '/rows' + scope, {
          headers: SAME_ORIGIN,
          data: { title: `Row ${i} / صف`, values: { [prop]: 'Long content '.repeat(40) } },
        })
      ).ok(),
    ).toBe(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page
    .locator('summary')
    .filter({ hasText: /^View settings$/ })
    .click()
  for (const [kind, height] of [
    ['compact', 112],
    ['default', 160],
  ] as const) {
    await page.getByLabel('Row height', { exact: true }).selectOption(kind)
    expect(
      await page
        .getByTestId('database-table-viewport')
        .locator('tr[data-row-id]')
        .first()
        .evaluate((e) => Math.round(e.getBoundingClientRect().height)),
    ).toBe(height)
  }
  await page.getByLabel('Width for Title', { exact: true }).fill('300')
  await page.getByLabel('Pin Notes', { exact: true }).check()
  await page.getByLabel('Wrap cell text (tall rows)', { exact: true }).check()
  await expect(page.getByLabel('Row height', { exact: true })).toHaveValue('tall')
  await expect(page.getByLabel('Row height', { exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Save view', exact: true }).click()
  await expect(page.getByText('Unsaved view changes', { exact: true })).not.toBeVisible()
  const viewport = page.getByTestId('database-table-viewport')
  await expect(viewport.locator('tr[data-row-id]')).toHaveCount(10)
  await expect
    .poll(
      async () =>
        await viewport
          .locator('tr[data-row-id]')
          .first()
          .evaluate((e) => Math.round(e.getBoundingClientRect().height)),
    )
    .toBe(224)
  await viewport.evaluate((e) => (e.scrollTop = 224 * 20))
  await expect(viewport.getByRole('link', { name: 'Row 20 / صف', exact: true })).toBeVisible()
  await expect(viewport.locator('tr[data-row-id]')).toHaveCount(10)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page
    .locator('summary')
    .filter({ hasText: /^View settings$/ })
    .click()
  await expect(page.getByLabel('Width for Title', { exact: true })).toHaveValue('300')
  await expect(page.getByLabel('Pin Notes', { exact: true })).toBeChecked()
  await page
    .locator('summary')
    .filter({ hasText: /^View settings$/ })
    .click()
  for (const width of [1280, 390])
    for (const dir of ['ltr', 'rtl'])
      for (const dark of [false, true]) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate(
          ({ dir, dark }) => {
            document.documentElement.dir = dir
            document.documentElement.classList.toggle('dark', dark)
          },
          { dir, dark },
        )
        await viewport.evaluate((e) => {
          e.scrollTop = 0
          e.scrollLeft = 0
        })
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        ).toBe(true)
        if (width === 1280) {
          const pins = viewport.locator('thead th').filter({ has: page.locator('bdi') })
          expect(await pins.nth(0).evaluate((e) => getComputedStyle(e).position)).toBe('sticky')
          expect(await pins.nth(1).evaluate((e) => getComputedStyle(e).insetInlineStart)).toBe(
            '300px',
          )
        }
        await page.screenshot({
          path: test.info().outputPath(`table-${width}-${dir}-${dark ? 'dark' : 'light'}.png`),
          fullPage: true,
        })
      }
})
