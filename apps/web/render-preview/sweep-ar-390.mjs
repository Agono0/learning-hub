import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const here = path.resolve('.')
const names = fs.readdirSync(here).filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, ''))
  .filter(n => fs.existsSync(path.join(here, n + '-bundle.js')) || (n === 'browser' && fs.existsSync(path.join(here, 'bundle.js'))))
const browser = await chromium.launch()
const outFile = '/tmp/sweep-ar-390.jsonl'
fs.writeFileSync(outFile, '')
async function shoot(route) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e).slice(0, 100)))
  let facts = {}
  try {
    await page.goto(`file://${here}/${route}.html?lang=ar`, { waitUntil: 'domcontentloaded', timeout: 8000 })
    await page.waitForTimeout(900)
    facts = await page.evaluate(() => ({
      dir: document.documentElement.dir || '(none)',
      lang: document.documentElement.lang || '(none)',
      fonts: document.documentElement.dataset.fonts ?? '(none)',
      h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 40),
      chars: (document.body.innerText || '').replace(/\s+/g, ' ').trim().length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    }))
    await page.screenshot({ path: `/downloads/ar390/${route}.png`, timeout: 8000 })
  } catch (e) { facts = { fail: String(e).slice(0, 80) } }
  try { await ctx.close() } catch {}
  fs.appendFileSync(outFile, JSON.stringify({ route, ...facts, errors: errors.slice(0, 2) }) + '\n')
}
fs.mkdirSync('/downloads/ar390', { recursive: true })
for (let i = 0; i < names.length; i += 5) await Promise.all(names.slice(i, i + 5).map(shoot))
await browser.close()
