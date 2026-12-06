/**
 * Render proof for /settings: the page component with the app's real compiled stylesheet, at 360 and
 * 1280, light and dark, over the settings row the seeded database holds.
 *
 * What it proves: layout, overflow, contrast and whether controls look alive under real styles.
 * What it does not: whether the live route saves anything, or how a page with real AI keys, a
 * connected Anki deck or a non-empty workspace looks.
 *
 * Run: BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs \
 *        apps/web/tests/browser/settings-render.mjs
 */

import { devices } from '@playwright/test'

const LOOKS = [
  { name: 'light-1280', theme: 'light', width: 1280 },
  { name: 'dark-1280', theme: 'dark', width: 1280 },
  { name: 'light-360', theme: 'light', width: 360 },
  { name: 'dark-360', theme: 'dark', width: 360 },
]

/** Scrolls the whole page so scroll-triggered reveals have fired before the shot. */
async function revealAll(page) {
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.8)
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 120))
    }
    window.scrollTo(0, 0)
    await new Promise((resolve) => setTimeout(resolve, 250))
  })
}

/**
 * The one measurement a fine-pointer run cannot make.
 *
 * CDP touch emulation flips `matchMedia('(pointer: coarse)')` but not the CSS media condition, so a
 * `[@media(pointer:coarse)]:min-h-11` guard only takes effect in a real touch context. This step
 * opens a second context with Playwright's Pixel 7 device and asserts the guard actually lands: every
 * button, radio, switch and tab is at least 44x44, including the chips that were 22-38px tall before.
 */
const coarsePointerStep = {
  name: 'settings, coarse-pointer targets',
  run: async ({ page, check, outDir }) => {
    const browser = page.context().browser()
    const context = await browser.newContext({
      ...devices['Pixel 7'],
      viewport: { width: 360, height: 900 },
    })
    const coarse = await context.newPage()
    try {
      await coarse.goto(page.url(), { waitUntil: 'load' })
      await coarse.waitForSelector('#root > *')
      await coarse.waitForTimeout(1500)

      const pointer = await coarse.evaluate(() => ({
        coarse: matchMedia('(pointer: coarse)').matches,
        any: matchMedia('(any-pointer: coarse)').matches,
      }))
      check(pointer.coarse, 'the touch context does not report (pointer: coarse)')
      check(pointer.any, 'the touch context does not report (any-pointer: coarse)')

      const targets = await coarse.evaluate(() =>
        [...document.querySelectorAll('button, [role="radio"], [role="switch"], [role="tab"]')]
          .map((el) => {
            const r = el.getBoundingClientRect()
            return {
              text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28),
              w: Math.round(r.width),
              h: Math.round(r.height),
            }
          })
          .filter((x) => x.h > 0 && x.h < 44),
      )
      check(
        targets.length === 0,
        `${targets.length} control(s) are under 44px tall on a coarse pointer: ${JSON.stringify(targets.slice(0, 6))}`,
      )

      // Width is measured and reported, not asserted: the guard this page documents is a height
      // guard (`min-h-11`), and the controls that miss 44 wide are the short-label ones - the hotkey
      // chips at 42 and the jump chips at 37-38. Asserting width here would fail on a bar the app has
      // not adopted; the number is logged so the gap stays visible instead of being forgotten.
      const narrow = await coarse.evaluate(() =>
        [...document.querySelectorAll('button, [role="radio"], [role="switch"], [role="tab"]')]
          .map((el) => {
            const r = el.getBoundingClientRect()
            return { w: Math.round(r.width), h: Math.round(r.height) }
          })
          .filter((x) => x.h > 0 && x.w < 44).length,
      )
      console.log(`          ${narrow} control(s) are under 44px wide (short-label chips, logged)`)

      // The named chips must clear 44 in both axes: they are the ones the audit called out, and
      // each of them carries a label wide enough to get there.
      for (const label of ['Fade', 'Slide', 'None', 'Indigo', 'Teal']) {
        const box = await coarse.evaluate((name) => {
          const el = [...document.querySelectorAll('button')].find(
            (b) => (b.textContent || '').trim() === name,
          )
          if (!el) return null
          const r = el.getBoundingClientRect()
          return { w: Math.round(r.width), h: Math.round(r.height) }
        }, label)
        check(Boolean(box), `the ${label} chip is not on the page`)
        if (box) {
          check(box.h >= 44, `the ${label} chip is ${box.h}px tall on a coarse pointer`)
          check(box.w >= 44, `the ${label} chip is ${box.w}px wide on a coarse pointer`)
        }
      }

      const disclosure = await coarse.evaluate(() => {
        const el = [...document.querySelectorAll('button')].find((b) =>
          /^Focus onboarding:/.test((b.textContent || '').trim()),
        )
        return el ? Math.round(el.getBoundingClientRect().height) : -1
      })
      check(
        disclosure >= 44,
        `the Focus onboarding disclosure is ${disclosure}px tall on a coarse pointer`,
      )

      await coarse.screenshot({ path: `${outDir}/settings-coarse-360.png` })
    } finally {
      await context.close()
    }
  },
}

export default {
  entry: 'apps/web/tests/browser/entries/settings-page.tsx',
  css: ['.artifacts/render-css/globals.css'],
  // `@/lib/...` reaches @learning-hub/db through a barrel; the entry never calls into it.
  external: ['better-sqlite3'],
  viewport: { width: 1280, height: 900 },
  steps: [
    ...LOOKS.map((look) => ({
    name: `settings, ${look.name}`,
    run: async ({ page, check }) => {
      await page.setViewportSize({ width: look.width, height: 900 })
      await page.evaluate((theme) => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
        document.documentElement.style.colorScheme = theme
      }, look.theme)
      await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 15000 })
      await page.waitForTimeout(500)
      await revealAll(page)
      await page.mouse.move(0, 0)

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      check(overflow <= 1, `the page scrolls ${overflow}px sideways at ${look.width}`)

      const sections = await page.evaluate(
        () => document.querySelectorAll('section[id], div[id^="settings-"], [id^="section-"]').length,
      )
      check(sections > 0, 'no settings section carries an id, so the jump index cannot reach it')

      // Target sizes are NOT asserted here, and this is an open question rather than a pass.
      // The page's own rule (header of app/settings/page.tsx) is that sub-44px chips grow under
      // `[@media(pointer:coarse)]:min-h-11`. Measured on a fine pointer, 165 to 170 buttons are
      // under 44px tall, which is the design on a mouse. Under CDP touch emulation
      // (`Emulation.setTouchEmulationEnabled`) `matchMedia('(pointer: coarse)')` turns true but the
      // chips stayed at 22 to 38px, and I could not establish whether Chromium re-evaluates the CSS
      // media condition under that emulation or whether the guard genuinely does not apply. A red
      // assertion here would be an emulation artifact as likely as a page defect, so the harness
      // records the count and leaves the question open.
      const sub44 = await page.evaluate(
        () =>
          [...document.querySelectorAll('button')].filter((b) => {
            const r = b.getBoundingClientRect()
            return r.width > 0 && r.height > 0 && r.height < 44
          }).length,
      )
      console.log(`          ${sub44} button(s) under 44px on a fine pointer (chips, by design)`)
    },
  })),
    coarsePointerStep,
  ],
}
