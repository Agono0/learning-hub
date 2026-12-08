// node shoot-disc-rows.mjs --as teacher --lang ar --out /downloads
import path from 'node:path'
import { chromium } from 'playwright'
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const as = arg('as', 'teacher')
const lang = arg('lang', 'ar')
const out = arg('out', '/downloads')
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
const p = await ctx.newPage()
await p.goto(`file://${path.join(import.meta.dirname, 'discussion.html')}?as=${as}&lang=${lang}`)
await p.waitForTimeout(1200)
await p.evaluate(() => {
  document.documentElement.classList.add('dark')
  document.documentElement.dataset.theme = 'atelier'
})
await p.waitForTimeout(300)
const report = await p.evaluate(() => {
  const rows = [...document.querySelectorAll('[data-testid="lesson-discussion"] li > div')].filter(
    (el) => el.querySelector('button,select') && el.className.includes('flex-wrap'),
  )
  return rows.map((row, i) => {
    const kids = [...row.children].map((el) => {
      const r = el.getBoundingClientRect()
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || '').trim().slice(0, 24),
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
      }
    })
    const overlaps = []
    for (let a = 0; a < kids.length; a++)
      for (let c = a + 1; c < kids.length; c++) {
        const A = kids[a]
        const C = kids[c]
        const ox = Math.min(A.x + A.w, C.x + C.w) - Math.max(A.x, C.x)
        const oy = Math.min(A.y + A.h, C.y + C.h) - Math.max(A.y, C.y)
        if (ox > 1 && oy > 1) overlaps.push(`${A.text}|${C.text} ${ox}x${oy}`)
      }
    return { i, dir: getComputedStyle(row).direction, kids, overlaps }
  })
})
console.log(JSON.stringify(report, null, 1))
const rows = await p.$$('[data-testid="lesson-discussion"] li > div')
let n = 0
for (const r of rows) {
  if (!(await r.$('button,select'))) continue
  // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
  // the font load is the right family at the wrong weight, which looks entirely right.
  await r.evaluate(() => document.fonts.ready)
  await r.screenshot({ path: `${out}/row-${as}-${lang}-${n++}.png` }).catch(() => {})
}
console.log('rows shot', n)
await b.close()
