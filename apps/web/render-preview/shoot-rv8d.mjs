#!/usr/bin/env node
/** RV-8 S31 runner: node render-preview/build.mjs rv8d && node render-preview/shoot-rv8d.mjs --out DIR [--only /weekly] */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/rv8d')
const only = arg('only', '')
const src = fs.readFileSync(path.join(import.meta.dirname, 'rv8d-entry.tsx'), 'utf8')
let routes = [...src.matchAll(/^ {2}'(\/[^']*)': P\d+,/gm)].map((m) => m[1])
if (only) routes = routes.filter((r) => only.split(',').includes(r))
fs.mkdirSync(out, { recursive: true })
const page0 = 'file://' + path.join(import.meta.dirname, 'rv8d.html')
const browser = await chromium.launch(
  process.env.BROWSER_RENDER_CHROME ? { executablePath: process.env.BROWSER_RENDER_CHROME } : {},
)
for (const route of routes)
  for (const width of [360, 1280])
    for (const theme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 } })
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
      await page.addInitScript((t) => {
        document.addEventListener('DOMContentLoaded', () =>
          document.documentElement.classList.toggle('dark', t === 'dark'),
        )
      }, theme)
      await page.goto(`${page0}#${route}`)
      await page.waitForTimeout(900)
      const m = await page.evaluate(() => {
        const t = document.getElementById('root')?.innerText || ''
        return {
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          h: document.documentElement.scrollHeight,
          text: t.replace(/\s+/g, ' ').slice(0, 300),
          rawKeys: (t.match(/\b[a-z]+(\.[a-z0-9-]+){2,}\b/g) || []).slice(0, 5),
        }
      })
      const file = `${route.replace(/\W+/g, '_').replace(/^_/, '')}-${width}-${theme}.png`
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: path.join(out, file), fullPage: true })
      fs.appendFileSync(
        path.join(out, 'report.jsonl'),
        JSON.stringify({ file, ...m, errors: errors.slice(0, 3) }) + '\n',
      )
      await ctx.close()
    }
await browser.close()
