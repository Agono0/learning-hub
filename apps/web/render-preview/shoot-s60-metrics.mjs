#!/usr/bin/env node
/**
 * S4-S60 runner: photographs each view at 360 and 1280, light and dark, en and ar.
 *   cd apps/web && node render-preview/build.mjs s60-metrics
 *   node render-preview/shoot-s60-metrics.mjs --out DIR [--only radar,compare,meter] [--langs en,ar]
 * Writes DIR/<view>-<width>-<theme>-<lang>.png and DIR/report.json. The radar view opens the
 * studio's radar tab before the shot.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/s60-shots')
const only = arg('only', 'radar,compare,meter').split(',')
const themes = arg('themes', 'light,dark').split(',')
const widths = arg('widths', '360,1280').split(',').map(Number)
const langs = arg('langs', 'en,ar').split(',')
fs.mkdirSync(out, { recursive: true })
const page0 = 'file://' + path.join(import.meta.dirname, 's60-metrics.html')
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const report = []
for (const view of only)
  for (const width of widths)
    for (const theme of themes)
      for (const lang of langs) {
        const fname = `${view}-${width}-${theme}-${lang}.png`
        const ctx = await browser.newContext({ viewport: { width, height: 900 } })
        const page = await ctx.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
        await page.addInitScript(
          ({ t, l }) => {
            try {
              window.localStorage.setItem('language.locale', JSON.stringify(l))
            } catch (e) {}
            document.addEventListener('DOMContentLoaded', () => {
              document.documentElement.classList.toggle('dark', t === 'dark')
              document.documentElement.lang = l
              document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
            })
          },
          { t: theme, l: lang },
        )
        await page.goto(`${page0}?view=${view}`)
        await page.waitForTimeout(500)
        if (view === 'radar') {
          await page.locator('[role="tab"]').nth(1).click()
          await page.waitForTimeout(500)
        }
        const m = await page.evaluate(() => {
          const text = document.getElementById('root')?.innerText || ''
          const svgText = [...document.querySelectorAll('svg text')].map((n) => n.textContent)
          return {
            sw: document.documentElement.scrollWidth,
            cw: document.documentElement.clientWidth,
            textLen: text.length,
            rawKeys: (text.match(/\bs(?:60|4n|4m)\.[a-z0-9.\-]+/g) || []).slice(0, 8),
            svgText: svgText.slice(0, 12),
          }
        })
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: path.join(out, fname), fullPage: true })
        report.push({
          view,
          width,
          theme,
          lang,
          file: fname,
          ...m,
          sideways: m.sw > m.cw,
          errors: errors.slice(0, 3),
        })
        await ctx.close()
      }
await browser.close()
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
const bad = report.filter((r) => r.sideways || r.errors.length || r.rawKeys.length)
console.log(`${report.length} shots, ${bad.length} flagged`)
for (const b of bad)
  console.log(JSON.stringify({ f: b.file, sw: b.sw, cw: b.cw, k: b.rawKeys, e: b.errors }))
