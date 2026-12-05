/**
 * Photographs the shortcut sheet in each shell at 360 and 1280 (AMB-2 of board #2065): the tab
 * and desktop shells show keycaps, the phone shell shows the menu path instead, and nothing
 * overflows at 360.
 *
 *   node render-preview/shoot-shortcut-sheet.cjs [--out DIR]
 */
const path = require('node:path')
const { chromium } = require('playwright')

const outFlag = process.argv.indexOf('--out')
const outDir = outFlag >= 0 ? path.resolve(process.argv[outFlag + 1]) : '/downloads'
const shells = ['tab', 'desktop', 'phone']
const widths = [360, 1280]

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  })
  let problems = 0
  for (const shell of shells) {
    for (const width of widths) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        deviceScaleFactor: 2,
      })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)))
      await page.goto(`file://${path.join(__dirname, 'shortcut-sheet.html')}?shell=${shell}`, {
        waitUntil: 'load',
      })
      await page.waitForTimeout(400)
      const probe = await page.evaluate(() => {
        const doc = document.documentElement
        return {
          overflow: doc.scrollWidth - doc.clientWidth,
          keycaps: document.querySelectorAll('kbd').length,
          menuPaths: document.querySelectorAll('[data-testid^="help-menu-path-"]').length,
          menuText: [...document.querySelectorAll('[data-testid^="help-menu-path-"]')]
            .map((el) => el.textContent)
            .slice(0, 3),
        }
      })
      const name = `shortcut-sheet-${shell}-${width}.png`
      await page.screenshot({ path: path.join(outDir, name), fullPage: true })
      if (probe.overflow > 1) problems += 1
      if (shell === 'phone' && probe.keycaps > 0) problems += 1
      if (shell !== 'phone' && probe.keycaps === 0) problems += 1
      console.log(
        `${shell} ${width}px: overflow=${probe.overflow}px keycaps=${probe.keycaps} menuPaths=${probe.menuPaths} ${JSON.stringify(probe.menuText)} ${name}`,
      )
      if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 3)))
      await context.close()
    }
  }
  await browser.close()
  console.log(problems === 0 ? '\nsheet clean' : `\n${problems} problem(s)`)
  process.exit(problems === 0 ? 0 : 1)
})()
