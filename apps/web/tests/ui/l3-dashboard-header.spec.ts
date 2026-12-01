/**
 * The dashboard header ("Today" and the level and XP line) in English and Arabic at desktop and
 * phone width (spec 13). Screenshots go to ui-screenshots/l3-dashboard-header/.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l3-dashboard-header'

for (const locale of ['en', 'ar'] as const) {
  for (const width of [1280, 390] as const) {
    test(`dashboard header (${locale}, ${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 1280 ? 900 : 844 })
      await page.addInitScript((l) => {
        window.localStorage.setItem('lh-onboarding-dismissed', '1')
        window.localStorage.setItem('lh-theme', 'light')
        window.localStorage.setItem('language.locale', JSON.stringify(l))
      }, locale)
      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      const title = page.getByRole('heading', {
        name: locale === 'ar' ? 'اليوم' : 'Today',
        exact: true,
      })
      await expect(title.first()).toBeVisible()
      await expect(
        page.getByText(locale === 'ar' ? 'نقطة خبرة اليوم' : 'XP earned today').first(),
      ).toBeVisible()
      await page.screenshot({ path: `${OUT}/dashboard-${locale}-${width}.png` })
    })
  }
}
