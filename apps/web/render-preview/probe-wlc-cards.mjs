import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
for (const width of [360, 1280]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 })
  await page.goto('file://' + path.resolve('render-preview/wlc-ar.html') + '?lang=ar&theme=light&state=fresh', { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  const overflow = await page.evaluate(() => {
    const out = []
    for (const el of document.querySelectorAll('*')) {
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
        const t = (el.textContent ?? '').trim().slice(0, 40)
        if (t) out.push({ tag: el.tagName, cls: String(el.className).slice(0, 30), t })
      }
    }
    return out.slice(0, 8)
  })
  const cards = await page.evaluate(() => {
    const out = []
    for (const el of document.querySelectorAll('[class*="card"], li, section')) {
      const t = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (t.length > 12 && t.length < 120) out.push(t)
    }
    return [...new Set(out)].slice(0, 14)
  })
  console.log('width', width, 'overflow', JSON.stringify(overflow))
  console.log('width', width, 'cards', JSON.stringify(cards))
  await page.close()
}
await browser.close()
