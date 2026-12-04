const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
  for (const [width, height, label] of [
    [1280, 900, '1280'],
    [390, 844, '390'],
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })
    const page = await context.newPage()
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)))
    await page.goto(`file://${path.join(__dirname, 'capacity.html')}`, { waitUntil: 'load' })
    await page.waitForTimeout(1800)
    const probe = await page.evaluate(() => {
      const doc = document.documentElement
      const heads = [...document.querySelectorAll('h1,h2,h3')]
        .map((h) => (h.textContent || '').trim().slice(0, 40))
        .filter(Boolean)
      const counts = {}
      for (const u of window.__fetchLog || []) {
        const k = String(u).split('?')[0]
        counts[k] = (counts[k] || 0) + 1
      }
      return {
        doc: [doc.scrollWidth, doc.clientWidth],
        docHeight: doc.scrollHeight,
        headings: heads.slice(0, 16),
        rootEmpty: (document.getElementById('root').innerHTML || '').length < 50,
        fetches: counts,
        total: (window.__fetchLog || []).length,
      }
    })
    await page.screenshot({ path: `/downloads/diagnostics-capacity-${label}.png`, fullPage: true })
    console.log(label, JSON.stringify(probe, null, 1))
    if (errors.length) console.log(' errors:', JSON.stringify(errors.slice(0, 4)))
    await context.close()
  }
  await browser.close()
})()
