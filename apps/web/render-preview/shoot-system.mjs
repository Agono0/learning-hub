#!/usr/bin/env node
/**
 * RV-6 runner: photographs system-entry.tsx once per route, width and theme.
 *   node render-preview/build.mjs system
 *   node render-preview/shoot-system.mjs --out DIR [--only /billing,/terms]
 * Writes DIR/<route>-<width>-<theme>.png and DIR/system-report.json (overflow, console errors, text size).
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/system-shots')
const only = arg('only', '')
const src = fs.readFileSync(path.join(import.meta.dirname, 'system-entry.tsx'), 'utf8')
let routes = [...src.matchAll(/^ {2}'(\/[^']*)': P\d+,/gm)].map((m) => m[1])
if (only) routes = routes.filter((r) => only.split(',').includes(r))
fs.mkdirSync(out, { recursive: true })
const page0 = 'file://' + path.join(import.meta.dirname, 'system.html')
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const report = []
for (const route of routes)
  for (const width of [360, 1280])
    for (const theme of ['light', 'dark']) {
      const fname = `${route.replace(/\W+/g, '_').replace(/^_/, '')}-${width}-${theme}.png`
      if (
        fs.existsSync(path.join(out, fname)) &&
        fs.existsSync(path.join(out, 'report.jsonl')) &&
        fs.readFileSync(path.join(out, 'report.jsonl'), 'utf8').includes(`"file":"${fname}"`)
      )
        continue
      const ctx = await browser.newContext({ viewport: { width, height: 800 } })
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)))
      await page.addInitScript((t) => {
        document.addEventListener('DOMContentLoaded', () =>
          document.documentElement.classList.toggle('dark', t === 'dark'),
        )
      }, theme)
      await page.goto(`${page0}#${route}`)
      await page.waitForTimeout(700)
      const m = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        textLen: (document.getElementById('root')?.innerText || '').length,
        head: (document.getElementById('root')?.innerText || '').replace(/\s+/g, ' ').slice(0, 140),
        rawKeys: (
          (document.getElementById('root')?.innerText || '').match(
            /\b[a-z]+(\.[a-z0-9-]+){2,}\b/g,
          ) || []
        ).slice(0, 5),
      }))
      const file = `${route.replace(/\W+/g, '_').replace(/^_/, '')}-${width}-${theme}.png`
      await page.screenshot({ path: path.join(out, file), fullPage: true })
      report.push({
        route,
        width,
        theme,
        file,
        ...m,
        sideways: m.sw > m.cw,
        errors: errors.slice(0, 3),
      })
      fs.appendFileSync(
        path.join(out, 'report.jsonl'),
        JSON.stringify(report[report.length - 1]) + '\n',
      )
      await ctx.close()
    }
await browser.close()
fs.writeFileSync(
  path.join(
    out,
    'system-report' + (only ? '-' + only.replace(/\W+/g, '_').slice(0, 40) : '') + '.json',
  ),
  JSON.stringify(report, null, 1),
)
console.log(`${report.length} shots`)
