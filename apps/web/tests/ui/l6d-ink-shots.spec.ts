import { expect, test } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'
import strokes from './fixtures-ink-strokes.json'

/**
 * Rendered proof for lane L6d (spec 18/01 INK-001 and INK-002): the /ink page loaded from the database
 * with saved strokes (solid, dashed, dotted and a highlighter), the pen preset strip with numbered color
 * slots, and the page with no strokes yet, each in EN and AR, light and dark. Only the API is stubbed; the
 * pad, the copy and the stroke decoding are the real ones.
 */

const PRESETS = [
  {
    id: 'default',
    name: 'Default',
    tool: 'pen',
    pattern: 'solid',
    width: 4,
    colorSlots: ['#e2e8f0', '#818cf8', '#34d399', '#fbbf24', '#f87171', '#38bdf8'],
    pressure: { enabled: false, floor: 0.4 },
    sort: 0,
  },
  {
    id: 'highlighter',
    name: 'Highlighter',
    tool: 'highlighter',
    pattern: 'solid',
    width: 16,
    colorSlots: ['#fbbf24', '#34d399', '#38bdf8', '#f87171'],
    pressure: { enabled: false, floor: 1 },
    sort: 1,
  },
]

for (const look of LOOKS) {
  for (const state of ['strokes', 'empty'] as const) {
    test(`ink page ${state} ${look.theme}${look.rtl ? ' rtl' : ''}`, async ({ page }) => {
      await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
      await prepare(page, look)
      await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
      await page.route('**/api/ink/*/*/regions**', (route) =>
        route.fulfill({ json: { regions: [] } }),
      )
      await page.route('**/api/ink/presets', (route) =>
        route.fulfill({ json: { presets: PRESETS, stored: false } }),
      )
      await page.route('**/api/ink/page/ink-main/strokes**', (route) => {
        if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
        if (state === 'empty')
          return route.fulfill({ status: 404, json: { error: 'not-found', code: 'not-found' } })
        return route.fulfill({
          json: { page: { pageNo: 0, width: 1000, height: 640 }, strokes },
        })
      })
      await page.goto('/ink')
      await expect(page.getByRole('group', { name: /Ink page|صفحة الحبر/ })).toBeVisible()
      await applyLook(page, look)
      if (state === 'strokes') {
        await expect(page.locator('svg path').first()).toBeVisible()
        expect(await page.locator('svg path[stroke-dasharray]').count()).toBe(2)
      }
      expect(await fitsViewport(page)).toBe(true)
      await page.screenshot({ path: shotPath('l6d-ink', state, look), fullPage: true })
    })
  }
}
