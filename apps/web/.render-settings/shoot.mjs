import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
const [outDir, ...specs] = process.argv.slice(2)
fs.mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
for (const spec of specs) {
  const [w, h, lang, ...flags] = spec.split(':')
  const dark = flags.includes('dark')
  const ctx = await browser.newContext({
    viewport: { width: Number(w), height: Number(h) },
    deviceScaleFactor: 2,
    colorScheme: dark ? 'dark' : 'light',
  })
  const page = await ctx.newPage()
  await page.goto(`file://${path.resolve(outDir, 'index.html')}?lang=${lang}`)
  if (dark) await page.evaluate(() => document.documentElement.classList.add('dark'))
  await page.waitForTimeout(900)
  const name = `${lang}-${w}x${h}${dark ? '-dark' : '-light'}.png`
  await page.screenshot({ path: path.join(outDir, name), fullPage: true })
  console.log(name)
  await ctx.close()
}
await browser.close()
