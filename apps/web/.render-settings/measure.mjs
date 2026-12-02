import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
await page.goto(`file://${path.resolve('/tmp/settings-shots', 'index.html')}?lang=en`)
await page.waitForTimeout(800)
const rows = await page.evaluate(() => {
  const out = []
  for (const span of document.querySelectorAll('span[aria-hidden]')) {
    const txt = (span.textContent || '').trim()
    if (txt !== 'On' && txt !== 'Off') continue
    const r = span.getBoundingClientRect()
    const cs = getComputedStyle(span)
    out.push({ txt, left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), align: cs.textAlign, cls: span.className })
  }
  return out
})
console.log(JSON.stringify(rows, null, 1))
await browser.close()
