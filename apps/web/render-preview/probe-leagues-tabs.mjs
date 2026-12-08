import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
const out = {}
for (const [tab, file] of [['الترتيب', 'leagues-standings-ar-360.png'], ['البطولات', 'leagues-tournaments-ar-360.png']]) {
  const page = await browser.newPage({ viewport: { width: 360, height: 900 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 140)))
  await page.goto('file://' + path.resolve('render-preview/leagues.html') + '?lang=ar', { waitUntil: 'load' })
  await page.waitForTimeout(1800)
  await page.getByRole('tab', { name: tab }).click()
  await page.waitForTimeout(1000)
  const body = await page.evaluate(() => document.body.innerText)
  const geo = await page.evaluate(() => ({ dir: document.documentElement.dir, doc: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }))
  await page.screenshot({ path: '/downloads/' + file, fullPage: false })
  out[tab] = {
    arabic: ['اختر دوريًا', 'أنشئ دوريًا أو اختره من تبويب النظرة العامة أولًا.', 'البطولات في', 'لا توجد بطولات بعد'].filter((s) => body.includes(s)),
    english: ['Pick a league', 'No tournaments yet', 'Tournaments in'].filter((s) => body.includes(s)),
    sideways: geo.doc > geo.client + 1,
    dir: geo.dir,
    errors: errors.slice(0, 2),
    file: '/downloads/' + file,
  }
  await page.close()
}
console.log(JSON.stringify(out, null, 1))
await browser.close()
