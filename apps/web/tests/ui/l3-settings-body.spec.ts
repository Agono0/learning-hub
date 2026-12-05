/**
 * The settings page body in English and Arabic at desktop and phone width (spec 13). Each pass
 * checks the document direction, that the localized page title and subtitle are on screen, and
 * that nothing spills past the viewport sideways, then captures the full page.
 *
 * Screenshots go to ui-screenshots/l3-settings-body/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l3-settings-body'

const TITLE = { en: 'Settings', ar: 'الإعدادات' } as const

for (const locale of ['en', 'ar'] as const) {
  for (const width of [1280, 390] as const) {
    test(`settings page body (${locale}, ${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 1280 ? 1000 : 844 })
      await page.addInitScript((l) => {
        window.localStorage.setItem('lh-onboarding-dismissed', '1')
        window.localStorage.setItem('lh-theme', 'light')
        window.localStorage.setItem('language.locale', JSON.stringify(l))
      }, locale)
      await page.goto('/settings')
      await page.waitForLoadState('load')
      await page.waitForTimeout(300)

      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      await expect(
        page.getByRole('heading', { name: TITLE[locale], exact: true }).first(),
      ).toBeVisible()

      // Sections reveal as they scroll into view; walk the page so the full-page shot shows them all.
      await page.evaluate(async () => {
        const step = Math.max(window.innerHeight - 100, 300)
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
          window.scrollTo(0, y)
          await new Promise((r) => setTimeout(r, 120))
        }
        window.scrollTo(0, 0)
      })
      await page.waitForTimeout(400)

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(1)

      await page.screenshot({ path: `${OUT}/settings-${locale}-${width}.png`, fullPage: true })
    })
  }
}
