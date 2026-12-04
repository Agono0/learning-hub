const path = require('node:path')
const { chromium } = require('playwright')

const shots = [
  [1280, 900, '1280'],
  [360, 800, '360'],
]

;(async () => {
  const browser = await chromium.launch()
  for (const [width, height, label] of shots) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 2,
        colorScheme: theme,
      })
      const page = await context.newPage()
      page.setDefaultTimeout(30000)
      const errors = []
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 160))
      })
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)))
      await page.goto(`file://${path.join(__dirname, 'billing.html')}`, { waitUntil: 'load' })
      await page.waitForTimeout(1200)
      const probe = await page.evaluate(() => {
        const doc = document.documentElement
        const sections = [...document.querySelectorAll('section')].map((s) => ({
          heading: (s.querySelector('h2,h3')?.textContent || '').trim().slice(0, 48),
          w: Math.round(s.getBoundingClientRect().width),
        }))
        const wide = [...document.querySelectorAll('*')]
          .filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
          .slice(0, 6)
          .map((el) => ({
            tag: el.tagName,
            cls: (el.className || '').toString().slice(0, 50),
            scrollW: el.scrollWidth,
            clientW: el.clientWidth,
          }))
        const tables = [...document.querySelectorAll('table')].map((t) => ({
          cols: t.querySelectorAll('thead th').length,
          rows: t.querySelectorAll('tbody tr').length,
          w: Math.round(t.getBoundingClientRect().width),
        }))
        return {
          doc: [doc.scrollWidth, doc.clientWidth],
          docHeight: doc.scrollHeight,
          sectionCount: sections.length,
          sections,
          overflow: wide,
          tables,
          rawKeys: (document.body.innerText.match(/\bbilling\.[a-zA-Z0-9_.]+/g) || []).slice(0, 6),
          emptyish: /No quotes|No invoices|No claims|not configured|Loading/i.test(
            document.body.innerText,
          ),
        }
      })
      await page.screenshot({ path: `/downloads/billing-${label}-${theme}.png`, fullPage: true })
      console.log(label, theme, JSON.stringify(probe))
      if (errors.length) console.log('  errors:', JSON.stringify(errors.slice(0, 4)))
      await context.close()
    }
  }
  await browser.close()
})()
