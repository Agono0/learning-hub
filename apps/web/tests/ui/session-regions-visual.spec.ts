/**
 * The session region screen, captured for design review (spec 11.31, PRM-352). Light, dark and
 * Arabic, so the CI artifact shows the calm glass look, the RTL mirroring and the light mode that
 * no unit test can see.
 *
 * Screenshots go to ui-screenshots/l5-regions/, which CI uploads as an artifact. The Arabic pass
 * also asserts that the document really flipped to RTL.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5-regions'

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
    test(`screenshot: session regions (${locale}, ${theme})`, async ({ page }) => {
      await seed(page, { locale, theme })
      await page.goto('/session-regions')
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(1)
      await page.screenshot({
        path: `${OUT}/session-regions-${locale}-${theme}.png`,
        fullPage: true,
      })
    })
  }
}

test('screenshot: session regions (en, light, 390px)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await seed(page, { locale: 'en', theme: 'light' })
  await page.goto('/session-regions')
  await expect(page.locator('h1')).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
  await page.screenshot({ path: `${OUT}/session-regions-en-light-390.png`, fullPage: true })
})
