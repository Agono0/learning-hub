import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
for (const lang of ['en', 'ar']) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)))
  await page.goto('file://' + path.resolve('render-preview/vault-history-shell.html') + '?state=pin&lang=' + lang, { waitUntil: 'load' })
  await page.waitForTimeout(2500)
  const pins = await page.$$eval('[data-testid="vault-history-pin"]', (els) => els.map((e) => e.textContent?.trim()))
  await page.screenshot({ path: '/downloads/vault-pin-' + lang + '.png' })
  console.log(lang, JSON.stringify({ pinLabels: pins, errors: errors.slice(0, 1) }))
  await page.close()
}
await browser.close()
