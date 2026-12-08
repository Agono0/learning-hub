/**
 * Shoots the deck options sheet's save-failure state.
 *
 * The sheet is a fixed overlay with its own scroller, and its failure line renders under the fields
 * and above the action row. At the runner's 844px viewport that line is outside the frame and
 * `fullPage` cannot reach it, so this script uses a 1600px viewport, presses Save, and scrolls the
 * sheet body to its end before the shot. Same launch flags, same palette, same 390px width.
 */
import { chromium } from 'playwright'

const url =
  'file:///home/sandbox/lh/apps/web/render-preview/deck-save-failure.html?state=error&lang=en'
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 1600 } })
  await page.goto(url)
  await page.waitForTimeout(500)
  // The harness bundle re-asserts the dark class on mount, so the theme is set after first paint,
  // the way shoot.mjs does it. Setting it in addInitScript alone left both "themes" dark.
  await page.evaluate((t) => {
    document.documentElement.classList.toggle('dark', t === 'dark')
    document.documentElement.setAttribute('data-theme', 'atelier')
    document.documentElement.style.colorScheme = t === 'dark' ? 'dark' : 'light'
  }, theme)
  await page.waitForTimeout(300)
  await page.evaluate(() => {
    const save = Array.from(document.querySelectorAll('button')).find((b) =>
      /save options/i.test(b.textContent ?? ''),
    )
    save?.click()
  })
  await page.waitForTimeout(900)
  const found = await page.evaluate(() => {
    const line = Array.from(document.querySelectorAll('p, div, span')).find((n) =>
      /save the options|request failed/i.test(n.textContent ?? ''),
    )
    if (line) {
      let node = line
      while (node) {
        if (node.scrollHeight > node.clientHeight + 4) node.scrollTop = node.scrollHeight
        node = node.parentElement
      }
    }
    return line ? line.textContent : null
  })
  const file = `/downloads/decksave-after-390-${theme}.png`
  // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
  // the font load is the right family at the wrong weight, which looks entirely right.
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: file })
  console.log(theme, JSON.stringify(found), '->', file)
  await page.close()
}
await browser.close()
