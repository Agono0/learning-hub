import { expect, test } from '@playwright/test'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
test('chart drafts, aggregates, table, negative refusal and narrow RTL rendering', async ({
  page,
}) => {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Chart workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Chart collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chart collection', exact: true })).toBeVisible()
  await page.getByLabel('View layout', { exact: true }).selectOption('chart')
  await expect(
    page.getByText(
      'Choose a grouping property and, for numeric aggregates, a number property. Number cards need no group.',
      { exact: true },
    ),
  ).toBeVisible()
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('Score')
  await page.getByLabel('Property type', { exact: true }).selectOption('number')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await expect(
    page
      .getByLabel('Number property', { exact: true })
      .locator('option')
      .filter({ hasText: 'Score' }),
  ).toBeAttached()
  const workspaceId = await page.getByLabel('Database workspace', { exact: true }).inputValue(),
    databaseId = await page.getByLabel('Collection', { exact: true }).inputValue()
  const { database: saved } = await (
    await page.request.get(`/api/databases/${databaseId}?workspaceId=${workspaceId}`)
  ).json()
  const metric = saved.properties.find((p: { type: string }) => p.type === 'number').id,
    title = saved.properties[0].id
  for (let i = 0; i < 15; i++)
    expect(
      (
        await page.request.post(`/api/databases/${databaseId}/rows?workspaceId=${workspaceId}`, {
          headers: SAME_ORIGIN,
          data: {
            title: i === 0 ? 'سالب / Negative' : `Category ${i}`,
            values: { [metric]: i === 0 ? -4 : i },
          },
        })
      ).ok(),
    ).toBe(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page
    .getByRole('region', { name: 'Chart', exact: true })
    .getByLabel('Group by', { exact: true })
    .selectOption(title)
  await page.getByLabel('Aggregate', { exact: true }).selectOption('sum')
  await page.getByLabel('Number property', { exact: true }).selectOption(metric)
  await expect(page.getByLabel('Bar chart with zero baseline', { exact: true })).toBeVisible()
  await expect(page.getByText('Other', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Show data table', exact: true }).click()
  await expect(
    page
      .getByRole('table')
      .filter({ has: page.getByText('All bounded chart groups', { exact: true }) })
      .getByRole('row'),
  ).toHaveCount(16)
  await page.getByRole('button', { name: 'Show chart', exact: true }).click()
  await page.getByLabel('Chart type', { exact: true }).selectOption('donut')
  await expect(
    page.getByRole('region', { name: 'Chart', exact: true }).getByRole('alert'),
  ).toContainText('Negative values')
  await page.getByLabel('Chart type', { exact: true }).selectOption('number')
  await expect(page.getByLabel('Aggregate value', { exact: true })).toHaveText('101')
  await page.getByLabel('Chart type', { exact: true }).selectOption('bar')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByLabel('Aggregate', { exact: true })).toHaveValue('sum')
  await page.getByText('View settings •', { exact: true }).click()
  await page.getByRole('button', { name: 'Save view', exact: true }).click()
  await expect(page.getByText('Unsaved view changes', { exact: true })).not.toBeVisible()
  await page.getByLabel('Search this collection', { exact: true }).fill('Negative')
  await expect(page.getByLabel('Bar chart with zero baseline', { exact: true })).toContainText('-4')
  await page.getByLabel('Search this collection', { exact: true }).fill('no-such-chart-row')
  await expect(page.getByText('No rows match these filters.', { exact: true })).toBeVisible()
  await page.getByLabel('Search this collection', { exact: true }).fill('')
  await expect(page.getByLabel('Bar chart with zero baseline', { exact: true })).toContainText(
    'Category 14',
  )
  // Independently sum the known non-top fixture rows: Negative=-4, Category1=1, Category2=2.
  const independentlyExpectedOther = [-4, 1, 2].reduce((sum, value) => sum + value, 0)
  expect(independentlyExpectedOther).toBe(-1)
  const rawChart = await (
    await page.request.post(`/api/databases/${databaseId}/chart?workspaceId=${workspaceId}`, {
      headers: SAME_ORIGIN,
      data: {
        viewId: saved.views[0].id,
        config: {
          ...saved.views[0].config,
          chart: {
            chartType: 'bar',
            groupPropertyId: title,
            metricPropertyId: metric,
            aggregation: 'sum',
            dateGranularity: 'month',
          },
        },
        timeZone: 'Africa/Cairo',
      },
    })
  ).json()
  expect(rawChart.groups.find((group: { key: string }) => group.key === 'other:').value).toBe(
    independentlyExpectedOther,
  )
  expect(
    rawChart.table
      .filter((group: { key: string }) =>
        rawChart.groups
          .find((g: { key: string }) => g.key === 'other:')
          .members.includes(group.key),
      )
      .map((group: { value: number }) => group.value)
      .sort((a: number, b: number) => a - b),
  ).toEqual([-4, 1, 2])
  for (const dark of [false, true]) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate((d) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', d)
    }, dark)
    const legendOther = page
      .getByRole('region', { name: 'Chart', exact: true })
      .getByRole('listitem')
      .filter({ has: page.getByText('Other', { exact: true }) })
      .first()
    await expect(legendOther.locator('bdi[dir="ltr"]').first()).toHaveText('-1')
    expect(
      await legendOther
        .locator('bdi[dir="ltr"]')
        .first()
        .evaluate((element) => getComputedStyle(element).direction),
    ).toBe('ltr')
    await page.waitForTimeout(300)
    await page.screenshot({
      path: `ui-screenshots/database-chart-${dark ? 'dark' : 'light'}.png`,
      fullPage: true,
      animations: 'disabled',
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page
    .getByRole('region', { name: 'Chart', exact: true })
    .getByLabel('Group by', { exact: true })
    .selectOption(metric)
  await page.getByLabel('Chart type', { exact: true }).selectOption('line')
  await expect(
    page.getByRole('img', { name: 'Ordered line chart, gaps stay disconnected', exact: true }),
  ).toBeVisible()
  await page.screenshot({
    path: 'ui-screenshots/database-chart-line.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.getByLabel('Chart type', { exact: true }).selectOption('donut')
  await page.getByLabel('Search this collection', { exact: true }).fill('Category 1')
  await expect(page.getByRole('img', { name: 'Donut chart', exact: true })).toBeVisible()
  await page.screenshot({
    path: 'ui-screenshots/database-chart-donut.png',
    fullPage: true,
    animations: 'disabled',
  })
  for (const [title, value] of [
    ['Zero card', 0],
    ['Empty card', null],
  ] as const)
    expect(
      (
        await page.request.post(`/api/databases/${databaseId}/rows?workspaceId=${workspaceId}`, {
          headers: SAME_ORIGIN,
          data: { title, values: { [metric]: value } },
        })
      ).ok(),
    ).toBe(true)
  await page.getByLabel('Search this collection', { exact: true }).fill('Zero card')
  await expect(
    page.getByText('All values are zero or empty. No proportions to draw.', { exact: true }),
  ).toBeVisible()
  await page.getByLabel('Chart type', { exact: true }).selectOption('number')
  await expect(page.getByLabel('Aggregate value', { exact: true })).toHaveText('0')
  await page.getByLabel('Search this collection', { exact: true }).fill('Empty card')
  await expect(page.getByLabel('Aggregate value', { exact: true })).toHaveText('—')
  await expect(
    page.getByText('All numeric cells are empty. A dash is not zero.', { exact: true }),
  ).toBeVisible()
})
