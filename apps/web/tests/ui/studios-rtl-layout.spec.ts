/**
 * The spatial, dual coding and representation studios in Arabic RTL and in English, light and
 * dark: a full-page screenshot per studio and a check that nothing overflows the page sideways.
 * The spatial studio also gets its attempts-history error state.
 */
import { test, expect } from '@playwright/test'
import {
  LOOKS,
  applyLook,
  expectStudioRendered,
  fitsViewport,
  prepare,
  shotPath,
} from './studios-shots-helpers'

const STUDIOS = [
  ['spatial', '/spatial'],
  ['dual-coding', '/dual-coding'],
  ['representations', '/representations'],
] as const

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`
  for (const [feature, path] of STUDIOS) {
    test(`${feature} studio layout (${name})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 900 })
      await prepare(page, look)
      await page.goto(path)
      await applyLook(page, look)
      if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      await expectStudioRendered(page)
      await page.screenshot({ path: shotPath(feature, 'layout', look), fullPage: true })
      expect(await fitsViewport(page)).toBe(true)
    })
  }
  test(`spatial studio: history load error (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await prepare(page, look)
    await page.route('**/api/spatial/attempts**', (r) =>
      r.fulfill({ status: 500, json: { error: 'down' } }),
    )
    await page.goto('/spatial')
    await applyLook(page, look)
    await expectStudioRendered(page)
    await page.screenshot({ path: shotPath('spatial', 'history-error', look), fullPage: true })
    expect(await fitsViewport(page)).toBe(true)
  })
}
