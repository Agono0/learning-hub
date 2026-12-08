#!/usr/bin/env node
/**
 * S4-S54 runner: photographs one HUD per hud id, width, theme and language.
 *   cd apps/web && node render-preview/build.mjs s54-hud
 *   node render-preview/shoot-s54-hud.mjs --out DIR [--only exam,analogy] [--langs en,ar]
 * Writes DIR/<hud>-<width>-<theme>-<lang>.png and a JSON report per run.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/s54-shots')
const only = arg('only', '')
const themes = arg('themes', 'light,dark').split(',')
const widths = arg('widths', '360,1280').split(',').map(Number)
const langs = arg('langs', 'en,ar').split(',')
const src = fs.readFileSync(path.join(import.meta.dirname, 's54-hud-entry.tsx'), 'utf8')
let huds = [...src.matchAll(/^ {2}(\w+): \(\) => \(/gm)].map((m) => m[1])
if (only) huds = huds.filter((h) => only.split(',').includes(h))
fs.mkdirSync(out, { recursive: true })
const page0 = 'file://' + path.join(import.meta.dirname, 's54-hud.html')
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const report = []
for (const hud of huds)
  for (const width of widths)
    for (const theme of themes)
      for (const lang of langs) {
        const dir = lang === 'ar' ? 'rtl' : 'ltr'
        const fname = `${hud}-${width}-${theme}-${lang}.png`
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
        await page.goto(`${page0}?hud=${hud}`)
        await page.waitForTimeout(700)
        const m = await page.evaluate(() => {
          const text = document.getElementById('root')?.innerText || ''
          return {
            sw: document.documentElement.scrollWidth,
            cw: document.documentElement.clientWidth,
            textLen: text.length,
            head: text.replace(/\s+/g, ' ').slice(0, 160),
            rawKeys: (text.match(/\bs54\.[a-z0-9.\-]+/g) || []).slice(0, 8),
            latinLines: text
              .split('\n')
              .map((l) => l.trim())
              .filter((l) => l.length > 2 && /[A-Za-z]/.test(l) && !/[؀-ۿ]/.test(l))
              .slice(0, 14),
          }
        })
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: path.join(out, fname), fullPage: true })
        report.push({
          hud,
          width,
          theme,
          lang,
          file: fname,
          ...m,
          sideways: m.sw > m.cw,
          errors: errors.slice(0, 3),
        })
        console.log(
          fname,
          `sw=${m.sw} cw=${m.cw}`,
          `latin=${m.latinLines.length}`,
          `keys=${m.rawKeys.length}`,
          errors.length ? `err=${errors[0].slice(0, 60)}` : '',
        )
        await ctx.close()
      }
await browser.close()
fs.writeFileSync(path.join(out, 's54-report.json'), JSON.stringify(report, null, 1))
console.log(`${report.length} shots`)
