/**
 * Settings → Home screen widgets, on a browser host (the shots run in Chromium, which is not the
 * Android app). The page must show the one notice that says what works and what does not, and no
 * editor: no switches, no Save, no Add to home screen. English and Arabic, light and dark, at 1280
 * and at 360. Screenshots go to ui-screenshots/ for CI.
 *
 * The Android editor and the iOS and Windows notices are not shot here: the notice is picked from
 * the user agent and the Tauri runtime, and this run has neither. Those are proven by the unit test
 * (tests/widget-support.test.ts) and by the code trace in the pull request.
 */
import { expect, test } from '@playwright/test'
import {
  LOOKS,
  PHONE_LOOKS,
  applyLook,
  fitsViewport,
  lookViewport,
  prepare,
  shotPath,
} from './studios-shots-helpers'

const TEXT = {
  en: {
    title: 'Home screen widgets need the Android app',
    works: 'Works today: the Learning HUB Android app.',
    add: 'Add to home screen',
    save: 'Save',
  },
  ar: {
    title: 'ودجات الشاشة الرئيسية تحتاج تطبيق أندرويد',
    works: 'المدعوم اليوم: تطبيق Learning HUB على أندرويد.',
    add: 'إضافة إلى الشاشة الرئيسية',
    save: 'حفظ',
  },
}

for (const look of [...LOOKS, ...PHONE_LOOKS]) {
  const t = look.rtl ? TEXT.ar : TEXT.en
  const width = look.width ? ` ${look.width}` : ''

  test(`widgets notice on a browser host (${look.theme} ${look.rtl ? 'ar' : 'en'}${width})`, async ({
    page,
  }) => {
    await page.setViewportSize(lookViewport(look))
    await prepare(page, look)
    await page.goto('/settings/widgets', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    await expect(page.getByText(t.title, { exact: true }).first()).toBeVisible({ timeout: 25_000 })
    await expect(page.getByText(t.works, { exact: true })).toBeVisible()
    await expect(page.locator('[data-widget-host="web"]')).toHaveCount(1)

    // No editor on this host: no switch, no Save, no Add to home screen.
    await expect(page.getByRole('switch')).toHaveCount(0)
    await expect(page.getByRole('button', { name: t.save, exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: t.add, exact: true })).toHaveCount(0)

    expect(await fitsViewport(page)).toBe(true)
    await page.screenshot({
      path: shotPath('widgets', 'browser-notice', look),
      fullPage: true,
    })
  })
}
