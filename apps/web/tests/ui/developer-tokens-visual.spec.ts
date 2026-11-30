/**
 * The API token screen, captured for design review (spec 11.10, PRM-125 and PRM-126). Light, dark and
 * Arabic, so the CI artifact shows the calm glass look, the RTL mirroring and the light mode.
 *
 * Screenshots go to ui-screenshots/l5-tokens/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5-tokens'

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
    test(`screenshot: api tokens (${locale}, ${theme})`, async ({ page }) => {
      await seed(page, { locale, theme })
      await page.goto('/settings/developer')
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(1)
      await page.screenshot({ path: `${OUT}/api-tokens-${locale}-${theme}.png`, fullPage: true })
    })
  }
}

test('screenshot: api tokens, creation dialog (en, light)', async ({ page }) => {
  await seed(page, { locale: 'en', theme: 'light' })
  await page.goto('/settings/developer')
  await page.getByRole('button', { name: /new token/i }).click()
  await expect(page.getByLabel(/label/i)).toBeVisible()
  await page.screenshot({ path: `${OUT}/api-tokens-create-en-light.png`, fullPage: true })
})
