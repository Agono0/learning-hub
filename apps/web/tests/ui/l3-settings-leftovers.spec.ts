/**
 * Permission Center, Notification Center and the updates changelog in English and Arabic at desktop
 * and phone width. The Arabic pass asserts the page is RTL and the catalog copy is on screen, so a
 * missing key fails here instead of showing English in an RTL page.
 *
 * Screenshots go to ui-screenshots/l3-settings-leftovers/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l3-settings-leftovers'

const COPY = {
  en: {
    permTitle: 'Permissions',
    readiness: 'Device readiness',
    notifTitle: 'Notification Center',
    master: 'Allow notifications',
    dnd: 'Do not disturb',
    changelog: "What's new on this channel",
  },
  ar: {
    permTitle: 'الأذونات',
    readiness: 'جاهزية الجهاز',
    notifTitle: 'مركز الإشعارات',
    master: 'السماح بالإشعارات',
    dnd: 'عدم الإزعاج',
    changelog: 'ما الجديد في هذه القناة',
  },
} as const

for (const locale of ['en', 'ar'] as const) {
  for (const width of [1280, 390] as const) {
    test(`settings leftovers (${locale}, ${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
      await page.addInitScript(
        ([l]) => {
          window.localStorage.setItem('lh-onboarding-dismissed', '1')
          window.localStorage.setItem('language.locale', JSON.stringify(l))
        },
        [locale] as const,
      )
      const c = COPY[locale]

      await page.goto('/permissions')
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      await expect(page.getByRole('heading', { name: c.permTitle }).first()).toBeVisible()
      await expect(page.getByText(c.readiness).first()).toBeVisible()
      await page.screenshot({ path: `${OUT}/permissions-${locale}-${width}.png`, fullPage: true })

      await page.goto('/notifications')
      await expect(page.getByRole('heading', { name: c.notifTitle }).first()).toBeVisible()
      await expect(page.getByText(c.master).first()).toBeVisible()
      await expect(page.getByText(c.dnd).first()).toBeVisible()
      await page.screenshot({
        path: `${OUT}/notifications-${locale}-${width}.png`,
        fullPage: true,
      })

      await page.goto('/settings')
      const updates = page.locator('#settings-updates')
      await expect(updates.getByText(c.changelog).first()).toBeVisible()
      await updates.scrollIntoViewIfNeeded()
      await updates.screenshot({ path: `${OUT}/updates-${locale}-${width}.png` })
    })
  }
}
