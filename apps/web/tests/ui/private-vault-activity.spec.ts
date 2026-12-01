import { expect, test, type Page } from '@playwright/test'

/**
 * Screenshot evidence for the private vault activity list (ENC-038) and the copy button
 * note (ENC-094). The vault is created and used in the page, so nothing is stubbed: the
 * rows come from the real controller writing to this browser's local storage.
 *
 * States: light, dark, RTL, and the empty list before anything happens.
 *
 * Every step goes through a `data-testid`, never a label or button name, so a copy change
 * in either language cannot turn these into selector failures. The seeded settings are
 * JSON encoded because `readStoredSetting` parses them, so a bare `ar` is ignored and the
 * page stays English and LTR.
 */

const PASSPHRASE = 'correct horse battery staple'
const SECRET = 'hunter2-secret'

async function openVault(page: Page, opts: { dark?: boolean; rtl?: boolean } = {}) {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: opts.dark ? 'dark' : 'light' })
  await page.addInitScript(
    ({ theme, locale }) => {
      localStorage.setItem('lh-onboarding-dismissed', '1')
      localStorage.setItem('lh-theme', theme)
      localStorage.setItem('language.locale', JSON.stringify(locale))
    },
    { theme: opts.dark ? 'dark' : 'light', locale: opts.rtl ? 'ar' : 'en' },
  )
  await page.goto('/private-vault')
}

async function makeVault(page: Page) {
  await expect(page.getByTestId('pv-passphrase')).toBeVisible({ timeout: 60000 })
  await page.getByTestId('pv-passphrase').fill(PASSPHRASE)
  await page.getByTestId('pv-confirm').fill(PASSPHRASE)
  await page.getByTestId('pv-create').click()
  await expect(page.getByTestId('pv-new')).toBeVisible({ timeout: 60000 })
}

/** New note, title, secret body, save, close. Leaves the list showing one item. */
async function saveNote(page: Page) {
  await page.getByTestId('pv-new').click()
  await expect(page.getByTestId('pv-title')).toBeVisible()
  await page.getByTestId('pv-title').fill('Wifi')
  await page.getByTestId('pv-body').fill(SECRET)
  await page.getByTestId('pv-save').click()
  await expect(page.getByTestId('pv-saved')).not.toBeEmpty()
  await page.getByTestId('pv-close').click()
  await expect(page.getByTestId('pv-item')).toHaveCount(1)
}

async function openSettings(page: Page) {
  await page.getByTestId('pv-settings-toggle').click()
  await expect(page.getByTestId('vault-activity')).toBeVisible()
}

test('activity list is empty on a fresh vault', async ({ page }) => {
  await openVault(page)
  await makeVault(page)
  await openSettings(page)
  await expect(page.getByTestId('vault-activity-empty')).toBeVisible()
  await page.screenshot({
    path: 'ui-screenshots/private-vault-activity-empty-light.png',
    fullPage: true,
  })
})

for (const theme of ['light', 'dark'] as const) {
  test(`activity list shows the actions, not values (${theme})`, async ({ page }) => {
    await openVault(page, { dark: theme === 'dark' })
    await makeVault(page)
    await saveNote(page)
    await openSettings(page)

    const rows = page.getByTestId('vault-activity-row')
    await expect(rows).toHaveCount(1)
    await expect(page.getByTestId('vault-activity')).not.toContainText(SECRET)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1)
    await page.screenshot({
      path: `ui-screenshots/private-vault-activity-${theme}.png`,
      fullPage: true,
    })
  })
}

test('activity list mirrors in RTL', async ({ page }) => {
  await openVault(page, { rtl: true })
  await makeVault(page)
  await openSettings(page)
  await expect(page.getByTestId('vault-activity')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.dir)).toBe('rtl')
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1)
  await page.screenshot({
    path: 'ui-screenshots/private-vault-activity-light-rtl.png',
    fullPage: true,
  })
})

test('a saved note opens masked and shows only when asked', async ({ page }) => {
  await openVault(page)
  await makeVault(page)
  await saveNote(page)

  // Opening it again shows the masked block, and the value is nowhere on the page.
  await page.getByTestId('pv-item').click()
  await expect(page.getByTestId('pv-masked')).toBeVisible()
  await expect(page.locator('body')).not.toContainText(SECRET)
  await page.screenshot({ path: 'ui-screenshots/private-vault-masked-light.png', fullPage: true })

  // The reveal is a deliberate tap, and the copy button only appears after it.
  await expect(page.getByTestId('pv-copy')).toHaveCount(0)
  await page.getByTestId('pv-reveal').click()
  await expect(page.getByTestId('pv-body')).toHaveValue(SECRET)
  await expect(page.getByTestId('pv-copy')).toBeVisible()
  await page.screenshot({ path: 'ui-screenshots/private-vault-revealed-light.png', fullPage: true })
})

test('the capture note opens from the vault header and lists six limits', async ({ page }) => {
  await openVault(page)
  await makeVault(page)
  await page.getByTestId('pv-capture-toggle').click()
  const note = page.getByTestId('pv-capture-note')
  await expect(note).toBeVisible()
  await expect(note.locator('li')).toHaveCount(6)
  await page.screenshot({
    path: 'ui-screenshots/private-vault-capture-note-light.png',
    fullPage: true,
  })
})
