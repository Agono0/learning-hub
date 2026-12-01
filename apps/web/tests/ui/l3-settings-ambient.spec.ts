/**
 * Settings shell + ambient focus, captured in English and Arabic (spec 13 settings, spec 08
 * ambient). These are the surfaces localized in this slice: the settings diagnostics and
 * keyboard-shortcut sections, and the scene screen/switcher. The Arabic pass asserts the
 * document really flipped to RTL and that the localized copy is on screen, so a missing key
 * fails here instead of showing English inside an RTL page.
 *
 * Screenshots go to ui-screenshots/l3-settings-ambient/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l3-settings-ambient'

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
    test(`settings diagnostics + shortcuts (${locale}, ${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1000 })
      await seed(page, { locale, theme })
      await page.goto('/settings')
      await page.waitForLoadState('networkidle')
      await page.evaluate(
        (t) => document.documentElement.classList.toggle('dark', t === 'dark'),
        theme,
      )
      await page.waitForTimeout(250)

      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')

      // The localized headings, not the English literals.
      const diagnostics = page.locator('#settings-diagnostics')
      await diagnostics.scrollIntoViewIfNeeded()
      await expect(diagnostics.getByText(locale === 'ar' ? 'التشخيص' : 'Diagnostics')).toBeVisible()
      await page.screenshot({ path: `${OUT}/settings-diagnostics-${locale}-${theme}.png` })

      // The shortcut rows carry catalog labels, not the core English defaults.
      const shortcuts = page.locator(
        'text=' + (locale === 'ar' ? 'اختصارات لوحة المفاتيح' : 'Keyboard shortcuts (this device)'),
      )
      await shortcuts.first().scrollIntoViewIfNeeded()
      await expect(shortcuts.first()).toBeVisible()
      await expect(
        page.getByText(locale === 'ar' ? 'حرّك المؤشر للأسفل' : 'Move the cursor down').first(),
      ).toBeVisible()
      await page.screenshot({ path: `${OUT}/settings-shortcuts-${locale}-${theme}.png` })
    })

    test(`scene screen + switcher (${locale}, ${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await seed(page, { locale, theme })
      await page.goto('/scene')
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(400)
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      await page.screenshot({ path: `${OUT}/scene-${locale}-${theme}.png` })
    })
  }
}
