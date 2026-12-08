import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
for (const lang of ['ar', 'en']) {
  const page = await browser.newPage({ viewport: { width: 360, height: 900 }, deviceScaleFactor: 2 })
  await page.goto('file://' + path.resolve('render-preview/leagues.html') + '?lang=' + lang, { waitUntil: 'load' })
  await page.waitForTimeout(2500)
  const lines = await page.evaluate(() => document.body.innerText.split('\n').map((s) => s.trim()).filter(Boolean))
  const idx = lines.findIndex((l) => /error|خطأ|went wrong|loadLeagues|failed/i.test(l))
  console.log(lang, JSON.stringify(lines.slice(Math.max(0, idx - 1), idx + 3)))
  await page.close()
}
await browser.close()
