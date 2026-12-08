import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const here = path.resolve('.')
const files = fs.readdirSync(here).filter(f => f.endsWith(".html"))
const withBundle = files.map(f => f.replace(/\.html$/, '')).filter(n => fs.existsSync(path.join(here, n + '-bundle.js')) || (n === 'browser' && fs.existsSync(path.join(here, 'bundle.js'))))
const browser = await chromium.launch()
const out = []
async function shoot(route) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e).slice(0, 120)))
  let facts = {}
  try {
    await page.goto(`file://${here}/${route}.html?lang=ar`, { waitUntil: 'load', timeout: 15000 })
    await page.waitForTimeout(1300)
    facts = await page.evaluate(() => ({
      dir: document.documentElement.dir || '(none)',
      lang: document.documentElement.lang || '(none)',
      fonts: document.documentElement.dataset.fonts ?? '(none)',
      h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 50),
      chars: (document.body.innerText || '').replace(/\s+/g, ' ').trim().length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    }))
    await page.screenshot({ path: `/downloads/ar390/${route}.png` })
  } catch (e) { facts = { fail: String(e).slice(0, 100) } }
  await ctx.close()
  return { route, ...facts, errors: errors.slice(0, 2) }
}
fs.mkdirSync('/downloads/ar390', { recursive: true })
for (let i = 0; i < withBundle.length; i += 6) {
  out.push(...await Promise.all(withBundle.slice(i, i + 6).map(shoot)))
}
fs.writeFileSync('/tmp/sweep.jsonl', out.map(o => JSON.stringify(o)).join('\n'))
console.log('SHOT', out.length)
console.log('notRTL', out.filter(o => o.dir !== 'rtl').map(o => o.route).join(',') || 'none')
console.log('overflow', out.filter(o => o.overflow > 1).map(o => `${o.route}:${o.overflow}`).join(',') || 'none')
console.log('pageerrors', out.filter(o => o.errors?.length).map(o => `${o.route}:${o.errors[0]}`).join(' | ') || 'none')
console.log('blank', out.filter(o => o.chars !== undefined && o.chars < 20).map(o => o.route).join(',') || 'none')
console.log('stampFallback', out.filter(o => (o.fonts || '').includes('fallback')).map(o => `${o.route}:${o.fonts}`).join(' | ') || 'none')
console.log('failed', out.filter(o => o.fail).map(o => `${o.route}:${o.fail}`).join(' | ') || 'none')
await browser.close()
