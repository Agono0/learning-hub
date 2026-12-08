import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
const page = await browser.newPage({ viewport: { width: 360, height: 900 }, deviceScaleFactor: 2 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 140)))
await page.goto('file://' + path.resolve('render-preview/leagues.html') + '?lang=ar', { waitUntil: 'load' })
await page.waitForTimeout(2500)
const body = await page.evaluate(() => document.body.innerText)
const geo = await page.evaluate(() => ({ dir: document.documentElement.dir, doc: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }))
await page.screenshot({ path: '/downloads/leagues-banner-ar-360.png', fullPage: false })
const en = ['Something went wrong', 'failed to load leagues']
console.log(JSON.stringify({
  arabicBanner: ['حدث خطأ ما', 'تعذّر تحميل الدوريات'].filter((s) => body.includes(s)),
  englishLeft: en.filter((s) => body.includes(s)),
  sideways: geo.doc > geo.client + 1, dir: geo.dir, errors: errors.slice(0, 2),
}, null, 1))
await browser.close()
