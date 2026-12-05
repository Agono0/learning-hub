/**
 * Overflow probe: for each page, language, text size and width, load the built bundle (build.mjs),
 * and report document scrollWidth against innerWidth plus the extreme element edges, so a control
 * hanging off the left edge in RTL (which does not always raise scrollWidth) is still caught.
 * Elements inside a horizontal scroller are not counted. From apps/web:
 *   node .render-preview/overflow/probe.mjs <builtDir> <outDir>
 */
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const [dir, outDir] = process.argv.slice(2)
fs.mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const rows = []
for (const page of ['resurface', 'integrity'])
  for (const lang of ['en', 'ar'])
    for (const scale of ['default', 'xlarge'])
      for (const width of [360, 1280]) {
        const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' })
        const p = await ctx.newPage()
        await p.goto(`file://${path.resolve(dir, 'index.html')}?page=${page}&lang=${lang}&scale=${scale}`)
        await p.waitForTimeout(700)
        // Open the undo offer too, so its row is measured (resurface only).
        if (page === 'resurface') {
          const discard = p.locator('button', { hasText: /^(Discard|استبعاد|تجاهل)/ }).first()
          if (await discard.count()) { await discard.click().catch(() => {}); await p.waitForTimeout(200) }
        }
        const m = await p.evaluate(() => {
          const vw = innerWidth
          const root = getComputedStyle(document.documentElement).fontSize
          const scroller = (el) => {
            for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
              const o = getComputedStyle(n).overflowX
              if (o === 'auto' || o === 'scroll' || o === 'hidden') return true
            }
            return false
          }
          let minLeft = Infinity, maxRight = -Infinity, worst = null
          for (const el of document.querySelectorAll('main *')) {
            const r = el.getBoundingClientRect()
            if (!r.width || !r.height || scroller(el)) continue
            if (r.left < minLeft) minLeft = r.left
            if (r.right > maxRight) { maxRight = r.right }
            if ((r.right > vw + 0.5 || r.left < -0.5) && !worst)
              worst = `${el.tagName}.${String(el.className).split(' ').slice(0, 3).join('.')} "${(el.textContent || '').trim().slice(0, 30)}" L${r.left | 0} R${r.right | 0}`
          }
          return {
            lang: document.documentElement.lang, dir: document.documentElement.dir,
            scale: document.documentElement.getAttribute('data-lh-font-scale'), root,
            scrollWidth: document.documentElement.scrollWidth, innerWidth: vw,
            minLeft: Math.round(minLeft), maxRight: Math.round(maxRight), worst,
          }
        })
        const ok = m.scrollWidth <= m.innerWidth && m.minLeft >= 0 && m.maxRight <= m.innerWidth
        const row = { page, lang, scale, width, ...m, ok }
        rows.push(row)
        console.log(`${ok ? 'OK  ' : 'FAIL'} ${page} ${lang} ${scale} ${width}: sw ${m.scrollWidth} min ${m.minLeft} max ${m.maxRight} root ${m.root} attr=${m.scale}${m.worst ? ' <- ' + m.worst : ''}`)
        await p.screenshot({ path: path.join(outDir, `${page}-${lang}-${scale}-${width}.png`), fullPage: true })
        await ctx.close()
      }
fs.writeFileSync(path.join(outDir, 'widths.json'), JSON.stringify(rows, null, 1))
await browser.close()
process.exit(rows.every((r) => r.ok) ? 0 : 1)
