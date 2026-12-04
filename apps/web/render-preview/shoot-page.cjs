const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch()
  for (const [width, height, label] of [
    [1280, 900, '1280'],
    [360, 800, '360'],
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })
    const page = await context.newPage()
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)))
    await page.goto(`file://${path.join(__dirname, 'page.html')}`, { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    const probe = await page.evaluate(() => {
      const doc = document.documentElement
      const heads = [...document.querySelectorAll('h1,h2,h3')]
        .map((h) => (h.textContent || '').trim().slice(0, 40))
        .filter(Boolean)
      return {
        doc: [doc.scrollWidth, doc.clientWidth],
        docHeight: doc.scrollHeight,
        headings: heads.slice(0, 14),
        rootEmpty: (document.getElementById('root').innerHTML || '').length < 50,
        alerts: [...document.querySelectorAll('[role=alert]')]
          .map((a) => a.textContent.slice(0, 80))
          .slice(0, 4),
      }
    })
    await page.screenshot({ path: `/downloads/page-billing-${label}.png`, fullPage: true })
    console.log(label, JSON.stringify(probe))
    if (errors.length) console.log(' errors:', JSON.stringify(errors.slice(0, 3)))
    await context.close()
  }
  await browser.close()
})()
