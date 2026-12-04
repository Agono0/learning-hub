const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => console.log('STACK:\n' + (e.stack || String(e)).slice(0, 1200)))
  await page.goto(`file://${path.join(__dirname, 'admin.html')}`, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  await browser.close()
})()
