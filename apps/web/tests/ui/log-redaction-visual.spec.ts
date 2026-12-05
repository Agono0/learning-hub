/**
 * The log redaction audit, captured for design review (spec 27.101, ENC-1000). Light, dark and
 * Arabic, so the CI artifact shows the allowed fields, the redacted fields with a reason each, the
 * debug additions and the review-value line.
 *
 * Screenshots go to ui-screenshots/l5-log-redaction/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5-log-redaction'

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
    test(`screenshot: log contents (${locale}, ${theme})`, async ({ page }) => {
      await seed(page, { locale, theme })
      await page.goto('/settings/log-redaction')
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(1)
      await page.screenshot({ path: `${OUT}/log-redaction-${locale}-${theme}.png`, fullPage: true })
    })
  }
}
