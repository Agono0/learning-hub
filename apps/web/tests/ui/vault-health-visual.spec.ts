/**
 * The secrets health screen, captured for design review (spec 27.129, ENC-1228 to ENC-1231). Light,
 * dark and Arabic, so the CI artifact shows the calm glass look, the RTL mirroring and the light mode.
 *
 * Screenshots go to ui-screenshots/l5-vault-health/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5-vault-health'

async function seed(
  page: import('@playwright/test').Page,
  opts: { locale?: 'en' | 'ar'; theme?: 'light' | 'dark' } = {},
) {
  const locale = opts.locale ?? 'en'
  const theme = opts.theme ?? 'light'
  await page.addInitScript(
    ([l, t]) => {
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
      window.localStorage.setItem('lh-theme', t as string)
      window.localStorage.setItem('language.locale', JSON.stringify(l))
    },
    [locale, theme] as const,
  )
}

for (const locale of ['en', 'ar'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    test(`screenshot: secrets health (${locale}, ${theme})`, async ({ page }) => {
      await seed(page, { locale, theme })
      await page.goto('/vault-health')
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(1)
      await page.screenshot({ path: `${OUT}/vault-health-${locale}-${theme}.png`, fullPage: true })
    })
  }
}

test('screenshot: secrets health with a report (en, light)', async ({ page }) => {
  await seed(page, { locale: 'en', theme: 'light' })
  await page.goto('/vault-health')
  await page
    .getByRole('textbox')
    .first()
    .fill('Bank: hunter2-shared\nEmail: hunter2-shared\nWifi: short')
  await page.getByRole('button', { name: /run the check/i }).click()
  await expect(page.getByText(/items that share a secret/i)).toBeVisible()
  await page.screenshot({ path: `${OUT}/vault-health-report-en-light.png`, fullPage: true })
})
