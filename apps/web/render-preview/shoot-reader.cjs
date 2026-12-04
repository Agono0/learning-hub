/**
 * Screenshots /reading/book/<id> from the running dev server, in both flows, at 2x.
 * Usage: SOURCE_ID=3 node render-preview/shoot-reader.cjs
 */
const { chromium } = require('playwright')

const BASE = process.env.BASE || 'http://localhost:3100'
const SOURCE_ID = process.env.SOURCE_ID || '1'
const STATE = process.env.STATE || '/tmp/ui-owner-3100.json'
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
        storageState: STATE,
        locale: 'ar',
      })
      const page = await context.newPage()
      page.setDefaultTimeout(110000)
      page.setDefaultNavigationTimeout(110000)
      const errors = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
      })
      await page.goto(`${BASE}/reading/book/${SOURCE_ID}`, { waitUntil: 'domcontentloaded' })
      // The reader paints after its book + marks queries settle.
      await page.waitForSelector('[data-reader-direction]', { timeout: 90000 }).catch(() => {})
      await page.waitForTimeout(1200)
      const toggle = page.locator(`[data-testid="reader-flow-${flow}"]`)
      if (await toggle.count()) {
        await toggle
          .first()
          .click()
          .catch(() => {})
        await page.waitForTimeout(600)
      } else {
        console.log(`flow toggle ${flow} not present`)
      }
      const probe = await page.evaluate(() => {
        const nav = document.querySelector('[data-reader-direction]')
        const notes = document.querySelector('[data-reader-notes]')
        const text = document.body.innerText
        const el = document.querySelector('[data-reader-scroll]')
        return {
          flow: document.querySelector('[data-flow]')?.getAttribute('data-flow') ?? null,
          dir: nav?.getAttribute('dir') ?? null,
          docScroll: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
          readerBox: el ? [el.scrollWidth, el.clientWidth] : null,
          docHeight: document.documentElement.scrollHeight,
          notes: notes ? notes.innerText.replace(/\s+/g, ' ').slice(0, 160) : null,
          hasLostMarks: /cannot place|لا يستطيع|مكانها/i.test(text),
          lostMarksText:
            (text.match(/(Marks this copy cannot place|Marks?[^\n]{0,40}cannot place)/i) ||
              [])[0] || null,
          bodyStart: text.replace(/\s+/g, ' ').slice(0, 220),
        }
      })
      await page.screenshot({
        path: `/downloads/reader-${flow}-${label}-light.png`,
        fullPage: true,
      })
      console.log(
        flow,
        label,
        JSON.stringify(probe),
        errors.length ? 'console-errors:' + JSON.stringify(errors.slice(0, 3)) : '',
      )
      await context.close()
    }
  }
  await browser.close()
})()
