import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const page = await ctx.newPage()
page.on('console', (m) => console.log('console:', m.type(), m.text().slice(0, 300)))
page.on('pageerror', (e) => console.log('pageerror:', String(e).slice(0, 500)))
await page.goto(`file://${path.resolve('/tmp/settings-shots', 'index.html')}?lang=en`)
await page.waitForTimeout(1500)
console.log('root html length:', await page.evaluate(() => document.getElementById('root')?.innerHTML.length ?? -1))
await browser.close()
