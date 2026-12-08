import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
const page = await browser.newPage({ viewport: { width: 360, height: 900 } })
await page.goto('file://' + path.resolve('render-preview/leagues.html') + '?lang=ar', { waitUntil: 'load' })
await page.waitForTimeout(2500)
const out = await page.evaluate(() => {
  const reg = globalThis[Symbol.for('learning-hub.i18n.catalogs')]
  if (!reg) return { reg: false }
  const keys = ['leagues.page.error.title', 'leagues.page.error.loadLeagues', 'leagues.page.practice.title']
  const pick = (cat) => Object.fromEntries(keys.map((k) => [k, cat?.[k] ?? null]))
  return { reg: true, loaded: [...reg.loaded], ar: pick(reg.catalogs.ar), en: pick(reg.catalogs.en) }
})
console.log(JSON.stringify(out, null, 1))
await browser.close()
