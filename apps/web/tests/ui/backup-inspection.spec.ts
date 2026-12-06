import { expect, test, type Page } from '@playwright/test'

const file = (name = 'partial.json') => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.from(
    JSON.stringify({ version: 1, exportedAt: '2026-11-29', tables: { decks: [{ id: 2 }] } }),
  ),
})
const inspection = {
  version: 1,
  exportedAt: '2026-11-29',
  incomingRows: 1,
  omittedLocalTables: ['cards'],
  unavailableTables: [],
  integrity: { status: 'absent', checked: 0, mismatched: [] },
  tables: [
    {
      name: 'decks',
      incomingRows: 1,
      localRows: 3,
      included: true,
      presentLocally: true,
      protected: false,
    },
    {
      name: 'cards',
      incomingRows: 0,
      localRows: 12,
      included: false,
      presentLocally: true,
      protected: false,
    },
    {
      name: 'sync_configs',
      incomingRows: 0,
      localRows: 1,
      included: false,
      presentLocally: true,
      protected: true,
    },
  ],
}
async function setup(page: Page) {
  const restores: string[] = []
  let fail = false
  let delay = 0
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/sync**', (route) =>
    route.fulfill({
      json: {
        ok: true,
        sync: {
          provider: 'none',
          config: {},
          encryptionEnabled: false,
          hasPassphrase: false,
          lastSyncedAt: null,
        },
        devices: [],
      },
    }),
  )
  await page.route('**/api/decks', (route) => route.fulfill({ json: { decks: [] } }))
  await page.route('**/api/backup**', async (route) => {
    const url = new URL(route.request().url())
    if (url.searchParams.get('action') === 'inspect') {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
      return route.fulfill(
        fail
          ? { status: 400, json: { error: 'Fixture incompatible backup' } }
          : { json: { ok: true, inspection } },
      )
    }
    restores.push(url.searchParams.get('mode') ?? 'replace')
    return route.fulfill({ json: { ok: true, rows: 1, tables: 1 } })
  })
  const hydrated = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/decks',
  )
  await page.goto('/backup')
  await hydrated
  await expect(page.getByRole('heading', { name: 'Backup, Sync & Import/Export' })).toBeVisible({
    timeout: 60000,
  })
  await page.locator('input[type=file]').last().setInputFiles(file())
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 30000 })
  return {
    restores,
    failure: (value: boolean) => {
      fail = value
    },
    delay: (value: number) => {
      delay = value
    },
  }
}

test('inspection is read-only and full replace needs a separate exact confirmation', async ({
  page,
}) => {
  const { restores } = await setup(page)
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Inspect backup', exact: true }).click()
  await expect(
    page.getByText('Full Replace clears local data, including omitted tables.'),
  ).toBeVisible()
  await expect(page.getByText('sync_configs (device-local, preserved)')).toBeVisible()
  expect(restores).toEqual([])
  await page.getByRole('button', { name: 'Full Replace…', exact: true }).click()
  const commit = page.getByRole('button', { name: 'Replace all data (destructive)', exact: true })
  await expect(commit).toBeDisabled()
  await page.getByLabel('Type REPLACE to confirm').fill('replace')
  await expect(commit).toBeDisabled()
  await page.getByRole('button', { name: 'Keep local data' }).click()
  expect(restores).toEqual([])
  await page.getByRole('button', { name: 'Full Replace…', exact: true }).click()
  await page.getByLabel('Type REPLACE to confirm').fill('REPLACE')
  await commit.click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(restores).toEqual(['replace'])
})

test('failure can retry, cancel does not restore, next file needs inspection', async ({ page }) => {
  const fixture = await setup(page)
  fixture.failure(true)
  await page.getByRole('button', { name: 'Inspect backup', exact: true }).click()
  await expect(
    page
      .getByRole('alert')
      .filter({ hasText: "Couldn't load this. Check the highlighted fields and try again." }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeDisabled()
  fixture.failure(false)
  await page.getByRole('button', { name: 'Inspect backup', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.locator('input[type=file]').last().setInputFiles(file('another.json'))
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeDisabled()
  expect(fixture.restores).toEqual([])
})

test('late inspection does not unlock a replaced file or edited passphrase', async ({ page }) => {
  const fixture = await setup(page)
  fixture.delay(700)
  await page.getByRole('button', { name: 'Inspect backup', exact: true }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles({
      name: 'encrypted.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ encrypted: true, ciphertext: 'fixture' })),
    })
  await page.getByLabel('Backup encryption passphrase').fill('first')
  await page.waitForTimeout(900)
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeDisabled()
  fixture.delay(0)
  await page.getByRole('button', { name: 'Inspect backup', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeEnabled()
  await page.getByLabel('Backup encryption passphrase').fill('edited')
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeDisabled()
  expect(fixture.restores).toEqual([])
})

for (const theme of ['light', 'dark']) {
  test(`inspection is readable on narrow ${theme} layout`, async ({ page }) => {
    const { restores } = await setup(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(
      (value) => document.documentElement.classList.toggle('dark', value === 'dark'),
      theme,
    )
    await page.getByRole('button', { name: 'Inspect backup', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeEnabled()
    await expect(
      page.getByText('Full Replace clears local data, including omitted tables.'),
    ).toBeVisible()
    await page.screenshot({ path: `ui-screenshots/backup-inspection-${theme}.png`, fullPage: true })
    await page.getByRole('button', { name: 'Full Replace…', exact: true }).click()
    await page.getByLabel('Type REPLACE to confirm').fill('REPLACE')
    await page
      .getByRole('button', { name: 'Replace all data (destructive)', exact: true })
      .scrollIntoViewIfNeeded()
    await page.screenshot({ path: `ui-screenshots/backup-confirmation-${theme}.png` })
    await page.getByRole('button', { name: 'Keep local data' }).click()
    expect(restores).toEqual([])
  })
}

test('desktop inspection allows only an explicit Smart Merge action', async ({ page }) => {
  const { restores } = await setup(page)
  await page.setViewportSize({ width: 1280, height: 960 })
  await page.getByRole('button', { name: 'Inspect backup', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Smart Merge', exact: true })).toBeEnabled()
  await page.screenshot({ path: 'ui-screenshots/backup-inspection-desktop.png' })
  expect(restores).toEqual([])
  await page.getByRole('button', { name: 'Smart Merge', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(restores).toEqual(['merge'])
})
