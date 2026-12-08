import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
for (const fa of ['0', '600']) {
  const page = await browser.newPage({ viewport: { width: 360, height: 900 }, deviceScaleFactor: 2 })
  await page.goto('file://' + path.resolve('render-preview/leagues.html') + '?lang=ar&failAfter=' + fa, { waitUntil: 'load' })
  await page.waitForTimeout(3000)
  const lines = await page.evaluate(() => document.body.innerText.split('\n').map((s) => s.trim()).filter(Boolean))
  const i = lines.findIndex((l) => /خطأ|loadLeagues|failed/i.test(l))
  console.log('failAfter=' + fa, JSON.stringify(lines.slice(Math.max(0, i - 1), i + 2)))
  if (fa === '600') await page.screenshot({ path: '/downloads/leagues-banner-ar-360.png' })
  await page.close()
}
await browser.close()
