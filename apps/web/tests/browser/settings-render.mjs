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

export default {
  entry: 'apps/web/tests/browser/entries/settings-page.tsx',
  css: ['.artifacts/render-css/globals.css'],
  // `@/lib/...` reaches @learning-hub/db through a barrel; the entry never calls into it.
  external: ['better-sqlite3'],
  viewport: { width: 1280, height: 900 },
  steps: LOOKS.map((look) => ({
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
}
