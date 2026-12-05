/**
 * Photograph the /sites fixture. From apps/web:
 *   node .render-preview/sites-empty/shoot.mjs <dir> <w:h:lang:theme>...
 */
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const [dir, ...specs] = process.argv.slice(2)
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
for (const spec of specs) {
  const [w, h, lang, theme, ws] = spec.split(':')
  const ctx = await browser.newContext({
    viewport: { width: Number(w), height: Number(h) },
    deviceScaleFactor: 2,
  })
  const page = await ctx.newPage()
  await page.goto(`file://${path.resolve(dir, 'index.html')}?lang=${lang}&theme=${theme}&ws=${ws ?? 'ok'}`)
  await page.waitForTimeout(900)
  const report = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim())
    const field = document.querySelector('.shape-field')
    const shapes = document.querySelectorAll('.shape-field__item').length
    const fieldDisplay = field ? getComputedStyle(field).display : 'absent'
    const empty = document.querySelector('[role="status"]')
    return {
      buttons,
      shapes,
      fieldDisplay,
      text: (document.body.innerText || '').replace(/\n{2,}/g, '\n').slice(0, 600),
      bodyHeight: document.body.scrollHeight,
      hasStatusFallback: Boolean(empty),
    }
  })
  console.log(`${lang}-${theme}-${w}-${ws ?? 'ok'}:`, JSON.stringify(report))
  await page.screenshot({ path: path.join(dir, `${lang}-${theme}-${w}-${ws ?? 'ok'}.png`), fullPage: false })
  await ctx.close()
}
await browser.close()
