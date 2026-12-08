import { chromium } from 'playwright'
import path from 'node:path'

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
for (const lang of ['en', 'ar']) {
  const page = await browser.newPage({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
  await page.goto(
    'file://' + path.resolve('render-preview/permissions.html') + '?lang=' + lang,
    { waitUntil: 'load' },
  )
  await page.waitForTimeout(2500)
  const text = await page.evaluate(() => document.body.innerText.trim())
  await page.screenshot({ path: `/downloads/permission-nudge-${lang}-360.png`, fullPage: true })
  const latinSentence = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^[A-Za-z][A-Za-z ,.'’—-]{18,}$/.test(l))
  console.log(lang, JSON.stringify({ text: text.slice(0, 400), latinSentence, errors: errors.slice(0, 2) }))
  await page.close()
}
await browser.close()
