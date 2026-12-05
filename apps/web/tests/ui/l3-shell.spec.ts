/**
 * The app shell chrome (sidebar, phone header, tab bar, "More" sheet) in English and Arabic at
 * desktop and phone width (spec 13). The Arabic pass asserts the document flipped to RTL and that
 * the nav carries catalog labels, not the English defaults from nav.ts.
 *
 * Screenshots go to ui-screenshots/l3-shell/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l3-shell'

async function seed(
  page: import('@playwright/test').Page,
  locale: 'en' | 'ar',
  theme: 'light' | 'dark',
) {
  await page.addInitScript(
    ([l, th]) => {
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
      window.localStorage.setItem('lh-theme', th)
      window.localStorage.setItem('language.locale', JSON.stringify(l))
    },
    [locale, theme] as const,
  )
}

/**
 * The paired smoke owner carries a stored theme in `user_settings`, and that wins over
 * `localStorage` (see ThemeSync), so the seeded preference alone does not switch the theme.
 * Set it through the app's own API from inside the page, which is same-origin.
 */
async function setServerTheme(page: import('@playwright/test').Page, theme: 'light' | 'dark') {
  await page.goto('/')
  await page.evaluate(async (t) => {
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ theme: t }),
    })
  }, theme)
}

for (const locale of ['en', 'ar'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    test(`desktop sidebar (${locale}, ${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await seed(page, locale, theme)
      await setServerTheme(page, theme)
      await page.goto('/review')
      await page.waitForLoadState('networkidle')
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      const nav = page.getByRole('navigation', { name: locale === 'ar' ? 'الرئيسية' : 'Main' })
      await expect(nav.first()).toBeVisible()
      await expect(
        nav
          .first()
          .getByText(locale === 'ar' ? 'المراجعة' : 'Review')
          .first(),
      ).toBeVisible()
      if (locale === 'ar') {
        await expect(nav.first().getByText('Dashboard')).toHaveCount(0)
      }
      // The branch drawing must follow the labels: on the left in English, on the right in Arabic.
      // A full-width box would leave the trunk stranded on the wrong edge while the labels mirror.
      const drawing = await nav.first().locator('[data-nav-drawing]').first().boundingBox()
      const navBox = await nav.first().boundingBox()
      expect(drawing).not.toBeNull()
      expect(navBox).not.toBeNull()
      if (drawing && navBox) {
        const drawingCenter = drawing.x + drawing.width / 2
        const navCenter = navBox.x + navBox.width / 2
        expect(locale === 'ar' ? drawingCenter > navCenter : drawingCenter < navCenter).toBe(true)
      }
      // The shell mirrors too: the sidebar hugs the inline-start edge, the right in Arabic.
      const asideBox = await page.locator('aside').first().boundingBox()
      expect(asideBox).not.toBeNull()
      if (asideBox) {
        const asideCenter = asideBox.x + asideBox.width / 2
        expect(locale === 'ar' ? asideCenter > 640 : asideCenter < 640).toBe(true)
      }
      await page.screenshot({ path: `${OUT}/sidebar-${locale}-${theme}-1280.png` })
    })

    test(`phone tab bar and more sheet (${locale}, ${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await seed(page, locale, theme)
      await setServerTheme(page, theme)
      await page.goto('/review')
      await page.waitForLoadState('networkidle')
      const tabs = page.getByRole('navigation', { name: locale === 'ar' ? 'الأساسية' : 'Primary' })
      await expect(tabs).toBeVisible()
      await expect(tabs.getByText(locale === 'ar' ? 'المزيد' : 'More')).toBeVisible()
      await page.screenshot({ path: `${OUT}/tabbar-${locale}-${theme}-390.png` })
      await tabs.getByText(locale === 'ar' ? 'المزيد' : 'More').click()
      const sheet = page.getByRole('dialog', {
        name: locale === 'ar' ? 'كل الأقسام' : 'All sections',
      })
      await expect(sheet).toBeVisible()
      await page.waitForTimeout(300)
      await page.screenshot({ path: `${OUT}/more-sheet-${locale}-${theme}-390.png` })
    })
  }
}
