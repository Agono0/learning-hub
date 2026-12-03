import { expect, test } from '@playwright/test'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
test('calendar setup drafts, range rendering, overflow, zone navigation and day creation persist', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00Z'))
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Calendar workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Calendar collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Calendar collection', exact: true }),
  ).toBeVisible()
  await page.getByLabel('View layout', { exact: true }).selectOption('calendar')
  await expect(
    page.getByText('Choose an existing date property, or add one in Properties.', { exact: true }),
  ).toBeVisible()
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('When')
  await page.getByLabel('Property type', { exact: true }).selectOption('date')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await page.getByLabel('Calendar date property', { exact: true }).selectOption({ label: 'When' })
  await page.getByLabel('Viewer timezone', { exact: true }).fill('Africa/Cairo')
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2026-12-01')
  await expect(page.getByLabel('Month calendar grid', { exact: true })).toBeVisible()
  await page.getByLabel('Local week start', { exact: true }).selectOption('1')
  await page.getByLabel('Target day', { exact: true }).fill('2026-12-01')
  await page.getByLabel('New calendar row title', { exact: true }).fill('موعد / Event')
  await page.getByRole('button', { name: 'Create on chosen day', exact: true }).click()
  await expect(page.getByRole('link', { name: 'موعد / Event', exact: true })).toBeVisible()
  await page.getByLabel('Calendar mode', { exact: true }).selectOption('agenda')
  await expect(page.getByRole('list', { name: '30-day agenda', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'موعد / Event', exact: true })).toBeVisible()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByLabel('Calendar mode', { exact: true })).toHaveValue('agenda')
  await page.getByText('View settings •', { exact: true }).click()
  await page.getByRole('button', { name: 'Save view', exact: true }).click()
  await expect(page.getByText('Unsaved view changes', { exact: true })).not.toBeVisible()
  await page.getByLabel('Calendar mode', { exact: true }).selectOption('month')
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2026-12-01')
  await page.getByLabel('Calendar day 2026-12-01', { exact: true }).click()
  await expect(
    page.getByRole('region', { name: 'Calendar day 2026-12-01', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Close day details', exact: true }).click()
  const workspaceId = await page.getByLabel('Database workspace', { exact: true }).inputValue()
  const databaseId = await page.getByLabel('Collection', { exact: true }).inputValue()
  const { database: saved } = await (
    await page.request.get(`/api/databases/${databaseId}?workspaceId=${workspaceId}`)
  ).json()
  const dateId = saved.properties.find((p: { type: string }) => p.type === 'date').id
  for (const [title, value] of [
    ['Week span', { start: '2026-11-27', end: '2026-12-08', hasTime: false }],
    ...Array.from({ length: 5 }, (_, i) => [
      `Overflow ${i}`,
      { start: '2026-12-01', hasTime: false },
    ]),
    [
      'Midnight event',
      { start: '2026-11-30T23:30:00Z', end: '2026-12-02T01:00:00Z', hasTime: true },
    ],
    ['Undated calendar row', null],
  ] as const) {
    const response = await page.request.post(
      `/api/databases/${databaseId}/rows?workspaceId=${workspaceId}`,
      { headers: SAME_ORIGIN, data: { title, values: { [dateId]: value } } },
    )
    expect(response.status()).toBe(201)
  }
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByLabel('Calendar mode', { exact: true }).selectOption('month')
  await page.getByLabel('Viewer timezone', { exact: true }).fill('Africa/Cairo')
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2026-12-01')
  await expect(page.getByRole('link', { name: 'Week span', exact: true })).toHaveCount(2)
  await expect(page.getByRole('button', { name: '+4 more', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '+4 more', exact: true }).click()
  const detail = page.getByRole('region', { name: 'Calendar day 2026-12-01', exact: true })
  await expect(detail.getByRole('link', { name: 'Midnight event', exact: true })).toBeVisible()
  await expect(detail.getByRole('link')).toHaveCount(8)
  await page.getByRole('button', { name: 'Close day details', exact: true }).click()
  await page.getByText('Undated rows: 1', { exact: true }).click()
  await expect(page.getByRole('link', { name: 'Undated calendar row', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next period', exact: true }).click()
  await expect(page.getByLabel('Focused calendar day', { exact: true })).toHaveValue('2027-01-01')
  await page.getByRole('button', { name: 'Previous period', exact: true }).click()
  await expect(page.getByLabel('Focused calendar day', { exact: true })).toHaveValue('2026-12-01')
  await page.getByLabel('Calendar mode', { exact: true }).selectOption('agenda')
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2026-11-30')
  await page.getByLabel('Viewer timezone', { exact: true }).fill('America/New_York')
  const agenda = page.getByRole('list', { name: '30-day agenda', exact: true })
  await expect(
    agenda.getByRole('link', { name: 'Midnight event', exact: true }).locator('..'),
  ).toContainText('2026-11-30')
  await page.getByLabel('Viewer timezone', { exact: true }).fill('Africa/Cairo')
  await expect(
    agenda.getByRole('link', { name: 'Midnight event', exact: true }).locator('..'),
  ).toContainText('2026-12-01')
  await page.getByLabel('Search this collection', { exact: true }).fill('Undated calendar row')
  await expect(page.getByText('Undated rows: 1', { exact: true })).toBeVisible()
  await expect(agenda.getByRole('link')).toHaveCount(0)
  await page.getByLabel('Search this collection', { exact: true }).fill('')
  await page.getByLabel('Calendar mode', { exact: true }).selectOption('month')
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2026-12-01')
  await expect(page.getByRole('button', { name: '+4 more', exact: true })).toBeVisible()

  // Date writes use the integrated bulk preflight, confirmation and one-use undo route.
  await page
    .getByLabel('Row to reschedule', { exact: true })
    .selectOption({ label: 'Undated calendar row' })
  await page.getByLabel('Target day', { exact: true }).fill('2026-12-04')
  await page.getByRole('button', { name: 'Review date change', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Undo last calendar change', exact: true }),
  ).toBeVisible()
  await expect(page.getByText('Undated rows: 0', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Undo last calendar change', exact: true }).click()
  await expect(page.getByText('Undated rows: 1', { exact: true })).toBeVisible()
  const readDate = async (title: string) => {
    const response = await page.request.get(
      `/api/databases/${databaseId}/rows?workspaceId=${workspaceId}&search=${encodeURIComponent(title)}`,
    )
    const result = await response.json()
    return result.rows.find((row: { title: string }) => row.title === title).values[dateId]
  }
  await page.getByLabel('Row to reschedule', { exact: true }).selectOption({ label: 'Week span' })
  await page.getByLabel('Target day', { exact: true }).fill('2026-11-29')
  await page.getByRole('button', { name: 'Review date change', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect
    .poll(() => readDate('Week span'))
    .toEqual({ start: '2026-11-29', end: '2026-12-10', hasTime: false })
  await page.getByLabel('Date change operation', { exact: true }).selectOption('end')
  await page.getByLabel('Target day', { exact: true }).fill('2026-12-12')
  await page.getByRole('button', { name: 'Review date change', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect
    .poll(() => readDate('Week span'))
    .toEqual({ start: '2026-11-29', end: '2026-12-12', hasTime: false })
  // Undo posts, then bumps the revision and the calendar refetches. Wait for that refetch to be
  // answered so the next Review does not start while Undo is still settling.
  const refetched = page.waitForResponse((response) =>
    /\/api\/databases\/[^/]+\/calendar/.test(response.url()),
  )
  await page.getByRole('button', { name: 'Undo last calendar change', exact: true }).click()
  await expect
    .poll(() => readDate('Week span'))
    .toEqual({ start: '2026-11-29', end: '2026-12-10', hasTime: false })
  await refetched
  await expect(page.getByRole('button', { name: 'Review date change', exact: true })).toBeEnabled()
  await page.getByLabel('Target day', { exact: true }).fill('2026-11-01')
  await page.getByRole('button', { name: 'Review date change', exact: true }).click()
  await expect(
    page.getByRole('region', { name: 'Calendar', exact: true }).getByRole('alert'),
  ).toContainText('before')
  // A new selection clears the error when the next valid reviewed edit begins.
  await page.getByLabel('Date change operation', { exact: true }).selectOption('move')
  await page.getByLabel('Target day', { exact: true }).fill('2026-11-27')
  await page.getByRole('button', { name: 'Review date change', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect
    .poll(() => readDate('Week span'))
    .toEqual({ start: '2026-11-27', end: '2026-12-08', hasTime: false })
  for (const dark of [false, true]) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate((d) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', d)
    }, dark)
    await page.screenshot({
      path: `ui-screenshots/database-calendar-${dark ? 'dark' : 'light'}.png`,
      fullPage: true,
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
