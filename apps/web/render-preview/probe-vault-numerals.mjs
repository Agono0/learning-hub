import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
for (const lang of ['en', 'ar']) {
  const page = await browser.newPage({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 140)))
  await page.goto('file://' + path.resolve('render-preview/vault-history-shell.html') + '?state=pin&lang=' + lang, { waitUntil: 'load' })
  await page.waitForTimeout(2500)
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim())
  await page.screenshot({ path: `/downloads/vault-numerals-${lang}-360.png`, fullPage: true })
  const western = (text.match(/[0-9]/g) ?? []).length
  const arabic = (text.match(/[\u0660-\u0669]/g) ?? []).length
  const countLines = text.split(/(?=[vV]\d|نسخة)/).filter((l) => /نسخة|version|Version|pinned|مثبتة/.test(l)).slice(0, 3)
  console.log(lang, JSON.stringify({ westernDigits: western, arabicIndicDigits: arabic, sample: text.slice(0, 260), countLines, errors: errors.slice(0, 2) }))
  await page.close()
}
await browser.close()
