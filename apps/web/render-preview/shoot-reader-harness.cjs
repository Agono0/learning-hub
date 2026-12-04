/**
 * Photographs the reader harness (file://reader.html) in both flows at 2x.
 * node render-preview/shoot-reader-harness.cjs
 */
const path = require('node:path')
const { chromium } = require('playwright')

const shots = [
  [1280, 900, '1280'],
  [360, 800, '360'],
]
const flows = (process.env.FLOWS || 'scroll,paged').split(',')

;(async () => {
  const browser = await chromium.launch()
  for (const flow of flows) {
    for (const [width, height, label] of shots) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 2,
        locale: 'ar',
      })
      const page = await context.newPage()
      page.setDefaultTimeout(30000)
      const errors = []
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 160))
      })
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 160)))
      await page.goto(`file://${path.join(__dirname, 'reader.html')}`, { waitUntil: 'load' })
      await page.waitForSelector('[data-reader-direction]', { timeout: 30000 })
      await page.waitForTimeout(500)
      const toggle = page.locator(`[data-testid="reader-flow-${flow}"]`)
      if (await toggle.count()) {
        await toggle.first().click()
        await page.waitForTimeout(700)
      } else {
        console.log('MISSING flow toggle', flow)
      }
      const probe = await page.evaluate(() => {
        const doc = document.documentElement
        const reader = document.querySelector('[data-reader-direction]')
        const notes = document.querySelector('[data-reader-notes]')
        const scroller = document.querySelector('[data-reader-scroll]')
        const lost = document.querySelector('[data-reader-lost-marks], [data-lost-marks]')
        const text = document.body.innerText
        return {
          flow: document.querySelector('[data-flow]')?.getAttribute('data-flow') ?? null,
          dir: reader?.getAttribute('dir') ?? null,
          doc: [doc.scrollWidth, doc.clientWidth],
          scroller: scroller ? [scroller.scrollWidth, scroller.clientWidth] : null,
          docHeight: doc.scrollHeight,
          notesText: notes ? notes.innerText.replace(/\s+/g, ' ').slice(0, 200) : null,
          lostMarks: lost ? lost.innerText.replace(/\s+/g, ' ').slice(0, 240) : null,
          lostPresent: /cannot place/i.test(text),
          firstLine: text.replace(/\s+/g, ' ').slice(0, 200),
          bodyRunDirs: Array.from(document.querySelectorAll('[data-run]'))
            .slice(0, 8)
            .map((el) => el.getAttribute('dir') + ':' + el.textContent.slice(0, 12)),
        }
      })
      await page.screenshot({
        path: `/downloads/reader-${flow}-${label}-light.png`,
        fullPage: true,
      })
      console.log(flow, label, JSON.stringify(probe))
      if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 4)))
      await context.close()
    }
  }
  await browser.close()
})()
