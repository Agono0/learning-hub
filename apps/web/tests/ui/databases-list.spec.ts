import { expect, test } from '@playwright/test'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
test('list drafts groups unique selection editing persistence and narrow RTL', async ({ page }) => {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('List workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('List collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'List collection', exact: true })).toBeVisible()
  const wid = await page.getByLabel('Database workspace', { exact: true }).inputValue(),
    did = await page.getByLabel('Collection', { exact: true }).inputValue(),
    path = `/api/databases/${did}`,
    scope = `?workspaceId=${wid}`
  let saved = (await (await page.request.get(path + scope)).json()).database
  const response = await page.request.post(path + '/properties' + scope, {
    headers: SAME_ORIGIN,
    data: {
      action: 'add',
      name: 'Tags',
      type: 'multi_select',
      config: {
        options: [
          { id: '00000000000000000000000011', label: 'Alpha', color: 'blue' },
          { id: '00000000000000000000000012', label: 'Beta', color: 'green' },
        ],
      },
    },
  })
  expect(response.ok()).toBe(true)
  saved = (await response.json()).database
  const prop = saved.properties.find((p: { name: string }) => p.name === 'Tags').id
  for (const row of [
    {
      title: 'مشروع طويل / Shared row',
      values: { [prop]: ['00000000000000000000000011', '00000000000000000000000012'] },
    },
    { title: 'No group / بلا مجموعة', values: {} },
  ])
    expect(
      (await page.request.post(path + '/rows' + scope, { headers: SAME_ORIGIN, data: row })).ok(),
    ).toBe(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByLabel('View layout', { exact: true }).selectOption('list')
  await expect(page.getByRole('region', { name: 'List', exact: true })).toBeVisible()
  await page
    .locator('summary')
    .filter({ hasText: /^View settings$/ })
    .click()
  await page.getByLabel('Density', { exact: true }).selectOption('compact')
  await page
    .locator('select')
    .filter({ has: page.locator('option[value="' + prop + '"]') })
    .last()
    .selectOption(prop)
  await expect(
    page.getByText(
      'Rows with multiple group values appear in each group. Bulk actions count unique rows only.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'List', exact: true }).getByRole('listitem'),
  ).toHaveCount(3)
  await page.getByRole('button', { name: 'Save view', exact: true }).click()
  await expect(page.getByText('Unsaved view changes', { exact: true })).not.toBeVisible()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(
    page.getByRole('region', { name: 'List', exact: true }).getByRole('listitem'),
  ).toHaveCount(3)
  const list = page.getByRole('region', { name: 'List', exact: true }),
    first = list.getByRole('listitem').first()
  await first.getByRole('checkbox').check()
  await expect(list.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await first.getByText('Edit row', { exact: true }).click()
  await first
    .getByLabel('Title for مشروع طويل / Shared row', { exact: true })
    .fill('Edited list row')
  // The row panel's fields are form fields, so Enter commits the value (DBS-220 rule 2).
  await first.getByLabel('Title for مشروع طويل / Shared row', { exact: true }).press('Enter')
  await expect(list.getByRole('link', { name: 'Edited list row', exact: true })).toHaveCount(2)
  await first.getByText('Edit row', { exact: true }).click()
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
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        ).toBe(true)
        await page.screenshot({
          path: test.info().outputPath(`list-${width}-${dir}-${dark ? 'dark' : 'light'}.png`),
          fullPage: true,
        })
      }
})
