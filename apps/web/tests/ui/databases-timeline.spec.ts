import { expect, test } from '@playwright/test'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
test('timeline setup, scales, grouped bars/list, viewer zones and reviewed dates persist', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00Z'))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (dialog) => dialog.accept('Timeline workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (dialog) => dialog.accept('Timeline collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Timeline collection', exact: true }),
  ).toBeVisible()
  await page.getByLabel('View layout', { exact: true }).selectOption('timeline')
  await expect(
    page.getByText('Choose an existing date property, or add one in Properties.', { exact: true }),
  ).toBeVisible()
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('When')
  await page.getByLabel('Property type', { exact: true }).selectOption('date')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await page.getByLabel('Timeline date property', { exact: true }).selectOption({ label: 'When' })
  await page.getByLabel('Timeline viewer timezone', { exact: true }).fill('Africa/Cairo')
  await page.getByLabel('Timeline focus date', { exact: true }).fill('2026-12-01')
  await expect(page.getByLabel('Timeline list twin', { exact: true })).toBeVisible()
  const workspaceId = await page.getByLabel('Database workspace', { exact: true }).inputValue(),
    databaseId = await page.getByLabel('Collection', { exact: true }).inputValue()
  const { database } = await (
    await page.request.get(`/api/databases/${databaseId}?workspaceId=${workspaceId}`)
  ).json()
  const propertyId = database.properties.find((p: { type: string }) => p.type === 'date').id
  for (const [title, value] of [
    ['خطة / Range', { start: '2026-11-28', end: '2026-12-10', hasTime: false }],
    ['Milestone', { start: '2026-12-04', hasTime: false }],
    ['Timed midnight', { start: '2026-11-30T23:30:00Z', hasTime: true }],
    ['Unscheduled', null],
  ] as const)
    expect(
      (
        await page.request.post(`/api/databases/${databaseId}/rows?workspaceId=${workspaceId}`, {
          headers: SAME_ORIGIN,
          data: { title, values: { [propertyId]: value } },
        })
      ).status(),
    ).toBe(201)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByLabel('Timeline focus date', { exact: true }).fill('2026-12-01')
  await page.getByLabel('Timeline viewer timezone', { exact: true }).fill('Africa/Cairo')
  await expect(page.getByRole('link', { name: 'Milestone', exact: true })).toBeVisible()
  await expect(page.getByLabel('Timeline list twin', { exact: true })).toContainText('◇ Milestone')
  await page.getByLabel('Timeline viewer timezone', { exact: true }).fill('America/New_York')
  await expect(
    page
      .getByLabel('Timeline list twin', { exact: true })
      .getByRole('link', { name: 'Timed midnight', exact: true }),
  ).not.toBeVisible()
  await page.getByLabel('Timeline viewer timezone', { exact: true }).fill('Africa/Cairo')
  await expect(
    page
      .getByLabel('Timeline list twin', { exact: true })
      .getByRole('link', { name: 'Timed midnight', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Show timeline chart', exact: true }).click()
  const chart = page.getByLabel('Timeline chart', { exact: true })
  await expect(chart).toBeVisible()
  await expect(chart).toHaveAttribute('dir', 'ltr')
  await expect(chart.getByRole('link', { name: 'خطة / Range', exact: true })).toBeVisible()
  for (const zoom of ['day', 'month', 'quarter', 'week']) {
    await page.getByLabel('Timeline scale', { exact: true }).selectOption(zoom)
    await expect(page.getByRole('link', { name: 'Milestone', exact: true })).toBeVisible()
  }
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByLabel('Timeline scale', { exact: true })).toHaveValue('week')
  await page.getByText('View settings •', { exact: true }).click()
  await page.getByRole('button', { name: 'Save view', exact: true }).click()
  await expect(page.getByText('Unsaved view changes', { exact: true })).not.toBeVisible()
  await page.getByLabel('Timeline focus date', { exact: true }).fill('2026-12-01')
  await page.getByLabel('Timeline viewer timezone', { exact: true }).fill('Africa/Cairo')
  await page
    .getByLabel('Timeline row to edit', { exact: true })
    .selectOption({ label: 'Unscheduled' })
  await page.getByLabel('Timeline target day', { exact: true }).fill('2026-12-05')
  await page.getByRole('button', { name: 'Review timeline change', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.getByText('Unscheduled rows: 0', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Undo last timeline change', exact: true }).click()
  await expect(page.getByText('Unscheduled rows: 1', { exact: true })).toBeVisible()
  await page
    .getByLabel('Timeline row to edit', { exact: true })
    .selectOption({ label: 'Milestone' })
  await page.getByLabel('Timeline date operation', { exact: true }).selectOption('end')
  await page.getByRole('button', { name: 'Review timeline change', exact: true }).click()
  await expect(
    page.getByRole('region', { name: 'Timeline', exact: true }).getByRole('alert'),
  ).toContainText('Milestones have no duration')
  await page
    .getByLabel('Timeline row to edit', { exact: true })
    .selectOption({ label: 'خطة / Range' })
  await page.getByLabel('Timeline date operation', { exact: true }).selectOption('move')
  await page.getByLabel('Timeline target day', { exact: true }).fill('2026-12-02')
  await page.getByRole('button', { name: 'Review timeline change', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm', exact: true }).click()
  const rowDate = async () => {
    const response = await page.request.get(
      `/api/databases/${databaseId}/rows?workspaceId=${workspaceId}`,
    )
    return (await response.json()).rows.find((r: { title: string }) => r.title === 'خطة / Range')
      .values[propertyId]
  }
  await expect.poll(rowDate).toEqual({ start: '2026-12-02', end: '2026-12-14', hasTime: false })
  await page.getByRole('button', { name: 'Undo last timeline change', exact: true }).click()
  await expect.poll(rowDate).toEqual({ start: '2026-11-28', end: '2026-12-10', hasTime: false })
  await page.getByLabel('Timeline date operation', { exact: true }).selectOption('end')
  await page.getByLabel('Timeline target day', { exact: true }).fill('2026-12-12')
  await page.getByRole('button', { name: 'Review timeline change', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect.poll(rowDate).toEqual({ start: '2026-11-28', end: '2026-12-12', hasTime: false })
  await page.getByRole('button', { name: 'Undo last timeline change', exact: true }).click()
  await expect.poll(rowDate).toEqual({ start: '2026-11-28', end: '2026-12-10', hasTime: false })
  await page.getByLabel('Timeline target day', { exact: true }).fill('2026-11-01')
  await page.getByRole('button', { name: 'Review timeline change', exact: true }).click()
  await expect(
    page.getByRole('region', { name: 'Timeline', exact: true }).getByRole('alert'),
  ).toContainText('before')
  await page
    .locator('label')
    .filter({ hasText: /^Group by/ })
    .locator('select')
    .selectOption({ label: 'Title' })
  await expect(page.getByRole('heading', { name: 'Milestone', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Show timeline chart', exact: true }).click()
  await expect(chart.locator('summary').filter({ hasText: 'Milestone' })).toBeVisible()
  for (const dark of [false, true]) {
    await page.evaluate((isDark) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', isDark)
    }, dark)
    await expect(chart).toHaveAttribute('dir', 'ltr')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({
      path: `ui-screenshots/database-timeline-${dark ? 'dark' : 'light'}.png`,
      fullPage: true,
    })
  }
})
