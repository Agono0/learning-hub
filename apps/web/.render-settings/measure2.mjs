import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
await page.goto(`file://${path.resolve('/tmp/settings-shots', 'index.html')}?lang=en`)
await page.waitForTimeout(800)
const out = await page.evaluate(() => {
  const rows = []
  for (const input of document.querySelectorAll('input[inputmode="numeric"]')) {
    const r = input.getBoundingClientRect()
    const label = document.querySelector(`label[for="${input.id}"]`)
    const lr = label?.getBoundingClientRect()
    rows.push({ id: input.id, display: getComputedStyle(input).display, inputTop: Math.round(r.top), labelTop: lr ? Math.round(lr.top) : null, sameLine: lr ? Math.round(r.top) < Math.round(lr.bottom) : null })
  }
  return rows
})
console.log(JSON.stringify(out))
await browser.close()
