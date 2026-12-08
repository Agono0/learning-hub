#!/usr/bin/env node
/**
 * S45 runner: photographs s45-entry.tsx once per route, width and theme, in Arabic RTL.
 *   node render-preview/build.mjs s45
 *   node render-preview/shoot-s45.mjs --out DIR [--only /weekly,/cards] [--themes light,dark]
 * Writes DIR/<route>-<width>-<theme>-ar.png and appends probes to DIR/report.jsonl.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/s45-shots')
const only = arg('only', '')
const themes = arg('themes', 'light,dark').split(',')
const widths = arg('widths', '360,1280').split(',').map(Number)
const lang = arg('lang', 'ar')
const dir = lang === 'ar' ? 'rtl' : 'ltr'
const src = fs.readFileSync(path.join(import.meta.dirname, 's45-entry.tsx'), 'utf8')
let routes = [...src.matchAll(/^ {2}'(\/[^']*)': P\d+,/gm)].map((m) => m[1])
if (only) routes = routes.filter((r) => only.split(',').includes(r))
fs.mkdirSync(out, { recursive: true })
const page0 = 'file://' + path.join(import.meta.dirname, 's45.html')
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const report = []
for (const route of routes)
  for (const width of widths)
    for (const theme of themes) {
      const fname = `${route.replace(/\W+/g, '_').replace(/^_/, '')}-${width}-${theme}-${lang}.png`
      const ctx = await browser.newContext({ viewport: { width, height: 800 } })
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
      await page.addInitScript(
        ({ t, l, d }) => {
          try {
            window.localStorage.setItem('language.locale', JSON.stringify(l))
          } catch (e) {}
          document.addEventListener('DOMContentLoaded', () => {
            document.documentElement.classList.toggle('dark', t === 'dark')
            document.documentElement.lang = l
            document.documentElement.dir = d
          })
        },
        { t: theme, l: lang, d: dir },
      )
      await page.goto(`${page0}${route.includes('/detail') ? '?id=1' : ''}#${route}`)
      await page.waitForTimeout(900)
      const m = await page.evaluate(() => {
        const text = document.getElementById('root')?.innerText || ''
        return {
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          textLen: text.length,
          head: text.replace(/\s+/g, ' ').slice(0, 160),
          rawKeys: (text.match(/\b[a-z]+(\.[a-z0-9-]+){2,}\b/g) || []).slice(0, 8),
          // Latin-dominant lines: a screen in Arabic should be mostly Arabic script.
          latinLines: text
            .split('\n')
            .map((l) => l.trim())
            .filter((l) => l.length > 2 && /[A-Za-z]/.test(l) && !/[؀-ۿ]/.test(l))
            .slice(0, 120),
        }
      })
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: path.join(out, fname), fullPage: true })
      report.push({
        route,
        width,
        theme,
        lang,
        file: fname,
        ...m,
        sideways: m.sw > m.cw,
        errors: errors.slice(0, 3),
      })
      fs.appendFileSync(
        path.join(out, 'report.jsonl'),
        JSON.stringify(report[report.length - 1]) + '\n',
      )
      console.log(
        fname,
        `sw=${m.sw} cw=${m.cw}`,
        `latin=${m.latinLines.length}`,
        m.errors ? '' : '',
      )
      await ctx.close()
    }
await browser.close()
fs.writeFileSync(
  path.join(
    out,
    's45-report' + (only ? '-' + only.replace(/\W+/g, '_').slice(0, 40) : '') + '.json',
  ),
  JSON.stringify(report, null, 1),
)
console.log(`${report.length} shots`)
