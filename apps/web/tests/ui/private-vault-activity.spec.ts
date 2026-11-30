import { expect, test, type Page } from '@playwright/test'

/**
 * Screenshot evidence for the private vault activity list (ENC-038) and the copy button
 * note (ENC-094). The vault is created and used in the page, so nothing is stubbed: the
 * rows come from the real controller writing to this browser's local storage.
 *
 * States: light, dark, RTL, and the empty list before anything happens.
 */

const PASSPHRASE = 'correct horse battery staple'

async function openVault(page: Page, opts: { dark?: boolean; rtl?: boolean } = {}) {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: opts.dark ? 'dark' : 'light' })
  await page.addInitScript(
    ({ theme, locale }) => {
      localStorage.setItem('lh-onboarding-dismissed', '1')
      localStorage.setItem('lh-theme', theme)
      localStorage.setItem('language.locale', locale)
    },
    { theme: opts.dark ? 'dark' : 'light', locale: opts.rtl ? 'ar' : 'en' },
  )
  await page.goto('/private-vault')
  await page.evaluate((rtl) => {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr'
  }, !!opts.rtl)
}

async function makeVault(page: Page) {
  const fields = page.locator('input[type="password"]')
  await expect(fields.first()).toBeVisible({ timeout: 60000 })
  await fields.nth(0).fill(PASSPHRASE)
  await fields.nth(1).fill(PASSPHRASE)
  await page.getByRole('button', { name: /create vault|إنشاء الخزان/i }).click()
  await expect(page.getByRole('button', { name: /new note|ملاحظة جديدة/i }).first()).toBeVisible({
    timeout: 60000,
  })
}

async function openSettings(page: Page) {
  await page
    .getByRole('button', { name: /settings|الإعدادات/i })
    .first()
    .click()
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
    await page
      .getByRole('button', { name: /new note|ملاحظة جديدة/i })
      .first()
      .click()
    await page.getByLabel(/title|العنوان/i).fill('Wifi')
    await page.getByLabel(/^note$|^الملاحظة$/i).fill('hunter2-secret')
    await page.getByRole('button', { name: /^save|^حفظ/i }).click()
    await expect(page.getByText(/saved and sealed|محفوظة ومختومة/i)).toBeVisible()
    await page.getByRole('button', { name: /^close|^إغلاق/i }).click()
    await openSettings(page)

    const rows = page.getByTestId('vault-activity-row')
    await expect(rows).toHaveCount(1)
    await expect(page.getByTestId('vault-activity')).not.toContainText('hunter2-secret')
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
  await page
    .getByRole('button', { name: /new note|ملاحظة جديدة/i })
    .first()
    .click()
  await page.getByLabel(/title|العنوان/i).fill('Wifi')
  await page.getByLabel(/^note$|^الملاحظة$/i).fill('hunter2-secret')
  await page.getByRole('button', { name: /^save|^حفظ/i }).click()
  await expect(page.getByText(/saved and sealed|محفوظة ومختومة/i)).toBeVisible()
  await page.getByRole('button', { name: /^close|^إغلاق/i }).click()

  // Opening it again shows the masked block, and the value is nowhere on the page.
  await page.getByRole('button', { name: 'Wifi' }).click()
  await expect(page.getByTestId('pv-masked')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('hunter2-secret')
  await page.screenshot({ path: 'ui-screenshots/private-vault-masked-light.png', fullPage: true })

  // The reveal is a deliberate tap, and the copy button only appears after it.
  await expect(page.getByRole('button', { name: /copy note|نسخ الملاحظة/i })).toHaveCount(0)
  await page.getByRole('button', { name: /show note|إظهار الملاحظة/i }).click()
  await expect(page.getByLabel(/^note$|^الملاحظة$/i)).toHaveValue('hunter2-secret')
  await expect(page.getByRole('button', { name: /copy note|نسخ الملاحظة/i })).toBeVisible()
  await page.screenshot({ path: 'ui-screenshots/private-vault-revealed-light.png', fullPage: true })
})

test('the capture note opens from the vault header and lists six limits', async ({ page }) => {
  await openVault(page)
  await makeVault(page)
  await page.getByRole('button', { name: /what this cannot stop|ما لا يستطيع منعه/i }).click()
  const note = page.getByTestId('pv-capture-note')
  await expect(note).toBeVisible()
  await expect(note.locator('li')).toHaveCount(6)
  await page.screenshot({
    path: 'ui-screenshots/private-vault-capture-note-light.png',
    fullPage: true,
  })
})
