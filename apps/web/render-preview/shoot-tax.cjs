const path = require('node:path')
const { chromium } = require('playwright')

;(async () => {
  const browser = await chromium.launch()
  for (const [width, height, label] of [
    [1280, 900, '1280'],
    [390, 844, '390'],
  ]) {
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
      await page.goto(`file://${path.join(__dirname, 'tax.html')}`, { waitUntil: 'load' })
      await page.waitForTimeout(1200)
      const probe = await page.evaluate(() => {
        const panel = document.querySelector('.panel')
        const box = panel?.getBoundingClientRect()
        return {
          heading: (panel?.querySelector('h2,h3')?.textContent || '').trim(),
          panelWidth: box ? Math.round(box.width) : null,
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          text: (panel?.textContent || '').replace(/\s+/g, ' ').slice(0, 220),
        }
      })
      const out = path.join('/downloads', `tax-panel-${label}-${theme}.png`)
      await page.screenshot({ path: out, fullPage: true })
      console.log(JSON.stringify({ label, theme, out, errors, probe }))
      await context.close()
    }
  }
  await browser.close()
})()
