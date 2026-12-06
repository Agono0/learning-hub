/**
 * The home screen widget settings page (/settings/widgets), captured for design review.
 * English and Arabic, light and dark, at a phone width (360) and a desktop width (1280).
 *
 * On the web the widgets cannot be installed, so the page shows the honest "needs the Android
 * app" callout and disables the creator's add-to-home and save buttons. The spec checks that
 * state too, and that no raw i18n key leaks onto the screen.
 *
 * What the frames cannot prove: the native Android widget itself (its drawn card, the home
 * screen pin dialog, the refresh alarm). Those are covered by the Kotlin unit tests and by the
 * Android build job in native.yml, not by this spec.
 *
 * Screenshots go to ui-screenshots/lane-12-home-widgets/, which CI uploads as an artifact.
 */
import { test, expect, type Page } from '@playwright/test'

const OUT = 'ui-screenshots/lane-12-home-widgets'

const TITLE = { en: 'Home screen widgets', ar: 'ودجات الشاشة الرئيسية' } as const
const UNSUPPORTED_TITLE = {
  en: 'Home screen widgets need the Android app',
  ar: 'ودجات الشاشة الرئيسية تحتاج تطبيق أندرويد',
} as const

async function seed(page: Page, locale: 'en' | 'ar', theme: 'light' | 'dark') {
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
    for (const width of [360, 1280] as const) {
      test(`screenshot: home widgets (${locale}, ${theme}, ${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await seed(page, locale, theme)
        await page.goto('/settings/widgets')

        await expect(page.locator('h1')).toContainText(TITLE[locale])
        await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
        await expect(page.getByText(UNSUPPORTED_TITLE[locale])).toBeVisible()

        const bodyText = (await page.locator('body').innerText()) ?? ''
        expect(bodyText).not.toMatch(/\bwidgets\.[a-z]+(\.[a-z]+)*/)

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow).toBeLessThanOrEqual(1)

        await page.screenshot({
          path: `${OUT}/home-widgets-${locale}-${theme}-${width}.png`,
          fullPage: true,
        })
      })
    }
  }
}
