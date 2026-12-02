import { expect, test } from '@playwright/test'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

/**
 * A refused action and a failed load are different news, and a refresh that lands afterwards must
 * not wipe the first one. The calendar keeps them in separate states for exactly this reason: a
 * query that answers after a refused Review used to clear the message through the shared error
 * state, so the alert vanished before anyone could read it.
 *
 * The refresh is held open by the route below, so the order is fixed: refuse, refresh, answer,
 * assert. On the old single-error code the alert is gone after the answer and this fails.
 */
test('a held refresh cannot wipe a refused Review', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T12:00:00Z'))
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (dialog) => dialog.accept('View errors workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (dialog) => dialog.accept('View errors collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'View errors collection', exact: true }),
  ).toBeVisible()
  await page.getByLabel('View layout', { exact: true }).selectOption('calendar')
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('When')
  await page.getByLabel('Property type', { exact: true }).selectOption('date')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await page.getByLabel('Calendar date property', { exact: true }).selectOption({ label: 'When' })
  await page.getByLabel('Viewer timezone', { exact: true }).fill('Africa/Cairo')
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2026-12-01')
  await expect(page.getByLabel('Month calendar grid', { exact: true })).toBeVisible()

  const workspaceId = await page.getByLabel('Database workspace', { exact: true }).inputValue()
  const databaseId = await page.getByLabel('Collection', { exact: true }).inputValue()
  const { database } = await (
    await page.request.get(`/api/databases/${databaseId}?workspaceId=${workspaceId}`)
  ).json()
  const dateId = database.properties.find((p: { type: string }) => p.type === 'date').id
  expect(
    (
      await page.request.post(`/api/databases/${databaseId}/rows?workspaceId=${workspaceId}`, {
        headers: SAME_ORIGIN,
        data: {
          title: 'Week span',
          values: { [dateId]: { start: '2026-12-02', end: '2026-12-09', hasTime: false } },
        },
      })
    ).status(),
  ).toBe(201)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2026-12-01')
  await expect(
    page
      .getByLabel('Row to reschedule', { exact: true })
      .locator('option', { hasText: 'Week span' }),
  ).toBeAttached()

  const alert = page.locator('section[aria-label="Calendar"] p[role="alert"]')

  // A review that would end the span before it starts is refused before any write.
  await page.getByLabel('Row to reschedule', { exact: true }).selectOption({ label: 'Week span' })
  await page.getByLabel('Date change operation', { exact: true }).selectOption('end')
  await page.getByLabel('Target day', { exact: true }).fill('2026-12-01')
  await page.getByRole('button', { name: 'Review date change', exact: true }).click()
  await expect(alert).toContainText('before')

  // The next refresh is held open, so it can only answer after the message is up. A different
  // month changes the queried range; a day inside the same month would not refetch at all.
  let release: (() => void) | undefined
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  let answered: (() => void) | undefined
  const served = new Promise<void>((resolve) => {
    answered = resolve
  })
  await page.route('**/api/databases/*/calendar*', async (route) => {
    await held
    await route.continue()
    answered?.()
  })
  await page.getByLabel('Focused calendar day', { exact: true }).fill('2027-01-02')
  await expect(page.getByLabel('Month calendar grid', { exact: true })).toBeHidden()
  release?.()
  await served

  // The answer has landed; the refusal is still the news on screen.
  await expect(page.getByLabel('Month calendar grid', { exact: true })).toBeVisible()
  await expect(alert).toContainText('before')
})
