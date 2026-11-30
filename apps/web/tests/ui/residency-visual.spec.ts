/**
 * The data residency row in workspace settings, captured for design review (spec 11.18, PRM-220).
 * Light, dark and Arabic, so the CI artifact shows the read-only row, the three regions with their
 * status, and the two sentences about a fixed choice and no move path.
 *
 * Screenshots go to ui-screenshots/l5-residency/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5-residency'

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
    test(`screenshot: data residency (${locale}, ${theme})`, async ({ page }) => {
      await seed(page, { locale, theme })
      await page.goto('/settings/residency')
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(1)
      await page.screenshot({ path: `${OUT}/residency-${locale}-${theme}.png`, fullPage: true })
    })
  }
}

test('screenshot: create workspace with the region picker (en, light)', async ({ page }) => {
  await seed(page, { locale: 'en', theme: 'light' })
  await page.goto('/settings/residency')
  await page.getByRole('button', { name: /new workspace/i }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.screenshot({ path: `${OUT}/residency-create-en-light.png`, fullPage: true })
})
