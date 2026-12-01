/**
 * Settings sections localized in this slice, captured in English and Arabic at desktop and phone
 * width: the detox wizard (opened), push reminders, the semantic index, the updates section and
 * the diagnostics section. The Arabic pass asserts the page really is RTL and that the catalog
 * copy is on screen, so a missing key fails here instead of showing English in an RTL page.
 *
 * Screenshots go to ui-screenshots/l3-settings-sections/, which CI uploads as an artifact.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l3-settings-sections'

const COPY = {
  en: {
    detox: 'Focus onboarding: dopamine detox',
    push: 'Push reminders',
    semantic: 'Semantic search index',
    updates: 'Updates',
    channel: 'Release channel',
    step: 'Write your why',
  },
  ar: {
    detox: 'التهيئة للتركيز: التخلص من إدمان الدوبامين',
    push: 'تذكيرات الدفع',
    semantic: 'فهرس البحث الدلالي',
    updates: 'التحديثات',
    channel: 'قناة الإصدارات',
    step: 'اكتب سبَبك',
  },
} as const

for (const locale of ['en', 'ar'] as const) {
  for (const width of [1280, 390] as const) {
    test(`settings sections (${locale}, ${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
      await page.addInitScript(
        ([l]) => {
          window.localStorage.setItem('lh-onboarding-dismissed', '1')
          window.localStorage.setItem('language.locale', JSON.stringify(l))
        },
        [locale] as const,
      )
      await page.goto('/settings')
      await page.waitForLoadState('load')
      const c = COPY[locale]
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')

      const detox = page.getByTestId('detox-wizard')
      await expect(detox.getByText(c.detox)).toBeVisible()
      await detox.scrollIntoViewIfNeeded()
      await detox.getByRole('button').first().click()
      await expect(detox.getByText(c.step)).toBeVisible()
      await detox.screenshot({ path: `${OUT}/detox-${locale}-${width}.png` })

      for (const [name, text] of [
        ['push', c.push],
        ['semantic', c.semantic],
      ] as const) {
        const panel = page.locator('section.panel', { hasText: text }).last()
        await expect(panel.getByText(text)).toBeVisible()
        await panel.scrollIntoViewIfNeeded()
        await panel.screenshot({ path: `${OUT}/${name}-${locale}-${width}.png` })
      }

      const updates = page.locator('#settings-updates')
      await expect(updates.getByText(c.channel).first()).toBeVisible()
      await updates.scrollIntoViewIfNeeded()
      await updates.screenshot({ path: `${OUT}/updates-${locale}-${width}.png` })

      const diagnostics = page.locator('#settings-diagnostics')
      await expect(diagnostics).toBeVisible()
      await diagnostics.scrollIntoViewIfNeeded()
      await diagnostics.screenshot({ path: `${OUT}/diagnostics-${locale}-${width}.png` })
    })
  }
}
