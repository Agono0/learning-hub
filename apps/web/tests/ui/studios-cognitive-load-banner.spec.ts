/**
 * Cognitive load studio: the review page banner check. Idle, overload banner, no banner and
 * error, light and dark, English and Arabic RTL. The load route is mocked, so the screenshots show
 * the page's own states, not the engine. In Arabic the banner words come from the catalog.
 */
import { test, expect, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const OVERLOAD = {
  ok: true,
  evaluation: {
    flowZone: 'overload',
    intervention: 'worked_example',
    interventionSuggestion:
      'You have missed several cards in a row. Slow down and study the worked answer before the next one.',
  },
}
const FLOW = { ok: true, evaluation: { flowZone: 'flow', intervention: 'none' } }

async function open(page: Page, look: (typeof LOOKS)[number]) {
  await page.setViewportSize({ width: 1280, height: 1000 })
  await prepare(page, look)
}

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`
  const states: [string, number, unknown][] = [
    ['overload', 200, OVERLOAD],
    ['none', 200, FLOW],
    ['error', 500, { error: 'down' }],
  ]
  test(`banner check: idle (${name})`, async ({ page }) => {
    await open(page, look)
    await page.goto('/cognitive-load')
    const panel = page.getByTestId('load-banner-check')
    await panel.scrollIntoViewIfNeeded()
    await applyLook(page, look)
    await panel.screenshot({ path: shotPath('load-banner', 'idle', look) })
    expect(await fitsViewport(page)).toBe(true)
  })
  for (const [state, status, json] of states) {
    test(`banner check: ${state} (${name})`, async ({ page }) => {
      await open(page, look)
      await page.route('**/api/cognitive/load', (r) => r.fulfill({ status, json }))
      await page.goto('/cognitive-load')
      await page.getByRole('button', { name: 'Severe Overload' }).click()
      const panel = page.getByTestId('load-banner-check')
      await panel.getByRole('button').click()
      if (state === 'error') await expect(panel.getByRole('alert')).toBeVisible()
      else await expect(panel.locator('p').nth(1)).toBeVisible()
      await applyLook(page, look)
      await panel.screenshot({ path: shotPath('load-banner', state, look) })
      expect(await fitsViewport(page)).toBe(true)
    })
  }
}
