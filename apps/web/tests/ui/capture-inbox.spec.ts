import { expect, test } from '@playwright/test'

// Needs the web server and a database; not run locally for this change (CI only).
const text = `Inbox spec ${Date.now()}`
// Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site.
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

test('a capture can be discarded and restored from the inbox', async ({ page, request }) => {
  const made = await request.post('/api/hud/capture', {
    headers: SAME_ORIGIN,
    data: { text },
  })
  expect(made.ok()).toBeTruthy()
  await page.goto('/inbox')
  await expect(page.getByRole('heading', { name: 'Inbox', exact: true })).toBeVisible()
  await expect(page.getByText(text)).toBeVisible()
  await page.getByRole('button', { name: 'Discard', exact: true }).first().click()
  await expect(page.getByText('Capture discarded.')).toBeVisible()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.getByText(text)).toBeVisible()
})

test('accept as card requires an explicit deck choice', async ({ page, request }) => {
  await request.post('/api/hud/capture', { headers: SAME_ORIGIN, data: { text: `${text} card` } })
  await page.goto('/inbox')
  await page.getByRole('button', { name: 'Accept as card', exact: true }).first().click()
  await expect(page.getByLabel('Deck', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Front', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Back', { exact: true })).toBeVisible()
})
