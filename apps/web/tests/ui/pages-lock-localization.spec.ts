/**
 * The mounted page lock control and the translated workspace chrome on /p (DSG-13800).
 * Runs EN and AR, light and dark, at desktop and phone width. Screenshots go to ui-screenshots/.
 * The block canvas is not mounted yet, so block-level lock criteria stay out of this spec.
 */
import { expect, test } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const TEXT = {
  en: {
    newWorkspace: 'New workspace',
    newPage: 'New page',
    lock: 'Lock page',
    unlock: 'Unlock page',
    heading: 'Pages',
  },
  ar: {
    newWorkspace: 'مساحة عمل جديدة',
    newPage: 'صفحة جديدة',
    lock: 'قفل الصفحة',
    unlock: 'فتح الصفحة',
    heading: 'الصفحات',
  },
}
const SIZES = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES)
  for (const look of LOOKS)
    test(`page lock and localized workspace ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      await page.setViewportSize({ width: size.width, height: size.height })
      await prepare(page, look)
      await page.goto('/p', { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)
      await expect(page.getByRole('heading', { name: t.heading, exact: true })).toBeVisible({
        timeout: 25000,
      })
      page.once('dialog', (d) => d.accept('Lock workspace'))
      await page.getByRole('button', { name: t.newWorkspace, exact: true }).click()
      await expect(page.locator('#page-workspace')).not.toHaveValue('', { timeout: 20000 })
      await page.getByRole('button', { name: t.newPage, exact: true }).click()
      await expect(page.locator('#page-title')).toBeVisible({ timeout: 25000 })

      const lock = page.locator('[data-page-lock]')
      await expect(lock).toHaveAttribute('data-page-lock', 'unlocked')
      await expect(lock).toHaveText(t.lock)
      await page.screenshot({
        path: shotPath('pages-lock', `${size.name}-unlocked`, look),
        fullPage: true,
      })

      await lock.click()
      await expect(lock).toHaveAttribute('data-page-lock', 'locked', { timeout: 20000 })
      await expect(lock).toHaveText(t.unlock)
      await expect(page.locator('#page-title')).toHaveAttribute('readonly', '')
      await page.screenshot({
        path: shotPath('pages-lock', `${size.name}-locked`, look),
        fullPage: true,
      })
      expect(await fitsViewport(page)).toBe(true)

      // The lock persists across a reload, and unlocking needs no password.
      await page.reload({ waitUntil: 'domcontentloaded' })
      await applyLook(page, look)
      await expect(page.locator('[data-page-lock]')).toHaveAttribute('data-page-lock', 'locked', {
        timeout: 25000,
      })
      await page.locator('[data-page-lock]').click()
      await expect(page.locator('[data-page-lock]')).toHaveAttribute('data-page-lock', 'unlocked', {
        timeout: 20000,
      })
      await expect(page.locator('#page-title')).not.toHaveAttribute('readonly', '')
    })
