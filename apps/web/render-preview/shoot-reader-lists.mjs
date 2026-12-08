import { chromium } from 'playwright'
import fs from 'node:fs'
const HERE = '/home/sandbox/lh/apps/web/render-preview'
const OUT = '/tmp/shots'
fs.mkdirSync(OUT, { recursive: true })
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
const ctx = await b.newContext({ viewport: { width: 390, height: 900 } })
const p = await ctx.newPage()
const errs = []
p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))
await p.goto(`file://${HERE}/reader-lists.html`, { waitUntil: 'load' })
await p.waitForTimeout(1200)
const probe = await p.evaluate(() => {
  const lists = [...document.querySelectorAll('ul, ol')].map((el) => ({
    tag: el.tagName.toLowerCase(),
    cls: el.className,
    items: [...el.querySelectorAll(':scope > li')].map((li) => li.textContent.trim().slice(0, 40)),
  }))
  return { lists, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }
})
// Wait for the vendored faces before the pixels are taken (#8044): a shot that races
// the font load is the right family at the wrong weight, which looks entirely right.
await p.evaluate(() => document.fonts.ready)
await p.screenshot({ path: `${OUT}/reader-lists-390.png`, fullPage: true })
console.log('errors:', errs)
console.log('lists:', JSON.stringify(probe.lists, null, 1))
console.log('text:', probe.text)
await b.close()
