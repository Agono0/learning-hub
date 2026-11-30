import { test, expect } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

// Spatial history has all four states. Dual coding has bundled schemas, so it has no load
// request; empty schemas are covered by the SSR test. Representation has no history source
// or empty problem list. Its real async states are save pending, failed and saved.
for (const look of LOOKS) {
  const suffix = `${look.theme}${look.rtl ? ' rtl' : ''}`
  for (const state of ['empty', 'loading', 'error', 'populated'] as const) {
    test(`spatial history ${state} (${suffix})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 900 })
      await prepare(page, look)
      let release: (() => void) | undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      await page.route('**/api/spatial/attempts**', async (route) => {
        if (state === 'loading') await gate
        await route.fulfill(
          state === 'error'
            ? { status: 500, json: { error: 'offline' } }
            : {
                json: {
                  attempts:
                    state === 'populated'
                      ? [
                          {
                            trialId: 'fixture',
                            isCorrect: true,
                            reactionTimeMs: 1500,
                            angularDisparityDeg: 60,
                            timestamp: 1796014800000,
                          },
                        ]
                      : [],
                },
              },
        )
      })
      try {
        await page.goto('/spatial')
        await applyLook(page, look)
        const panel = page.getByTestId('spatial-history')
        if (state === 'loading') await expect(panel).toHaveAttribute('aria-busy', 'true')
        else await expect(panel).toHaveAttribute('aria-busy', 'false')
        if (state === 'error') await expect(panel.getByRole('button')).toBeVisible()
        await page.screenshot({ path: shotPath('spatial', state, look), fullPage: true })
        expect(await fitsViewport(page)).toBe(true)
      } finally {
        release?.()
      }
    })
  }
  for (const feature of ['dual-coding', 'representations'] as const) {
    for (const state of ['populated', 'loading', 'error'] as const) {
      test(`${feature} export ${state} (${suffix})`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 900 })
        await prepare(page, look)
        let release: (() => void) | undefined
        const gate = new Promise<void>((resolve) => {
          release = resolve
        })
        const endpoint =
          feature === 'dual-coding'
            ? '**/api/dual-coding/cards'
            : '**/api/representations/translation-deck'
        await page.route(endpoint, async (route) => {
          if (state === 'loading') await gate
          await route.fulfill(
            state === 'error'
              ? { status: 500, json: { error: 'offline' } }
              : { json: { ok: true } },
          )
        })
        try {
          await page.goto(`/${feature}`)
          await applyLook(page, look)
          if (state !== 'populated') {
            const deck =
              feature === 'dual-coding'
                ? /FSRS Cards|بطاقات التكرار المتباعد/
                : /3\. FSRS Translation|3\. بطاقات/
            await page.getByRole('button', { name: deck }).click()
            const save = page.getByRole('button', {
              name:
                feature === 'dual-coding'
                  ? /Export to Review|تصدير إلى محرك/
                  : /Add to My Deck|إضافة إلى مجموعتي/,
            })
            await save.click()
            if (state === 'loading')
              await expect(page.locator('button[aria-busy="true"]')).toBeVisible()
            else await expect(page.getByRole('alert').last()).toBeVisible()
          }
          await page.screenshot({ path: shotPath(feature, state, look), fullPage: true })
          expect(await fitsViewport(page)).toBe(true)
        } finally {
          release?.()
        }
      })
    }
  }
}

for (const look of LOOKS.filter((look) => look.rtl)) {
  test(`spatial RTL active tab stays visible (${look.theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await prepare(page, look)
    await page.route('**/api/spatial/attempts**', (route) =>
      route.fulfill({ json: { attempts: [] } }),
    )
    await page.goto('/spatial')
    await applyLook(page, look)
    const tabs = page.getByRole('tablist')
    await tabs.getByRole('tab').last().click()
    const active = tabs.locator('[aria-selected="true"]')
    const box = await active.boundingBox()
    const strip = await tabs.boundingBox()
    expect(box).not.toBeNull()
    expect(strip).not.toBeNull()
    expect(box!.x).toBeGreaterThanOrEqual(strip!.x - 1)
    expect(box!.x + box!.width).toBeLessThanOrEqual(strip!.x + strip!.width + 1)
    await page.screenshot({ path: shotPath('spatial', 'active-tab', look), fullPage: true })
  })
}
