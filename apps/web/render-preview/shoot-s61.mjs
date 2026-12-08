#!/usr/bin/env node
/**
 * S4-S61 runner: photographs a list of harness pages and, for every progressbar on each, records the
 * bar's aria-valuenow, its drawn width and the text of the row it sits in, so a bar can be compared with
 * the number printed next to it.
 *   node render-preview/shoot-s61.mjs --out DIR --targets s52.html?hud=KnowledgeSpaceHUD&v=p,s54-hud.html?hud=cps
 *        [--widths 360,1280] [--themes light,dark] [--langs en,ar]
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/s61-shots')
const targets = arg('targets', '').split(';').filter(Boolean)
const themes = arg('themes', 'light,dark').split(',')
const widths = arg('widths', '360,1280').split(',').map(Number)
const langs = arg('langs', 'en,ar').split(',')
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
const report = []
for (const target of targets)
  for (const width of widths)
    for (const theme of themes)
      for (const lang of langs) {
        const name = target.replace(/\.html\?/, '-').replace(/[^A-Za-z0-9]+/g, '_')
        const fname = `${name}-${width}-${theme}-${lang}.png`
        const ctx = await browser.newContext({ viewport: { width, height: 900 } })
        const page = await ctx.newPage()
        const errors = []
        page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
        await page.addInitScript(
          ({ t, l }) => {
            try {
              window.localStorage.setItem('language.locale', JSON.stringify(l))
            } catch (e) {}
            document.addEventListener('DOMContentLoaded', () => {
              document.documentElement.classList.toggle('dark', t === 'dark')
              if (t === 'dark') document.documentElement.dataset.theme = 'atelier'
              document.documentElement.lang = l
              document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
            })
          },
          { t: theme, l: lang },
        )
        await page.goto('file://' + path.join(import.meta.dirname, target))
        await page.waitForTimeout(600)
        if (target.includes('view=weakness')) {
          await page.getByText('Retention Forecasts', { exact: false }).first().click()
          await page.waitForTimeout(600)
        }
        const bars = await page.evaluate(() =>
          [...document.querySelectorAll('[role="progressbar"]')].map((el) => {
            const inner = el.firstElementChild
            const trackW = el.getBoundingClientRect().width
            const fillW = inner ? inner.getBoundingClientRect().width : 0
            const row = (el.parentElement?.innerText || '').replace(/\s+/g, ' ').slice(0, 110)
            return {
              label: el.getAttribute('aria-label'),
              now: el.getAttribute('aria-valuenow'),
              drawnPct: trackW ? Math.round((fillW / trackW) * 100) : null,
              row,
            }
          }),
        )
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: path.join(out, fname), fullPage: true })
        report.push({ target, width, theme, lang, file: fname, errors, bars })
        await ctx.close()
      }
await browser.close()
fs.writeFileSync(path.join(out, `report-${Date.now()}.json`), JSON.stringify(report, null, 1))
for (const r of report)
  console.log(r.file, r.errors.length ? 'ERR ' + r.errors.join('|') : '', r.bars.length + ' bars')
